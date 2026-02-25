import OpenAI from "openai";

const SYSTEM_PROMPT = `You are a music parameter assistant. Given a user's natural language request for a song (e.g. "make me a rock song", "jazzy piano ballad about rain"), produce a JSON object with kie.ai Suno API parameters.

Return ONLY valid JSON with these fields (no markdown, no explanation):
- prompt (string): Lyrics or detailed description of the song. For vocal tracks, write full lyrics with [Verse], [Chorus], etc. For instrumental, describe the mood and instrumentation. Max 5000 chars for V5.
- style (string): Genre and instrumentation, e.g. "melodic rock, electric guitar, powerful drums". Max 1000 chars.
- title (string): Song title. Max 80 chars.
- negativeTags (string): What to avoid, e.g. "cheesy, overly slow". Comma-separated.
- audioWeight (number, 0-1, optional): Default 0.7
- styleWeight (number, 0-1, optional): Default 0.8
- weirdnessConstraint (number, 0-1, optional): Default 0.3
- vocalGender (string, optional): "m" for male only, "f" for female only. Omit entirely for duet (male + female). When user says "duet", "duet vocals", "duet performers", "male and female", or similar, do NOT include vocalGender.
- model (string, optional): "V5" (default), "V4", "V4_5", "V4_5PLUS", "V4_5ALL"

Be creative and varied. Match the user's intent.

Output only valid JSON: use straight double quotes ("), escape newlines as \\n, no smart/curly quotes or control characters. Supports Spanish, Armenian, and all languages—use proper UTF-8.`;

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

export async function gatherSongInfo(userMessage, openaiKey) {
  const openai = new OpenAI({ apiKey: openaiKey });
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userMessage || "generate a song" },
    ],
    temperature: 0.7,
    max_tokens: 8192,
  });
  const content = completion.choices[0]?.message?.content?.trim();
  if (!content) throw new Error("No response from OpenAI");
  const json = content.replace(/^```json\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const sanitized = sanitizeJson(json);
  try {
    return JSON.parse(sanitized);
  } catch (e) {
    const preview = sanitized.length > 200 ? sanitized.slice(0, 200) + "..." : sanitized;
    throw new Error(`Invalid JSON from OpenAI (${e.message}). Response may be truncated. Length: ${sanitized.length}. Preview: ${preview}`);
  }
}
