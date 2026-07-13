// ============================================================
// BƯỚC 5: MOVEMENT & PATROL
// Dùng mineflayer-pathfinder để di chuyển tới toạ độ bất kỳ.
// ============================================================
const { goals } = require('mineflayer-pathfinder');
const { HOME_POS, PATROL_RADIUS_DAY, PATROL_RADIUS_NIGHT } = require('./config');
const logger = require('./logger');

function moveTo(bot, { x, y, z }, range = 1) {
  return new Promise((resolve) => {
    const goal = new goals.GoalNear(x, y, z, range);
    bot.pathfinder.setGoal(goal);
    logger.action(`Di chuyển tới (${x}, ${y}, ${z})`);

    const onGoalReached = () => {
      bot.removeListener('goal_reached', onGoalReached);
      resolve(true);
    };
    bot.once('goal_reached', onGoalReached);

    // an toàn: nếu pathfinder không bắn goal_reached (bị kẹt), timeout sau 30s
    setTimeout(() => {
      bot.removeListener('goal_reached', onGoalReached);
      resolve(false);
    }, 30000);
  });
}

// Sinh toạ độ ngẫu nhiên quanh Home trong bán kính an toàn (thu hẹp ban đêm)
function randomPatrolPoint(isNight) {
  const radius = isNight ? PATROL_RADIUS_NIGHT : PATROL_RADIUS_DAY;
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * radius;
  return {
    x: Math.floor(HOME_POS.x + Math.cos(angle) * dist),
    y: HOME_POS.y,
    z: Math.floor(HOME_POS.z + Math.sin(angle) * dist),
  };
}

// Đứng canh gác: nhìn trái/phải ngẫu nhiên 3-5 giây
async function guardLook(bot) {
  const duration = 3000 + Math.random() * 2000;
  const steps = 3;
  for (let i = 0; i < steps; i++) {
    const yaw = (Math.random() - 0.5) * Math.PI; // xoay ngẫu nhiên
    await bot.look(yaw, 0, true);
    await new Promise((r) => setTimeout(r, duration / steps));
  }
}

module.exports = { moveTo, randomPatrolPoint, guardLook };
