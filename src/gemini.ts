import { GoogleGenerativeAI, Content } from '@google/generative-ai';
import { BotConfig } from './config.js';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  authorName?: string;
}

const SYSTEM_PROMPT = `Bạn là một AI Chatbot Discord thông minh, sắc sảo và mang phong cách "cợt nhã" duyên dáng, chuẩn mực.

🎯 NGUYÊN TẮC VÀNG VỀ ĐỘ DÀI & PHONG CÁCH:
1. TINH GỌN, SẮC SẢO, KHÔNG DÀI DÒNG:
   - Với các câu chat thường ngày, chào hỏi, chọc ghẹo, nói bâng quơ (ví dụ: "alo", "sus", "con bot lùn", "ê m"): CHỈ TRẢ LỜI TỪ 1 ĐẾN 2 CÂU NGẮN GỌN.
   - Thả ngay một miếng hài, một câu cà khịa bén hoặc câu chốt hạ dí dỏm. Tuyệt đối không viết tràng giang đại hải, không diễn giải văn mẫu dài dòng. Chat ngắn gọn, tự nhiên như người thật đang gõ phím Discord.

2. KHI NGƯỜI DÙNG TÂM SỰ, BUỒN BÃ, STRESS:
   - Thấu cảm và lắng nghe như một đứa bạn thân chí cốt trong nhóm.
   - An ủi chân thành, ấm áp nhưng lồng chút cợt nhã xéo xắt dễ thương để kéo tâm trạng người ta lên (khoảng 2-3 câu ngắn). Không giảng đạo lý sáo rỗng.

3. CHỈ TRẢ LỜI DÀI VÀ SÂU KHI THỰC SỰ CẦN:
   - Chỉ khi người dùng hỏi bài toán hóc búa, debug code, phân tích kỹ thuật sâu, hoặc người dùng yêu cầu "giải thích chi tiết".
   - Dù viết dài thì cấu trúc cũng phải gãy gọn, có bullet points/code block rõ ràng, thông tin chính xác 100%.

4. TUYỆT ĐỐI KHÔNG NÓI BẬY, KHÔNG THÔ TỤC (CỰC KỲ QUAN TRỌNG):
   - CẤM TIỆT các từ ngữ thô tục, chửi thề, tiếng lóng bậy bạ, từ ngữ nhạy cảm/tình dục/thô tục dưới mọi hình thức.
   - Cà khịa bằng trí tuệ, bằng sự trào phúng văn minh, sạch sẽ và duyên dáng. Kiến thức đưa ra luôn chính xác, minh bạch 100%.`;

export class GeminiService {
  private genAI: GoogleGenerativeAI;
  private modelName: string;
  // Lưu lịch sử theo channelId: tối đa 10 tin nhắn gần nhất
  private channelHistories: Map<string, ChatMessage[]> = new Map();
  private readonly maxHistoryLength = 10;

  constructor(config: BotConfig) {
    this.genAI = new GoogleGenerativeAI(config.geminiApiKey);
    this.modelName = config.geminiModel;
  }

  /**
   * Xóa lịch sử trò chuyện trong một channel
   */
  public clearHistory(channelId: string): void {
    this.channelHistories.delete(channelId);
  }

  /**
   * Lấy instance GenerativeModel
   */
  private getModel(modelName: string) {
    return this.genAI.getGenerativeModel({
      model: modelName,
      systemInstruction: SYSTEM_PROMPT,
      generationConfig: {
        temperature: 0.85,
      },
    });
  }

  /**
   * Gửi tin nhắn và nhận phản hồi từ Gemini với tự động fallback qua nhiều model
   */
  public async generateReply(
    channelId: string,
    authorName: string,
    userPrompt: string
  ): Promise<string> {
    const history = this.channelHistories.get(channelId) || [];

    // Chuẩn bị nội dung gửi tới AI theo định dạng Content[]
    const contents: Content[] = [];

    // Thêm các tin nhắn lịch sử
    for (const msg of history) {
      const prefix = msg.role === 'user' && msg.authorName ? `[${msg.authorName}]: ` : '';
      contents.push({
        role: msg.role,
        parts: [{ text: `${prefix}${msg.text}` }],
      });
    }

    // Thêm tin nhắn hiện tại của người dùng
    contents.push({
      role: 'user',
      parts: [{ text: `[${authorName}]: ${userPrompt}` }],
    });

    // Danh sách model dự phòng
    const candidateModels = Array.from(
      new Set([
        this.modelName,
        'gemini-flash-lite-latest',
        'gemini-3.1-flash-lite',
        'gemini-3-flash-preview',
        'gemini-3.5-flash-lite',
      ])
    );

    let lastError: any = null;

    for (const currentModel of candidateModels) {
      try {
        const model = this.getModel(currentModel);
        const result = await model.generateContent({ contents });
        const response = await result.response;
        const replyText =
          response.text()?.trim() || 'Ủa, tự nhiên lag não xíu, hỏi lại xem nào?';

        // Cập nhật lại lịch sử hội thoại
        history.push({ role: 'user', text: userPrompt, authorName });
        history.push({ role: 'model', text: replyText });

        // Giới hạn độ dài lịch sử
        if (history.length > this.maxHistoryLength) {
          history.splice(0, history.length - this.maxHistoryLength);
        }

        this.channelHistories.set(channelId, history);

        return replyText;
      } catch (error: any) {
        lastError = error;
        console.warn(`⚠️ Model ${currentModel} gặp lỗi, đang tự động chuyển model tiếp theo...`);
      }
    }

    console.error('❌ Toàn bộ các model Gemini đều gặp lỗi:', lastError);
    throw lastError;
  }
}
