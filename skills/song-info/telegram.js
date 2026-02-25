import TelegramBot from "node-telegram-bot-api";

export async function sendTelegram(token, chatId, text) {
  if (!token || !chatId) return;
  const bot = new TelegramBot(token, { polling: false });
  await bot.sendMessage(chatId, text);
}
