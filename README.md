#  Bot-Discord-Cackle

> Discord AI Chatbot viết bằng **TypeScript**, kết hợp **Discord.js v14** và **Google Gemini** — cà khịa có duyên, hóm hỉnh như bạn bè trong group nhưng thông tin luôn chuẩn xác, minh bạch và không văng tục.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?logo=discord&logoColor=white)](https://discord.js.org/)
[![Google Gemini](https://img.shields.io/badge/Gemini-API-8E75B2?logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![License](https://img.shields.io/badge/Visibility-Public-2EA043)](#)

##  Điểm nổi bật

- **Cợt nhã nhưng chuẩn chỉ:** Giọng điệu trào phúng, xéo xắt vừa đủ để "góp vui", nhưng kiến thức trả lời luôn bám sát thực tế, hạn chế bịa đặt.
- **Văn minh, lành mạnh:** Không chửi thề, không xúc phạm cá nhân hay phân biệt vùng miền.
- **Tương tác giống Meta AI:** Hỗ trợ gọi bằng `@TênBot + nội dung` hoặc **Reply** trực tiếp tin nhắn của bot.
- **Nhớ ngữ cảnh theo kênh:** Lưu các lượt trao đổi gần nhất để đối đáp liền mạch.
- **Trải nghiệm mượt mà:** Tự bật `Typing...`, tự tách tin nhắn vượt quá giới hạn 2000 ký tự của Discord.
- **Slash Commands:** `/chat`, `/clear`, `/ping`.

##  Cấu trúc dự án

```text
Bot-Discord-Cackle/
├── src/
│   ├── bot.ts          # Khởi tạo Discord Client, xử lý tag, reply, typing
│   ├── commands.ts     # Đăng ký & xử lý Slash Commands (/chat, /clear, /ping)
│   ├── config.ts       # Đọc và xác thực biến môi trường (.env)
│   ├── gemini.ts       # Gọi Google Gemini API & quản lý System Prompt
│   ├── index.ts        # Điểm khởi chạy chính
│   └── lock.ts         # Cơ chế khóa/chống chạy trùng tiến trình bot
├── chay-bot.bat        # Script chạy bot trên Windows
├── chay-ngam.vbs       # Script chạy ngầm trên Windows
├── tat-bot.bat         # Script dừng bot trên Windows
├── .env.example        # Mẫu biến môi trường
├── .gitignore          # Loại trừ .env, node_modules, dist, .bot.lock
├── package.json        # Dependencies & npm scripts
└── tsconfig.json       # Cấu hình biên dịch TypeScript
