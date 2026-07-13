// ============================================================
// BƯỚC 1: CẤU HÌNH CỐ ĐỊNH
// Toàn bộ hằng số của bot nằm ở đây để dễ chỉnh sửa một chỗ.
// ============================================================
require('dotenv').config();

module.exports = {
  // --- Kết nối server ---
  SERVER_HOST: 'localhost',
  SERVER_PORT: 25565,
  BOT_USERNAME: 'GuardBot_AI',
  MC_VERSION: '1.20.1',

  // --- API trung gian Colab (đọc từ .env, dễ đổi khi ngrok restart) ---
  COLAB_API_URL: process.env.COLAB_API_URL || 'https://your-ngrok-url.ngrok-free.app',
  DECIDE_ENDPOINT: '/decide',
  APPROVAL_TIMEOUT_MS: 20000, // chờ duyệt chat tối đa 20s trước khi bỏ qua

  // --- Toạ độ quan trọng ---
  HOME_POS: { x: 100, y: 64, z: -200 },
  BED_POS: { x: 102, y: 65, z: -198 },
  CHILL_POS: { x: 105, y: 68, z: -205 },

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

  // --- Danh sách mob nguy hiểm cần quét ---
  DANGEROUS_MOBS: ['creeper', 'zombie', 'skeleton', 'spider'],

  // --- Whitelist player (không tính là "player lạ") ---
  PLAYER_WHITELIST: [],

  // --- Bán kính quét thực thể ---
  SCAN_RADIUS: 32,

  // --- File log ---
  LOG_FILE: 'bot-log.txt',
};
