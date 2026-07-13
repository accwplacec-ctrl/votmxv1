// ============================================================
// BƯỚC 3: PERCEPTION LOOP
// Tổng hợp toàn bộ thông tin bot "nhìn thấy" thành 1 JSON,
// dùng làm input gửi cho Colab/Gemini quyết định.
// ============================================================
const { DANGEROUS_MOBS, PLAYER_WHITELIST, SCAN_RADIUS } = require('./config');

// Lưu 3 hành động gần nhất để đưa vào context
const recentActions = [];
function pushRecentAction(action) {
  recentActions.push({ action, time: Date.now() });
  if (recentActions.length > 3) recentActions.shift();
}

function isNight(timeOfDay) {
  // Minecraft: 13000 - 23000 là ban đêm (ước lượng chuẩn)
  return timeOfDay >= 13000 && timeOfDay <= 23000;
}

function scanDangerousMobs(bot) {
  const mobs = [];
  for (const id in bot.entities) {
    const e = bot.entities[id];
    if (!e || e.type !== 'mob') continue;
    const name = (e.name || e.displayName || '').toLowerCase();
    if (!DANGEROUS_MOBS.some((m) => name.includes(m))) continue;
    const dist = bot.entity.position.distanceTo(e.position);
    if (dist <= SCAN_RADIUS) {
      mobs.push({
        name,
        position: { x: e.position.x, y: e.position.y, z: e.position.z },
        distance: Number(dist.toFixed(1)),
      });
    }
  }
  return mobs.sort((a, b) => a.distance - b.distance);
}

function scanStrangePlayers(bot) {
  const players = [];
  for (const name in bot.players) {
    if (name === bot.username) continue;
    if (PLAYER_WHITELIST.includes(name)) continue;
    const p = bot.players[name];
    if (!p || !p.entity) continue;
    const dist = bot.entity.position.distanceTo(p.entity.position);
    if (dist <= SCAN_RADIUS) {
      players.push({
        name,
        position: { x: p.entity.position.x, y: p.entity.position.y, z: p.entity.position.z },
        distance: Number(dist.toFixed(1)),
      });
    }
  }
  return players.sort((a, b) => a.distance - b.distance);
}

function buildContext(bot) {
  const timeOfDay = bot.time.timeOfDay;
  return {
    health: bot.health,
    food: bot.food,
    position: {
      x: Math.floor(bot.entity.position.x),
      y: Math.floor(bot.entity.position.y),
      z: Math.floor(bot.entity.position.z),
    },
    timeOfDay,
    isNight: isNight(timeOfDay),
    isRaining: bot.isRaining,
    dangerousMobs: scanDangerousMobs(bot),
    strangePlayers: scanStrangePlayers(bot),
    recentActions: recentActions.map((r) => r.action),
  };
}

module.exports = { buildContext, pushRecentAction };
