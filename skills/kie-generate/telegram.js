import TelegramBot from "node-telegram-bot-api";

export async function sendTelegram(token, chatId, text) {
  if (!token || !chatId) return;
  const bot = new TelegramBot(token, { polling: false });
  await bot.sendMessage(chatId, text);
}

export async function sendAudioFiles(token, chatId, files) {
  if (!token || !chatId || !files?.length) return;
  const bot = new TelegramBot(token, { polling: false });
  for (const { path: filePath, title } of files) {
    await bot.sendAudio(chatId, filePath, { title: title || "Track", performer: "AI Music By Suno" });
  }
}
