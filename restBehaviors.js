// ============================================================
// BƯỚC 8: SLEEP & CHILL
// ============================================================
const { BED_POS, CHILL_POS, CHILL_DURATION_MS } = require('./config');
const { moveTo } = require('./movement');
const logger = require('./logger');

async function doSleep(bot) {
  await moveTo(bot, BED_POS, 1);
  const bedBlock = bot.findBlock({
    matching: (b) => b.name.includes('bed'),
    maxDistance: 4,
  });
  if (!bedBlock) {
    logger.error('Không tìm thấy giường gần vị trí BED_POS.');
    return;
  }
  try {
    await bot.lookAt(bedBlock.position);
    await bot.sleep(bedBlock);
    logger.action('Bot đã ngủ.');
  } catch (err) {
    logger.error(`Không thể ngủ: ${err.message}`);
  }
}

async function doChill(bot) {
  await moveTo(bot, CHILL_POS, 1);
  bot.chat('/lay');
  logger.action('Bắt đầu CHILL tại điểm chill.');

  const start = Date.now();
  while (Date.now() - start < CHILL_DURATION_MS) {
    // random hoạt động nhỏ: đứng dậy rồi lay lại, hoặc đi dạo quanh
    const roll = Math.random();
    if (roll < 0.5) {
      const repeats = 1 + Math.floor(Math.random() * 5);
      for (let i = 0; i < repeats; i++) {
        bot.chat('/lay');
        await new Promise((r) => setTimeout(r, 1000));
        bot.chat('/lay');
        await new Promise((r) => setTimeout(r, 1000));
      }
    } else {
      const wanderPoint = {
        x: CHILL_POS.x + Math.floor((Math.random() - 0.5) * 6),
        y: CHILL_POS.y,
        z: CHILL_POS.z + Math.floor((Math.random() - 0.5) * 6),
      };
      await moveTo(bot, wanderPoint, 1);
      bot.chat('/lay');
    }
    await new Promise((r) => setTimeout(r, 5000 + Math.random() * 10000));
  }
  logger.action('Kết thúc chu kỳ CHILL.');
}

module.exports = { doSleep, doChill };
