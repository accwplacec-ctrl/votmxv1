// ============================================================
// BƯỚC 4: DECISION LOOP (gọi API Colab)
// - POST context lên {COLAB_API_URL}/decide
// - Nếu action là "chat": chờ Colab duyệt (approved: true/false)
//   trong APPROVAL_TIMEOUT_MS, hết giờ thì bỏ qua, không chat.
// ============================================================
const axios = require('axios');
const { COLAB_API_URL, DECIDE_ENDPOINT, APPROVAL_TIMEOUT_MS } = require('./config');
const logger = require('./logger');

async function getDecision(context) {
  try {
    const res = await axios.post(`${COLAB_API_URL}${DECIDE_ENDPOINT}`, context, {
      timeout: 15000,
    });
    return res.data; // { thought, state, action }
  } catch (err) {
    logger.error(`Gọi Colab /decide thất bại: ${err.message}`);
    return null;
  }
}

// Chờ Colab duyệt một hành động chat cụ thể.
// Trả về true nếu được duyệt trong thời gian chờ, false nếu bị từ chối hoặc timeout.
async function waitForChatApproval(pendingChatId) {
  const start = Date.now();
  while (Date.now() - start < APPROVAL_TIMEOUT_MS) {
    try {
      const res = await axios.get(`${COLAB_API_URL}/approval-status/${pendingChatId}`, {
        timeout: 8000,
      });
      // Server Colab dự kiến trả { status: "pending" | "approved" | "rejected" }
      if (res.data.status === 'approved') return true;
      if (res.data.status === 'rejected') return false;
    } catch (err) {
      logger.error(`Lỗi kiểm tra duyệt chat: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 2000)); // poll mỗi 2s
  }
  logger.chat(`Hết thời gian chờ duyệt (id=${pendingChatId}) -> bỏ qua, không chat.`);
  return false;
}

// Gửi yêu cầu chat lên Colab để đăng ký chờ duyệt, trả về id để poll.
async function requestChatApproval(message) {
  try {
    const res = await axios.post(`${COLAB_API_URL}/request-chat`, { message }, { timeout: 10000 });
    return res.data.id; // id để poll approval-status
  } catch (err) {
    logger.error(`Không thể đăng ký chờ duyệt chat: ${err.message}`);
    return null;
  }
}

// Webhook định kỳ gửi tóm tắt trạng thái, không cần chờ phản hồi quyết định.
async function sendStatusWebhook(summary) {
  try {
    await axios.post(`${COLAB_API_URL}/status-update`, summary, { timeout: 10000 });
  } catch (err) {
    logger.error(`Gửi webhook trạng thái thất bại: ${err.message}`);
  }
}

// Lấy các tin nhắn người dùng tự gõ trên Colab (độc lập với luồng quyết định Gemini),
// không cần duyệt vì chính người dùng đã chủ động gõ và gửi.
async function getManualChatQueue() {
  try {
    const res = await axios.get(`${COLAB_API_URL}/manual-chat-queue`, { timeout: 8000 });
    return res.data.messages || [];
  } catch (err) {
    logger.error(`Lấy hàng đợi chat thủ công thất bại: ${err.message}`);
    return [];
  }
}

// Lấy lệnh hành động thủ công (nếu có) mà người dùng vừa ra lệnh trên Colab.
// Lệnh này có ưu tiên CAO HƠN quyết định của model — bot làm ngay, không hỏi model trước.
async function getPendingCommand() {
  try {
    const res = await axios.get(`${COLAB_API_URL}/command`, { timeout: 8000 });
    return res.data.command || null; // null nếu không có lệnh nào đang chờ
  } catch (err) {
    logger.error(`Lấy lệnh thủ công thất bại: ${err.message}`);
    return null;
  }
}

// Xin Colab/Gemini gợi ý 1 câu chat NGẪU NHIÊN (bot tự buột miệng nói khi rảnh).
// Trả về chuỗi tin nhắn, hoặc null nếu Colab quyết định không nói gì lần này.
async function getRandomChat(context) {
  try {
    const res = await axios.post(`${COLAB_API_URL}/random-chat`, context, {
      timeout: 15000,
    });
    return res.data.message || null;
  } catch (err) {
    logger.error(`Gọi Colab /random-chat thất bại: ${err.message}`);
    return null;
  }
}

// Gửi tin nhắn 1 player vừa chat lên Colab/Gemini để hỏi xem CÓ NÊN trả lời không,
// và nếu có thì nội dung trả lời là gì. Trả về chuỗi trả lời, hoặc null nếu không cần trả lời.
async function getChatReply(username, message, context) {
  try {
    const res = await axios.post(
      `${COLAB_API_URL}/chat-reply`,
      { username, message, context },
      { timeout: 15000 }
    );
    return res.data.reply || null;
  } catch (err) {
    logger.error(`Gọi Colab /chat-reply thất bại: ${err.message}`);
    return null;
  }
}

module.exports = {
  getDecision,
  waitForChatApproval,
  requestChatApproval,
  sendStatusWebhook,
  getManualChatQueue,
  getPendingCommand,
  getRandomChat,
  getChatReply,
};
