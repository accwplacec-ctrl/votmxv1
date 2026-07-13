// ============================================================
// BƯỚC 1: CẤU HÌNH CỐ ĐỊNH
// Toàn bộ hằng số của bot nằm ở đây để dễ chỉnh sửa một chỗ.
// ============================================================
require('dotenv').config();

module.exports = {
  // --- Kết nối server ---
  SERVER_HOST: 'jjjggdffgg.aternos.me',
  SERVER_PORT: 34242,
  BOT_USERNAME: 'GuardBot_AI',
  // Server đang chạy 26.2. mineflayer chính thức mới hỗ trợ ổn định tới 1.21.11,
  // bản 26.x vẫn có bug đã biết (có thể bị kick ngay sau khi login do lỗi giải mã gói tin).
  // Nếu '26.2' làm mineflayer báo "unsupported protocol version", đổi thành false
  // để nó tự dò phiên bản qua ping server.
  MC_VERSION: '1.20.1',

  // --- API trung gian Colab (đọc từ .env, dễ đổi khi ngrok restart) ---
  COLAB_API_URL: process.env.COLAB_API_URL || 'https://your-ngrok-url.ngrok-free.app',
  DECIDE_ENDPOINT: '/decide',
  APPROVAL_TIMEOUT_MS: 20000, // chờ duyệt chat tối đa 20s trước khi bỏ qua

  // --- Toạ độ quan trọng ---
  HOME_POS: { x: 0, y: 64, z: 0 },
  BED_POS: { x: 102, y: 65, z: -198 },
  CHILL_POS: { x: 1, y: 68, z: -2 },

  // --- Bán kính tuần tra ---
  PATROL_RADIUS_DAY: 32,
  PATROL_RADIUS_NIGHT: 16,

  // --- Ngưỡng an toàn ---
  FOOD_THRESHOLD: 15,
  HEALTH_SAFE_MODE_THRESHOLD: 6,

  // --- Chu kỳ ---
  PERCEPTION_INTERVAL_MS: 7000, // 5-10s
  WEBHOOK_INTERVAL_MS: 5 * 60 * 1000, // mỗi 5 phút
  CHILL_DURATION_MS: 5 * 60 * 1000,

  // --- Chat ngẫu nhiên (bot tự buột miệng nói, vẫn phải qua duyệt Colab) ---
  RANDOM_CHAT_MIN_MS: 5 * 60 * 1000, // ít nhất 5 phút mới ngẫu nhiên chat 1 lần
  RANDOM_CHAT_MAX_MS: 15 * 60 * 1000, // nhiều nhất 15 phút

  // --- Trả lời chat của player (vẫn phải qua duyệt Colab) ---
  CHAT_REPLY_COOLDOWN_MS: 8000, // chống spam gọi Colab khi player gõ liên tục

  // --- Danh sách mob nguy hiểm cần quét ---
  DANGEROUS_MOBS: ['creeper', 'zombie', 'skeleton', 'spider'],

  // --- Whitelist player (không tính là "player lạ") ---
  PLAYER_WHITELIST: [],

  // --- Bán kính quét thực thể ---
  SCAN_RADIUS: 32,

  // --- File log ---
  LOG_FILE: 'bot-log.txt',
};
