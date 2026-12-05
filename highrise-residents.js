/**
 * ============================================================================
 * COZY APARTMENT — HỆ THỐNG CƯ DÂN TÒA NHÀ CAO TẦNG 2.5D (highrise-residents.js)
 * ============================================================================
 * Module độc lập (KHÔNG sửa highrise-core.js, highrise-render.js, sprites.js, residents.js).
 * Tích hợp an toàn với:
 *   - window.HighriseCore    (dữ liệu 3 tòa cao tầng, căn hộ, nội thất & tiện ích)
 *   - window.HighriseRender  (tọa độ mặt cắt 2.5D, hit-test căn hộ & cấu trúc tầng)
 *   - window.TownEngine      (registerDrawables — KHÔNG đụng zoom hay phím mũi tên)
 *   - window.ChibiSprites    (18 nhân vật Chibi 2x Offscreen từ sprites.js)
 *   - window.ResidentsEngine (17 hồ sơ cư dân có sẵn, hạng D/C/B/A & đồng hồ game)
 *
 * Tính năng cốt lõi:
 *  1. Tuyển chọn & Phân bổ cư dân theo quy mô căn hộ:
 *     - Căn hộ đơn (Single Studio): 1 cư dân.
 *     - Căn hộ đôi (Couple Apartment): 2 cư dân / cặp đôi (nhận buff +15% tiền thuê).
 *     - Căn hộ sang trọng (Ritzy / Beverly): Đòi hỏi cư dân hạng cao (B, A) chi trả lớn.
 *     - Cơ chế kiểm tra ngân sách: nâng cấp nội thất khiến giá thuê vượt khả năng chi trả
 *       sẽ hiện bong bóng ví tiền (💸) để chủ trọ chọn giữ khách hoặc mời trả phòng.
 *  2. Di chuyển dọc giữa các tầng & Sinh hoạt sống động:
 *     - Tòa 3 tầng: đi bộ theo từng bậc cầu thang bộ gỗ qua chiếu nghỉ.
 *     - Tòa 4–5+ tầng: gọi thang máy, đứng chờ, bước vào cabin kính chạy lên/xuống đúng tầng.
 *     - Trong phòng: nằm ngủ (zZ), ngồi sofa xem TV, mở tủ lạnh / nấu ăn ở bếp,
 *       đọc sách bàn học, thư giãn phòng tắm, ra ban công tưới cây, trò chuyện cặp đôi.
 *     - Thông ra đường phố & tiện ích: giờ trưa, giờ tối và cuối tuần tự động xuống
 *       Sảnh trệt (T0), bước qua cửa chính ra vỉa hè ghé Quán ăn, Siêu thị, Phòng Gym
 *       ngay dưới chân tòa nhà rồi quay về phòng.
 *
 * Lưu trữ bền vững riêng: localStorage['cozy_apt_highrise_residents_v1']
 * Xuất ra global: window.HighriseResidents
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ CẤU HÌNH QUY MÔ CĂN HỘ, TIỆN ÍCH & CẶP ĐÔI GỢI Ý
  // ==========================================================================
  const STORAGE_KEY = 'cozy_apt_highrise_residents_v1';
  const SIDEWALK_Y = 519;

  const UNIT_RULES = {
    single_studio: {
      type: 'single_studio',
      label: 'Căn hộ đơn',
      shortLabel: 'Đơn (1 người)',
      maxTenants: 1,
      allowedRanks: ['D', 'C', 'B', 'A'],
      coupleBuffPct: 0,
      minBudgetHint: 145,
      baseRentFallback: 92,
      slotRentStep: 20,
    },
    couple_apartment: {
      type: 'couple_apartment',
      label: 'Căn hộ đôi (Couple)',
      shortLabel: 'Đôi (2 người · +15%)',
      maxTenants: 2,
      allowedRanks: ['D', 'C', 'B', 'A'],
      coupleBuffPct: 15,
      minBudgetHint: 290,
      baseRentFallback: 175,
      slotRentStep: 34,
    },
    ritzy_luxury: {
      type: 'ritzy_luxury',
      label: 'Căn hộ sang trọng (Ritzy)',
      shortLabel: 'Sang trọng · Hạng B / A',
      maxTenants: 2,
      allowedRanks: ['B', 'A'],
      coupleBuffPct: 15,
      minBudgetHint: 440,
      baseRentFallback: 440,
      slotRentStep: 68,
    },
  };

  // Bố cục tọa độ dự phòng (khớp 100% với highrise-render.js)
  const FALLBACK_LAYOUTS = {
    mini_nang_mai: {
      cx: 1165, baseY: 492, bodyW: 244, floorH: 58, lobbyH: 64,
      wallThick: 8, slabThick: 6, balconyW: 16, coreW: 42, coreType: 'stairs',
      accent: '#A8C69F',
    },
    couple_hoa_giay: {
      cx: 1500, baseY: 498, bodyW: 280, floorH: 60, lobbyH: 68,
      wallThick: 8, slabThick: 6, balconyW: 17, coreW: 36, coreType: 'elevator',
      accent: '#9EC5A8',
    },
    ritzy_beverly: {
      cx: 1900, baseY: 500, bodyW: 360, floorH: 64, lobbyH: 74,
      wallThick: 9, slabThick: 7, balconyW: 19, coreW: 40, coreType: 'elevator',
      accent: '#E4BD79',
    },
  };

  const AMENITY_META = {
    restaurant: { id: 'restaurant', name: 'Quán Ăn', icon: '🍜', defaultPos: { x: 1230, y: 576 }, stayLabel: 'Đang dùng bữa tại Quán Ăn' },
    supermarket: { id: 'supermarket', name: 'Siêu Thị', icon: '🛒', defaultPos: { x: 1520, y: 578 }, stayLabel: 'Đang mua sắm tại Siêu Thị' },
    gym: { id: 'gym', name: 'Phòng Gym', icon: '🏋️', defaultPos: { x: 1760, y: 576 }, stayLabel: 'Đang tập luyện tại Phòng Gym' },
  };

  // Cặp đôi ăn ý có thể tuyển nhanh cho Căn hộ đôi & Ritzy
  const COUPLE_PRESETS = [
    { id: 'cp_campus', members: ['student', 'cozyguy'], title: 'Đôi Bạn Đèn Sách', note: 'Cùng ôn thi & pha cacao nóng mỗi tối' },
    { id: 'cp_craft', members: ['handyman', 'musician'], title: 'Đôi Bạn Nghệ Sĩ Phố', note: 'Sửa đồ khéo tay & đệm đàn acoustic ban công' },
    { id: 'cp_bakery', members: ['officeLady', 'baker'], title: 'Cặp Đôi Bánh Ngọt', note: 'Sáng cà phê, chiều thưởng bánh croissant ấm' },
    { id: 'cp_tech', members: ['milkTeaLady', 'developer'], title: 'Đôi Trẻ Năng Động', note: 'Kinh doanh trà sữa & lập trình làm việc từ xa' },
    { id: 'cp_content', members: ['streamer', 'foodCritic'], title: 'Cặp Đôi Review Ẩm Thực', note: 'Quay vlog ẩm thực & chấm điểm Quán Ăn dưới phố' },
    { id: 'cp_wellness', members: ['lady', 'gymCoach'], title: 'Cặp Đôi Sống Khỏe VIP', note: 'Cắm hoa nghệ thuật & chạy bộ Phòng Gym mỗi sáng' },
    { id: 'cp_atelier', members: ['artist', 'manager'], title: 'Đôi Tài Năng Thượng Lưu', note: 'Phòng tranh tinh tế & phong thái quản lý lịch thiệp' },
    { id: 'cp_starlight', members: ['idol', 'vipBusinessman'], title: 'Cặp Đôi Hoàng Kim', note: 'Chi trả đẳng cấp nhất tòa Beverly Residence' },
  ];

  // Hồ sơ dự phòng khớp 100% với residents.js & sprites.js nếu residents.js chưa tải kịp
  const FALLBACK_PROFILES = [
    { spriteId: 'student', name: 'Bé Thảo', job: 'Sinh viên năm 3', jobIcon: '🎓', rank: 'D', stars: 1, tier: 1, tierLabel: 'Tiết Kiệm', maxBudgetPerHour: 150, buffLabel: '1.0x', habit: 'study' },
    { spriteId: 'cozyguy', name: 'Khánh Duy', job: 'Thực tập sinh', jobIcon: '☕', rank: 'D', stars: 1, tier: 1, tierLabel: 'Tiết Kiệm', maxBudgetPerHour: 145, buffLabel: '1.05x', habit: 'visitCafe' },
    { spriteId: 'handyman', name: 'Tuấn Kiệt', job: 'Thợ sửa chữa trẻ', jobIcon: '🔧', rank: 'D', stars: 2, tier: 1, tierLabel: 'Tiết Kiệm', maxBudgetPerHour: 165, buffLabel: '1.1x', habit: 'balcony' },
    { spriteId: 'grandma', name: 'Bà Tư Lan', job: 'Nghệ nhân đan len', jobIcon: '🧶', rank: 'D', stars: 2, tier: 1, tierLabel: 'Tiết Kiệm', maxBudgetPerHour: 160, buffLabel: '1.1x', habit: 'balcony' },
    { spriteId: 'musician', name: 'Hoàng Nam', job: 'Thực tập nhạc viện', jobIcon: '🎸', rank: 'D', stars: 2, tier: 1, tierLabel: 'Tiết Kiệm', maxBudgetPerHour: 175, buffLabel: '1.15x', habit: 'sofa' },
    { spriteId: 'milkTeaLady', name: 'Khả Hân', job: 'Chủ tiệm trà sữa', jobIcon: '🧋', rank: 'C', stars: 2, tier: 2, tierLabel: 'Trung Lưu', maxBudgetPerHour: 390, buffLabel: '1.2x', habit: 'kitchen' },
    { spriteId: 'officeLady', name: 'Ngọc Hân', job: 'Nhân viên văn phòng', jobIcon: '💼', rank: 'C', stars: 3, tier: 2, tierLabel: 'Trung Lưu', maxBudgetPerHour: 400, buffLabel: '1.25x', habit: 'visitCafe' },
    { spriteId: 'baker', name: 'Gia Bảo', job: 'Thợ làm bánh', jobIcon: '🥐', rank: 'C', stars: 3, tier: 2, tierLabel: 'Trung Lưu', maxBudgetPerHour: 410, buffLabel: '1.3x', habit: 'kitchen' },
    { spriteId: 'developer', name: 'Quốc Minh', job: 'Kỹ sư phần mềm', jobIcon: '💻', rank: 'C', stars: 3, tier: 2, tierLabel: 'Trung Lưu', maxBudgetPerHour: 430, buffLabel: '1.35x', habit: 'sofa' },
    { spriteId: 'streamer', name: 'Linh Chi', job: 'Nữ Streamer', jobIcon: '🎧', rank: 'B', stars: 3, tier: 2, tierLabel: 'Trung Lưu', maxBudgetPerHour: 440, buffLabel: '1.4x', habit: 'sofa' },
    { spriteId: 'foodCritic', name: 'Chú Hải', job: 'Nhà phê bình ẩm thực', jobIcon: '🍽️', rank: 'B', stars: 4, tier: 2, tierLabel: 'Trung Lưu', maxBudgetPerHour: 460, buffLabel: '1.5x', habit: 'visitCafe' },
    { spriteId: 'lady', name: 'Thảo Nhi', job: 'Giám đốc nghệ thuật hoa', jobIcon: '💐', rank: 'B', stars: 4, tier: 3, tierLabel: 'Thượng Lưu · VIP', maxBudgetPerHour: 1050, buffLabel: '1.55x', habit: 'balcony' },
    { spriteId: 'gymCoach', name: 'Minh Quân', job: 'Huấn luyện viên Gym', jobIcon: '🏋️', rank: 'B', stars: 4, tier: 3, tierLabel: 'Thượng Lưu · VIP', maxBudgetPerHour: 1100, buffLabel: '1.6x', habit: 'jogToGym' },
    { spriteId: 'artist', name: 'Hà My', job: 'Họa sĩ nổi tiếng', jobIcon: '🎨', rank: 'A', stars: 4, tier: 3, tierLabel: 'Thượng Lưu · VIP', maxBudgetPerHour: 1150, buffLabel: '1.7x', habit: 'balcony' },
    { spriteId: 'manager', name: 'Chú Thành', job: 'Giám đốc dự án VIP', jobIcon: '📊', rank: 'A', stars: 5, tier: 3, tierLabel: 'Thượng Lưu · VIP', maxBudgetPerHour: 1200, buffLabel: '1.75x', habit: 'jogToGym' },
    { spriteId: 'idol', name: 'Yến Vy', job: 'Ca sĩ nổi tiếng', jobIcon: '🎤', rank: 'A', stars: 5, tier: 3, tierLabel: 'Thượng Lưu · VIP', maxBudgetPerHour: 1280, buffLabel: '1.85x', habit: 'bath' },
    { spriteId: 'vipBusinessman', name: 'Đức Anh', job: 'Doanh nhân VIP', jobIcon: '💎', rank: 'A', stars: 5, tier: 3, tierLabel: 'Thượng Lưu · VIP', maxBudgetPerHour: 1450, buffLabel: '2.0x', habit: 'jogToGym' },
  ];

  const DAYS_OF_WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  const CONFIG = {
    walkSpeedPx: 42,
    jogSpeedPx: 66,
    stairSpeedPx: 30,
    elevatorSpeedFloors: 0.96,
    elevatorDoorOpenSec: 1.05,
    overBudgetTickSec: 14,
    coupleBonusTickSec: 20,
    fallbackMinutesPerSec: 7.5,
  };

  // ==========================================================================
  // 2. TRẠNG THÁI LƯU TRỮ & ĐỒNG BỘ DỮ LIỆU
  // ==========================================================================
  function createDefaultState() {
    return {
      // unitTenants["buildingId::unitId"] = [spriteId, ...]
      unitTenants: {},
      // feeWaivers["buildingId::unitId"] = { capPerHour, rawRentAtWaiver, tenantSig, at }
      feeWaivers: {},
      // Đánh dấu các tòa đã khởi tạo cư dân mẫu lần đầu khi mở khóa
      seededBuildings: {},
      // Thứ trong tuần (0 = T2 ... 5 = T7, 6 = CN) để kích hoạt lịch cuối tuần
      dayOfWeek: 0,
      lastObservedHour: 8,
      fallbackMinutes: 8 * 60 + 45,
    };
  }

  function loadState() {
    const def = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        unitTenants: p.unitTenants && typeof p.unitTenants === 'object' ? p.unitTenants : {},
        feeWaivers: p.feeWaivers && typeof p.feeWaivers === 'object' ? p.feeWaivers : {},
        seededBuildings: p.seededBuildings && typeof p.seededBuildings === 'object' ? p.seededBuildings : {},
        dayOfWeek: Number.isInteger(p.dayOfWeek) ? ((p.dayOfWeek % 7) + 7) % 7 : 0,
        lastObservedHour: Number.isFinite(p.lastObservedHour) ? p.lastObservedHour : 8,
        fallbackMinutes: Number.isFinite(p.fallbackMinutes) ? p.fallbackMinutes : def.fallbackMinutes,
      };
    } catch {
      return def;
    }
  }

  let hrData = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(hrData));
    } catch {
      /* Bỏ qua nếu đầy bộ nhớ */
    }
  }

  function makeUnitKey(buildingId, unitId) {
    return `${buildingId}::${unitId}`;
  }

  // Runtime memory
  const runtime = {
    registered: false,
    animTime: 0,
    lastTs: 0,
    actors: new Map(),         // Map<actorKey, HighriseActor>
    elevators: new Map(),      // Map<buildingId, ElevatorController>
    walletBubbles: [],         // Vùng click trực tiếp bong bóng ví tiền 💸
    actorHitboxes: [],         // Vùng click cư dân
    overBudgetNotified: new Set(),
    overBudgetHeartTimer: 0,
    coupleBonusTimer: 0,
    uiSyncTimer: 0,
    saveTimer: 0,
    realSpriteCache: new Map(),
    stashedTenants: new Map(), // Chống vẽ trùng tĩnh với highrise-render.js trong khung hình
    activeModal: null,         // { buildingId, unitId, tab }
    directoryOpen: false,
    pointerDown: null,
  };

  // ==========================================================================
  // 3. CẦU NỐI HỒ SƠ CƯ DÂN, SPRITE CACHE AN TOÀN & DỮ LIỆU HIGHRISE CORE
  // ==========================================================================
  function getAllHireableProfiles() {
    if (Array.isArray(global.RESIDENT_PROFILES) && global.RESIDENT_PROFILES.length) {
      return global.RESIDENT_PROFILES.filter((p) => p && p.hireable !== false && p.spriteId !== 'landlord');
    }
    return FALLBACK_PROFILES;
  }

  function getProfile(spriteId) {
    if (!spriteId) return null;
    if (global.ResidentsEngine && typeof global.ResidentsEngine.getProfile === 'function') {
      const p = global.ResidentsEngine.getProfile(spriteId);
      if (p) return p;
    }
    return getAllHireableProfiles().find((p) => p.spriteId === spriteId) || null;
  }

  function getBuildingsSafe() {
    if (!global.HighriseCore || typeof global.HighriseCore.getAllBuildings !== 'function') {
      return [];
    }
    try {
      const list = global.HighriseCore.getAllBuildings();
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function getBuildingById(buildingId) {
    return getBuildingsSafe().find((b) => b.id === buildingId) || null;
  }

  function findUnit(buildingId, unitId) {
    const b = getBuildingById(buildingId);
    if (!b || !Array.isArray(b.units)) return { building: b, unit: null };
    const u = b.units.find((item) => item.unitId === unitId || item.roomCode === unitId) || null;
    return { building: b, unit: u };
  }

  function getLayoutForBuilding(building) {
    const renderCfg = global.HighriseRender?.getLayoutConfig?.();
    if (renderCfg && renderCfg[building.id]) {
      return renderCfg[building.id];
    }
    if (FALLBACK_LAYOUTS[building.id]) {
      return FALLBACK_LAYOUTS[building.id];
    }
    const wp = building.plot?.worldPos || { x: 1500, y: 420 };
    return {
      cx: wp.x,
      baseY: wp.y + 78,
      bodyW: 260,
      floorH: 60,
      lobbyH: 66,
      wallThick: 8,
      slabThick: 6,
      balconyW: 16,
      coreW: 36,
      coreType: (building.currentTotalFloors || 3) >= 4 ? 'elevator' : 'stairs',
      shellColors: { accent: building.palette?.accent || '#A8C69F' },
    };
  }

  function getAmenitiesMap() {
    const out = {};
    const coreAm = global.HighriseCore?.getSummary?.()?.amenities || {};
    Object.keys(AMENITY_META).forEach((aid) => {
      const meta = AMENITY_META[aid];
      const info = coreAm[aid] || {};
      const wp = info.worldPos || meta.defaultPos;
      out[aid] = {
        ...meta,
        level: info.level || 1,
        x: wp.x,
        y: wp.y,
        stopX: wp.x + 12,
        stopY: wp.y + 18,
      };
    });
    return out;
  }

  function getGameClock() {
    let hour = 8;
    let minute = 45;
    let text = '08:45';
    let period = 'Sáng';
    let icon = '☀';

    if (global.ResidentsEngine && typeof global.ResidentsEngine.getTimeInfo === 'function') {
      const t = global.ResidentsEngine.getTimeInfo();
      hour = t.hour;
      minute = t.minute;
      text = t.text;
      period = t.period;
      icon = t.icon;
    } else {
      const mins = ((hrData.fallbackMinutes % 1440) + 1440) % 1440;
      hour = Math.floor(mins / 60);
      minute = Math.floor(mins % 60);
      text = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      if (hour >= 22 || hour < 5) { period = 'Đêm'; icon = '🌙'; }
      else if (hour < 11) { period = 'Sáng'; icon = '☀'; }
      else if (hour < 14) { period = 'Trưa'; icon = '🌤'; }
      else if (hour < 18) { period = 'Chiều'; icon = '⛅'; }
      else { period = 'Tối'; icon = '🌆'; }
    }

    // Chuyển ngày trong tuần khi qua nửa đêm (23h -> 0h)
    if (hrData.lastObservedHour >= 21 && hour <= 2) {
      hrData.dayOfWeek = (hrData.dayOfWeek + 1) % 7;
      saveState();
    }
    hrData.lastObservedHour = hour;

    const isWeekend = hrData.dayOfWeek >= 5;
    const isLunch = hour >= 11 && hour < 14;
    const isDinner = hour >= 18 && hour < 21;
    const isNight = hour >= 22 || hour < 6;

    return {
      hour,
      minute,
      text,
      period,
      icon,
      dayIndex: hrData.dayOfWeek,
      dayLabel: DAYS_OF_WEEK[hrData.dayOfWeek] || 'T2',
      isWeekend,
      isLunch,
      isDinner,
      isNight,
    };
  }

  // ==========================================================================
  // 3B. BỘ CACHE SPRITE AN TOÀN (KHÔNG BỊ HOOK resInRender CỦA residents.js LÀM TRẮNG)
  // ==========================================================================
  const SAFE_POSES = {
    idle: { dy: 0, tilt: 0, lLeg: [0, 0, 0], rLeg: [0, 0, 0], arm: 0, sit: false, expr: 'normal' },
    idle2: { dy: 1.5, tilt: 0, lLeg: [0, 0, 0], rLeg: [0, 0, 0], arm: 0.06, sit: false, expr: 'normal' },
    walk1: { dy: -2.2, tilt: -0.03, lLeg: [-3, -4.5, 0.16], rLeg: [3, 1, -0.12], arm: 0.24, sit: false, expr: 'normal' },
    walk2: { dy: -2.2, tilt: 0.03, lLeg: [3, 1, -0.12], rLeg: [-3, -4.5, 0.16], arm: -0.24, sit: false, expr: 'normal' },
    sit: { dy: 10, tilt: 0.01, lLeg: [-2, 0, 0], rLeg: [2, 0, 0], arm: 0.12, sit: true, expr: 'normal' },
    sleep: { dy: 4, tilt: 0.08, lLeg: [0, 0, 0], rLeg: [0, 0, 0], arm: 0.1, sit: false, expr: 'sleep' },
    happy: { dy: -2.5, tilt: -0.03, lLeg: [0, 0, 0], rLeg: [0, 0, 0], arm: -0.32, sit: false, expr: 'happy' },
  };

  function getSafeSprite(spriteId, frame = 'idle') {
    const key = `${spriteId}:${frame}`;
    const cached = runtime.realSpriteCache.get(key);
    if (cached) return cached;

    // 1. Thử lấy từ ChibiSprites.getSprite (nếu kích thước > 16px tức là không bị hook empty 2x2)
    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function') {
      try {
        const sp = global.ChibiSprites.getSprite(spriteId, frame, { sticker: false });
        if (sp && sp.width > 16 && sp.height > 16) {
          runtime.realSpriteCache.set(key, sp);
          return sp;
        }
      } catch {
        /* fallback */
      }
    }

    // 2. Vẽ trực tiếp qua ChibiSprites.drawBaseCharacter (không bị residents.js chặn)
    if (
      global.ChibiSprites &&
      typeof global.ChibiSprites.drawBaseCharacter === 'function' &&
      Array.isArray(global.ChibiSprites.CHARACTERS)
    ) {
      try {
        const cfg =
          global.ChibiSprites.CHARACTERS.find((c) => c.id === spriteId) ||
          global.ChibiSprites.CHARACTERS[0];
        const c = document.createElement('canvas');
        c.width = global.ChibiSprites.WIDTH || 128;
        c.height = global.ChibiSprites.HEIGHT || 160;
        const cCtx = c.getContext('2d');
        global.ChibiSprites.drawBaseCharacter(cCtx, cfg, SAFE_POSES[frame] || SAFE_POSES.idle, { sticker: false });
        runtime.realSpriteCache.set(key, c);
        return c;
      } catch {
        /* fallback */
      }
    }
    return null;
  }

  function warmSpritesForActor(spriteId) {
    const frames = ['idle', 'idle2', 'walk1', 'walk2', 'sit', 'sleep', 'happy'];
    for (let i = 0; i < frames.length; i += 1) {
      getSafeSprite(spriteId, frames[i]);
    }
  }

  function renderPortraitCanvas(spriteId, size = 44) {
    const c = document.createElement('canvas');
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    c.className = 'hr-avatar-canvas';

    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, c.width, c.height);

    const sp = getSafeSprite(spriteId, 'idle');
    if (sp && sp.width > 16) {
      ctx.drawImage(sp, 14, 14, 100, 100, 0, 2, c.width, c.height);
    }
    return c;
  }

  // ==========================================================================
  // 4. QUY MÔ CĂN HỘ, TUYỂN CHỌN, COUPLE +15% BUFF & KIỂM TRA NGÂN SÁCH (💸)
  // ==========================================================================
  function getUnitRule(unit) {
    const type = unit?.unitType || 'single_studio';
    const base = UNIT_RULES[type] || UNIT_RULES.single_studio;
    const maxTenants = Number.isFinite(unit?.maxTenants) ? unit.maxTenants : base.maxTenants;
    return { ...base, maxTenants };
  }

  function getUnitTenantIds(buildingId, unitId) {
    const key = makeUnitKey(buildingId, unitId);
    const arr = hrData.unitTenants[key];
    return Array.isArray(arr) ? arr.filter((id) => Boolean(getProfile(id))) : [];
  }

  function getAllOccupiedHighriseIds() {
    const set = new Set();
    Object.values(hrData.unitTenants || {}).forEach((arr) => {
      if (Array.isArray(arr)) arr.forEach((id) => set.add(id));
    });
    return set;
  }

  function isRankAllowedForUnit(profile, unit) {
    if (!profile || !unit) return false;
    const rule = getUnitRule(unit);
    return rule.allowedRanks.includes(profile.rank || 'D');
  }

  function getRawUnitRentPerHour(building, unit) {
    if (!unit) return 0;

    // 1. Ưu tiên đọc giá thuê từ HighriseCore nếu có API chính thức
    try {
      if (global.HighriseCore) {
        if (typeof global.HighriseCore.getUnitRentPerHour === 'function') {
          const v = Number(global.HighriseCore.getUnitRentPerHour(building.id, unit.unitId));
          if (Number.isFinite(v) && v > 0) return Math.round(v);
        }
        if (typeof global.HighriseCore.calculateUnitRent === 'function') {
          const v = Number(global.HighriseCore.calculateUnitRent(unit, building));
          if (Number.isFinite(v) && v > 0) return Math.round(v);
        }
      }
    } catch {
      /* fallback */
    }

    if (Number.isFinite(unit.rentPerHour) && unit.rentPerHour > 0) {
      return Math.round(unit.rentPerHour);
    }
    if (Number.isFinite(unit.baseRentPerHour) && unit.baseRentPerHour > 0) {
      return Math.round(unit.baseRentPerHour);
    }

    // 2. Tính toán dự phòng chính xác từ các slot nội thất + tiện ích sảnh T0
    const rule = getUnitRule(unit);
    const slots = Array.isArray(unit.slots) ? unit.slots : [];
    const totalLevels = slots.reduce((sum, s) => sum + (Number(s.level) || 0), 0);
    const amenityCount = Array.isArray(building?.lobby?.activeAmenities)
      ? building.lobby.activeAmenities.length
      : 0;
    const lobbyLv = Number(building?.lobby?.lobbyLevel) || 1;
    const synergyMul = 1 + amenityCount * 0.05 + (lobbyLv - 1) * 0.04;
    return Math.round((rule.baseRentFallback + totalLevels * rule.slotRentStep) * synergyMul);
  }

  /**
   * Tính toán tài chính, Buff Cặp Đôi (+15%) và trạng thái vượt ngân sách (💸)
   */
  function getUnitBudgetStatus(buildingId, unitId) {
    const { building, unit } = findUnit(buildingId, unitId);
    if (!building || !unit) {
      return {
        hasTenants: false,
        tenants: [],
        tenantCount: 0,
        maxTenants: 1,
        rawRent: 0,
        coupleBuffActive: false,
        coupleBuffPct: 0,
        coupleBonusCoins: 0,
        listedRent: 0,
        effectiveRent: 0,
        maxBudget: 0,
        overBudget: false,
        waiverActive: false,
        excess: 0,
      };
    }

    const rule = getUnitRule(unit);
    const tenantIds = getUnitTenantIds(buildingId, unitId);
    const tenants = tenantIds.map((id) => getProfile(id)).filter(Boolean);
    const rawRent = getRawUnitRentPerHour(building, unit);

    const coupleBuffActive = rule.coupleBuffPct > 0 && tenants.length >= 2;
    const coupleBuffPct = coupleBuffActive ? rule.coupleBuffPct : 0;
    const coupleBonusCoins = coupleBuffActive ? Math.round(rawRent * (coupleBuffPct / 100)) : 0;
    const listedRent = rawRent + coupleBonusCoins;

    if (tenants.length === 0) {
      return {
        hasTenants: false,
        tenants: [],
        tenantCount: 0,
        maxTenants: rule.maxTenants,
        rule,
        rawRent,
        coupleBuffActive: false,
        coupleBuffPct: 0,
        coupleBonusCoins: 0,
        listedRent: rawRent,
        effectiveRent: 0,
        maxBudget: 0,
        overBudget: false,
        waiverActive: false,
        excess: 0,
      };
    }

    // Tổng sức chi trả của các cư dân trong căn hộ (ở đôi cộng gộp thu nhập của 2 người)
    const maxBudget = tenants.reduce((sum, p) => sum + (Number(p.maxBudgetPerHour) || 150), 0);
    const key = makeUnitKey(buildingId, unitId);
    const tenantSig = tenantIds.join('+');
    const waiver = hrData.feeWaivers[key];
    const waiverActive = Boolean(
      waiver &&
      waiver.tenantSig === tenantSig &&
      listedRent <= waiver.rawRentAtWaiver
    );

    const effectiveRent = waiverActive ? Math.min(listedRent, maxBudget) : listedRent;
    const overBudget = effectiveRent > maxBudget;

    return {
      hasTenants: true,
      tenants,
      tenantIds,
      tenantCount: tenants.length,
      maxTenants: rule.maxTenants,
      rule,
      rawRent,
      coupleBuffActive,
      coupleBuffPct,
      coupleBonusCoins,
      listedRent,
      effectiveRent,
      maxBudget,
      overBudget,
      waiverActive,
      excess: Math.max(0, effectiveRent - maxBudget),
    };
  }

  /**
   * Đồng bộ cư dân & buff +15% sang đối tượng unit của HighriseCore (an toàn, không lỗi nếu API khác)
   */
  function syncUnitToHighriseCore(buildingId, unitId) {
    const { building, unit } = findUnit(buildingId, unitId);
    if (!building || !unit) return;

    const status = getUnitBudgetStatus(buildingId, unitId);
    const mappedTenants = status.tenants.map((p) => ({
      id: p.spriteId,
      spriteId: p.spriteId,
      avatarKey: p.spriteId,
      name: p.name,
      job: p.job,
      rank: p.rank,
      maxBudgetPerHour: p.maxBudgetPerHour,
    }));

    // Gọi hàm chính thức nếu HighriseCore cung cấp
    try {
      if (global.HighriseCore && typeof global.HighriseCore.setUnitTenants === 'function') {
        global.HighriseCore.setUnitTenants(buildingId, unitId, mappedTenants, {
          coupleBuffPct: status.coupleBuffPct,
          effectiveRentPerHour: status.effectiveRent,
          overBudget: status.overBudget,
        });
      }
    } catch {
      /* fallback gán trực tiếp thuộc tính dữ liệu */
    }

    unit.tenants = mappedTenants;
    unit.coupleBonusPct = status.coupleBuffPct;
    unit.rentMultiplier = status.coupleBuffActive ? 1.15 : 1.0;
    unit.effectiveRentPerHour = status.effectiveRent;
    unit.overBudget = status.overBudget;
  }

  function hireTenant(buildingId, unitId, spriteId) {
    const { building, unit } = findUnit(buildingId, unitId);
    const profile = getProfile(spriteId);
    if (!building || !unit || !profile) return { ok: false, reason: 'Không tìm thấy căn hộ hoặc ứng viên.' };
    if (!building.unlocked) return { ok: false, reason: 'Tòa nhà này chưa được mở khóa.' };

    const rule = getUnitRule(unit);
    if (!isRankAllowedForUnit(profile, unit)) {
      const msg = `${unit.roomCode} (${rule.label}) chỉ tiếp nhận cư dân Hạng ${rule.allowedRanks.join(' hoặc ')}.`;
      global.CozyBridge?.toast(msg, 'peach');
      return { ok: false, reason: msg };
    }

    const key = makeUnitKey(buildingId, unitId);
    const current = getUnitTenantIds(buildingId, unitId);
    if (current.includes(spriteId)) {
      return { ok: false, reason: `${profile.name} đã ở trong phòng này rồi.` };
    }
    if (current.length >= rule.maxTenants) {
      const msg = `${unit.roomCode} đã đủ ${rule.maxTenants}/${rule.maxTenants} cư dân.`;
      global.CozyBridge?.toast(msg, 'peach');
      return { ok: false, reason: msg };
    }

    // Nếu ứng viên đang ở một căn cao tầng khác -> chuyển phòng sạch sẽ
    removeSpriteFromOtherHighriseUnits(spriteId, key);

    hrData.unitTenants[key] = [...current, spriteId];
    delete hrData.feeWaivers[key];
    runtime.overBudgetNotified.delete(key);
    saveState();

    // Ghi nhận vào Sổ Công Dân của residents.js nếu có
    try {
      global.ResidentsEngine?.unlockCitizenInBook?.(spriteId, true);
    } catch {
      /* ignore */
    }

    syncUnitToHighriseCore(buildingId, unitId);
    spawnActorAtLobbyEntering(building, unit, spriteId, hrData.unitTenants[key].length - 1);

    const status = getUnitBudgetStatus(buildingId, unitId);
    const cur = global.CozyBridge?.getState?.();
    if (cur) global.CozyBridge.updateState({ hearts: cur.hearts + 3 });

    const buffTxt = status.coupleBuffActive ? ' · Kích hoạt Buff Cặp Đôi +15% tiền thuê! 💕' : '';
    global.CozyBridge?.toast(`Chào đón ${profile.name} (Hạng ${profile.rank}) chuyển vào ${unit.roomCode}${buffTxt}`, 'sage');

    refreshOpenModal();
    updateHudBadge();
    return { ok: true, status };
  }

  function hireCouple(buildingId, unitId, spriteIdA, spriteIdB) {
    const { building, unit } = findUnit(buildingId, unitId);
    const pA = getProfile(spriteIdA);
    const pB = getProfile(spriteIdB);
    if (!building || !unit || !pA || !pB) return { ok: false, reason: 'Thiếu thông tin cặp đôi.' };
    if (!building.unlocked) return { ok: false, reason: 'Tòa nhà chưa mở khóa.' };

    const rule = getUnitRule(unit);
    if (rule.maxTenants < 2) {
      return { ok: false, reason: 'Căn hộ đơn chỉ tiếp nhận tối đa 1 cư dân.' };
    }
    if (!isRankAllowedForUnit(pA, unit) || !isRankAllowedForUnit(pB, unit)) {
      const msg = `${unit.roomCode} yêu cầu cả hai cư dân đạt Hạng ${rule.allowedRanks.join(' / ')}.`;
      global.CozyBridge?.toast(msg, 'peach');
      return { ok: false, reason: msg };
    }

    const key = makeUnitKey(buildingId, unitId);
    removeSpriteFromOtherHighriseUnits(spriteIdA, key);
    removeSpriteFromOtherHighriseUnits(spriteIdB, key);

    // Xóa actor cũ của phòng nếu có
    clearActorsForUnit(buildingId, unitId);

    hrData.unitTenants[key] = [spriteIdA, spriteIdB];
    delete hrData.feeWaivers[key];
    runtime.overBudgetNotified.delete(key);
    saveState();

    try {
      global.ResidentsEngine?.unlockCitizenInBook?.(spriteIdA, true);
      global.ResidentsEngine?.unlockCitizenInBook?.(spriteIdB, true);
    } catch {
      /* ignore */
    }

    syncUnitToHighriseCore(buildingId, unitId);
    spawnActorAtLobbyEntering(building, unit, spriteIdA, 0);
    spawnActorAtLobbyEntering(building, unit, spriteIdB, 1);

    const cur = global.CozyBridge?.getState?.();
    if (cur) global.CozyBridge.updateState({ hearts: cur.hearts + 5 });

    global.CozyBridge?.toast(
      `💕 Chào đón cặp đôi ${pA.name} & ${pB.name} vào ${unit.roomCode} (+15% tiền thuê · +5♥)!`,
      'sage'
    );

    refreshOpenModal();
    updateHudBadge();
    return { ok: true, status: getUnitBudgetStatus(buildingId, unitId) };
  }

  function removeSpriteFromOtherHighriseUnits(spriteId, exceptKey) {
    Object.keys(hrData.unitTenants).forEach((k) => {
      if (k === exceptKey) return;
      const arr = hrData.unitTenants[k];
      if (Array.isArray(arr) && arr.includes(spriteId)) {
        hrData.unitTenants[k] = arr.filter((id) => id !== spriteId);
        const [bid, uid] = k.split('::');
        runtime.actors.delete(`${k}::${spriteId}`);
        syncUnitToHighriseCore(bid, uid);
      }
    });
  }

  function evictTenant(buildingId, unitId, spriteId = null) {
    const { building, unit } = findUnit(buildingId, unitId);
    if (!building || !unit) return false;
    const key = makeUnitKey(buildingId, unitId);
    const current = getUnitTenantIds(buildingId, unitId);
    if (!current.length) return false;

    let removedNames = [];
    if (spriteId) {
      hrData.unitTenants[key] = current.filter((id) => id !== spriteId);
      const p = getProfile(spriteId);
      if (p) removedNames.push(p.name);
      removeActorFromElevators(`${key}::${spriteId}`);
      runtime.actors.delete(`${key}::${spriteId}`);
    } else {
      removedNames = current.map((id) => getProfile(id)?.name || 'Cư dân');
      hrData.unitTenants[key] = [];
      clearActorsForUnit(buildingId, unitId);
    }

    delete hrData.feeWaivers[key];
    runtime.overBudgetNotified.delete(key);
    saveState();
    syncUnitToHighriseCore(buildingId, unitId);

    global.CozyBridge?.toast(
      `💐 Đã mời ${removedNames.join(' & ')} trả phòng ${unit.roomCode} lịch sự.`,
      ''
    );

    refreshOpenModal();
    updateHudBadge();
    return true;
  }

  function waiveExtraFees(buildingId, unitId) {
    const status = getUnitBudgetStatus(buildingId, unitId);
    if (!status.hasTenants) return false;
    const { unit } = findUnit(buildingId, unitId);
    const key = makeUnitKey(buildingId, unitId);

    hrData.feeWaivers[key] = {
      tenantSig: status.tenantIds.join('+'),
      capPerHour: status.maxBudget,
      rawRentAtWaiver: status.listedRent,
      at: Date.now(),
    };
    runtime.overBudgetNotified.delete(key);
    saveState();
    syncUnitToHighriseCore(buildingId, unitId);

    const cur = global.CozyBridge?.getState?.();
    if (cur) global.CozyBridge.updateState({ hearts: cur.hearts + 2 });

    const names = status.tenants.map((p) => p.name).join(' & ');
    global.CozyBridge?.toast(
      `🤝 Đã giảm bớt phụ phí giữ ${names} tại ${unit?.roomCode || unitId} ở mức ${status.maxBudget.toLocaleString('vi-VN')} xu/h (+2♥)!`,
      'sage'
    );

    refreshOpenModal();
    updateHudBadge();
    return true;
  }

  // ==========================================================================
  // 5. HÌNH HỌC TÒA NHÀ, PHÂN KHU PHÒNG, CẦU THANG BỘ & BỘ ĐIỀU PHỐI THANG MÁY
  // ==========================================================================
  function getFloorStandingY(layout, floor) {
    if (floor <= 0) return layout.baseY - 4;
    return layout.baseY - layout.lobbyH - (floor - 1) * layout.floorH - 4;
  }

  function getUnitGeometry(building, unit) {
    const layout = getLayoutForBuilding(building);
    const { cx, baseY, bodyW, floorH, lobbyH, wallThick, slabThick, balconyW, coreW } = layout;
    const leftX = cx - bodyW / 2;
    const rightX = cx + bodyW / 2;
    const innerLeft = leftX + wallThick;
    const innerRight = rightX - wallThick;
    const innerW = innerRight - innerLeft;
    const coreLeft = cx - coreW / 2;
    const coreRight = cx + coreW / 2;
    const wingW = (innerW - coreW) / 2;

    const floor = Math.max(1, Number(unit.floor) || 1);
    const fBot = baseY - lobbyH - (floor - 1) * floorH;
    const fTop = fBot - floorH;
    const floorY = fBot - 4;

    const sameFloorUnits = (building.units || []).filter((u) => Number(u.floor) === floor);
    const isPenthouse = sameFloorUnits.length === 1 && building.unitType === 'ritzy_luxury';
    const unitIndex = sameFloorUnits.findIndex((u) => u.unitId === unit.unitId);
    const side = isPenthouse ? 'penthouse' : unitIndex === 0 ? 'left' : 'right';

    const leftWing = { x: innerLeft, y: fTop + slabThick, w: wingW, h: floorH - slabThick };
    const rightWing = { x: coreRight, y: fTop + slabThick, w: wingW, h: floorH - slabThick };
    const rect = isPenthouse
      ? { x: innerLeft, y: fTop + slabThick, w: innerW, h: floorH - slabThick }
      : side === 'left'
        ? leftWing
        : rightWing;

    const hallwayDoorX = isPenthouse
      ? coreLeft - 10
      : side === 'left'
        ? coreLeft - 8
        : coreRight + 8;

    const leftBalconyX = leftX - balconyW * 0.52;
    const rightBalconyX = rightX + balconyW * 0.52;

    return {
      layout,
      floor,
      floorY,
      side,
      isPenthouse,
      rect,
      leftWing,
      rightWing,
      coreLeft,
      coreRight,
      cx,
      hallwayDoorX,
      leftBalconyX,
      rightBalconyX,
    };
  }

  /**
   * Trả về danh sách khu vực chức năng trong căn hộ để cư dân sinh hoạt sống động
   */
  function getUnitActivitySpots(building, unit, slotIdx = 0) {
    const g = getUnitGeometry(building, unit);
    const { rect, floorY, side, isPenthouse, leftWing, rightWing, leftBalconyX, rightBalconyX } = g;
    const balconyX = side === 'right' ? rightBalconyX : leftBalconyX;
    const offset = slotIdx === 1 ? 6 : 0;

    if (unit.unitType === 'single_studio') {
      return {
        bed: { id: 'bed', x: rect.x + 21, y: floorY - 3, pose: 'sleep', icon: '💤', label: 'Đang nằm ngủ trên giường' },
        study: { id: 'study', x: rect.x + 53, y: floorY, pose: 'sit', icon: '📖', label: 'Đang đọc sách ở bàn học' },
        fridge: { id: 'fridge', x: rect.x + rect.w - 16, y: floorY, pose: 'idle', icon: '🧊', label: 'Đang mở tủ lạnh lấy nước mát' },
        balcony: { id: 'balcony', x: balconyX, y: floorY - 1, pose: 'happy', icon: '🪴', label: 'Đang ra ban công tưới cây', watering: true },
        relax: { id: 'relax', x: rect.x + rect.w * 0.48, y: floorY, pose: 'idle', icon: '✨', label: 'Đang thư giãn trong phòng' },
      };
    }

    if (unit.unitType === 'couple_apartment') {
      const splitX = rect.x + rect.w * 0.46;
      const liveW = rect.x + rect.w - splitX;
      return {
        bed: { id: 'bed', x: rect.x + 19 + offset, y: floorY - 3, pose: 'sleep', icon: '💤', label: 'Đang nằm ngủ trên giường đôi' },
        sofa: { id: 'sofa', x: splitX + Math.min(18, liveW * 0.25) + offset * 0.6, y: floorY, pose: 'sit', icon: '📺', label: 'Đang ngồi sofa xem TV' },
        kitchen: { id: 'kitchen', x: splitX + Math.min(41, liveW * 0.62), y: floorY, pose: 'idle', icon: '🍳', label: 'Đang nấu bữa ăn ở bếp' },
        fridge: { id: 'fridge', x: rect.x + rect.w - 16, y: floorY, pose: 'idle', icon: '🧊', label: 'Đang mở tủ lạnh lấy nguyên liệu' },
        balcony: { id: 'balcony', x: balconyX, y: floorY - 1, pose: 'happy', icon: '🪴', label: 'Đang ra ban công tưới hoa', watering: true },
      };
    }

    if (isPenthouse) {
      return {
        bed: { id: 'bed', x: leftWing.x + 30 + offset, y: floorY - 3, pose: 'sleep', icon: '💤', label: 'Đang ngủ ngon trên giường King' },
        sofa: { id: 'sofa', x: leftWing.x + leftWing.w * 0.74 + offset * 0.6, y: floorY, pose: 'sit', icon: '📺', label: 'Đang xem phim trên sofa phòng khách' },
        fridge: { id: 'fridge', x: rightWing.x + 18, y: floorY, pose: 'idle', icon: '🧊', label: 'Đang mở tủ lạnh Side-by-Side' },
        kitchen: { id: 'kitchen', x: rightWing.x + rightWing.w * 0.40, y: floorY, pose: 'idle', icon: '🍳', label: 'Đang nấu ăn tại đảo bếp sang trọng' },
        bath: { id: 'bath', x: rightWing.x + rightWing.w * 0.76, y: floorY - 2, pose: 'happy', icon: '🛁', label: 'Đang ngâm mình thư giãn phòng tắm', bathing: true },
        balcony: { id: 'balcony', x: slotIdx % 2 === 0 ? leftBalconyX : rightBalconyX, y: floorY - 1, pose: 'happy', icon: '🪴', label: 'Đang tưới vườn cây Sky Garden', watering: true },
      };
    }

    // Ritzy Luxury 4 khu vực: Phòng ngủ (28%) | Phòng khách Sofa-TV (30%) | Bếp (24%) | WC Bồn tắm (18%)
    return {
      bed: { id: 'bed', x: rect.x + rect.w * 0.14 + offset * 0.5, y: floorY - 3, pose: 'sleep', icon: '💤', label: 'Đang nằm ngủ trên giường King' },
      sofa: { id: 'sofa', x: rect.x + rect.w * 0.43 + offset * 0.5, y: floorY, pose: 'sit', icon: '📺', label: 'Đang ngồi sofa xem TV' },
      fridge: { id: 'fridge', x: rect.x + rect.w * 0.63, y: floorY, pose: 'idle', icon: '🧊', label: 'Đang mở tủ lạnh lấy đồ' },
      kitchen: { id: 'kitchen', x: rect.x + rect.w * 0.75, y: floorY, pose: 'idle', icon: '🍳', label: 'Đang nấu ăn tại khu bếp' },
      bath: { id: 'bath', x: rect.x + rect.w * 0.90, y: floorY - 2, pose: 'happy', icon: '🛁', label: 'Đang thư giãn trong phòng tắm', bathing: true },
      balcony: { id: 'balcony', x: balconyX, y: floorY - 1, pose: 'happy', icon: '🪴', label: 'Đang ra ban công tưới cây', watering: true },
    };
  }

  /**
   * Tạo danh sách điểm từng bậc cầu thang bộ gỗ hình chữ U (Tòa 3 tầng)
   * Khớp chính xác hình học 2 vế thang & chiếu nghỉ của drawWoodenStaircaseCore!
   */
  function buildStairStepWaypoints(layout, fromFloor, toFloor) {
    const pts = [];
    if (fromFloor === toFloor) return pts;

    const coreLeft = layout.cx - layout.coreW / 2;
    const leftEdgeX = coreLeft + 8;
    const landingX = coreLeft + layout.coreW - 10;
    const dir = toFloor > fromFloor ? 1 : -1;
    const stepsPerFlight = 5;

    let curF = fromFloor;
    while (curF !== toFloor) {
      const nextF = curF + dir;
      const lowerF = Math.min(curF, nextF);
      const startY = lowerF === 0 ? layout.baseY - 4 : layout.baseY - layout.lobbyH - (lowerF - 1) * layout.floorH - 4;
      const endY = layout.baseY - layout.lobbyH - lowerF * layout.floorH + layout.slabThick - 4;
      const midY = (startY + endY) * 0.5;

      if (dir > 0) {
        // Đi LÊN: Mép trái tầng dưới -> 5 bậc Vế 1 tới chiếu nghỉ phải -> 5 bậc Vế 2 lên mép trái tầng trên
        pts.push({ x: leftEdgeX, y: startY, onStairs: true, floor: curF });
        for (let i = 1; i <= stepsPerFlight; i += 1) {
          const t = i / stepsPerFlight;
          pts.push({
            x: leftEdgeX + (landingX - leftEdgeX) * t,
            y: startY + (midY - startY) * t,
            onStairs: true,
            stairStep: true,
            floor: curF + t * 0.5,
          });
        }
        for (let i = 1; i <= stepsPerFlight; i += 1) {
          const t = i / stepsPerFlight;
          pts.push({
            x: landingX + (leftEdgeX - landingX) * t,
            y: midY + (endY - midY) * t,
            onStairs: true,
            stairStep: true,
            floor: curF + 0.5 + t * 0.5,
          });
        }
        pts.push({ x: leftEdgeX, y: getFloorStandingY(layout, nextF), onStairs: false, floor: nextF });
      } else {
        // Đi XUỐNG: Mép trái tầng trên -> 5 bậc Vế 2 xuống chiếu nghỉ phải -> 5 bậc Vế 1 xuống mép trái tầng dưới
        pts.push({ x: leftEdgeX, y: endY, onStairs: true, floor: curF });
        for (let i = 1; i <= stepsPerFlight; i += 1) {
          const t = i / stepsPerFlight;
          pts.push({
            x: leftEdgeX + (landingX - leftEdgeX) * t,
            y: endY + (midY - endY) * t,
            onStairs: true,
            stairStep: true,
            floor: curF - t * 0.5,
          });
        }
        for (let i = 1; i <= stepsPerFlight; i += 1) {
          const t = i / stepsPerFlight;
          pts.push({
            x: landingX + (leftEdgeX - landingX) * t,
            y: midY + (startY - midY) * t,
            onStairs: true,
            stairStep: true,
            floor: curF - 0.5 - t * 0.5,
          });
        }
        pts.push({ x: leftEdgeX, y: getFloorStandingY(layout, nextF), onStairs: false, floor: nextF });
      }

      curF = nextF;
    }

    return pts;
  }

  // --------------------------------------------------------------------------
  // BỘ ĐIỀU PHỐI THANG MÁY KÍNH THỰC TẾ (TÒA 4–5+ TẦNG)
  // --------------------------------------------------------------------------
  function ensureElevator(building) {
    const layout = getLayoutForBuilding(building);
    if (layout.coreType !== 'elevator') return null;

    let ev = runtime.elevators.get(building.id);
    if (!ev) {
      ev = {
        buildingId: building.id,
        currentFloor: 0,
        targetFloor: 0,
        state: 'idle',        // 'idle' | 'moving' | 'door_open'
        direction: 1,
        doorOpen: 0,          // 0..1
        doorTimer: 0,
        idlePatrolTimer: 4 + Math.random() * 4,
        passengers: [],       // actorKey[]
        waitingQueue: [],     // { actorKey, fromFloor, toFloor }
      };
      runtime.elevators.set(building.id, ev);
    }
    return ev;
  }

  function requestElevator(building, actorKey, fromFloor, toFloor) {
    const ev = ensureElevator(building);
    if (!ev) return;
    const exists = ev.waitingQueue.some((w) => w.actorKey === actorKey);
    if (!exists && !ev.passengers.includes(actorKey)) {
      ev.waitingQueue.push({ actorKey, fromFloor, toFloor });
    }
  }

  function removeActorFromElevators(actorKey) {
    runtime.elevators.forEach((ev) => {
      ev.passengers = ev.passengers.filter((k) => k !== actorKey);
      ev.waitingQueue = ev.waitingQueue.filter((w) => w.actorKey !== actorKey);
    });
  }

  function getElevatorCabinFloorY(layout, currentFloor) {
    const flLow = Math.floor(currentFloor);
    const maxF = 10;
    const flHigh = Math.min(maxF, flLow + 1);
    const frac = currentFloor - flLow;
    const yLow = flLow <= 0 ? layout.baseY : layout.baseY - layout.lobbyH - (flLow - 1) * layout.floorH;
    const yHigh = flHigh <= 0 ? layout.baseY : layout.baseY - layout.lobbyH - (flHigh - 1) * layout.floorH;
    return yLow + (yHigh - yLow) * frac;
  }

  function updateElevators(dt) {
    const buildings = getBuildingsSafe();
    for (let i = 0; i < buildings.length; i += 1) {
      const b = buildings[i];
      if (!b.unlocked) continue;
      const layout = getLayoutForBuilding(b);
      if (layout.coreType !== 'elevator') continue;

      const ev = ensureElevator(b);
      const maxFloor = Math.max(1, (b.currentTotalFloors || 4) - 1);

      // Lọc bỏ các actor không còn tồn tại
      ev.passengers = ev.passengers.filter((k) => runtime.actors.has(k));
      ev.waitingQueue = ev.waitingQueue.filter((w) => runtime.actors.has(w.actorKey));

      // Tính danh sách tầng cần dừng (ưu tiên hành khách trong cabin, sau đó người đang chờ)
      const activeStops = [];
      ev.passengers.forEach((k) => {
        const a = runtime.actors.get(k);
        if (a && Number.isInteger(a.elevatorDestFloor)) activeStops.push(a.elevatorDestFloor);
      });
      ev.waitingQueue.forEach((w) => {
        const a = runtime.actors.get(w.actorKey);
        if (a && a.phaseState === 'waiting_elevator') activeStops.push(w.fromFloor);
      });

      if (ev.state === 'door_open') {
        ev.doorOpen = Math.min(1, ev.doorOpen + dt * 3.8);
        ev.doorTimer -= dt;

        const stopFloor = Math.round(ev.currentFloor);

        // 1. Trả hành khách tới đúng tầng
        for (let p = ev.passengers.length - 1; p >= 0; p -= 1) {
          const aKey = ev.passengers[p];
          const actor = runtime.actors.get(aKey);
          if (actor && actor.elevatorDestFloor === stopFloor) {
            ev.passengers.splice(p, 1);
            onActorExitElevator(actor, b, layout, stopFloor);
          }
        }

        // 2. Đón cư dân đang đứng chờ tại tầng này (tối đa 3 người trong cabin)
        for (let w = ev.waitingQueue.length - 1; w >= 0; w -= 1) {
          if (ev.passengers.length >= 3) break;
          const req = ev.waitingQueue[w];
          const actor = runtime.actors.get(req.actorKey);
          if (actor && actor.phaseState === 'waiting_elevator' && req.fromFloor === stopFloor) {
            ev.waitingQueue.splice(w, 1);
            ev.passengers.push(req.actorKey);
            actor.phaseState = 'riding_elevator';
            actor.elevatorDestFloor = req.toFloor;
            actor.pose = 'idle';
            actor.icon = '🛗';
            actor.activityLabel = req.toFloor === 0
              ? 'Đang đi thang máy xuống Sảnh trệt (T0)'
              : `Đang đi thang máy lên tầng T${req.toFloor}`;
            ev.doorTimer = Math.max(ev.doorTimer, 0.55);
          }
        }

        if (ev.doorTimer <= 0) {
          ev.state = 'idle';
        }
      } else {
        ev.doorOpen = Math.max(0, ev.doorOpen - dt * 4.2);

        if (activeStops.length > 0) {
          // Chọn điểm dừng gần nhất với cabin hiện tại
          let bestFloor = activeStops[0];
          let bestDist = Math.abs(bestFloor - ev.currentFloor);
          for (let s = 1; s < activeStops.length; s += 1) {
            const d = Math.abs(activeStops[s] - ev.currentFloor);
            if (d < bestDist) {
              bestDist = d;
              bestFloor = activeStops[s];
            }
          }
          ev.targetFloor = Math.max(0, Math.min(maxFloor, bestFloor));
          ev.state = 'moving';
        } else if (ev.state === 'idle') {
          // Khi rảnh, giữ thang máy ổn định tại tầng hiện tại hoặc về sảnh T0 nhẹ nhàng
          ev.idlePatrolTimer -= dt;
          if (ev.idlePatrolTimer <= 0) {
            ev.idlePatrolTimer = 8 + Math.random() * 6;
            if (Math.round(ev.currentFloor) !== 0) {
              ev.targetFloor = 0;
              ev.state = 'moving';
            }
          }
        }

        if (ev.state === 'moving') {
          const diff = ev.targetFloor - ev.currentFloor;
          if (Math.abs(diff) <= 0.03) {
            ev.currentFloor = ev.targetFloor;
            // Mở cửa nếu có khách lên/xuống tại tầng này
            const hasExchange =
              ev.passengers.some((k) => runtime.actors.get(k)?.elevatorDestFloor === ev.targetFloor) ||
              ev.waitingQueue.some((w) => {
                const a = runtime.actors.get(w.actorKey);
                return a && a.phaseState === 'waiting_elevator' && w.fromFloor === ev.targetFloor;
              });
            if (hasExchange) {
              ev.state = 'door_open';
              ev.doorTimer = CONFIG.elevatorDoorOpenSec;
            } else {
              ev.state = 'idle';
            }
          } else {
            ev.direction = Math.sign(diff);
            const step = CONFIG.elevatorSpeedFloors * dt;
            ev.currentFloor += Math.abs(diff) <= step ? diff : ev.direction * step;
          }
        }
      }

      // Cập nhật tọa độ tất cả hành khách đang đứng bên trong cabin thang máy
      const cabinBotY = getElevatorCabinFloorY(layout, ev.currentFloor);
      ev.passengers.forEach((aKey, idx) => {
        const actor = runtime.actors.get(aKey);
        if (!actor) return;
        const spread = ev.passengers.length === 1 ? 0 : (idx - (ev.passengers.length - 1) / 2) * 8;
        actor.x = layout.cx + spread;
        actor.y = cabinBotY - 4;
        actor.currentFloor = ev.currentFloor;
      });
    }
  }

  function onActorExitElevator(actor, building, layout, stopFloor) {
    actor.currentFloor = stopFloor;
    actor.y = getFloorStandingY(layout, stopFloor);
    actor.phaseState = 'walking';

    if (actor.elevatorExitMode === 'to_street') {
      // Đã xuống sảnh T0 -> ghé nhẹ hòm thư/quầy sảnh -> qua cửa chính -> vỉa hè -> tiện ích
      const am = actor.targetAmenityInfo;
      const lobbyDoorX = layout.cx;
      const lobbyY = layout.baseY - 4;
      const exitY = layout.baseY + 4;
      actor.x = lobbyDoorX;
      actor.y = lobbyY;
      actor.waypoints = [
        { x: lobbyDoorX + (actor.slotIdx === 0 ? -12 : 12), y: lobbyY, outside: false, label: 'Đang đi qua Sảnh trệt (T0)' },
        { x: lobbyDoorX, y: exitY, outside: true, label: 'Đang bước qua cửa chính ra phố' },
        { x: lobbyDoorX, y: SIDEWALK_Y, outside: true },
        { x: am.stopX, y: SIDEWALK_Y, outside: true },
        { x: am.stopX, y: am.stopY, outside: true },
      ];
      actor.jogging = am.id === 'gym';
      actor.icon = am.icon;
      actor.activityLabel = `Đang đi bộ tới ${am.name}`;
    } else if (actor.elevatorExitMode === 'to_room') {
      const { unit } = findUnit(building.id, actor.unitId);
      if (unit && actor.pendingSpot) {
        const g = getUnitGeometry(building, unit);
        actor.x = g.hallwayDoorX;
        actor.y = g.floorY;
        actor.waypoints = [
          { x: g.hallwayDoorX, y: g.floorY, outside: false },
          { x: actor.pendingSpot.x, y: actor.pendingSpot.y, outside: false },
        ];
        actor.jogging = false;
        actor.icon = actor.pendingSpot.icon || '🏠';
        actor.activityLabel = `Đang trở về phòng ${unit.roomCode}`;
      }
    }
    actor.elevatorExitMode = null;
    actor.elevatorDestFloor = null;
  }

  // ==========================================================================
  // 6. AI SINH HOẠT CƯ DÂN CAO TẦNG (TRONG PHÒNG <-> CẦU THANG/THANG MÁY <-> ĐƯỜNG PHỐ)
  // ==========================================================================
  function clearActorsForUnit(buildingId, unitId) {
    const prefix = `${makeUnitKey(buildingId, unitId)}::`;
    for (const k of Array.from(runtime.actors.keys())) {
      if (k.startsWith(prefix)) {
        removeActorFromElevators(k);
        runtime.actors.delete(k);
      }
    }
  }

  function createActorBase(building, unit, spriteId, slotIdx, x, y, floor, outside) {
    const unitKey = makeUnitKey(building.id, unit.unitId);
    const actorKey = `${unitKey}::${spriteId}`;
    warmSpritesForActor(spriteId);

    const actor = {
      actorKey,
      unitKey,
      buildingId: building.id,
      unitId: unit.unitId,
      roomCode: unit.roomCode,
      spriteId,
      slotIdx,
      homeFloor: Math.max(1, Number(unit.floor) || 1),
      currentFloor: floor,
      x,
      y,
      outside: Boolean(outside),
      facingLeft: false,
      pose: 'idle',
      icon: '✨',
      activityLabel: 'Đang sinh hoạt trong căn hộ',
      phaseState: 'idle', // 'idle' | 'walking' | 'waiting_elevator' | 'riding_elevator'
      waypoints: [],
      stayTimer: 2 + Math.random() * 4,
      pendingSpot: null,
      targetAmenityInfo: null,
      elevatorDestFloor: null,
      elevatorExitMode: null,
      jogging: false,
      onStairs: false,
      watering: false,
      bathing: false,
      coupleChat: false,
      animPhase: Math.random() * Math.PI * 2,
      stepHop: 0,
    };

    runtime.actors.set(actorKey, actor);
    return actor;
  }

  function spawnActorInRoom(building, unit, spriteId, slotIdx) {
    const spots = getUnitActivitySpots(building, unit, slotIdx);
    const spotList = Object.values(spots);
    const pick = spotList[Math.floor(Math.random() * spotList.length)] || { x: 1165, y: 400, pose: 'idle', icon: '✨', label: 'Đang ở trong phòng' };
    const actor = createActorBase(building, unit, spriteId, slotIdx, pick.x, pick.y, Math.max(1, Number(unit.floor) || 1), false);
    actor.pose = pick.pose || 'idle';
    actor.icon = pick.icon || '✨';
    actor.activityLabel = pick.label;
    actor.watering = Boolean(pick.watering);
    actor.bathing = Boolean(pick.bathing);
    actor.stayTimer = 3.5 + Math.random() * 5;
    return actor;
  }

  // Cư dân mới ký hợp đồng sẽ đi từ ngoài đường -> qua Sảnh T0 -> lên cầu thang/thang máy tới phòng!
  function spawnActorAtLobbyEntering(building, unit, spriteId, slotIdx) {
    const layout = getLayoutForBuilding(building);
    const startX = layout.cx + (slotIdx === 0 ? -18 : 18);
    const actor = createActorBase(building, unit, spriteId, slotIdx, startX, SIDEWALK_Y, 0, true);
    const spots = getUnitActivitySpots(building, unit, slotIdx);
    const firstSpot = spots.sofa || spots.relax || spots.bed;
    startJourneyBackHome(actor, building, unit, firstSpot, `Đang nhận phòng ${unit.roomCode} mới!`);
    return actor;
  }

  function ensureAllActors() {
    const buildings = getBuildingsSafe();
    const validActorKeys = new Set();

    buildings.forEach((b) => {
      if (!b.unlocked || !Array.isArray(b.units)) return;

      // Nhập cư dân có sẵn từ HighriseCore nếu state mình chưa lưu, hoặc khởi tạo mẫu lần đầu
      syncOrSeedBuilding(b);

      b.units.forEach((u) => {
        syncUnitToHighriseCore(b.id, u.unitId);
        const tenantIds = getUnitTenantIds(b.id, u.unitId);
        tenantIds.forEach((spriteId, idx) => {
          const actorKey = `${makeUnitKey(b.id, u.unitId)}::${spriteId}`;
          validActorKeys.add(actorKey);
          if (!runtime.actors.has(actorKey)) {
            spawnActorInRoom(b, u, spriteId, idx);
          } else {
            runtime.actors.get(actorKey).slotIdx = idx;
          }
        });
      });
    });

    for (const k of Array.from(runtime.actors.keys())) {
      if (!validActorKeys.has(k)) {
        removeActorFromElevators(k);
        runtime.actors.delete(k);
      }
    }
  }

  function syncOrSeedBuilding(building) {
    // 1. Nhập cư dân từ HighriseCore nếu người chơi đã lưu trước đó
    let anyExisting = false;
    (building.units || []).forEach((u) => {
      const key = makeUnitKey(building.id, u.unitId);
      if (Array.isArray(hrData.unitTenants[key]) && hrData.unitTenants[key].length > 0) {
        anyExisting = true;
      } else if (Array.isArray(u.tenants) && u.tenants.length > 0) {
        const imported = u.tenants
          .map((t) => t.spriteId || t.avatarKey || t.id)
          .filter((id) => Boolean(getProfile(id)));
        if (imported.length) {
          hrData.unitTenants[key] = imported.slice(0, getUnitRule(u).maxTenants);
          anyExisting = true;
        }
      }
    });

    // 2. Nếu tòa nhà mới mở khóa lần đầu và đang trống hoàn toàn, tự động đón 1–2 cư dân mẫu
    //    (đúng hạng quy định!) để tòa nhà lập tức sinh động, các phòng còn lại để trống cho chủ trọ tuyển
    if (!hrData.seededBuildings[building.id] && !anyExisting && building.units?.length) {
      hrData.seededBuildings[building.id] = true;
      const occupied = getAllOccupiedHighriseIds();

      const pickFreeByRanks = (ranks) => {
        const list = getAllHireableProfiles().filter(
          (p) => ranks.includes(p.rank) && !occupied.has(p.spriteId)
        );
        const p = list[0] || getAllHireableProfiles().find((x) => ranks.includes(x.rank));
        if (p) occupied.add(p.spriteId);
        return p ? p.spriteId : null;
      };

      const firstUnit = building.units[0];
      const secondUnit = building.units[1];
      if (building.unitType === 'single_studio' && firstUnit) {
        const p1 = pickFreeByRanks(['D', 'C']);
        if (p1) hrData.unitTenants[makeUnitKey(building.id, firstUnit.unitId)] = [p1];
        if (secondUnit) {
          const p2 = pickFreeByRanks(['C', 'D']);
          if (p2) hrData.unitTenants[makeUnitKey(building.id, secondUnit.unitId)] = [p2];
        }
      } else if (building.unitType === 'couple_apartment' && firstUnit) {
        const p1 = pickFreeByRanks(['C', 'D']);
        const p2 = pickFreeByRanks(['C', 'B']);
        if (p1 && p2) {
          hrData.unitTenants[makeUnitKey(building.id, firstUnit.unitId)] = [p1, p2];
        }
      } else if (building.unitType === 'ritzy_luxury' && firstUnit) {
        const p1 = pickFreeByRanks(['A', 'B']);
        const p2 = pickFreeByRanks(['B', 'A']);
        if (p1 && p2) {
          hrData.unitTenants[makeUnitKey(building.id, firstUnit.unitId)] = [p1, p2];
        } else if (p1) {
          hrData.unitTenants[makeUnitKey(building.id, firstUnit.unitId)] = [p1];
        }
      }
      saveState();
    } else if (!hrData.seededBuildings[building.id] && anyExisting) {
      hrData.seededBuildings[building.id] = true;
      saveState();
    }
  }

  /**
   * Quyết định mục tiêu tiếp theo cho cư dân: sinh hoạt trong phòng hay xuống T0 ra tiện ích
   */
  function pickNextRoutineForActor(actor) {
    const { building, unit } = findUnit(actor.buildingId, actor.unitId);
    if (!building || !unit) return;

    const clock = getGameClock();
    const profile = getProfile(actor.spriteId);
    const amenities = getAmenitiesMap();
    const spots = getUnitActivitySpots(building, unit, actor.slotIdx);

    // 1. Đang ở ngoài đường phố / tiện ích -> quay trở về phòng!
    if (actor.outside) {
      const homeSpot = clock.isNight
        ? spots.bed
        : (spots.sofa || spots.kitchen || spots.relax || spots.bed);
      startJourneyBackHome(actor, building, unit, homeSpot);
      return;
    }

    // 2. Ban đêm (22:00 – 06:00): đi ngủ trên giường (zZ)
    if (clock.isNight) {
      moveInsideRoomToSpot(actor, building, unit, spots.bed, 10 + Math.random() * 7);
      return;
    }

    // 3. Kiểm tra khung giờ ăn trưa / ăn tối / cuối tuần để xuống Sảnh T0 ra đường phố & tiện ích
    let outingChance = 0.24;
    if (clock.isLunch || clock.isDinner) outingChance = 0.62;
    else if (clock.isWeekend) outingChance = 0.52;

    if (Math.random() < outingChance) {
      let chosenAmenityId = 'restaurant';
      if (clock.isLunch) {
        chosenAmenityId = Math.random() < 0.72 ? 'restaurant' : 'supermarket';
      } else if (clock.isDinner) {
        const r = Math.random();
        chosenAmenityId = r < 0.52 ? 'restaurant' : r < 0.80 ? 'supermarket' : 'gym';
      } else if (profile?.habit === 'jogToGym') {
        chosenAmenityId = Math.random() < 0.68 ? 'gym' : 'restaurant';
      } else {
        const ids = ['restaurant', 'supermarket', 'gym'];
        chosenAmenityId = ids[Math.floor(Math.random() * ids.length)];
      }

      const am = amenities[chosenAmenityId] || amenities.restaurant;
      startJourneyToAmenity(actor, building, unit, am);
      return;
    }

    // 4. Sinh hoạt phong phú giữa các khu vực chức năng bên trong căn hộ
    const spotKeys = Object.keys(spots);
    // Ưu tiên các hoạt động ban ngày (giảm tỉ lệ đi ngủ vào giữa ngày nhưng vẫn có nghỉ trưa nhẹ)
    const weighted = [];
    spotKeys.forEach((sk) => {
      if (sk === 'bed') {
        if (clock.hour >= 13 && clock.hour <= 15) weighted.push(sk); // nghỉ trưa ngắn
      } else {
        weighted.push(sk, sk);
        if (sk === 'balcony' && profile?.habit === 'balcony') weighted.push(sk);
        if (sk === 'kitchen' && profile?.habit === 'kitchen') weighted.push(sk);
        if (sk === 'sofa' && profile?.habit === 'sofa') weighted.push(sk);
        if (sk === 'bath' && profile?.habit === 'bath') weighted.push(sk);
      }
    });

    const pickKey = weighted[Math.floor(Math.random() * weighted.length)] || spotKeys[0];
    const targetSpot = spots[pickKey];
    moveInsideRoomToSpot(actor, building, unit, targetSpot, 6 + Math.random() * 6);
  }

  function moveInsideRoomToSpot(actor, building, unit, spot, duration) {
    if (!spot) return;
    const g = getUnitGeometry(building, unit);
    actor.outside = false;
    actor.phaseState = 'walking';
    actor.jogging = false;
    actor.watering = false;
    actor.bathing = false;
    actor.coupleChat = false;
    actor.pendingSpot = { ...spot, duration };
    actor.targetAmenityInfo = null;

    // Nếu đi ra ban công hoặc từ ban công về, đi thẳng theo sàn tầng hiện tại
    actor.waypoints = [
      { x: spot.x, y: spot.y, outside: false, onStairs: false, floor: g.floor },
    ];
    actor.icon = spot.icon || '🚶';
    actor.activityLabel = spot.label;
  }

  /**
   * Lộ trình từ căn hộ -> hành lang -> cầu thang bộ / thang máy -> Sảnh trệt T0 -> cửa chính -> vỉa hè -> Tiện ích
   */
  function startJourneyToAmenity(actor, building, unit, amenityInfo) {
    const g = getUnitGeometry(building, unit);
    const layout = g.layout;

    actor.phaseState = 'walking';
    actor.watering = false;
    actor.bathing = false;
    actor.coupleChat = false;
    actor.pendingSpot = null;
    actor.targetAmenityInfo = amenityInfo;
    actor.icon = amenityInfo.icon;
    actor.activityLabel = `Đang chuẩn bị xuống T0 ghé ${amenityInfo.name}`;

    if (layout.coreType === 'stairs') {
      // Tòa 3 tầng: Bước ra hành lang -> đi từng bậc cầu thang bộ gỗ xuống T0 -> qua cửa sảnh -> vỉa hè -> tiện ích
      const stairPts = buildStairStepWaypoints(layout, g.floor, 0);
      const lobbyY = layout.baseY - 4;
      const exitY = layout.baseY + 4;
      actor.waypoints = [
        { x: g.hallwayDoorX, y: g.floorY, outside: false, onStairs: false, floor: g.floor },
        ...stairPts,
        { x: layout.cx, y: lobbyY, outside: false, onStairs: false, floor: 0 },
        { x: layout.cx, y: exitY, outside: true, onStairs: false, floor: 0 },
        { x: layout.cx, y: SIDEWALK_Y, outside: true, onStairs: false, floor: 0 },
        { x: amenityInfo.stopX, y: SIDEWALK_Y, outside: true, onStairs: false, floor: 0 },
        { x: amenityInfo.stopX, y: amenityInfo.stopY, outside: true, onStairs: false, floor: 0 },
      ];
      actor.jogging = amenityInfo.id === 'gym';
    } else {
      // Tòa 4–5+ tầng: Đi ra cửa giếng thang máy trên tầng của mình -> chờ cabin -> xuống T0
      const waitX = g.side === 'right' ? g.coreRight + 6 : g.coreLeft - 6;
      actor.waypoints = [
        { x: waitX, y: g.floorY, outside: false, waitForElevator: true, fromFloor: g.floor, toFloor: 0, exitMode: 'to_street' },
      ];
      actor.jogging = false;
    }
  }

  /**
   * Lộ trình từ đường phố / tiện ích -> vỉa hè -> cửa chính Sảnh trệt T0 -> cầu thang bộ / thang máy -> về đúng phòng
   */
  function startJourneyBackHome(actor, building, unit, homeSpot, customLabel = null) {
    const g = getUnitGeometry(building, unit);
    const layout = g.layout;
    const spot = homeSpot || Object.values(getUnitActivitySpots(building, unit, actor.slotIdx))[0];

    actor.phaseState = 'walking';
    actor.watering = false;
    actor.bathing = false;
    actor.coupleChat = false;
    actor.jogging = false;
    actor.targetAmenityInfo = null;
    actor.pendingSpot = { ...spot, duration: 7 + Math.random() * 5 };
    actor.icon = '🏠';
    actor.activityLabel = customLabel || `Đang quay về căn hộ ${unit.roomCode}`;

    const lobbyDoorX = layout.cx;
    const lobbyY = layout.baseY - 4;
    const exitY = layout.baseY + 4;

    if (layout.coreType === 'stairs') {
      const stairPts = buildStairStepWaypoints(layout, 0, g.floor);
      actor.waypoints = [
        { x: actor.x, y: SIDEWALK_Y, outside: true, floor: 0 },
        { x: lobbyDoorX, y: SIDEWALK_Y, outside: true, floor: 0 },
        { x: lobbyDoorX, y: exitY, outside: true, floor: 0 },
        { x: lobbyDoorX, y: lobbyY, outside: false, floor: 0 },
        ...stairPts,
        { x: g.hallwayDoorX, y: g.floorY, outside: false, floor: g.floor },
        { x: spot.x, y: spot.y, outside: false, floor: g.floor },
      ];
    } else {
      // Đi về Sảnh T0 -> đứng chờ trước giếng thang máy T0 -> lên đúng tầng phòng
      const waitLobbyX = layout.cx - 10 + (actor.slotIdx === 1 ? 20 : 0);
      actor.waypoints = [
        { x: actor.x, y: SIDEWALK_Y, outside: true, floor: 0 },
        { x: lobbyDoorX, y: SIDEWALK_Y, outside: true, floor: 0 },
        { x: lobbyDoorX, y: exitY, outside: true, floor: 0 },
        { x: waitLobbyX, y: lobbyY, outside: false, waitForElevator: true, fromFloor: 0, toFloor: g.floor, exitMode: 'to_room' },
      ];
    }
  }

  /**
   * API tiện ích: Cho 1 cư dân lập tức xuống phố ghé tiện ích (để người chơi test/trải nghiệm ngay)
   */
  function sendUnitToAmenity(buildingId, unitId, amenityId = 'restaurant') {
    const { building, unit } = findUnit(buildingId, unitId);
    if (!building || !unit) return false;
    const amenities = getAmenitiesMap();
    const am = amenities[amenityId] || amenities.restaurant;
    const unitKey = makeUnitKey(buildingId, unitId);
    let sent = 0;

    runtime.actors.forEach((actor) => {
      if (actor.unitKey === unitKey && actor.phaseState !== 'riding_elevator') {
        removeActorFromElevators(actor.actorKey);
        if (!actor.outside) {
          startJourneyToAmenity(actor, building, unit, am);
          sent += 1;
        }
      }
    });

    if (sent > 0) {
      global.CozyBridge?.toast(`${am.icon} Cư dân phòng ${unit.roomCode} đang xuống Sảnh T0 ghé ${am.name}!`, 'sage');
    }
    return sent > 0;
  }

  function updateActors(dt) {
    // 1. Đồng bộ actor theo danh sách tòa nhà & căn hộ hiện có
    ensureAllActors();

    // 2. Cập nhật đồng hồ dự phòng & bộ điều phối thang máy
    hrData.fallbackMinutes = (hrData.fallbackMinutes + dt * CONFIG.fallbackMinutesPerSec) % 1440;
    updateElevators(dt);

    // 3. Cập nhật di chuyển & trạng thái từng cư dân
    runtime.actors.forEach((actor) => {
      if (actor.phaseState === 'riding_elevator') {
        actor.pose = 'idle';
        actor.onStairs = false;
        return;
      }

      if (actor.phaseState === 'waiting_elevator') {
        actor.pose = 'idle';
        actor.onStairs = false;
        return;
      }

      if (actor.waypoints.length > 0) {
        const wp = actor.waypoints[0];
        const dx = wp.x - actor.x;
        const dy = wp.y - actor.y;
        const dist = Math.hypot(dx, dy);
        const speed = wp.onStairs
          ? CONFIG.stairSpeedPx
          : actor.jogging && actor.outside
            ? CONFIG.jogSpeedPx
            : CONFIG.walkSpeedPx;

        actor.onStairs = Boolean(wp.onStairs);
        if (Math.abs(dx) > 0.35) actor.facingLeft = dx < 0;

        if (dist <= speed * dt + 0.6) {
          actor.x = wp.x;
          actor.y = wp.y;
          actor.outside = Boolean(wp.outside);
          if (Number.isFinite(wp.floor)) actor.currentFloor = wp.floor;
          actor.waypoints.shift();

          // Chạm điểm chờ thang máy -> gửi tín hiệu gọi cabin!
          if (wp.waitForElevator) {
            const b = getBuildingById(actor.buildingId);
            if (b) {
              actor.phaseState = 'waiting_elevator';
              actor.elevatorExitMode = wp.exitMode;
              actor.elevatorDestFloor = wp.toFloor;
              actor.pose = 'idle';
              actor.icon = wp.toFloor > wp.fromFloor ? '🔼' : '🔽';
              actor.activityLabel = wp.toFloor === 0
                ? 'Đang đứng chờ thang máy xuống T0'
                : `Đang đứng chờ thang máy lên T${wp.toFloor}`;
              requestElevator(b, actor.actorKey, wp.fromFloor, wp.toFloor);
            }
            return;
          }

          // Hoàn thành toàn bộ lộ trình
          if (actor.waypoints.length === 0) {
            actor.onStairs = false;
            actor.jogging = false;
            actor.phaseState = 'idle';
            if (actor.targetAmenityInfo) {
              actor.outside = true;
              actor.pose = actor.targetAmenityInfo.id === 'gym' ? 'happy' : 'idle';
              actor.icon = actor.targetAmenityInfo.icon;
              actor.activityLabel = actor.targetAmenityInfo.stayLabel;
              actor.stayTimer = 6.5 + Math.random() * 5.5;
            } else if (actor.pendingSpot) {
              actor.outside = false;
              actor.pose = actor.pendingSpot.pose || 'idle';
              actor.icon = actor.pendingSpot.icon || '✨';
              actor.activityLabel = actor.pendingSpot.label || 'Đang thư giãn trong phòng';
              actor.watering = Boolean(actor.pendingSpot.watering);
              actor.bathing = Boolean(actor.pendingSpot.bathing);
              actor.stayTimer = actor.pendingSpot.duration || (6 + Math.random() * 5);
              actor.pendingSpot = null;
            } else {
              actor.pose = 'idle';
              actor.stayTimer = 4 + Math.random() * 4;
            }
          }
        } else {
          actor.x += (dx / dist) * speed * dt;
          actor.y += (dy / dist) * speed * dt;
          actor.pose = 'walk';
          actor.stepHop = wp.stairStep ? Math.abs(Math.sin(runtime.animTime * 11 + actor.animPhase)) * 2.2 : 0;
          if (wp.onStairs) {
            actor.icon = dy < 0 ? '🪜' : '🚶';
            actor.activityLabel = dy < 0 ? 'Đang bước lên cầu thang bộ gỗ' : 'Đang bước xuống cầu thang bộ gỗ';
          }
        }
      } else {
        actor.onStairs = false;
        actor.stepHop = 0;
        actor.stayTimer -= dt;
        if (actor.stayTimer <= 0) {
          pickNextRoutineForActor(actor);
        }
      }
    });

    // 4. Kiểm tra tương tác cặp đôi ấm áp khi 2 người cùng ở gần nhau trong phòng
    const byUnit = new Map();
    runtime.actors.forEach((a) => {
      if (!a.outside && a.phaseState === 'idle') {
        if (!byUnit.has(a.unitKey)) byUnit.set(a.unitKey, []);
        byUnit.get(a.unitKey).push(a);
      }
    });
    byUnit.forEach((pair) => {
      if (pair.length >= 2) {
        const d = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y);
        const close = d < 46 && pair[0].pose !== 'sleep' && pair[1].pose !== 'sleep';
        pair[0].coupleChat = close;
        pair[1].coupleChat = close;
      } else if (pair[0]) {
        pair[0].coupleChat = false;
      }
    });

    // 5. Giám sát ngân sách (💸) & duy trì thưởng cặp đôi +15%
    checkAllBudgetsAndBonuses(dt);
  }

  function checkAllBudgetsAndBonuses(dt) {
    const buildings = getBuildingsSafe();
    let anyOverBudget = false;
    let totalCoupleBonusPerHour = 0;

    buildings.forEach((b) => {
      if (!b.unlocked || !Array.isArray(b.units)) return;
      b.units.forEach((u) => {
        const key = makeUnitKey(b.id, u.unitId);
        const status = getUnitBudgetStatus(b.id, u.unitId);
        if (!status.hasTenants) {
          runtime.overBudgetNotified.delete(key);
          return;
        }

        if (status.coupleBuffActive && !status.overBudget) {
          totalCoupleBonusPerHour += status.coupleBonusCoins;
        }

        if (status.overBudget) {
          anyOverBudget = true;
          if (!runtime.overBudgetNotified.has(key)) {
            runtime.overBudgetNotified.add(key);
            const names = status.tenants.map((p) => p.name).join(' & ');
            global.CozyBridge?.toast(
              `💸 Giá thuê ${u.roomCode} (${status.effectiveRent.toLocaleString('vi-VN')} xu/h) vượt sức chi trả của ${names} (tối đa ${status.maxBudget.toLocaleString('vi-VN')} xu/h)!`,
              'peach'
            );
            refreshOpenModal();
            updateHudBadge();
          }
        } else {
          runtime.overBudgetNotified.delete(key);
        }
      });
    });

    // Giảm dần độ hài lòng khi có phòng cao tầng quá sức chi trả chưa xử lý
    if (anyOverBudget) {
      runtime.overBudgetHeartTimer += dt;
      if (runtime.overBudgetHeartTimer >= CONFIG.overBudgetTickSec) {
        runtime.overBudgetHeartTimer = 0;
        const cur = global.CozyBridge?.getState?.();
        if (cur && cur.hearts > 15) {
          global.CozyBridge.updateState({ hearts: Math.max(15, cur.hearts - 1) });
        }
      }
    } else {
      runtime.overBudgetHeartTimer = 0;
    }

    // Cộng định kỳ phần chênh lệch thưởng +15% Cặp Đôi vào quỹ xu chủ trọ
    if (totalCoupleBonusPerHour > 0) {
      runtime.coupleBonusTimer += dt;
      if (runtime.coupleBonusTimer >= CONFIG.coupleBonusTickSec) {
        runtime.coupleBonusTimer = 0;
        const bonusPayout = Math.max(1, Math.round((totalCoupleBonusPerHour * CONFIG.coupleBonusTickSec) / 3600 * 6));
        const cur = global.CozyBridge?.getState?.();
        if (cur && Number.isFinite(cur.coins)) {
          global.CozyBridge.updateState({ coins: cur.coins + bonusPayout });
        }
      }
    }

    runtime.uiSyncTimer += dt;
    if (runtime.uiSyncTimer >= 2.0) {
      runtime.uiSyncTimer = 0;
      updateHudBadge();
    }

    runtime.saveTimer += dt;
    if (runtime.saveTimer >= 12) {
      runtime.saveTimer = 0;
      saveState();
    }
  }

  // ==========================================================================
  // 7. VẼ 2.5D TÍCH HỢP TownEngine (THANG MÁY TƯƠNG TÁC, CƯ DÂN & BONG BÓNG 💸)
  // ==========================================================================
  function drawInteractiveElevatorCabin(ctx, building, layout, ev, lightPhase) {
    if (!ev) return;
    const isLit = (lightPhase?.nightAlpha || 0) > 0.15 || (lightPhase?.duskAlpha || 0) > 0.35;
    const coreLeft = layout.cx - layout.coreW / 2;
    const coreW = layout.coreW;
    const totalFloors = Math.max(3, building.currentTotalFloors || 4);
    const resFloors = totalFloors - 1;
    const totalH = layout.lobbyH + resFloors * layout.floorH;
    const topY = layout.baseY - totalH + layout.slabThick;
    const shaftH = layout.baseY - topY;

    const cabinBottomY = getElevatorCabinFloorY(layout, ev.currentFloor);
    const cabinH = 38;
    const cabinW = coreW - 10;
    const cabinX = coreLeft + 5;
    const cabinY = cabinBottomY - cabinH - 2;
    const displayFloor = Math.round(ev.currentFloor);

    ctx.save();

    // 1. Nền giếng thang sạch sẽ đè lên phần cabin mặc định để tránh vẽ 2 cabin chồng nhau
    ctx.fillStyle = isLit ? '#444E6B' : '#CEE6F2';
    ctx.fillRect(coreLeft + 1.5, topY + 1.5, coreW - 3, shaftH - 3);

    // Ray & dây cáp
    ctx.strokeStyle = 'rgba(110, 124, 140, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(coreLeft + 7, topY + 2);
    ctx.lineTo(coreLeft + 7, layout.baseY - 2);
    ctx.moveTo(coreLeft + coreW - 7, topY + 2);
    ctx.lineTo(coreLeft + coreW - 7, layout.baseY - 2);
    ctx.stroke();

    ctx.strokeStyle = '#6A7582';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(coreLeft + coreW * 0.42, topY + 2);
    ctx.lineTo(coreLeft + coreW * 0.42, cabinY);
    ctx.moveTo(coreLeft + coreW * 0.58, topY + 2);
    ctx.lineTo(coreLeft + coreW * 0.58, cabinY);
    ctx.stroke();

    // Đường tầng & đèn LED báo số tầng + mũi tên hướng di chuyển
    for (let f = 0; f <= resFloors; f += 1) {
      const fBot = f === 0 ? layout.baseY : layout.baseY - layout.lobbyH - (f - 1) * layout.floorH;
      const curH = f === 0 ? layout.lobbyH : layout.floorH;
      const fTop = fBot - curH + layout.slabThick;

      ctx.strokeStyle = 'rgba(82, 59, 49, 0.22)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(coreLeft + 2, fBot);
      ctx.lineTo(coreLeft + coreW - 2, fBot);
      ctx.stroke();

      const indW = 24;
      const indH = 10;
      const indX = layout.cx - indW / 2;
      const indY = fTop + 2;
      ctx.fillStyle = '#3E3330';
      ctx.beginPath();
      ctx.roundRect(indX, indY, indW, indH, 3);
      ctx.fill();

      const hasWaiter = ev.waitingQueue.some((w) => w.fromFloor === f);
      ctx.fillStyle = hasWaiter ? '#FFB5A7' : displayFloor === f ? '#FFE787' : '#A9D6B5';
      ctx.font = '800 7.5px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const arrow = ev.state === 'moving' ? (ev.direction > 0 ? '▲' : '▼') : '';
      ctx.fillText(`T${displayFloor}${arrow}`, indX + indW / 2, indY + indH / 2 + 0.4);
    }

    // 2. Khung cabin thang máy kính
    const accent = layout.shellColors?.accent || layout.accent || '#E4BD79';
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cabinX, cabinY, cabinW, cabinH, 4);
    ctx.fill();
    ctx.stroke();

    // Khoang trong sáng ấm
    ctx.fillStyle = isLit ? '#FFF0B8' : '#FFFDF6';
    ctx.beginPath();
    ctx.roundRect(cabinX + 3, cabinY + 6, cabinW - 6, cabinH - 10, 2.5);
    ctx.fill();
    ctx.fillStyle = '#FFE48E';
    ctx.fillRect(cabinX + 6, cabinY + 7, cabinW - 12, 2.8);

    // 3. Vẽ CƯ DÂN THẬT đứng bên trong cabin thang máy!
    ev.passengers.forEach((aKey) => {
      const actor = runtime.actors.get(aKey);
      if (!actor) return;
      drawSingleChibi(ctx, actor, 0.34, true);
    });

    // 4. Hai cánh cửa kính thang máy mở/đóng mượt mà
    const doorClosedFrac = 1 - ev.doorOpen;
    if (doorClosedFrac > 0.06) {
      const halfW = ((cabinW - 6) / 2) * doorClosedFrac;
      ctx.fillStyle = 'rgba(205, 232, 245, 0.34)';
      ctx.strokeStyle = 'rgba(82, 59, 49, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.fillRect(cabinX + 3, cabinY + 6, halfW, cabinH - 10);
      ctx.strokeRect(cabinX + 3, cabinY + 6, halfW, cabinH - 10);
      ctx.fillRect(cabinX + cabinW - 3 - halfW, cabinY + 6, halfW, cabinH - 10);
      ctx.strokeRect(cabinX + cabinW - 3 - halfW, cabinY + 6, halfW, cabinH - 10);
    }

    // 5. Vệt sáng kính giếng thang
    ctx.save();
    ctx.beginPath();
    ctx.rect(coreLeft + 1, topY + 1, coreW - 2, shaftH - 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.lineWidth = 3.5;
    for (let gy = topY + 24; gy < layout.baseY + 20; gy += 56) {
      ctx.beginPath();
      ctx.moveTo(coreLeft - 4, gy + 18);
      ctx.lineTo(coreLeft + coreW + 4, gy - 12);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = 1.7;
    ctx.strokeRect(coreLeft, topY, coreW, shaftH);
    ctx.restore();
  }

  function drawSingleChibi(ctx, actor, scale = 0.44, insideElevator = false) {
    let frame = 'idle';
    if (actor.pose === 'walk') {
      const rate = actor.jogging ? 9.5 : actor.onStairs ? 7.5 : 5.6;
      frame = Math.floor(runtime.animTime * rate + actor.animPhase) % 2 === 0 ? 'walk1' : 'walk2';
    } else if (actor.pose === 'sit') {
      frame = 'sit';
    } else if (actor.pose === 'sleep') {
      frame = 'sleep';
    } else if (actor.pose === 'happy') {
      frame = 'happy';
    } else {
      frame = Math.floor(runtime.animTime * 1.8 + actor.animPhase) % 2 === 0 ? 'idle' : 'idle2';
    }

    const sp = getSafeSprite(actor.spriteId, frame);
    const dispW = global.ChibiSprites?.DISPLAY_WIDTH || 64;
    const dispH = global.ChibiSprites?.DISPLAY_HEIGHT || 80;
    const drawW = dispW * scale;
    const drawH = dispH * scale;
    const drawX = actor.x;
    const drawY = actor.y - (actor.stepHop || 0);

    ctx.save();
    if (sp) {
      if (actor.facingLeft) {
        ctx.translate(drawX, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(sp, -drawW / 2, -drawH, drawW, drawH);
      } else {
        ctx.drawImage(sp, drawX - drawW / 2, drawY - drawH, drawW, drawH);
      }
    } else {
      // Fallback Chibi Cozy Cel-Shaded nếu sprites.js chưa kịp tải
      const profile = getProfile(actor.spriteId);
      const colors = { D: '#A9B8A3', C: '#93B7D5', B: '#D7A4C4', A: '#E6B873' };
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 1.4;
      ctx.fillStyle = colors[profile?.rank] || '#A9B8A3';
      ctx.beginPath();
      ctx.roundRect(drawX - 5.5, drawY - 14, 11, 13, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FCE1CC';
      ctx.beginPath();
      ctx.arc(drawX, drawY - 19, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Hiệu ứng sinh hoạt trực quan sinh động
    if (!insideElevator) {
      // Giọt nước tưới cây ban công
      if (actor.watering && actor.phaseState === 'idle') {
        const drop = (runtime.animTime * 22) % 10;
        ctx.fillStyle = '#7EC8E3';
        ctx.beginPath();
        ctx.arc(drawX + (actor.facingLeft ? -6 : 6), drawY - 14 + drop, 1.8, 0, Math.PI * 2);
        ctx.arc(drawX + (actor.facingLeft ? -9 : 9), drawY - 11 + ((drop + 5) % 10), 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Bọt xà phòng phòng tắm
      if (actor.bathing && actor.phaseState === 'idle') {
        const rise = (runtime.animTime * 12) % 12;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.strokeStyle = '#87C2D4';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(drawX - 5, drawY - 14 - rise, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(drawX + 5, drawY - 10 - ((rise + 6) % 12), 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Chữ zZ nhẹ khi nằm ngủ trên giường
      if (actor.pose === 'sleep' && actor.phaseState === 'idle') {
        const floatY = (runtime.animTime * 8) % 9;
        ctx.fillStyle = '#7E9BB5';
        ctx.font = '800 8.5px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('zZ', drawX + 9, drawY - drawH + 4 - floatY);
      }
    }
    ctx.restore();

    if (!insideElevator) {
      runtime.actorHitboxes.push({
        buildingId: actor.buildingId,
        unitId: actor.unitId,
        actorKey: actor.actorKey,
        x: drawX - drawW * 0.45,
        y: drawY - drawH,
        w: drawW * 0.9,
        h: drawH,
      });
    }

    return { topY: drawY - drawH };
  }

  function drawActivityBubble(ctx, x, y, iconChar, phase, isCoupleHeart = false) {
    const bob = Math.sin(runtime.animTime * 3.0 + phase) * 1.9;
    const cy = y + bob;

    ctx.save();
    ctx.fillStyle = isCoupleHeart ? '#FFF0F3' : 'rgba(255, 253, 249, 0.94)';
    ctx.strokeStyle = isCoupleHeart ? '#D47B92' : '#523B31';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, cy, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '9.5px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconChar || '✨', x, cy + 0.5);
    ctx.restore();
  }

  function drawWalletWarningBubble(ctx, x, y, phase, buildingId, unitId) {
    const bob = Math.sin(runtime.animTime * 4.2 + phase) * 2.4;
    const cy = y + bob;
    const w = 24;
    const h = 18;

    ctx.save();
    ctx.fillStyle = '#FBEFEF';
    ctx.strokeStyle = '#C96868';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, cy - h / 2, w, h, 9);
    ctx.fill();
    ctx.stroke();

    // Đuôi bong bóng nhỏ
    ctx.fillStyle = '#FBEFEF';
    ctx.beginPath();
    ctx.moveTo(x - 3, cy + h / 2 - 1);
    ctx.lineTo(x, cy + h / 2 + 3.5);
    ctx.lineTo(x + 3, cy + h / 2 - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = '11px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💸', x, cy + 0.6);
    ctx.restore();

    runtime.walletBubbles.push({
      buildingId,
      unitId,
      x: x - w / 2 - 3,
      y: cy - h / 2 - 3,
      w: w + 6,
      h: h + 8,
    });
  }

  function drawUnitOverlays(ctx, building) {
    if (!building.unlocked || !Array.isArray(building.units)) return;

    building.units.forEach((u) => {
      const g = getUnitGeometry(building, u);
      const status = getUnitBudgetStatus(building.id, u.unitId);

      // Phòng trống -> biểu tượng chìa khóa pastel dịu mời tuyển khách
      if (!status.hasTenants) {
        const kx = g.rect.x + g.rect.w * 0.5;
        const ky = g.rect.y + g.rect.h * 0.45 + Math.sin(runtime.animTime * 2.6 + g.floor) * 1.8;
        ctx.save();
        ctx.fillStyle = 'rgba(255, 253, 249, 0.90)';
        ctx.strokeStyle = '#8DB882';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 2]);
        ctx.beginPath();
        ctx.arc(kx, ky, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '10px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔑', kx, ky + 0.6);
        ctx.restore();
        return;
      }

      // Huy hiệu +15% Cặp Đôi góc trên phải căn hộ
      if (status.coupleBuffActive) {
        const bx = g.rect.x + g.rect.w - 28;
        const by = g.rect.y + 3;
        ctx.save();
        ctx.fillStyle = '#FFF0F3';
        ctx.strokeStyle = '#D47B92';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.roundRect(bx, by, 25, 10, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9D455C';
        ctx.font = '800 7px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💕+15%', bx + 12.5, by + 5.2);
        ctx.restore();
      }
    });
  }

  function stashStaticTenantsBeforeBuildingRender() {
    runtime.stashedTenants.clear();
    const buildings = getBuildingsSafe();
    buildings.forEach((b) => {
      if (!b.unlocked || !Array.isArray(b.units)) return;
      b.units.forEach((u) => {
        if (Array.isArray(u.tenants) && u.tenants.length > 0) {
          runtime.stashedTenants.set(u, u.tenants);
          u.tenants = [];
        }
      });
    });
  }

  function restoreStaticTenantsAfterBuildingRender() {
    runtime.stashedTenants.forEach((tenants, u) => {
      u.tenants = tenants;
    });
    runtime.stashedTenants.clear();
  }

  function collectHighriseResidentDrawables(drawables, lightPhase) {
    const buildings = getBuildingsSafe();
    if (!buildings.length) return;

    runtime.walletBubbles.length = 0;
    runtime.actorHitboxes.length = 0;

    // 1. Tạm ẩn mảng unit.tenants tĩnh trong tích tắc highrise-render.js vẽ tòa nhà (tránh vẽ trùng bóng đứng yên)
    drawables.push({
      sortKey: 470 / 23,
      draw: () => stashStaticTenantsBeforeBuildingRender(),
    });
    drawables.push({
      sortKey: 503 / 23,
      draw: () => restoreStaticTenantsAfterBuildingRender(),
    });

    // 2. Lớp nội khu từng tòa nhà: thang máy tương tác, nhãn phòng trống/cặp đôi & cư dân đang ở bên trong
    buildings.forEach((b) => {
      if (!b.unlocked) return;
      const layout = getLayoutForBuilding(b);
      const baseSort = layout.baseY / 23;

      drawables.push({
        sortKey: baseSort + 0.08,
        draw: (ctx) => {
          // Đảm bảo dữ liệu tenants luôn được khôi phục an toàn
          if (runtime.stashedTenants.size > 0) restoreStaticTenantsAfterBuildingRender();

          // A. Vẽ cabin thang máy kính có cư dân thật bên trong
          if (layout.coreType === 'elevator') {
            drawInteractiveElevatorCabin(ctx, b, layout, runtime.elevators.get(b.id), lightPhase);
          }

          // B. Vẽ huy hiệu phòng trống (🔑) & buff cặp đôi (💕+15%)
          drawUnitOverlays(ctx, b);

          // C. Vẽ các cư dân đang ở trong tòa nhà (căn hộ, ban công, hành lang, cầu thang bộ, sảnh T0)
          const indoorActors = [];
          runtime.actors.forEach((a) => {
            if (a.buildingId === b.id && !a.outside && a.phaseState !== 'riding_elevator') {
              indoorActors.push(a);
            }
          });
          indoorActors.sort((a, c) => a.y - c.y);

          indoorActors.forEach((actor) => {
            const res = drawSingleChibi(ctx, actor, 0.42, false);
            const status = getUnitBudgetStatus(actor.buildingId, actor.unitId);
            if (status.overBudget) {
              drawWalletWarningBubble(ctx, actor.x, res.topY - 9, actor.animPhase, actor.buildingId, actor.unitId);
            } else if (actor.coupleChat) {
              drawActivityBubble(ctx, actor.x, res.topY - 7, '💕', actor.animPhase, true);
            } else {
              drawActivityBubble(ctx, actor.x, res.topY - 7, actor.icon, actor.animPhase, false);
            }
          });
        },
      });
    });

    // 3. Cư dân đang bước ra ngoài đường phố, vỉa hè & cụm tiện ích chân tòa nhà (sortKey theo y thực tế)
    runtime.actors.forEach((actor) => {
      if (!actor.outside) return;
      drawables.push({
        sortKey: (actor.y + 8) / 23,
        draw: (ctx) => {
          const res = drawSingleChibi(ctx, actor, 0.62, false);
          const status = getUnitBudgetStatus(actor.buildingId, actor.unitId);
          if (status.overBudget) {
            drawWalletWarningBubble(ctx, actor.x, res.topY - 10, actor.animPhase, actor.buildingId, actor.unitId);
          } else {
            drawActivityBubble(ctx, actor.x, res.topY - 8, actor.icon, actor.animPhase, false);
          }
        },
      });
    });
  }

  // ==========================================================================
  // 8. GIAO DIỆN QUẢN LÝ CƯ DÂN CAO TẦNG (COZY PASTEL #FAF6F0 / #523B31)
  // ==========================================================================
  function injectStylesAndDom() {
    if (document.getElementById('highriseResidentsStyles')) return;

    const style = document.createElement('style');
    style.id = 'highriseResidentsStyles';
    style.textContent = `
      .hr-hud-btn {
        position: fixed;
        top: 58px;
        right: 18px;
        z-index: 23;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 13px;
        border-radius: 999px;
        background: #FFF8EC;
        border: 1.5px solid #523B31;
        color: #523B31;
        font: 800 12.5px/1 'Nunito', sans-serif;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.16);
        cursor: pointer;
        transition: transform 0.14s ease, background 0.14s ease, opacity 0.25s ease;
      }
      .hr-hud-btn:hover { background: #FCEFD5; transform: translateY(-1px); }
      body.hud-hidden .hr-hud-btn {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(-10px);
      }
      .hr-hud-pill {
        padding: 2px 7px;
        border-radius: 999px;
        background: #EBF4E8;
        border: 1.2px solid #523B31;
        color: #3E6639;
        font-size: 11px;
        font-weight: 900;
      }
      .hr-hud-day {
        padding: 2px 6px;
        border-radius: 999px;
        background: #F4ECE0;
        color: #7A6256;
        font-size: 10.5px;
        font-weight: 900;
      }
      .hr-hud-day.weekend { background: #FBE6EA; color: #9E495F; }
      .hr-hud-warn {
        padding: 2px 6px;
        border-radius: 999px;
        background: #FBEFEF;
        border: 1.2px solid #C96868;
        color: #A03D3D;
        font-size: 11px;
        font-weight: 900;
      }
      .hr-hud-warn[hidden] { display: none; }

      .hr-backdrop {
        position: fixed;
        inset: 0;
        z-index: 52;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(82, 59, 49, 0.32);
        backdrop-filter: blur(4px);
        font-family: 'Nunito', -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .hr-backdrop[hidden] { display: none; }

      .hr-modal {
        width: min(740px, 100%);
        max-height: min(88vh, 740px);
        display: flex;
        flex-direction: column;
        background: #FAF6F0;
        border: 2.2px solid #523B31;
        border-radius: 24px;
        box-shadow: 0 12px 0 rgba(82, 59, 49, 0.14), 0 22px 42px rgba(82, 59, 49, 0.22);
        color: #523B31;
        overflow: hidden;
      }
      .hr-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 15px 20px 13px;
        background: linear-gradient(180deg, #F6EBD8 0%, #EFE2CC 100%);
        border-bottom: 1.8px solid #523B31;
      }
      .hr-head h2 { margin: 0; font-size: 18px; font-weight: 900; }
      .hr-head-sub { margin: 3px 0 0; font-size: 12.5px; color: #7C6458; font-weight: 700; }
      .hr-close {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 1.8px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        font: 900 14px/1 'Nunito', sans-serif;
        cursor: pointer;
        flex-shrink: 0;
      }
      .hr-close:hover { background: #F5D0D0; }

      .hr-summary-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        padding: 11px 20px;
        background: #FFFDF9;
        border-bottom: 1.4px solid rgba(82, 59, 49, 0.16);
      }
      .hr-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.3px solid rgba(82, 59, 49, 0.25);
        font-size: 11.5px;
        font-weight: 800;
        color: #523B31;
      }
      .hr-chip.gold { background: #FDF1CE; border-color: #C99D44; color: #755317; }
      .hr-chip.pink { background: #FFF0F3; border-color: #D47B92; color: #9C425B; }
      .hr-chip.sage { background: #EBF4E8; border-color: #7AA973; color: #3D6538; }
      .hr-chip.danger { background: #FBEFEF; border-color: #C96868; color: #963B3B; }

      .hr-tabs {
        display: flex;
        gap: 7px;
        padding: 10px 20px 6px;
      }
      .hr-tab {
        padding: 6px 14px;
        border-radius: 999px;
        border: 1.6px solid rgba(82, 59, 49, 0.28);
        background: #FFFDF9;
        color: #523B31;
        font: 800 12.5px/1.1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .hr-tab.active {
        background: #523B31;
        border-color: #523B31;
        color: #FAF6F0;
      }

      .hr-body {
        flex: 1;
        overflow-y: auto;
        padding: 10px 20px 20px;
      }

      .hr-budget-alert {
        margin-bottom: 13px;
        padding: 12px 14px;
        border-radius: 15px;
        background: #FBEFEF;
        border: 1.8px solid #C96868;
        color: #7D3333;
        font-size: 12.5px;
        line-height: 1.48;
      }
      .hr-budget-btns {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 9px;
      }

      .hr-btn {
        padding: 7px 12px;
        border-radius: 11px;
        border: 1.6px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        font: 800 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        transition: transform 0.1s ease, background 0.12s ease;
      }
      .hr-btn:hover:not(:disabled) { transform: translateY(-1px); background: #F4ECE0; }
      .hr-btn.sage { background: #9DC095; }
      .hr-btn.sage:hover:not(:disabled) { background: #85B07C; color: #FFFDF9; }
      .hr-btn.pink { background: #F8D3DC; }
      .hr-btn.pink:hover:not(:disabled) { background: #F0B6C5; }
      .hr-btn.danger { background: #F3C6C6; }
      .hr-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .hr-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 11px;
      }
      .hr-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        border-radius: 16px;
        background: #FFFDF9;
        border: 1.6px solid rgba(82, 59, 49, 0.26);
      }
      .hr-card.is-locked {
        opacity: 0.72;
        background: #F3EEE9;
      }
      .hr-card-top {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .hr-avatar-canvas {
        border-radius: 12px;
        border: 1.5px solid #523B31;
        background: #FAF6F0;
        flex-shrink: 0;
      }
      .hr-rank {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 21px;
        height: 20px;
        padding: 0 5px;
        border-radius: 7px;
        border: 1.5px solid #523B31;
        font-size: 11px;
        font-weight: 900;
        color: #FFFDF9;
      }
      .hr-rank.D { background: #8A9FAE; }
      .hr-rank.C { background: #74B36A; }
      .hr-rank.B { background: #5A9DD9; }
      .hr-rank.A { background: linear-gradient(135deg, #FBB64C 0%, #F4838E 100%); }

      .hr-status-line {
        padding: 6px 9px;
        border-radius: 10px;
        background: #FAF6F0;
        border: 1px solid rgba(82, 59, 49, 0.14);
        font-size: 12px;
        font-weight: 700;
      }
      .hr-outing-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 14px;
        background: #FFFDF9;
        border: 1.4px dashed rgba(82, 59, 49, 0.3);
        font-size: 12px;
        font-weight: 800;
      }

      .hr-dir-building {
        margin-bottom: 14px;
        padding: 12px;
        border-radius: 16px;
        background: #FFFDF9;
        border: 1.6px solid rgba(82, 59, 49, 0.24);
      }
      .hr-dir-bhead {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 9px;
      }
      .hr-dir-units {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .hr-dir-unit-btn {
        text-align: left;
        padding: 9px 11px;
        border-radius: 13px;
        border: 1.5px solid rgba(82, 59, 49, 0.25);
        background: #FAF6F0;
        color: #523B31;
        cursor: pointer;
        font-family: 'Nunito', sans-serif;
      }
      .hr-dir-unit-btn:hover { background: #F2E7D5; border-color: #523B31; }
      .hr-dir-unit-btn.warn { background: #FFF4F4; border-color: #C96868; }

      @media (max-width: 640px) {
        .hr-grid, .hr-dir-units { grid-template-columns: 1fr; }
        .hr-hud-btn { top: 52px; right: 10px; font-size: 11.5px; padding: 5px 10px; }
      }
    `;
    document.head.appendChild(style);

    // Nút HUD gọn gàng mở danh bạ Cư Dân Cao Tầng
    const hudBtn = document.createElement('button');
    hudBtn.id = 'btnHighriseResidentsHud';
    hudBtn.type = 'button';
    hudBtn.className = 'hr-hud-btn';
    hudBtn.title = 'Quản lý cư dân & sinh hoạt các tòa nhà cao tầng';
    hudBtn.innerHTML = `
      <span>🏢 Cao Tầng</span>
      <span class="hr-hud-day" id="hrHudDay">T2</span>
      <span class="hr-hud-pill" id="hrHudCount">0 khách</span>
      <span class="hr-hud-warn" id="hrHudWarn" hidden>💸 0</span>
    `;
    hudBtn.addEventListener('click', openDirectoryModal);
    document.body.appendChild(hudBtn);

    // Modal chi tiết căn hộ cao tầng (Tuyển chọn / Cặp đôi / Ngân sách 💸)
    const unitModal = document.createElement('div');
    unitModal.id = 'hrUnitModal';
    unitModal.className = 'hr-backdrop';
    unitModal.hidden = true;
    unitModal.setAttribute('role', 'dialog');
    unitModal.setAttribute('aria-modal', 'true');
    unitModal.innerHTML = `<div class="hr-modal" id="hrUnitModalCard"></div>`;
    unitModal.addEventListener('click', (e) => {
      if (e.target === unitModal) closeUnitModal();
    });
    document.body.appendChild(unitModal);

    // Modal tổng quan toàn bộ cư dân các tòa cao tầng
    const dirModal = document.createElement('div');
    dirModal.id = 'hrDirectoryModal';
    dirModal.className = 'hr-backdrop';
    dirModal.hidden = true;
    dirModal.setAttribute('role', 'dialog');
    dirModal.setAttribute('aria-modal', 'true');
    dirModal.innerHTML = `<div class="hr-modal" id="hrDirectoryModalCard"></div>`;
    dirModal.addEventListener('click', (e) => {
      if (e.target === dirModal) closeDirectoryModal();
    });
    document.body.appendChild(dirModal);

    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!unitModal.hidden) closeUnitModal();
        else if (!dirModal.hidden) closeDirectoryModal();
      }
    });
  }

  function updateHudBadge() {
    const countEl = document.getElementById('hrHudCount');
    const warnEl = document.getElementById('hrHudWarn');
    const dayEl = document.getElementById('hrHudDay');
    const hudBtn = document.getElementById('btnHighriseResidentsHud');
    if (!hudBtn) return;

    const buildings = getBuildingsSafe();
    const unlockedBuildings = buildings.filter((b) => b.unlocked);
    hudBtn.hidden = buildings.length === 0;

    let totalTenants = 0;
    let warnCount = 0;
    unlockedBuildings.forEach((b) => {
      (b.units || []).forEach((u) => {
        const st = getUnitBudgetStatus(b.id, u.unitId);
        totalTenants += st.tenantCount;
        if (st.overBudget) warnCount += 1;
      });
    });

    const clock = getGameClock();
    if (dayEl) {
      dayEl.textContent = clock.isWeekend ? `${clock.dayLabel} 🎉` : clock.dayLabel;
      dayEl.classList.toggle('weekend', clock.isWeekend);
    }
    if (countEl) countEl.textContent = `${totalTenants} khách`;
    if (warnEl) {
      warnEl.hidden = warnCount <= 0;
      warnEl.textContent = `💸 ${warnCount}`;
    }
  }

  function openUnitModal(buildingId, unitId, defaultTab = null) {
    const { building, unit } = findUnit(buildingId, unitId);
    if (!building || !unit) return;
    if (!building.unlocked) {
      global.CozyBridge?.toast(`🔒 ${building.name} chưa mở khóa.`, 'peach');
      return;
    }

    const status = getUnitBudgetStatus(buildingId, unitId);
    const tab = defaultTab || (status.hasTenants ? 'overview' : 'recruit');
    runtime.activeModal = { buildingId, unitId, tab };
    closeDirectoryModal();
    renderUnitModal();
    const el = document.getElementById('hrUnitModal');
    if (el) el.hidden = false;
  }

  function closeUnitModal() {
    runtime.activeModal = null;
    const el = document.getElementById('hrUnitModal');
    if (el) el.hidden = true;
  }

  function refreshOpenModal() {
    if (runtime.activeModal) renderUnitModal();
    if (runtime.directoryOpen) renderDirectoryModal();
  }

  function renderUnitModal() {
    if (!runtime.activeModal) return;
    const { buildingId, unitId, tab } = runtime.activeModal;
    const { building, unit } = findUnit(buildingId, unitId);
    const card = document.getElementById('hrUnitModalCard');
    if (!building || !unit || !card) return;

    const status = getUnitBudgetStatus(buildingId, unitId);
    const rule = status.rule || getUnitRule(unit);
    const clock = getGameClock();
    const layout = getLayoutForBuilding(building);
    const transportText = layout.coreType === 'stairs' ? '🪜 Cầu thang bộ gỗ' : '🛗 Thang máy kính';

    card.innerHTML = '';

    // Header
    const head = document.createElement('div');
    head.className = 'hr-head';
    head.innerHTML = `
      <div>
        <h2>🏠 ${unit.roomCode || unit.unitId} · ${building.shortName || building.name}</h2>
        <div class="hr-head-sub">
          Tầng T${unit.floor} · ${rule.label} · ${transportText} · ${clock.dayLabel} ${clock.text}
        </div>
      </div>
      <button class="hr-close" type="button" aria-label="Đóng">✕</button>
    `;
    head.querySelector('.hr-close')?.addEventListener('click', closeUnitModal);
    card.appendChild(head);

    // Thanh tóm tắt tài chính & quy mô
    const sum = document.createElement('div');
    sum.className = 'hr-summary-bar';
    sum.innerHTML = `
      <span class="hr-chip">👥 ${status.tenantCount}/${status.maxTenants} cư dân</span>
      <span class="hr-chip gold">💰 Giá thuê: ${status.listedRent.toLocaleString('vi-VN')} xu/h</span>
      ${status.coupleBuffActive
        ? `<span class="hr-chip pink">💕 Buff Cặp Đôi +${status.coupleBuffPct}% (+${status.coupleBonusCoins} xu/h)</span>`
        : rule.coupleBuffPct > 0
          ? `<span class="hr-chip">💕 Ở đôi 2 người nhận +${rule.coupleBuffPct}% tiền thuê</span>`
          : ''}
      ${rule.allowedRanks.length <= 2
        ? `<span class="hr-chip gold">👑 Chỉ nhận Hạng ${rule.allowedRanks.join(' / ')}</span>`
        : ''}
      ${status.hasTenants
        ? `<span class="hr-chip ${status.overBudget ? 'danger' : 'sage'}">💳 Ngân sách khách: ${status.maxBudget.toLocaleString('vi-VN')} xu/h</span>`
        : ''}
    `;
    card.appendChild(sum);

    // Tabs
    const tabs = document.createElement('div');
    tabs.className = 'hr-tabs';
    const tabDefs = [
      { id: 'overview', label: `Cư dân đang ở (${status.tenantCount}/${status.maxTenants})` },
      { id: 'recruit', label: '🔑 Tuyển cư dân' },
    ];
    if (rule.maxTenants >= 2) {
      tabDefs.push({ id: 'couples', label: '💕 Tuyển nhanh Cặp Đôi (+15%)' });
    }
    tabDefs.forEach((td) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `hr-tab ${tab === td.id ? 'active' : ''}`;
      b.textContent = td.label;
      b.addEventListener('click', () => {
        runtime.activeModal.tab = td.id;
        renderUnitModal();
      });
      tabs.appendChild(b);
    });
    card.appendChild(tabs);

    // Body
    const body = document.createElement('div');
    body.className = 'hr-body';

    // Cảnh báo ví tiền 💸 (luôn hiện ở đầu nếu đang vượt sức chi trả)
    if (status.overBudget) {
      const names = status.tenants.map((p) => p.name).join(' & ');
      const alertEl = document.createElement('div');
      alertEl.className = 'hr-budget-alert';
      alertEl.innerHTML = `
        <div>
          💸 <strong>Cảnh báo ngân sách!</strong> Sau khi nâng cấp nội thất, giá thuê
          <strong>${status.listedRent.toLocaleString('vi-VN')} xu/h</strong> đang vượt quá khả năng chi trả của
          <strong>${names}</strong> (tối đa <strong>${status.maxBudget.toLocaleString('vi-VN')} xu/h</strong>).
          Độ hài lòng đang giảm dần!
        </div>
        <div class="hr-budget-btns">
          <button class="hr-btn sage" data-act="waive" type="button">
            🤝 Giữ khách (Giảm phụ phí về ${status.maxBudget.toLocaleString('vi-VN')} xu/h · +2♥)
          </button>
          <button class="hr-btn danger" data-act="evictAll" type="button">
            💐 Mời trả phòng lịch sự để tuyển khách giàu hơn
          </button>
        </div>
      `;
      alertEl.querySelector('[data-act="waive"]')?.addEventListener('click', () => waiveExtraFees(buildingId, unitId));
      alertEl.querySelector('[data-act="evictAll"]')?.addEventListener('click', () => {
        evictTenant(buildingId, unitId);
        if (runtime.activeModal) runtime.activeModal.tab = 'recruit';
        renderUnitModal();
      });
      body.appendChild(alertEl);
    } else if (status.waiverActive) {
      const note = document.createElement('div');
      note.className = 'hr-status-line';
      note.style.marginBottom = '11px';
      note.style.background = '#EBF4E8';
      note.style.color = '#3A6336';
      note.textContent = `✓ Đang áp dụng ưu đãi giữ khách: ${status.effectiveRent.toLocaleString('vi-VN')} xu/h (niêm yết ${status.listedRent.toLocaleString('vi-VN')} xu/h)`;
      body.appendChild(note);
    }

    if (tab === 'overview') {
      renderOverviewTab(body, building, unit, status);
    } else if (tab === 'couples') {
      renderCouplesTab(body, building, unit, status);
    } else {
      renderRecruitTab(body, building, unit, status);
    }

    card.appendChild(body);
  }

  function renderOverviewTab(body, building, unit, status) {
    if (!status.hasTenants) {
      const empty = document.createElement('div');
      empty.className = 'hr-card';
      empty.style.textAlign = 'center';
      empty.style.padding = '22px';
      empty.innerHTML = `
        <div style="font-size:14px;font-weight:900;">🔑 Căn hộ ${unit.roomCode} đang trống</div>
        <div style="font-size:12.5px;color:#7C6458;">
          ${status.rule.maxTenants >= 2
            ? 'Hãy tuyển cư dân lẻ hoặc đón trọn 1 cặp đôi để nhận thêm +15% tiền thuê!'
            : 'Hãy chọn ứng viên phù hợp với ngân sách căn hộ này.'}
        </div>
        <div style="display:flex;justify-content:center;gap:8px;margin-top:6px;flex-wrap:wrap;">
          <button class="hr-btn sage" data-go="recruit" type="button">🔑 Mở danh sách ứng viên</button>
          ${status.rule.maxTenants >= 2 ? '<button class="hr-btn pink" data-go="couples" type="button">💕 Tuyển Cặp Đôi (+15%)</button>' : ''}
        </div>
      `;
      empty.querySelector('[data-go="recruit"]')?.addEventListener('click', () => {
        runtime.activeModal.tab = 'recruit';
        renderUnitModal();
      });
      empty.querySelector('[data-go="couples"]')?.addEventListener('click', () => {
        runtime.activeModal.tab = 'couples';
        renderUnitModal();
      });
      body.appendChild(empty);
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'hr-grid';
    const unitKey = makeUnitKey(building.id, unit.unitId);

    status.tenants.forEach((p) => {
      const actor = runtime.actors.get(`${unitKey}::${p.spriteId}`);
      const c = document.createElement('div');
      c.className = 'hr-card';

      const top = document.createElement('div');
      top.className = 'hr-card-top';
      top.appendChild(renderPortraitCanvas(p.spriteId, 46));
      const meta = document.createElement('div');
      meta.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-weight:900;font-size:14px;">
          <span>${p.name}</span>
          <span class="hr-rank ${p.rank}">${p.rank}</span>
        </div>
        <div style="font-size:12px;color:#7D6458;font-weight:700;">
          ${p.jobIcon || ''} ${p.job} · Tối đa ${p.maxBudgetPerHour.toLocaleString('vi-VN')} xu/h
        </div>
      `;
      top.appendChild(meta);

      const act = document.createElement('div');
      act.className = 'hr-status-line';
      act.textContent = `${actor?.icon || '✨'} ${actor?.activityLabel || 'Đang sinh hoạt trong căn hộ'}`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hr-btn danger';
      btn.textContent = `💐 Mời ${p.name} trả phòng lịch sự`;
      btn.addEventListener('click', () => evictTenant(building.id, unit.unitId, p.spriteId));

      c.append(top, act, btn);
      grid.appendChild(c);
    });
    body.appendChild(grid);

    // Nếu Căn hộ đôi mới có 1/2 người -> gợi ý thêm bạn cùng phòng nhận +15%
    if (status.tenantCount < status.maxTenants) {
      const addHint = document.createElement('div');
      addHint.className = 'hr-outing-bar';
      addHint.style.background = '#FFF0F3';
      addHint.style.borderColor = '#D47B92';
      addHint.innerHTML = `
        <span>💕 Còn trống 1 suất! Ghép thêm 1 cư dân để kích hoạt Buff Cặp Đôi +15% tiền thuê</span>
        <button class="hr-btn pink" type="button">+ Thêm người thứ 2</button>
      `;
      addHint.querySelector('button')?.addEventListener('click', () => {
        runtime.activeModal.tab = 'recruit';
        renderUnitModal();
      });
      body.appendChild(addHint);
    }

    // Thanh gọi cư dân xuống Sảnh T0 ra đường phố & tiện ích ngay lập tức
    const outing = document.createElement('div');
    outing.className = 'hr-outing-bar';
    outing.innerHTML = `
      <span>🚶 Mời xuống Sảnh T0 ra phố:</span>
      <button class="hr-btn" data-am="restaurant" type="button">🍜 Quán Ăn</button>
      <button class="hr-btn" data-am="supermarket" type="button">🛒 Siêu Thị</button>
      <button class="hr-btn" data-am="gym" type="button">🏋️ Phòng Gym</button>
    `;
    outing.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        sendUnitToAmenity(building.id, unit.unitId, b.dataset.am);
        closeUnitModal();
      });
    });
    body.appendChild(outing);
  }

  function renderRecruitTab(body, building, unit, status) {
    const rule = status.rule || getUnitRule(unit);
    const occupied = getAllOccupiedHighriseIds();
    const currentSet = new Set(status.tenantIds || []);
    const isFull = status.tenantCount >= status.maxTenants;

    const profiles = [...getAllHireableProfiles()].sort((a, b) => {
      const aOk = isRankAllowedForUnit(a, unit) ? 1 : 0;
      const bOk = isRankAllowedForUnit(b, unit) ? 1 : 0;
      if (aOk !== bOk) return bOk - aOk;
      return b.maxBudgetPerHour - a.maxBudgetPerHour;
    });

    const grid = document.createElement('div');
    grid.className = 'hr-grid';

    profiles.forEach((p) => {
      const rankOk = isRankAllowedForUnit(p, unit);
      const inThisRoom = currentSet.has(p.spriteId);
      const inOtherRoom = !inThisRoom && occupied.has(p.spriteId);
      const projectedBudget = status.maxBudget + p.maxBudgetPerHour;
      const canAfford = projectedBudget >= status.rawRent;

      const card = document.createElement('div');
      card.className = `hr-card ${!rankOk ? 'is-locked' : ''}`;

      const top = document.createElement('div');
      top.className = 'hr-card-top';
      top.appendChild(renderPortraitCanvas(p.spriteId, 44));
      const meta = document.createElement('div');
      meta.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-weight:900;font-size:13.5px;">
          <span>${p.name}</span>
          <span class="hr-rank ${p.rank}">${p.rank}</span>
        </div>
        <div style="font-size:11.5px;color:#7D6458;font-weight:700;">${p.jobIcon || ''} ${p.job}</div>
      `;
      top.appendChild(meta);

      const tags = document.createElement('div');
      tags.style.display = 'flex';
      tags.style.flexWrap = 'wrap';
      tags.style.gap = '5px';
      tags.innerHTML = `
        <span class="hr-chip ${canAfford ? 'gold' : 'danger'}">💳 ${p.maxBudgetPerHour.toLocaleString('vi-VN')} xu/h</span>
        ${!rankOk
          ? `<span class="hr-chip danger">🔒 Cần Hạng ${rule.allowedRanks.join(' / ')}</span>`
          : inThisRoom
            ? '<span class="hr-chip sage">✓ Đang ở phòng này</span>'
            : inOtherRoom
              ? '<span class="hr-chip">🏢 Đang ở căn khác</span>'
              : '<span class="hr-chip sage">✓ Sẵn sàng dọn vào</span>'}
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hr-btn sage';
      btn.disabled = !rankOk || inThisRoom || isFull;
      btn.textContent = !rankOk
        ? `Chỉ nhận Hạng ${rule.allowedRanks.join(' / ')}`
        : inThisRoom
          ? 'Đang cư trú tại đây'
          : isFull
            ? `Phòng đã đủ ${status.maxTenants}/${status.maxTenants}`
            : inOtherRoom
              ? `Chuyển ${p.name} sang ${unit.roomCode}`
              : `Ký hợp đồng đón ${p.name}`;
      btn.addEventListener('click', () => hireTenant(building.id, unit.unitId, p.spriteId));

      card.append(top, tags, btn);
      grid.appendChild(card);
    });

    body.appendChild(grid);
  }

  function renderCouplesTab(body, building, unit, status) {
    const rule = status.rule || getUnitRule(unit);
    const grid = document.createElement('div');
    grid.className = 'hr-grid';

    COUPLE_PRESETS.forEach((cp) => {
      const pA = getProfile(cp.members[0]);
      const pB = getProfile(cp.members[1]);
      if (!pA || !pB) return;

      const rankOk = isRankAllowedForUnit(pA, unit) && isRankAllowedForUnit(pB, unit);
      const totalBudget = pA.maxBudgetPerHour + pB.maxBudgetPerHour;
      const buffedRent = Math.round(status.rawRent * (1 + (rule.coupleBuffPct || 15) / 100));
      const canAfford = totalBudget >= buffedRent;

      const card = document.createElement('div');
      card.className = `hr-card ${!rankOk ? 'is-locked' : ''}`;

      const top = document.createElement('div');
      top.className = 'hr-card-top';
      top.appendChild(renderPortraitCanvas(pA.spriteId, 38));
      top.appendChild(renderPortraitCanvas(pB.spriteId, 38));

      const title = document.createElement('div');
      title.innerHTML = `
        <div style="font-weight:900;font-size:13.5px;">💕 ${cp.title}</div>
        <div style="font-size:11.5px;color:#7D6458;font-weight:700;">
          ${pA.name} (${pA.rank}) & ${pB.name} (${pB.rank})
        </div>
      `;
      top.appendChild(title);

      const note = document.createElement('div');
      note.style.fontSize = '12px';
      note.style.color = '#6E5A4F';
      note.textContent = cp.note;

      const chips = document.createElement('div');
      chips.style.display = 'flex';
      chips.style.flexWrap = 'wrap';
      chips.style.gap = '5px';
      chips.innerHTML = `
        <span class="hr-chip pink">💕 +15% Tiền thuê (${buffedRent.toLocaleString('vi-VN')} xu/h)</span>
        <span class="hr-chip ${canAfford ? 'gold' : 'danger'}">💳 Tổng ngân sách: ${totalBudget.toLocaleString('vi-VN')} xu/h</span>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hr-btn pink';
      btn.disabled = !rankOk;
      btn.textContent = rankOk
        ? `💕 Đón cặp đôi vào ${unit.roomCode}`
        : `🔒 Cần cả 2 đạt Hạng ${rule.allowedRanks.join(' / ')}`;
      btn.addEventListener('click', () => {
        const res = hireCouple(building.id, unit.unitId, pA.spriteId, pB.spriteId);
        if (res.ok && runtime.activeModal) {
          runtime.activeModal.tab = 'overview';
          renderUnitModal();
        }
      });

      card.append(top, note, chips, btn);
      grid.appendChild(card);
    });

    body.appendChild(grid);
  }

  // --------------------------------------------------------------------------
  // MODAL DANH BẠ TỔNG QUAN CÁC TÒA NHÀ CAO TẦNG
  // --------------------------------------------------------------------------
  function openDirectoryModal() {
    runtime.directoryOpen = true;
    closeUnitModal();
    renderDirectoryModal();
    const el = document.getElementById('hrDirectoryModal');
    if (el) el.hidden = false;
  }

  function closeDirectoryModal() {
    runtime.directoryOpen = false;
    const el = document.getElementById('hrDirectoryModal');
    if (el) el.hidden = true;
  }

  function renderDirectoryModal() {
    const card = document.getElementById('hrDirectoryModalCard');
    if (!card) return;
    const buildings = getBuildingsSafe();
    const clock = getGameClock();

    card.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'hr-head';
    head.innerHTML = `
      <div>
        <h2>🏢 Quản Lý Cư Dân Tòa Nhà Cao Tầng</h2>
        <div class="hr-head-sub">
          ${clock.icon} ${clock.dayLabel} · ${clock.text} (${clock.period})
          ${clock.isWeekend ? ' · 🎉 Cuối tuần cư dân hay xuống phố vui chơi' : clock.isLunch ? ' · 🍜 Giờ ăn trưa' : clock.isDinner ? ' · 🍽️ Giờ ăn tối' : ''}
        </div>
      </div>
      <button class="hr-close" type="button" aria-label="Đóng">✕</button>
    `;
    head.querySelector('.hr-close')?.addEventListener('click', closeDirectoryModal);
    card.appendChild(head);

    const body = document.createElement('div');
    body.className = 'hr-body';

    if (!buildings.length) {
      body.innerHTML = `<div class="hr-status-line" style="text-align:center;padding:22px;">Chưa phát hiện dữ liệu tòa nhà cao tầng từ HighriseCore.</div>`;
      card.appendChild(body);
      return;
    }

    buildings.forEach((b) => {
      const box = document.createElement('div');
      box.className = 'hr-dir-building';
      const layout = getLayoutForBuilding(b);
      const trans = layout.coreType === 'stairs' ? '🪜 Cầu thang bộ gỗ' : '🛗 Thang máy kính';
      const rule = UNIT_RULES[b.unitType] || UNIT_RULES.single_studio;

      box.innerHTML = `
        <div class="hr-dir-bhead">
          <div>
            <div style="font-size:15px;font-weight:900;">${b.unlocked ? '🏢' : '🔒'} ${b.name}</div>
            <div style="font-size:12px;color:#7C6458;font-weight:700;">${rule.shortLabel} · ${trans} · ${b.currentTotalFloors || 3} tầng</div>
          </div>
          <span class="hr-chip ${b.unlocked ? 'sage' : ''}">${b.unlocked ? 'Đang hoạt động' : 'Chưa mở khóa'}</span>
        </div>
      `;

      if (b.unlocked && Array.isArray(b.units)) {
        const uGrid = document.createElement('div');
        uGrid.className = 'hr-dir-units';

        b.units.forEach((u) => {
          const st = getUnitBudgetStatus(b.id, u.unitId);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `hr-dir-unit-btn ${st.overBudget ? 'warn' : ''}`;
          const tenantText = st.hasTenants
            ? st.tenants.map((p) => `${p.name} (${p.rank})`).join(' & ')
            : '🔑 Đang trống — bấm để tuyển khách';
          btn.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-weight:900;font-size:13px;">
              <span>${u.roomCode || u.unitId} (T${u.floor})</span>
              <span>
                ${st.overBudget ? '💸 ' : ''}${st.coupleBuffActive ? '💕+15% ' : ''}${st.hasTenants ? `${st.effectiveRent.toLocaleString('vi-VN')} xu/h` : ''}
              </span>
            </div>
            <div style="font-size:11.5px;color:#7A6357;font-weight:700;margin-top:3px;">${tenantText}</div>
          `;
          btn.addEventListener('click', () => openUnitModal(b.id, u.unitId));
          uGrid.appendChild(btn);
        });

        box.appendChild(uGrid);
      }

      body.appendChild(box);
    });

    card.appendChild(body);
  }

  // ==========================================================================
  // 9. CLICK TƯƠNG TÁC TRỰC TIẾP TRÊN CANVAS (KHÔNG CHẶN KÉO CAMERA / ZOOM)
  // ==========================================================================
  function bindCanvasClickInteraction() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._highriseResClickBound) return;
    canvas._highriseResClickBound = true;

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      runtime.pointerDown = { x: e.clientX, y: e.clientY, ts: performance.now() };
    }, { passive: true });

    canvas.addEventListener('pointerup', (e) => {
      if (!runtime.pointerDown) return;
      const dist = Math.hypot(e.clientX - runtime.pointerDown.x, e.clientY - runtime.pointerDown.y);
      const elapsed = performance.now() - runtime.pointerDown.ts;
      runtime.pointerDown = null;

      // Chỉ xử lý click ngắn, bỏ qua kéo pan camera
      if (dist > 7 || elapsed > 450) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;
      if (!global.TownEngine || typeof global.TownEngine.screenToWorld !== 'function') return;

      const w = global.TownEngine.screenToWorld(e.clientX, e.clientY);

      // 1. Ưu tiên click vào bong bóng ví tiền 💸
      for (let i = runtime.walletBubbles.length - 1; i >= 0; i -= 1) {
        const wb = runtime.walletBubbles[i];
        if (w.x >= wb.x && w.x <= wb.x + wb.w && w.y >= wb.y && w.y <= wb.y + wb.h) {
          openUnitModal(wb.buildingId, wb.unitId, 'overview');
          return;
        }
      }

      // 2. Click vào chính cư dân cao tầng (trong tòa nhà hoặc ngoài phố)
      for (let i = runtime.actorHitboxes.length - 1; i >= 0; i -= 1) {
        const hb = runtime.actorHitboxes[i];
        if (w.x >= hb.x && w.x <= hb.x + hb.w && w.y >= hb.y && w.y <= hb.y + hb.h) {
          openUnitModal(hb.buildingId, hb.unitId, 'overview');
          return;
        }
      }

      // 3. Click vào căn hộ thông qua HighriseRender.hitTest
      const hit = global.HighriseRender?.hitTest?.(w.x, w.y);
      if (hit && hit.zone === 'unit' && hit.buildingId && hit.unitId) {
        openUnitModal(hit.buildingId, hit.unitId);
      }
    }, { passive: true });
  }

  function hookModalCheck() {
    if (!global.CozyBridge || typeof global.CozyBridge.isAnyModalOpen !== 'function') return;
    if (global.CozyBridge._highriseResModalHooked) return;
    const prev = global.CozyBridge.isAnyModalOpen.bind(global.CozyBridge);
    global.CozyBridge._highriseResModalHooked = true;
    global.CozyBridge.isAnyModalOpen = function () {
      const m1 = document.getElementById('hrUnitModal');
      const m2 = document.getElementById('hrDirectoryModal');
      if ((m1 && !m1.hidden) || (m2 && !m2.hidden)) return true;
      return prev();
    };
  }

  // ==========================================================================
  // 10. VÒNG LẶP CẬP NHẬT & ĐĂNG KÝ AN TOÀN VÀO window.TownEngine
  // ==========================================================================
  function tick(ts) {
    if (!runtime.lastTs) runtime.lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - runtime.lastTs) / 1000));
    runtime.lastTs = ts;
    runtime.animTime += dt;

    // Đảm bảo không bao giờ kẹt stash nếu khung hình bị bỏ qua
    if (runtime.stashedTenants.size > 0) restoreStaticTenantsAfterBuildingRender();

    updateActors(dt);
    requestAnimationFrame(tick);
  }

  function registerWithTownEngine() {
    if (runtime.registered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerDrawables !== 'function') return false;

    engine.registerDrawables(collectHighriseResidentDrawables);
    bindCanvasClickInteraction();
    runtime.registered = true;
    return true;
  }

  function bootstrap() {
    injectStylesAndDom();
    hookModalCheck();
    updateHudBadge();

    if (!registerWithTownEngine()) {
      let tries = 0;
      const timer = global.setInterval(() => {
        tries += 1;
        hookModalCheck();
        if (registerWithTownEngine() || tries >= 100) {
          global.clearInterval(timer);
        }
      }, 100);
    }

    requestAnimationFrame(tick);
  }

  // ==========================================================================
  // 11. XUẤT PUBLIC API: window.HighriseResidents
  // ==========================================================================
  const HighriseResidents = {
    UNIT_RULES: JSON.parse(JSON.stringify(UNIT_RULES)),
    COUPLE_PRESETS: JSON.parse(JSON.stringify(COUPLE_PRESETS)),
    getUnitRule,
    getUnitTenants: (buildingId, unitId) => getUnitTenantIds(buildingId, unitId).map(getProfile).filter(Boolean),
    getUnitBudgetStatus,
    hireTenant,
    hireCouple,
    evictTenant,
    waiveExtraFees,
    sendUnitToAmenity,
    openUnitModal,
    closeUnitModal,
    openDirectoryModal,
    closeDirectoryModal,
    getActors: () => Array.from(runtime.actors.values()),
    getElevators: () => {
      const out = {};
      runtime.elevators.forEach((v, k) => {
        out[k] = {
          currentFloor: v.currentFloor,
          targetFloor: v.targetFloor,
          state: v.state,
          passengers: [...v.passengers],
          waitingCount: v.waitingQueue.length,
        };
      });
      return out;
    },
    getClock: getGameClock,
    setDayOfWeek: (dayIndex) => {
      hrData.dayOfWeek = ((Number(dayIndex) || 0) % 7 + 7) % 7;
      saveState();
      updateHudBadge();
    },
    isRegistered: () => runtime.registered,
    refresh: () => {
      ensureAllActors();
      updateHudBadge();
      refreshOpenModal();
    },
  };

  global.HighriseResidents = HighriseResidents;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
