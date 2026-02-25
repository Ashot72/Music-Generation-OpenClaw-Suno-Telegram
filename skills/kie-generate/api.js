import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { sendTelegram } from "./telegram.js";
import { getMusicFact } from "./facts.js";

const KIE_BASE = "https://api.kie.ai/api/v1";
const POLL_INTERVAL_MS = 15000;
const MAX_POLL_ATTEMPTS = 80; // ~20 min
const FACT_INTERVAL_MS = 8000;
const DEFAULT_WEIGHT = (p) => p ?? 0.7;

function sanitizeForApi(str) {
  if (typeof str !== "string") return str || "";
  return str
    .normalize("NFC")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

async function submitGenerate(apiKey, params) {
  const body = {
    customMode: true,
    instrumental: false,
    model: params.model || "V5",
    prompt: sanitizeForApi(params.prompt) || "",
    style: sanitizeForApi(params.style) || "",
    title: sanitizeForApi(params.title) || "Generated Track",
    negativeTags: sanitizeForApi(params.negativeTags) || "",
    callBackUrl: "https://example.com/callback",
    audioWeight: DEFAULT_WEIGHT(params.audioWeight),
    styleWeight: params.styleWeight ?? 0.8,
    weirdnessConstraint: params.weirdnessConstraint ?? 0.3,
    ...(params.vocalGender && ["m", "f"].includes(params.vocalGender) && { vocalGender: params.vocalGender }),
  };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  const res = await fetch(`${KIE_BASE}/generate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: controller.signal,
  });
  clearTimeout(timeout);
  const data = await res.json();
  if (data.code !== 200) throw new Error(data.msg || "Generate failed");
  return data.data.taskId;
}

async function downloadFile(url, filePath) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  const res = await fetch(url, { signal: controller.signal });
  clearTimeout(timeout);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const w = fs.createWriteStream(filePath);
  const nodeStream = Readable.fromWeb(res.body);
  nodeStream.pipe(w);
  return new Promise((resolve, reject) => {
    w.on("finish", resolve);
    w.on("error", reject);
    nodeStream.on("error", reject);
  });
}

export async function runGenerate(apiKey, token, chatId, params, outputsDir, metaDir) {
  const taskId = await submitGenerate(apiKey, params);
  const url = `${KIE_BASE}/generate/record-info?taskId=${taskId}`;
  const start = Date.now();
  let lastFactAt = 0;

  const pollWithFacts = async () => {
    for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const data = await res.json();
      if (data.code !== 200) throw new Error(data.msg || "Poll failed");
      const status = data.data?.status;
      if (status === "SUCCESS") return data.data;
      if (
        status === "CREATE_TASK_FAILED" ||
        status === "GENERATE_AUDIO_FAILED" ||
        status === "SENSITIVE_WORD_ERROR"
      ) {
        throw new Error(data.data?.errorMessage || status || "Generation failed");
      }
      const elapsed = Date.now() - start;
      if (token && chatId && elapsed - lastFactAt >= FACT_INTERVAL_MS) {
        lastFactAt = elapsed;
        await sendTelegram(token, chatId, getMusicFact());
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
    throw new Error("Generation timed out");
  };

  const data = await pollWithFacts();
  const sunoData = data?.response?.sunoData || data?.data || [];
  if (!sunoData?.length) throw new Error("No audio in response");

  const files = [];
  for (let i = 0; i < sunoData.length; i++) {
    const track = sunoData[i];
    const audioUrl = track.audioUrl || track.audio_url;
    if (!audioUrl) continue;
    const ext = path.extname(new URL(audioUrl).pathname) || ".mp3";
    const fileName = `${taskId}_${i + 1}${ext}`;
    const filePath = path.join(outputsDir, fileName);
    await downloadFile(audioUrl, filePath);
    files.push({ path: filePath, title: track.title || "Generated Track" });
  }

  if (metaDir) {
    fs.mkdirSync(metaDir, { recursive: true });
    const defWeight = (p) => p ?? DEFAULT_WEIGHT;
    const vocalLabel =
      params.vocalGender === "m"
        ? "male only"
        : params.vocalGender === "f"
          ? "female only"
          : "duet (male + female)";
    const txt = [
      `Title: ${sanitizeForApi(params.title)}`,
      ``,
      `Prompt:`,
      sanitizeForApi(params.prompt),
      ``,
      `Model: ${params.model || "V5"}`,
      ``,
      `Style: ${sanitizeForApi(params.style)}`,
      ``,
      `Negative tags: ${sanitizeForApi(params.negativeTags) || "(none)"}`,
      ``,
      `Weights:`,
      `  audioWeight: ${defWeight(params.audioWeight)}`,
      `  styleWeight: ${params.styleWeight ?? 0.8}`,
      `  weirdnessConstraint: ${params.weirdnessConstraint ?? 0.3}`,
      ``,
      `Vocal / Duet: ${vocalLabel}`,
    ].join("\n");
    fs.writeFileSync(path.join(metaDir, `${taskId}.txt`), txt);
  }

  return { taskId, files };
}
