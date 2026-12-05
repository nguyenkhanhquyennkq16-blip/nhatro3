/**
 * ============================================================================
 * COZY APARTMENT — NHỊP SINH HOẠT NGÀY–ĐÊM & "SÁNG ĐÈN XUYÊN ĐÊM"
 * File: midnight-lights-render.js (Độc lập — không sửa slice-of-life-data.js,
 *       building.js hay highrise-render.js)
 * ============================================================================
 * Tính năng đồ họa & không khí chuẩn game Cozy:
 *  - XÓA SẠCH mọi lệnh vẽ hình chữ nhật fillRect hay đa giác xanh đậm thô đè
 *    lên mái ngói biệt thự và mặt cắt tòa chung cư.
 *  - Lớp bầu không khí hoàng hôn/đêm xanh indigo trầm dịu phủ đều toàn bộ
 *    ngoại cảnh: rgba(22, 30, 58, 0.44).
 *  - Với phòng TẮT ĐÈN đi ngủ:
 *      + KHÔNG vẽ thêm hộp tối hay mảng tối đè lên nữa — phòng hưởng đúng
 *        ánh đêm xanh indigo dịu tự nhiên của toàn màn hình.
 *      + Thêm 1 bóng đèn ngủ cực nhỏ màu xanh nhạt/vàng mờ hắt rất nhẹ gần
 *        gối và chữ zZ bay khẽ thanh thoát.
 *  - Với phòng BẬT ĐÈN thức khuya (ôn thi/chạy deadline):
 *      + Dùng ctx.clip() khóa chặt trong đường viền 2 bức tường sau và mặt
 *        sàn hình thoi của riêng phòng đó.
 *      + Tô lớp ánh sáng vàng mật ong ấm áp (#FFE9B8) cùng quầng sáng đèn
 *        bàn/đèn trần mềm mại (radialGradient) tỏa nhẹ qua khung cửa kính —
 *        tuyệt đối không lem một pixel nào ra mái nhà hay bầu trời.
 *  - Ánh sáng đèn đường và biển hiệu quán ăn ban đêm dùng
 *    globalCompositeOperation = 'screen' kết hợp 'lighter' (alpha thấp 0.22)
 *    để ánh đèn hòa vào màn đêm lung linh, mềm mại thật sự.
 *  - Bảng màu tổng thể đậm hơn 1 tông — ấm áp & không chói mắt:
 *      + Cỏ xanh matcha đậm ấm: #90BC78
 *      + Đường đi bộ cát mật ong: #E5D1A8
 *      + Đường nhựa xanh ghi đậm: #677182
 *      + Mái ngói đỏ đất nung trầm: #D45555
 *      + Gỗ nội thất sồi ấm: #C99765
 *      + Viền nét nâu cacao đậm: #422E26
 *
 * Xuất ra global: window.MidnightLightsRender
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. BẢNG MÀU TỔNG THỂ ĐẬM HƠN 1 TÔNG & CẤU HÌNH ÁNH SÁNG COZY
  // ==========================================================================
  const COZY_PALETTE = Object.freeze({
    grass: '#90BC78',
    sidewalk: '#E5D1A8',
    asphalt: '#677182',
    roofTile: '#D45555',
    oakWood: '#C99765',
    outline: '#422E26',
    warmHoneyLight: '#FFE9B8',
    nightAtmosphere: 'rgba(22, 30, 58, 0.44)',
  });

  const PALETTE = Object.freeze({
    // Bảng màu tổng thể ấm áp & không chói mắt
    grass: COZY_PALETTE.grass,
    sidewalk: COZY_PALETTE.sidewalk,
    asphalt: COZY_PALETTE.asphalt,
    roofTile: COZY_PALETTE.roofTile,
    oakWood: COZY_PALETTE.oakWood,
    outline: COZY_PALETTE.outline,

    // Ánh sáng phòng bật đèn vàng mật ong ấm áp (#FFE9B8)
    warmLampHex: COZY_PALETTE.warmHoneyLight,
    warmLampCore: 'rgba(255, 233, 184, 0.72)',
    warmLampMid: 'rgba(255, 220, 152, 0.34)',
    warmLampSoft: 'rgba(255, 208, 128, 0.0)',

    // Lớp bầu không khí đêm xanh indigo trầm dịu đều toàn ngoại cảnh
    nightAtmosphereRGB: '22, 30, 58',
    nightAtmosphereMaxAlpha: 0.44,
    nightAtmosphere: COZY_PALETTE.nightAtmosphere,

    // Đèn đường & biển hiệu quán ăn ban đêm (lighter alpha 0.22 / screen)
    streetLightAlpha: 0.22,
    streetLampCore: '#FFE9B8',
    shopSignColors: [
      { rgb: '255, 224, 154', core: '#FFE9B8' }, // Vàng mật ong ấm
      { rgb: '246, 174, 152', core: '#FFD4C2' }, // Hồng đào đèn lồng
      { rgb: '176, 226, 188', core: '#D8F5DF' }, // Xanh matcha dịu
    ],

    // Ánh xanh dịu từ màn hình laptop/PC lúc 00:00–03:00
    laptopGlowCore: 'rgba(154, 222, 252, 0.68)',
    laptopGlowMid: 'rgba(128, 200, 245, 0.24)',

    // Bóng đèn ngủ cực nhỏ gần gối (xanh nhạt / vàng mờ)
    nightlightBlueRGB: '188, 220, 255',
    nightlightWarmRGB: '255, 234, 186',

    // Làn khói cà phê / mì đêm / trà sáng
    steamStroke: 'rgba(252, 245, 234, 0.60)',

    // Chữ zZ bay khẽ thanh thoát
    zzzFill: '#E6ECFF',
    zzzStroke: 'rgba(28, 34, 62, 0.76)',

    // Sáng sớm 05:30–07:00
    dawnAtmosphereRGB: '255, 220, 184',
    dawnAtmosphereMaxAlpha: 0.11,
    waterDrop: '#9AD4EC',
    waterSparkle: '#FFFDF7',
  });

  const CONFIG = Object.freeze({
    lateNightStart: 22.5, // 22:30
    lateNightEnd: 4.5,    // 04:30
    midnightStart: 0.0,   // 00:00
    midnightEnd: 3.0,     // 03:00
    earlyMorningStart: 5.5, // 05:30
    earlyMorningEnd: 7.0,   // 07:00
    targetLitMinRatio: 0.20,
    targetLitMaxRatio: 0.30,
  });

  // ==========================================================================
  // 2. TRẠNG THÁI NỘI BỘ
  // ==========================================================================
  const state = {
    registered: false,
    paletteApplied: false,
    enabled: true,
    hourOverride: null,
    scenicMessageEnabled: true,
    lastFrameTs: 0,
    animTime: 0,
    lastMidnightCheckTs: 0,
    customStreetLamps: [],
    customShopSigns: [],
    lastSummary: {
      hour: 12,
      timeLabel24: '12:00',
      timeLabel12: '12:00 PM',
      phase: 'day',
      totalRooms: 0,
      litCount: 0,
      sleepingCount: 0,
      earlyBirdCount: 0,
      litRatio: 0,
      scenicMode: false,
      rooms: [],
    },
    whisperEl: null,
    whisperTextEl: null,
    whisperDotEl: null,
    lastWhisperKey: '',
    hKeyBeforeToggle: null,
  };

  // ==========================================================================
  // 3. ĐỒNG BỘ BẢNG MÀU COZY ĐẬM HƠN 1 TÔNG LÊN HỆ THỐNG (AN TOÀN, KHÔNG ÉP LỖI)
  // ==========================================================================
  function applyCozyPaletteTokens() {
    if (state.paletteApplied) return;
    state.paletteApplied = true;

    // 1. Gắn CSS variables toàn cục để UI & các lớp khác thừa hưởng
    try {
      const root = global.document && global.document.documentElement;
      if (root && root.style) {
        root.style.setProperty('--cozy-grass', COZY_PALETTE.grass);
        root.style.setProperty('--cozy-sidewalk', COZY_PALETTE.sidewalk);
        root.style.setProperty('--cozy-asphalt', COZY_PALETTE.asphalt);
        root.style.setProperty('--cozy-roof-tile', COZY_PALETTE.roofTile);
        root.style.setProperty('--cozy-oak-wood', COZY_PALETTE.oakWood);
        root.style.setProperty('--cozy-outline', COZY_PALETTE.outline);
        root.style.setProperty('--cozy-warm-light', COZY_PALETTE.warmHoneyLight);
        root.style.setProperty('--cozy-night-indigo', COZY_PALETTE.nightAtmosphere);
      }
    } catch {
      // Bỏ qua nếu môi trường không có DOM
    }

    // 2. Đồng bộ nhẹ vào palette công khai của TownEngine / BUILDING_CONFIG nếu tồn tại & cho phép ghi
    const targets = [
      global.TOWN_PALETTE,
      global.TownEngine && global.TownEngine.palette,
      global.BUILDING_CONFIG && global.BUILDING_CONFIG.palette,
    ];
    const keyMap = {
      grass: COZY_PALETTE.grass,
      lawn: COZY_PALETTE.grass,
      grassMain: COZY_PALETTE.grass,
      sidewalk: COZY_PALETTE.sidewalk,
      walkway: COZY_PALETTE.sidewalk,
      pavement: COZY_PALETTE.sidewalk,
      asphalt: COZY_PALETTE.asphalt,
      road: COZY_PALETTE.asphalt,
      street: COZY_PALETTE.asphalt,
      roof: COZY_PALETTE.roofTile,
      roofTile: COZY_PALETTE.roofTile,
      wood: COZY_PALETTE.oakWood,
      oakWood: COZY_PALETTE.oakWood,
      outline: COZY_PALETTE.outline,
      stroke: COZY_PALETTE.outline,
    };

    targets.forEach((pal) => {
      if (!pal || typeof pal !== 'object' || Object.isFrozen(pal)) return;
      Object.keys(keyMap).forEach((k) => {
        if (k in pal) {
          try {
            pal[k] = keyMap[k];
          } catch {
            // Thuộc tính chỉ đọc
          }
        }
      });
    });

    global.COZY_COLOR_PALETTE = COZY_PALETTE;
  }

  // ==========================================================================
  // 4. TIỆN ÍCH THỜI GIAN, HÌNH HỌC & PHÂN LOẠI NHỊP NGÀY – ĐÊM
  // ==========================================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hashString(str) {
    const s = String(str || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function normalizeHour(h) {
    const n = Number(h);
    if (!Number.isFinite(n)) return 0;
    return ((n % 24) + 24) % 24;
  }

  function isInHourRange(hour, start, end) {
    const h = normalizeHour(hour);
    if (start <= end) {
      return h >= start && h < end;
    }
    return h >= start || h < end;
  }

  function formatTime24(hourFloat) {
    const hVal = normalizeHour(hourFloat);
    const totalMins = Math.floor(hVal * 60) % (24 * 60);
    const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function formatTime12(hourFloat) {
    const hVal = normalizeHour(hourFloat);
    const totalMins = Math.floor(hVal * 60) % (24 * 60);
    const h24 = Math.floor(totalMins / 60);
    const mm = String(totalMins % 60).padStart(2, '0');
    const suffix = h24 >= 12 ? 'PM' : 'AM';
    let h12 = h24 % 12;
    if (h12 === 0) h12 = 12;
    return `${String(h12).padStart(2, '0')}:${mm} ${suffix}`;
  }

  function tracePolygonPath(ctx, pts) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
  }

  function fillRoundedShape(ctx, x, y, w, h, r = 0) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    }
    ctx.fill();
  }

  function resolveGameHour(lightPhase) {
    if (Number.isFinite(state.hourOverride)) {
      return normalizeHour(state.hourOverride);
    }

    let engineHour = null;
    if (global.ResidentsEngine && typeof global.ResidentsEngine.getTimeInfo === 'function') {
      try {
        const info = global.ResidentsEngine.getTimeInfo();
        if (info && Number.isFinite(info.hour)) {
          engineHour = normalizeHour(info.hour + (Number(info.minute) || 0) / 60);
        }
      } catch {
        engineHour = null;
      }
    }

    const realNow = new Date();
    const realHour = realNow.getHours() + realNow.getMinutes() / 60;
    const baseHour = engineHour !== null ? engineHour : realHour;

    const nightAlpha = Number(lightPhase?.nightAlpha) || 0;
    if (nightAlpha >= 0.85 && !isInHourRange(baseHour, 21.0, 5.25)) {
      const driftMins = (realNow.getMinutes() % 45) / 60;
      return normalizeHour(1.25 + driftMins);
    }

    return baseHour;
  }

  function computePhaseWeights(hour, lightPhase) {
    const h = normalizeHour(hour);
    let lateNight = 0;

    if (h >= 22.5 || h < 4.5) {
      lateNight = 1;
    } else if (h >= 22.0 && h < 22.5) {
      lateNight = (h - 22.0) / 0.5;
    } else if (h >= 4.5 && h < 5.0) {
      lateNight = 1 - (h - 4.5) / 0.5;
    }

    if ((lightPhase?.nightAlpha || 0) >= 0.85 && lateNight === 0 && !isInHourRange(h, 5.25, 7.25)) {
      lateNight = clamp(lightPhase.nightAlpha, 0, 1);
    }

    let midnight = 0;
    if (h >= 0.0 && h < 3.0) {
      midnight = 1;
    } else if (h >= 23.5) {
      midnight = (h - 23.5) / 0.5;
    } else if (h >= 3.0 && h < 3.5) {
      midnight = 1 - (h - 3.0) / 0.5;
    }

    let earlyMorning = 0;
    if (h >= 5.5 && h < 7.0) {
      earlyMorning = 1;
      if (h < 5.75) earlyMorning = (h - 5.5) / 0.25;
      else if (h > 6.75) earlyMorning = (7.0 - h) / 0.25;
    }

    const nightAlpha = clamp(Number(lightPhase?.nightAlpha) || 0, 0, 1);
    const duskAlpha = clamp(Number(lightPhase?.duskAlpha) || 0, 0, 1);

    // Cường độ bầu không khí đêm xanh indigo đều toàn ngoại cảnh (đạt 1.0 -> rgba(22,30,58,0.44))
    const atmosphereFactor = clamp(Math.max(lateNight, nightAlpha, duskAlpha * 0.52), 0, 1);

    let phase = 'day';
    if (midnight >= 0.5) phase = 'midnight';
    else if (lateNight >= 0.4) phase = 'late_night';
    else if (earlyMorning >= 0.3) phase = 'early_morning';
    else if (nightAlpha >= 0.3) phase = 'evening_night';
    else if (duskAlpha >= 0.3) phase = 'dusk';

    return {
      phase,
      lateNight: clamp(lateNight, 0, 1),
      midnight: clamp(midnight, 0, 1),
      earlyMorning: clamp(earlyMorning, 0, 1),
      nightAlpha,
      duskAlpha,
      atmosphereFactor,
    };
  }

  // ==========================================================================
  // 5. ĐỌC LỊCH TRÌNH CƯ DÂN TỪ window.SliceOfLifeData & TÍNH TỶ LỆ SÁNG ĐÈN
  // ==========================================================================
  function detectCreativeNightOwl(residentMeta) {
    if (!residentMeta) return false;
    const joined = [
      residentMeta.spriteId,
      residentMeta.avatarKey,
      residentMeta.role,
      residentMeta.job,
      residentMeta.occupation,
      residentMeta.name,
      residentMeta.mood,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return /artist|họa sĩ|hoa si|streamer|musician|nhạc công|developer|lập trình|designer|sáng tạo|vẽ/.test(
      joined
    );
  }

  function inferFallbackArchetype(roomId, meta = {}, unitType = '') {
    const joined = [
      meta.spriteId,
      meta.avatarKey,
      meta.role,
      meta.job,
      meta.name,
      unitType,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (/grandma|bà |ông |bác |hưu|retire|lớn tuổi|senior/.test(joined)) return 'retiree';
    if (/student|sinh viên|học sinh|cozyguy|ôn thi/.test(joined)) return 'student';
    if (/couple|cặp đôi|vợ chồng|gia đình/.test(joined)) return 'young_couple';
    if (/office|văn phòng|developer|lập trình|manager|businessman|công sở|sáng tạo/.test(joined)) {
      return 'office_worker';
    }
    if (/artist|streamer|musician|họa sĩ/.test(joined)) {
      return 'office_worker';
    }

    const h = hashString(roomId);
    if (unitType === 'couple_apartment') {
      return h % 4 === 0 ? 'office_worker' : 'young_couple';
    }
    if (unitType === 'ritzy_luxury') {
      const pool = ['young_couple', 'office_worker', 'retiree', 'young_couple'];
      return pool[h % pool.length];
    }
    const pool = ['student', 'office_worker', 'retiree', 'young_couple'];
    return pool[h % pool.length];
  }

  function queryResidentSchedule(roomId, residentMeta, unitType, hour) {
    const isCreativeOwl = detectCreativeNightOwl(residentMeta);
    const fallbackArch = inferFallbackArchetype(roomId, residentMeta, unitType);

    if (global.SliceOfLifeData && typeof global.SliceOfLifeData.getResidentActivity === 'function') {
      try {
        const input = {
          id: residentMeta?.id || `room_${roomId}`,
          name: residentMeta?.name || `Cư dân ${roomId}`,
          roomId,
          role: residentMeta?.role || residentMeta?.job || '',
          job: residentMeta?.job || residentMeta?.role || '',
          unitType,
          archetypeId: residentMeta?.archetypeId || fallbackArch,
        };
        const act = global.SliceOfLifeData.getResidentActivity(input, hour);
        if (act) {
          return {
            archetypeId: act.archetypeId || fallbackArch,
            state: act.state || 'sleeping',
            location: act.location || 'bed',
            windowLit: Boolean(act.windowLit),
            isAtHome: act.isAtHome !== false,
            isCreativeOwl,
            label: act.label || '',
          };
        }
      } catch {
        // Dự phòng an toàn
      }
    }

    const h = normalizeHour(hour);
    if (fallbackArch === 'student') {
      const awakeLate = h >= 22.5 || h < 2.25;
      const sleeping = h >= 2.25 && h < 9.25;
      return {
        archetypeId: 'student',
        state: awakeLate ? 'studying_late' : sleeping ? 'sleeping' : 'studying',
        location: awakeLate ? 'desk' : 'bed',
        windowLit: awakeLate || (h >= 18.5 && h < 22.5),
        isAtHome: true,
        isCreativeOwl,
        label: awakeLate ? 'Cắm cúi ôn thi đêm khuya' : 'Ngủ say',
      };
    }
    if (fallbackArch === 'office_worker') {
      const awakeLate = h >= 22.25 || h < 0.5;
      const sleeping = h >= 0.5 && h < 6.75;
      return {
        archetypeId: 'office_worker',
        state: awakeLate ? 'ot_laptop' : sleeping ? 'sleeping' : 'exhausted_rest',
        location: awakeLate ? 'desk' : 'bed',
        windowLit: awakeLate || (h >= 21.0 && h < 22.25),
        isAtHome: true,
        isCreativeOwl,
        label: awakeLate ? 'Chạy deadline OT đêm khuya' : 'Ngủ sâu',
      };
    }
    if (fallbackArch === 'retiree') {
      const earlyMorning = h >= 5.5 && h < 8.0;
      const sleeping = h >= 21.5 || h < 5.5;
      return {
        archetypeId: 'retiree',
        state: earlyMorning ? 'watering_plants' : sleeping ? 'sleeping' : 'tea_reading',
        location: earlyMorning ? 'balcony' : 'bed',
        windowLit: earlyMorning || (h >= 17.5 && h < 21.5),
        isAtHome: true,
        isCreativeOwl: false,
        label: earlyMorning ? 'Tưới cây ban công & pha trà sáng' : 'Ngủ sớm',
      };
    }
    const sleeping = h >= 23.5 || h < 7.0;
    return {
      archetypeId: 'young_couple',
      state: sleeping ? 'sleeping' : 'sofa_heart_to_heart',
      location: sleeping ? 'bed' : 'sofa',
      windowLit: !sleeping && h >= 19.0,
      isAtHome: true,
      isCreativeOwl,
      label: sleeping ? 'Tắt đèn ngủ ngon' : 'Tâm sự tối',
    };
  }

  function collectAllActiveRooms(hour, weights) {
    const rooms = [];
    const engine = global.TownEngine;
    const bConfig = global.BUILDING_CONFIG;

    // 1. Thu thập các Biệt thự (Villa) đã xây
    if (engine && bConfig && Array.isArray(bConfig.lotTemplates)) {
      bConfig.lotTemplates.forEach((lot) => {
        if (typeof engine.isLotBuilt === 'function' && !engine.isLotBuilt(lot)) return;

        const residents =
          typeof engine.getHouseResidents === 'function' ? engine.getHouseResidents(lot.id) : [];
        const primary = residents[0] || {
          id: `${lot.id}_default`,
          spriteId: lot.defaultTenant,
          name: bConfig.residentProfiles?.[lot.defaultTenant]?.name || lot.code,
          role: bConfig.residentProfiles?.[lot.defaultTenant]?.role || '',
          mood: bConfig.residentProfiles?.[lot.defaultTenant]?.mood || '',
        };
        const secondary = residents[1] || null;

        let chosen = primary;
        if (secondary) {
          const pArch = inferFallbackArchetype(lot.id, primary, 'villa');
          const sArch = inferFallbackArchetype(lot.id, secondary, 'villa');
          if (weights.earlyMorning > 0.3 && sArch === 'retiree' && pArch !== 'retiree') {
            chosen = secondary;
          } else if (
            weights.lateNight > 0.3 &&
            (detectCreativeNightOwl(secondary) || sArch === 'student' || sArch === 'office_worker') &&
            !(detectCreativeNightOwl(primary) || pArch === 'student' || pArch === 'office_worker')
          ) {
            chosen = secondary;
          }
        }

        const schedule = queryResidentSchedule(lot.id, chosen, 'villa', hour);
        rooms.push({
          kind: 'villa',
          id: lot.id,
          label: lot.code || lot.name || lot.id,
          lot,
          resident: chosen,
          schedule,
          seed: hashString(lot.id),
          isFocused: typeof engine.getFocusedHouseId === 'function' && engine.getFocusedHouseId() === lot.id,
        });
      });
    }

    // 2. Thu thập các Căn hộ cao tầng từ HighriseRender + HighriseCore
    if (global.HighriseRender && typeof global.HighriseRender.getAllBounds === 'function') {
      const allBounds = global.HighriseRender.getAllBounds() || {};
      const coreBuildings =
        global.HighriseCore && typeof global.HighriseCore.getAllBuildings === 'function'
          ? global.HighriseCore.getAllBuildings()
          : [];
      const coreMap = new Map(coreBuildings.map((b) => [b.id, b]));

      Object.values(allBounds).forEach((bBound) => {
        if (!bBound || !bBound.unlocked || !Array.isArray(bBound.unitRects)) return;
        const coreB = coreMap.get(bBound.id);
        const unitLookup = new Map((coreB?.units || []).map((u) => [u.unitId, u]));

        bBound.unitRects.forEach((ur) => {
          const unitObj = unitLookup.get(ur.unitId) || {};
          const tenant =
            Array.isArray(unitObj.tenants) && unitObj.tenants.length > 0
              ? unitObj.tenants[0]
              : null;
          const residentMeta = tenant
            ? {
                id: tenant.id || `${ur.unitId}_t0`,
                name: tenant.name || ur.roomCode || ur.unitId,
                role: tenant.role || tenant.job || tenant.occupation || '',
                job: tenant.job || tenant.role || '',
                avatarKey: tenant.avatarKey || '',
              }
            : {
                id: `unit_${ur.unitId}`,
                name: ur.roomCode || ur.unitId,
                role: '',
              };

          const schedule = queryResidentSchedule(
            ur.unitId,
            residentMeta,
            unitObj.unitType || coreB?.unitType || 'single_studio',
            hour
          );

          const isLeftWing = ur.x + ur.w * 0.5 < bBound.cx;
          const isFullWidth = ur.w > bBound.width * 0.65;

          rooms.push({
            kind: 'highrise_unit',
            id: ur.unitId,
            buildingId: bBound.id,
            floor: Number.isFinite(ur.floor) ? ur.floor : Number(unitObj.floor) || 1,
            buildingBounds: bBound,
            label: ur.roomCode || ur.unitId,
            rect: ur,
            floorCorners: ur.floorCorners || null,
            unitType: unitObj.unitType || coreB?.unitType || 'single_studio',
            side: isFullWidth ? 'full' : isLeftWing ? 'left' : 'right',
            resident: residentMeta,
            schedule,
            seed: hashString(`${bBound.id}_${ur.unitId}`),
            isFocused: false,
          });
        });
      });
    }

    assignRoomLightingStates(rooms, hour, weights);
    syncHighriseFloorLightStates(rooms, weights);
    return rooms;
  }

  function computeNightOwlScore(room, hour) {
    const { schedule, seed } = room;
    const h = normalizeHour(hour);
    let score = 0;

    if (schedule.windowLit) score += 50;

    if (schedule.archetypeId === 'student') {
      if (h >= 22.5 || h < 2.75) score += 36;
      else if (h < 3.5) score += 16;
    }

    if (schedule.archetypeId === 'office_worker') {
      if (h >= 22.5 || h < 2.25) score += 32;
      else if (h < 3.25) score += 14;
    }

    if (schedule.isCreativeOwl) {
      if (h >= 22.5 || h < 3.5) score += 38;
      else score += 12;
    }

    if (schedule.archetypeId === 'retiree') {
      score -= 80;
    }

    if (schedule.archetypeId === 'young_couple' && (h >= 23.5 || h < 5.0)) {
      score -= 45;
    }

    const timeBucket = Math.floor(((h + 2) % 24) / 1.5);
    const jitter = ((seed + timeBucket * 2654435761) >>> 0) % 24;
    return score + jitter;
  }

  function assignRoomLightingStates(rooms, hour, weights) {
    const total = rooms.length;
    if (!total) return;

    if (weights.lateNight > 0.05) {
      const scored = rooms.map((r) => ({
        room: r,
        score: computeNightOwlScore(r, hour),
      }));

      const h = normalizeHour(hour);
      const rawTarget = Math.round(total * 0.25);
      const minLit = h >= 3.75 && h < 4.5 ? Math.min(1, total) : Math.max(1, Math.floor(total * CONFIG.targetLitMinRatio));
      const maxLit = Math.max(minLit, Math.ceil(total * CONFIG.targetLitMaxRatio));
      const desiredLit = clamp(rawTarget, minLit, maxLit);

      scored.sort((a, b) => b.score - a.score);

      scored.forEach((entry, idx) => {
        const r = entry.room;
        const canStayUp =
          r.schedule.archetypeId !== 'retiree' &&
          (entry.score >= 24 || idx < minLit);

        const isAwakeLit = idx < desiredLit && canStayUp;
        r.isLitNow = isAwakeLit;
        r.isSleepingNow = !isAwakeLit;

        if (isAwakeLit) {
          const isOfficeOrCreative =
            r.schedule.archetypeId === 'office_worker' || r.schedule.isCreativeOwl;
          r.nightDetail = {
            hasLaptopGlow: isOfficeOrCreative || r.seed % 3 !== 0,
            hasDeskLamp: true,
            steamType: r.schedule.archetypeId === 'student' && r.seed % 2 === 0 ? 'noodles' : 'coffee',
          };
        } else {
          r.nightDetail = null;
        }
        r.morningDetail = null;
      });
      return;
    }

    if (weights.earlyMorning > 0.05) {
      let anyEarlyBird = false;

      rooms.forEach((r) => {
        const arch = r.schedule.archetypeId;
        if (arch === 'retiree') {
          r.isLitNow = true;
          r.isSleepingNow = false;
          r.morningDetail = { wateringPlants: true, warmTea: true };
          anyEarlyBird = true;
        } else if (arch === 'student') {
          r.isLitNow = false;
          r.isSleepingNow = true;
          r.morningDetail = null;
        } else if (arch === 'office_worker' && normalizeHour(hour) >= 6.6) {
          r.isLitNow = true;
          r.isSleepingNow = false;
          r.morningDetail = { wateringPlants: false, warmTea: true };
          anyEarlyBird = true;
        } else {
          r.isLitNow = false;
          r.isSleepingNow = true;
          r.morningDetail = null;
        }
        r.nightDetail = null;
      });

      if (!anyEarlyBird) {
        const nonStudent = rooms.find((r) => r.schedule.archetypeId !== 'student') || rooms[0];
        if (nonStudent) {
          nonStudent.isLitNow = true;
          nonStudent.isSleepingNow = false;
          nonStudent.morningDetail = { wateringPlants: true, warmTea: true };
        }
      }
      return;
    }

    rooms.forEach((r) => {
      const lit = weights.nightAlpha > 0.15 ? Boolean(r.schedule.windowLit) : false;
      r.isLitNow = lit;
      r.isSleepingNow = weights.nightAlpha > 0.3 && r.schedule.state === 'sleeping';
      r.nightDetail = null;
      r.morningDetail = null;
    });
  }

  /**
   * Đồng bộ trạng thái sáng/tắt từng tầng sang window.HighriseInteriorArt
   * để hai module luôn thống nhất 100%, không xảy ra xung đột tầng sáng/tối.
   */
  function syncHighriseFloorLightStates(rooms, weights) {
    const art = global.HighriseInteriorArt;
    if (!art || typeof art.setFloorLightOverride !== 'function') return;
    if (weights.lateNight <= 0.05 && weights.earlyMorning <= 0.05) return;

    const floorLitMap = new Map();
    rooms.forEach((r) => {
      if (r.kind !== 'highrise_unit' || !r.buildingId || !r.floor) return;
      const key = `${r.buildingId}:${r.floor}`;
      const prev = floorLitMap.get(key) || false;
      floorLitMap.set(key, prev || Boolean(r.isLitNow));
    });

    floorLitMap.forEach((isLit, key) => {
      const [bid, fl] = key.split(':');
      art.setFloorLightOverride(bid, Number(fl), isLit);
    });
  }

  // ==========================================================================
  // 6. HÀM VẼ BẦU KHÔNG KHÍ ĐÊM, ÁNH SÁNG MỀM & CHI TIẾT SINH HOẠT NHỎ
  // ==========================================================================
  /**
   * Phủ 1 lớp bầu không khí hoàng hôn/đêm xanh indigo trầm dịu đều lên toàn bộ
   * ngoại cảnh: rgba(22, 30, 58, 0.44) (tỉ lệ mượt theo weights.atmosphereFactor).
   * Dùng đường path full-viewport sau khi reset transform để không tạo mảng cắt.
   */
  function drawGlobalAtmosphereVeil(ctx, weights) {
    const canvas = ctx.canvas;
    if (!canvas) return;
    const w = canvas.width || 2400;
    const h = canvas.height || 1400;

    if (weights.atmosphereFactor > 0.01) {
      const alpha = clamp(PALETTE.nightAtmosphereMaxAlpha * weights.atmosphereFactor, 0, PALETTE.nightAtmosphereMaxAlpha);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(${PALETTE.nightAtmosphereRGB}, ${alpha.toFixed(3)})`;
      tracePolygonPath(ctx, [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
      ]);
      ctx.fill();
      ctx.restore();
    } else if (weights.earlyMorning > 0.02) {
      const alpha = clamp(PALETTE.dawnAtmosphereMaxAlpha * weights.earlyMorning, 0, PALETTE.dawnAtmosphereMaxAlpha);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(${PALETTE.dawnAtmosphereRGB}, ${alpha.toFixed(3)})`;
      tracePolygonPath(ctx, [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
      ]);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawWarmRadialGlow(ctx, x, y, radius, alpha) {
    if (alpha <= 0.01 || radius <= 1) return;
    const grad = ctx.createRadialGradient(x, y, Math.max(2, radius * 0.08), x, y, radius);
    grad.addColorStop(0, `rgba(255, 233, 184, ${clamp(alpha, 0, 1).toFixed(3)})`);
    grad.addColorStop(0.48, `rgba(255, 220, 152, ${clamp(alpha * 0.45, 0, 1).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 208, 128, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Bóng đèn ngủ cực nhỏ màu xanh nhạt / vàng mờ hắt rất nhẹ gần gối ngủ
   * cho phòng TẮT ĐÈN đi ngủ (không phủ hộp tối đè lên phòng).
   */
  function drawTinyNightlight(ctx, x, y, scale, intensity, seed) {
    if (intensity <= 0.03) return;
    const isBlue = seed % 2 === 0;
    const rgb = isBlue ? PALETTE.nightlightBlueRGB : PALETTE.nightlightWarmRGB;
    const pulse = 0.88 + Math.sin(state.animTime * 1.5 + seed) * 0.12;
    const alpha = clamp(0.22 * intensity * pulse, 0, 0.24);
    const rad = 14 * scale;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const grad = ctx.createRadialGradient(x, y, 0.8, x, y, rad);
    grad.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.4).toFixed(3)})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${rgb}, ${(0.72 * intensity).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawDeskLampCone(ctx, x, y, width, height, intensity) {
    if (intensity <= 0.02) return;
    ctx.save();
    ctx.fillStyle = PALETTE.warmLampHex;
    ctx.globalAlpha = clamp(intensity * 0.90, 0, 1);
    ctx.beginPath();
    ctx.arc(x, y, 3.0, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createLinearGradient(x, y, x, y + height);
    grad.addColorStop(0, `rgba(255, 233, 184, ${(0.52 * intensity).toFixed(3)})`);
    grad.addColorStop(0.6, `rgba(255, 220, 152, ${(0.20 * intensity).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 210, 134, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 2.8, y + 1);
    ctx.lineTo(x + 2.8, y + 1);
    ctx.lineTo(x + width * 0.52, y + height);
    ctx.lineTo(x - width * 0.52, y + height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawLaptopScreenGlow(ctx, x, y, scale, intensity, seed) {
    if (intensity <= 0.02) return;
    const flicker = 0.88 + Math.sin(state.animTime * 4.2 + seed) * 0.07 + Math.sin(state.animTime * 9.3 + seed * 0.3) * 0.05;
    const alpha = clamp(intensity * flicker, 0, 1);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rad = 16 * scale;
    const grad = ctx.createRadialGradient(x, y - 2 * scale, 1.2, x, y - 2 * scale, rad);
    grad.addColorStop(0, `rgba(154, 222, 252, ${(0.64 * alpha).toFixed(3)})`);
    grad.addColorStop(0.48, `rgba(128, 200, 245, ${(0.22 * alpha).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(128, 200, 245, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 2 * scale, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    const w = 9 * scale;
    const h = 6 * scale;
    ctx.fillStyle = '#4B576C';
    fillRoundedShape(ctx, x - w / 2, y - h, w, h, 1.4);

    ctx.fillStyle = `rgba(182, 232, 252, ${(0.92 * alpha).toFixed(3)})`;
    fillRoundedShape(ctx, x - w / 2 + 1.1 * scale, y - h + 1 * scale, w - 2.2 * scale, h - 2 * scale, 0.8);

    ctx.fillStyle = PALETTE.asphalt;
    fillRoundedShape(ctx, x - w * 0.62, y, w * 1.24, 1.6 * scale, 0.6);
    ctx.restore();
  }

  function drawSteamingCupOrBowl(ctx, x, y, type, scale, intensity, seed) {
    if (intensity <= 0.02) return;
    ctx.save();

    if (type === 'noodles') {
      ctx.fillStyle = '#E8C5A0';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.arc(x, y - 1.5 * scale, 4.2 * scale, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5D692';
      fillRoundedShape(ctx, x - 3.2 * scale, y - 2.3 * scale, 6.4 * scale, 1.3 * scale, 0.5);
    } else if (type === 'tea') {
      ctx.fillStyle = '#D6E5D0';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.roundRect(x - 3.2 * scale, y - 4.4 * scale, 6.4 * scale, 4.4 * scale, [1, 1, 2.5, 2.5]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B4C886';
      fillRoundedShape(ctx, x - 2.3 * scale, y - 4.0 * scale, 4.6 * scale, 1.2 * scale, 0.4);
    } else {
      ctx.fillStyle = '#F5EBDC';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.roundRect(x - 2.8 * scale, y - 5.0 * scale, 5.6 * scale, 5.0 * scale, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7E5334';
      fillRoundedShape(ctx, x - 2.0 * scale, y - 4.4 * scale, 4.0 * scale, 1.3 * scale, 0.4);
    }

    for (let i = 0; i < 2; i += 1) {
      const cycle = (state.animTime * 0.42 + i * 0.5 + (seed % 10) * 0.1) % 1;
      const alpha = Math.sin(cycle * Math.PI) * 0.70 * intensity;
      if (alpha <= 0.02) continue;

      const baseX = x + (i === 0 ? -1.4 : 1.5) * scale;
      const startY = y - 5.5 * scale - cycle * 4 * scale;
      const riseH = (11 + i * 2) * scale;
      const sway = Math.sin(state.animTime * 2.2 + i * 2.1 + seed) * 2.6 * scale;

      ctx.strokeStyle = `rgba(252, 245, 234, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.25 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, startY);
      ctx.bezierCurveTo(
        baseX - sway,
        startY - riseH * 0.35,
        baseX + sway,
        startY - riseH * 0.7,
        baseX - sway * 0.4,
        startY - riseH
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawGentleFloatingZzz(ctx, x, y, scale, intensity, seed) {
    if (intensity <= 0.02) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const letters = ['z', 'Z', 'z'];
    for (let i = 0; i < 3; i += 1) {
      const cycle = (state.animTime * 0.34 + i * 0.34 + (seed % 17) * 0.07) % 1;
      const alpha = Math.sin(cycle * Math.PI) * 0.84 * intensity;
      if (alpha <= 0.03) continue;

      const zx = x + Math.sin(cycle * Math.PI * 2 + i) * 3.6 * scale + i * 3.0 * scale;
      const zy = y - cycle * 20 * scale;
      const fontSize = (7.2 + (i === 1 ? 1.8 : i * 0.4)) * scale;

      ctx.globalAlpha = alpha;
      ctx.font = `800 ${fontSize.toFixed(1)}px "Nunito", sans-serif`;
      ctx.lineWidth = 2.0 * scale;
      ctx.strokeStyle = PALETTE.zzzStroke;
      ctx.strokeText(letters[i], zx, zy);
      ctx.fillStyle = PALETTE.zzzFill;
      ctx.fillText(letters[i], zx, zy);
    }

    ctx.restore();
  }

  function drawBalconyWateringEffect(ctx, x, y, scale, intensity, seed) {
    if (intensity <= 0.02) return;
    ctx.save();

    const tilt = -0.32 + Math.sin(state.animTime * 2.8 + seed) * 0.08;
    ctx.save();
    ctx.translate(x - 6 * scale, y - 10 * scale);
    ctx.rotate(tilt);
    ctx.fillStyle = COZY_PALETTE.grass;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.0 * scale;
    ctx.beginPath();
    ctx.roundRect(-4.5 * scale, -3 * scale, 8 * scale, 6 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3.5 * scale, 0);
    ctx.lineTo(8.5 * scale, -3 * scale);
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < 4; i += 1) {
      const cycle = (state.animTime * 1.25 + i * 0.25 + (seed % 7) * 0.13) % 1;
      const alpha = Math.sin(cycle * Math.PI) * 0.88 * intensity;
      if (alpha <= 0.04) continue;

      const dx = x + (1.5 + i * 1.8) * scale + cycle * 4 * scale;
      const dy = y - 10 * scale + cycle * 11 * scale;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.waterDrop;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.3 * scale, 2.0 * scale, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const glint = 0.4 + Math.abs(Math.sin(state.animTime * 3.4 + seed)) * 0.6;
    ctx.globalAlpha = glint * intensity;
    ctx.fillStyle = PALETTE.waterSparkle;
    const sx = x + 4 * scale;
    const sy = y - 2 * scale;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 3 * scale);
    ctx.lineTo(sx + 1 * scale, sy - 1 * scale);
    ctx.lineTo(sx + 3 * scale, sy);
    ctx.lineTo(sx + 1 * scale, sy + 1 * scale);
    ctx.lineTo(sx, sy + 3 * scale);
    ctx.lineTo(sx - 1 * scale, sy + 1 * scale);
    ctx.lineTo(sx - 3 * scale, sy);
    ctx.lineTo(sx - 1 * scale, sy - 1 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ==========================================================================
  // 7. VẼ ÁNH SÁNG ĐÊM & SÁNG SỚM CHO TỪNG BIỆT THỰ (VILLA — KHÓA CLIP SẠCH)
  // ==========================================================================
  /**
   * Tạo lục giác Isometric khóa chặt trong đường viền 2 bức tường sau & mặt sàn
   * hình thoi bên trong biệt thự — thấp hơn chân mái ngói để không bao giờ lem
   * lên mái nhà hay bầu trời.
   */
  function buildVillaInteriorClipPolygon(lot, engine) {
    const deckH = engine.DECK_H || 10;
    const wallH = Number(lot.wallH || lot.interiorH) || 34;
    const inset = 0.10;

    const pN = engine.isoToWorld(lot.gx + inset, lot.gy + inset);
    const pE = engine.isoToWorld(lot.gx + lot.w - inset, lot.gy + inset);
    const pS = engine.isoToWorld(lot.gx + lot.w - inset, lot.gy + lot.d - inset);
    const pW = engine.isoToWorld(lot.gx + inset, lot.gy + lot.d - inset);

    return [
      { x: pN.x, y: pN.y - deckH - wallH }, // N_top
      { x: pE.x, y: pE.y - deckH - wallH }, // E_top
      { x: pE.x, y: pE.y - deckH },         // E_bot
      { x: pS.x, y: pS.y - deckH },         // S_bot
      { x: pW.x, y: pW.y - deckH },         // W_bot
      { x: pW.x, y: pW.y - deckH - wallH }, // W_top
    ];
  }

  function drawVillaMidnightOrDawnEffects(ctx, room, weights) {
    const engine = global.TownEngine;
    if (!engine || typeof engine.isoToWorld !== 'function') return;

    const { lot, isLitNow, isSleepingNow, nightDetail, morningDetail, seed } = room;
    const deckH = engine.DECK_H || 10;
    const mid = engine.isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const bedPt = engine.isoToWorld(lot.gx + 1.58, lot.gy + 0.72);
    const pillowPt = engine.isoToWorld(lot.gx + 1.32, lot.gy + 0.62);
    const deskPt = engine.isoToWorld(lot.gx + 2.28, lot.gy + 1.92);
    const winPt = engine.isoToWorld(lot.gx + 2.57, lot.gy + 0.03);
    const porchPt =
      lot.doorSide === 'south'
        ? engine.isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d + 0.42)
        : engine.isoToWorld(lot.gx + lot.w * 0.5, lot.gy - 0.42);

    const clipPoly = buildVillaInteriorClipPolygon(lot, engine);

    // 1. BAN ĐÊM KHUYA (22:30 -> 04:30)
    if (weights.lateNight > 0.04) {
      if (isSleepingNow) {
        // Phòng TẮT ĐÈN: KHÔNG vẽ đa giác/hộp tối đè lên mái hay phòng!
        // Chỉ bóng đèn ngủ cực nhỏ gần gối (khóa trong lòng phòng) + chữ zZ bay khẽ.
        ctx.save();
        tracePolygonPath(ctx, clipPoly);
        ctx.clip();
        drawTinyNightlight(ctx, pillowPt.x, pillowPt.y - deckH - 8, 1.0, weights.lateNight, seed);
        ctx.restore();

        drawGentleFloatingZzz(ctx, bedPt.x + 2, bedPt.y - deckH - 26, 0.92, weights.lateNight, seed);
      } else if (isLitNow) {
        // Phòng BẬT ĐÈN: Khóa chặt ctx.clip() trong 2 bức tường + mặt sàn hình thoi
        ctx.save();
        tracePolygonPath(ctx, clipPoly);
        ctx.clip();

        // Tô lớp ánh sáng vàng mật ong ấm áp #FFE9B8 trong đúng lòng phòng
        ctx.globalCompositeOperation = 'screen';
        tracePolygonPath(ctx, clipPoly);
        ctx.fillStyle = `rgba(255, 233, 184, ${(0.24 * weights.lateNight).toFixed(3)})`;
        ctx.fill();

        // Quầng đèn trần & đèn bàn mềm mại
        drawWarmRadialGlow(ctx, mid.x, mid.y - deckH - 20, 74, 0.48 * weights.lateNight);
        drawWarmRadialGlow(ctx, deskPt.x, deskPt.y - deckH - 16, 42, 0.42 * weights.lateNight);

        // Chi tiết sinh hoạt 00:00–03:00 (nằm gọn trong lòng phòng)
        const detailAlpha = Math.max(weights.midnight, weights.lateNight * 0.72);
        if (nightDetail && detailAlpha > 0.05) {
          ctx.globalCompositeOperation = 'source-over';
          drawDeskLampCone(ctx, deskPt.x - 9, deskPt.y - deckH - 24, 26, 20, detailAlpha);
          if (nightDetail.hasLaptopGlow) {
            drawLaptopScreenGlow(ctx, deskPt.x + 2, deskPt.y - deckH - 12, 0.95, detailAlpha, seed);
          }
          drawSteamingCupOrBowl(
            ctx,
            deskPt.x + 14,
            deskPt.y - deckH - 10,
            nightDetail.steamType,
            0.95,
            detailAlpha,
            seed
          );
        }
        ctx.restore();

        // Quầng sáng cực mềm tỏa nhẹ qua khung cửa kính (alpha thấp, bán kính gọn không lem mái)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        drawWarmRadialGlow(ctx, winPt.x, winPt.y - deckH - 22, 24, 0.22 * weights.lateNight);
        ctx.restore();
      }
      return;
    }

    // 2. SÁNG SỚM (05:30 -> 07:00)
    if (weights.earlyMorning > 0.04) {
      if (isSleepingNow) {
        // Phòng sinh viên ngủ say: không vẽ hộp tối đè lên mái, chỉ chữ zZ bay khẽ
        drawGentleFloatingZzz(ctx, bedPt.x + 2, bedPt.y - deckH - 26, 0.88, weights.earlyMorning, seed);
      } else if (isLitNow && morningDetail) {
        ctx.save();
        tracePolygonPath(ctx, clipPoly);
        ctx.clip();
        ctx.globalCompositeOperation = 'screen';
        drawWarmRadialGlow(ctx, mid.x, mid.y - deckH - 18, 62, 0.34 * weights.earlyMorning);
        ctx.restore();

        if (morningDetail.wateringPlants) {
          drawBalconyWateringEffect(ctx, porchPt.x + 12, porchPt.y - 4, 1.0, weights.earlyMorning, seed);
        }
        if (morningDetail.warmTea) {
          drawSteamingCupOrBowl(ctx, deskPt.x + 4, deskPt.y - deckH - 12, 'tea', 1.0, weights.earlyMorning, seed);
        }
      }
    }
  }

  // ==========================================================================
  // 8. VẼ CHI TIẾT ĐÊM & SÁNG SỚM CHO CĂN HỘ CAO TẦNG (ZERO fillRect!)
  // ==========================================================================
  function getHighriseRoomAnchors(room) {
    const { rect, side, unitType, buildingBounds } = room;
    const floorY = rect.y + rect.h - 4;

    let bedX = rect.x + rect.w * 0.24;
    let deskX = rect.x + rect.w * 0.62;
    if (unitType === 'single_studio') {
      bedX = rect.x + 20;
      deskX = rect.x + Math.min(rect.w - 22, 54);
    } else if (unitType === 'couple_apartment') {
      bedX = rect.x + rect.w * 0.24;
      deskX = rect.x + rect.w * 0.68;
    } else if (unitType === 'ritzy_luxury') {
      bedX = rect.x + rect.w * 0.16;
      deskX = rect.x + rect.w * 0.45;
    }

    const balconyX = side === 'right' ? rect.x + rect.w + 15 : rect.x - 15;
    const hallwayX =
      side === 'full'
        ? buildingBounds.cx
        : side === 'left'
          ? rect.x + rect.w + 8
          : rect.x - 8;

    return {
      floorY,
      bedX,
      bedY: floorY - 14,
      pillowX: bedX - 5,
      pillowY: floorY - 11,
      deskX,
      deskY: floorY - 14,
      winX: rect.x + rect.w * 0.5,
      winY: rect.y + rect.h * 0.46,
      balconyX,
      balconyY: floorY - 6,
      hallwayX,
      hallwayY: floorY - 12,
    };
  }

  /**
   * Tạo đa giác clip khít bên trong khung tường phòng chung cư (ưu tiên 6 đỉnh
   * Isometric nếu có floorCorners; nếu chỉ có rect thì thụt gọn vào bên trong
   * viền tường & trần để tuyệt đối không tràn lên mái hay bầu trời).
   */
  function buildHighriseUnitClipPolygon(room) {
    const c = room.floorCorners;
    if (c && typeof c.isoToFloorWorld === 'function') {
      const h = c.floorH || 67;
      const ins = 0.014;
      const zTop = Math.max(2, h - 1);
      return [
        c.isoToFloorWorld(ins, ins, zTop),
        c.isoToFloorWorld(1 - ins, ins, zTop),
        c.isoToFloorWorld(1 - ins, ins, 0.8),
        c.isoToFloorWorld(1 - ins, 1 - ins, 0.8),
        c.isoToFloorWorld(ins, 1 - ins, 0.8),
        c.isoToFloorWorld(ins, 1 - ins, zTop),
      ];
    }

    const r = room.rect;
    const padX = 2.5;
    const padTop = 3.0;
    const padBot = 2.0;
    return [
      { x: r.x + padX, y: r.y + padTop },
      { x: r.x + r.w - padX, y: r.y + padTop },
      { x: r.x + r.w - padX, y: r.y + r.h - padBot },
      { x: r.x + padX, y: r.y + r.h - padBot },
    ];
  }

  function drawHighriseUnitMidnightOrDawnEffects(ctx, room, weights) {
    const { rect, isLitNow, isSleepingNow, nightDetail, morningDetail, seed } = room;
    const a = getHighriseRoomAnchors(room);
    const artHandlesFloor = Boolean(
      global.HighriseInteriorArt &&
      typeof global.HighriseInteriorArt.isPostAtmosphereRegistered === 'function' &&
      global.HighriseInteriorArt.isPostAtmosphereRegistered()
    );
    const clipPoly = buildHighriseUnitClipPolygon(room);

    // 1. BAN ĐÊM KHUYA (22:30 -> 04:30)
    if (weights.lateNight > 0.04) {
      if (isSleepingNow) {
        // Phòng TẮT ĐÈN: KHÔNG vẽ fillRect hay hộp tối đè lên căn hộ!
        // Nếu HighriseInteriorArt chưa tự vẽ đèn ngủ + zZ thì vẽ ở đây.
        if (!artHandlesFloor) {
          ctx.save();
          tracePolygonPath(ctx, clipPoly);
          ctx.clip();
          drawTinyNightlight(ctx, a.pillowX, a.pillowY, 0.88, weights.lateNight, seed);
          ctx.restore();
          drawGentleFloatingZzz(ctx, a.bedX, a.bedY - 6, 0.82, weights.lateNight, seed);
        }
      } else if (isLitNow) {
        // Phòng BẬT ĐÈN: khóa chặt ctx.clip() trong lòng phòng
        ctx.save();
        tracePolygonPath(ctx, clipPoly);
        ctx.clip();

        if (!artHandlesFloor) {
          ctx.globalCompositeOperation = 'screen';
          tracePolygonPath(ctx, clipPoly);
          ctx.fillStyle = `rgba(255, 233, 184, ${(0.26 * weights.lateNight).toFixed(3)})`;
          ctx.fill();
          drawWarmRadialGlow(ctx, a.winX, a.winY - 2, Math.max(rect.w * 0.62, 46), 0.44 * weights.lateNight);
          drawWarmRadialGlow(ctx, a.deskX, a.deskY - 4, 34, 0.36 * weights.lateNight);
        }

        // Chi tiết sinh hoạt 00:00–03:00 (đèn bàn ấm, laptop xanh dịu, ly cà phê/bát mì khói mỏng)
        const detailAlpha = Math.max(weights.midnight, weights.lateNight * 0.72);
        if (nightDetail && detailAlpha > 0.05) {
          ctx.globalCompositeOperation = 'source-over';
          drawDeskLampCone(ctx, a.deskX - 7, a.deskY - 14, 20, 15, detailAlpha);
          if (nightDetail.hasLaptopGlow) {
            drawLaptopScreenGlow(ctx, a.deskX + 2, a.deskY, 0.80, detailAlpha, seed);
          }
          drawSteamingCupOrBowl(
            ctx,
            a.deskX + 12,
            a.deskY + 1,
            nightDetail.steamType,
            0.80,
            detailAlpha,
            seed
          );
        }
        ctx.restore();

        // Tỏa nhẹ qua khung cửa kính (chỉ khi HighriseInteriorArt chưa vẽ front glass spill)
        if (!artHandlesFloor) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          drawWarmRadialGlow(ctx, a.winX, a.winY, Math.min(rect.w * 0.42, 28), 0.20 * weights.lateNight);
          ctx.restore();
        }
      }
      return;
    }

    // 2. SÁNG SỚM (05:30 -> 07:00)
    if (weights.earlyMorning > 0.04) {
      if (isSleepingNow) {
        // Không vẽ hộp tối đè lên — chỉ chữ zZ bay khẽ
        drawGentleFloatingZzz(ctx, a.bedX, a.bedY - 6, 0.78, weights.earlyMorning, seed);
      } else if (isLitNow && morningDetail) {
        ctx.save();
        tracePolygonPath(ctx, clipPoly);
        ctx.clip();
        ctx.globalCompositeOperation = 'screen';
        drawWarmRadialGlow(ctx, a.winX, a.winY, Math.max(rect.w * 0.52, 38), 0.32 * weights.earlyMorning);
        ctx.restore();

        if (morningDetail.wateringPlants) {
          drawBalconyWateringEffect(ctx, a.balconyX, a.balconyY - 4, 0.85, weights.earlyMorning, seed);
        }
        if (morningDetail.warmTea) {
          drawSteamingCupOrBowl(ctx, a.deskX, a.deskY + 1, 'tea', 0.86, weights.earlyMorning, seed);
        }
      }
    }
  }

  // ==========================================================================
  // 9. ÁNH SÁNG ĐÈN ĐƯỜNG & BIỂN HIỆU QUÁN ĂN BAN ĐÊM (screen + lighter 0.22)
  // ==========================================================================
  function resolveWorldPoint(item, engine) {
    if (!item) return null;
    if (Number.isFinite(item.x) && Number.isFinite(item.y)) {
      return { x: item.x, y: item.y };
    }
    if (
      engine &&
      typeof engine.isoToWorld === 'function' &&
      Number.isFinite(item.gx) &&
      Number.isFinite(item.gy)
    ) {
      const p = engine.isoToWorld(item.gx, item.gy);
      return { x: p.x, y: p.y - (Number(item.elev) || 0) };
    }
    return null;
  }

  function collectNightStreetLampsAndSigns(rooms) {
    const engine = global.TownEngine;
    const bConfig = global.BUILDING_CONFIG;
    const lamps = [];
    const signs = [];

    // 1. Lấy từ danh sách đăng ký thủ công (nếu có)
    state.customStreetLamps.forEach((l) => {
      const p = resolveWorldPoint(l, engine);
      if (p) lamps.push({ x: p.x, y: p.y, radius: l.radius || 52, seed: hashString(l.id || `${p.x}_${p.y}`) });
    });
    state.customShopSigns.forEach((s, idx) => {
      const p = resolveWorldPoint(s, engine);
      if (p) {
        signs.push({
          x: p.x,
          y: p.y,
          radius: s.radius || 46,
          colorIdx: Number.isFinite(s.colorIdx) ? s.colorIdx : idx,
          seed: hashString(s.id || `${p.x}_${p.y}`),
        });
      }
    });

    // 2. Tự động đọc từ TownEngine / BUILDING_CONFIG nếu có khai báo đèn đường hoặc cửa tiệm
    const rawLamps =
      (engine && (engine.streetLamps || engine.lamps)) ||
      (bConfig && (bConfig.streetLamps || bConfig.lamps)) ||
      [];
    if (Array.isArray(rawLamps)) {
      rawLamps.forEach((l, idx) => {
        const p = resolveWorldPoint(l, engine);
        if (p) lamps.push({ x: p.x, y: p.y - 26, radius: l.radius || 50, seed: idx * 31 + 7 });
      });
    }

    const rawShops =
      (engine && (engine.shops || engine.shopSigns || engine.facilities)) ||
      (bConfig && (bConfig.shops || bConfig.shopSigns || bConfig.facilities)) ||
      [];
    if (Array.isArray(rawShops)) {
      rawShops.forEach((s, idx) => {
        const p = resolveWorldPoint(s, engine);
        if (p) signs.push({ x: p.x, y: p.y - 22, radius: s.radius || 44, colorIdx: idx, seed: idx * 53 + 11 });
      });
    }

    // 3. Nếu chưa có danh sách đèn đường sẵn, tự đặt ánh đèn đường dịu tại lối đi phía trước các cụm nhà
    if (lamps.length === 0 && engine && typeof engine.isoToWorld === 'function') {
      const seenKeys = new Set();
      rooms.forEach((r) => {
        if (r.kind !== 'villa' || !r.lot) return;
        const lot = r.lot;
        const lgx = lot.gx + lot.w + 0.35;
        const lgy = lot.doorSide === 'south' ? lot.gy + lot.d + 0.55 : lot.gy - 0.55;
        const key = `${Math.round(lgx)}_${Math.round(lgy)}`;
        if (seenKeys.has(key)) return;
        seenKeys.add(key);
        const p = engine.isoToWorld(lgx, lgy);
        lamps.push({ x: p.x, y: p.y - 22, radius: 46, seed: r.seed });
      });
    }

    return { lamps, signs };
  }

  function drawStreetLampsAndShopSigns(ctx, rooms, weights) {
    const strength = clamp(Math.max(weights.lateNight, weights.nightAlpha, weights.duskAlpha * 0.45), 0, 1);
    if (strength <= 0.05) return;

    const { lamps, signs } = collectNightStreetLampsAndSigns(rooms);
    if (!lamps.length && !signs.length) return;

    const baseAlpha = PALETTE.streetLightAlpha * strength; // 0.22 khi đêm hoàn toàn

    // 1. Ánh đèn đường ban đêm: lớp 'screen' mềm mại + 'lighter' alpha thấp 0.22
    lamps.forEach((lamp) => {
      const shimmer = 0.94 + Math.sin(state.animTime * 2.1 + lamp.seed) * 0.06;
      const r = lamp.radius;
      const aScreen = clamp(baseAlpha * 1.15 * shimmer, 0, 0.28);
      const aLighter = clamp(baseAlpha * shimmer, 0, 0.22);

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const halo = ctx.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, r * 1.25);
      halo.addColorStop(0, `rgba(255, 233, 184, ${aScreen.toFixed(3)})`);
      halo.addColorStop(0.5, `rgba(255, 214, 142, ${(aScreen * 0.45).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(255, 200, 120, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Lớp lighter alpha thấp 0.22 tạo độ lung linh tự nhiên & vệt sáng hắt xuống mặt đường
      ctx.globalCompositeOperation = 'lighter';
      const core = ctx.createRadialGradient(lamp.x, lamp.y, 1, lamp.x, lamp.y, r * 0.65);
      core.addColorStop(0, `rgba(255, 238, 198, ${aLighter.toFixed(3)})`);
      core.addColorStop(0.55, `rgba(255, 222, 156, ${(aLighter * 0.42).toFixed(3)})`);
      core.addColorStop(1, 'rgba(255, 208, 134, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, r * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Vệt sáng mềm rọi xuống mặt vỉa hè cát mật ong bên dưới cột đèn
      const poolY = lamp.y + 22;
      const pool = ctx.createRadialGradient(lamp.x, poolY, 2, lamp.x, poolY, r * 0.72);
      pool.addColorStop(0, `rgba(255, 233, 184, ${(aLighter * 0.85).toFixed(3)})`);
      pool.addColorStop(1, 'rgba(255, 218, 148, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(lamp.x, poolY, r * 0.72, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 2. Ánh sáng biển hiệu quán ăn ban đêm: 'screen' + 'lighter' alpha thấp 0.22
    signs.forEach((sign) => {
      const swatch = PALETTE.shopSignColors[Math.abs(sign.colorIdx) % PALETTE.shopSignColors.length];
      const breathe = 0.92 + Math.sin(state.animTime * 2.6 + sign.seed) * 0.08;
      const aLighter = clamp(baseAlpha * breathe, 0, 0.22);
      const r = sign.radius;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const outer = ctx.createRadialGradient(sign.x, sign.y, 2, sign.x, sign.y, r * 1.2);
      outer.addColorStop(0, `rgba(${swatch.rgb}, ${(aLighter * 1.2).toFixed(3)})`);
      outer.addColorStop(0.55, `rgba(${swatch.rgb}, ${(aLighter * 0.45).toFixed(3)})`);
      outer.addColorStop(1, `rgba(${swatch.rgb}, 0)`);
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(sign.x, sign.y, r * 1.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalCompositeOperation = 'lighter';
      const inner = ctx.createRadialGradient(sign.x, sign.y, 1, sign.x, sign.y, r * 0.55);
      inner.addColorStop(0, `rgba(${swatch.rgb}, ${aLighter.toFixed(3)})`);
      inner.addColorStop(1, `rgba(${swatch.rgb}, 0)`);
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(sign.x, sign.y, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // ==========================================================================
  // 10. CHẾ ĐỘ "NGƯỜI QUAN SÁT DỊU DÀNG" (PHÍM H ẨN HUD VÀO BAN ĐÊM)
  // ==========================================================================
  function ensureWhisperUI() {
    if (state.whisperEl || !global.document || !global.document.body) return;

    if (!document.getElementById('midnightObserverStyles')) {
      const style = document.createElement('style');
      style.id = 'midnightObserverStyles';
      style.textContent = `
        .midnight-gentle-whisper {
          position: fixed;
          left: 50%;
          bottom: 18px;
          transform: translateX(-50%) translateY(8px);
          z-index: 26;
          pointer-events: none;
          user-select: none;
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 5px 14px;
          border-radius: 999px;
          background: rgba(22, 30, 58, 0.52);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          border: 1px solid rgba(255, 233, 184, 0.24);
          color: rgba(255, 244, 218, 0.88);
          font: 600 11.5px/1.4 'Nunito', system-ui, -apple-system, sans-serif;
          letter-spacing: 0.02em;
          text-shadow: 0 1px 6px rgba(18, 24, 48, 0.58);
          opacity: 0;
          transition: opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1),
                      transform 0.75s cubic-bezier(0.22, 1, 0.36, 1);
          white-space: nowrap;
          max-width: calc(100vw - 28px);
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .midnight-gentle-whisper.is-visible {
          opacity: 1;
          transform: translateX(-50%) translateY(0);
        }
        .midnight-gentle-whisper.is-dawn {
          background: rgba(66, 46, 38, 0.42);
          border-color: rgba(229, 209, 168, 0.34);
          color: rgba(252, 244, 230, 0.92);
        }
        .midnight-whisper-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #FFE9B8;
          box-shadow: 0 0 8px rgba(255, 233, 184, 0.88);
          flex-shrink: 0;
          animation: midnightWhisperPulse 3.6s ease-in-out infinite;
        }
        @keyframes midnightWhisperPulse {
          0%, 100% { opacity: 0.55; transform: scale(0.92); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        @media (max-width: 640px) {
          .midnight-gentle-whisper {
            bottom: 12px;
            font-size: 10.5px;
            padding: 4px 11px;
          }
        }
      `;
      document.head.appendChild(style);
    }

    const el = document.createElement('div');
    el.id = 'midnightGentleWhisper';
    el.className = 'midnight-gentle-whisper';
    el.setAttribute('aria-live', 'polite');

    const dot = document.createElement('span');
    dot.className = 'midnight-whisper-dot';

    const txt = document.createElement('span');
    txt.className = 'midnight-whisper-text';

    el.appendChild(dot);
    el.appendChild(txt);
    document.body.appendChild(el);

    state.whisperEl = el;
    state.whisperDotEl = dot;
    state.whisperTextEl = txt;
  }

  function buildGentleWhisperText(summary, weights) {
    const timeStr = summary.timeLabel12;
    const lit = summary.litCount;

    if (weights.earlyMorning > 0.25) {
      if (lit > 0) {
        return `${timeStr} • Sương sớm vừa tan, đã có ${lit} ô cửa sổ thức dậy pha trà cùng bạn...`;
      }
      return `${timeStr} • Thị trấn đang khẽ cựa mình trong ánh nắng sớm dịu dàng...`;
    }

    if (weights.midnight > 0.25 || weights.lateNight > 0.25) {
      if (lit <= 0) {
        return `${timeStr} • Cả khu phố đã ngủ say dưới ánh đèn đường vàng dịu...`;
      }
      if (lit === 1) {
        return `${timeStr} • Vẫn còn 1 ô cửa sổ đang sáng đèn cùng bạn...`;
      }
      return `${timeStr} • Vẫn còn ${lit} ô cửa sổ đang sáng đèn cùng bạn...`;
    }

    return `${timeStr} • ${lit > 0 ? `Có ${lit} ô cửa sổ đang tỏa ánh đèn vàng mật ong ấm áp...` : 'Màn đêm dịu êm đang ghé qua khu phố...'}`;
  }

  function updateScenicWhisper(summary, weights) {
    ensureWhisperUI();
    if (!state.whisperEl) return;

    const hudHidden = Boolean(document.body && document.body.classList.contains('hud-hidden'));
    const isNightOrDawn =
      weights.lateNight > 0.15 ||
      weights.nightAlpha > 0.25 ||
      weights.earlyMorning > 0.25;

    const shouldShow = state.enabled && state.scenicMessageEnabled && hudHidden && isNightOrDawn;
    summary.scenicMode = hudHidden;

    if (!shouldShow) {
      state.whisperEl.classList.remove('is-visible');
      return;
    }

    const msg = buildGentleWhisperText(summary, weights);
    const key = `${msg}|${weights.earlyMorning > 0.25 ? 'dawn' : 'night'}`;
    if (key !== state.lastWhisperKey) {
      state.lastWhisperKey = key;
      if (state.whisperTextEl) {
        state.whisperTextEl.textContent = msg;
      }
      state.whisperEl.classList.toggle('is-dawn', weights.earlyMorning > 0.25);
    }
    state.whisperEl.classList.add('is-visible');
  }

  function bindNonConflictingScenicKey() {
    if (global._midnightLightsHKeyBound) return;
    global._midnightLightsHKeyBound = true;

    const isTyping = () => {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    window.addEventListener(
      'keydown',
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || isTyping()) return;
        if (e.key === 'h' || e.key === 'H') {
          state.hKeyBeforeToggle = document.body.classList.contains('hud-hidden');
          global.setTimeout(() => {
            if (state.hKeyBeforeToggle === null) return;
            const after = document.body.classList.contains('hud-hidden');
            if (after === state.hKeyBeforeToggle) {
              document.body.classList.toggle('hud-hidden');
            }
            state.hKeyBeforeToggle = null;
          }, 0);
        }
      },
      true
    );
  }

  // ==========================================================================
  // 11. LỚP RENDER CHÍNH (POST-ATMOSPHERE TRÊN window.TownEngine)
  // ==========================================================================
  function renderMidnightLightsLayer(ctx, lightPhase) {
    if (!state.enabled || !ctx) {
      updateScenicWhisper(state.lastSummary, {
        lateNight: 0,
        midnight: 0,
        earlyMorning: 0,
        nightAlpha: 0,
      });
      return;
    }

    applyCozyPaletteTokens();

    const now = performance.now();
    if (!state.lastFrameTs) state.lastFrameTs = now;
    const dt = Math.min(0.05, Math.max(0, (now - state.lastFrameTs) / 1000));
    state.lastFrameTs = now;
    state.animTime += dt;

    const hour = resolveGameHour(lightPhase);
    const weights = computePhaseWeights(hour, lightPhase);

    // 1. Phủ 1 lớp bầu không khí đêm xanh indigo trầm dịu đều lên toàn bộ ngoại cảnh:
    //    rgba(22, 30, 58, 0.44) — không vẽ hộp tối riêng đè lên mái hay từng phòng ngủ.
    drawGlobalAtmosphereVeil(ctx, weights);

    // 2. Thu thập tất cả căn hộ/biệt thự & vẽ ánh sáng bật/tắt đèn chuẩn Cozy
    const rooms = collectAllActiveRooms(hour, weights);

    let litCount = 0;
    let sleepingCount = 0;
    let earlyBirdCount = 0;

    for (let i = 0; i < rooms.length; i += 1) {
      const room = rooms[i];
      if (room.isLitNow) litCount += 1;
      if (room.isSleepingNow) sleepingCount += 1;
      if (room.morningDetail) earlyBirdCount += 1;

      if (room.kind === 'villa') {
        drawVillaMidnightOrDawnEffects(ctx, room, weights);
      } else if (room.kind === 'highrise_unit') {
        drawHighriseUnitMidnightOrDawnEffects(ctx, room, weights);
      }
    }

    // 3. Ánh sáng đèn đường & biển hiệu quán ăn ban đêm ('screen' + 'lighter' alpha 0.22)
    drawStreetLampsAndShopSigns(ctx, rooms, weights);

    // 4. Kết nối nhẹ với SliceOfLifeData trong khung 00:00–03:00
    if (
      weights.midnight >= 0.9 &&
      global.SliceOfLifeData &&
      typeof global.SliceOfLifeData.checkMidnightMoments === 'function' &&
      now - state.lastMidnightCheckTs > 120000
    ) {
      state.lastMidnightCheckTs = now;
      try {
        const residentList = rooms
          .filter((r) => r.resident && r.resident.id)
          .map((r) => ({
            id: r.resident.id,
            name: r.resident.name,
            roomId: r.id,
            archetypeId: r.schedule.archetypeId,
          }));
        global.SliceOfLifeData.checkMidnightMoments(residentList, hour);
      } catch {
        // Không ảnh hưởng vòng render 60fps
      }
    }

    // 5. Cập nhật thống kê & dòng thông điệp "Người quan sát dịu dàng"
    state.lastSummary = {
      hour,
      timeLabel24: formatTime24(hour),
      timeLabel12: formatTime12(hour),
      phase: weights.phase,
      totalRooms: rooms.length,
      litCount,
      sleepingCount,
      earlyBirdCount,
      litRatio: rooms.length > 0 ? +(litCount / rooms.length).toFixed(2) : 0,
      scenicMode: Boolean(document.body && document.body.classList.contains('hud-hidden')),
      rooms: rooms.map((r) => ({
        id: r.id,
        kind: r.kind,
        label: r.label,
        archetypeId: r.schedule.archetypeId,
        state: r.schedule.state,
        isLit: r.isLitNow,
        isSleeping: r.isSleepingNow,
      })),
    };

    updateScenicWhisper(state.lastSummary, weights);
  }

  // ==========================================================================
  // 12. ĐĂNG KÝ AN TOÀN VÀO window.TownEngine
  // ==========================================================================
  function registerIntoTownEngine() {
    if (state.registered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerPostAtmosphere !== 'function') {
      return false;
    }

    applyCozyPaletteTokens();
    engine.registerPostAtmosphere(renderMidnightLightsLayer);
    ensureWhisperUI();
    bindNonConflictingScenicKey();
    state.registered = true;
    return true;
  }

  function bootstrap() {
    applyCozyPaletteTokens();
    if (registerIntoTownEngine()) return;
    let tries = 0;
    const timer = global.setInterval(() => {
      tries += 1;
      if (registerIntoTownEngine() || tries >= 80) {
        global.clearInterval(timer);
      }
    }, 100);
  }

  // ==========================================================================
  // 13. XUẤT GLOBAL API: window.MidnightLightsRender
  // ==========================================================================
  const MidnightLightsRender = {
    COZY_PALETTE,
    PALETTE,
    CONFIG,
    isRegistered: () => state.registered,
    isEnabled: () => state.enabled,
    setEnabled: (flag) => {
      state.enabled = Boolean(flag);
      if (!state.enabled && state.whisperEl) {
        state.whisperEl.classList.remove('is-visible');
      }
    },
    getCurrentHour: () => state.lastSummary.hour,
    setHourOverride: (hourFloatOrNull) => {
      if (hourFloatOrNull === null || hourFloatOrNull === undefined || hourFloatOrNull === '') {
        state.hourOverride = null;
      } else {
        state.hourOverride = normalizeHour(hourFloatOrNull);
      }
      return state.hourOverride;
    },
    clearHourOverride: () => {
      state.hourOverride = null;
    },
    setScenicMessageEnabled: (flag) => {
      state.scenicMessageEnabled = Boolean(flag);
      if (!state.scenicMessageEnabled && state.whisperEl) {
        state.whisperEl.classList.remove('is-visible');
      }
    },
    registerStreetLamp: (lamp) => {
      if (lamp) state.customStreetLamps.push(lamp);
    },
    registerShopSign: (sign) => {
      if (sign) state.customShopSigns.push(sign);
    },
    clearCustomNightLights: () => {
      state.customStreetLamps.length = 0;
      state.customShopSigns.length = 0;
    },
    getCozyPalette: () => ({ ...COZY_PALETTE }),
    getState: () => JSON.parse(JSON.stringify(state.lastSummary)),
    refresh: () => {
      applyCozyPaletteTokens();
      if (!state.registered) registerIntoTownEngine();
    },
  };

  global.MidnightLightsRender = MidnightLightsRender;

  if (global.document && global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(typeof window !== 'undefined' ? window : globalThis);