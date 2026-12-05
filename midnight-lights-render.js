/**
 * ============================================================================
 * COZY APARTMENT — NHỊP SINH HOẠT NGÀY–ĐÊM & "SÁNG ĐÈN XUYÊN ĐÊM"
 * File: midnight-lights-render.js (Độc lập — không sửa slice-of-life-data.js,
 *       building.js hay highrise-render.js)
 * ============================================================================
 * Tính năng đồ họa & không khí:
 *  - Đăng ký an toàn lên window.TownEngine (registerPostAtmosphere), TUYỆT ĐỐI
 *    không ghi đè window.TownEngine.camera.zoom hay điều khiển phím ↑ ↓ ← →.
 *  - Tông màu đêm xanh tím trầm ấm dịu mắt, êm ái (không tối đen kịt).
 *  - Đối lập đêm khuya (22:30 -> 04:30):
 *      + 70%–80% căn hộ tắt đèn chính, chìm trong ánh xanh đêm dịu nhẹ kèm
 *        hiệu ứng chữ `zZ` bay lên thật khẽ từ giường ngủ.
 *      + 20%–30% ô cửa sổ & căn hộ sáng đèn vàng ấm áp (#FFE6A3) dựa theo
 *        lịch trình thật trong window.SliceOfLifeData (sinh viên ôn thi,
 *        nhân viên văn phòng chạy deadline/OT, họa sĩ/streamer thức đêm),
 *        tỏa quầng sáng hắt qua cửa sổ và hành lang.
 *  - Chi tiết sinh hoạt nhỏ bên trong ánh đèn:
 *      + Ban đêm (00:00–03:00): ánh xanh dịu từ màn hình laptop/máy tính,
 *        quầng đèn bàn học ấm, làn khói mỏng bay lên từ ly cà phê / bát mì đêm.
 *      + Sáng sớm (05:30–07:00): phòng người lớn tuổi sáng đèn sớm nhất với
 *        hiệu ứng tưới cây ban công & tách trà ấm bốc khói, trong khi phòng
 *        sinh viên vẫn tắt đèn ngủ say.
 *  - Chế độ "Người quan sát dịu dàng": Khi ẩn HUD bằng phím H vào ban đêm
 *    (hoặc sáng sớm tinh mơ), hiển thị dòng thông điệp mờ cực nhỏ & tinh tế
 *    ở góc dưới màn hình theo thời gian thực và số ô cửa sổ đang sáng đèn.
 *
 * Xuất ra global: window.MidnightLightsRender
 * Cách tích hợp vào index.html (đặt sau building.js, slice-of-life-data.js,
 * highrise-render.js):
 *   <script src="midnight-lights-render.js"></script>
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. BẢNG MÀU DỊU MẮT & CẤU HÌNH ÁNH SÁNG NGÀY – ĐÊM
  // ==========================================================================
  const PALETTE = Object.freeze({
    warmLampHex: '#FFE6A3',
    warmLampCore: 'rgba(255, 230, 163, 0.78)',
    warmLampMid: 'rgba(255, 214, 134, 0.36)',
    warmLampSoft: 'rgba(255, 204, 122, 0.0)',
    hallwaySpill: 'rgba(255, 226, 154, 0.34)',

    // Tông xanh tím trầm ấm cho ban đêm (không đen kịt)
    nightVeilSoft: 'rgba(36, 40, 78, 0.14)',
    sleepRoomShade: 'rgba(30, 36, 72, 0.54)',
    sleepRoomShadeFocus: 'rgba(30, 36, 72, 0.24)',
    sleepWindowTint: 'rgba(46, 56, 98, 0.62)',

    // Ánh xanh dịu từ màn hình laptop/PC lúc 00:00–03:00
    laptopGlowCore: 'rgba(154, 226, 255, 0.72)',
    laptopGlowMid: 'rgba(128, 206, 250, 0.26)',
    laptopGlowEdge: 'rgba(128, 206, 250, 0.0)',

    // Làn khói cà phê / mì đêm / trà sáng
    steamStroke: 'rgba(255, 250, 240, 0.62)',
    steamSoft: 'rgba(248, 242, 234, 0.32)',

    // Chữ zZ đêm khuya & sáng sớm
    zzzFill: '#DDE5FF',
    zzzStroke: 'rgba(38, 44, 82, 0.78)',

    // Sáng sớm 05:30–07:00
    dawnGlow: 'rgba(255, 220, 184, 0.14)',
    dawnSleepShade: 'rgba(44, 52, 90, 0.32)',
    waterDrop: '#A8E2F8',
    waterSparkle: '#FFFFFF',
    outline: '#523B31',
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
    enabled: true,
    hourOverride: null, // Cho phép preview thủ công khung giờ bất kỳ (0..24)
    scenicMessageEnabled: true,
    lastFrameTs: 0,
    animTime: 0,
    lastMidnightCheckTs: 0,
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
  // 3. TIỆN ÍCH THỜI GIAN & PHÂN LOẠI NHỊP NGÀY – ĐÊM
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

  /**
   * Đọc giờ trong game ưu tiên theo thứ tự:
   *  1. hourOverride (nếu người dùng chủ động đặt để xem thử)
   *  2. ResidentsEngine.getTimeInfo() (đồng bộ hoàn toàn với building.js)
   *  3. Nếu người dùng bấm nút 🌙 Preview Đêm trên building.js trong khi giờ
   *     hiện tại là ban ngày -> tự chuyển giờ hiển thị ánh sáng về ~01:45 AM
   *     để hiệu ứng "Sáng Đèn Xuyên Đêm" hiện lên ngay lập tức.
   *  4. Đồng hồ hệ thống thực tế.
   */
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

    // Nếu người chơi đang bật nút preview đêm (🌙) trong building.js mà đồng hồ đang là ban ngày
    const nightAlpha = Number(lightPhase?.nightAlpha) || 0;
    if (nightAlpha >= 0.85 && !isInHourRange(baseHour, 21.0, 5.25)) {
      // Giữ khung giờ đêm khuya êm ái quanh 01:45 AM (trôi rất chậm theo phút thực)
      const driftMins = (realNow.getMinutes() % 45) / 60;
      return normalizeHour(1.25 + driftMins);
    }

    return baseHour;
  }

  /**
   * Tính cường độ mượt của từng giai đoạn sinh hoạt trong ngày:
   *  - lateNightFactor: 22:30 -> 04:30 (fade mượt 25 phút ở hai đầu)
   *  - midnightDetailFactor: 00:00 -> 03:00 (laptop glow, đèn bàn, khói cà phê/mì)
   *  - earlyMorningFactor: 05:30 -> 07:00 (người lớn tuổi dậy sớm tưới cây/trà ấm)
   */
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

    // Nếu đang ở trạng thái đêm preview thủ công, đảm bảo lateNight đạt mượt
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

    let phase = 'day';
    if (midnight >= 0.5) phase = 'midnight';
    else if (lateNight >= 0.4) phase = 'late_night';
    else if (earlyMorning >= 0.3) phase = 'early_morning';
    else if ((lightPhase?.nightAlpha || 0) >= 0.3) phase = 'evening_night';
    else if ((lightPhase?.duskAlpha || 0) >= 0.3) phase = 'dusk';

    return {
      phase,
      lateNight: clamp(lateNight, 0, 1),
      midnight: clamp(midnight, 0, 1),
      earlyMorning: clamp(earlyMorning, 0, 1),
      nightAlpha: clamp(Number(lightPhase?.nightAlpha) || 0, 0, 1),
    };
  }

  // ==========================================================================
  // 4. ĐỌC LỊCH TRÌNH CƯ DÂN TỪ window.SliceOfLifeData & TÍNH TỶ LỆ SÁNG ĐÈN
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
      return 'office_worker'; // Nhóm làm việc tự do / sáng tạo thức đêm
    }

    // Phân bổ tự nhiên dựa theo loại căn hộ và mã phòng (ổn định theo hash)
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
        // Rơi về lịch trình dự phòng nếu dữ liệu ngoài có lỗi
      }
    }

    // Lịch trình dự phòng đồng bộ 100% khung giờ với SliceOfLifeData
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

  /**
   * Xác định danh sách đầy đủ các phòng/căn hộ đang hiện diện trên bản đồ:
   *  - Các Biệt Thự / Nhà trọ đã xây của building.js (isometric)
   *  - Các Căn Hộ tầng T1..Tn của tòa nhà cao tầng đã mở khóa trong highrise-render.js
   */
  function collectAllActiveRooms(hour, weights) {
    const rooms = [];
    const engine = global.TownEngine;
    const bConfig = global.BUILDING_CONFIG;

    // 1. Thu thập các Biệt thự (Villa) đã xây từ building.js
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

        // Ưu tiên chọn cư dân có đặc điểm nổi bật (retiree vào sáng sớm, night owl vào đêm khuya)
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
    if (
      global.HighriseRender &&
      typeof global.HighriseRender.getAllBounds === 'function'
    ) {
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
            buildingBounds: bBound,
            label: ur.roomCode || ur.unitId,
            rect: ur,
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

    // 3. Quyết định trạng thái sáng / tắt đèn cho từng phòng dựa trên lịch trình thật
    //    và cân bằng tỷ lệ 70%–80% tắt đèn / 20%–30% sáng đèn vào đêm khuya (22:30 -> 04:30)
    assignRoomLightingStates(rooms, hour, weights);
    return rooms;
  }

  function computeNightOwlScore(room, hour) {
    const { schedule, seed } = room;
    const h = normalizeHour(hour);
    let score = 0;

    // Ưu tiên cao nhất cho phòng có lịch trình thật đang windowLit trong SliceOfLifeData
    if (schedule.windowLit) score += 50;

    // Sinh viên ôn thi đêm (22:30 -> 02:45)
    if (schedule.archetypeId === 'student') {
      if (h >= 22.5 || h < 2.75) score += 36;
      else if (h < 3.5) score += 16;
    }

    // Nhân viên văn phòng chạy deadline / OT (22:30 -> 02:30)
    if (schedule.archetypeId === 'office_worker') {
      if (h >= 22.5 || h < 2.25) score += 32;
      else if (h < 3.25) score += 14;
    }

    // Họa sĩ / Streamer / Developer thức đêm (22:30 -> 03:30)
    if (schedule.isCreativeOwl) {
      if (h >= 22.5 || h < 3.5) score += 38;
      else score += 12;
    }

    // Người lớn tuổi gần như luôn ngủ sớm sau 21:30
    if (schedule.archetypeId === 'retiree') {
      score -= 80;
    }

    // Cặp đôi tắt đèn sau 23:30
    if (schedule.archetypeId === 'young_couple' && (h >= 23.5 || h < 5.0)) {
      score -= 45;
    }

    // Thêm độ lệch ổn định theo mã phòng + ca đêm để các ô sáng phân bố tự nhiên lác đác
    const timeBucket = Math.floor(((h + 2) % 24) / 1.5);
    const jitter = ((seed + timeBucket * 2654435761) >>> 0) % 24;
    return score + jitter;
  }

  function assignRoomLightingStates(rooms, hour, weights) {
    const total = rooms.length;
    if (!total) return;

    // A. Khung giờ đêm khuya 22:30 -> 04:30: đối lập 70%–80% tắt đèn, 20%–30% sáng đèn vàng ấm
    if (weights.lateNight > 0.05) {
      const scored = rooms.map((r) => ({
        room: r,
        score: computeNightOwlScore(r, hour),
      }));

      // Số phòng sáng mục tiêu nằm trong khoảng 20%–30% (tối thiểu 1 nếu có >= 1 phòng và < 04:00)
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

        // Loại chi tiết sinh hoạt đêm khuya 00:00–03:00 bên trong các phòng đang thức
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

    // B. Khung giờ sáng sớm 05:30 -> 07:00: Người lớn tuổi thức dậy đầu tiên (tưới cây / trà ấm),
    //    trong khi phòng sinh viên vẫn tắt đèn ngủ say.
    if (weights.earlyMorning > 0.05) {
      let anyEarlyBird = false;

      rooms.forEach((r) => {
        const arch = r.schedule.archetypeId;
        if (arch === 'retiree') {
          r.isLitNow = true;
          r.isSleepingNow = false;
          r.morningDetail = {
            wateringPlants: true,
            warmTea: true,
          };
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

      // Nếu bản đồ hiện tại (ví dụ chỉ mới có 3 Villa đầu) chưa có cư dân retiree rõ ràng,
      // chọn 1 phòng không phải sinh viên thức dậy sớm nhất để người chơi vẫn thấy hiệu ứng sáng sớm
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

    // C. Các khung giờ khác (chiều tối / ban ngày): dùng trực tiếp trạng thái từ SliceOfLifeData
    rooms.forEach((r) => {
      const lit = weights.nightAlpha > 0.15 ? Boolean(r.schedule.windowLit) : false;
      r.isLitNow = lit;
      r.isSleepingNow = weights.nightAlpha > 0.3 && r.schedule.state === 'sleeping';
      r.nightDetail = null;
      r.morningDetail = null;
    });
  }

  // ==========================================================================
  // 5. HÀM VẼ ĐỒ HỌA ÁNH SÁNG & CHI TIẾT SINH HOẠT NHỎ TRÊN CANVAS 2.5D
  // ==========================================================================
  function drawWarmRadialGlow(ctx, x, y, radius, alpha) {
    if (alpha <= 0.01 || radius <= 1) return;
    const grad = ctx.createRadialGradient(x, y, Math.max(2, radius * 0.08), x, y, radius);
    grad.addColorStop(0, `rgba(255, 230, 163, ${clamp(alpha, 0, 1).toFixed(3)})`);
    grad.addColorStop(0.45, `rgba(255, 214, 134, ${clamp(alpha * 0.48, 0, 1).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 204, 122, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDeskLampCone(ctx, x, y, width, height, intensity) {
    if (intensity <= 0.02) return;
    ctx.save();
    // Chụp đèn bàn ấm áp nhỏ xinh
    ctx.fillStyle = PALETTE.warmLampHex;
    ctx.globalAlpha = clamp(intensity * 0.92, 0, 1);
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Quầng sáng nón hắt xuống mặt bàn học
    const grad = ctx.createLinearGradient(x, y, x, y + height);
    grad.addColorStop(0, `rgba(255, 230, 163, ${(0.58 * intensity).toFixed(3)})`);
    grad.addColorStop(0.6, `rgba(255, 220, 142, ${(0.24 * intensity).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 212, 128, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 3, y + 1);
    ctx.lineTo(x + 3, y + 1);
    ctx.lineTo(x + width * 0.55, y + height);
    ctx.lineTo(x - width * 0.55, y + height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawLaptopScreenGlow(ctx, x, y, scale, intensity, seed) {
    if (intensity <= 0.02) return;
    // Nhịp nháy cực nhẹ mô phỏng màn hình gõ bài / đọc tài liệu đêm khuya
    const flicker = 0.88 + Math.sin(state.animTime * 4.2 + seed) * 0.07 + Math.sin(state.animTime * 9.3 + seed * 0.3) * 0.05;
    const alpha = clamp(intensity * flicker, 0, 1);

    ctx.save();
    // Ánh xanh dịu hắt ra không gian quanh góc bàn
    const rad = 18 * scale;
    const grad = ctx.createRadialGradient(x, y - 2 * scale, 1.2, x, y - 2 * scale, rad);
    grad.addColorStop(0, `rgba(154, 226, 255, ${(0.72 * alpha).toFixed(3)})`);
    grad.addColorStop(0.48, `rgba(128, 206, 250, ${(0.26 * alpha).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(128, 206, 250, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 2 * scale, rad, 0, Math.PI * 2);
    ctx.fill();

    // Thân màn hình laptop mini phát sáng xanh pastel
    const w = 9 * scale;
    const h = 6 * scale;
    ctx.fillStyle = '#4B5A72';
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h, w, h, 1.4);
    ctx.fill();

    ctx.fillStyle = `rgba(186, 238, 255, ${(0.94 * alpha).toFixed(3)})`;
    ctx.fillRect(x - w / 2 + 1.1 * scale, y - h + 1 * scale, w - 2.2 * scale, h - 2 * scale);

    // Đế bàn phím mỏng
    ctx.fillStyle = '#6C7A92';
    ctx.fillRect(x - w * 0.62, y, w * 1.24, 1.6 * scale);
    ctx.restore();
  }

  function drawSteamingCupOrBowl(ctx, x, y, type, scale, intensity, seed) {
    if (intensity <= 0.02) return;
    ctx.save();

    // Ly cà phê / Tách trà / Bát mì đêm nhỏ xinh
    if (type === 'noodles') {
      ctx.fillStyle = '#F6D7B8';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.arc(x, y - 1.5 * scale, 4.2 * scale, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE4A8';
      ctx.fillRect(x - 3.2 * scale, y - 2.3 * scale, 6.4 * scale, 1.3 * scale);
    } else if (type === 'tea') {
      // Tách trà sáng gốm xanh ngọc / kem
      ctx.fillStyle = '#E5F2E2';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.roundRect(x - 3.2 * scale, y - 4.4 * scale, 6.4 * scale, 4.4 * scale, [1, 1, 2.5, 2.5]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C7D698';
      ctx.fillRect(x - 2.3 * scale, y - 4.0 * scale, 4.6 * scale, 1.2 * scale);
    } else {
      // Ly cà phê đêm ấm áp
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = PALETTE.outline;
      ctx.lineWidth = 0.9 * scale;
      ctx.beginPath();
      ctx.roundRect(x - 2.8 * scale, y - 5.0 * scale, 5.6 * scale, 5.0 * scale, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8B5E3C';
      ctx.fillRect(x - 2.0 * scale, y - 4.4 * scale, 4.0 * scale, 1.3 * scale);
    }

    // 2 làn khói mỏng uốn lượn bay lên êm ái
    for (let i = 0; i < 2; i += 1) {
      const cycle = (state.animTime * 0.42 + i * 0.5 + (seed % 10) * 0.1) % 1;
      const alpha = Math.sin(cycle * Math.PI) * 0.72 * intensity;
      if (alpha <= 0.02) continue;

      const baseX = x + (i === 0 ? -1.4 : 1.5) * scale;
      const startY = y - 5.5 * scale - cycle * 4 * scale;
      const riseH = (11 + i * 2) * scale;
      const sway = Math.sin(state.animTime * 2.2 + i * 2.1 + seed) * 2.6 * scale;

      ctx.strokeStyle = `rgba(255, 250, 240, ${alpha.toFixed(3)})`;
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

    const letters = ['z', 'Z', 'zZ'];
    for (let i = 0; i < 3; i += 1) {
      const cycle = (state.animTime * 0.46 + i * 0.33 + (seed % 17) * 0.07) % 1;
      const alpha = Math.sin(cycle * Math.PI) * 0.82 * intensity;
      if (alpha <= 0.03) continue;

      const zx = x + Math.sin(cycle * Math.PI * 2 + i) * 3.8 * scale + i * 3.2 * scale;
      const zy = y - cycle * 19 * scale;
      const fontSize = (7.2 + i * 1.1) * scale;

      ctx.globalAlpha = alpha;
      ctx.font = `800 ${fontSize.toFixed(1)}px "Nunito", sans-serif`;
      ctx.lineWidth = 2.2 * scale;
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

    // Bình tưới cây pastel nhỏ nghiêng nhẹ trên ban công
    const tilt = -0.32 + Math.sin(state.animTime * 2.8 + seed) * 0.08;
    ctx.save();
    ctx.translate(x - 6 * scale, y - 10 * scale);
    ctx.rotate(tilt);
    ctx.fillStyle = '#9BC896';
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.0 * scale;
    ctx.beginPath();
    ctx.roundRect(-4.5 * scale, -3 * scale, 8 * scale, 6 * scale, 2 * scale);
    ctx.fill();
    ctx.stroke();
    // Vòi bình tưới
    ctx.beginPath();
    ctx.moveTo(3.5 * scale, 0);
    ctx.lineTo(8.5 * scale, -3 * scale);
    ctx.stroke();
    ctx.restore();

    // Những giọt nước sớm mai lấp lánh rơi xuống chậu cây
    for (let i = 0; i < 4; i += 1) {
      const cycle = (state.animTime * 1.25 + i * 0.25 + (seed % 7) * 0.13) % 1;
      const alpha = Math.sin(cycle * Math.PI) * 0.9 * intensity;
      if (alpha <= 0.04) continue;

      const dx = x + (1.5 + i * 1.8) * scale + cycle * 4 * scale;
      const dy = y - 10 * scale + cycle * 11 * scale;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.waterDrop;
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.3 * scale, 2.0 * scale, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Đốm nắng sớm / giọt sương lấp lánh trên tán lá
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
  // 6. VẼ ÁNH SÁNG ĐÊM & SÁNG SỚM CHO TỪNG BIỆT THỰ (VILLA — building.js)
  // ==========================================================================
  function drawVillaMidnightOrDawnEffects(ctx, room, weights) {
    const engine = global.TownEngine;
    if (!engine || typeof engine.isoToWorld !== 'function') return;

    const { lot, isLitNow, isSleepingNow, nightDetail, morningDetail, seed, isFocused } = room;
    const deckH = engine.DECK_H || 10;
    const p0 = engine.isoToWorld(lot.gx, lot.gy);
    const p1 = engine.isoToWorld(lot.gx + lot.w, lot.gy);
    const p2 = engine.isoToWorld(lot.gx + lot.w, lot.gy + lot.d);
    const p3 = engine.isoToWorld(lot.gx, lot.gy + lot.d);
    const mid = engine.isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const bedPt = engine.isoToWorld(lot.gx + 1.58, lot.gy + 0.72);
    const deskPt = engine.isoToWorld(lot.gx + 2.28, lot.gy + 1.92);
    const winPt = engine.isoToWorld(lot.gx + 2.57, lot.gy + 0.03);
    const porchPt =
      lot.doorSide === 'south'
        ? engine.isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d + 0.42)
        : engine.isoToWorld(lot.gx + lot.w * 0.5, lot.gy - 0.42);

    // 1. BAN ĐÊM KHUYA (22:30 -> 04:30)
    if (weights.lateNight > 0.04) {
      if (isSleepingNow) {
        // Phủ lớp xanh tím dịu nhẹ lên phòng ngủ đã tắt đèn chính (giữ mắt thư thái)
        ctx.save();
        ctx.globalAlpha = weights.lateNight;
        ctx.fillStyle = isFocused ? PALETTE.sleepRoomShadeFocus : PALETTE.sleepRoomShade;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y - deckH - 46);
        ctx.lineTo(p1.x, p1.y - deckH - 46);
        ctx.lineTo(p2.x, p2.y - deckH);
        ctx.lineTo(p3.x, p3.y - deckH);
        ctx.closePath();
        ctx.fill();

        // Dịu ánh đèn cửa sổ tắt
        ctx.fillStyle = PALETTE.sleepWindowTint;
        ctx.beginPath();
        ctx.ellipse(winPt.x, winPt.y - deckH - 30, 16, 11, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Chữ zZ bay lên thật khẽ từ giường ngủ
        drawGentleFloatingZzz(ctx, bedPt.x + 2, bedPt.y - deckH - 26, 0.95, weights.lateNight, seed);
      } else if (isLitNow) {
        // Quầng đèn vàng ấm áp (#FFE6A3) tỏa ra từ căn hộ đang thức, hắt qua cửa sổ & bậc thềm
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        drawWarmRadialGlow(ctx, mid.x, mid.y - deckH - 22, 84, 0.54 * weights.lateNight);
        drawWarmRadialGlow(ctx, winPt.x, winPt.y - deckH - 30, 42, 0.62 * weights.lateNight);
        drawWarmRadialGlow(ctx, porchPt.x, porchPt.y - 6, 46, 0.34 * weights.lateNight);
        ctx.restore();

        // Chi tiết sinh hoạt 00:00–03:00 (đèn bàn ấm, laptop xanh dịu, ly cà phê / bát mì khói mỏng)
        const detailAlpha = Math.max(weights.midnight, weights.lateNight * 0.72);
        if (nightDetail && detailAlpha > 0.05) {
          drawDeskLampCone(ctx, deskPt.x - 9, deskPt.y - deckH - 24, 28, 22, detailAlpha);
          if (nightDetail.hasLaptopGlow) {
            drawLaptopScreenGlow(ctx, deskPt.x + 2, deskPt.y - deckH - 12, 1.0, detailAlpha, seed);
          }
          drawSteamingCupOrBowl(
            ctx,
            deskPt.x + 14,
            deskPt.y - deckH - 10,
            nightDetail.steamType,
            1.0,
            detailAlpha,
            seed
          );
        }
      }
      return;
    }

    // 2. SÁNG SỚM (05:30 -> 07:00)
    if (weights.earlyMorning > 0.04) {
      if (isSleepingNow) {
        // Phòng sinh viên vẫn tắt đèn ngủ say giữa sương sớm
        ctx.save();
        ctx.globalAlpha = weights.earlyMorning;
        ctx.fillStyle = PALETTE.dawnSleepShade;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y - deckH - 42);
        ctx.lineTo(p1.x, p1.y - deckH - 42);
        ctx.lineTo(p2.x, p2.y - deckH);
        ctx.lineTo(p3.x, p3.y - deckH);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        drawGentleFloatingZzz(ctx, bedPt.x + 2, bedPt.y - deckH - 26, 0.9, weights.earlyMorning, seed);
      } else if (isLitNow && morningDetail) {
        // Phòng người lớn tuổi sáng đèn ấm đầu tiên + tưới cây & tách trà sáng
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        drawWarmRadialGlow(ctx, mid.x, mid.y - deckH - 20, 68, 0.42 * weights.earlyMorning);
        ctx.restore();

        if (morningDetail.wateringPlants) {
          drawBalconyWateringEffect(ctx, porchPt.x + 12, porchPt.y - 4, 1.0, weights.earlyMorning, seed);
        }
        if (morningDetail.warmTea) {
          drawSteamingCupOrBowl(ctx, deskPt.x + 4, deskPt.y - deckH - 12, 'tea', 1.05, weights.earlyMorning, seed);
        }
      }
    }
  }

  // ==========================================================================
  // 7. VẼ ÁNH SÁNG ĐÊM & SÁNG SỚM CHO TỪNG CĂN HỘ CAO TẦNG (highrise-render.js)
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

    // Điểm ban công ngoài tương ứng cánh trái / cánh phải của tầng đó
    const balconyX =
      side === 'right'
        ? rect.x + rect.w + 15
        : rect.x - 15;

    // Điểm hành lang gần lõi cầu thang / thang máy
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
      deskX,
      deskY: floorY - 14,
      winX: rect.x + rect.w * 0.5,
      winY: rect.y + rect.h * 0.44,
      balconyX,
      balconyY: floorY - 6,
      hallwayX,
      hallwayY: floorY - 12,
    };
  }

  function drawHighriseUnitMidnightOrDawnEffects(ctx, room, weights) {
    const { rect, isLitNow, isSleepingNow, nightDetail, morningDetail, seed } = room;
    const a = getHighriseRoomAnchors(room);

    // 1. BAN ĐÊM KHUYA (22:30 -> 04:30)
    if (weights.lateNight > 0.04) {
      if (isSleepingNow) {
        // Phủ lớp xanh tím dịu lên 70%–80% căn hộ đã tắt đèn chính
        ctx.save();
        ctx.globalAlpha = weights.lateNight;
        ctx.fillStyle = PALETTE.sleepRoomShade;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

        // Chút ánh trăng xanh lơ dịu ở mép cửa sổ giúp phòng không tối đen kịt
        const moonGrad = ctx.createRadialGradient(a.winX, a.winY, 2, a.winX, a.winY, rect.w * 0.48);
        moonGrad.addColorStop(0, 'rgba(130, 152, 212, 0.14)');
        moonGrad.addColorStop(1, 'rgba(130, 152, 212, 0)');
        ctx.fillStyle = moonGrad;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.restore();

        // Chữ zZ nhỏ dịu bay lên từ giường ngủ
        drawGentleFloatingZzz(ctx, a.bedX, a.bedY - 6, 0.82, weights.lateNight, seed);
      } else if (isLitNow) {
        // Căn hộ thức khuya tỏa quầng sáng vàng ấm áp (#FFE6A3) qua khung cửa & hành lang
        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        // Ánh ấm tràn đầy bên trong căn hộ
        const innerGrad = ctx.createRadialGradient(
          a.deskX,
          a.deskY - 4,
          3,
          a.deskX,
          a.deskY - 4,
          Math.max(rect.w * 0.72, 58)
        );
        innerGrad.addColorStop(0, `rgba(255, 230, 163, ${(0.62 * weights.lateNight).toFixed(3)})`);
        innerGrad.addColorStop(0.55, `rgba(255, 214, 134, ${(0.28 * weights.lateNight).toFixed(3)})`);
        innerGrad.addColorStop(1, 'rgba(255, 206, 120, 0)');
        ctx.fillStyle = innerGrad;
        ctx.fillRect(rect.x - 14, rect.y - 8, rect.w + 28, rect.h + 16);

        // Quầng vàng hắt ra khung cửa sổ / ban công & dải hành lang chung
        drawWarmRadialGlow(ctx, a.balconyX, a.balconyY - 12, 34, 0.46 * weights.lateNight);
        drawWarmRadialGlow(ctx, a.hallwayX, a.hallwayY, 28, 0.42 * weights.lateNight);
        ctx.restore();

        // Viền khung ấm cực tinh tế quanh ô phòng đang sáng đèn
        ctx.save();
        ctx.strokeStyle = `rgba(255, 230, 163, ${(0.45 * weights.lateNight).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.strokeRect(rect.x + 0.7, rect.y + 0.7, rect.w - 1.4, rect.h - 1.4);
        ctx.restore();

        // Chi tiết sinh hoạt 00:00–03:00 (đèn bàn học ấm, ánh sáng xanh laptop, khói ly cà phê/bát mì)
        const detailAlpha = Math.max(weights.midnight, weights.lateNight * 0.75);
        if (nightDetail && detailAlpha > 0.05) {
          drawDeskLampCone(ctx, a.deskX - 7, a.deskY - 14, 22, 16, detailAlpha);
          if (nightDetail.hasLaptopGlow) {
            drawLaptopScreenGlow(ctx, a.deskX + 2, a.deskY, 0.82, detailAlpha, seed);
          }
          drawSteamingCupOrBowl(
            ctx,
            a.deskX + 12,
            a.deskY + 1,
            nightDetail.steamType,
            0.82,
            detailAlpha,
            seed
          );
        }
      }
      return;
    }

    // 2. SÁNG SỚM (05:30 -> 07:00)
    if (weights.earlyMorning > 0.04) {
      if (isSleepingNow) {
        // Phòng sinh viên vẫn tắt đèn ngủ say trong ánh sương sớm
        ctx.save();
        ctx.globalAlpha = weights.earlyMorning;
        ctx.fillStyle = PALETTE.dawnSleepShade;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.restore();

        drawGentleFloatingZzz(ctx, a.bedX, a.bedY - 6, 0.78, weights.earlyMorning, seed);
      } else if (isLitNow && morningDetail) {
        // Phòng người lớn tuổi sáng đèn sớm nhất + tưới cây ban công & tách trà ấm
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        drawWarmRadialGlow(ctx, a.winX, a.winY, Math.max(rect.w * 0.56, 42), 0.44 * weights.earlyMorning);
        drawWarmRadialGlow(ctx, a.balconyX, a.balconyY - 10, 26, 0.34 * weights.earlyMorning);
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
  // 8. CHẾ ĐỘ "NGƯỜI QUAN SÁT DỊU DÀNG" (PHÍM H ẨN HUD VÀO BAN ĐÊM)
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
          background: rgba(34, 38, 70, 0.42);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          border: 1px solid rgba(255, 230, 163, 0.22);
          color: rgba(255, 245, 220, 0.86);
          font: 600 11.5px/1.4 'Nunito', system-ui, -apple-system, sans-serif;
          letter-spacing: 0.02em;
          text-shadow: 0 1px 6px rgba(20, 22, 46, 0.55);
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
          background: rgba(78, 62, 58, 0.36);
          border-color: rgba(255, 236, 200, 0.30);
          color: rgba(255, 250, 240, 0.90);
        }
        .midnight-whisper-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #FFE6A3;
          box-shadow: 0 0 8px rgba(255, 230, 163, 0.9);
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

    return `${timeStr} • ${lit > 0 ? `Có ${lit} ô cửa sổ đang tỏa ánh đèn vàng ấm áp...` : 'Màn đêm dịu êm đang ghé qua khu phố...'}`;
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

  /**
   * Đảm bảo phím H hoạt động mượt mà ngay cả khi không có module HUD ngoài
   * nào khác gắn phím H, nhưng TUYỆT ĐỐI không bật/tắt lặp 2 lần nếu script
   * khác đã xử lý phím H, và không chạm vào phím ↑ ↓ ← → hay zoom.
   */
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
  // 9. LỚP RENDER CHÍNH (POST-ATMOSPHERE TRÊN window.TownEngine)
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

    const now = performance.now();
    if (!state.lastFrameTs) state.lastFrameTs = now;
    const dt = Math.min(0.05, Math.max(0, (now - state.lastFrameTs) / 1000));
    state.lastFrameTs = now;
    state.animTime += dt;

    const hour = resolveGameHour(lightPhase);
    const weights = computePhaseWeights(hour, lightPhase);

    // 1. Phủ không khí dịu mắt theo nhịp đêm khuya / sương sớm (trong không gian thế giới)
    if (weights.lateNight > 0.02) {
      ctx.save();
      ctx.globalAlpha = weights.lateNight;
      ctx.fillStyle = PALETTE.nightVeilSoft;
      ctx.fillRect(-2600, -1400, 5600, 3400);
      ctx.restore();
    } else if (weights.earlyMorning > 0.02) {
      ctx.save();
      ctx.globalAlpha = weights.earlyMorning;
      ctx.fillStyle = PALETTE.dawnGlow;
      ctx.fillRect(-2600, -1400, 5600, 3400);
      ctx.restore();
    }

    // 2. Thu thập tất cả căn hộ/biệt thự & vẽ đối lập ánh sáng theo lịch trình thật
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

    // 3. Kết nối nhẹ với SliceOfLifeData trong khung 00:00–03:00 (có cooldown an toàn)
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

    // 4. Cập nhật thống kê & dòng thông điệp "Người quan sát dịu dàng"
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
  // 10. ĐĂNG KÝ AN TOÀN VÀO window.TownEngine
  // ==========================================================================
  function registerIntoTownEngine() {
    if (state.registered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerPostAtmosphere !== 'function') {
      return false;
    }

    // Đảm bảo đăng ký sau highrise-render.js (nếu highrise-render.js cũng có mặt)
    // để hiệu ứng tắt/sáng đèn phủ đúng lên các tầng chung cư cao tầng.
    engine.registerPostAtmosphere(renderMidnightLightsLayer);
    ensureWhisperUI();
    bindNonConflictingScenicKey();
    state.registered = true;
    return true;
  }

  function bootstrap() {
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
  // 11. XUẤT GLOBAL API: window.MidnightLightsRender
  // ==========================================================================
  const MidnightLightsRender = {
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
    getState: () => JSON.parse(JSON.stringify(state.lastSummary)),
    refresh: () => {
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
