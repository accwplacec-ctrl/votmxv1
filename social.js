// ============================================================
// BƯỚC 7: GẶP PLAYER GẦN (thân thiện) & CHAT CẦN DUYỆT
// - Player lạ ở khoảng cách gần nhưng chưa đe doạ: đứng lên - ngồi
//   xuống 1-2 lần để chào, rồi tiếp tục việc đang dang dở.
// - Mọi hành động chat phải được duyệt thủ công ở Colab.
// ============================================================
const { requestChatApproval, waitForChatApproval } = require('./colabClient');
const logger = require('./logger');

async function friendlyGreeting(bot) {
  const times = 1 + Math.floor(Math.random() * 2); // 1-2 lần
  for (let i = 0; i < times; i++) {
    bot.chat('/lay'); // đứng dậy (nếu đang nằm) hoặc chuyển trạng thái
    await new Promise((r) => setTimeout(r, 800));
    bot.chat('/lay'); // nằm/ngồi lại
    await new Promise((r) => setTimeout(r, 800));
  }
  logger.action('Thực hiện cử chỉ chào thân thiện với player gần.');
  // Không gọi lại decision loop ở đây — hành động dang dở sẽ tự tiếp tục.
}

// Xử lý 1 action loại "chat" do Gemini đề xuất: đăng ký chờ duyệt ở Colab.
async function handleChatAction(bot, message) {
  const pendingId = await requestChatApproval(message);
  if (!pendingId) return;

  const approved = await waitForChatApproval(pendingId);
  if (approved) {
    bot.chat(message);
    logger.chat(`Đã duyệt và gửi: "${message}"`);
  } else {
    logger.chat(`Bị từ chối hoặc timeout, không gửi: "${message}"`);
  }
}

module.exports = { friendlyGreeting, handleChatAction };
