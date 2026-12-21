import { REST, Routes, SlashCommandBuilder } from 'discord.js';
import { BotConfig } from './config.js';

export const slashCommands = [
  new SlashCommandBuilder()
    .setName('chat')
    .setDescription('Trò chuyện với AI cợt nhã')
    .addStringOption((option) =>
      option
        .setName('prompt')
        .setDescription('Nội dung bạn muốn hỏi hoặc tâm sự')
        .setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName('clear')
    .setDescription('Xóa lịch sử hội thoại của AI trong kênh này để bắt đầu lại'),
  new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Kiểm tra độ trễ và tình trạng của bot'),
];

export async function registerSlashCommands(config: BotConfig): Promise<void> {
  if (!config.clientId) {
    console.warn('⚠️ Bỏ qua đăng ký Slash Commands vì chưa thiết lập DISCORD_CLIENT_ID trong .env');
    return;
  }

  const rest = new REST({ version: '10' }).setToken(config.discordToken);

  try {
    console.log('⏳ Đang cập nhật Slash Commands lên Discord...');
    await rest.put(Routes.applicationCommands(config.clientId), {
      body: slashCommands.map((command) => command.toJSON()),
    });
    console.log('✅ Đã đăng ký thành công Slash Commands toàn cầu!');
  } catch (error) {
    console.error('❌ Thất bại khi đăng ký Slash Commands:', error);
  }
}
