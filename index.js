// ============================================================
// BƯỚC 10: FILE CHÍNH - GHÉP TẤT CẢ CÁC MODULE LẠI
// Luồng chạy: Perception -> (Safe Mode? / FLEE ưu tiên?) ->
//             Decision (Colab/Gemini) -> Dispatch action theo state
// ============================================================
const mineflayer = require('mineflayer');
const { pathfinder, Movements } = require('mineflayer-pathfinder');
const config = require('./config');
const logger = require('./logger');
const { buildContext, pushRecentAction } = require('./perception');
const { getDecision, sendStatusWebhook, getManualChatQueue, getPendingCommand } = require('./colabClient');
const { moveTo, randomPatrolPoint, guardLook } = require('./movement');
const { attackMob, fleeFrom } = require('./combat');
const { friendlyGreeting, handleChatAction } = require('./social');
const { doSleep, doChill } = require('./restBehaviors');
const { autoEat, autoEquip, checkSafeMode } = require('./safety');

let bot;
let running = false; // tránh chạy chồng nhiều vòng quyết định cùng lúc
let greetedPlayers = new Set(); // tránh chào đi chào lại liên tục cùng 1 player
let usedFallbackVersion = false; // đã thử version:false (tự dò) hay chưa

function createBot() {
  try {
    bot = mineflayer.createBot({
      host: config.SERVER_HOST,
      port: config.SERVER_PORT,
      username: config.BOT_USERNAME,
      // Nếu MC_VERSION cấu hình (vd '26.2') bị mineflayer từ chối ngay từ lần đầu,
      // lần kết nối lại sẽ tự chuyển sang false để nó tự dò version qua ping server.
      version: usedFallbackVersion ? false : config.MC_VERSION,
    });
  } catch (err) {
    // mineflayer/minecraft-protocol ném lỗi ĐỒNG BỘ ngay tại createBot() khi
    // version không được hỗ trợ, không bắn qua event 'error' -> phải bắt ở đây.
    logger.error(`createBot() lỗi ngay lập tức: ${err.message}`);
    if (!usedFallbackVersion) {
      logger.error('Chuyển sang version: false (tự dò qua ping server) và thử lại ngay.');
      usedFallbackVersion = true;
      setTimeout(createBot, 3000);
    } else {
      logger.error('Đã thử cả version tự dò vẫn lỗi -> thử lại sau 15 giây.');
      setTimeout(createBot, 15000);
    }
    return;
  }

  bot.loadPlugin(pathfinder);

  bot.once('spawn', () => {
    logger.info(`Bot đã spawn vào server (version dùng: ${usedFallbackVersion ? 'tự dò' : config.MC_VERSION}).`);
    const movements = new Movements(bot);
    bot.pathfinder.setMovements(movements);

    startPerceptionLoop();
    startWebhookLoop();
    startManualChatLoop();
  });

  bot.on('death', async () => {
    logger.error('Bot đã chết. Hồi sinh sau 3 giây...');
    await new Promise((r) => setTimeout(r, 3000));
    try {
      bot.chat('/home');
    } catch (e) {}
  });

  bot.on('kicked', (reason) => {
    logger.error(`Bị kick: ${reason}. Kết nối lại sau 10 giây...`);
    setTimeout(createBot, 10000);
  });

  bot.on('end', () => {
    logger.error('Mất kết nối. Kết nối lại sau 10 giây...');
    setTimeout(createBot, 10000);
  });

  bot.on('error', (err) => {
    logger.error(`Lỗi bot: ${err.message}`);
    // Nếu lỗi liên quan tới version không được hỗ trợ, lần sau tự chuyển sang tự dò.
    if (!usedFallbackVersion && /version|protocol/i.test(err.message)) {
      logger.error('Nghi ngờ lỗi do version -> lần kết nối lại sẽ dùng version: false (tự dò).');
      usedFallbackVersion = true;
    }
  });
}

// -------------------- VÒNG LẶP PERCEPTION + DECISION --------------------
function startPerceptionLoop() {
  setInterval(async () => {
    if (running) return; // đang xử lý vòng trước, bỏ qua vòng này
    running = true;
    try {
      await tick();
    } catch (err) {
      logger.error(`Lỗi trong vòng lặp chính: ${err.message}`);
    } finally {
      running = false;
    }
  }, config.PERCEPTION_INTERVAL_MS);
}

