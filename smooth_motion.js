/**
 * ============================================================================
 * COZY APARTMENT — HỆ THỐNG VẬT LÝ DI CHUYỂN & HOẠT ẢNH BƯỚC ĐI SIÊU MƯỢT 60FPS
 * File: smooth_motion.js (Độc lập — không sửa srs.js / localStorage)
 * ============================================================================
 * Đã sửa triệt để lỗi "tốc biến" & chuẩn hóa 60fps:
 *  1. Khóa quyền điều khiển nhân vật tập trung về DUY NHẤT 1 bộ xử lý:
 *     - Chặn keydown/keyup trùng lặp trên cả window & document (capture phase),
 *       vô hiệu hóa TownEngine.keys mỗi frame để không bao giờ cộng dồn tọa độ.
 *     - Bảo vệ vị trí chuẩn (authoritative position) để mỗi khung hình `player`
 *       chỉ được cập nhật vị trí ĐÚNG 1 LẦN.
 *  2. Chống dịch chuyển tức thời & tốc độ ổn định:
 *     - Giới hạn dt = Math.min(dt, 0.033) và maxStep = 4.5px mỗi frame.
 *     - Tốc độ đi bộ ổn định ~155px/giây theo mọi hướng (chuẩn hóa vector đi chéo).
 *  3. Hoạt ảnh bước chân & Camera mượt mà:
 *     - Tăng tốc / giảm tốc mượt mà, bước đi đều đặn theo nhịp chân + nhún nhẹ 2.5px.
 *     - Camera trượt êm theo nhân vật bằng lerp(0.12) (không giật phắt sang vùng khác).
 *
 * Xuất ra global: window.SmoothMotion
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH VẬT LÝ & HOẠT ẢNH (CHUẨN 60FPS, CHỐNG TỐC BIẾN TUYỆT ĐỐI)
  // ==========================================================================
  const CONFIG = {
    // --- Vật lý di chuyển & chống tốc biến ---
    maxDt: 0.033,             // Giới hạn delta time tối đa 0.033s (~30fps floor)
    maxWorldSpeed: 155,       // Tốc độ đi bộ ổn định ~155px/giây
    maxStepPx: 4.5,           // Bước nhảy tối đa mỗi frame = 4.5px (cấm tốc biến)
    accelRate: 12.5,          // Tăng tốc mượt mà khi nhấn giữ phím (1/s)
    decelRate: 11.5,          // Giảm tốc êm ái khi thả phím (1/s)
    stopVelEps: 1.5,          // Ngưỡng cắt vận tốc về 0 hoàn toàn (world px/s)
    waypointSlowRadius: 48,   // Khoảng cách bắt đầu giảm tốc mượt khi tới điểm click (px)
    waypointArriveDist: 4.5,  // Ngưỡng coi như đã tới điểm click (px)

    // --- Camera trượt êm theo nhân vật ---
    cameraLerp: 0.12,         // Hệ số lerp(0.12) chuẩn 60fps

    // --- Chu kỳ bước chân & nhịp nhún ---
    baseWalkCadence: 4.4,     // Nhịp tối thiểu khi bắt đầu bước (rad/s)
    phasePerWorldPx: 0.052,   // Tỉ lệ tăng walkPhase theo vận tốc thực (rad/px)
    moveStartSpeed: 6.0,      // Ngưỡng tốc độ coi là đang bước đi (world px/s)
    walkBlendInRate: 14.0,    // Tốc độ chuyển mượt từ đứng sang đi
    walkBlendOutRate: 11.0,   // Tốc độ chuyển mượt từ đi về đứng thẳng

    // --- Hình thể, nhịp thở, nghiêng thân & lật mặt ---
    bobAmplitudePx: 2.5,      // Nhún nhẹ 2.5px đều đặn theo nhịp chân
    tiltMaxDeg: 2.2,          // Góc nghiêng thân nhẹ theo nhịp bước
    breathAmpY: 0.014,        // Nhịp thở đứng yên scaleY ±1.4%
    breathAmpX: 0.005,        // Bù ngang nhẹ giữ thể tích tự nhiên
    breathSpeed: 2.3,         // Tần số nhịp thở êm dịu (rad/s)
    flipLerpRate: 18.0,       // Tốc độ lật mặt trái/phải mượt mà (1/s)
    flipMinScale: 0.08,       // Tránh scaleX = 0 làm mất sprite trong 1 frame

    // --- Bóng oval co giãn theo độ nhún (không shadowBlur -> giữ 60fps) ---
    footOffsetY: 9.5,
    sitFootOffsetY: 10.5,
    shadowRx: 11.0,
    shadowRy: 3.0,
    shadowShrinkAtPeak: 0.16,
    shadowFadeAtPeak: 0.22,

    // --- Đốm bụi pastel mờ sau gót chân (Object Pool cố định) ---
    dustEnabled: true,
    dustPoolSize: 72,
    dustSpeedThreshold: 105,  // Ngưỡng bước nhanh để thả bụi (world px/s)
    dustMinInterval: 0.16,    // Khoảng cách tối thiểu giữa 2 lần thả bụi (s)
    dustColors: ['#F4E8DA', '#EFE2D4', '#F8E3DF', '#E5EFE3', '#F3ECE2'],
  };

  const DEG_TO_RAD = Math.PI / 180;

  const KEY_TO_DIR = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right',
  };

  // ==========================================================================
  // 2. TRẠNG THÁI HỆ THỐNG (SINGLE AUTHORITY CONTROLLER)
  // ==========================================================================
  const state = {
    enabled: true,
    initialized: false,
    spriteHooked: false,
    engineRegistered: false,
    inputBound: false,

    // Đồng hồ delta time an toàn & khóa cập nhật đúng 1 lần / frame
    lastTs: 0,
    dt: 1 / 60,
    elapsed: 0,
    frameId: 0,
    lastPhysicsFrameId: -1,
    lastPhysicsTs: 0,

    // Trạng thái phím & D-Pad duy nhất
    keys: { up: false, down: false, left: false, right: false },
    dpad: { up: false, down: false, left: false, right: false },
    allowSyntheticKeyup: false,
    lastKeyInputTs: 0,

    // Vận tốc World mượt (px/s) & vị trí chuẩn chống ghi đè / tốc biến
    playerWorldVx: 0,
    playerWorldVy: 0,
    playerVelGx: 0,
    playerVelGy: 0,
    playerSpeed: 0,
    hasAuthPos: false,
    authX: 0,
    authY: 0,
    authGx: 0,
    authGy: 0,
    wasIndoor: false,

    // Trạng thái Camera lerp(0.12)
    hasCamPos: false,
    camX: 0,
    camY: 0,

    // Bảng theo dõi chuyển động cho Chủ nhà & cư dân
    entities: new Map(),
    nextEntityUid: 1,

    // Pool hạt bụi pastel (0 GC khi chạy)
    dustPool: [],
    dustActiveCount: 0,
  };

  for (let i = 0; i < CONFIG.dustPoolSize; i += 1) {
    state.dustPool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r0: 2.0,
      r1: 4.8,
      alpha0: 0.45,
      life: 0,
      maxLife: 0.42,
      color: CONFIG.dustColors[0],
      sortKey: 0,
    });
  }

  // ==========================================================================
  // 3. HÀM TOÁN HỌC & TIỆN ÍCH HỆ TỌA ĐỘ ISOMETRIC
  // ==========================================================================
  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function expLerp(current, target, rate, dt) {
    if (dt <= 0) return current;
    const t = 1 - Math.exp(-rate * dt);
    return current + (target - current) * t;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function isTextInputActive() {
    const el = global.document?.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function isBlockingOverlayOpen() {
    if (global.CozyBridge?.isAnyModalOpen?.()) return true;
    const doc = global.document;
    if (!doc) return false;
    return Boolean(
      doc.querySelector(
        '.modal.open, .modal.is-open, .modal.show, .srs-modal.open, .sol-confession-card.is-open, .rl-dialogue-card.is-open, .lu-backdrop:not([hidden])'
      )
    );
  }

  function isIndoorMode() {
    return Boolean(
      global.LandlordRoam &&
      typeof global.LandlordRoam.isIndoor === 'function' &&
      global.LandlordRoam.isIndoor()
    );
  }

  function getIsoMetrics() {
    const iso = global.BUILDING_CONFIG?.iso;
    const tileW = Number(iso?.tileW) || 92;
    const tileH = Number(iso?.tileH) || 46;
    const mapCols = Number(iso?.mapCols) || 51;
    const mapRows = Number(iso?.mapRows) || 17;
    return {
      tileW,
      tileH,
      halfW: tileW * 0.5,
      halfH: tileH * 0.5,
      mapCols,
      mapRows,
    };
  }

  function isoToWorld(gx, gy) {
    if (global.TownEngine && typeof global.TownEngine.isoToWorld === 'function') {
      return global.TownEngine.isoToWorld(gx, gy);
    }
    const m = getIsoMetrics();
    return {
      x: (gx - gy) * m.halfW,
      y: (gx + gy) * m.halfH,
    };
  }

  function worldToIso(wx, wy) {
    if (global.TownEngine && typeof global.TownEngine.worldToIso === 'function') {
      return global.TownEngine.worldToIso(wx, wy);
    }
    const m = getIsoMetrics();
    const a = wx / m.halfW;
    const b = wy / m.halfH;
    return {
      gx: (a + b) * 0.5,
      gy: (b - a) * 0.5,
    };
  }

  function getWalkableBounds() {
    const b = global.TownEngine?.walkableBounds;
    if (b && Number.isFinite(b.minGx) && Number.isFinite(b.maxGx)) {
      return b;
    }
    const m = getIsoMetrics();
    return {
      minGx: 0.35,
      maxGx: m.mapCols - 0.35,
      minGy: 0.35,
      maxGy: m.mapRows - 0.35,
    };
  }

  function clearAllLocalKeys() {
    state.keys.up = false;
    state.keys.down = false;
    state.keys.left = false;
    state.keys.right = false;
    state.dpad.up = false;
    state.dpad.down = false;
    state.dpad.left = false;
    state.dpad.right = false;
  }

  /**
   * Vô hiệu hóa trạng thái phím của các bộ điều khiển cũ (TownEngine.keys)
   * để đảm bảo tuyệt đối không cộng dồn tọa độ từ listener khác.
   */
  function suppressExternalKeyState() {
    const engine = global.TownEngine;
    if (engine && engine.keys) {
      engine.keys.up = false;
      engine.keys.down = false;
      engine.keys.left = false;
      engine.keys.right = false;
      engine.keys.ArrowUp = false;
      engine.keys.ArrowDown = false;
      engine.keys.ArrowLeft = false;
      engine.keys.ArrowRight = false;
      engine.keys.w = false;
      engine.keys.a = false;
      engine.keys.s = false;
      engine.keys.d = false;
    }
  }

  function releaseExternalOutdoorKeys() {
    state.allowSyntheticKeyup = true;
    const pairs = [
      ['ArrowUp', 'ArrowUp'],
      ['ArrowDown', 'ArrowDown'],
      ['ArrowLeft', 'ArrowLeft'],
      ['ArrowRight', 'ArrowRight'],
      ['w', 'KeyW'],
      ['s', 'KeyS'],
      ['a', 'KeyA'],
      ['d', 'KeyD'],
    ];
    for (let i = 0; i < pairs.length; i += 1) {
      try {
        global.dispatchEvent(new KeyboardEvent('keyup', { key: pairs[i][0], code: pairs[i][1], bubbles: true }));
      } catch {
        /* ignore */
      }
    }
    state.allowSyntheticKeyup = false;
    suppressExternalKeyState();
  }

  // ==========================================================================
  // 4. HỆ THỐNG HẠT BỤI PASTEL MỜ SAU GÓT CHÂN (OBJECT POOL 60FPS)
  // ==========================================================================
  function spawnDustPuffs(footX, footY, vx, vy, count) {
    if (!CONFIG.dustEnabled) return;
    const n = count || 1;
    const spd = Math.hypot(vx, vy) || 1;
    const backX = -vx / spd;
    const backY = -vy / spd;
    const iso = worldToIso(footX, footY);
    const sortKey = iso.gx + iso.gy - 0.04;

    let spawned = 0;
    for (let i = 0; i < state.dustPool.length && spawned < n; i += 1) {
      const p = state.dustPool[i];
      if (p.active) continue;

      const spread = (Math.random() - 0.5) * 7;
      const sideX = -backY * spread;
      const sideY = backX * spread * 0.5;

      p.active = true;
      p.x = footX + backX * (5 + Math.random() * 4) + sideX;
      p.y = footY + backY * (2.5 + Math.random() * 2) + sideY;
      p.vx = backX * (12 + Math.random() * 12) + (Math.random() - 0.5) * 8;
      p.vy = backY * (5 + Math.random() * 6) - (6 + Math.random() * 7);
      p.r0 = 1.8 + Math.random() * 1.2;
      p.r1 = p.r0 + 2.0 + Math.random() * 1.6;
      p.alpha0 = 0.42 + Math.random() * 0.14;
      p.maxLife = 0.34 + Math.random() * 0.16;
      p.life = p.maxLife;
      p.color = CONFIG.dustColors[(Math.random() * CONFIG.dustColors.length) | 0];
      p.sortKey = sortKey;

      spawned += 1;
      state.dustActiveCount += 1;
    }
  }

  function updateDustPool(dt) {
    if (state.dustActiveCount <= 0) return;
    let alive = 0;
    const drag = Math.exp(-3.6 * dt);
    for (let i = 0; i < state.dustPool.length; i += 1) {
      const p = state.dustPool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      alive += 1;
    }
    state.dustActiveCount = alive;
  }

  function drawDustPuffs(ctx) {
    if (state.dustActiveCount <= 0) return;
    ctx.save();
    for (let i = 0; i < state.dustPool.length; i += 1) {
      const p = state.dustPool[i];
      if (!p.active) continue;
      const progress = 1 - p.life / p.maxLife;
      const easeOut = 1 - (1 - progress) * (1 - progress);
      const radius = p.r0 + (p.r1 - p.r0) * easeOut;
      const alpha = p.alpha0 * (1 - progress) * (1 - progress * 0.35);
      if (alpha <= 0.01) continue;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 5. BỘ XỬ LÝ DI CHUYỂN DUY NHẤT (1 LẦN/FRAME, MAX STEP 4.5PX, 155PX/S)
  // ==========================================================================
  function getActiveOutdoorDirs() {
    if (!state.enabled || isTextInputActive() || isBlockingOverlayOpen() || isIndoorMode()) {
      return { up: false, down: false, left: false, right: false };
    }
    return {
      up: Boolean(state.keys.up || state.dpad.up),
      down: Boolean(state.keys.down || state.dpad.down),
      left: Boolean(state.keys.left || state.dpad.left),
      right: Boolean(state.keys.right || state.dpad.right),
    };
  }

  function syncAuthFromPlayer(player) {
    if (!player) return;
    if (Number.isFinite(player.gx) && Number.isFinite(player.gy)) {
      const w = isoToWorld(player.gx, player.gy);
      state.authGx = player.gx;
      state.authGy = player.gy;
      state.authX = Number.isFinite(player.x) ? player.x : w.x;
      state.authY = Number.isFinite(player.y) ? player.y : w.y;
      state.hasAuthPos = true;
    } else if (Number.isFinite(player.x) && Number.isFinite(player.y)) {
      const iso = worldToIso(player.x, player.y);
      state.authX = player.x;
      state.authY = player.y;
      state.authGx = iso.gx;
      state.authGy = iso.gy;
      state.hasAuthPos = true;
    }
  }

  function applyAuthToPlayer(player) {
    player.gx = state.authGx;
    player.gy = state.authGy;
    player.x = state.authX;
    player.y = state.authY;
  }

  function updateSmoothCamera(engine, player, dt) {
    const cam = engine?.camera;
    if (!cam || !player) return;
    if (!Number.isFinite(cam.x) || !Number.isFinite(cam.y)) return;

    // Nếu người chơi đang kéo camera thủ công bằng chuột -> đồng bộ vị trí thực
    if (cam.isDragging) {
      state.camX = cam.x;
      state.camY = cam.y;
      state.hasCamPos = true;
      return;
    }

    if (!state.hasCamPos) {
      state.camX = cam.x;
      state.camY = cam.y;
      state.hasCamPos = true;
    }

    // Chỉ trượt êm theo nhân vật khi bật chế độ theo dõi chủ nhà
    if (cam.followLandlord === false) {
      state.camX = cam.x;
      state.camY = cam.y;
      return;
    }

    const targetX = Number.isFinite(player.x) ? player.x : state.authX;
    const targetY = Number.isFinite(player.y) ? player.y : state.authY;

    // Quy đổi lerp(0.12) chuẩn 60fps để mượt đồng đều ở mọi tần số quét
    const factor = 1 - Math.pow(1 - CONFIG.cameraLerp, clamp(dt * 60, 0.25, 2.0));
    state.camX = lerp(state.camX, targetX, factor);
    state.camY = lerp(state.camY, targetY, factor);

    // Chặn tuyệt đối trường hợp camera giật phắt vì script khác ghi đè
    cam.x = state.camX;
    cam.y = state.camY;
    if (Number.isFinite(cam.targetX)) cam.targetX = targetX;
    if (Number.isFinite(cam.targetY)) cam.targetY = targetY;
  }

  /**
   * Cập nhật vị trí nhân vật ĐÚNG 1 LẦN mỗi khung hình:
   * - Vô hiệu hóa TownEngine.keys mỗi frame để chặn cộng dồn tọa độ.
   * - Giữ vận tốc ổn định ~155px/giây theo mọi hướng trên trục Isometric.
   * - Kẹp bước nhảy tối đa mỗi frame <= 4.5px (cấm tốc biến tuyệt đối).
   */
  function updatePlayerPhysics(dt) {
    const engine = global.TownEngine;
    const player = engine?.player;
    if (!player) return;

    // Khóa chặt: mỗi frame chỉ cập nhật vị trí player ĐÚNG 1 LẦN
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (state.lastPhysicsFrameId === state.frameId || now - state.lastPhysicsTs < 2) {
      return;
    }
    state.lastPhysicsFrameId = state.frameId;
    state.lastPhysicsTs = now;

    // Khi đang ở trong tòa nhà (indoor), nhường quyền cho LandlordRoam
    const indoor = isIndoorMode();
    if (indoor) {
      state.wasIndoor = true;
      state.playerWorldVx = 0;
      state.playerWorldVy = 0;
      state.playerVelGx = 0;
      state.playerVelGy = 0;
      state.playerSpeed = 0;
      state.hasAuthPos = false;
      state.hasCamPos = false;
      return;
    }

    if (state.wasIndoor || !state.hasAuthPos) {
      state.wasIndoor = false;
      syncAuthFromPlayer(player);
    }

    // Luôn dọn TownEngine.keys để ngăn engine cũ cộng thêm bước di chuyển
    suppressExternalKeyState();

    const dirs = getActiveOutdoorDirs();
    const inGx = (dirs.right ? 1 : 0) - (dirs.left ? 1 : 0);
    const inGy = (dirs.down ? 1 : 0) - (dirs.up ? 1 : 0);
    const hasKeyInput = inGx !== 0 || inGy !== 0;

    if (hasKeyInput) {
      state.lastKeyInputTs = now;
      if (Array.isArray(player.waypoints) && player.waypoints.length > 0) {
        player.waypoints.length = 0;
      }
      if (engine.camera && !engine.camera.isDragging) {
        engine.camera.followLandlord = true;
      }
    }

    const hasWaypoints = !hasKeyInput && Array.isArray(player.waypoints) && player.waypoints.length > 0;
    const underKeyboardAuthority =
      hasKeyInput ||
      state.playerSpeed > CONFIG.stopVelEps ||
      now - state.lastKeyInputTs < 280;

    // Nếu không phải điều khiển bằng phím và không đang đi waypoint, kiểm tra xem
    // engine có dịch chuyển hợp lệ không (ví dụ dịch chuyển khi vừa ra khỏi cửa)
    if (!underKeyboardAuthority && !hasWaypoints) {
      const extDx = (Number.isFinite(player.x) ? player.x : state.authX) - state.authX;
      const extDy = (Number.isFinite(player.y) ? player.y : state.authY) - state.authY;
      const extDist = Math.hypot(extDx, extDy);
      if (extDist > 0.01 && extDist <= CONFIG.maxStepPx) {
        syncAuthFromPlayer(player);
      } else if (extDist > CONFIG.maxStepPx) {
        // Ngăn nhảy tức thời ngoài ý muốn: kẹp bước tối đa 4.5px về phía đích
        const scale = CONFIG.maxStepPx / extDist;
        const clampedX = state.authX + extDx * scale;
        const clampedY = state.authY + extDy * scale;
        const iso = worldToIso(clampedX, clampedY);
        const bounds = getWalkableBounds();
        state.authGx = clamp(iso.gx, bounds.minGx, bounds.maxGx);
        state.authGy = clamp(iso.gy, bounds.minGy, bounds.maxGy);
        const w = isoToWorld(state.authGx, state.authGy);
        state.authX = w.x;
        state.authY = w.y;
        applyAuthToPlayer(player);
      }
      updateSmoothCamera(engine, player, dt);
      return;
    }

    // Khi SmoothMotion đang cầm quyền, loại bỏ mọi thay đổi vị trí trái phép từ listener khác
    applyAuthToPlayer(player);

    // Tính vector vận tốc mục tiêu (World px/s) ổn định 155px/giây
    let targetVx = 0;
    let targetVy = 0;

    if (hasKeyInput) {
      const m = getIsoMetrics();
      const rawWx = (inGx - inGy) * m.halfW;
      const rawWy = (inGx + inGy) * m.halfH;
      const rawLen = Math.hypot(rawWx, rawWy) || 1;
      targetVx = (rawWx / rawLen) * CONFIG.maxWorldSpeed;
      targetVy = (rawWy / rawLen) * CONFIG.maxWorldSpeed;
    } else if (hasWaypoints) {
      const wp = player.waypoints[0];
      if (wp && Number.isFinite(wp.gx) && Number.isFinite(wp.gy)) {
        const wpWorld = isoToWorld(wp.gx, wp.gy);
        const dwx = wpWorld.x - state.authX;
        const dwy = wpWorld.y - state.authY;
        const dist = Math.hypot(dwx, dwy);
        if (dist <= CONFIG.waypointArriveDist) {
          player.waypoints.shift();
        } else {
          const slowFactor = clamp(dist / CONFIG.waypointSlowRadius, 0.3, 1);
          const spd = CONFIG.maxWorldSpeed * slowFactor;
          targetVx = (dwx / dist) * spd;
          targetVy = (dwy / dist) * spd;
        }
      }
    }

    // Nội suy gia tốc / giảm tốc siêu mượt
    const accelerating = hasKeyInput || (hasWaypoints && (targetVx !== 0 || targetVy !== 0));
    const rate = accelerating ? CONFIG.accelRate : CONFIG.decelRate;

    state.playerWorldVx = expLerp(state.playerWorldVx, targetVx, rate, dt);
    state.playerWorldVy = expLerp(state.playerWorldVy, targetVy, rate, dt);

    const curSpeed = Math.hypot(state.playerWorldVx, state.playerWorldVy);
    if (!accelerating && curSpeed < CONFIG.stopVelEps) {
      state.playerWorldVx = 0;
      state.playerWorldVy = 0;
      state.playerSpeed = 0;
    } else if (curSpeed > CONFIG.maxWorldSpeed) {
      const cap = CONFIG.maxWorldSpeed / curSpeed;
      state.playerWorldVx *= cap;
      state.playerWorldVy *= cap;
      state.playerSpeed = CONFIG.maxWorldSpeed;
    } else {
      state.playerSpeed = curSpeed;
    }

    // Tính bước dịch chuyển trong frame hiện tại & KẸP TUYỆT ĐỐI <= maxStepPx (4.5px)
    let stepDx = state.playerWorldVx * dt;
    let stepDy = state.playerWorldVy * dt;
    const stepDist = Math.hypot(stepDx, stepDy);

    if (stepDist > CONFIG.maxStepPx) {
      const clampRatio = CONFIG.maxStepPx / stepDist;
      stepDx *= clampRatio;
      stepDy *= clampRatio;
    }

    if (stepDist > 0.0001) {
      const nextWorldX = state.authX + stepDx;
      const nextWorldY = state.authY + stepDy;
      const nextIso = worldToIso(nextWorldX, nextWorldY);
      const bounds = getWalkableBounds();

      const clampedGx = clamp(nextIso.gx, bounds.minGx, bounds.maxGx);
      const clampedGy = clamp(nextIso.gy, bounds.minGy, bounds.maxGy);

      if (clampedGx !== nextIso.gx || clampedGy !== nextIso.gy) {
        // Chạm mép bản đồ -> triệt tiêu phần vận tốc thừa
        state.playerWorldVx *= 0.4;
        state.playerWorldVy *= 0.4;
      }

      state.authGx = clampedGx;
      state.authGy = clampedGy;
      const finalWorld = isoToWorld(clampedGx, clampedGy);
      state.authX = finalWorld.x;
      state.authY = finalWorld.y;

      applyAuthToPlayer(player);
    }

    // Đồng bộ vận tốc & hướng mặt cho sprites / engine
    const m = getIsoMetrics();
    state.playerVelGx = (state.playerWorldVx / m.halfW + state.playerWorldVy / m.halfH) * 0.5;
    state.playerVelGy = (state.playerWorldVy / m.halfH - state.playerWorldVx / m.halfW) * 0.5;

    player.vx = state.playerWorldVx;
    player.vy = state.playerWorldVy;

    if (state.playerSpeed > CONFIG.moveStartSpeed) {
      player.moving = true;
      if (Math.abs(state.playerWorldVx) > 2.5) {
        player.facingLeft = state.playerWorldVx < 0;
      }
    } else {
      player.moving = false;
    }

    // Trượt camera êm ái theo nhân vật bằng lerp(0.12)
    updateSmoothCamera(engine, player, dt);
  }

  // ==========================================================================
  // 6. HOẠT ẢNH BƯỚC CHÂN ĐỀU ĐẶN & NHÚN NHẸ 2.5PX CHO NHÂN VẬT
  // ==========================================================================
  function createEntityMotion(key, charId, x, y, flipX) {
    const dir = flipX ? -1 : 1;
    return {
      key,
      charId,
      lastX: x,
      lastY: y,
      smoothVx: 0,
      smoothVy: 0,
      speed: 0,
      walkPhase: 0,
      walkBlend: 0,
      breathPhase: Math.random() * Math.PI * 2,
      facingScaleX: dir,
      targetDir: dir,
      lastStepHalf: 0,
      dustCooldown: 0,
      lastSeenFrame: state.frameId,
      lastSeenTime: state.elapsed,
    };
  }

  function resolveEntityMotion(charId, x, y, opts) {
    const explicitId = opts && (opts.entityId || opts.residentId || opts.id);
    if (explicitId) {
      const key = `${charId}#${explicitId}`;
      let ent = state.entities.get(key);
      if (!ent) {
        ent = createEntityMotion(key, charId, x, y, Boolean(opts.flipX));
        state.entities.set(key, ent);
      }
      return ent;
    }

    if (charId === 'landlord') {
      const key = 'landlord#main';
      let ent = state.entities.get(key);
      if (!ent) {
        ent = createEntityMotion(key, charId, x, y, Boolean(opts && opts.flipX));
        state.entities.set(key, ent);
      }
      return ent;
    }

    let best = null;
    let bestDistSq = 95 * 95;
    state.entities.forEach((ent) => {
      if (ent.charId !== charId) return;
      if (ent.lastSeenFrame === state.frameId) return;
      const dx = x - ent.lastX;
      const dy = y - ent.lastY;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = ent;
      }
    });

    if (best) return best;

    const newKey = `${charId}#auto_${state.nextEntityUid++}`;
    const created = createEntityMotion(newKey, charId, x, y, Boolean(opts && opts.flipX));
    state.entities.set(newKey, created);
    return created;
  }

  function updateEntityMotion(ent, charId, frame, x, y, sc, opts) {
    const dt = state.dt;
    const isSameFrame = ent.lastSeenFrame === state.frameId;
    const isSitOrSleep = frame === 'sit' || frame === 'sleep';

    if (!isSameFrame) {
      let rawVx = 0;
      let rawVy = 0;

      if (charId === 'landlord' && !isIndoorMode()) {
        rawVx = state.playerWorldVx;
        rawVy = state.playerWorldVy;
      } else {
        const dx = x - ent.lastX;
        const dy = y - ent.lastY;
        if (Math.hypot(dx, dy) < 90 && dt > 0.0001) {
          rawVx = dx / dt;
          rawVy = dy / dt;
        }
      }

      const velRate = Math.hypot(rawVx, rawVy) > ent.speed ? 16.0 : 12.0;
      ent.smoothVx = expLerp(ent.smoothVx, rawVx, velRate, dt);
      ent.smoothVy = expLerp(ent.smoothVy, rawVy, velRate, dt);
      ent.speed = Math.hypot(ent.smoothVx, ent.smoothVy);
      if (ent.speed < 2.0) {
        ent.smoothVx = 0;
        ent.smoothVy = 0;
        ent.speed = 0;
      }

      const isMoving = !isSitOrSleep && ent.speed > CONFIG.moveStartSpeed;

      if (isMoving) {
        const cadence = CONFIG.baseWalkCadence + ent.speed * CONFIG.phasePerWorldPx;
        ent.walkPhase += dt * cadence;
        ent.walkBlend = expLerp(ent.walkBlend, 1, CONFIG.walkBlendInRate, dt);

        ent.dustCooldown = Math.max(0, ent.dustCooldown - dt);
        const stepHalf = Math.floor(ent.walkPhase / Math.PI);
        if (
          stepHalf !== ent.lastStepHalf &&
          ent.speed >= CONFIG.dustSpeedThreshold &&
          ent.dustCooldown <= 0
        ) {
          ent.lastStepHalf = stepHalf;
          ent.dustCooldown = CONFIG.dustMinInterval;
          const puffCount = ent.speed >= CONFIG.dustSpeedThreshold * 1.3 ? 2 : 1;
          spawnDustPuffs(x, y - CONFIG.footOffsetY * sc, ent.smoothVx, ent.smoothVy, puffCount);
        }
      } else {
        ent.walkBlend = expLerp(ent.walkBlend, 0, CONFIG.walkBlendOutRate, dt);
        if (ent.walkBlend < 0.01) ent.walkBlend = 0;
        const nearestRest = Math.round(ent.walkPhase / Math.PI) * Math.PI;
        ent.walkPhase = expLerp(ent.walkPhase, nearestRest, 10.0, dt);
        ent.lastStepHalf = Math.floor(ent.walkPhase / Math.PI);
        ent.dustCooldown = Math.max(0, ent.dustCooldown - dt);
      }

      ent.breathPhase += dt * CONFIG.breathSpeed;

      if (Math.abs(ent.smoothVx) > 4.0 && !isSitOrSleep) {
        ent.targetDir = ent.smoothVx < 0 ? -1 : 1;
      } else if (opts && opts.flipX !== undefined) {
        ent.targetDir = opts.flipX ? -1 : 1;
      }

      ent.facingScaleX = expLerp(ent.facingScaleX, ent.targetDir, CONFIG.flipLerpRate, dt);
      if (Math.abs(ent.facingScaleX) < CONFIG.flipMinScale) {
        ent.facingScaleX = (ent.targetDir >= 0 ? 1 : -1) * CONFIG.flipMinScale;
      }

      ent.lastX = x;
      ent.lastY = y;
      ent.lastSeenFrame = state.frameId;
      ent.lastSeenTime = state.elapsed;
    }

    const wb = isSitOrSleep ? 0 : ent.walkBlend;
    const sinPhase = Math.sin(ent.walkPhase);

    // Nhún nhẹ đều đặn 2.5px theo nhịp bước chân
    const bobY = Math.abs(sinPhase) * CONFIG.bobAmplitudePx * wb;
    const tiltRad = sinPhase * (CONFIG.tiltMaxDeg * DEG_TO_RAD) * wb;

    const idleWeight = 1 - wb;
    const breathWave = Math.sin(ent.breathPhase);
    const scaleY = 1 + breathWave * CONFIG.breathAmpY * idleWeight;
    const scaleX = 1 - breathWave * CONFIG.breathAmpX * idleWeight;

    let resolvedFrame = frame;
    if (!isSitOrSleep && frame !== 'happy' && frame !== 'surprised') {
      if (wb > 0.22) {
        resolvedFrame = sinPhase >= 0 ? 'walk1' : 'walk2';
      } else if (frame === 'walk1' || frame === 'walk2') {
        resolvedFrame = 'idle';
      }
    }

    return {
      bobY,
      tiltRad,
      scaleX,
      scaleY,
      facingScaleX: ent.facingScaleX,
      walkBlend: wb,
      resolvedFrame,
    };
  }

  function pruneStaleEntities() {
    if (state.entities.size <= 48) return;
    const cutoff = state.elapsed - 12;
    state.entities.forEach((ent, key) => {
      if (key !== 'landlord#main' && ent.lastSeenTime < cutoff) {
        state.entities.delete(key);
      }
    });
  }

  // ==========================================================================
  // 7. VẼ BÓNG OVAL CO GIÃN & BỌC ChibiSprites.draw SIÊU MƯỢT
  // ==========================================================================
  function drawDynamicOvalShadow(ctx, x, y, sc, bobY, isSit) {
    const bobRatio = clamp(bobY / CONFIG.bobAmplitudePx, 0, 1);
    const shrink = 1 - bobRatio * CONFIG.shadowShrinkAtPeak;
    const fade = 1 - bobRatio * CONFIG.shadowFadeAtPeak;

    const baseRx = (isSit ? CONFIG.shadowRx * 0.85 : CONFIG.shadowRx) * sc * shrink;
    const baseRy = CONFIG.shadowRy * sc * shrink;
    const sy = y - (isSit ? CONFIG.sitFootOffsetY : CONFIG.footOffsetY) * sc;

    ctx.save();
    ctx.fillStyle = `rgba(82, 59, 49, ${(0.11 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, sy, baseRx, baseRy, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(82, 59, 49, ${(0.14 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, sy, baseRx * 0.62, baseRy * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function hookChibiSprites() {
    if (state.spriteHooked) return true;
    const sprites = global.ChibiSprites;
    if (!sprites || typeof sprites.draw !== 'function' || typeof sprites.getSprite !== 'function') {
      return false;
    }

    const originalDraw = sprites.draw;

    sprites.draw = function smoothDraw(ctx, charId, frame, x, y, opts = {}) {
      if (!state.enabled || (opts && opts.raw)) {
        return originalDraw.call(sprites, ctx, charId, frame, x, y, opts);
      }

      tickFrameClock();

      const sc = opts.scale !== undefined ? opts.scale : 1;
      const anc = opts.anchorBottomCenter !== false;
      const sticker = Boolean(opts.sticker);
      const wantShadow = opts.shadow !== undefined ? Boolean(opts.shadow) : !sticker;
      const isSit = frame === 'sit';

      const ent = resolveEntityMotion(charId, x, y, opts);
      const anim = updateEntityMotion(ent, charId, frame, x, y, sc, opts);

      if (wantShadow && anc) {
        drawDynamicOvalShadow(ctx, x, y, sc, anim.bobY, isSit);
      }

      const spriteOpts = {
        sticker,
        shadow: wantShadow && !anc ? true : false,
      };
      const sprite = sprites.getSprite(charId, anim.resolvedFrame, spriteOpts);
      const w = (sprites.DISPLAY_WIDTH || 64) * sc;
      const h = (sprites.DISPLAY_HEIGHT || 80) * sc;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';

      if (anc) {
        ctx.translate(x, y - anim.bobY * sc);
        ctx.rotate(anim.tiltRad);
        ctx.scale(anim.facingScaleX * anim.scaleX, anim.scaleY);
        ctx.drawImage(sprite, -w * 0.5, -h, w, h);
      } else {
        ctx.translate(x + w * 0.5, y + h - anim.bobY * sc);
        ctx.rotate(anim.tiltRad);
        ctx.scale(anim.facingScaleX * anim.scaleX, anim.scaleY);
        ctx.drawImage(sprite, -w * 0.5, -h, w, h);
      }
      ctx.restore();

      if (opts.pet && typeof sprites.drawPetSprite === 'function') {
        const petType = typeof opts.pet === 'string' ? opts.pet : 'tabbyCat';
        const facingLeftNow = anim.facingScaleX < 0;
        const side = opts.petSide !== undefined ? opts.petSide : (facingLeftNow ? 1 : -1);
        const petBob = Math.abs(Math.sin(ent.walkPhase + 0.9)) * 2.0 * anim.walkBlend * sc;
        sprites.drawPetSprite(
          ctx,
          petType,
          anim.resolvedFrame,
          x + side * 22 * sc,
          y - 1 * sc - petBob,
          {
            scale: sc * (opts.petScale || 0.92),
            flipX: facingLeftNow,
            anchorBottomCenter: anc,
          }
        );
      }
    };

    state.spriteHooked = true;
    return true;
  }

  // ==========================================================================
  // 8. VÒNG CẬP NHẬT FRAME & ĐĂNG KÝ VÀO TownEngine
  // ==========================================================================
  function tickFrameClock() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!state.lastTs) {
      state.lastTs = now;
      state.dt = 1 / 60;
      state.frameId += 1;
      return;
    }
    const rawDt = (now - state.lastTs) / 1000;
    if (rawDt < 0.002) return;

    // Kẹp dt = Math.min(dt, 0.033) chống nhảy cóc khi lag frame hoặc chuyển tab
    state.dt = Math.min(Math.max(rawDt, 0), CONFIG.maxDt);
    state.lastTs = now;
    state.elapsed += state.dt;
    state.frameId += 1;
  }

  function stepMotionFrame() {
    tickFrameClock();
    if (!state.enabled) return;

    updatePlayerPhysics(state.dt);
    updateDustPool(state.dt);

    if (state.frameId % 180 === 0) {
      pruneStaleEntities();
    }
  }

  function collectMotionDrawables(drawables) {
    stepMotionFrame();

    if (state.dustActiveCount > 0) {
      let minSort = Infinity;
      for (let i = 0; i < state.dustPool.length; i += 1) {
        if (state.dustPool[i].active && state.dustPool[i].sortKey < minSort) {
          minSort = state.dustPool[i].sortKey;
        }
      }
      drawables.push({
        sortKey: Number.isFinite(minSort) ? minSort : 0,
        draw: (c) => drawDustPuffs(c),
      });
    }
  }

  // ==========================================================================
  // 9. KHÓA BẮT PHÍM ↑ ↓ ← → / WASD & D-PAD TẬP TRUNG (CHẶN LISTENER TRÙNG LẶP)
  // ==========================================================================
  function handleDirectionalKeyDown(e) {
    if (!state.enabled || isTextInputActive() || isBlockingOverlayOpen()) return;
    if (isIndoorMode()) return;

    const dir = KEY_TO_DIR[e.key] || KEY_TO_DIR[e.code];
    if (!dir) return;

    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
    e.stopPropagation();

    // Bỏ qua sự kiện key-repeat để tuyệt đối không tạo bước nhảy lặp trên keydown
    if (!e.repeat) {
      state.keys[dir] = true;
      state.lastKeyInputTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      global.document?.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.add('is-pressed');
    } else {
      state.keys[dir] = true;
    }

    suppressExternalKeyState();
  }

  function handleDirectionalKeyUp(e) {
    if (state.allowSyntheticKeyup) return;
    const dir = KEY_TO_DIR[e.key] || KEY_TO_DIR[e.code];
    if (!dir) return;

    if (state.keys[dir]) {
      state.keys[dir] = false;
      global.document?.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.remove('is-pressed');
    }
    if (state.enabled && !isIndoorMode()) {
      e.stopImmediatePropagation();
      e.stopPropagation();
      suppressExternalKeyState();
    }
  }

  function bindInputHandlers() {
    if (state.inputBound || typeof global.addEventListener !== 'function') return;
    state.inputBound = true;

    // Bắt ở capture phase trên window (mức cao nhất) để vô hiệu hóa mọi listener trùng lặp phía sau
    global.addEventListener('keydown', handleDirectionalKeyDown, true);
    global.addEventListener('keyup', handleDirectionalKeyUp, true);

    global.addEventListener('blur', () => {
      clearAllLocalKeys();
      suppressExternalKeyState();
    });

    if (global.document) {
      global.document.addEventListener('visibilitychange', () => {
        if (global.document.hidden) {
          clearAllLocalKeys();
          suppressExternalKeyState();
        }
      });
    }

    const bindDpad = () => {
      const doc = global.document;
      if (!doc) return;
      doc.querySelectorAll('.key-btn[data-dir]').forEach((btn) => {
        if (btn._smDpadBound) return;
        btn._smDpadBound = true;
        const dir = btn.dataset.dir;
        if (!dir) return;

        const onPress = (e) => {
          if (!state.enabled || isIndoorMode()) return;
          if (e.cancelable) e.preventDefault();
          e.stopImmediatePropagation();
          state.dpad[dir] = true;
          state.lastKeyInputTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          btn.classList.add('is-pressed');
          suppressExternalKeyState();
        };
        const onRelease = () => {
          if (state.dpad[dir]) {
            state.dpad[dir] = false;
            btn.classList.remove('is-pressed');
          }
        };

        btn.addEventListener('mousedown', onPress, true);
        btn.addEventListener('touchstart', onPress, { capture: true, passive: false });
        btn.addEventListener('mouseup', onRelease, true);
        btn.addEventListener('mouseleave', onRelease, true);
        btn.addEventListener('touchend', onRelease, true);
        btn.addEventListener('touchcancel', onRelease, true);
      });
    };

    bindDpad();
    global.addEventListener('mouseup', () => {
      state.dpad.up = state.dpad.down = state.dpad.left = state.dpad.right = false;
    });
  }

  // ==========================================================================
  // 10. KHỞI TẠO AN TOÀN
  // ==========================================================================
  function registerIntoEngine() {
    hookChibiSprites();
    bindInputHandlers();

    if (state.engineRegistered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerDrawables !== 'function') return false;

    releaseExternalOutdoorKeys();
    if (engine.player) syncAuthFromPlayer(engine.player);
    engine.registerDrawables(collectMotionDrawables);
    state.engineRegistered = true;
    state.initialized = true;
    return true;
  }

  function bootstrap() {
    if (registerIntoEngine() && state.spriteHooked) return;

    let tries = 0;
    const timer = global.setInterval(() => {
      tries += 1;
      const engOk = registerIntoEngine();
      const sprOk = hookChibiSprites();
      if ((engOk && sprOk) || tries >= 120) {
        global.clearInterval(timer);
      }
    }, 80);
  }

  // ==========================================================================
  // 11. PUBLIC API: window.SmoothMotion
  // ==========================================================================
  const SmoothMotion = {
    CONFIG,

    isEnabled: () => state.enabled,
    setEnabled: (flag) => {
      state.enabled = Boolean(flag);
      if (!state.enabled) {
        clearAllLocalKeys();
        state.playerVelGx = 0;
        state.playerVelGy = 0;
        state.playerWorldVx = 0;
        state.playerWorldVy = 0;
        state.playerSpeed = 0;
      }
    },

    getPlayerMotion: () => {
      const ent = state.entities.get('landlord#main');
      return {
        velGx: +state.playerVelGx.toFixed(3),
        velGy: +state.playerVelGy.toFixed(3),
        worldVx: +state.playerWorldVx.toFixed(2),
        worldVy: +state.playerWorldVy.toFixed(2),
        speed: +state.playerSpeed.toFixed(2),
        walkPhase: ent ? +ent.walkPhase.toFixed(3) : 0,
        walkBlend: ent ? +ent.walkBlend.toFixed(3) : 0,
        facingScaleX: ent ? +ent.facingScaleX.toFixed(3) : 1,
        activeDust: state.dustActiveCount,
      };
    },

    getEntityMotion: (key) => state.entities.get(key) || null,
    spawnDust: spawnDustPuffs,
    drawDust: drawDustPuffs,

    reset: () => {
      clearAllLocalKeys();
      state.playerVelGx = 0;
      state.playerVelGy = 0;
      state.playerWorldVx = 0;
      state.playerWorldVy = 0;
      state.playerSpeed = 0;
      state.hasAuthPos = false;
      state.hasCamPos = false;
      state.entities.clear();
      for (let i = 0; i < state.dustPool.length; i += 1) {
        state.dustPool[i].active = false;
      }
      state.dustActiveCount = 0;
    },
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SmoothMotion;
  } else {
    global.SmoothMotion = SmoothMotion;
  }

  if (typeof global.document !== 'undefined') {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
      bootstrap();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);