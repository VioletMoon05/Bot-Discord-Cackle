import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCK_FILE = path.resolve(__dirname, '..', '.bot.lock');

function isProcessRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error: any) {
    // Trên Windows, lỗi EPERM có nghĩa là tiến trình CÓ tồn tại (nhưng bị hạn chế quyền gửi signal)
    return error.code === 'EPERM';
  }
}

export function acquireLock(): boolean {
  if (fs.existsSync(LOCK_FILE)) {
    try {
      const content = fs.readFileSync(LOCK_FILE, 'utf-8').trim();
      const pid = parseInt(content, 10);

      if (!isNaN(pid) && pid !== process.pid && isProcessRunning(pid)) {
        console.error(
          `\n❌ [LỖI TRÙNG LẶP] Đã có một bot đang chạy ngầm trên máy (PID: ${pid})!`
        );
        console.error(
          '👉 Để tránh việc bot bị trả lời 2 lần (double reply), phiên bản này sẽ tự dừng.'
        );
        console.error(
          '💡 Mẹo: Nếu bạn muốn tắt bot cũ để mở lại, hãy bấm vào file "tat-bot.bat".\n'
        );
        return false;
      }
    } catch {
      // Nếu có lỗi đọc file, tiếp tục
    }
  }

  // Ghi PID hiện tại vào lock file
  try {
    fs.writeFileSync(LOCK_FILE, process.pid.toString(), 'utf-8');
  } catch (err) {
    console.warn('Không thể ghi file .bot.lock:', err);
  }

  // Xóa lock file khi bot tắt
  const releaseLock = () => {
    try {
      if (fs.existsSync(LOCK_FILE)) {
        const content = fs.readFileSync(LOCK_FILE, 'utf-8').trim();
        if (content === process.pid.toString()) {
          fs.unlinkSync(LOCK_FILE);
        }
      }
    } catch {}
  };

  process.on('exit', releaseLock);
  process.on('SIGINT', () => {
    releaseLock();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    releaseLock();
    process.exit(0);
  });

  return true;
}
