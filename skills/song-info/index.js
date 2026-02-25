import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { gatherSongInfo } from "./gather.js";
import { sendTelegram } from "./telegram.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../../.env") });

const exit = (msg, code = 1) => {
  process.stderr.write(msg + "\n");
  process.exit(code);
};

function parseArgs() {
  const args = process.argv.slice(2);
  const chatId = args[0] === "--chat-id" && args[1] ? args[1] : undefined;
  const text = (args[0] === "--chat-id" ? args.slice(2) : args).join(" ").trim();
  return { chatId, text };
}

async function run() {
  const { chatId, text } = parseArgs();
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!chatId) exit("Usage: node index.js --chat-id <CHAT_ID> \"<message>\"");
  if (!openaiKey) exit("OPENAI_API_KEY is required");

  const authorized = (process.env.TELEGRAM_AUTHORIZED_USERS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (authorized.length > 0 && !authorized.includes(chatId)) {
    if (token) await sendTelegram(token, chatId, "Sorry, you're not authorized to use this bot.");
    exit("Unauthorized chat ID");
  }

  try {
    if (token && chatId) await sendTelegram(token, chatId, "Getting your song info...");
    const params = await gatherSongInfo(text || "generate a song", openaiKey);
    if (token && chatId) await sendTelegram(token, chatId, "Refining your song...");
    process.stdout.write(JSON.stringify(params, null, 2) + "\n");
  } catch (err) {
    if (token && chatId) await sendTelegram(token, chatId, "Something went wrong: " + err.message);
    exit("Error: " + err.message);
  }
}

run();
