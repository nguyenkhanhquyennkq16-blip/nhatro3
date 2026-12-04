/**
 * ============================================================================
 * COZY APARTMENT — BUILDING, GROUND FLOOR, FURNITURE & LANDLORD ENGINE (building.js)
 * ============================================================================
 * Kiến trúc module độc lập, tương thích trực tiếp với:
 *   - sprites.js   (window.ChibiSprites)
 *   - srs.js       (window.SRS, window.CozyBridge, window.IdleEarnings)
 *   - index.html & style.css (chỉ thêm 1 thẻ <script src="building.js"></script>)
 *
 * Bảo toàn 100% các khóa localStorage cũ (cozy_apt_vocab_v1, cozy_apt_state_v1, lastOnlineTime).
 * Dữ liệu riêng của tòa nhà được lưu tách biệt tại khóa: cozy_apt_building_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. BUILDING_CONFIG — GOM TOÀN BỘ THÔNG SỐ CÂN BẰNG GAME TẠI ĐÂY
  // ==========================================================================
  const BUILDING_CONFIG = {
    storageKey: 'cozy_apt_building_v1',

    // Hình học & bảng màu Cozy Pastel đồng bộ với sprites.js & style.css
    palette: {
      skyTop: '#F8F1E7',
      skyBottom: '#FAF6F0',
      groundGrass: '#DCE9D5',
      sidewalk: '#EFE6DA',
      wallOuter: '#F4E8D8',
      wallShadow: '#E5D5C1',
      roofMain: '#D9A79C',
      roofTrim: '#FFFDF9',
      elevatorBg: '#EFE5D6',
      elevatorCar: '#E5C69E',
      outline: '#5C4B43',
      sage: '#9DC095',
      sageSoft: '#EBF4E8',
      peach: '#F3C6C6',
      peachSoft: '#FBEFEF',
      butter: '#F6DF9B',
      milk: '#FFFDF9',
      muted: '#8B776D',
    },

    layout: {
      buildingWidth: 920,
      elevatorWidth: 76,
      floorHeight: 176,
      balconyWidth: 64,
      groundY: 0, // Cao độ mặt đất tầng T0 (các tầng trên đi theo chiều âm Y)
      minZoom: 0.52,
      maxZoom: 1.65,
      defaultZoom: 0.92,
      landlordSpeed: 230, // px / giây
      elevatorSpeed: 240, // px / giây
    },

    // Chu kỳ sinh tiền thuê & bưu kiện
    economy: {
      rentCycleSeconds: 22,       // Mỗi 22 giây phòng sinh 1 lượt tiền thuê chờ thu
      maxRentStacks: 4,           // Tối đa cộng dồn 4 lượt tiền thuê trên mỗi phòng
      parcelCycleSeconds: 32,     // Trạm Chuyển Phát Nhanh sinh bưu kiện định kỳ
      maxParcels: 3,              // Tối đa 3 bưu kiện chờ thu cùng lúc
      parcelBaseReward: 22,       // Xu thưởng cơ bản mỗi bưu kiện (tăng theo cấp Trạm)
      parcelHeartBonus: 1,        // +Tim hài lòng khi giao/nhận bưu kiện
      baseRoomRent: 16,           // Tiền thuê cơ bản mỗi lượt của phòng Lv.1
      roomFloorMultiplier: 0.22,  // Tầng càng cao tiền thuê cơ bản càng nhỉnh (+22%/tầng)
      srsMasteredReps: 2,         // Ngưỡng "SRS Cấp 2+" (từ ôn đạt reps >= 2 trong srs.js)
    },

    // 4 khu dịch vụ khép kín ở Tầng Trệt (T0)
    // Nâng cấp qua bài thi từ vựng ngắn (vocabCount câu) + Xu
    facilities: [
      {
        id: 'reception',
        name: 'Quầy Lễ Tân',
        shortName: 'Lễ Tân',
        slot: 0, // Trái ngoài
        icon: '🛎️',
        desc: 'Đón khách thuê và cộng thưởng tiền thuê toàn khu trọ.',
        maxLevel: 3,
        upgradeCosts: [0, 95, 240],
        vocabCounts: [0, 2, 2],
        heartBonus: [0, 6, 12],
        passiveCoinsPerMin: [1, 3, 6],
        rentBoostPct: [0, 8, 18],
        wallColor: '#FBF4E9',
        accentColor: '#A9CEB8',
      },
      {
        id: 'laundry',
        name: 'Tiệm Giặt Ủi Tự Động',
        shortName: 'Giặt Ủi',
        slot: 1, // Trái trong
        icon: '🫧',
        desc: 'Máy giặt xoay êm ái, tăng điểm hài lòng và nguồn thu đều.',
        maxLevel: 3,
        upgradeCosts: [0, 110, 270],
        vocabCounts: [0, 2, 2],
        heartBonus: [0, 8, 14],
        passiveCoinsPerMin: [2, 5, 9],
        rentBoostPct: [0, 4, 10],
        wallColor: '#F1F7F8',
        accentColor: '#A5C7DC',
      },
      {
        id: 'cafe',
        name: 'Quán Ăn & Cà Phê Nhỏ',
        shortName: 'Cà Phê',
        slot: 2, // Phải trong
        icon: '☕',
        desc: 'Bếp tỏa khói ấm & bánh nướng thơm, thu nhập thụ động cao.',
        maxLevel: 3,
        upgradeCosts: [0, 130, 310],
        vocabCounts: [0, 2, 2],
        heartBonus: [0, 9, 15],
        passiveCoinsPerMin: [3, 7, 13],
        rentBoostPct: [0, 5, 12],
        wallColor: '#FCF2EA',
        accentColor: '#EAA892',
      },
      {
        id: 'courier',
        name: 'Trạm Chuyển Phát Nhanh',
        shortName: 'Bưu Kiện',
        slot: 3, // Phải ngoài
        icon: '📦',
        desc: 'Sinh bưu kiện thưởng để Chủ nhà đi tới chạm thu trực tiếp.',
        maxLevel: 3,
        upgradeCosts: [0, 120, 280],
        vocabCounts: [0, 2, 2],
        heartBonus: [0, 6, 12],
        passiveCoinsPerMin: [2, 4, 8],
        rentBoostPct: [0, 3, 8],
        wallColor: '#F7F3EA',
        accentColor: '#DFB985',
      },
    ],

    // 5 nhóm nội thất trong mỗi căn hộ — mỗi món 3 cấp hình vẽ khác hẳn nhau (Lv.1 -> Lv.3)
    furnitureTypes: [
      {
        id: 'bed',
        name: 'Giường ngủ',
        icon: '🛏️',
        maxLevel: 3,
        upgradeCosts: [0, 55, 145],
        rentBonus: [4, 11, 22],
        heartBonus: [0, 3, 6],
        levelNames: ['Đệm gỗ mộc', 'Giường pastel ấm', 'Giường màn canopy'],
      },
      {
        id: 'kitchen',
        name: 'Góc bếp',
        icon: '🍳',
        maxLevel: 3,
        upgradeCosts: [0, 60, 155],
        rentBonus: [4, 12, 24],
        heartBonus: [0, 3, 6],
        levelNames: ['Kệ bếp mini', 'Tủ bếp hơi ấm', 'Đảo bếp & lò nướng'],
      },
      {
        id: 'study',
        name: 'Bàn học & Giá sách',
        icon: '📚',
        maxLevel: 3,
        upgradeCosts: [0, 50, 135],
        rentBonus: [3, 10, 20],
        heartBonus: [0, 4, 7],
        levelNames: ['Bàn gỗ đơn sơ', 'Bàn đèn & kệ sách', 'Góc học tập tủ cao'],
      },
      {
        id: 'bath',
        name: 'Phòng tắm',
        icon: '🛁',
        maxLevel: 3,
        upgradeCosts: [0, 65, 165],
        rentBonus: [4, 12, 24],
        heartBonus: [0, 4, 7],
        levelNames: ['Vòi sen rèm mỏng', 'Bồn tắm sứ tròn', 'Bồn tắm bọt cổ điển'],
      },
      {
        id: 'balcony',
        name: 'Ban công cây cảnh',
        icon: '🪴',
        maxLevel: 3,
        upgradeCosts: [0, 50, 140],
        rentBonus: [3, 10, 21],
        heartBonus: [0, 5, 9],
        levelNames: ['Chậu xương rồng nhỏ', 'Vườn hoa & đèn dây', 'Ban công trà chiều'],
      },
    ],

    // Danh sách cấu hình từng tầng căn hộ (T1 -> T6, và hàm sinh động cho T7+)
    // Yêu cầu lên cấp tòa nhà: Xu + Điểm hài lòng + Số từ đạt SRS Cấp 2+
    floors: [
      {
        floor: 1,
        code: 'T1',
        title: 'Tầng 1 · Góc Nắng Sớm',
        wallpapers: ['#FBF4EC', '#F4F8F2'],
        tenants: ['artist', 'student'],
        unlockReq: { coins: 0, hearts: 0, srsLv2: 0 },
      },
      {
        floor: 2,
        code: 'T2',
        title: 'Tầng 2 · Hiên Trà Chiều',
        wallpapers: ['#FCF2F1', '#F2F5FA'],
        tenants: ['developer', 'lady'],
        unlockReq: { coins: 220, hearts: 95, srsLv2: 2 },
      },
      {
        floor: 3,
        code: 'T3',
        title: 'Tầng 3 · Giai Điệu Êm',
        wallpapers: ['#FAF5E8', '#F4F0FA'],
        tenants: ['musician', 'idol'],
        unlockReq: { coins: 480, hearts: 120, srsLv2: 4 },
      },
      {
        floor: 4,
        code: 'T4',
        title: 'Tầng 4 · Mùi Bánh Mới',
        wallpapers: ['#FBF3EA', '#EFF7F2'],
        tenants: ['baker', 'grandma'],
        unlockReq: { coins: 820, hearts: 150, srsLv2: 6 },
      },
      {
        floor: 5,
        code: 'T5',
        title: 'Tầng 5 · Phố Nhỏ An Yên',
        wallpapers: ['#F3F6FA', '#FDF3EE'],
        tenants: ['handyman', 'cozyguy'],
        unlockReq: { coins: 1250, hearts: 185, srsLv2: 8 },
      },
      {
        floor: 6,
        code: 'T6',
        title: 'Tầng 6 · Gác Mây Pastel',
        wallpapers: ['#F7F2FA', '#F5F9F0'],
        tenants: ['manager', 'artist'],
        unlockReq: { coins: 1800, hearts: 225, srsLv2: 10 },
      },
    ],

    // Sinh cấu hình tự động cho tầng T7, T8, T9... (T6+)
    getFloorMeta(floorNum) {
      const preset = this.floors.find((f) => f.floor === floorNum);
      if (preset) return preset;
      const palettePairs = [
        ['#FBF4EC', '#F1F7F4'],
        ['#FCF2F3', '#F3F5FB'],
        ['#FAF6E9', '#F5F1FA'],
      ];
      const pool = ['artist', 'lady', 'student', 'idol', 'grandma', 'developer', 'musician', 'baker', 'handyman', 'manager', 'cozyguy'];
      const pair = palettePairs[(floorNum - 1) % palettePairs.length];
      const extra = floorNum - 6;
      return {
        floor: floorNum,
        code: `T${floorNum}`,
        title: `Tầng ${floorNum} · Vườn Mây #${extra}`,
        wallpapers: pair,
        tenants: [
          pool[(floorNum * 2) % pool.length],
          pool[(floorNum * 2 + 3) % pool.length],
        ],
        unlockReq: {
          coins: 1800 + extra * 750,
          hearts: 225 + extra * 45,
          srsLv2: 10 + extra * 2,
        },
      };
    },
  };

  // ==========================================================================
  // 2. QUẢN LÝ TRẠNG THÁI TÒA NHÀ (LƯU ĐỘC LẬP TẠI cozy_apt_building_v1)
  // ==========================================================================
  function createDefaultRoom(floorNum, sideIndex) {
    const meta = BUILDING_CONFIG.getFloorMeta(floorNum);
    const roomNum = floorNum * 100 + (sideIndex + 1);
    return {
      id: `P.${roomNum}`,
      floor: floorNum,
      side: sideIndex, // 0 = trái, 1 = phải
      tenantId: meta.tenants[sideIndex] || 'artist',
      wallpaper: meta.wallpapers[sideIndex] || '#FBF4EC',
      furniture: {
        bed: 1,
        kitchen: 1,
        study: 1,
        bath: 1,
        balcony: 1,
      },
      rentTimer: 6 + sideIndex * 5,
      pendingRent: 18, // Có sẵn một ít tiền thuê để trải nghiệm ngay khi mở game
      pendingStacks: 1,
    };
  }

  function createDefaultState() {
    const facilities = {};
    for (const f of BUILDING_CONFIG.facilities) {
      facilities[f.id] = { level: 1 };
    }
    return {
      unlockedFloors: 1, // Bắt đầu với T0 + T1 (P.101, P.102)
      facilities,
      rooms: [createDefaultRoom(1, 0), createDefaultRoom(1, 1)],
      parcels: [
        { id: 'parcel_init', offsetX: 0, reward: BUILDING_CONFIG.economy.parcelBaseReward },
      ],
      parcelTimer: 10,
    };
  }

  function loadBuildingState() {
    try {
      const raw = localStorage.getItem(BUILDING_CONFIG.storageKey);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.rooms) || !parsed.facilities) {
        return createDefaultState();
      }
      // Bảo đảm đủ 4 tiện ích & đủ 5 món nội thất cho mọi phòng
      for (const f of BUILDING_CONFIG.facilities) {
        if (!parsed.facilities[f.id]) parsed.facilities[f.id] = { level: 1 };
      }
      for (const r of parsed.rooms) {
        if (!r.furniture) r.furniture = {};
        for (const ft of BUILDING_CONFIG.furnitureTypes) {
          if (!Number.isFinite(r.furniture[ft.id])) r.furniture[ft.id] = 1;
        }
        if (!Number.isFinite(r.pendingRent)) r.pendingRent = 0;
        if (!Number.isFinite(r.pendingStacks)) r.pendingStacks = 0;
        if (!Number.isFinite(r.rentTimer)) r.rentTimer = 0;
      }
      if (!Array.isArray(parsed.parcels)) parsed.parcels = [];
      if (!Number.isFinite(parsed.unlockedFloors) || parsed.unlockedFloors < 1) {
        parsed.unlockedFloors = 1;
      }
      return parsed;
    } catch {
      return createDefaultState();
    }
  }

  let state = loadBuildingState();

  function saveBuildingState() {
    try {
      localStorage.setItem(BUILDING_CONFIG.storageKey, JSON.stringify(state));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. TÍNH TOÁN KINH TẾ, TIỀN THUÊ & TIẾN ĐỘ SRS CẤP 2+
  // ==========================================================================
  function getSrsLv2Count() {
    if (!global.SRS || typeof global.SRS.getAllWords !== 'function') return 0;
    const minReps = BUILDING_CONFIG.economy.srsMasteredReps;
    return global.SRS.getAllWords().filter((w) => (w.reps || 0) >= minReps).length;
  }

  function getTotalRentBoostMultiplier() {
    let pct = 0;
    for (const f of BUILDING_CONFIG.facilities) {
      const lv = Math.min(f.maxLevel, Math.max(1, state.facilities[f.id]?.level || 1));
      pct += f.rentBoostPct[lv - 1] || 0;
    }
    return 1 + pct / 100;
  }

  function getRoomRentPerCycle(room) {
    const floorMult = 1 + (room.floor - 1) * BUILDING_CONFIG.economy.roomFloorMultiplier;
    let sum = BUILDING_CONFIG.economy.baseRoomRent * floorMult;
    for (const ft of BUILDING_CONFIG.furnitureTypes) {
      const lv = Math.min(ft.maxLevel, Math.max(1, room.furniture[ft.id] || 1));
      sum += ft.rentBonus[lv - 1] || 0;
    }
    return Math.round(sum * getTotalRentBoostMultiplier());
  }

  function getParcelReward() {
    const lv = state.facilities.courier?.level || 1;
    return Math.round(BUILDING_CONFIG.economy.parcelBaseReward * (1 + (lv - 1) * 0.55));
  }

  function syncCoinsPerMinuteToBridge() {
    if (!global.CozyBridge) return;
    let perMin = 0;
    for (const f of BUILDING_CONFIG.facilities) {
      const lv = Math.min(f.maxLevel, Math.max(1, state.facilities[f.id]?.level || 1));
      perMin += f.passiveCoinsPerMin[lv - 1] || 0;
    }
    const cyclesPerMin = 60 / BUILDING_CONFIG.economy.rentCycleSeconds;
    for (const room of state.rooms) {
      perMin += getRoomRentPerCycle(room) * cyclesPerMin * 0.45;
    }
    global.CozyBridge.setCoinsPerMinute(Math.max(4, Math.round(perMin)));
  }

  // ==========================================================================
  // 4. HỆ TỌA ĐỘ TÒA NHÀ & THỰC THỂ (CHỦ NHÀ, CƯ DÂN, HẠT LẤP LÁNH)
  // ==========================================================================
  const L = BUILDING_CONFIG.layout;
  const HALF_W = L.buildingWidth / 2;       // 460
  const HALF_ELEV = L.elevatorWidth / 2;    // 38
  const WING_W = HALF_W - HALF_ELEV;        // 422

  function getFloorBaselineY(floorNum) {
    return L.groundY - floorNum * L.floorHeight;
  }

  function getRoomRect(floorNum, sideIndex) {
    const floorY = getFloorBaselineY(floorNum);
    const x = sideIndex === 0 ? -HALF_W : HALF_ELEV;
    return {
      x,
      y: floorY - L.floorHeight,
      w: WING_W,
      h: L.floorHeight,
      floorY,
      balconyX: sideIndex === 0 ? -HALF_W - L.balconyWidth : HALF_W,
    };
  }

  function getFacilityRect(slot) {
    const slotW = WING_W / 2; // 211
    let x;
    if (slot === 0) x = -HALF_W;
    else if (slot === 1) x = -HALF_W + slotW;
    else if (slot === 2) x = HALF_ELEV;
    else x = HALF_ELEV + slotW;
    return {
      x,
      y: L.groundY - L.floorHeight,
      w: slotW,
      h: L.floorHeight,
      floorY: L.groundY,
    };
  }

  function getRoomFurnitureAnchor(room, furnId) {
    const r = getRoomRect(room.floor, room.side);
    const isLeft = room.side === 0;
    // Bố cục đối xứng đẹp mắt giữa phòng trái & phòng phải
    const ratios = isLeft
      ? { bath: 0.14, bed: 0.37, study: 0.63, kitchen: 0.86 }
      : { kitchen: 0.14, study: 0.37, bed: 0.63, bath: 0.86 };

    if (furnId === 'balcony') {
      return {
        x: isLeft ? r.balconyX + L.balconyWidth / 2 : r.balconyX + L.balconyWidth / 2,
        y: r.floorY - 48,
      };
    }
    return {
      x: r.x + r.w * (ratios[furnId] || 0.5),
      y: r.floorY - 46,
    };
  }

  // Thực thể Chủ nhà (nhân vật chính)
  const landlord = {
    x: 0,
    y: getFloorBaselineY(0),
    floor: 0,
    facingLeft: false,
    moving: false,
    walkClock: 0,
    targetQueue: [], // Danh sách waypoint [{x, y, floor, onArrive}]
    verticalCooldown: 0,
    inElevator: false,
  };

  // Trạng thái di chuyển nhẹ nhàng của cư dân trong từng phòng
  const residentActors = new Map();

  function syncResidentActors() {
    for (const room of state.rooms) {
      if (!residentActors.has(room.id)) {
        const rect = getRoomRect(room.floor, room.side);
        residentActors.set(room.id, {
          x: rect.x + rect.w * (0.32 + Math.random() * 0.36),
          targetX: rect.x + rect.w * 0.5,
          facingLeft: Math.random() > 0.5,
          state: 'idle', // 'idle' | 'walk' | 'sit' | 'sleep'
          timer: 2 + Math.random() * 4,
        });
      }
    }
  }

  // Hiệu ứng hạt lấp lánh (sparkles), đồng xu bay & chữ nổi
  const sparkles = [];
  const floatingTexts = [];
  const clouds = [
    { x: -580, y: -560, s: 1.05, speed: 8 },
    { x: 180, y: -740, s: 0.85, speed: 6 },
    { x: 560, y: -420, s: 0.95, speed: 9.5 },
    { x: -240, y: -960, s: 1.1, speed: 7 },
  ];

  function spawnSparkles(x, y, count = 18, palette = ['#F6DF9B', '#9DC095', '#F3C6C6', '#FFFDF9']) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 28 + Math.random() * 64;
      sparkles.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 26,
        size: 3.5 + Math.random() * 4.5,
        life: 0.75 + Math.random() * 0.5,
        maxLife: 1.25,
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI,
      });
    }
  }

  function spawnFloatingText(x, y, text, color = '#5C4B43', bg = '#FFFDF9') {
    floatingTexts.push({
      x,
      y,
      text,
      color,
      bg,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  // Camera mượt (smooth lerp)
  const camera = {
    x: 0,
    y: -140,
    targetX: 0,
    targetY: -140,
    zoom: L.defaultZoom,
    targetZoom: L.defaultZoom,
    followLandlord: true,
    isDragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    camStartX: 0,
    camStartY: 0,
  };

  // Trạng thái lựa chọn bảng nâng cấp bên phải
  let selectedTarget = null; // { type: 'room', id: 'P.101' } | { type: 'facility', id: 'cafe' } | { type: 'levelup' }
  let canvas = null;
  let ctx = null;
  let viewW = 1280;
  let viewH = 720;
  let dpr = 1;
  let animTime = 0;

  // ==========================================================================
  // 5. GIAO DIỆN PHỤ DO BUILDING.JS TỰ TẠO (KHÔNG CẦN SỬA STYLE.CSS / INDEX.HTML)
  // ==========================================================================
  function injectStylesAndUI() {
    if (document.getElementById('buildingDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'buildingDynamicStyles';
    style.textContent = `
      .bld-hud {
        position: fixed;
        z-index: 22;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .bld-hud {
        opacity: 0;
        pointer-events: none !important;
        transform: translateX(-14px);
      }
      body.hud-hidden .bld-inspector {
        transform: translateX(18px);
      }

      /* Cột chọn tầng bên trái */
      .bld-floor-rail {
        left: 16px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        flex-direction: column;
        gap: 6px;
        background: rgba(255, 253, 249, 0.92);
        backdrop-filter: blur(8px);
        border: 1.5px solid #5C4B43;
        border-radius: 18px;
        padding: 8px 7px;
        box-shadow: 0 8px 22px rgba(92, 75, 67, 0.08);
        max-height: 66vh;
        overflow-y: auto;
      }
      .bld-floor-btn {
        min-width: 44px;
        height: 34px;
        padding: 0 8px;
        border: 1.5px solid rgba(92, 75, 67, 0.25);
        border-radius: 11px;
        background: #FAF6F0;
        color: #5C4B43;
        font: 800 12.5px/1 'Nunito', sans-serif;
        cursor: pointer;
        position: relative;
        transition: all 0.14s ease;
      }
      .bld-floor-btn:hover {
        border-color: #5C4B43;
        background: #EBF4E8;
      }
      .bld-floor-btn.active {
        background: #9DC095;
        border-color: #5C4B43;
        color: #FFFDF9;
      }
      .bld-floor-btn.is-add {
        background: #FBEFEF;
        border-style: dashed;
        border-color: #5C4B43;
        font-size: 12px;
      }
      .bld-floor-btn.is-add.ready {
        background: #F6DF9B;
      }
      .bld-floor-dot {
        position: absolute;
        top: 3px;
        right: 3px;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #E9A258;
        border: 1px solid #5C4B43;
      }

      /* Cụm nút Zoom + / - & định vị Chủ nhà */
      .bld-zoom-dock {
        right: 16px;
        bottom: 84px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .bld-zoom-btn {
        width: 38px;
        height: 38px;
        border-radius: 12px;
        border: 1.5px solid #5C4B43;
        background: rgba(255, 253, 249, 0.94);
        color: #5C4B43;
        font: 800 17px/1 'Nunito', sans-serif;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(92, 75, 67, 0.08);
        transition: background 0.14s ease, transform 0.12s ease;
      }
      .bld-zoom-btn:hover {
        background: #EBF4E8;
        transform: translateY(-1px);
      }

      /* Thẻ nâng cấp phòng / tiện ích / mọc tầng bên phải */
      .bld-inspector {
        right: 16px;
        top: 70px;
        width: min(338px, calc(100vw - 32px));
        max-height: calc(100vh - 170px);
        overflow-y: auto;
        background: rgba(255, 253, 249, 0.97);
        backdrop-filter: blur(8px);
        border: 1.5px solid #5C4B43;
        border-radius: 20px;
        padding: 16px 17px;
        box-shadow: 0 10px 28px rgba(92, 75, 67, 0.12);
        color: #5C4B43;
        user-select: text;
      }
      .bld-inspector[hidden] {
        display: none;
      }
      .bld-insp-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 10px;
      }
      .bld-insp-title {
        margin: 0;
        font-size: 16.5px;
        font-weight: 800;
      }
      .bld-insp-sub {
        margin: 3px 0 0;
        font-size: 12.5px;
        color: #8B776D;
      }
      .bld-insp-close {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 1.5px solid #5C4B43;
        background: #FAF6F0;
        color: #5C4B43;
        font-weight: 800;
        cursor: pointer;
        flex-shrink: 0;
      }
      .bld-insp-close:hover {
        background: #F3C6C6;
      }
      .bld-summary-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 12px;
      }
      .bld-chip {
        font-size: 12px;
        font-weight: 700;
        padding: 4px 9px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1px solid rgba(92, 75, 67, 0.25);
      }
      .bld-chip.sage { background: #EBF4E8; }
      .bld-chip.butter { background: #FAF0CE; }
      .bld-chip.peach { background: #FBEFEF; }

      .bld-item-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .bld-item-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 11px;
        border-radius: 14px;
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.18);
      }
      .bld-item-info {
        min-width: 0;
      }
      .bld-item-name {
        font-size: 13.5px;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .bld-lv-badge {
        font-size: 11px;
        padding: 1px 6px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1px solid rgba(92, 75, 67, 0.25);
      }
      .bld-item-meta {
        font-size: 11.5px;
        color: #8B776D;
        margin-top: 2px;
      }
      .bld-up-btn {
        border: 1.5px solid #5C4B43;
        border-radius: 11px;
        background: #9DC095;
        color: #5C4B43;
        padding: 7px 10px;
        font: 800 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: background 0.14s ease, transform 0.1s ease;
      }
      .bld-up-btn:hover:not(:disabled) {
        background: #7FA777;
        color: #FFFDF9;
        transform: translateY(-1px);
      }
      .bld-up-btn:disabled {
        background: #EAE2D7;
        color: #8B776D;
        border-color: rgba(92, 75, 67, 0.3);
        cursor: not-allowed;
      }
      .bld-up-btn.is-max {
        background: #EBF4E8;
        color: #537B4B;
      }
      .bld-req-grid {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin: 12px 0 14px;
      }
      .bld-req-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 11px;
        border-radius: 12px;
        background: #FAF6F0;
        border: 1px solid rgba(92, 75, 67, 0.2);
        font-size: 13px;
        font-weight: 700;
      }
      .bld-req-row.ok {
        background: #EBF4E8;
        border-color: #9DC095;
      }
      .bld-note {
        font-size: 12px;
        color: #8B776D;
        line-height: 1.45;
        margin: 0 0 12px;
      }
      @media (max-width: 640px) {
        .bld-floor-rail { left: 8px; padding: 6px 5px; }
        .bld-floor-btn { min-width: 38px; height: 30px; font-size: 11.5px; }
        .bld-zoom-dock { right: 10px; bottom: 114px; }
        .bld-inspector { right: 10px; top: 62px; }
      }
    `;
    document.head.appendChild(style);

    // 1. Cột chọn tầng bên trái
    const floorRail = document.createElement('aside');
    floorRail.id = 'bldFloorRail';
    floorRail.className = 'bld-hud bld-floor-rail';
    floorRail.setAttribute('aria-label', 'Chọn tầng tòa nhà');
    document.body.appendChild(floorRail);

    // 2. Cụm nút Zoom + / - và Về Chủ nhà
    const zoomDock = document.createElement('div');
    zoomDock.id = 'bldZoomDock';
    zoomDock.className = 'bld-hud bld-zoom-dock';
    zoomDock.innerHTML = `
      <button class="bld-zoom-btn" id="bldZoomIn" type="button" title="Phóng to (+)">+</button>
      <button class="bld-zoom-btn" id="bldZoomOut" type="button" title="Thu nhỏ (-)">−</button>
      <button class="bld-zoom-btn" id="bldFocusMe" type="button" title="Đưa camera về Chủ nhà" style="font-size:14px;">⌂</button>
    `;
    document.body.appendChild(zoomDock);

    // 3. Thẻ Nâng Cấp (Inspector Drawer)
    const inspector = document.createElement('aside');
    inspector.id = 'bldInspector';
    inspector.className = 'bld-hud bld-inspector';
    inspector.hidden = true;
    document.body.appendChild(inspector);

    document.getElementById('bldZoomIn')?.addEventListener('click', () => setZoom(camera.targetZoom + 0.14));
    document.getElementById('bldZoomOut')?.addEventListener('click', () => setZoom(camera.targetZoom - 0.14));
    document.getElementById('bldFocusMe')?.addEventListener('click', () => {
      camera.followLandlord = true;
      focusCameraOn(landlord.x, landlord.y - 60);
    });
  }

  function setZoom(val) {
    camera.targetZoom = Math.min(L.maxZoom, Math.max(L.minZoom, val));
  }

  function focusCameraOn(worldX, worldY) {
    camera.targetX = worldX;
    camera.targetY = worldY;
  }

  function canUnlockNextFloor() {
    const nextFloor = state.unlockedFloors + 1;
    const req = BUILDING_CONFIG.getFloorMeta(nextFloor).unlockReq;
    const bridge = global.CozyBridge ? global.CozyBridge.getState() : { coins: 0, hearts: 0 };
    const srsLv2 = getSrsLv2Count();
    return {
      nextFloor,
      req,
      coinsOk: bridge.coins >= req.coins,
      heartsOk: bridge.hearts >= req.hearts,
      srsOk: srsLv2 >= req.srsLv2,
      srsLv2,
      ready: bridge.coins >= req.coins && bridge.hearts >= req.hearts && srsLv2 >= req.srsLv2,
    };
  }

  function renderFloorRail() {
    const rail = document.getElementById('bldFloorRail');
    if (!rail) return;

    const unlock = canUnlockNextFloor();
    let html = `
      <button class="bld-floor-btn is-add ${unlock.ready ? 'ready' : ''}" data-floor="levelup" type="button" title="Mở tầng mới T${unlock.nextFloor}">
        +T${unlock.nextFloor}
      </button>
    `;

    for (let fl = state.unlockedFloors; fl >= 0; fl--) {
      const hasPending =
        fl === 0
          ? state.parcels.length > 0
          : state.rooms.some((r) => r.floor === fl && r.pendingRent > 0);
      const isCurrent = landlord.floor === fl;
      html += `
        <button class="bld-floor-btn ${isCurrent ? 'active' : ''}" data-floor="${fl}" type="button" title="Đi tới tầng T${fl}">
          T${fl}
          ${hasPending ? '<span class="bld-floor-dot" aria-hidden="true"></span>' : ''}
        </button>
      `;
    }

    rail.innerHTML = html;

    rail.querySelectorAll('.bld-floor-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.floor;
        if (val === 'levelup') {
          openInspector({ type: 'levelup' });
          return;
        }
        const fl = Number(val);
        sendLandlordTo(0, fl);
        camera.followLandlord = false;
        focusCameraOn(0, getFloorBaselineY(fl) - L.floorHeight * 0.5);
      });
    });
  }

  // ==========================================================================
  // 6. BẢNG NÂNG CẤP NỘI THẤT, TIỆN ÍCH TẦNG TRỆT & MỞ TẦNG MỚI
  // ==========================================================================
  function openInspector(target) {
    selectedTarget = target;
    renderInspector();
  }

  function closeInspector() {
    selectedTarget = null;
    const el = document.getElementById('bldInspector');
    if (el) el.hidden = true;
  }

  function renderInspector() {
    const el = document.getElementById('bldInspector');
    if (!el || !selectedTarget) return;

    const bridge = global.CozyBridge ? global.CozyBridge.getState() : { coins: 0, hearts: 0 };
    const dueCount = global.SRS ? global.SRS.getDueWords().length : 0;

    if (selectedTarget.type === 'room') {
      const room = state.rooms.find((r) => r.id === selectedTarget.id);
      if (!room) {
        closeInspector();
        return;
      }
      const tenant = global.ChibiSprites?.CHARACTERS?.find((c) => c.id === room.tenantId);
      const rentNow = getRoomRentPerCycle(room);

      const itemsHtml = BUILDING_CONFIG.furnitureTypes
        .map((ft) => {
          const lv = room.furniture[ft.id] || 1;
          const isMax = lv >= ft.maxLevel;
          const cost = isMax ? 0 : ft.upgradeCosts[lv];
          const nextRentDelta = isMax
            ? 0
            : Math.round((ft.rentBonus[lv] - ft.rentBonus[lv - 1]) * getTotalRentBoostMultiplier());
          const canAfford = bridge.coins >= cost;

          return `
            <div class="bld-item-row">
              <div class="bld-item-info">
                <div class="bld-item-name">
                  <span>${ft.icon} ${ft.name}</span>
                  <span class="bld-lv-badge">Lv.${lv}/${ft.maxLevel}</span>
                </div>
                <div class="bld-item-meta">
                  ${ft.levelNames[lv - 1]}${!isMax ? ` → +${nextRentDelta} xu/lượt · +${ft.heartBonus[lv]}♥` : ' · Đã tối đa'}
                </div>
              </div>
              ${
                isMax
                  ? `<button class="bld-up-btn is-max" type="button" disabled>Tối đa</button>`
                  : `<button class="bld-up-btn" data-up-furn="${ft.id}" type="button" ${canAfford ? '' : 'disabled'}>
                      ${cost} xu + 1 từ
                    </button>`
              }
            </div>
          `;
        })
        .join('');

      el.innerHTML = `
        <div class="bld-insp-head">
          <div>
            <h3 class="bld-insp-title">Phòng ${room.id} · ${tenant ? tenant.name : 'Cư dân'}</h3>
            <p class="bld-insp-sub">Nâng nội thất (Lv.1 → Lv.3) bằng Xu + 1 từ vựng ${dueCount > 0 ? 'đến hạn' : 'ôn tập'}</p>
          </div>
          <button class="bld-insp-close" id="bldInspClose" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="bld-summary-bar">
          <span class="bld-chip butter">Thuê: ${rentNow} xu / ${BUILDING_CONFIG.economy.rentCycleSeconds}s</span>
          <span class="bld-chip sage">Đang chờ thu: ${room.pendingRent} xu</span>
        </div>
        <div class="bld-item-list">${itemsHtml}</div>
      `;

      el.hidden = false;
      el.querySelector('#bldInspClose')?.addEventListener('click', closeInspector);
      el.querySelectorAll('[data-up-furn]').forEach((btn) => {
        btn.addEventListener('click', () => upgradeRoomFurniture(room, btn.dataset.upFurn));
      });
      return;
    }

    if (selectedTarget.type === 'facility') {
      const facCfg = BUILDING_CONFIG.facilities.find((f) => f.id === selectedTarget.id);
      if (!facCfg) {
        closeInspector();
        return;
      }
      const facState = state.facilities[facCfg.id] || { level: 1 };
      const lv = facState.level;
      const isMax = lv >= facCfg.maxLevel;
      const cost = isMax ? 0 : facCfg.upgradeCosts[lv];
      const qCount = isMax ? 0 : facCfg.vocabCounts[lv];
      const canAfford = bridge.coins >= cost;

      el.innerHTML = `
        <div class="bld-insp-head">
          <div>
            <h3 class="bld-insp-title">${facCfg.icon} ${facCfg.name}</h3>
            <p class="bld-insp-sub">Tiện ích Tầng Trệt (T0) · Cấp ${lv}/${facCfg.maxLevel}</p>
          </div>
          <button class="bld-insp-close" id="bldInspClose" type="button" aria-label="Đóng">✕</button>
        </div>
        <p class="bld-note">${facCfg.desc}</p>
        <div class="bld-summary-bar">
          <span class="bld-chip butter">+${facCfg.passiveCoinsPerMin[lv - 1]} xu/phút</span>
          <span class="bld-chip sage">+${facCfg.rentBoostPct[lv - 1]}% tiền thuê toàn khu</span>
        </div>
        ${
          isMax
            ? `<button class="bld-up-btn is-max" style="width:100%;padding:10px;" disabled>Tiện ích đã nâng cấp tối đa ✨</button>`
            : `
              <div class="bld-req-grid">
                <div class="bld-req-row ${canAfford ? 'ok' : ''}">
                  <span>Chi phí nâng cấp</span>
                  <span>${cost} xu</span>
                </div>
                <div class="bld-req-row ok">
                  <span>Bài thi từ vựng ngắn</span>
                  <span>${qCount} câu</span>
                </div>
                <div class="bld-req-row">
                  <span>Hiệu quả cấp ${lv + 1}</span>
                  <span>+${facCfg.passiveCoinsPerMin[lv]} xu/p · +${facCfg.rentBoostPct[lv]}% thuê · +${facCfg.heartBonus[lv]}♥</span>
                </div>
              </div>
              <button class="bld-up-btn" id="bldUpgradeFacBtn" style="width:100%;padding:10px;" type="button" ${canAfford ? '' : 'disabled'}>
                Nâng cấp lên Lv.${lv + 1} (${cost} xu + thi ${qCount} từ)
              </button>
            `
        }
      `;

      el.hidden = false;
      el.querySelector('#bldInspClose')?.addEventListener('click', closeInspector);
      el.querySelector('#bldUpgradeFacBtn')?.addEventListener('click', () => upgradeFacility(facCfg));
      return;
    }

    if (selectedTarget.type === 'levelup') {
      const info = canUnlockNextFloor();
      const meta = BUILDING_CONFIG.getFloorMeta(info.nextFloor);

      el.innerHTML = `
        <div class="bld-insp-head">
          <div>
            <h3 class="bld-insp-title">Mọc tầng mới · ${meta.code}</h3>
            <p class="bld-insp-sub">${meta.title} (+2 căn hộ mới)</p>
          </div>
          <button class="bld-insp-close" id="bldInspClose" type="button" aria-label="Đóng">✕</button>
        </div>
        <p class="bld-note">
          Đạt đủ 3 mốc dưới đây để nâng Cấp độ Tòa nhà lên <strong>Lv.${info.nextFloor}</strong> và xây thêm tầng mới.
          Ôn đúng một từ 2 lần trở lên trong Kho Từ Vựng để đạt <strong>SRS Cấp 2+</strong>.
        </p>
        <div class="bld-req-grid">
          <div class="bld-req-row ${info.coinsOk ? 'ok' : ''}">
            <span>Xu xây dựng</span>
            <span>${Math.floor(bridge.coins)} / ${info.req.coins} xu</span>
          </div>
          <div class="bld-req-row ${info.heartsOk ? 'ok' : ''}">
            <span>Điểm hài lòng</span>
            <span>${Math.floor(bridge.hearts)} / ${info.req.hearts} ♥</span>
          </div>
          <div class="bld-req-row ${info.srsOk ? 'ok' : ''}">
            <span>Từ vựng SRS Cấp 2+</span>
            <span>${info.srsLv2} / ${info.req.srsLv2} từ</span>
          </div>
        </div>
        <button class="bld-up-btn" id="bldUnlockFloorBtn" style="width:100%;padding:10px;" type="button" ${info.ready ? '' : 'disabled'}>
          ${info.ready ? `Xây ${meta.code} & Lên Lv.${info.nextFloor} (+ thi 2 từ)` : 'Chưa đủ điều kiện mở tầng'}
        </button>
      `;

      el.hidden = false;
      el.querySelector('#bldInspClose')?.addEventListener('click', closeInspector);
      el.querySelector('#bldUnlockFloorBtn')?.addEventListener('click', () => unlockNextFloor(info));
    }
  }

  function upgradeRoomFurniture(room, furnId) {
    const ft = BUILDING_CONFIG.furnitureTypes.find((f) => f.id === furnId);
    if (!ft) return;
    const currentLv = room.furniture[furnId] || 1;
    if (currentLv >= ft.maxLevel) return;

    const cost = ft.upgradeCosts[currentLv];
    const curState = global.CozyBridge.getState();
    if (curState.coins < cost) {
      global.CozyBridge.toast(`Cần ${cost} xu để nâng cấp ${ft.name}.`, 'peach');
      return;
    }

    const doApply = () => {
      const latest = global.CozyBridge.getState();
      if (latest.coins < cost) return;
      room.furniture[furnId] = currentLv + 1;
      const heartAdd = ft.heartBonus[currentLv] || 3;
      global.CozyBridge.updateState({
        coins: latest.coins - cost,
        hearts: latest.hearts + heartAdd,
      });
      saveBuildingState();
      syncCoinsPerMinuteToBridge();

      const pos = getRoomFurnitureAnchor(room, furnId);
      spawnSparkles(pos.x, pos.y, 24);
      const newRent = getRoomRentPerCycle(room);
      spawnFloatingText(pos.x, pos.y - 26, `✨ ${ft.name} Lv.${currentLv + 1}! (${newRent} xu/lượt)`, '#5C4B43', '#EBF4E8');
      global.CozyBridge.toast(`Đã nâng ${ft.name} phòng ${room.id} lên Lv.${currentLv + 1} (+${heartAdd}♥)`, 'sage');
      renderInspector();
      renderFloorRail();
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Giải 1 từ để nâng ${ft.name} lên Lv.${currentLv + 1}`,
        count: 1,
        onSuccess: doApply,
      });
    } else {
      doApply();
    }
  }

  function upgradeFacility(facCfg) {
    const facState = state.facilities[facCfg.id];
    if (!facState || facState.level >= facCfg.maxLevel) return;

    const cost = facCfg.upgradeCosts[facState.level];
    const qCount = facCfg.vocabCounts[facState.level] || 2;
    const curState = global.CozyBridge.getState();
    if (curState.coins < cost) {
      global.CozyBridge.toast(`Cần ${cost} xu để nâng cấp ${facCfg.name}.`, 'peach');
      return;
    }

    const doApply = () => {
      const latest = global.CozyBridge.getState();
      if (latest.coins < cost) return;
      const nextLv = facState.level + 1;
      facState.level = nextLv;
      const heartAdd = facCfg.heartBonus[nextLv - 1] || 6;
      global.CozyBridge.updateState({
        coins: latest.coins - cost,
        hearts: latest.hearts + heartAdd,
      });
      saveBuildingState();
      syncCoinsPerMinuteToBridge();

      const rect = getFacilityRect(facCfg.slot);
      spawnSparkles(rect.x + rect.w / 2, rect.y + rect.h / 2, 30);
      spawnFloatingText(rect.x + rect.w / 2, rect.y + 38, `✨ ${facCfg.shortName} Lv.${nextLv}!`, '#5C4B43', '#FAF0CE');
      global.CozyBridge.toast(`${facCfg.name} đã mở rộng lên Lv.${nextLv} (+${heartAdd}♥)!`, 'sage');
      renderInspector();
      renderFloorRail();
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Thi ngắn ${qCount} từ nâng cấp ${facCfg.name}`,
        count: qCount,
        onSuccess: doApply,
      });
    } else {
      doApply();
    }
  }

  function unlockNextFloor(info) {
    if (!info.ready) return;
    const meta = BUILDING_CONFIG.getFloorMeta(info.nextFloor);

    const doUnlock = () => {
      const latest = global.CozyBridge.getState();
      if (latest.coins < info.req.coins) return;

      state.unlockedFloors = info.nextFloor;
      state.rooms.push(
        createDefaultRoom(info.nextFloor, 0),
        createDefaultRoom(info.nextFloor, 1)
      );
      syncResidentActors();
      saveBuildingState();

      global.CozyBridge.updateState({
        coins: latest.coins - info.req.coins,
        buildingLevel: state.unlockedFloors,
        hearts: latest.hearts + 10,
      });
      syncCoinsPerMinuteToBridge();

      const newY = getFloorBaselineY(info.nextFloor) - L.floorHeight / 2;
      spawnSparkles(-220, newY, 26);
      spawnSparkles(220, newY, 26);
      spawnFloatingText(0, newY - 24, `🏡 Chào mừng ${meta.code} — Cấp tòa nhà Lv.${info.nextFloor}!`, '#5C4B43', '#EBF4E8');
      global.CozyBridge.toast(`Đã mở ${meta.title}!`, 'sage');

      camera.followLandlord = false;
      focusCameraOn(0, newY);
      closeInspector();
      renderFloorRail();
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Hoàn thành 2 từ để xây ${meta.code}`,
        count: 2,
        onSuccess: doUnlock,
      });
    } else {
      doUnlock();
    }
  }

  // ==========================================================================
  // 7. DI CHUYỂN CHỦ NHÀ & THU TIỀN THUÊ / BƯU KIỆN
  // ==========================================================================
  function clampLandlordX(x) {
    return Math.max(-HALF_W + 30, Math.min(HALF_W - 30, x));
  }

  function sendLandlordTo(targetX, targetFloor, onArrive = null) {
    const safeFloor = Math.max(0, Math.min(state.unlockedFloors, targetFloor));
    const safeX = clampLandlordX(targetX);
    landlord.targetQueue = [];

    if (safeFloor !== landlord.floor) {
      // Đi vào giữa thang máy -> lên/xuống tầng -> đi ra đích
      landlord.targetQueue.push({ x: 0, y: getFloorBaselineY(landlord.floor), floor: landlord.floor });
      landlord.targetQueue.push({ x: 0, y: getFloorBaselineY(safeFloor), floor: safeFloor, elevator: true });
    }
    landlord.targetQueue.push({ x: safeX, y: getFloorBaselineY(safeFloor), floor: safeFloor, onArrive });
  }

  function collectRoomRent(room, multiplier = 1) {
    if (!room || room.pendingRent <= 0) return 0;
    const gain = Math.round(room.pendingRent * multiplier);
    room.pendingRent = 0;
    room.pendingStacks = 0;
    saveBuildingState();

    const r = getRoomRect(room.floor, room.side);
    const cx = r.x + r.w / 2;
    const cy = r.floorY - 72;
    spawnSparkles(cx, cy, 14, ['#F6DF9B', '#9DC095', '#FFFDF9']);
    spawnFloatingText(cx, cy - 18, `+${gain} xu${multiplier > 1 ? ' (x2!)' : ''}`, '#5C4B43', '#FAF0CE');

    global.CozyBridge?.addCoins(gain);
    renderFloorRail();
    if (selectedTarget?.type === 'room' && selectedTarget.id === room.id) renderInspector();
    return gain;
  }

  function collectParcelsAtCourier(multiplier = 1) {
    if (!state.parcels.length) return 0;
    const count = state.parcels.length;
    let total = 0;
    for (const p of state.parcels) {
      total += Math.round((p.reward || getParcelReward()) * multiplier);
    }
    state.parcels = [];
    saveBuildingState();

    const rect = getFacilityRect(3);
    const cx = rect.x + rect.w / 2;
    const cy = rect.floorY - 58;
    const heartGain = count * BUILDING_CONFIG.economy.parcelHeartBonus;
    spawnSparkles(cx, cy, 16, ['#F6DF9B', '#F3C6C6', '#FFFDF9']);
    spawnFloatingText(cx, cy - 18, `📦 +${total} xu · +${heartGain}♥`, '#5C4B43', '#FBEFEF');

    const st = global.CozyBridge?.getState();
    if (st) {
      global.CozyBridge.updateState({
        coins: st.coins + total,
        hearts: st.hearts + heartGain,
      });
    }
    renderFloorRail();
    return total;
  }

  function checkAutoTouchCollect() {
    // Khi Chủ nhà đi ngang qua bong bóng tiền thuê trên cùng tầng -> tự chạm thu mượt
    if (landlord.floor === 0 && state.parcels.length > 0) {
      const courierRect = getFacilityRect(3);
      if (landlord.x >= courierRect.x - 10 && landlord.x <= courierRect.x + courierRect.w + 10) {
        collectParcelsAtCourier(1);
      }
      return;
    }

    for (const room of state.rooms) {
      if (room.floor !== landlord.floor || room.pendingRent <= 0) continue;
      const rect = getRoomRect(room.floor, room.side);
      const bubbleX = rect.x + rect.w * 0.5;
      if (Math.abs(landlord.x - bubbleX) < 58) {
        collectRoomRent(room, 1);
      }
    }
  }

  function handleSpaceCollectX2() {
    const totalRoomRent = state.rooms.reduce((s, r) => s + r.pendingRent, 0);
    const totalParcel = state.parcels.reduce((s, p) => s + (p.reward || getParcelReward()), 0);
    const grandTotal = totalRoomRent + totalParcel;

    if (grandTotal <= 0) {
      global.CozyBridge?.toast('Hiện chưa có tiền thuê hoặc bưu kiện chờ thu.', '');
      return;
    }

    const collectAll = (mult) => {
      for (const room of state.rooms) {
        if (room.pendingRent > 0) collectRoomRent(room, mult);
      }
      if (state.parcels.length > 0) collectParcelsAtCourier(mult);
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Giải 1 từ thu toàn khu x2 (+${(grandTotal * 2).toLocaleString('vi-VN')} xu)`,
        count: 1,
        onSuccess: () => {
          collectAll(2);
          global.CozyBridge?.toast(`Thu trọn khu trọ x2 thành công!`, 'sage');
        },
        onCancel: () => {
          collectAll(1);
        },
      });
    } else {
      collectAll(2);
    }
  }

  function handleUpgradeKeyE() {
    // Mở bảng nâng cấp đúng vị trí Chủ nhà đang đứng
    if (landlord.floor === 0) {
      for (const f of BUILDING_CONFIG.facilities) {
        const rect = getFacilityRect(f.slot);
        if (landlord.x >= rect.x && landlord.x <= rect.x + rect.w) {
          openInspector({ type: 'facility', id: f.id });
          return;
        }
      }
      openInspector({ type: 'levelup' });
      return;
    }

    const side = landlord.x < 0 ? 0 : 1;
    const room = state.rooms.find((r) => r.floor === landlord.floor && r.side === side);
    if (room) {
      openInspector({ type: 'room', id: room.id });
    } else {
      openInspector({ type: 'levelup' });
    }
  }

  // ==========================================================================
  // 8. CẬP NHẬT VẬT LÝ, KINH TẾ & HOẠT ẢNH (60FPS)
  // ==========================================================================
  function update(dt) {
    animTime += dt;

    // 1. Mây trôi nhẹ
    for (const cl of clouds) {
      cl.x += cl.speed * dt;
      if (cl.x > 780) cl.x = -780;
    }

    // 2. Sinh tiền thuê từng phòng & bưu kiện tầng trệt
    let needRailRefresh = false;
    for (const room of state.rooms) {
      if (room.pendingStacks < BUILDING_CONFIG.economy.maxRentStacks) {
        room.rentTimer += dt;
        if (room.rentTimer >= BUILDING_CONFIG.economy.rentCycleSeconds) {
          room.rentTimer -= BUILDING_CONFIG.economy.rentCycleSeconds;
          room.pendingRent += getRoomRentPerCycle(room);
          room.pendingStacks += 1;
          needRailRefresh = true;
          saveBuildingState();
        }
      }
    }

    if (state.parcels.length < BUILDING_CONFIG.economy.maxParcels) {
      state.parcelTimer += dt;
      const courierLv = state.facilities.courier?.level || 1;
      const cycle = Math.max(16, BUILDING_CONFIG.economy.parcelCycleSeconds - (courierLv - 1) * 5);
      if (state.parcelTimer >= cycle) {
        state.parcelTimer = 0;
        state.parcels.push({
          id: `p_${Date.now().toString(36)}`,
          offsetX: (state.parcels.length - 1) * 18,
          reward: getParcelReward(),
        });
        needRailRefresh = true;
        saveBuildingState();
      }
    }

    if (needRailRefresh) {
      renderFloorRail();
      if (selectedTarget?.type === 'room') renderInspector();
    }

    // 3. Điều khiển Chủ nhà bằng phím mũi tên hoặc click waypoint
    const keys = global.CozyBridge?.keys || {};
    const modalOpen = global.CozyBridge?.isAnyModalOpen?.() || false;

    if (landlord.verticalCooldown > 0) landlord.verticalCooldown -= dt;

    let manualMoved = false;
    if (!modalOpen) {
      if (keys.left || keys.right) {
        landlord.targetQueue = [];
        const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        if (dir !== 0) {
          landlord.x = clampLandlordX(landlord.x + dir * L.landlordSpeed * dt);
          landlord.y = getFloorBaselineY(landlord.floor);
          landlord.facingLeft = dir < 0;
          landlord.moving = true;
          landlord.inElevator = false;
          manualMoved = true;
          camera.followLandlord = true;
        }
      }

      if ((keys.up || keys.down) && landlord.verticalCooldown <= 0) {
        const delta = keys.up ? 1 : -1;
        const targetFl = Math.max(0, Math.min(state.unlockedFloors, landlord.floor + delta));
        if (targetFl !== landlord.floor) {
          sendLandlordTo(landlord.x, targetFl);
          landlord.verticalCooldown = 0.38;
          camera.followLandlord = true;
        }
      }
    }

    if (!manualMoved) {
      if (landlord.targetQueue.length > 0) {
        const wp = landlord.targetQueue[0];
        const dx = wp.x - landlord.x;
        const dy = wp.y - landlord.y;
        const dist = Math.hypot(dx, dy);
        const spd = wp.elevator ? L.elevatorSpeed : L.landlordSpeed;
        landlord.inElevator = Boolean(wp.elevator);

        if (dist <= spd * dt + 2) {
          landlord.x = wp.x;
          landlord.y = wp.y;
          landlord.floor = wp.floor;
          landlord.targetQueue.shift();
          if (typeof wp.onArrive === 'function') wp.onArrive();
          renderFloorRail();
        } else {
          landlord.x += (dx / dist) * spd * dt;
          landlord.y += (dy / dist) * spd * dt;
          if (Math.abs(dx) > 2) landlord.facingLeft = dx < 0;
          landlord.moving = !wp.elevator;
        }
      } else {
        landlord.moving = false;
        landlord.inElevator = false;
      }
    }

    if (landlord.moving) {
      landlord.walkClock += dt;
    }
    checkAutoTouchCollect();

    // 4. Cập nhật chuyển động nhẹ của cư dân trong từng phòng
    for (const room of state.rooms) {
      const actor = residentActors.get(room.id);
      if (!actor) continue;
      const rect = getRoomRect(room.floor, room.side);
      actor.timer -= dt;

      if (actor.state === 'walk') {
        const dx = actor.targetX - actor.x;
        if (Math.abs(dx) < 3) {
          actor.x = actor.targetX;
          actor.state = Math.random() < 0.4 ? 'sit' : 'idle';
          actor.timer = 2.5 + Math.random() * 4;
        } else {
          const dir = Math.sign(dx);
          actor.x += dir * 42 * dt;
          actor.facingLeft = dir < 0;
        }
      } else if (actor.timer <= 0) {
        const roll = Math.random();
        if (roll < 0.55) {
          actor.state = 'walk';
          actor.targetX = rect.x + 56 + Math.random() * (rect.w - 112);
          actor.timer = 4;
        } else if (roll < 0.78) {
          actor.state = 'sit';
          actor.timer = 3 + Math.random() * 4;
        } else if (roll < 0.9) {
          actor.state = 'sleep';
          actor.timer = 3.5 + Math.random() * 4;
        } else {
          actor.state = 'idle';
          actor.timer = 2.5 + Math.random() * 3;
        }
      }
    }

    // 5. Cập nhật hạt lấp lánh & chữ nổi
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life -= dt;
      if (s.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 45 * dt;
      s.rot += 2.6 * dt;
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatingTexts.splice(i, 1);
        continue;
      }
      ft.y -= 28 * dt;
    }

    // 6. Camera Lerp êm ái
    if (camera.followLandlord && !camera.isDragging) {
      camera.targetX = landlord.x * 0.45;
      camera.targetY = landlord.y - L.floorHeight * 0.55;
    }
    const smooth = 1 - Math.exp(-7.5 * dt);
    camera.x += (camera.targetX - camera.x) * smooth;
    camera.y += (camera.targetY - camera.y) * smooth;
    camera.zoom += (camera.targetZoom - camera.zoom) * smooth;
  }

  // ==========================================================================
  // 9. TIỆN ÍCH VẼ COZY PASTEL TRÊN CANVAS
  // ==========================================================================
  function strokeStyleSoft(w = 1.8) {
    ctx.strokeStyle = BUILDING_CONFIG.palette.outline;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function drawRoundRect(x, y, w, h, r, fill, strokeW = 1.8) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      strokeStyleSoft(strokeW);
      ctx.stroke();
    }
  }

  // ==========================================================================
  // 10. VẼ 4 KHU DỊCH VỤ TẦNG TRỆT (T0) — ĐỔI DIỆN MẠO THEO LV.1 -> LV.3
  // ==========================================================================
  function drawGroundFloorFacilities() {
    for (const f of BUILDING_CONFIG.facilities) {
      const rect = getFacilityRect(f.slot);
      const lv = Math.min(f.maxLevel, Math.max(1, state.facilities[f.id]?.level || 1));

      // Tường nền & sàn gỗ/gạch
      ctx.fillStyle = f.wallColor;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      // Ánh sáng ấm tỏa nhẹ khi tiện ích đạt Lv.2+
      if (lv >= 2) {
        const grad = ctx.createRadialGradient(
          rect.x + rect.w / 2, rect.y + 38, 8,
          rect.x + rect.w / 2, rect.y + 60, rect.w * 0.58
        );
        grad.addColorStop(0, lv >= 3 ? 'rgba(255, 240, 198, 0.55)' : 'rgba(255, 246, 224, 0.34)');
        grad.addColorStop(1, 'rgba(255, 246, 224, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }

      // Chân tường & sàn gạch pastel
      ctx.fillStyle = '#EFE3D4';
      ctx.fillRect(rect.x, rect.floorY - 18, rect.w, 18);
      strokeStyleSoft(1.2);
      ctx.beginPath();
      ctx.moveTo(rect.x, rect.floorY - 18);
      ctx.lineTo(rect.x + rect.w, rect.floorY - 18);
      ctx.stroke();

      // Bảng tên cửa tiệm trên cao
      drawRoundRect(rect.x + 26, rect.y + 10, rect.w - 52, 22, 9, lv >= 3 ? '#FFF8E2' : '#FFFDF9', 1.5);
      ctx.fillStyle = BUILDING_CONFIG.palette.outline;
      ctx.font = '800 11px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${f.icon} ${f.shortName} · Lv.${lv}`, rect.x + rect.w / 2, rect.y + 25);

      // Đèn thả nhỏ cho cấp 2 & 3
      if (lv >= 2) {
        const lampCount = lv === 3 ? 2 : 1;
        for (let i = 0; i < lampCount; i++) {
          const lx = rect.x + rect.w * (lampCount === 1 ? 0.5 : i === 0 ? 0.28 : 0.72);
          strokeStyleSoft(1.3);
          ctx.beginPath();
          ctx.moveTo(lx, rect.y + 32);
          ctx.lineTo(lx, rect.y + 44);
          ctx.stroke();
          ctx.fillStyle = f.accentColor;
          ctx.beginPath();
          ctx.arc(lx, rect.y + 49, 7, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      if (f.id === 'reception') drawReceptionShop(rect, lv);
      else if (f.id === 'laundry') drawLaundryShop(rect, lv);
      else if (f.id === 'cafe') drawCafeShop(rect, lv);
      else if (f.id === 'courier') drawCourierShop(rect, lv);

      // Viền ngăn giữa các khu
      strokeStyleSoft(2.0);
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    }
  }

  function drawReceptionShop(r, lv) {
    const baseY = r.floorY - 16;
    // Bảng treo chìa khóa sau quầy
    drawRoundRect(r.x + 18, r.y + 52, 62, 42, 6, '#E8D5BD', 1.6);
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle = '#F6DF9B';
        ctx.beginPath();
        ctx.arc(r.x + 29 + col * 13, r.y + 65 + row * 16, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Quầy gỗ lễ tân (mở rộng hơn ở Lv.2 & Lv.3)
    const deskW = lv >= 3 ? 116 : lv === 2 ? 100 : 84;
    const deskX = r.x + 22;
    drawRoundRect(deskX, baseY - 38, deskW, 38, 7, '#D8B490', 1.8);
    drawRoundRect(deskX - 4, baseY - 43, deskW + 8, 9, 4, '#FFF8EE', 1.6);

    // Chuông đồng lễ tân & sổ đăng ký
    ctx.fillStyle = '#F6DF9B';
    ctx.beginPath();
    ctx.arc(deskX + 24, baseY - 43, 6, Math.PI, 0);
    ctx.fill();
    strokeStyleSoft(1.5);
    ctx.stroke();
    drawRoundRect(deskX + 44, baseY - 49, 26, 6, 2, '#9DC095', 1.3);

    // Chậu cây trang trí / Ghế chờ pastel (Lv.2+)
    if (lv >= 2) {
      drawRoundRect(r.x + r.w - 60, baseY - 26, 44, 26, 8, '#F3C6C6', 1.6);
      drawRoundRect(r.x + r.w - 56, baseY - 34, 36, 12, 6, '#FBEFEF', 1.4);
    }
    if (lv >= 3) {
      // Bình hoa vàng trên quầy & thảm đón khách
      ctx.fillStyle = '#EBF4E8';
      ctx.beginPath();
      ctx.ellipse(deskX + deskW / 2, baseY + 6, 46, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawRoundRect(deskX + deskW - 22, baseY - 56, 10, 13, 3, '#A9CEB8', 1.3);
      ctx.fillStyle = '#F3C6C6';
      ctx.beginPath();
      ctx.arc(deskX + deskW - 17, baseY - 60, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawLaundryShop(r, lv) {
    const baseY = r.floorY - 16;
    const count = lv === 3 ? 3 : lv === 2 ? 2 : 1;
    const machW = 48;
    const gap = 12;
    const totalW = count * machW + (count - 1) * gap;
    const startX = r.x + (r.w - totalW) / 2;

    // Kệ nước giặt pastel ở trên
    drawRoundRect(r.x + 26, r.y + 58, r.w - 52, 7, 3, '#DFCBB2', 1.5);
    const bottles = ['#A5C7DC', '#F3C6C6', '#9DC095', '#F6DF9B'];
    for (let i = 0; i < lv + 1; i++) {
      drawRoundRect(r.x + 36 + i * 24, r.y + 42, 13, 16, 4, bottles[i % bottles.length], 1.3);
    }

    // Dãy máy giặt cửa trước có lồng giặt xoay thời gian thực
    for (let i = 0; i < count; i++) {
      const mx = startX + i * (machW + gap);
      const my = baseY - 54;
      drawRoundRect(mx, my, machW, 54, 8, '#FFFDF9', 1.8);
      drawRoundRect(mx + 6, my + 6, 14, 5, 2, '#A5C7DC', 1.1);
      ctx.fillStyle = '#F3C6C6';
      ctx.beginPath();
      ctx.arc(mx + machW - 10, my + 8.5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Cửa kính tròn & lồng xoay
      const cx = mx + machW / 2;
      const cy = my + 32;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#D9EDF5';
      ctx.fill();
      ctx.clip();

      // Quần áo pastel quay tròn bên trong lồng giặt
      const angle = animTime * (2.6 + i * 0.5) + i * 1.4;
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = '#F3C6C6';
      ctx.beginPath();
      ctx.arc(6, 2, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9DC095';
      ctx.beginPath();
      ctx.arc(-5, -4, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.arc(-2, 7, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      strokeStyleSoft(1.8);
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Giỏ đồ mây ở góc nếu Lv.3
    if (lv >= 3) {
      drawRoundRect(r.x + 8, baseY - 24, 24, 24, 6, '#E2BE92', 1.5);
    }
  }

  function drawCafeShop(r, lv) {
    const baseY = r.floorY - 16;

    // Mái hiên sọc pastel dịu bên trong quán (Lv.2+)
    if (lv >= 2) {
      const stripes = 8;
      const sw = (r.w - 20) / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#F3C6C6' : '#FFFDF9';
        ctx.fillRect(r.x + 10 + i * sw, r.y + 38, sw, 13);
      }
      strokeStyleSoft(1.4);
      ctx.strokeRect(r.x + 10, r.y + 38, r.w - 20, 13);
    }

    // Quầy pha chế & tủ bánh ngọt
    drawRoundRect(r.x + 14, baseY - 40, 108, 40, 7, '#DFB995', 1.8);
    drawRoundRect(r.x + 10, baseY - 45, 116, 8, 4, '#FFFDF9', 1.5);

    // Máy pha cà phê / Bếp tỏa khói ấm
    drawRoundRect(r.x + 20, baseY - 68, 34, 23, 5, '#EAA892', 1.6);
    drawRoundRect(r.x + 28, baseY - 56, 12, 11, 2, '#FFFDF9', 1.2);

    // Làn khói ấm chuyển động mềm
    ctx.save();
    ctx.strokeStyle = 'rgba(176, 154, 140, 0.58)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let i = 0; i < (lv >= 3 ? 3 : 2); i++) {
      const sx = r.x + 28 + i * 9;
      const wave = Math.sin(animTime * 2.4 + i * 1.2) * 3.5;
      const rise = (animTime * 14 + i * 7) % 16;
      ctx.beginPath();
      ctx.moveTo(sx, baseY - 70 - rise * 0.4);
      ctx.quadraticCurveTo(sx + wave, baseY - 82 - rise * 0.5, sx - wave * 0.6, baseY - 92 - rise * 0.5);
      ctx.stroke();
    }
    ctx.restore();

    // Tủ kính bánh ngọt croissant
    drawRoundRect(r.x + 62, baseY - 69, 54, 24, 5, 'rgba(235, 248, 250, 0.72)', 1.5);
    for (let b = 0; b < lv + 1; b++) {
      ctx.fillStyle = b % 2 === 0 ? '#EEB86B' : '#F3B4C2';
      ctx.beginPath();
      ctx.ellipse(r.x + 73 + (b % 3) * 14, baseY - 52 - Math.floor(b / 3) * 9, 5.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bàn bánh tròn & ghế thưởng thức
    const tableX = r.x + r.w - 46;
    strokeStyleSoft(1.8);
    ctx.beginPath();
    ctx.moveTo(tableX, baseY);
    ctx.lineTo(tableX, baseY - 26);
    ctx.stroke();
    drawRoundRect(tableX - 22, baseY - 31, 44, 7, 3.5, '#FFFDF9', 1.6);
    // Tách trà & đĩa bánh trên bàn
    drawRoundRect(tableX - 10, baseY - 38, 9, 7, 2, '#9DC095', 1.2);
    ctx.fillStyle = '#F3C6C6';
    ctx.beginPath();
    ctx.arc(tableX + 8, baseY - 35, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCourierShop(r, lv) {
    const baseY = r.floorY - 16;

    // Kệ bưu kiện gỗ nhiều tầng
    const shelfW = lv >= 3 ? 114 : 92;
    drawRoundRect(r.x + 16, baseY - 88, shelfW, 88, 6, '#E8D2B5', 1.8);
    for (let row = 0; row < 3; row++) {
      const sy = baseY - 26 - row * 28;
      strokeStyleSoft(1.6);
      ctx.beginPath();
      ctx.moveTo(r.x + 16, sy);
      ctx.lineTo(r.x + 16 + shelfW, sy);
      ctx.stroke();

      const boxes = lv === 3 ? 3 : 2;
      for (let c = 0; c < boxes; c++) {
        const bx = r.x + 24 + c * 31;
        const bh = 16 + ((row + c) % 2) * 4;
        const bCol = (row + c) % 2 === 0 ? '#DFB684' : '#EBC69B';
        drawRoundRect(bx, sy - bh, 22, bh, 3, bCol, 1.4);
        // Dải băng keo pastel
        ctx.fillStyle = '#9DC095';
        ctx.fillRect(bx + 8, sy - bh + 1, 6, bh - 2);
      }
    }

    // Xe đẩy bưu kiện ở cấp 2+
    if (lv >= 2) {
      drawRoundRect(r.x + r.w - 58, baseY - 10, 42, 6, 3, '#A5C7DC', 1.5);
      strokeStyleSoft(1.7);
      ctx.beginPath();
      ctx.moveTo(r.x + r.w - 20, baseY - 10);
      ctx.lineTo(r.x + r.w - 16, baseY - 40);
      ctx.stroke();
    }

    // Các bưu kiện chờ Chủ nhà tới chạm thu (nhấp nhô nhẹ)
    state.parcels.forEach((p, idx) => {
      const bob = Math.sin(animTime * 3.4 + idx) * 3;
      const px = r.x + r.w - 54 + idx * 14;
      const py = baseY - 26 + bob;
      drawRoundRect(px, py, 20, 18, 4, '#F6DF9B', 1.6);
      ctx.fillStyle = '#F3C6C6';
      ctx.fillRect(px + 8, py + 1, 4, 16);
      ctx.fillRect(px + 1, py + 7, 18, 4);
    });

    if (state.parcels.length > 0) {
      const pulse = Math.sin(animTime * 3.2) * 3;
      drawBubbleTag(
        r.x + r.w - 40,
        baseY - 56 + pulse,
        `📦 ${state.parcels.length}`,
        '#FBEFEF'
      );
    }
  }

  // ==========================================================================
  // 11. VẼ 5 NHÓM NỘI THẤT CĂN HỘ — 3 CẤP ĐỘ HÌNH VẼ KHÁC HẲN NHAU (LV.1 -> LV.3)
  // ==========================================================================
  function drawRoomInterior(room) {
    const r = getRoomRect(room.floor, room.side);
    const isLeft = room.side === 0;
    const baseY = r.floorY - 14;

    // 1. Tường nền pastel + sàn gỗ ấm
    ctx.fillStyle = room.wallpaper;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Cửa sổ trời nhẹ giữa phòng
    const winX = r.x + r.w * 0.44;
    drawRoundRect(winX, r.y + 30, 56, 48, 8, '#E7F3F8', 1.6);
    strokeStyleSoft(1.3);
    ctx.beginPath();
    ctx.moveTo(winX + 28, r.y + 30);
    ctx.lineTo(winX + 28, r.y + 78);
    ctx.moveTo(winX, r.y + 54);
    ctx.lineTo(winX + 56, r.y + 54);
    ctx.stroke();

    // Sàn gỗ có đường ghép mảnh
    ctx.fillStyle = '#E6D1B8';
    ctx.fillRect(r.x, baseY, r.w, 14);
    strokeStyleSoft(1.2);
    ctx.beginPath();
    ctx.moveTo(r.x, baseY);
    ctx.lineTo(r.x + r.w, baseY);
    ctx.stroke();

    // Biển số phòng nhỏ ở góc trên gần thang máy
    const tagX = isLeft ? r.x + r.w - 66 : r.x + 12;
    drawRoundRect(tagX, r.y + 10, 54, 20, 8, '#FFFDF9', 1.4);
    ctx.fillStyle = BUILDING_CONFIG.palette.outline;
    ctx.font = '800 11px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(room.id, tagX + 27, r.y + 24);

    // 2. Vẽ 5 nhóm nội thất theo đúng cấp độ hiện tại
    const bathX = getRoomFurnitureAnchor(room, 'bath').x;
    const bedX = getRoomFurnitureAnchor(room, 'bed').x;
    const studyX = getRoomFurnitureAnchor(room, 'study').x;
    const kitchenX = getRoomFurnitureAnchor(room, 'kitchen').x;

    drawFurnitureBath(bathX, baseY, room.furniture.bath || 1);
    drawFurnitureBed(bedX, baseY, room.furniture.bed || 1);
    drawFurnitureStudy(studyX, baseY, room.furniture.study || 1);
    drawFurnitureKitchen(kitchenX, baseY, room.furniture.kitchen || 1);
    drawFurnitureBalcony(r, isLeft, room.furniture.balcony || 1);

    // 3. Viền phòng (làm sáng viền nếu đang được chọn nâng cấp)
    const isSel = selectedTarget?.type === 'room' && selectedTarget.id === room.id;
    ctx.strokeStyle = isSel ? '#9DC095' : BUILDING_CONFIG.palette.outline;
    ctx.lineWidth = isSel ? 3.2 : 2.0;
    ctx.strokeRect(r.x, r.y, r.w, r.h);

    // 4. Cư dân sinh sống trong phòng (từ sprites.js)
    const actor = residentActors.get(room.id);
    if (actor && global.ChibiSprites) {
      let frame = 'idle';
      if (actor.state === 'walk') frame = Math.floor(animTime * 4.5) % 2 === 0 ? 'walk1' : 'walk2';
      else if (actor.state === 'sit') frame = 'sit';
      else if (actor.state === 'sleep') frame = 'sleep';
      else frame = Math.floor(animTime * 1.6 + room.floor) % 2 === 0 ? 'idle' : 'idle2';

      global.ChibiSprites.draw(ctx, room.tenantId, frame, actor.x, baseY + 6, {
        scale: 0.96,
        flipX: actor.facingLeft,
      });
    }

    // 5. Bong bóng tiền thuê lơ lửng khi có tiền chờ thu
    if (room.pendingRent > 0) {
      const bob = Math.sin(animTime * 3.1 + room.floor + room.side) * 3.5;
      drawBubbleTag(r.x + r.w * 0.5, r.y + 42 + bob, `● +${room.pendingRent} xu`, '#FAF0CE');
    }
  }

  // --- (1) GIƯỜNG NGỦ: Lv.1 đệm sàn -> Lv.2 giường gỗ pastel -> Lv.3 giường màn canopy ---
  function drawFurnitureBed(cx, baseY, lv) {
    if (lv === 1) {
      // Đệm đơn trải sàn mộc mạc
      drawRoundRect(cx - 38, baseY - 14, 76, 14, 6, '#EFE5D6', 1.6);
      drawRoundRect(cx - 33, baseY - 21, 20, 9, 4, '#FFFDF9', 1.4);
      drawRoundRect(cx - 10, baseY - 15, 44, 14, 5, '#D7E5D1', 1.4);
    } else if (lv === 2) {
      // Giường gỗ bo tròn, chăn kẻ pastel & tab đầu giường
      drawRoundRect(cx - 42, baseY - 38, 12, 38, 5, '#C99E76', 1.6);
      drawRoundRect(cx - 40, baseY - 22, 82, 20, 6, '#D9B18A', 1.6);
      drawRoundRect(cx - 34, baseY - 29, 72, 14, 6, '#FFFDF9', 1.5);
      drawRoundRect(cx - 12, baseY - 30, 52, 18, 6, '#F3C6C6', 1.5);
      drawRoundRect(cx - 32, baseY - 34, 18, 9, 4, '#FAF0CE', 1.4);
    } else {
      // Lv.3: Giường canopy có khung màn pastel, đèn ngủ ấm & thảm tròn
      ctx.fillStyle = '#EBF4E8';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 5, 44, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Cột màn 2 bên & mái rủ pastel
      strokeStyleSoft(2.0);
      ctx.beginPath();
      ctx.moveTo(cx - 42, baseY); ctx.lineTo(cx - 42, baseY - 78);
      ctx.moveTo(cx + 42, baseY); ctx.lineTo(cx + 42, baseY - 78);
      ctx.moveTo(cx - 44, baseY - 78); ctx.lineTo(cx + 44, baseY - 78);
      ctx.stroke();
      // Màn rủ mềm 2 góc
      ctx.fillStyle = 'rgba(243, 198, 198, 0.45)';
      ctx.beginPath();
      ctx.moveTo(cx - 42, baseY - 78);
      ctx.quadraticCurveTo(cx - 24, baseY - 58, cx - 42, baseY - 34);
      ctx.moveTo(cx + 42, baseY - 78);
      ctx.quadraticCurveTo(cx + 24, baseY - 58, cx + 42, baseY - 34);
      ctx.fill();
      // Đèn dây nhỏ trên đỉnh khung
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = '#F6DF9B';
        ctx.beginPath();
        ctx.arc(cx + i * 16, baseY - 73 + Math.abs(i) * 1.2, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Thân giường bọc nệm + chăn 2 lớp
      drawRoundRect(cx - 42, baseY - 24, 84, 22, 7, '#CFA27A', 1.7);
      drawRoundRect(cx - 36, baseY - 34, 74, 17, 6, '#FFFDF9', 1.5);
      drawRoundRect(cx - 10, baseY - 35, 50, 20, 6, '#A8CEB4', 1.5);
      drawRoundRect(cx - 34, baseY - 40, 17, 10, 4, '#F3C6C6', 1.4);
      drawRoundRect(cx - 19, baseY - 39, 13, 8, 4, '#F6DF9B', 1.3);
    }
  }

  // --- (2) GÓC BẾP: Lv.1 kệ mini -> Lv.2 tủ bếp hơi ấm -> Lv.3 đảo bếp & lò nướng ---
  function drawFurnitureKitchen(cx, baseY, lv) {
    if (lv === 1) {
      drawRoundRect(cx - 30, baseY - 34, 60, 34, 5, '#E2C9AE', 1.6);
      drawRoundRect(cx - 32, baseY - 38, 64, 6, 3, '#FFFDF9', 1.4);
      // Ấm nước nhỏ
      drawRoundRect(cx - 12, baseY - 50, 18, 12, 5, '#A5C7DC', 1.4);
    } else if (lv === 2) {
      drawRoundRect(cx - 38, baseY - 38, 76, 38, 6, '#C8DFC2', 1.6);
      drawRoundRect(cx - 40, baseY - 43, 80, 7, 3, '#FFFDF9', 1.5);
      // Tủ gia vị treo
      drawRoundRect(cx - 32, baseY - 76, 64, 18, 5, '#F5EFE6', 1.4);
      // Nồi súp tỏa hơi nhẹ
      drawRoundRect(cx - 14, baseY - 56, 22, 13, 4, '#F3C6C6', 1.4);
      ctx.strokeStyle = 'rgba(170,150,140,0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const wv = Math.sin(animTime * 2.5) * 2.5;
      ctx.moveTo(cx - 4, baseY - 58);
      ctx.quadraticCurveTo(cx - 4 + wv, baseY - 66, cx - 4 - wv, baseY - 71);
      ctx.stroke();
    } else {
      // Lv.3: Tủ treo 2 cánh, lò nướng phát ánh cam ấm & máy pha cà phê
      drawRoundRect(cx - 42, baseY - 94, 84, 28, 6, '#EBF4E8', 1.6);
      strokeStyleSoft(1.3);
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 94); ctx.lineTo(cx, baseY - 66);
      ctx.stroke();

      drawRoundRect(cx - 42, baseY - 42, 84, 42, 6, '#9DC095', 1.7);
      drawRoundRect(cx - 44, baseY - 47, 88, 7, 3, '#FFFDF9', 1.5);
      // Lò nướng ấm rực nhẹ
      drawRoundRect(cx - 14, baseY - 34, 28, 24, 4, '#FFFDF9', 1.5);
      drawRoundRect(cx - 10, baseY - 29, 20, 14, 3, '#F6CE8B', 1.2);
      // Máy pha cà phê & lọ hoa nhỏ trên mặt bếp
      drawRoundRect(cx - 35, baseY - 64, 16, 17, 4, '#F3C6C6', 1.4);
      drawRoundRect(cx + 18, baseY - 60, 16, 13, 3, '#F6DF9B', 1.4);
    }
  }

  // --- (3) BÀN HỌC & GIÁ SÁCH: Lv.1 bàn nhỏ -> Lv.2 đèn bàn kệ treo -> Lv.3 tủ sách cao ---
  function drawFurnitureStudy(cx, baseY, lv) {
    if (lv === 1) {
      drawRoundRect(cx - 32, baseY - 30, 64, 7, 3, '#D7B38E', 1.6);
      strokeStyleSoft(1.8);
      ctx.beginPath();
      ctx.moveTo(cx - 26, baseY - 23); ctx.lineTo(cx - 26, baseY);
      ctx.moveTo(cx + 26, baseY - 23); ctx.lineTo(cx + 26, baseY);
      ctx.stroke();
      // Chồng sách nhỏ
      drawRoundRect(cx - 18, baseY - 37, 20, 7, 2, '#9DC095', 1.3);
      drawRoundRect(cx - 15, baseY - 43, 16, 6, 2, '#F3C6C6', 1.3);
    } else if (lv === 2) {
      // Kệ sách treo tường nhiều sách pastel
      drawRoundRect(cx - 34, baseY - 76, 68, 8, 3, '#D9B693', 1.5);
      const bookCols = ['#F3C6C6', '#9DC095', '#A5C7DC', '#F6DF9B', '#D5C3E8'];
      for (let i = 0; i < 5; i++) {
        drawRoundRect(cx - 28 + i * 11, baseY - 93 + (i % 2) * 3, 9, 17 - (i % 2) * 3, 2, bookCols[i], 1.2);
      }
      // Bàn học có ngăn kéo + đèn bàn
      drawRoundRect(cx - 36, baseY - 34, 72, 12, 4, '#E7CFAF', 1.6);
      strokeStyleSoft(1.8);
      ctx.beginPath();
      ctx.moveTo(cx - 30, baseY - 22); ctx.lineTo(cx - 30, baseY);
      ctx.moveTo(cx + 30, baseY - 22); ctx.lineTo(cx + 30, baseY);
      ctx.stroke();
      // Đèn bàn cổ ngỗng
      strokeStyleSoft(1.6);
      ctx.beginPath();
      ctx.moveTo(cx + 22, baseY - 34);
      ctx.quadraticCurveTo(cx + 26, baseY - 52, cx + 14, baseY - 52);
      ctx.stroke();
      ctx.fillStyle = '#F6DF9B';
      ctx.beginPath();
      ctx.arc(cx + 12, baseY - 51, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Sổ tay mở
      drawRoundRect(cx - 22, baseY - 40, 24, 6, 2, '#FFFDF9', 1.2);
    } else {
      // Lv.3: Tủ sách cao kín sách + bảng ghim pinboard + máy tính + ghế xoay êm
      drawRoundRect(cx + 12, baseY - 96, 34, 96, 5, '#DFBF9B', 1.7);
      const cols = ['#F3C6C6', '#9DC095', '#F6DF9B', '#A5C7DC'];
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = baseY - 26 - shelf * 26;
        strokeStyleSoft(1.3);
        ctx.beginPath(); ctx.moveTo(cx + 13, sy); ctx.lineTo(cx + 45, sy); ctx.stroke();
        for (let b = 0; b < 3; b++) {
          drawRoundRect(cx + 16 + b * 9, sy - 16, 7.5, 16, 1.5, cols[(shelf + b) % cols.length], 1.1);
        }
      }
      // Bảng ghim ghi chú phía trên bàn
      drawRoundRect(cx - 44, baseY - 86, 48, 30, 5, '#F2DFC5', 1.5);
      drawRoundRect(cx - 39, baseY - 81, 14, 12, 2, '#FFFDF9', 1.0);
      drawRoundRect(cx - 21, baseY - 79, 18, 14, 2, '#FBEFEF', 1.0);

      // Bàn học rộng & màn hình pastel
      drawRoundRect(cx - 46, baseY - 36, 56, 36, 5, '#EFE0CC', 1.6);
      drawRoundRect(cx - 32, baseY - 54, 28, 17, 4, '#DDE9EE', 1.4);
      // Ghế xoay pastel hồng đào
      drawRoundRect(cx - 26, baseY - 24, 20, 14, 6, '#F3C6C6', 1.4);
    }
  }

  // --- (4) PHÒNG TẮM: Lv.1 vòi sen -> Lv.2 bồn tắm sứ -> Lv.3 bồn tắm bọt & vịt vàng ---
  function drawFurnitureBath(cx, baseY, lv) {
    // Tường gạch men xanh dịu phía sau khu tắm
    ctx.fillStyle = 'rgba(218, 236, 240, 0.55)';
    ctx.fillRect(cx - 34, baseY - 96, 68, 96);

    if (lv === 1) {
      // Vòi sen & rèm tắm đơn giản
      strokeStyleSoft(1.7);
      ctx.beginPath();
      ctx.moveTo(cx - 20, baseY); ctx.lineTo(cx - 20, baseY - 74);
      ctx.quadraticCurveTo(cx - 20, baseY - 82, cx - 8, baseY - 82);
      ctx.stroke();
      drawRoundRect(cx - 10, baseY - 82, 12, 5, 2, '#D5DDE0', 1.3);
      drawRoundRect(cx + 2, baseY - 78, 24, 72, 4, 'rgba(255, 253, 249, 0.85)', 1.4);
    } else if (lv === 2) {
      // Bồn tắm sứ trắng + gương tròn viền gỗ
      ctx.fillStyle = '#E8F4F8';
      ctx.beginPath();
      ctx.arc(cx, baseY - 66, 14, 0, Math.PI * 2);
      ctx.fill();
      strokeStyleSoft(1.8);
      ctx.stroke();
      drawRoundRect(cx - 30, baseY - 30, 60, 30, 11, '#FFFDF9', 1.7);
      drawRoundRect(cx - 32, baseY - 34, 64, 7, 3.5, '#EBF4E8', 1.4);
    } else {
      // Lv.3: Bồn tắm chân sư tử đầy bọt xà phòng + vịt vàng nhỏ + nến thơm
      ctx.fillStyle = '#FFFDF9';
      for (let i = -2; i <= 2; i++) {
        const puff = Math.sin(animTime * 2 + i) * 1.4;
        ctx.beginPath();
        ctx.arc(cx + i * 10, baseY - 36 + puff, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Vịt vàng nhỏ xinh
      ctx.fillStyle = '#F6DF9B';
      ctx.beginPath();
      ctx.arc(cx + 8, baseY - 43, 5.2, 0, Math.PI * 2);
      ctx.fill();
      strokeStyleSoft(1.2);
      ctx.stroke();

      // Thân bồn tắm bo cong + chân vàng đồng
      drawRoundRect(cx - 32, baseY - 34, 64, 28, 13, '#FFFDF9', 1.8);
      drawRoundRect(cx - 24, baseY - 7, 8, 7, 3, '#E8BE6B', 1.3);
      drawRoundRect(cx + 16, baseY - 7, 8, 7, 3, '#E8BE6B', 1.3);
      // Gương vòm & kệ nến thơm
      drawRoundRect(cx - 14, baseY - 88, 28, 34, 14, '#EAF5F8', 1.6);
    }
  }

  // --- (5) BAN CÔNG CÂY CẢNH: Lv.1 xương rồng -> Lv.2 chậu hoa & đèn -> Lv.3 vườn trà chiều ---
  function drawFurnitureBalcony(r, isLeft, lv) {
    const bx = r.balconyX;
    const bw = L.balconyWidth;
    const baseY = r.floorY - 12;

    // Sàn ban công nhô ra ngoài
    drawRoundRect(bx, baseY, bw, 12, 4, '#DFCBB2', 1.8);

    // Chậu cây theo cấp độ
    if (lv === 1) {
      // 1 chậu xương rồng nhỏ
      const px = bx + bw / 2;
      drawRoundRect(px - 10, baseY - 16, 20, 16, 4, '#D9997A', 1.5);
      drawRoundRect(px - 6, baseY - 34, 12, 20, 6, '#9DC095', 1.5);
    } else if (lv === 2) {
      // 2 chậu cây lá mềm + hoa pastel + đèn treo
      for (const offset of [-14, 14]) {
        const px = bx + bw / 2 + offset;
        drawRoundRect(px - 9, baseY - 15, 18, 15, 4, '#DF9F80', 1.4);
        ctx.fillStyle = '#9DC095';
        ctx.beginPath();
        ctx.arc(px, baseY - 24, 11, 0, Math.PI * 2);
        ctx.fill();
        strokeStyleSoft(1.4);
        ctx.stroke();
        ctx.fillStyle = '#F3C6C6';
        ctx.beginPath();
        ctx.arc(px - 3, baseY - 26, 3.2, 0, Math.PI * 2);
        ctx.arc(px + 4, baseY - 21, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Lv.3: Vườn nhiệt đới mini + ghế mây + dây đèn fairy lights ấm áp
      // Dây đèn treo trên mái ban công
      strokeStyleSoft(1.3);
      ctx.beginPath();
      ctx.moveTo(bx + 4, r.y + 36);
      ctx.quadraticCurveTo(bx + bw / 2, r.y + 52, bx + bw - 4, r.y + 36);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const lx = bx + 11 + i * 14;
        const ly = r.y + 42 + Math.sin((i / 3) * Math.PI) * 5;
        ctx.fillStyle = '#F6DF9B';
        ctx.beginPath();
        ctx.arc(lx, ly, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Giỏ cây rủ & bụi hoa hồng pastel
      ctx.fillStyle = '#8DB882';
      ctx.beginPath();
      ctx.arc(bx + 18, baseY - 28, 14, 0, Math.PI * 2);
      ctx.arc(bx + bw - 18, baseY - 24, 12, 0, Math.PI * 2);
      ctx.fill();
      strokeStyleSoft(1.4);
      ctx.stroke();
      // Hoa hồng phấn nhỏ
      const blooms = [[15, -32], [24, -24], [bw - 18, -28], [bw - 12, -20]];
      for (const [ox, oy] of blooms) {
        ctx.fillStyle = '#F3C6C6';
        ctx.beginPath();
        ctx.arc(bx + ox, baseY + oy, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Ghế mây đọc sách nhỏ
      drawRoundRect(bx + bw / 2 - 12, baseY - 22, 24, 22, 7, '#E8C59B', 1.5);
    }

    // Lan can ban công ở lớp trên cùng
    const railTop = baseY - (lv >= 2 ? 32 : 26);
    strokeStyleSoft(1.8);
    ctx.beginPath();
    ctx.moveTo(bx + 2, railTop);
    ctx.lineTo(bx + bw - 2, railTop);
    for (let x = bx + 6; x <= bx + bw - 6; x += 12) {
      ctx.moveTo(x, railTop);
      ctx.lineTo(x, baseY);
    }
    ctx.stroke();
  }

  function drawBubbleTag(x, y, text, bg = '#FAF0CE') {
    ctx.save();
    ctx.font = '800 12px "Nunito", sans-serif';
    const w = Math.max(58, ctx.measureText(text).width + 20);
    const h = 26;
    drawRoundRect(x - w / 2, y - h / 2, w, h, 13, bg, 1.6);
    // Mũi nhọn bong bóng
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + h / 2 - 1);
    ctx.lineTo(x, y + h / 2 + 5);
    ctx.lineTo(x + 5, y + h / 2 - 1);
    ctx.closePath();
    ctx.fill();
    strokeStyleSoft(1.5);
    ctx.stroke();

    ctx.fillStyle = BUILDING_CONFIG.palette.outline;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + 4);
    ctx.restore();
  }

  // ==========================================================================
  // 12. VẼ KHUNG TÒA NHÀ, THANG MÁY, MÁI NHÀ & TOÀN CẢNH
  // ==========================================================================
  function drawBackgroundWorld() {
    const p = BUILDING_CONFIG.palette;
    const topY = getFloorBaselineY(state.unlockedFloors) - 520;
    const skyGrad = ctx.createLinearGradient(0, topY, 0, L.groundY + 180);
    skyGrad.addColorStop(0, p.skyTop);
    skyGrad.addColorStop(1, p.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-2600, topY - 800, 5200, Math.abs(topY) + 1600);

    // Mây pastel bồng bềnh
    for (const cl of clouds) {
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.scale(cl.s, cl.s);
      ctx.fillStyle = 'rgba(255, 253, 249, 0.86)';
      ctx.beginPath();
      ctx.arc(-22, 6, 18, 0, Math.PI * 2);
      ctx.arc(0, -4, 24, 0, Math.PI * 2);
      ctx.arc(26, 6, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Đồi cỏ pastel dịu phía xa
    ctx.fillStyle = '#E5EFE0';
    ctx.beginPath();
    ctx.ellipse(-520, L.groundY + 12, 460, 72, 0, Math.PI, 0);
    ctx.ellipse(540, L.groundY + 14, 520, 82, 0, Math.PI, 0);
    ctx.fill();

    // Bãi cỏ & vỉa hè ấm phía trước tầng trệt
    ctx.fillStyle = p.groundGrass;
    ctx.fillRect(-2600, L.groundY, 5200, 460);
    ctx.fillStyle = p.sidewalk;
    ctx.fillRect(-HALF_W - 140, L.groundY, L.buildingWidth + 280, 38);
    strokeStyleSoft(2.0);
    ctx.beginPath();
    ctx.moveTo(-2600, L.groundY);
    ctx.lineTo(2600, L.groundY);
    ctx.stroke();

    // Cây cảnh & đèn đường 2 bên tòa nhà
    for (const side of [-1, 1]) {
      const tx = side * (HALF_W + 96);
      // Thân cây & tán lá tròn pastel
      drawRoundRect(tx - 6, L.groundY - 42, 12, 42, 4, '#B98C6B', 1.7);
      ctx.fillStyle = '#A8CE9F';
      ctx.beginPath();
      ctx.arc(tx, L.groundY - 62, 28, 0, Math.PI * 2);
      ctx.arc(tx - 16, L.groundY - 48, 18, 0, Math.PI * 2);
      ctx.arc(tx + 16, L.groundY - 48, 18, 0, Math.PI * 2);
      ctx.fill();
      strokeStyleSoft(1.8);
      ctx.stroke();
    }
  }

  function drawElevatorAndRoof() {
    const totalFloors = state.unlockedFloors + 1; // Bao gồm T0
    const totalH = totalFloors * L.floorHeight;
    const roofY = L.groundY - totalH;

    // Trục thang máy trung tâm xuyên suốt từ T0 -> tầng cao nhất
    ctx.fillStyle = BUILDING_CONFIG.palette.elevatorBg;
    ctx.fillRect(-HALF_ELEV, roofY, L.elevatorWidth, totalH);

    // Dây cáp thang máy mảnh
    ctx.strokeStyle = 'rgba(92, 75, 67, 0.22)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, roofY); ctx.lineTo(-8, L.groundY);
    ctx.moveTo(8, roofY); ctx.lineTo(8, L.groundY);
    ctx.stroke();

    // Bảng chỉ tầng nhỏ tại mỗi sảnh thang máy
    for (let fl = 0; fl <= state.unlockedFloors; fl++) {
      const fy = getFloorBaselineY(fl);
      drawRoundRect(-18, fy - L.floorHeight + 12, 36, 18, 7, '#FFFDF9', 1.3);
      ctx.fillStyle = BUILDING_CONFIG.palette.outline;
      ctx.font = '800 10.5px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`T${fl}`, 0, fy - L.floorHeight + 25);
    }

    // Cabin thang máy đi theo cao độ Chủ nhà (khi Chủ nhà ở gần giữa)
    const carY = landlord.y - 84;
    drawRoundRect(-HALF_ELEV + 8, carY, L.elevatorWidth - 16, 82, 8, 'rgba(229, 198, 158, 0.48)', 1.7);

    // Viền trục thang máy
    strokeStyleSoft(2.0);
    ctx.strokeRect(-HALF_ELEV, roofY, L.elevatorWidth, totalH);

    // Mái nhà Cozy Pastel trên đỉnh tầng cao nhất
    ctx.fillStyle = BUILDING_CONFIG.palette.roofMain;
    ctx.beginPath();
    ctx.moveTo(-HALF_W - 22, roofY);
    ctx.lineTo(-HALF_W + 26, roofY - 46);
    ctx.lineTo(HALF_W - 26, roofY - 46);
    ctx.lineTo(HALF_W + 22, roofY);
    ctx.closePath();
    ctx.fill();
    strokeStyleSoft(2.2);
    ctx.stroke();

    // Bảng hiệu tòa nhà trên mái
    drawRoundRect(-138, roofY - 66, 276, 36, 14, '#FFFDF9', 2.0);
    ctx.fillStyle = BUILDING_CONFIG.palette.outline;
    ctx.font = '800 14px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏡 COZY APARTMENT · Lv.${state.unlockedFloors}`, 0, roofY - 43);

    // Khung bao ngoài tòa nhà
    strokeStyleSoft(2.6);
    ctx.strokeRect(-HALF_W, roofY, L.buildingWidth, totalH);
  }

  function drawLandlordAndEffects() {
    // Vẽ Chủ nhà từ sprites.js
    if (global.ChibiSprites) {
      let frame = 'idle';
      if (landlord.moving) {
        frame = Math.floor(landlord.walkClock * 6.5) % 2 === 0 ? 'walk1' : 'walk2';
      } else {
        frame = Math.floor(animTime * 1.8) % 2 === 0 ? 'idle' : 'idle2';
      }

      // Vòng định vị pastel mềm dưới chân Chủ nhà
      ctx.fillStyle = 'rgba(157, 192, 149, 0.34)';
      ctx.beginPath();
      ctx.ellipse(landlord.x, landlord.y - 6, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      global.ChibiSprites.draw(ctx, 'landlord', frame, landlord.x, landlord.y - 4, {
        scale: 1.06,
        flipX: landlord.facingLeft,
      });
    }

    // Hạt lấp lánh (Sparkles) khi nâng cấp hoặc thu thưởng
    for (const s of sparkles) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.color;
      // Hình ngôi sao 4 cánh mềm
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? s.size : s.size * 0.38;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Chữ nổi phản hồi (+Xu, nâng cấp)
    for (const ft of floatingTexts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 13px "Nunito", sans-serif';
      const w = ctx.measureText(ft.text).width + 20;
      drawRoundRect(ft.x - w / 2, ft.y - 13, w, 26, 13, ft.bg, 1.4);
      ctx.fillStyle = ft.color;
      ctx.textAlign = 'center';
      ctx.fillText(ft.text, ft.x, ft.y + 4);
      ctx.restore();
    }
  }

  function render() {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    drawBackgroundWorld();
    drawGroundFloorFacilities();
    for (const room of state.rooms) {
      drawRoomInterior(room);
    }
    drawElevatorAndRoof();
    drawLandlordAndEffects();

    ctx.restore();
  }

  // ==========================================================================
  // 13. TƯƠNG TÁC CHUỘT / CHẠM & ZOOM TRÊN CANVAS
  // ==========================================================================
  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - viewW / 2) / camera.zoom + camera.x,
      y: (sy - viewH / 2) / camera.zoom + camera.y,
    };
  }

  function handleCanvasClick(worldX, worldY) {
    // 1. Kiểm tra click vào tầng nào (T0 -> unlockedFloors)
    const totalH = (state.unlockedFloors + 1) * L.floorHeight;
    const roofY = L.groundY - totalH;

    // Click vào bảng hiệu trên mái nhà -> Mở bảng Lên cấp / Mở tầng mới
    if (worldX >= -145 && worldX <= 145 && worldY >= roofY - 70 && worldY <= roofY) {
      openInspector({ type: 'levelup' });
      return;
    }

    if (worldY > L.groundY + 12 || worldY < roofY) return;
    if (worldX < -HALF_W - L.balconyWidth || worldX > HALF_W + L.balconyWidth) return;

    const clickedFloor = Math.max(
      0,
      Math.min(state.unlockedFloors, Math.floor((L.groundY - worldY) / L.floorHeight))
    );

    // 2. Click ở Tầng Trệt (T0): xác định khu tiện ích & điều Chủ nhà tới
    if (clickedFloor === 0) {
      for (const f of BUILDING_CONFIG.facilities) {
        const rect = getFacilityRect(f.slot);
        if (worldX >= rect.x && worldX <= rect.x + rect.w) {
          const targetX = clampLandlordX(worldX);
          if (f.id === 'courier' && state.parcels.length > 0) {
            // Chạm trực tiếp bưu kiện -> Chủ nhà chạy tới thu ngay
            sendLandlordTo(targetX, 0, () => collectParcelsAtCourier(1));
          } else {
            sendLandlordTo(targetX, 0);
            openInspector({ type: 'facility', id: f.id });
          }
          camera.followLandlord = true;
          return;
        }
      }
      sendLandlordTo(clampLandlordX(worldX), 0);
      return;
    }

    // 3. Click vào căn hộ trên các tầng T1+
    const side = worldX < 0 ? 0 : 1;
    const room = state.rooms.find((r) => r.floor === clickedFloor && r.side === side);
    if (!room) return;

    const rRect = getRoomRect(room.floor, room.side);
    const bubbleX = rRect.x + rRect.w * 0.5;
    const bubbleY = rRect.y + 42;
    const clickedBubble = room.pendingRent > 0 && Math.hypot(worldX - bubbleX, worldY - bubbleY) < 42;

    if (clickedBubble) {
      // Chủ nhà di chuyển tới chạm thu tiền thuê trực tiếp
      sendLandlordTo(bubbleX, room.floor, () => collectRoomRent(room, 1));
    } else {
      sendLandlordTo(clampLandlordX(worldX), room.floor);
      openInspector({ type: 'room', id: room.id });
    }
    camera.followLandlord = true;
  }

  function bindCanvasControls() {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      camera.isDragging = true;
      camera.dragMoved = false;
      camera.dragStartX = e.clientX;
      camera.dragStartY = e.clientY;
      camera.camStartX = camera.targetX;
      camera.camStartY = camera.targetY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!camera.isDragging) return;
      const dx = e.clientX - camera.dragStartX;
      const dy = e.clientY - camera.dragStartY;
      if (Math.hypot(dx, dy) > 6) {
        camera.dragMoved = true;
        camera.followLandlord = false;
        camera.targetX = camera.camStartX - dx / camera.zoom;
        camera.targetY = camera.camStartY - dy / camera.zoom;
      }
    });

    canvas.addEventListener('pointerup', (e) => {
      if (!camera.isDragging) return;
      camera.isDragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      if (!camera.dragMoved) {
        const w = screenToWorld(e.clientX, e.clientY);
        handleCanvasClick(w.x, w.y);
      }
    });

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom(camera.targetZoom + delta);
    }, { passive: false });

    // Phím tắt + / - để zoom nhanh ngoài nút bấm
    global.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom(camera.targetZoom + 0.12);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom(camera.targetZoom - 0.12);
      } else if (e.key === 'Escape' && selectedTarget) {
        closeInspector();
      }
    });
  }

  // ==========================================================================
  // 14. KHỞI CHẠY MODULE & VÒNG LẶP 60FPS
  // ==========================================================================
  function resizeCanvas() {
    if (!canvas) return;
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
  }

  let lastTs = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    // Khởi tạo cache toàn bộ 12 nhân vật từ sprites.js (chạy 60fps bằng drawImage)
    if (global.ChibiSprites && typeof global.ChibiSprites.preloadAll === 'function') {
      global.ChibiSprites.preloadAll();
    }

    syncResidentActors();
    injectStylesAndUI();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    bindCanvasControls();

    // Đồng bộ Cấp độ tòa nhà & tốc độ sinh xu ngoại tuyến với CozyBridge (srs.js)
    if (global.CozyBridge) {
      global.CozyBridge.updateState({ buildingLevel: state.unlockedFloors });
      syncCoinsPerMinuteToBridge();

      global.CozyBridge.on('collect', handleSpaceCollectX2);
      global.CozyBridge.on('upgrade', handleUpgradeKeyE);
      global.CozyBridge.on('stateChange', () => {
        renderFloorRail();
        if (selectedTarget) renderInspector();
      });
    }

    // Theo dõi nhẹ số từ đạt SRS Cấp 2+ để cập nhật nút mở tầng mới ngay khi ôn xong
    let lastSrsLv2 = getSrsLv2Count();
    setInterval(() => {
      const cur = getSrsLv2Count();
      if (cur !== lastSrsLv2) {
        lastSrsLv2 = cur;
        renderFloorRail();
        if (selectedTarget?.type === 'levelup') renderInspector();
      }
    }, 1000);

    // Căn camera ban đầu ngắm đẹp Tầng Trệt (T0) & Tầng 1 (T1)
    camera.x = camera.targetX = 0;
    camera.y = camera.targetY = -L.floorHeight;
    renderFloorRail();
    requestAnimationFrame(loop);
  }

  // Xuất API sạch để dễ mở rộng thêm các bước sau (cư dân AI, tâm sự, ghép đôi...)
  global.BUILDING_CONFIG = BUILDING_CONFIG;
  global.BuildingEngine = {
    CONFIG: BUILDING_CONFIG,
    getState: () => state,
    getLandlord: () => landlord,
    getRoomRentPerCycle,
    getSrsLv2Count,
    sendLandlordTo,
    openInspector,
    closeInspector,
    setZoom,
    save: saveBuildingState,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
