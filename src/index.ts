import { loadConfig } from './config.js';
import { registerSlashCommands } from './commands.js';
import { DiscordAIBot } from './bot.js';
import { acquireLock } from './lock.js';

async function main() {
  // Ngăn chặn chạy trùng lặp nhiều bot cùng lúc gây double reply
  if (!acquireLock()) {
    process.exit(1);
  }

  console.log('🚀 Đang khởi động Discord Cợt Nhã AI Bot...');

  // Tải cấu hình
  const config = loadConfig();

  // Đăng ký Slash Commands (nếu có Client ID)
  await registerSlashCommands(config);

  // Khởi chạy bot
  const bot = new DiscordAIBot(config);
  await bot.start();
}

main().catch((err) => {
  console.error('❌ Lỗi nghiêm trọng khi chạy bot:', err);
  process.exit(1);
});
