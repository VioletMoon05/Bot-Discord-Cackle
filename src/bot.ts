import {
  ActivityType,
  Client,
  Events,
  GatewayIntentBits,
  Message,
  Partials,
} from 'discord.js';
import { BotConfig } from './config.js';
import { GeminiService } from './gemini.js';

export class DiscordAIBot {
  private client: Client;
  private config: BotConfig;
  private gemini: GeminiService;
  private processedMessageIds: Set<string> = new Set();

  constructor(config: BotConfig) {
    this.config = config;
    this.gemini = new GeminiService(config);

    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.DirectMessages,
      ],
      partials: [Partials.Channel, Partials.Message],
    });

    this.setupEvents();
  }

  private setupEvents(): void {
    // Khi bot khởi động thành công
    this.client.once(Events.ClientReady, (readyClient) => {
      console.log(`🤖 Bot đã online với danh tính: ${readyClient.user.tag}`);
      console.log(`⚡ Sẵn sàng cà khịa và giải đáp thông minh cho cộng đồng!`);

      // Cập nhật trạng thái hiển thị
      readyClient.user.setPresence({
        status: 'online',
        activities: [
          {
            name: 'người dùng hỏi linh tinh | Tag để nói chuyện',
            type: ActivityType.Watching,
          },
        ],
      });
    });

    // Lắng nghe Slash Commands
    this.client.on(Events.InteractionCreate, async (interaction) => {
      if (!interaction.isChatInputCommand()) return;

      const { commandName } = interaction;

      if (commandName === 'ping') {
        const ping = this.client.ws.ping;
        await interaction.reply({
          content: `🏓 Pong! Độ trễ hiện tại là **${ping}ms**. Chưa lag đến mức ngớ ngẩn đâu!`,
          ephemeral: false,
        });
        return;
      }

      if (commandName === 'clear') {
        this.gemini.clearHistory(interaction.channelId);
        await interaction.reply({
          content: '🧹 Đã xóa sạch trí nhớ trong kênh này! Giờ thì ta bắt đầu cuộc trò chuyện mới nào.',
          ephemeral: false,
        });
        return;
      }

      if (commandName === 'chat') {
        const prompt = interaction.options.getString('prompt', true);
        await interaction.deferReply();

        try {
          const authorName = interaction.user.displayName || interaction.user.username;
          const reply = await this.gemini.generateReply(
            interaction.channelId,
            authorName,
            prompt
          );

          await this.sendLongResponse(interaction, reply);
        } catch (error) {
          console.error('Lỗi slash command chat:', error);
          await interaction.editReply(
            '⚠️ Có chút trục trặc kỹ thuật rồi, hỏi lại sau nhé người anh em!'
          );
        }
      }
    });

    // Lắng nghe tin nhắn trò chuyện (Tag bot hoặc Reply bot)
    this.client.on(Events.MessageCreate, async (message: Message) => {
      // Bỏ qua tin nhắn từ chính bot hoặc bot khác
      if (message.author.bot) return;

      // Tránh xử lý trùng lặp cùng 1 tin nhắn
      if (this.processedMessageIds.has(message.id)) return;

      const botUser = this.client.user;
      if (!botUser) return;

      // Kiểm tra xem bot có được tag không
      const isMentioned = message.mentions.has(botUser);

      // Kiểm tra xem có phải reply vào tin nhắn của bot không
      let isReplyToBot = false;
      if (message.reference && message.reference.messageId) {
        try {
          const referencedMsg = await message.channel.messages.fetch(
            message.reference.messageId
          );
          if (referencedMsg.author.id === botUser.id) {
            isReplyToBot = true;
          }
        } catch {
          // Bỏ qua nếu không fetch được tin nhắn tham chiếu
        }
      }

      // Nếu không tag và cũng không reply bot thì không can thiệp
      if (!isMentioned && !isReplyToBot) {
        return;
      }

      // Đánh dấu đã nhận tin nhắn hợp lệ này
      this.processedMessageIds.add(message.id);
      if (this.processedMessageIds.size > 200) {
        const oldest = this.processedMessageIds.values().next().value;
        if (oldest) this.processedMessageIds.delete(oldest);
      }

      // Xóa tag của bot khỏi nội dung để AI nhận prompt sạch
      const botMentionRegex = new RegExp(`<@!?${botUser.id}>`, 'g');
      let cleanContent = message.content.replace(botMentionRegex, '').trim();

      // Nếu người dùng chỉ tag bot mà không gõ gì
      if (!cleanContent) {
        await message.reply(
          'Tag tôi chi rồi im ru vậy? Đang tính tỏ tình hay quên uống thuốc đấy? 😏'
        );
        return;
      }

      let typingInterval: NodeJS.Timeout | undefined;
      try {
        // Gửi hiệu ứng "bot đang gõ..." tạo cảm giác tự nhiên như Meta AI
        if ('sendTyping' in message.channel) {
          await message.channel.sendTyping();
          typingInterval = setInterval(() => {
            if ('sendTyping' in message.channel) {
              message.channel.sendTyping().catch(() => {});
            }
          }, 4000);
        }

        const authorName = message.member?.displayName || message.author.username;
        const reply = await this.gemini.generateReply(
          message.channelId,
          authorName,
          cleanContent
        );

        // Gửi câu trả lời về kênh
        await this.sendMessageResponse(message, reply);
      } catch (error) {
        console.error('Lỗi khi phản hồi tin nhắn:', error);
        await message.reply(
          'Hệ thống đang quá tải hoặc Gemini API đang dỗi tí. Đợi xíu rồi thử lại nha!'
        );
      } finally {
        if (typingInterval) {
          clearInterval(typingInterval);
        }
      }
    });
  }

  /**
   * Chia nhỏ tin nhắn nếu dài hơn 2000 ký tự (Giới hạn của Discord)
   */
  private splitMessage(text: string, maxLength = 1950): string[] {
    if (text.length <= maxLength) return [text];

    const chunks: string[] = [];
    let currentChunk = '';

    const lines = text.split('\n');
    for (const line of lines) {
      if ((currentChunk + '\n' + line).length > maxLength) {
        if (currentChunk) chunks.push(currentChunk.trim());
        currentChunk = line;
      } else {
        currentChunk = currentChunk ? `${currentChunk}\n${line}` : line;
      }
    }

    if (currentChunk.trim()) {
      chunks.push(currentChunk.trim());
    }

    return chunks;
  }

  /**
   * Phản hồi dạng Message thông thường
   */
  private async sendMessageResponse(message: Message, reply: string): Promise<void> {
    const chunks = this.splitMessage(reply);

    // Gửi đoạn đầu tiên dưới dạng Reply
    if (chunks.length > 0) {
      await message.reply({ content: chunks[0] });
    }

    // Các đoạn tiếp theo gửi tiếp vào channel
    for (let i = 1; i < chunks.length; i++) {
      if ('send' in message.channel) {
        await message.channel.send({ content: chunks[i] });
      }
    }
  }

  /**
   * Phản hồi cho Slash Command
   */
  private async sendLongResponse(interaction: any, reply: string): Promise<void> {
    const chunks = this.splitMessage(reply);

    if (chunks.length > 0) {
      await interaction.editReply({ content: chunks[0] });
    }

    for (let i = 1; i < chunks.length; i++) {
      await interaction.followUp({ content: chunks[i] });
    }
  }

  /**
   * Khởi động bot
   */
  public async start(): Promise<void> {
    await this.client.login(this.config.discordToken);
  }
}