async function tick() {
  // 1) Tự động ăn / trang bị trước khi làm gì khác
  await autoEat(bot);
  await autoEquip(bot);

  // 2) Safe Mode có mức ưu tiên tuyệt đối
  if (checkSafeMode(bot)) return;

  const context = buildContext(bot);

  // 3) FLEE ưu tiên cao: creeper hoặc player lạ đến rất gần
  const creeper = context.dangerousMobs.find((m) => m.name.includes('creeper') && m.distance < 8);
  if (creeper) {
    await fleeFrom(bot, creeper.position, context.health < 10);
    pushRecentAction('flee_creeper');
    return;
  }
  const closePlayer = context.strangePlayers.find((p) => p.distance < 5);
  if (closePlayer) {
    await fleeFrom(bot, closePlayer.position, false);
    pushRecentAction('flee_player');
    return;
  }

  // 3B) LỆNH THỦ CÔNG từ Colab — ưu tiên cao hơn quyết định của model,
  // nhưng vẫn dưới Safe Mode/FLEE (an toàn luôn được ưu tiên số 1).
  const command = await getPendingCommand();
  if (command) {
    logger.state(`Lệnh thủ công từ Colab: ${JSON.stringify(command)}`);
    await dispatch(command);
    pushRecentAction('manual_command');
    return; // không hỏi model trong lượt này nữa
  }

  // 4) Player lạ ở khoảng cách gần nhưng chưa đe doạ -> chào thân thiện
  const nearbyPlayer = context.strangePlayers.find((p) => p.distance >= 5 && p.distance <= 12);
  if (nearbyPlayer && !greetedPlayers.has(nearbyPlayer.name)) {
    greetedPlayers.add(nearbyPlayer.name);
    setTimeout(() => greetedPlayers.delete(nearbyPlayer.name), 60000); // reset sau 1 phút
    await friendlyGreeting(bot);
    // không return: tiếp tục hành động dang dở bên dưới (không gọi decision riêng)
  }

  // 5) Gọi Gemini/Colab để quyết định
  const decision = await getDecision(context);
  if (!decision) return;

  logger.state(`State: ${decision.state} | Thought: ${decision.thought}`);
  await dispatch(decision);
}

// -------------------- DISPATCH THEO STATE / ACTION --------------------
async function dispatch(decision) {
  const { state, action } = decision;
  if (!action) return;

  switch (state) {
    case 'ATTACK': {
      const context = buildContext(bot);
      const target = context.dangerousMobs[0];
      if (target) {
        await attackMob(bot, target);
        pushRecentAction('attack');
      }
      break;
    }
    case 'SLEEP':
      await doSleep(bot);
      pushRecentAction('sleep');
      break;
    case 'PATROL': {
      const isNight = bot.time.timeOfDay >= 13000 && bot.time.timeOfDay <= 23000;
      const point = action.target
        ? { x: action.target[0], y: action.target[1], z: action.target[2] }
        : randomPatrolPoint(isNight);
      await moveTo(bot, point, 1);
      await guardLook(bot);
      pushRecentAction('patrol');
      break;
    }
    case 'CHILL':
      await doChill(bot);
      pushRecentAction('chill');
      break;
    case 'FLEE': {
      const context = buildContext(bot);
      const danger = context.dangerousMobs[0] || context.strangePlayers[0];
      if (danger) await fleeFrom(bot, danger.position, context.health < 10);
      pushRecentAction('flee');
      break;
    }
    default:
      logger.error(`State không xác định: ${state}`);
  }

  // Xử lý action.type = "chat" độc lập với state, luôn cần duyệt thủ công
  if (action.type === 'chat') {
    await handleChatAction(bot, action.target);
  } else if (action.type === 'use_bed') {
    await doSleep(bot);
  } else if (action.type === 'move_to' && Array.isArray(action.target)) {
    await moveTo(bot, { x: action.target[0], y: action.target[1], z: action.target[2] });
  }
}

// -------------------- WEBHOOK ĐỊNH KỲ --------------------
function startWebhookLoop() {
  setInterval(() => {
    sendStatusWebhook({
      health: bot.health,
      food: bot.food,
      position: bot.entity.position,
      time: new Date().toISOString(),
    });
  }, config.WEBHOOK_INTERVAL_MS);
}

// -------------------- CHAT THỦ CÔNG TỪ COLAB --------------------
// Người dùng có thể tự gõ tin nhắn trên Colab bất kỳ lúc nào, độc lập
// với luồng quyết định của Gemini. Không cần duyệt vì chính người dùng
// đã chủ động gõ và gửi rồi.
function startManualChatLoop() {
  setInterval(async () => {
    try {
      if (typeof getManualChatQueue !== 'function') {
        logger.error('getManualChatQueue chưa tồn tại trong colabClient.js — kiểm tra lại file đã push lên đúng chưa.');
        return;
      }
      const messages = await getManualChatQueue();
      for (const msg of messages) {
        bot.chat(msg);
        logger.chat(`Gửi tin nhắn thủ công từ Colab: "${msg}"`);
      }
    } catch (err) {
      // Không để lỗi ở đây làm sập cả bot — chỉ log lại rồi bỏ qua vòng này.
      logger.error(`Lỗi trong vòng lặp chat thủ công: ${err.message}`);
    }
  }, 5000);
}

createBot();
