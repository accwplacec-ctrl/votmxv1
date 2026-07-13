// ============================================================
// BƯỚC 9: TỰ ĐỘNG HOÁ AN TOÀN
// - Auto-eat khi food thấp
// - Tự mặc giáp / cầm vũ khí phù hợp
// - Safe Mode: health quá thấp -> bỏ qua mọi state, /home ngay
// ============================================================
const { FOOD_THRESHOLD, HEALTH_SAFE_MODE_THRESHOLD } = require('./config');
const logger = require('./logger');

const FOOD_ITEMS = ['bread', 'cooked_beef', 'cooked_porkchop', 'cooked_chicken', 'apple', 'carrot', 'baked_potato'];
const ARMOR_SLOTS = { head: 'helmet', torso: 'chestplate', legs: 'leggings', feet: 'boots' };

async function autoEat(bot) {
  if (bot.food >= FOOD_THRESHOLD) return false;
  const foodItem = bot.inventory.items().find((i) => FOOD_ITEMS.some((f) => i.name.includes(f)));
  if (!foodItem) return false;
  try {
    await bot.equip(foodItem, 'hand');
    await bot.consume();
    logger.action(`Auto-eat: đã ăn ${foodItem.name}`);
    return true;
  } catch (err) {
    logger.error(`Auto-eat lỗi: ${err.message}`);
    return false;
  }
}

async function autoEquip(bot) {
  const items = bot.inventory.items();
  for (const destination of Object.values(ARMOR_SLOTS)) {
    const piece = items.find((i) => i.name.includes(destination));
    if (piece) {
      try {
        await bot.equip(piece, destination);
      } catch (err) {
        // bỏ qua nếu không mặc được (đã mặc rồi, v.v.)
      }
    }
  }
  // vũ khí: kiếm nếu có
  const weapon = items.find((i) => i.name.includes('sword'));
  if (weapon && (!bot.heldItem || !bot.heldItem.name.includes('sword'))) {
    try {
      await bot.equip(weapon, 'hand');
    } catch (err) {
      // bỏ qua
    }
  }
}

// Trả về true nếu đang trong Safe Mode (đã xử lý xong, bỏ qua state khác)
function checkSafeMode(bot) {
  if (bot.health < HEALTH_SAFE_MODE_THRESHOLD) {
    logger.action(`SAFE MODE: health=${bot.health} -> /home ngay lập tức.`);
    bot.chat('/home');
    return true;
  }
  return false;
}

module.exports = { autoEat, autoEquip, checkSafeMode };
