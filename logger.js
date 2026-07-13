// ============================================================
// BƯỚC 2: GHI LOG
// Ghi mọi hành động / state / yêu cầu chat (duyệt/từ chối) ra file.
// ============================================================
const fs = require('fs');
const path = require('path');
const { LOG_FILE } = require('./config');

const logPath = path.join(__dirname, LOG_FILE);

function log(tag, message) {
  const line = `[${new Date().toISOString()}] [${tag}] ${message}`;
  console.log(line);
  fs.appendFile(logPath, line + '\n', (err) => {
    if (err) console.error('Lỗi ghi log:', err.message);
  });
}

module.exports = {
  info: (msg) => log('INFO', msg),
  action: (msg) => log('ACTION', msg),
  state: (msg) => log('STATE', msg),
  chat: (msg) => log('CHAT', msg),
  error: (msg) => log('ERROR', msg),
};
