// ============================================================
// BƯỚC 6: ATTACK & FLEE
// - ATTACK: chỉ nhắm mob, đi tới gần rồi bot.attack() bình thường.
// - FLEE: creeper và player lạ đến gần -> chạy trốn, không tấn công.
// ============================================================
const { goals } = require('mineflayer-pathfinder');
const { HOME_POS } = require('./config');
const { moveTo } = require('./movement');
const logger = require('./logger');

async function attackMob(bot, mobInfo) {
  const entity = Object.values(bot.entities).find(
    (e) => e.name && e.name.toLowerCase() === mobInfo.name && e.position.distanceTo(bot.entity.position) < 20
  );
  if (!entity) {
    logger.action(`Không tìm thấy mob "${mobInfo.name}" để tấn công.`);
    return;
  }
  logger.action(`Tấn công mob: ${mobInfo.name}`);
  bot.pathfinder.setGoal(new goals.GoalFollow(entity, 2), true);

  const tryAttack = setInterval(() => {
    if (!entity.isValid) {
      clearInterval(tryAttack);
      bot.pathfinder.setGoal(null);
      return;
    }
    const dist = bot.entity.position.distanceTo(entity.position);
    if (dist <= 3) {
      bot.lookAt(entity.position.offset(0, entity.height, 0));
      bot.attack(entity);
    }
  }, 500);

  // dừng sau 15s để không kẹt vòng lặp nếu mob chạy mất
  setTimeout(() => clearInterval(tryAttack), 15000);
}

// Chạy trốn khỏi 1 nguồn nguy hiểm (toạ độ), theo hướng ngược lại
async function fleeFrom(bot, dangerPos, severe = false) {
  const pos = bot.entity.position;
  const dx = pos.x - dangerPos.x;
  const dz = pos.z - dangerPos.z;
  const len = Math.sqrt(dx * dx + dz * dz) || 1;
  const fleeTarget = {
    x: Math.floor(pos.x + (dx / len) * 15),
    y: Math.floor(pos.y),
    z: Math.floor(pos.z + (dz / len) * 15),
  };
  logger.action(`FLEE: chạy trốn khỏi (${dangerPos.x}, ${dangerPos.z})`);
  await moveTo(bot, fleeTarget, 2);

  if (severe) {
    logger.action('Tình huống nghiêm trọng -> gõ /home để về an toàn.');
    bot.chat('/home');
  }
}

module.exports = { attackMob, fleeFrom };
