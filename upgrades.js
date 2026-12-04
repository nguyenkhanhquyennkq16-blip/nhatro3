/**
 * ============================================================================
 * COZY APARTMENT — 2.5D HOUSE FURNITURE UPGRADES & TOWN LEVEL-UP (upgrades.js)
 * ============================================================================
 * Module độc lập tương thích 100% với 6 file hiện có:
 *   - index.html, style.css
 *   - sprites.js   (window.ChibiSprites — 18 nhân vật Chibi 2x)
 *   - srs.js       (window.SRS, window.CozyBridge)
 *   - building.js  (window.TOWN_STATE, window.BUILDING_CONFIG, window.BuildingEngine)
 *   - town-map.js  (window.TOWN_MAP_CONFIG, window.TownMapEngine)
 *
 * Bảo toàn tuyệt đối các khóa localStorage cũ.
 * Dữ liệu nâng cấp nội thất & thu nhập nhà lưu tách biệt tại: cozy_apt_upgrades_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. UPGRADES_CONFIG — CẤU HÌNH NỘI THẤT 3 CẤP & MỐC THĂNG CẤP LV.1 -> LV.10
  // ==========================================================================
  const UPGRADES_CONFIG = {
    storageKey: 'cozy_apt_upgrades_v1',

    palette: {
      outline: '#5C4B43',
      milk: '#FFFDF9',
      cream: '#FAF6F0',
      sage: '#9DC095',
      sageSoft: '#EBF4E8',
      peach: '#F3C6C6',
      peachSoft: '#FBEFEF',
      butter: '#F6DF9B',
      muted: '#8B776D',
    },

    economy: {
      baseRentPerHour: 40,       // Tiền thuê/giờ cơ bản của 1 căn nhà Lv.1
      payoutCycleSeconds: 20,    // Mỗi 20s tích lũy 1 lượt tiền thuê chờ thu trên nhà
      maxPendingStacks: 4,       // Tối đa 4 lượt cộng dồn mỗi nhà
      srsMasteredReps: 2,        // Ngưỡng SRS Cấp 2+ (reps >= 2 trong srs.js)
    },

    // 4 món đồ nội thất trong mỗi căn nhà — mỗi món 3 cấp độ vẽ 2.5D khác hẳn nhau
    furniture: [
      {
        id: 'bed',
        name: 'Giường ngủ',
        icon: '🛏️',
        maxLevel: 3,
        upgradeCosts: [0, 55, 140],
        rentPerHour: [10, 26, 52],
        heartBonus: [0, 3, 7],
        levelNames: ['Giường đệm đơn sơ', 'Giường gỗ chăn mây', 'Giường Luxury có rèm'],
      },
      {
        id: 'kitchen',
        name: 'Góc bếp / Bàn ăn',
        icon: '🍳',
        maxLevel: 3,
        upgradeCosts: [0, 60, 150],
        rentPerHour: [10, 28, 56],
        heartBonus: [0, 3, 7],
        levelNames: ['Kệ bếp mini mộc', 'Bếp ấm & Bàn ăn nhỏ', 'Đảo bếp & Lò nướng'],
      },
      {
        id: 'study',
        name: 'Bàn học & Kệ sách',
        icon: '📚',
        maxLevel: 3,
        upgradeCosts: [0, 50, 135],
        rentPerHour: [10, 24, 48],
        heartBonus: [0, 4, 8],
        levelNames: ['Bàn gỗ đơn sơ', 'Bàn đèn & Kệ sách treo', 'Tủ sách cao & Góc học'],
      },
      {
        id: 'bath',
        name: 'Phòng tắm',
        icon: '🛁',
        maxLevel: 3,
        upgradeCosts: [0, 65, 160],
        rentPerHour: [10, 28, 58],
        heartBonus: [0, 4, 8],
        levelNames: ['Vòi sen rèm mỏng', 'Bồn tắm sứ tròn', 'Bồn tắm bọt cổ điển'],
      },
    ],

    // 10 mốc cấp độ Thị Trấn (Lv.1 -> Lv.10) kèm quà mở khóa rõ ràng cho tấm thiệp chúc mừng
    // Yêu cầu lên cấp: Tổng cấp nội thất + Tổng cấp tiện ích + Số từ vựng đạt SRS Cấp 2+
    milestones: [
      {
        targetLevel: 2,
        title: 'Phố Trọ Khởi Sắc',
        reqFurnitureLevels: 15, // 3 nhà sẵn có = 12 -> nâng thêm 3 cấp nội thất
        reqFacilityLevels: 2,   // Nâng Lễ Tân lên Lv.2
        reqSrsLv2: 2,
        bonusCoins: 120,
        bonusHearts: 10,
        unlockedLotText: 'Tháo rào chắn Lô 201 (Góc Cà Phê & Nhà Trọ)',
        unlockedFacilityText: 'Mở cửa & sáng đèn: Tiệm Giặt Sấy Tự Động (Lv.2)',
        unlockedTenants: [
          { spriteId: 'baker', name: 'Thợ làm bánh', note: 'Thích bếp ấm & bánh thơm' },
          { spriteId: 'officeLady', name: 'Cô nàng công sở', note: 'Cần phòng gọn & cà phê sáng' },
        ],
      },
      {
        targetLevel: 3,
        title: 'Góc Phố Thơm Cà Phê',
        reqFurnitureLevels: 20,
        reqFacilityLevels: 4,
        reqSrsLv2: 4,
        bonusCoins: 180,
        bonusHearts: 12,
        unlockedLotText: 'Nâng chuẩn khu phố — Tăng +10% trần tiền thuê toàn khu',
        unlockedFacilityText: 'Mở cửa & sáng đèn: Khu Ăn Uống & Cà Phê ngoài trời (Lv.3)',
        unlockedTenants: [
          { spriteId: 'foodCritic', name: 'Nhà phê bình ẩm thực', note: 'Đam mê quán cà phê & góc bếp xịn' },
          { spriteId: 'grandma', name: 'Bà cụ đan len', note: 'Yêu không gian yên bình' },
        ],
      },
      {
        targetLevel: 4,
        title: 'Khu Trọ Sân Vườn',
        reqFurnitureLevels: 26,
        reqFacilityLevels: 6,
        reqSrsLv2: 6,
        bonusCoins: 240,
        bonusHearts: 15,
        unlockedLotText: 'Tháo rào chắn Lô 202 (Khu Trọ Sân Vườn)',
        unlockedFacilityText: 'Mở rộng dịch vụ phố trọ — Tăng tốc tích lũy tiền thuê',
        unlockedTenants: [
          { spriteId: 'musician', name: 'Nhạc công indie', note: 'Ưa phòng đẹp & tiệm giặt ủi nhanh' },
          { spriteId: 'milkTeaLady', name: 'Tiểu thư trà sữa', note: 'Yêu phong cách pastel lãng mạn' },
        ],
      },
      {
        targetLevel: 5,
        title: 'Phố Trọ Năng Động',
        reqFurnitureLevels: 32,
        reqFacilityLevels: 7,
        reqSrsLv2: 8,
        bonusCoins: 320,
        bonusHearts: 18,
        unlockedLotText: 'Quy hoạch mở rộng đại lộ Đông — chuẩn bị cho biệt thự mới',
        unlockedFacilityText: 'Mở cửa & sáng đèn: Phòng Tập Gym & Yoga (Lv.5)',
        unlockedTenants: [
          { spriteId: 'gymCoach', name: 'HLV Gym', note: 'Khách ruột của Phòng Gym & Yoga' },
          { spriteId: 'handyman', name: 'Thợ sửa chữa', note: 'Nhiệt tình giúp đỡ cả khu phố' },
        ],
      },
      {
        targetLevel: 6,
        title: 'Phố Nắng Thanh Bình',
        reqFurnitureLevels: 38,
        reqFacilityLevels: 8,
        reqSrsLv2: 10,
        bonusCoins: 420,
        bonusHearts: 20,
        unlockedLotText: 'Tháo rào chắn Lô 203 (Nhà Trọ Phố Nắng)',
        unlockedFacilityText: 'Toàn bộ 4 khu tiện ích đạt trạng thái sáng đèn sôi động',
        unlockedTenants: [
          { spriteId: 'lady', name: 'Tiểu thư hoa', note: 'Trả giá thuê cao cho nội thất Lv.2+' },
          { spriteId: 'streamer', name: 'Nữ Streamer', note: 'Cần góc bàn học & kệ sách xịn' },
        ],
      },
      {
        targetLevel: 7,
        title: 'Khu Dân Cư Kiểu Mẫu',
        reqFurnitureLevels: 46,
        reqFacilityLevels: 9,
        reqSrsLv2: 12,
        bonusCoins: 520,
        bonusHearts: 22,
        unlockedLotText: 'Nâng cấp cảnh quan vỉa hè — Thưởng danh hiệu Phố Sạch Đẹp',
        unlockedFacilityText: 'Tăng hiệu suất thưởng giá thuê từ các tiện ích Lv.3',
        unlockedTenants: [
          { spriteId: 'cozyguy', name: 'Chàng trai Hoodie', note: 'Yêu căn phòng ấm áp & cacao nóng' },
          { spriteId: 'developer', name: 'Lập trình viên', note: 'Khách thuê lâu dài, trả thuê đều' },
        ],
      },
      {
        targetLevel: 8,
        title: 'Khu Biệt Thự Pastel Đông',
        reqFurnitureLevels: 54,
        reqFacilityLevels: 10,
        reqSrsLv2: 14,
        bonusCoins: 680,
        bonusHearts: 26,
        unlockedLotText: 'Tháo rào chắn Lô 301 (Biệt Thự Pastel Đông)',
        unlockedFacilityText: 'Dịch vụ chăm sóc cư dân VIP hoạt động toàn thời gian',
        unlockedTenants: [
          { spriteId: 'idol', name: 'Ca sĩ Idol', note: 'Khách hạng sang yêu phòng tắm bọt Lv.3' },
          { spriteId: 'streamer', name: 'Nữ Streamer VIP', note: 'Sẵn sàng thuê căn hộ cao cấp' },
        ],
      },
      {
        targetLevel: 9,
        title: 'Thị Trấn Đáng Sống',
        reqFurnitureLevels: 62,
        reqFacilityLevels: 11,
        reqSrsLv2: 16,
        bonusCoins: 850,
        bonusHearts: 30,
        unlockedLotText: 'Hoàn thiện hạ tầng cao cấp trước khi mở Dinh Thự Phố Trọ',
        unlockedFacilityText: 'Hệ sinh thái tiện ích đạt chuẩn 5 sao Cozy Town',
        unlockedTenants: [
          { spriteId: 'manager', name: 'Chú quản lý cấp cao', note: 'Trả tiền thuê cao & thưởng thêm tim' },
          { spriteId: 'milkTeaLady', name: 'Tiểu thư trà sữa VIP', note: 'Yêu thích mọi góc phố pastel' },
        ],
      },
      {
        targetLevel: 10,
        title: 'Dinh Thự Phố Trọ Đỉnh Cao',
        reqFurnitureLevels: 70,
        reqFacilityLevels: 12,
        reqSrsLv2: 18,
        bonusCoins: 1200,
        bonusHearts: 40,
        unlockedLotText: 'Tháo rào chắn Lô 302 (Dinh Thự Phố Trọ VIP) — Hoàn thiện 8/8 lô nhà!',
        unlockedFacilityText: 'Mở khóa danh hiệu Thị Trấn Hoàn Mỹ Lv.10 (+25% thưởng thu nhập)',
        unlockedTenants: [
          { spriteId: 'vipBusinessman', name: 'Doanh nhân VIP', note: 'Khách thuê đỉnh cao trả giá thuê cực lớn' },
          { spriteId: 'idol', name: 'Ngôi sao phòng trà', note: 'Cư dân danh dự của Cozy Town' },
        ],
      },
    ],
  };

  // ==========================================================================
  // 2. QUẢN LÝ TRẠNG THÁI NÂNG CẤP RIÊNG (cozy_apt_upgrades_v1)
  // ==========================================================================
  function createDefaultHouseUpgrade() {
    return {
      furniture: { bed: 1, kitchen: 1, study: 1, bath: 1 },
      pendingRent: 14, // Có sẵn 1 ít xu chờ thu để người chơi thấy hiệu ứng ngay
      pendingStacks: 1,
      rentTimer: 5,
    };
  }

  function createDefaultUpgradeState() {
    const houses = {};
    const lots = global.BUILDING_CONFIG?.lotTemplates || [];
    for (const lot of lots) {
      houses[lot.id] = createDefaultHouseUpgrade();
    }
    return { houses };
  }

  function loadUpgradeState() {
    const fallback = createDefaultUpgradeState();
    try {
      const raw = localStorage.getItem(UPGRADES_CONFIG.storageKey);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.houses !== 'object') return fallback;

      const merged = { houses: {} };
      const lots = global.BUILDING_CONFIG?.lotTemplates || [];
      for (const lot of lots) {
        const saved = parsed.houses[lot.id];
        if (!saved) {
          merged.houses[lot.id] = createDefaultHouseUpgrade();
        } else {
          const furn = {};
          for (const ft of UPGRADES_CONFIG.furniture) {
            const lv = Number(saved.furniture?.[ft.id]);
            furn[ft.id] = Number.isFinite(lv) ? Math.max(1, Math.min(ft.maxLevel, lv)) : 1;
          }
          merged.houses[lot.id] = {
            furniture: furn,
            pendingRent: Number.isFinite(saved.pendingRent) ? Math.max(0, saved.pendingRent) : 0,
            pendingStacks: Number.isFinite(saved.pendingStacks) ? Math.max(0, saved.pendingStacks) : 0,
            rentTimer: Number.isFinite(saved.rentTimer) ? Math.max(0, saved.rentTimer) : 0,
          };
        }
      }
      return merged;
    } catch {
      return fallback;
    }
  }

  let upState = null;

  function ensureHouseEntry(lotId) {
    if (!upState) upState = loadUpgradeState();
    if (!upState.houses[lotId]) {
      upState.houses[lotId] = createDefaultHouseUpgrade();
    }
    return upState.houses[lotId];
  }

  function saveUpgradeState() {
    if (!upState) return;
    try {
      localStorage.setItem(UPGRADES_CONFIG.storageKey, JSON.stringify(upState));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. TÍNH TOÁN GIÁ THUÊ/GIỜ, TỔNG CẤP NỘI THẤT, TIỆN ÍCH & SRS CẤP 2+
  // ==========================================================================
  function getLots() {
    return global.BUILDING_CONFIG?.lotTemplates || [];
  }

  function getTownLevel() {
    return global.TOWN_STATE?.level || global.BuildingEngine?.getTownState?.()?.level || 1;
  }

  function isLotUnlocked(lot) {
    const ts = global.TOWN_STATE || global.BuildingEngine?.getTownState?.();
    if (!ts) return lot.unlockLevel <= 1;
    return (Array.isArray(ts.unlockedLots) && ts.unlockedLots.includes(lot.id)) || ts.level >= lot.unlockLevel;
  }

  function getUnlockedLots() {
    return getLots().filter(isLotUnlocked);
  }

  function getFacilityRentBoostPct() {
    if (global.TownMapEngine && typeof global.TownMapEngine.getTotalRentBoostPct === 'function') {
      return global.TownMapEngine.getTotalRentBoostPct();
    }
    return 0;
  }

  function getTownBonusMultiplier() {
    const lv = getTownLevel();
    let mult = 1;
    if (lv >= 3) mult += 0.10;
    if (lv >= 10) mult += 0.25;
    return mult;
  }

  function getHouseRentPerHour(lotId) {
    const entry = ensureHouseEntry(lotId);
    let base = UPGRADES_CONFIG.economy.baseRentPerHour;
    for (const ft of UPGRADES_CONFIG.furniture) {
      const lv = Math.min(ft.maxLevel, Math.max(1, entry.furniture[ft.id] || 1));
      base += ft.rentPerHour[lv - 1] || 0;
    }
    const facBoost = 1 + getFacilityRentBoostPct() / 100;
    return Math.round(base * facBoost * getTownBonusMultiplier());
  }

  function getHouseRentPerCycle(lotId) {
    // 1 lượt thu nhanh trên bản đồ tương đương ~1/5 giờ thu nhập để cảm giác tăng trưởng rõ rệt
    return Math.max(10, Math.round(getHouseRentPerHour(lotId) / 4.5));
  }

  function getTotalFurnitureLevels() {
    let total = 0;
    for (const lot of getUnlockedLots()) {
      const entry = ensureHouseEntry(lot.id);
      for (const ft of UPGRADES_CONFIG.furniture) {
        total += entry.furniture[ft.id] || 1;
      }
    }
    return total;
  }

  function getTotalFacilityLevels() {
    if (global.TOWN_MAP_CONFIG && global.TownMapEngine) {
      const tmState = global.TownMapEngine.getState();
      let sum = 0;
      for (const fac of global.TOWN_MAP_CONFIG.facilities) {
        if (global.TownMapEngine.isFacilityUnlocked(fac)) {
          sum += tmState.facilities?.[fac.id]?.level || 1;
        }
      }
      return sum;
    }
    return 1;
  }

  function getSrsLv2Count() {
    if (!global.SRS || typeof global.SRS.getAllWords !== 'function') return 0;
    const minReps = UPGRADES_CONFIG.economy.srsMasteredReps;
    return global.SRS.getAllWords().filter((w) => (w.reps || 0) >= minReps).length;
  }

  function getNextMilestoneStatus() {
    const curLv = getTownLevel();
    if (curLv >= 10) {
      return { isMax: true, curLv, ready: false };
    }
    const ms = UPGRADES_CONFIG.milestones.find((m) => m.targetLevel === curLv + 1);
    if (!ms) return { isMax: true, curLv, ready: false };

    const furnNow = getTotalFurnitureLevels();
    const facNow = getTotalFacilityLevels();
    const srsNow = getSrsLv2Count();

    const furnOk = furnNow >= ms.reqFurnitureLevels;
    const facOk = facNow >= ms.reqFacilityLevels;
    const srsOk = srsNow >= ms.reqSrsLv2;

    return {
      isMax: false,
      curLv,
      milestone: ms,
      furnNow,
      facNow,
      srsNow,
      furnOk,
      facOk,
      srsOk,
      ready: furnOk && facOk && srsOk,
    };
  }

  function syncOfflineEarningsRate() {
    if (!global.CozyBridge || typeof global.CozyBridge.setCoinsPerMinute !== 'function') return;
    let totalHourly = 0;
    for (const lot of getUnlockedLots()) {
      totalHourly += getHouseRentPerHour(lot.id);
    }
    const perMin = Math.max(4, Math.round(totalHourly / 15));
    global.CozyBridge.setCoinsPerMinute(perMin);
  }

  // ==========================================================================
  // 4. TIỆN ÍCH VẼ 2.5D ISOMETRIC CHO 4 MÓN ĐỒ NỘI THẤT × 3 CẤP ĐỘ (LV.1 -> LV.3)
  // ==========================================================================
  let animTime = 0;

  function isoToWorld(gx, gy) {
    if (global.BuildingEngine && typeof global.BuildingEngine.isoToWorld === 'function') {
      return global.BuildingEngine.isoToWorld(gx, gy);
    }
    return { x: (gx - gy) * 46, y: (gx + gy) * 23 };
  }

  function worldToIso(wx, wy) {
    if (global.BuildingEngine && typeof global.BuildingEngine.worldToIso === 'function') {
      return global.BuildingEngine.worldToIso(wx, wy);
    }
    const a = wx / 46;
    const b = wy / 23;
    return { gx: (a + b) / 2, gy: (b - a) / 2 };
  }

  function setOutline(ctx, w = 1.45) {
    ctx.strokeStyle = UPGRADES_CONFIG.palette.outline;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function fillPoly(ctx, pts, fill, strokeW = 0) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setOutline(ctx, strokeW);
      ctx.stroke();
    }
  }

  function drawIsoQuad(ctx, gx, gy, w, d, fill, strokeW = 0, elev = 0) {
    const p0 = isoToWorld(gx, gy);
    const p1 = isoToWorld(gx + w, gy);
    const p2 = isoToWorld(gx + w, gy + d);
    const p3 = isoToWorld(gx, gy + d);
    if (elev !== 0) {
      p0.y -= elev; p1.y -= elev; p2.y -= elev; p3.y -= elev;
    }
    fillPoly(ctx, [p0, p1, p2, p3], fill, strokeW);
  }

  function drawIsoBox(ctx, gx, gy, w, d, h, colors, strokeW = 1.35, baseElev = 0) {
    const t0 = isoToWorld(gx, gy);
    const t1 = isoToWorld(gx + w, gy);
    const t2 = isoToWorld(gx + w, gy + d);
    const t3 = isoToWorld(gx, gy + d);

    const top = [
      { x: t0.x, y: t0.y - baseElev - h },
      { x: t1.x, y: t1.y - baseElev - h },
      { x: t2.x, y: t2.y - baseElev - h },
      { x: t3.x, y: t3.y - baseElev - h },
    ];
    const leftFace = [
      { x: t3.x, y: t3.y - baseElev - h },
      { x: t2.x, y: t2.y - baseElev - h },
      { x: t2.x, y: t2.y - baseElev },
      { x: t3.x, y: t3.y - baseElev },
    ];
    const rightFace = [
      { x: t2.x, y: t2.y - baseElev - h },
      { x: t1.x, y: t1.y - baseElev - h },
      { x: t1.x, y: t1.y - baseElev },
      { x: t2.x, y: t2.y - baseElev },
    ];

    fillPoly(ctx, leftFace, colors.left, strokeW);
    fillPoly(ctx, rightFace, colors.right, strokeW);
    fillPoly(ctx, top, colors.top, strokeW);
  }

  function drawIsoFace(ctx, gx1, gy1, gx2, gy2, h, fill, strokeW = 1.3, baseElev = 0) {
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    fillPoly(
      ctx,
      [
        { x: a.x, y: a.y - baseElev - h },
        { x: b.x, y: b.y - baseElev - h },
        { x: b.x, y: b.y - baseElev },
        { x: a.x, y: a.y - baseElev },
      ],
      fill,
      strokeW
    );
  }

  // --- (1) GIƯỜNG NGỦ 2.5D: Lv.1 đệm đơn sơ -> Lv.2 giường gỗ chăn mây -> Lv.3 giường Luxury có rèm ---
  function drawUpgradedBed(ctx, lot, lv) {
    const bx = lot.gx + 0.18;
    const by = lot.gy + 0.25;

    if (lv <= 1) return; // Lv.1 giữ nguyên giường đơn sơ sẵn có của building.js

    // Lót nhẹ mảng sàn gỗ sạch dưới chân giường để đè trọn mẫu cũ
    drawIsoQuad(ctx, bx - 0.06, by - 0.06, 1.44, 1.05, '#E5CAA9', 0);

    if (lv === 2) {
      // Lv.2: Giường gỗ ấm có tab đầu giường đèn ngủ & chăn mây bồng bềnh pastel
      drawIsoBox(bx, by, 1.32, 0.9, 12, {
        top: '#FFFDF9', left: '#CF9F76', right: '#B88961',
      }, 1.4);
      // Đầu giường vòm gỗ ấm
      drawIsoBox(bx, by, 0.18, 0.9, 25, {
        top: '#E6BE96', left: '#CC9C72', right: '#B6865D',
      }, 1.4);
      // 2 gối tròn mềm
      drawIsoBox(bx + 0.2, by + 0.08, 0.3, 0.34, 5.5, {
        top: '#FFFDF9', left: '#F3EAE0', right: '#E5D8CA',
      }, 1.1, 12);
      drawIsoBox(bx + 0.2, by + 0.48, 0.3, 0.34, 5.5, {
        top: '#FAF0CE', left: '#EFE1B5', right: '#DFCFA0',
      }, 1.1, 12);
      // Chăn mây bồng bềnh nhiều gợn phồng pastel
      drawIsoBox(bx + 0.5, by + 0.02, 0.82, 0.86, 6, {
        top: '#F5CAD0', left: '#E4B1B8', right: '#D39DA5',
      }, 1.3, 12);
      const puffPt = isoToWorld(bx + 0.92, by + 0.45);
      ctx.fillStyle = 'rgba(255, 253, 249, 0.55)';
      ctx.beginPath();
      ctx.ellipse(puffPt.x - 6, puffPt.y - 19, 10, 5, -0.25, 0, Math.PI * 2);
      ctx.ellipse(puffPt.x + 8, puffPt.y - 17, 9, 4.5, -0.25, 0, Math.PI * 2);
      ctx.fill();

      // Tab đầu giường nhỏ + đèn ngủ ấm bên cạnh
      drawIsoBox(bx + 0.04, by + 0.98, 0.38, 0.36, 13, {
        top: '#E9CFAF', left: '#CFA983', right: '#B9946E',
      }, 1.2);
      const lampPt = isoToWorld(bx + 0.23, by + 1.16);
      ctx.fillStyle = '#F6DF9B';
      setOutline(ctx, 1.2);
      ctx.beginPath();
      ctx.arc(lampPt.x, lampPt.y - 18, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Lv.3: Giường Luxury 4 cột gỗ + rèm canopy pastel rủ mềm + đèn dây vàng lung linh
      // Thảm lông trắng sữa dưới chân giường
      drawIsoQuad(ctx, bx - 0.05, by - 0.02, 1.46, 1.14, '#FFFDF9', 1.1);
      drawIsoQuad(ctx, bx + 0.02, by + 0.04, 1.32, 1.0, '#EBF4E8', 0);

      // Thân giường bọc nệm cao sang trọng
      drawIsoBox(bx, by, 1.35, 0.94, 14, {
        top: '#FFFDF9', left: '#C9966C', right: '#B27E55',
      }, 1.45);
      drawIsoBox(bx, by, 0.18, 0.94, 28, {
        top: '#E5BC93', left: '#C9966C', right: '#B27E55',
      }, 1.4);
      // Gối đôi + gối ôm vàng bơ
      drawIsoBox(bx + 0.2, by + 0.1, 0.3, 0.34, 6, {
        top: '#FFFDF9', left: '#EFE7DD', right: '#E0D6C9',
      }, 1.1, 14);
      drawIsoBox(bx + 0.2, by + 0.5, 0.3, 0.34, 6, {
        top: '#F3C6C6', left: '#E0B0B0', right: '#CE9B9B',
      }, 1.1, 14);
      // Chăn nhung xanh xô thơm viền kem vàng
      drawIsoBox(bx + 0.48, by + 0.02, 0.87, 0.9, 6.5, {
        top: '#9DC095', left: '#85AB7D', right: '#73986B',
      }, 1.3, 14);
      drawIsoQuad(ctx, bx + 0.5, by + 0.04, 0.16, 0.86, '#FAF0CE', 0, 20.5);

      // 4 cột gỗ dựng khung rèm canopy
      const postH = 44;
      const corners = [
        isoToWorld(bx + 0.04, by + 0.04),
        isoToWorld(bx + 1.31, by + 0.04),
        isoToWorld(bx + 1.31, by + 0.90),
        isoToWorld(bx + 0.04, by + 0.90),
      ];
      setOutline(ctx, 2.0);
      for (const c of corners) {
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - 12);
        ctx.lineTo(c.x, c.y - postH);
        ctx.stroke();
      }

      // Khung nóc canopy + màn rèm pastel rủ mềm 2 bên
      const topPts = corners.map((c) => ({ x: c.x, y: c.y - postH }));
      fillPoly(ctx, topPts, 'rgba(255, 250, 244, 0.78)', 1.5);

      // Rèm rủ hồng phấn 2 cột trước & cột sau
      ctx.fillStyle = 'rgba(243, 198, 198, 0.62)';
      for (const idx of [0, 1, 2, 3]) {
        const c = corners[idx];
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - postH);
        ctx.quadraticCurveTo(c.x + (idx < 2 ? 6 : -6), c.y - postH + 14, c.x, c.y - 16);
        ctx.lineTo(c.x + (idx % 2 === 0 ? -4 : 4), c.y - 16);
        ctx.closePath();
        ctx.fill();
      }

      // 4 bóng đèn fairy light vàng ấm treo trên khung màn
      for (let i = 0; i < 4; i++) {
        const t = (i + 0.5) / 4;
        const lx = topPts[3].x + (topPts[2].x - topPts[3].x) * t;
        const ly = topPts[3].y + (topPts[2].y - topPts[3].y) * t + Math.sin(t * Math.PI) * 3.5;
        ctx.fillStyle = '#FFE48E';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // --- (2) BÀN HỌC & KỆ SÁCH 2.5D: Lv.1 bàn đơn sơ -> Lv.2 đèn & kệ treo -> Lv.3 tủ sách cao ---
  function drawUpgradedStudy(ctx, lot, lv) {
    const dx = lot.gx + 1.82;
    const dy = lot.gy + 0.18;

    if (lv <= 1) return; // Lv.1 dùng bàn gỗ đơn sơ sẵn có của building.js

    // Lót nhẹ vùng sàn để đè gọn bàn Lv.1 cũ
    drawIsoQuad(ctx, dx - 0.05, dy - 0.04, 1.15, 1.02, '#E5CAA9', 0);

    if (lv === 2) {
      // Lv.2: Kệ sách treo trên tường hậu + Bàn ngăn kéo + Đèn cổ ngỗng + Ghế bọc nệm
      drawIsoBox(dx + 0.08, dy - 0.12, 0.94, 0.24, 5, {
        top: '#DFBE99', left: '#C8A47E', right: '#B5906A',
      }, 1.2, 32);
      const bookCols = ['#F3C6C6', '#9DC095', '#A5C7DC', '#F6DF9B', '#D5C3E8'];
      for (let i = 0; i < 5; i++) {
        drawIsoBox(dx + 0.14 + i * 0.16, dy - 0.09, 0.13, 0.18, 10 + (i % 2) * 3, {
          top: bookCols[i], left: bookCols[i], right: '#E8DFD3',
        }, 1.0, 37);
      }

      // Bàn học gỗ sáng có hộc tủ
      drawIsoBox(dx, dy, 1.06, 0.62, 17, {
        top: '#F3E1C8', left: '#DBBE9B', right: '#C6A682',
      }, 1.4);
      // Laptop pastel mở trên bàn
      drawIsoBox(dx + 0.2, dy + 0.16, 0.36, 0.26, 2.5, {
        top: '#DCE6EE', left: '#C2CFD9', right: '#B2C0CC',
      }, 1.1, 17);
      // Đèn cổ ngỗng tỏa sáng ấm
      const lp = isoToWorld(dx + 0.82, dy + 0.2);
      setOutline(ctx, 1.4);
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y - 17);
      ctx.quadraticCurveTo(lp.x + 4, lp.y - 29, lp.x - 4, lp.y - 29);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 240, 180, 0.45)';
      ctx.beginPath(); ctx.arc(lp.x - 5, lp.y - 28, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F6DF9B';
      ctx.beginPath(); ctx.arc(lp.x - 5, lp.y - 28, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Ghế tựa pastel xanh xô thơm
      drawIsoBox(dx + 0.34, dy + 0.72, 0.4, 0.4, 10, {
        top: '#A5CEB6', left: '#8DB89F', right: '#7AA68D',
      }, 1.25);
    } else {
      // Lv.3: Tủ sách cao chạm tường đầy sách + Bảng ghim pinboard + Bàn màn hình rộng + Ghế xoay hồng
      // Tủ sách đứng cao ở góc phải
      drawIsoBox(dx + 0.68, dy - 0.08, 0.42, 0.42, 48, {
        top: '#E5C6A2', left: '#D4B08A', right: '#BF9A73',
      }, 1.45);
      // Các hàng sách màu xếp đều trên mặt tủ
      const bCols = ['#F3C6C6', '#9DC095', '#F6DF9B', '#A5C7DC'];
      for (let tier = 0; tier < 3; tier++) {
        drawIsoFace(ctx, dx + 0.72, dy + 0.35, dx + 1.06, dy + 0.35, 9, bCols[tier % bCols.length], 1.0, 8 + tier * 13);
      }

      // Bảng ghim ghi chú (pinboard) treo trên tường phía trên bàn
      drawIsoFace(ctx, dx + 0.02, dy - 0.14, dx + 0.62, dy - 0.14, 18, '#EED9BC', 1.3, 28);
      drawIsoFace(ctx, dx + 0.08, dy - 0.13, dx + 0.24, dy - 0.13, 8, '#FFFDF9', 0.8, 35);
      drawIsoFace(ctx, dx + 0.32, dy - 0.13, dx + 0.52, dy - 0.13, 9, '#FBEFEF', 0.8, 32);

      // Bàn làm việc rộng + màn hình pastel
      drawIsoBox(dx - 0.08, dy + 0.04, 0.78, 0.62, 17, {
        top: '#F7E9D6', left: '#DFC3A1', right: '#C9AC88',
      }, 1.4);
      drawIsoBox(dx + 0.1, dy + 0.14, 0.42, 0.14, 14, {
        top: '#DDE9F0', left: '#C8DCE8', right: '#B5CCD9',
      }, 1.2, 17);
      // Ghế xoay lưng cao hồng đào
      drawIsoBox(dx + 0.14, dy + 0.74, 0.42, 0.4, 11, {
        top: '#F3C6C6', left: '#DFAFAF', right: '#CC9A9A',
      }, 1.25);
      drawIsoBox(dx + 0.16, dy + 1.02, 0.38, 0.12, 12, {
        top: '#F7D7D7', left: '#E4B8B8', right: '#D2A2A2',
      }, 1.15, 11);
    }
  }

  // --- (3) GÓC BẾP / BÀN ĂN 2.5D (GÓC PHẢI-TRƯỚC CỦA NHÀ): Lv.1 -> Lv.3 ---
  function drawUpgradedKitchen(ctx, lot, lv) {
    const kx = lot.gx + lot.w - 0.96;
    const ky = lot.gy + 1.56;

    if (lv === 1) {
      // Lv.1: Kệ bếp gỗ mini + ấm đun nước pastel
      drawIsoBox(kx + 0.12, ky + 0.12, 0.72, 0.54, 14, {
        top: '#F5EAD9', left: '#DFC5A6', right: '#C9AC8B',
      }, 1.35);
      drawIsoBox(kx + 0.28, ky + 0.22, 0.28, 0.26, 7, {
        top: '#A5C7DC', left: '#8FB5CE', right: '#7DA3BC',
      }, 1.1, 14);
    } else if (lv === 2) {
      // Lv.2: Quầy bếp xanh xô thơm có nồi súp bốc hơi + bàn ăn mini
      drawIsoBox(kx + 0.08, ky, 0.8, 0.62, 16, {
        top: '#FFFDF9', left: '#B6D4AE', right: '#9DBF94',
      }, 1.4);
      // Nồi súp hồng đào + làn khói ấm
      drawIsoBox(kx + 0.26, ky + 0.14, 0.32, 0.3, 7, {
        top: '#F3C6C6', left: '#E0AEAE', right: '#CE9B9B',
      }, 1.15, 16);
      const stPt = isoToWorld(kx + 0.42, ky + 0.28);
      ctx.save();
      ctx.strokeStyle = 'rgba(176, 152, 138, 0.65)';
      ctx.lineWidth = 1.5;
      const wv = Math.sin(animTime * 2.8 + lot.gx) * 2.5;
      ctx.beginPath();
      ctx.moveTo(stPt.x, stPt.y - 24);
      ctx.quadraticCurveTo(stPt.x + wv, stPt.y - 31, stPt.x - wv * 0.5, stPt.y - 38);
      ctx.stroke();
      ctx.restore();

      // Bàn ăn tròn nhỏ cạnh quầy
      drawIsoBox(kx + 0.14, ky + 0.74, 0.58, 0.44, 12, {
        top: '#F4DFC1', left: '#DAC09D', right: '#C4A884',
      }, 1.25);
    } else {
      // Lv.3: Đảo bếp xanh lá cao cấp có lò nướng ánh cam ấm, máy cà phê & bàn trà bánh
      drawIsoBox(kx, ky - 0.08, 0.88, 0.72, 18, {
        top: '#FFFDF9', left: '#9DC095', right: '#84AB7C',
      }, 1.45);
      // Cửa lò nướng phát ánh cam ấm ở mặt trước-trái
      drawIsoFace(ctx, kx + 0.18, ky + 0.65, kx + 0.68, ky + 0.65, 10, '#F6C97E', 1.15, 3);
      // Máy pha cà phê hồng pastel trên mặt bếp
      drawIsoBox(kx + 0.5, ky + 0.06, 0.28, 0.26, 11, {
        top: '#F3C6C6', left: '#E1AFAF', right: '#CE9B9B',
      }, 1.15, 18);

      // Bàn ăn bày bánh ngọt + 2 ghế êm
      drawIsoBox(kx + 0.08, ky + 0.78, 0.68, 0.48, 13, {
        top: '#FFFDF9', left: '#E2C6A5', right: '#CCA985',
      }, 1.3);
      const cakePt = isoToWorld(kx + 0.42, ky + 1.02);
      ctx.fillStyle = '#F6DF9B';
      setOutline(ctx, 1.0);
      ctx.beginPath();
      ctx.ellipse(cakePt.x, cakePt.y - 15, 6, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // --- (4) PHÒNG TẮM 2.5D (GÓC TRÁI-TRƯỚC CỦA NHÀ): Lv.1 -> Lv.3 ---
  function drawUpgradedBath(ctx, lot, lv) {
    const bx = lot.gx + 0.15;
    const by = lot.gy + lot.d - 1.18;

    // Nền gạch men xanh pastel dịu dưới khu phòng tắm
    drawIsoQuad(ctx, bx - 0.04, by - 0.04, 0.92, 1.04, '#DDF0F4', 1.1);

    if (lv === 1) {
      // Lv.1: Vòi sen đứng + khay tắm + rèm trắng kem mỏng
      drawIsoBox(bx + 0.06, by + 0.06, 0.68, 0.68, 4, {
        top: '#FFFDF9', left: '#DCE6EA', right: '#CBD8DE',
      }, 1.2);
      const sp = isoToWorld(bx + 0.16, by + 0.18);
      setOutline(ctx, 1.6);
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y - 4);
      ctx.lineTo(sp.x, sp.y - 31);
      ctx.lineTo(sp.x + 8, sp.y - 29);
      ctx.stroke();
      // Rèm tắm nửa trong suốt
      drawIsoFace(ctx, bx + 0.06, by + 0.74, bx + 0.52, by + 0.74, 24, 'rgba(255, 253, 249, 0.78)', 1.1, 4);
    } else if (lv === 2) {
      // Lv.2: Bồn tắm sứ trắng bầu dục + nước xanh trong + gương tròn trên tường
      drawIsoBox(bx + 0.04, by + 0.08, 0.76, 0.84, 14, {
        top: '#BCE5EE', left: '#FFFDF9', right: '#E8F0F2',
      }, 1.4);
      // Viền miệng bồn trắng dày
      drawIsoQuad(ctx, bx + 0.12, by + 0.16, 0.6, 0.68, '#A9DCE8', 1.0, 14);
      // Gương tròn treo tường trái
      const mPt = isoToWorld(bx - 0.04, by + 0.45);
      ctx.fillStyle = '#EAF7FA';
      setOutline(ctx, 1.3);
      ctx.beginPath();
      ctx.ellipse(mPt.x, mPt.y - 28, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Lv.3: Bồn tắm bọt cổ điển chân vàng đồng + bọt xà phòng động nhẹ + chú vịt vàng + nến thơm
      // Chân vàng đồng
      drawIsoBox(bx + 0.08, by + 0.14, 0.68, 0.76, 4, {
        top: '#E8BE6B', left: '#D4A752', right: '#BD913E',
      }, 1.1);
      // Thân bồn sứ kem sang trọng
      drawIsoBox(bx + 0.02, by + 0.06, 0.8, 0.88, 15, {
        top: '#FFFDF9', left: '#FFFDF9', right: '#EFE8DF',
      }, 1.45, 4);

      // Lớp bọt xà phòng trắng bồng bềnh nhấp nhô nhẹ
      const center = isoToWorld(bx + 0.42, by + 0.5);
      ctx.fillStyle = '#FFFDF9';
      setOutline(ctx, 1.0);
      for (const [ox, oy, r, ph] of [[-11, -18, 6.2, 0], [-2, -22, 7, 1], [8, -19, 6.4, 2], [1, -15, 6.5, 3]]) {
        const puff = Math.sin(animTime * 2.2 + ph) * 1.1;
        ctx.beginPath();
        ctx.arc(center.x + ox, center.y + oy + puff, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Chú vịt vàng nhỏ xinh nổi trên bọt
      ctx.fillStyle = '#F6DF9B';
      setOutline(ctx, 1.1);
      ctx.beginPath();
      ctx.arc(center.x + 2, center.y - 24, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nến thơm hồng phấn đặt ở góc bồn
      drawIsoBox(bx + 0.04, by + 0.88, 0.16, 0.16, 6, {
        top: '#F3C6C6', left: '#E0B0B0', right: '#CE9B9B',
      }, 0.9, 19);
    }
  }

  // Bong bóng tiền thuê (+X xu) nổi nhẹ trên mái nhà khi có tiền chờ thu
  function drawRentBubble(ctx, lot, amount) {
    if (amount <= 0) return;
    const bob = Math.sin(animTime * 3.0 + lot.gx) * 3.0;
    const pt = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const bx = pt.x;
    const by = pt.y - 84 + bob;
    const label = `● +${amount} xu`;

    ctx.save();
    ctx.font = '800 11.5px "Nunito", sans-serif';
    const bw = Math.max(66, ctx.measureText(label).width + 18);
    const bh = 23;
    ctx.fillStyle = '#FAF0CE';
    setOutline(ctx, 1.5);
    ctx.beginPath();
    ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = UPGRADES_CONFIG.palette.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 0.5);
    ctx.restore();
  }

  // ==========================================================================
  // 5. HIỆU ỨNG LẤP LÁNH & CHỮ NỔI
  // ==========================================================================
  const sparkles = [];
  const floatTexts = [];

  function spawnSparkles(gx, gy, count = 22) {
    const pt = isoToWorld(gx, gy);
    const cols = ['#F6DF9B', '#9DC095', '#F3C6C6', '#FFFDF9'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 24 + Math.random() * 60;
      sparkles.push({
        x: pt.x + (Math.random() - 0.5) * 28,
        y: pt.y - 20 + (Math.random() - 0.5) * 18,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 24,
        size: 3.5 + Math.random() * 4.2,
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.2,
        color: cols[i % cols.length],
        rot: Math.random() * Math.PI,
      });
    }
  }

  function spawnFloatText(gx, gy, text, bg = '#EBF4E8') {
    const pt = isoToWorld(gx, gy);
    floatTexts.push({
      x: pt.x,
      y: pt.y - 52,
      text,
      bg,
      life: 1.5,
      maxLife: 1.5,
    });
  }

  function drawEffects(ctx) {
    for (const s of sparkles) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? s.size : s.size * 0.36;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const ft of floatTexts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 12.5px "Nunito", sans-serif';
      const w = ctx.measureText(ft.text).width + 20;
      ctx.fillStyle = ft.bg;
      setOutline(ctx, 1.4);
      ctx.beginPath();
      ctx.roundRect(ft.x - w / 2, ft.y - 12, w, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = UPGRADES_CONFIG.palette.outline;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ft.text, ft.x, ft.y + 0.5);
      ctx.restore();
    }
  }

  // ==========================================================================
  // 6. HOOK CANVAS SẮP XẾP ĐỘ SÂU CHUẨN 2.5D (CHỒNG LÊN TOWN-MAP.JS MƯỢT 60FPS)
  // ==========================================================================
  let lastWorldTransform = null;
  let upInRender = false;
  let upSaveDepth = 0;
  let capturedSprites = [];

  function drawUpgradedInteriorsAndDepthSort(ctx, camM) {
    const unlockedLots = getUnlockedLots();
    const items = [];

    for (const lot of unlockedLots) {
      const entry = ensureHouseEntry(lot.id);
      const furn = entry.furniture;

      // 4 món đồ nội thất 2.5D với sortKey chính xác theo chiều sâu Isometric (worldY)
      const bedY = isoToWorld(lot.gx + 0.85, lot.gy + 0.75).y;
      const studyY = isoToWorld(lot.gx + 2.35, lot.gy + 0.65).y;
      const kitchenY = isoToWorld(lot.gx + lot.w - 0.52, lot.gy + 2.08).y;
      const bathY = isoToWorld(lot.gx + 0.55, lot.gy + lot.d - 0.68).y;

      if ((furn.bed || 1) >= 2) {
        items.push({ y: bedY, draw: () => drawUpgradedBed(ctx, lot, furn.bed) });
      }
      if ((furn.study || 1) >= 2) {
        items.push({ y: studyY, draw: () => drawUpgradedStudy(ctx, lot, furn.study) });
      }
      // Góc bếp & Phòng tắm luôn vẽ ở cả Lv.1, Lv.2, Lv.3 để đủ 4 món nhìn thấy rõ ràng
      items.push({ y: kitchenY, draw: () => drawUpgradedKitchen(ctx, lot, furn.kitchen || 1) });
      items.push({ y: bathY, draw: () => drawUpgradedBath(ctx, lot, furn.bath || 1) });
    }

    // Re-sort các nhân vật đã vẽ trong khung hình (cư dân & Chủ nhà) để nhân vật đứng chuẩn trước giường/tủ cao
    if (camM && capturedSprites.length > 0) {
      let invCam = null;
      try { invCam = camM.inverse(); } catch { invCam = null; }
      if (invCam) {
        for (const sp of capturedSprites) {
          const loc = invCam.multiply(sp.m);
          const flipped = loc.a < 0;
          const footX = flipped ? loc.e : sp.x + sp.w / 2;
          const footY = flipped ? loc.f : sp.y + sp.h;
          items.push({
            y: footY + 1,
            draw: () => {
              ctx.save();
              if (flipped) {
                ctx.translate(footX, footY);
                ctx.scale(-1, 1);
                ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h);
              } else {
                ctx.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h);
              }
              ctx.restore();
            },
          });
        }
      }
    }

    items.sort((a, b) => a.y - b.y);
    for (const it of items) {
      it.draw();
    }

    // Bong bóng tiền thuê trên mái từng nhà + hiệu ứng lấp lánh
    for (const lot of unlockedLots) {
      const entry = ensureHouseEntry(lot.id);
      if (entry.pendingRent > 0) {
        drawRentBubble(ctx, lot, entry.pendingRent);
      }
    }
    drawEffects(ctx);
  }

  function installCanvasHook() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx || ctx._upgradesHooked) return Boolean(ctx?._upgradesHooked);

    ctx._upgradesHooked = true;

    const prevSetTransform = ctx.setTransform.bind(ctx);
    const prevSave = ctx.save.bind(ctx);
    const prevRestore = ctx.restore.bind(ctx);
    const prevDrawImage = ctx.drawImage.bind(ctx);

    ctx.setTransform = function (...args) {
      upInRender = true;
      upSaveDepth = 0;
      capturedSprites = [];
      return prevSetTransform(...args);
    };

    ctx.save = function () {
      if (upInRender) upSaveDepth += 1;
      return prevSave();
    };

    ctx.drawImage = function (img, ...rest) {
      if (upInRender && upSaveDepth >= 1 && rest.length === 4) {
        try {
          capturedSprites.push({
            img,
            x: rest[0],
            y: rest[1],
            w: rest[2],
            h: rest[3],
            m: ctx.getTransform(),
          });
        } catch {
          /* ignore */
        }
      }
      return prevDrawImage(img, ...rest);
    };

    ctx.restore = function () {
      if (upInRender && upSaveDepth === 1) {
        let camM = null;
        try {
          camM = ctx.getTransform();
          lastWorldTransform = camM;
        } catch {
          /* ignore */
        }

        // Tắt cờ của upgrades.js trước khi vẽ để không tự đệ quy, vẫn giữ nguyên camera transform trên ctx
        upInRender = false;
        upSaveDepth = 0;

        drawUpgradedInteriorsAndDepthSort(ctx, camM);

        // Chuyển tiếp cho town-map.js (vẽ cây vỉa hè & 4 tiện ích) và cuối cùng là restore gốc
        return prevRestore();
      }
      if (upInRender && upSaveDepth > 0) upSaveDepth -= 1;
      return prevRestore();
    };

    return true;
  }

  // ==========================================================================
  // 7. THU TIỀN THUÊ NHÀ, CLICK NHÀ & CHỦ NHÀ BƯỚC TỚI TỰ MỞ BẢNG NÂNG CẤP
  // ==========================================================================
  let selectedHouseId = null;
  let lastAutoOpenedHouseId = null;
  let dismissedHouseId = null;

  function collectHouseRent(lot, multiplier = 1) {
    const entry = ensureHouseEntry(lot.id);
    if (entry.pendingRent <= 0) return 0;
    const gain = Math.round(entry.pendingRent * multiplier);
    entry.pendingRent = 0;
    entry.pendingStacks = 0;
    saveUpgradeState();

    const cx = lot.gx + lot.w * 0.5;
    const cy = lot.gy + lot.d * 0.5;
    spawnSparkles(cx, cy, 14);
    spawnFloatText(cx, cy, `+${gain} xu${multiplier > 1 ? ' (x2!)' : ''}`, '#FAF0CE');
    global.CozyBridge?.addCoins(gain);

    if (selectedHouseId === lot.id) renderHouseUpgradeCard();
    return gain;
  }

  function handleCollectAllX2() {
    let total = 0;
    const unlocked = getUnlockedLots();
    for (const lot of unlocked) {
      total += ensureHouseEntry(lot.id).pendingRent || 0;
    }
    if (total <= 0) return;

    const doCollect = (mult) => {
      for (const lot of unlocked) {
        if (ensureHouseEntry(lot.id).pendingRent > 0) {
          collectHouseRent(lot, mult);
        }
      }
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Giải 1 từ thu tiền thuê toàn khu x2 (+${(total * 2).toLocaleString('vi-VN')} xu)`,
        count: 1,
        onSuccess: () => {
          doCollect(2);
          global.CozyBridge?.toast('Thu trọn tiền thuê x2 thành công!', 'sage');
        },
        onCancel: () => doCollect(1),
      });
    } else {
      doCollect(2);
    }
  }

  function hitTestUnlockedHouse(clientX, clientY) {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || !lastWorldTransform) return null;

    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);

    let worldPt;
    try {
      worldPt = lastWorldTransform.inverse().transformPoint(new DOMPoint(px, py));
    } catch {
      return null;
    }

    const candidates = [
      worldToIso(worldPt.x, worldPt.y),
      worldToIso(worldPt.x, worldPt.y + 42),
    ];

    for (const lot of getUnlockedLots()) {
      for (const iso of candidates) {
        if (
          iso.gx >= lot.gx - 0.05 &&
          iso.gx <= lot.gx + lot.w + 0.05 &&
          iso.gy >= lot.gy - 0.05 &&
          iso.gy <= lot.gy + lot.d + 0.05
        ) {
          return { lot, worldPt };
        }
      }
    }
    return null;
  }

  function bindHouseClickListener() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._upgradesClickBound) return;
    canvas._upgradesClickBound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    // Chạy ở bubble phase (sau capture của town-map.js, không chặn click tiện ích)
    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;

      const hit = hitTestUnlockedHouse(e.clientX, e.clientY);
      if (!hit) return;

      const { lot } = hit;
      // Nếu nhà đang có tiền thuê chờ thu -> chạm thu ngay
      const entry = ensureHouseEntry(lot.id);
      if (entry.pendingRent > 0) {
        collectHouseRent(lot, 1);
      }

      dismissedHouseId = null;
      openHouseUpgradeCard(lot.id);
    });
  }

  function checkLandlordHouseProximity() {
    if (global.CozyBridge?.isAnyModalOpen?.()) return;
    const curHouseId = global.TOWN_STATE?.landlord?.currentHouseId || null;

    if (!curHouseId) {
      lastAutoOpenedHouseId = null;
      dismissedHouseId = null;
      return;
    }

    // Tự động thu tiền thuê khi Chủ nhà bước vào căn nhà
    const lot = getLots().find((l) => l.id === curHouseId);
    if (lot && ensureHouseEntry(lot.id).pendingRent > 0) {
      collectHouseRent(lot, 1);
    }

    // Tự động mở bảng nâng cấp gọn 4 món đồ khi Chủ nhà vừa bước vào nhà
    if (curHouseId !== lastAutoOpenedHouseId && curHouseId !== dismissedHouseId) {
      lastAutoOpenedHouseId = curHouseId;
      openHouseUpgradeCard(curHouseId);
    }
  }

  // ==========================================================================
  // 8. GIAO DIỆN: BẢNG NÂNG CẤP 4 MÓN ĐỒ, NÚT THĂNG CẤP & THIỆP CHÚC MỪNG
  // ==========================================================================
  function renderPortraitCanvas(spriteId, size = 44) {
    const c = document.createElement('canvas');
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    c.className = 'up-avatar-canvas';

    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, c.width, c.height);

    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function' && spriteId) {
      try {
        const sp = global.ChibiSprites.getSprite(spriteId, 'idle');
        ctx.drawImage(sp, 14, 14, 100, 100, 0, 2, c.width, c.height);
      } catch {
        /* ignore */
      }
    }
    return c;
  }

  function injectStylesAndUI() {
    if (document.getElementById('upgradesDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'upgradesDynamicStyles';
    style.textContent = `
      .up-hud {
        position: fixed;
        z-index: 25;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .up-hud {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(12px);
      }

      /* Nút "Thăng Cấp Khu Phố" (nổi bật dịu mắt khi chạm mốc, hoặc hiện tiến độ gọn) */
      .up-level-dock {
        left: 16px;
        bottom: 132px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .up-level-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 13px;
        border-radius: 15px;
        border: 1.5px solid #5C4B43;
        background: rgba(255, 253, 249, 0.94);
        color: #5C4B43;
        font: 800 12.5px/1.2 'Nunito', sans-serif;
        box-shadow: 0 6px 16px rgba(92, 75, 67, 0.09);
        cursor: pointer;
        transition: background 0.16s ease, transform 0.12s ease;
      }
      .up-level-btn:hover {
        background: #EBF4E8;
        transform: translateY(-1px);
      }
      .up-level-btn.is-ready {
        background: #F6DF9B;
        box-shadow: 0 6px 20px rgba(214, 174, 72, 0.32);
      }
      .up-level-btn.is-ready:hover {
        background: #9DC095;
        color: #FFFDF9;
      }
      .up-level-sub {
        font-size: 11px;
        font-weight: 700;
        color: #8B776D;
      }
      .up-level-btn.is-ready .up-level-sub {
        color: #5C4B43;
      }

      /* Thẻ nâng cấp 4 món đồ nội thất từng căn nhà */
      .up-house-card {
        right: 16px;
        top: 68px;
        width: min(344px, calc(100vw - 32px));
        max-height: calc(100vh - 172px);
        overflow-y: auto;
        background: rgba(255, 253, 249, 0.97);
        backdrop-filter: blur(10px);
        border: 1.5px solid #5C4B43;
        border-radius: 20px;
        padding: 16px 17px;
        box-shadow: 0 12px 30px rgba(92, 75, 67, 0.14);
        color: #5C4B43;
        user-select: text;
      }
      .up-house-card[hidden] {
        display: none;
      }
      .up-card-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 10px;
      }
      .up-card-title {
        margin: 0;
        font-size: 16.5px;
        font-weight: 800;
      }
      .up-card-sub {
        margin: 3px 0 0;
        font-size: 12px;
        color: #8B776D;
      }
      .up-close-btn {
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
      .up-close-btn:hover {
        background: #F3C6C6;
      }
      .up-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 11px;
      }
      .up-chip {
        font-size: 11.5px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1px solid rgba(92, 75, 67, 0.24);
      }
      .up-chip.butter { background: #FAF0CE; }
      .up-chip.sage { background: #EBF4E8; color: #4A7444; }
      .up-chip.peach { background: #FBEFEF; color: #9C5A5A; }

      .up-furn-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .up-furn-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 11px;
        border-radius: 14px;
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.18);
      }
      .up-furn-info {
        min-width: 0;
      }
      .up-furn-name {
        font-size: 13px;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
      }
      .up-lv-tag {
        font-size: 10.5px;
        font-weight: 800;
        padding: 1px 6px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1px solid rgba(92, 75, 67, 0.25);
      }
      .up-furn-meta {
        margin-top: 2px;
        font-size: 11.5px;
        color: #8B776D;
      }
      .up-btn {
        border: 1.5px solid #5C4B43;
        border-radius: 11px;
        background: #9DC095;
        color: #5C4B43;
        padding: 7px 10px;
        font: 800 11.5px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
        transition: background 0.14s ease, transform 0.1s ease;
      }
      .up-btn:hover:not(:disabled) {
        background: #7FA777;
        color: #FFFDF9;
        transform: translateY(-1px);
      }
      .up-btn:disabled {
        background: #EAE2D7;
        color: #8B776D;
        border-color: rgba(92, 75, 67, 0.28);
        cursor: not-allowed;
      }
      .up-btn.is-max {
        background: #EBF4E8;
        color: #4A7444;
      }

      /* Modal Tiến Độ Thăng Cấp & Tấm Thiệp Chúc Mừng Mở Khóa */
      .up-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 52;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(92, 75, 67, 0.28);
        backdrop-filter: blur(4px);
      }
      .up-modal-backdrop[hidden] {
        display: none;
      }
      .up-modal-card {
        width: min(500px, 100%);
        max-height: min(88vh, 660px);
        overflow-y: auto;
        background: linear-gradient(180deg, #FFFDF9 0%, #FAF6F0 100%);
        border: 1.5px solid #5C4B43;
        border-radius: 22px;
        padding: 22px 24px;
        box-shadow: 0 16px 38px rgba(92, 75, 67, 0.16);
        color: #5C4B43;
        user-select: text;
        animation: upSoftIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes upSoftIn {
        from { opacity: 0; transform: translateY(10px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .up-stamp {
        width: 54px;
        height: 54px;
        margin: 0 auto 10px;
        display: grid;
        place-items: center;
        border-radius: 16px;
        background: #FAF0CE;
        border: 1.5px dashed #5C4B43;
        font-size: 26px;
      }
      .up-eyebrow {
        margin: 0 0 4px;
        font-size: 11.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #8B776D;
      }
      .up-req-stack {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 14px 0 16px;
      }
      .up-req-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 13px;
        background: #FFFDF9;
        border: 1.5px solid rgba(92, 75, 67, 0.2);
        font-size: 13px;
        font-weight: 700;
      }
      .up-req-row.ok {
        background: #EBF4E8;
        border-color: #9DC095;
      }

      /* 3 Mục quà mở khóa trên tấm thiệp chúc mừng */
      .up-unlock-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
        margin: 14px 0 16px;
        text-align: left;
      }
      .up-unlock-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 14px;
        background: #FFFDF9;
        border: 1.5px solid rgba(92, 75, 67, 0.2);
        font-size: 13px;
        line-height: 1.45;
      }
      .up-unlock-num {
        width: 24px;
        height: 24px;
        border-radius: 8px;
        background: #EBF4E8;
        border: 1.5px solid #5C4B43;
        display: grid;
        place-items: center;
        font-size: 12px;
        font-weight: 800;
        flex-shrink: 0;
      }
      .up-tenant-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 7px;
      }
      .up-tenant-pill {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 4px 10px 4px 5px;
        border-radius: 12px;
        background: #FAF6F0;
        border: 1px solid rgba(92, 75, 67, 0.24);
        font-size: 12px;
        font-weight: 700;
      }
      .up-avatar-canvas {
        border-radius: 9px;
        border: 1.2px solid #5C4B43;
        background: #FAF6F0;
        flex-shrink: 0;
      }

      @media (max-width: 640px) {
        .up-level-dock { left: 10px; bottom: 158px; }
        .up-house-card { right: 10px; top: 96px; }
      }
    `;
    document.head.appendChild(style);

    // 1. Nút "Thăng Cấp Khu Phố" gọn gàng ở góc trái dưới (trên badge thị trấn)
    const levelDock = document.createElement('div');
    levelDock.id = 'upLevelDock';
    levelDock.className = 'up-hud up-level-dock';
    levelDock.innerHTML = `<button class="up-level-btn" id="btnTownLevelUp" type="button"></button>`;
    document.body.appendChild(levelDock);

    // 2. Thẻ Nâng Cấp 4 món đồ của từng căn nhà
    const houseCard = document.createElement('aside');
    houseCard.id = 'upHouseCard';
    houseCard.className = 'up-hud up-house-card';
    houseCard.hidden = true;
    document.body.appendChild(houseCard);

    // 3. Modal Tiến Độ / Thăng Cấp Khu Phố
    const progModal = document.createElement('div');
    progModal.id = 'upProgressModal';
    progModal.className = 'up-modal-backdrop';
    progModal.hidden = true;
    progModal.setAttribute('role', 'dialog');
    progModal.setAttribute('aria-modal', 'true');
    progModal.innerHTML = `<div class="up-modal-card" id="upProgressCard"></div>`;
    document.body.appendChild(progModal);

    // 4. Tấm Thiệp Chúc Mừng Thăng Cấp & Quà Mở Khóa
    const celebModal = document.createElement('div');
    celebModal.id = 'upLevelUpModal';
    celebModal.className = 'up-modal-backdrop';
    celebModal.hidden = true;
    celebModal.setAttribute('role', 'dialog');
    celebModal.setAttribute('aria-modal', 'true');
    celebModal.innerHTML = `<div class="up-modal-card" id="upLevelUpCard" style="text-align:center;"></div>`;
    document.body.appendChild(celebModal);

    document.getElementById('btnTownLevelUp')?.addEventListener('click', () => {
      const status = getNextMilestoneStatus();
      if (status.ready) {
        triggerTownLevelUp(status.milestone);
      } else {
        openProgressModal();
      }
    });

    progModal.addEventListener('click', (e) => {
      if (e.target === progModal) closeProgressModal();
    });
    celebModal.addEventListener('click', (e) => {
      if (e.target === celebModal) closeCelebrationModal();
    });

    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!celebModal.hidden) closeCelebrationModal();
        else if (!progModal.hidden) closeProgressModal();
        else if (!houseCard.hidden) closeHouseUpgradeCard(true);
      } else if (e.key === 'Enter' && !celebModal.hidden) {
        e.preventDefault();
        closeCelebrationModal();
      }
    });

    renderLevelUpButton();
  }

  function renderLevelUpButton() {
    const btn = document.getElementById('btnTownLevelUp');
    if (!btn) return;
    const status = getNextMilestoneStatus();

    if (status.isMax) {
      btn.classList.remove('is-ready');
      btn.innerHTML = `<span>👑 Thị Trấn Hoàn Mỹ Lv.10</span>`;
      btn.title = 'Bạn đã đạt cấp độ tối đa của khu phố!';
      return;
    }

    if (status.ready) {
      btn.classList.add('is-ready');
      btn.innerHTML = `
        <span>✨ Thăng Cấp Khu Phố</span>
        <span class="up-level-sub">→ Lv.${status.milestone.targetLevel}</span>
      `;
      btn.title = `Đã đủ mốc! Bấm để thăng cấp lên Lv.${status.milestone.targetLevel}`;
    } else {
      btn.classList.remove('is-ready');
      const metCount = (status.furnOk ? 1 : 0) + (status.facOk ? 1 : 0) + (status.srsOk ? 1 : 0);
      btn.innerHTML = `
        <span>🏡 Mốc Lv.${status.milestone.targetLevel}</span>
        <span class="up-level-sub">${metCount}/3 mốc</span>
      `;
      btn.title = 'Xem điều kiện Thăng Cấp Khu Phố';
    }
  }

  function openHouseUpgradeCard(lotId) {
    // Đóng thẻ tiện ích của town-map.js nếu đang mở để tránh đè góc phải
    global.TownMapEngine?.closeFacilityCard?.();
    selectedHouseId = lotId;
    renderHouseUpgradeCard();
  }

  function closeHouseUpgradeCard(userDismissed = false) {
    if (userDismissed && selectedHouseId) {
      dismissedHouseId = selectedHouseId;
    }
    selectedHouseId = null;
    const el = document.getElementById('upHouseCard');
    if (el) el.hidden = true;
  }

  function renderHouseUpgradeCard() {
    const el = document.getElementById('upHouseCard');
    if (!el || !selectedHouseId) return;

    const lot = getLots().find((l) => l.id === selectedHouseId);
    if (!lot || !isLotUnlocked(lot)) {
      closeHouseUpgradeCard(false);
      return;
    }

    const entry = ensureHouseEntry(lot.id);
    const bridge = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
    const dueCount = global.SRS?.getDueWords?.()?.length || 0;
    const rentHr = getHouseRentPerHour(lot.id);
    const facBoost = 1 + getFacilityRentBoostPct() / 100;
    const townMult = getTownBonusMultiplier();

    const rowsHtml = UPGRADES_CONFIG.furniture
      .map((ft) => {
        const lv = entry.furniture[ft.id] || 1;
        const isMax = lv >= ft.maxLevel;
        const cost = isMax ? 0 : ft.upgradeCosts[lv];
        const canAfford = bridge.coins >= cost;
        const deltaHr = isMax
          ? 0
          : Math.round((ft.rentPerHour[lv] - ft.rentPerHour[lv - 1]) * facBoost * townMult);

        return `
          <div class="up-furn-row">
            <div class="up-furn-info">
              <div class="up-furn-name">
                <span>${ft.icon} ${ft.name}</span>
                <span class="up-lv-tag">Lv.${lv}/${ft.maxLevel}</span>
              </div>
              <div class="up-furn-meta">
                ${ft.levelNames[lv - 1]}${!isMax ? ` → +${deltaHr} xu/giờ · +${ft.heartBonus[lv]}♥` : ' · Đã tối đa'}
              </div>
            </div>
            ${
              isMax
                ? `<button class="up-btn is-max" type="button" disabled>Tối đa</button>`
                : `<button class="up-btn" data-up-item="${ft.id}" type="button" ${canAfford ? '' : 'disabled'}>
                    ${cost} xu + 1 từ
                  </button>`
            }
          </div>
        `;
      })
      .join('');

    el.innerHTML = `
      <div class="up-card-head">
        <div>
          <h3 class="up-card-title">🏡 ${lot.code} · ${lot.name}</h3>
          <p class="up-card-sub">Nâng cấp 4 món nội thất (Lv.1 → Lv.3) bằng Xu + 1 từ ${dueCount > 0 ? 'đến hạn' : 'ôn tập'}</p>
        </div>
        <button class="up-close-btn" id="upHouseCloseBtn" type="button" aria-label="Đóng">✕</button>
      </div>
      <div class="up-summary">
        <span class="up-chip butter">Tiền thuê: ${rentHr} xu/giờ</span>
        ${entry.pendingRent > 0 ? `<button class="up-chip sage" id="upQuickCollectBtn" type="button" style="cursor:pointer;">Thu +${entry.pendingRent} xu</button>` : `<span class="up-chip">Đang sinh tiền thuê...</span>`}
      </div>
      <div class="up-furn-list">${rowsHtml}</div>
    `;

    el.hidden = false;
    el.querySelector('#upHouseCloseBtn')?.addEventListener('click', () => closeHouseUpgradeCard(true));
    el.querySelector('#upQuickCollectBtn')?.addEventListener('click', () => collectHouseRent(lot, 1));
    el.querySelectorAll('[data-up-item]').forEach((btn) => {
      btn.addEventListener('click', () => upgradeHouseFurniture(lot, btn.dataset.upItem));
    });
  }

  function upgradeHouseFurniture(lot, furnId) {
    const ft = UPGRADES_CONFIG.furniture.find((f) => f.id === furnId);
    if (!ft) return;
    const entry = ensureHouseEntry(lot.id);
    const curLv = entry.furniture[furnId] || 1;
    if (curLv >= ft.maxLevel) return;

    const cost = ft.upgradeCosts[curLv];
    const st = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
    if (st.coins < cost) {
      global.CozyBridge?.toast(`Cần ${cost} xu để nâng ${ft.name} lên Lv.${curLv + 1}.`, 'peach');
      return;
    }

    const applyUpgrade = () => {
      const latest = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
      if (latest.coins < cost) return;
      const nextLv = curLv + 1;
      const heartAdd = ft.heartBonus[nextLv - 1] || 3;

      entry.furniture[furnId] = nextLv;
      saveUpgradeState();

      if (global.CozyBridge) {
        global.CozyBridge.updateState({
          coins: latest.coins - cost,
          hearts: latest.hearts + heartAdd,
        });
      }
      syncOfflineEarningsRate();

      const newRentHr = getHouseRentPerHour(lot.id);
      const fxOffsets = {
        bed: [0.85, 0.7],
        study: [2.35, 0.6],
        kitchen: [lot.w - 0.55, 2.0],
        bath: [0.55, lot.d - 0.65],
      };
      const [ox, oy] = fxOffsets[furnId] || [lot.w * 0.5, lot.d * 0.5];
      spawnSparkles(lot.gx + ox, lot.gy + oy, 26);
      spawnFloatText(lot.gx + ox, lot.gy + oy, `✨ ${ft.name} Lv.${nextLv} · ${newRentHr} xu/giờ!`, '#EBF4E8');
      global.CozyBridge?.toast(
        `${lot.code}: ${ft.levelNames[nextLv - 1]} (+${heartAdd}♥ · ${newRentHr} xu/giờ)`,
        'sage'
      );

      renderHouseUpgradeCard();
      renderLevelUpButton();
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Giải 1 từ đến hạn nâng ${ft.name} (${lot.code}) lên Lv.${curLv + 1}`,
        count: 1,
        onSuccess: applyUpgrade,
      });
    } else {
      applyUpgrade();
    }
  }

  // ==========================================================================
  // 9. MODAL TIẾN ĐỘ & THIỆP CHÚC MỪNG THĂNG CẤP KHU PHỐ (LV.1 -> LV.10)
  // ==========================================================================
  function openProgressModal() {
    const modal = document.getElementById('upProgressModal');
    const card = document.getElementById('upProgressCard');
    if (!modal || !card) return;

    const status = getNextMilestoneStatus();
    if (status.isMax) {
      card.innerHTML = `
        <div class="up-card-head">
          <div>
            <p class="up-eyebrow">Thị Trấn Cozy Town</p>
            <h2 style="margin:0;font-size:20px;">👑 Đã đạt cấp tối đa Lv.10!</h2>
          </div>
          <button class="up-close-btn" id="upProgClose" type="button">✕</button>
        </div>
        <p style="font-size:13.5px;line-height:1.55;color:#6E5D54;">
          Toàn bộ 8 lô nhà trọ, 4 khu tiện ích và hệ sinh thái cư dân của bạn đã mở khóa trọn vẹn!
        </p>
      `;
      card.querySelector('#upProgClose')?.addEventListener('click', closeProgressModal);
      modal.hidden = false;
      return;
    }

    const ms = status.milestone;
    card.innerHTML = `
      <div class="up-card-head">
        <div>
          <p class="up-eyebrow">Lộ trình phát triển · Lv.${status.curLv} → Lv.${ms.targetLevel}</p>
          <h2 style="margin:0;font-size:19px;">Thăng Cấp Khu Phố: ${ms.title}</h2>
        </div>
        <button class="up-close-btn" id="upProgClose" type="button">✕</button>
      </div>
      <p style="margin:0;font-size:12.5px;color:#8B776D;line-height:1.5;">
        Hoàn thành đủ 3 mốc dưới đây để mở khóa lô đất rào chắn, tiện ích mới và đón nhóm khách thuê mới!
      </p>
      <div class="up-req-stack">
        <div class="up-req-row ${status.furnOk ? 'ok' : ''}">
          <span>🛏️ Tổng cấp nội thất các nhà</span>
          <span>${status.furnNow} / ${ms.reqFurnitureLevels} ${status.furnOk ? '✓' : ''}</span>
        </div>
        <div class="up-req-row ${status.facOk ? 'ok' : ''}">
          <span>🏪 Tổng cấp các khu tiện ích</span>
          <span>${status.facNow} / ${ms.reqFacilityLevels} ${status.facOk ? '✓' : ''}</span>
        </div>
        <div class="up-req-row ${status.srsOk ? 'ok' : ''}">
          <span>📚 Từ vựng đạt SRS Cấp 2+</span>
          <span>${status.srsNow} / ${ms.reqSrsLv2} từ ${status.srsOk ? '✓' : ''}</span>
        </div>
      </div>
      <div style="font-size:12px;color:#6E5D54;background:#FAF6F0;padding:10px 12px;border-radius:12px;border:1px dashed #5C4B43;margin-bottom:14px;">
        <strong>Quà mở khóa Lv.${ms.targetLevel}:</strong> ${ms.unlockedLotText} · ${ms.unlockedFacilityText}
      </div>
      <button class="up-btn" id="upDoLevelUpBtn" style="width:100%;padding:10px;font-size:13.5px;" type="button" ${status.ready ? '' : 'disabled'}>
        ${status.ready ? `✨ Thăng Cấp Khu Phố lên Lv.${ms.targetLevel}!` : 'Hãy tiếp tục nâng cấp & ôn từ vựng nhé'}
      </button>
    `;

    card.querySelector('#upProgClose')?.addEventListener('click', closeProgressModal);
    card.querySelector('#upDoLevelUpBtn')?.addEventListener('click', () => {
      closeProgressModal();
      triggerTownLevelUp(ms);
    });
    modal.hidden = false;
  }

  function closeProgressModal() {
    const modal = document.getElementById('upProgressModal');
    if (modal) modal.hidden = true;
  }

  function triggerTownLevelUp(ms) {
    if (!ms) return;
    // 1. Nâng cấp thị trấn trong building.js -> tự động tháo rào chắn lô đất & sáng đèn tiện ích mới ở town-map.js
    if (global.BuildingEngine && typeof global.BuildingEngine.setTownLevel === 'function') {
      global.BuildingEngine.setTownLevel(ms.targetLevel);
    }

    // 2. Trao thưởng xu & tim chào mừng cấp mới
    const cur = global.CozyBridge?.getState?.();
    if (cur && global.CozyBridge) {
      global.CozyBridge.updateState({
        coins: cur.coins + (ms.bonusCoins || 100),
        hearts: cur.hearts + (ms.bonusHearts || 10),
        buildingLevel: ms.targetLevel,
      });
    }

    // 3. Khởi tạo dữ liệu nội thất cho các nhà mới tháo rào & bắn hạt lấp lánh khắp phố
    for (const lot of getUnlockedLots()) {
      ensureHouseEntry(lot.id);
      if (lot.unlockLevel === ms.targetLevel) {
        spawnSparkles(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5, 32);
      }
    }
    spawnSparkles(8.2, 7.2, 28);
    saveUpgradeState();
    syncOfflineEarningsRate();
    renderLevelUpButton();

    // 4. Mở tấm thiệp chúc mừng liệt kê rõ 3 nhóm quà mở khóa
    openCelebrationModal(ms);
  }

  function openCelebrationModal(ms) {
    const modal = document.getElementById('upLevelUpModal');
    const card = document.getElementById('upLevelUpCard');
    if (!modal || !card) return;

    card.innerHTML = `
      <div class="up-stamp" aria-hidden="true">🎉</div>
      <p class="up-eyebrow">Chúc mừng Thị Trấn đạt cấp độ mới</p>
      <h2 style="margin:0 0 6px;font-size:21px;">Thị Trấn Lv.${ms.targetLevel} · ${ms.title}</h2>
      <p style="margin:0 0 6px;font-size:13px;color:#8B776D;">
        Thưởng thăng cấp: <strong>+${ms.bonusCoins} xu</strong> · <strong>+${ms.bonusHearts} ♥</strong>
      </p>

      <div class="up-unlock-list">
        <div class="up-unlock-item">
          <span class="up-unlock-num">1</span>
          <div>
            <strong>Lô nhà trọ / Khu phố mới:</strong><br/>
            <span>${ms.unlockedLotText}</span>
          </div>
        </div>

        <div class="up-unlock-item">
          <span class="up-unlock-num">2</span>
          <div>
            <strong>Tiện ích khu phố mới:</strong><br/>
            <span>${ms.unlockedFacilityText}</span>
          </div>
        </div>

        <div class="up-unlock-item">
          <span class="up-unlock-num">3</span>
          <div style="flex:1;">
            <strong>Nhóm khách thuê mới sẵn sàng dọn vào:</strong>
            <div class="up-tenant-strip" id="upCelebTenants"></div>
          </div>
        </div>
      </div>

      <button class="btn-primary" id="upCelebCloseBtn" type="button" style="min-width:190px;">
        Tuyệt vời! Khám phá ngay
      </button>
    `;

    // Vẽ chân dung 2x sắc nét từ sprites.js cho nhóm khách thuê mới mở khóa
    const strip = card.querySelector('#upCelebTenants');
    if (strip && Array.isArray(ms.unlockedTenants)) {
      for (const t of ms.unlockedTenants) {
        const pill = document.createElement('div');
        pill.className = 'up-tenant-pill';
        pill.appendChild(renderPortraitCanvas(t.spriteId, 34));
        const txt = document.createElement('div');
        txt.innerHTML = `<div>${t.name}</div><div style="font-size:10.5px;color:#8B776D;font-weight:600;">${t.note}</div>`;
        pill.appendChild(txt);
        strip.appendChild(pill);
      }
    }

    card.querySelector('#upCelebCloseBtn')?.addEventListener('click', closeCelebrationModal);
    modal.hidden = false;
  }

  function closeCelebrationModal() {
    const modal = document.getElementById('upLevelUpModal');
    if (modal) modal.hidden = true;
  }

  function hookModalOpenCheck() {
    if (!global.CozyBridge || typeof global.CozyBridge.isAnyModalOpen !== 'function') return;
    if (global.CozyBridge._upgradesModalHooked) return;
    const orig = global.CozyBridge.isAnyModalOpen.bind(global.CozyBridge);
    global.CozyBridge._upgradesModalHooked = true;
    global.CozyBridge.isAnyModalOpen = function () {
      const pm = document.getElementById('upProgressModal');
      const cm = document.getElementById('upLevelUpModal');
      if ((pm && !pm.hidden) || (cm && !cm.hidden)) return true;
      return orig();
    };
  }

  // ==========================================================================
  // 10. VÒNG LẶP CẬP NHẬT KINH TẾ, LẤP LÁNH & THEO DÕI CHẠM MỐC THĂNG CẤP
  // ==========================================================================
  let lastTs = 0;
  let uiCheckAcc = 0;

  function upgradesLoop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animTime += dt;

    // 1. Tích lũy tiền thuê định kỳ cho từng căn nhà đã mở khóa
    let dirty = false;
    for (const lot of getUnlockedLots()) {
      const entry = ensureHouseEntry(lot.id);
      if (entry.pendingStacks < UPGRADES_CONFIG.economy.maxPendingStacks) {
        entry.rentTimer += dt;
        if (entry.rentTimer >= UPGRADES_CONFIG.economy.payoutCycleSeconds) {
          entry.rentTimer -= UPGRADES_CONFIG.economy.payoutCycleSeconds;
          entry.pendingRent += getHouseRentPerCycle(lot.id);
          entry.pendingStacks += 1;
          dirty = true;
          if (selectedHouseId === lot.id) renderHouseUpgradeCard();
        }
      }
    }
    if (dirty) saveUpgradeState();

    // 2. Cập nhật hạt lấp lánh & chữ nổi
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life -= dt;
      if (s.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 42 * dt;
      s.rot += 2.6 * dt;
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      ft.y -= 25 * dt;
    }

    // 3. Kiểm tra Chủ nhà bước vào nhà & cập nhật nút Thăng Cấp Khu Phố mỗi 0.6s
    checkLandlordHouseProximity();

    uiCheckAcc += dt;
    if (uiCheckAcc >= 0.6) {
      uiCheckAcc = 0;
      renderLevelUpButton();
    }

    requestAnimationFrame(upgradesLoop);
  }

  function initUpgrades() {
    upState = loadUpgradeState();
    injectStylesAndUI();
    hookModalOpenCheck();

    // Đợi building.js và town-map.js gắn xong hook canvas để xếp lớp chính xác
    const waitReady = (tries = 0) => {
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas?.getContext?.('2d');
      const townReady = !global.TownMapEngine || Boolean(ctx?._townMapHooked) || tries > 18;

      if (canvas && global.BuildingEngine && townReady) {
        installCanvasHook();
        bindHouseClickListener();
        syncOfflineEarningsRate();

        // Đóng thẻ nâng cấp nhà nếu người chơi bấm mở thẻ tiện ích của town-map.js
        if (global.TownMapEngine && typeof global.TownMapEngine.openFacilityCard === 'function' && !global.TownMapEngine._upCoordHooked) {
          const origOpenFac = global.TownMapEngine.openFacilityCard;
          global.TownMapEngine._upCoordHooked = true;
          global.TownMapEngine.openFacilityCard = function (facId) {
            closeHouseUpgradeCard(false);
            return origOpenFac(facId);
          };
        }

        // Kết nối phím tắt E (Nâng cấp) & Space (Thu x2) từ CozyBridge
        if (global.CozyBridge) {
          global.CozyBridge.on('upgrade', () => {
            const curHouse = global.TOWN_STATE?.landlord?.currentHouseId;
            if (curHouse) {
              openHouseUpgradeCard(curHouse);
            } else {
              const first = getUnlockedLots()[0];
              if (first) openHouseUpgradeCard(first.id);
            }
          });
          global.CozyBridge.on('collect', handleCollectAllX2);
          global.CozyBridge.on('stateChange', () => {
            if (selectedHouseId) renderHouseUpgradeCard();
            renderLevelUpButton();
          });
        }
      } else if (tries < 60) {
        setTimeout(() => waitReady(tries + 1), 50);
      }
    };
    waitReady();

    requestAnimationFrame(upgradesLoop);
  }

  // Xuất API toàn cục sạch sẽ
  global.UPGRADES_CONFIG = UPGRADES_CONFIG;
  global.UpgradesEngine = {
    CONFIG: UPGRADES_CONFIG,
    getState: () => upState,
    getHouseRentPerHour,
    getTotalFurnitureLevels,
    getTotalFacilityLevels,
    getSrsLv2Count,
    getNextMilestoneStatus,
    openHouseUpgradeCard,
    closeHouseUpgradeCard,
    openProgressModal,
    /** Tiện ích xem thử nhanh tấm thiệp chúc mừng trong Console: UpgradesEngine.previewLevelUpCard(2) */
    previewLevelUpCard: (targetLv = 2) => {
      const ms = UPGRADES_CONFIG.milestones.find((m) => m.targetLevel === targetLv) || UPGRADES_CONFIG.milestones[0];
      openCelebrationModal(ms);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUpgrades);
  } else {
    initUpgrades();
  }
})(window);
