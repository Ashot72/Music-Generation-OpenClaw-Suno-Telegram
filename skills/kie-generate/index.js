import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { runGenerate } from "./api.js";
import { sendTelegram, sendAudioFiles } from "./telegram.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../../.env") });

const exit = (msg, code = 1) => {
  process.stderr.write(msg + "\n");
  process.exit(code);
};

function parseArgs() {
  const args = process.argv.slice(2);
  let chatId, inputPath;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--chat-id" && args[i + 1]) chatId = args[i + 1];
    if (args[i] === "--input" && args[i + 1]) inputPath = args[i + 1];
  }
  return { chatId, inputPath };
}

function sanitizeJson(str) {
  return str
    .normalize("NFC")
    .replace(/^\uFEFF/, "")
    .replace(/\u201C/g, '"')
    .replace(/\u201D/g, '"')
    .replace(/\u2018/g, "'")
    .replace(/\u2019/g, "'")
    .replace(/\u2026/g, "...")
    .replace(/\u00AB/g, '"')
    .replace(/\u00BB/g, '"')
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
}

function readParams(inputPath) {
  const raw = fs.readFileSync(inputPath, "utf8");
  fs.unlinkSync(inputPath);
  const sanitized = sanitizeJson(raw);
  try {
    return JSON.parse(sanitized);
  } catch (e) {
    const preview = sanitized.length > 200 ? sanitized.slice(0, 200) + "..." : sanitized;
    throw new Error(`Invalid JSON input (${e.message}). File may be truncated or have bad characters. Length: ${sanitized.length}. Preview: ${preview}`);
  }
}

async function run() {
  const { chatId, inputPath } = parseArgs();
  const apiKey = process.env.KIE_API_KEY;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const outputsDir = path.join(__dirname, "../../outputs");
  const metaDir = path.join(__dirname, "../../outputs-meta");

  if (!apiKey) exit("KIE_API_KEY is required");
  if (!inputPath || !fs.existsSync(inputPath)) exit("--input <json_file> is required");
  if (!chatId) exit("Usage: node index.js --chat-id <CHAT_ID> --input <json_file>");

  const authorized = (process.env.TELEGRAM_AUTHORIZED_USERS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (authorized.length > 0 && !authorized.includes(chatId)) {
    if (token) await sendTelegram(token, chatId, "Sorry, you're not authorized to use this bot.");
    exit("Unauthorized chat ID");
  }

  try {
    const params = readParams(inputPath);
    const { files } = await runGenerate(apiKey, token, chatId, params, outputsDir, metaDir);
    if (token && chatId && files?.length) {
      await sendAudioFiles(token, chatId, files);
      await sendTelegram(token, chatId, `Done! Sent ${files.length} track(s).`);
    }
    process.stdout.write("Done. Audio sent to Telegram.\n");
  } catch (err) {
    if (token && chatId) await sendTelegram(token, chatId, "Sorry, generation failed: " + err.message);
    exit("Error: " + err.message);
  }
}

run();
