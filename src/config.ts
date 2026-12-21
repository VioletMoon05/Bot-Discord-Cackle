import dotenv from 'dotenv';
dotenv.config();

export interface BotConfig {
  discordToken: string;
  clientId: string;
  geminiApiKey: string;
  geminiModel: string;
}

export function loadConfig(): BotConfig {
  const discordToken = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID || '';
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const geminiModel = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

  if (!discordToken) {
    console.error('❌ Lỗi: Thiếu DISCORD_TOKEN trong file .env');
    process.exit(1);
  }

  if (!geminiApiKey) {
    console.error('❌ Lỗi: Thiếu GEMINI_API_KEY trong file .env');
    console.error('👉 Hãy lấy API Key miễn phí tại https://aistudio.google.com/');
    process.exit(1);
  }

  return {
    discordToken,
    clientId,
    geminiApiKey,
    geminiModel,
  };
}
