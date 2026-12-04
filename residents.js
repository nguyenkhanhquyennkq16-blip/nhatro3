/**
 * ============================================================================
 * COZY APARTMENT — RESIDENTS, INCOME TIERS, BUDGET SYSTEM & 2.5D ROUTINES (residents.js)
 * ============================================================================
 * Tương thích hoàn hảo với toàn bộ hệ sinh thái 2.5D Cozy Town:
 *   - sprites.js   (18 nhân vật Chibi Offscreen 2x)
 *   - srs.js       (SRS, CozyBridge, IdleEarnings)
 *   - building.js  (TOWN_STATE, BUILDING_CONFIG, BuildingEngine — 2.5D Isometric)
 *   - town-map.js  (TOWN_MAP_CONFIG, TownMapEngine — 4 khu tiện ích & cây vỉa hè)
 *   - upgrades.js  (UPGRADES_CONFIG, UpgradesEngine — 4 món nội thất Lv.1 -> Lv.3)
 *   - events.js    (RESIDENT_STORIES, EventsEngine — Góc tâm sự)
 *
 * Bảo toàn 100% các khóa localStorage cũ. Dữ liệu riêng lưu tại: cozy_apt_residents_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. RESIDENT_PROFILES — ĐỦ 18 NHÂN VẬT SPRITES.JS PHÂN 3 NHÓM THU NHẬP & THÓI QUEN
  // ==========================================================================
  const RESIDENT_PROFILES = [
    // ------------------------------------------------------------------------
    // NHÓM TIẾT KIỆM (Tier 1) — Ngân sách thấp (140 – 175 xu/giờ), thích phòng cơ bản
    // ------------------------------------------------------------------------
    {
      spriteId: 'student',
      name: 'Bé Thảo',
      handle: '@bethao.sv',
      job: 'Sinh viên năm 3',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 150,
      incomePerHour: 150,
      rentBonusPerCycle: 5,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      habit: 'admireTrees',
      habitLabel: 'Hay đi bộ ngắm cây dọc vỉa hè & ôn bài',
      bio: 'Sinh viên chăm chỉ săn học bổng, chuộng phòng cơ bản giá êm để dành tiền mua sách.',
      hireable: true,
    },
    {
      spriteId: 'cozyguy',
      name: 'Khánh Duy',
      handle: '@duy.thuctap',
      job: 'Thực tập sinh',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 145,
      incomePerHour: 145,
      rentBonusPerCycle: 5,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      habit: 'visitCafe',
      habitLabel: 'Hay ghé góc ăn uống làm cốc cacao nóng',
      bio: 'Mới đi thực tập lương còn khiêm tốn, chỉ mong phòng ấm cúng vừa túi tiền.',
      hireable: true,
    },
    {
      spriteId: 'handyman',
      name: 'Tuấn Kiệt',
      handle: '@kiet.suachua',
      job: 'Thợ sửa chữa trẻ',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 165,
      incomePerHour: 165,
      rentBonusPerCycle: 7,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Trạm Giao Hàng' }],
      habit: 'visitReception',
      habitLabel: 'Hay ghé Trạm Giao Hàng nhận đồ nghề',
      bio: 'Khéo tay hay giúp hàng xóm vặn ốc, sống giản dị và tiết kiệm.',
      hireable: true,
    },
    {
      spriteId: 'grandma',
      name: 'Bà Tư Lan',
      handle: '@batulan.len',
      job: 'Nghệ nhân đan len về hưu',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 160,
      incomePerHour: 160,
      rentBonusPerCycle: 6,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      habit: 'admireTrees',
      habitLabel: 'Hay đứng ngắm cây xanh & hóng gió phố',
      bio: 'Sống bằng lương hưu nhẹ nhàng, thích đi dạo dưới hàng cây vỉa hè mỗi sáng.',
      hireable: true,
    },
    {
      spriteId: 'musician',
      name: 'Hoàng Nam',
      handle: '@nam.acoustic',
      job: 'Thực tập sinh nhạc viện',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 175,
      incomePerHour: 175,
      rentBonusPerCycle: 8,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      habit: 'admireTrees',
      habitLabel: 'Hay dạo phố ngắm cây tìm giai điệu mới',
      bio: 'Ôm đàn ukulele đi diễn phòng trà nhỏ cuối tuần, thích khu phố yên bình giá phải chăng.',
      hireable: true,
    },

    // ------------------------------------------------------------------------
    // NHÓM TRUNG LƯU (Tier 2) — Ngân sách khá (380 – 460 xu/giờ)
    // Yêu cầu: Tiệm Giặt Sấy (mở Lv.2) & Nội thất Lv.2+
    // ------------------------------------------------------------------------
    {
      spriteId: 'officeLady',
      name: 'Ngọc Hân',
      handle: '@han.office',
      job: 'Nhân viên văn phòng',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 400,
      incomePerHour: 400,
      rentBonusPerCycle: 18,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      habit: 'visitCafe',
      habitLabel: 'Sáng ghé Khu Ăn Uống mua cà phê mang đi',
      bio: 'Bận rộn giờ hành chính nên rất cần Tiệm Giặt Sấy tự động và căn phòng gọn đẹp Lv.2+.',
      hireable: true,
    },
    {
      spriteId: 'baker',
      name: 'Gia Bảo',
      handle: '@bao.croissant',
      job: 'Thợ làm bánh',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 410,
      incomePerHour: 410,
      rentBonusPerCycle: 19,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      habit: 'visitCafe',
      habitLabel: 'Hay ghé Khu Ăn Uống & Cà Phê thưởng bánh',
      bio: 'Thu nhập ổn định từ tiệm bánh ngọt, cần tiệm giặt sấy tạp dề và góc bếp nâng cấp Lv.2+.',
      hireable: true,
    },
    {
      spriteId: 'streamer',
      name: 'Linh Chi',
      handle: '@chi.streaming',
      job: 'Nữ Streamer',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 440,
      incomePerHour: 440,
      rentBonusPerCycle: 22,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      habit: 'visitLaundry',
      habitLabel: 'Hay ghé Tiệm Giặt Sấy & Trạm Giao Hàng',
      bio: 'Livestream mỗi tối với tai nghe mèo, chuộng phòng có bàn học & kệ sách Lv.2+ lên hình cực xinh.',
      hireable: true,
    },
    {
      spriteId: 'developer',
      name: 'Quốc Minh',
      handle: '@minh.devlife',
      job: 'Kỹ sư phần mềm',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 430,
      incomePerHour: 430,
      rentBonusPerCycle: 21,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      habit: 'visitLaundry',
      habitLabel: 'Hay ghé Tiệm Giặt Sấy & đi dạo giãn mắt',
      bio: 'Làm việc từ xa thu nhập tốt, không thích tự giặt tay nên bắt buộc khu phố phải có Tiệm Giặt Sấy.',
      hireable: true,
    },
    {
      spriteId: 'milkTeaLady',
      name: 'Khả Hân',
      handle: '@han.milktea',
      job: 'Chủ tiệm trà sữa online',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 390,
      incomePerHour: 390,
      rentBonusPerCycle: 17,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      habit: 'admireTrees',
      habitLabel: 'Hay đứng ngắm hàng cây pastel chụp ảnh',
      bio: 'Thích không gian dịu ngọt màu trà sữa, sẵn sàng chi khá cho phòng có nội thất Lv.2+.',
      hireable: true,
    },
    {
      spriteId: 'foodCritic',
      name: 'Chú Hải',
      handle: '@hai.foodie',
      job: 'Nhà phê bình ẩm thực',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 460,
      incomePerHour: 460,
      rentBonusPerCycle: 24,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      habit: 'visitCafe',
      habitLabel: 'Ngày nào cũng ghé Khu Ăn Uống chấm điểm món',
      bio: 'Sành ăn và lịch thiệp, thích căn phòng tiện nghi Lv.2+ có tiệm giặt ủi giữ áo sơ mi phẳng phiu.',
      hireable: true,
    },

    // ------------------------------------------------------------------------
    // NHÓM THƯỢNG LƯU / VIP (Tier 3) — Ngân sách rất cao (1.050 – 1.450 xu/giờ)
    // Khó tính: Đòi hỏi có Phòng Gym (Lv.5), Khu Ăn Uống (Lv.3) & Nội thất Lv.3
    // ------------------------------------------------------------------------
    {
      spriteId: 'vipBusinessman',
      name: 'Đức Anh',
      handle: '@ducanh.vip',
      job: 'Doanh nhân VIP',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1450,
      incomePerHour: 1450,
      rentBonusPerCycle: 58,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      habit: 'jogToGym',
      habitLabel: 'Sáng chạy bộ tới Phòng Gym, chiều ghé Cà Phê',
      bio: 'Doanh nhân thành đạt, ngân sách thuê cực thoáng nhưng chỉ chọn căn hộ nội thất đỉnh cao Lv.3.',
      hireable: true,
    },
    {
      spriteId: 'artist',
      name: 'Hà My',
      handle: '@hamy.atelier',
      job: 'Họa sĩ nổi tiếng',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1150,
      incomePerHour: 1150,
      rentBonusPerCycle: 44,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      habit: 'admireTrees',
      habitLabel: 'Hay ngắm cây ngoài phố lấy cảm hứng & ghé Cà Phê',
      bio: 'Tranh triển lãm bán chạy quốc tế, đòi hỏi nội thất nghệ thuật Lv.3 cùng tiện ích Gym & Cà Phê.',
      hireable: true,
    },
    {
      spriteId: 'gymCoach',
      name: 'Minh Quân',
      handle: '@quan.ptpro',
      job: 'Huấn luyện viên Gym',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1100,
      incomePerHour: 1100,
      rentBonusPerCycle: 42,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      habit: 'jogToGym',
      habitLabel: 'Chạy bộ mỗi ngày tới Phòng Gym & Yoga',
      bio: 'HLV cá nhân cho giới nghệ sĩ, cần Phòng Gym ngay khu phố, Khu Ăn Uống healthy và phòng Lv.3.',
      hireable: true,
    },
    {
      spriteId: 'idol',
      name: 'Yến Vy',
      handle: '@vy.starlight',
      job: 'Ca sĩ nổi tiếng',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1280,
      incomePerHour: 1280,
      rentBonusPerCycle: 50,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      habit: 'jogToGym',
      habitLabel: 'Hay tập Yoga ở Phòng Gym & nhâm nhi trà chiều',
      bio: 'Lịch diễn bận rộn nên yêu cầu phòng tắm bọt & giường Luxury Lv.3 cùng Phòng Gym giữ dáng.',
      hireable: true,
    },
    {
      spriteId: 'manager',
      name: 'Chú Thành',
      handle: '@thanh.director',
      job: 'Giám đốc dự án VIP',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1200,
      incomePerHour: 1200,
      rentBonusPerCycle: 48,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      habit: 'jogToGym',
      habitLabel: 'Sáng chạy bộ qua Phòng Gym, chiều ghé Cà Phê',
      bio: 'Phong thái điềm đạm, sẵn sàng chi trả mức thuê Thượng Lưu cho khu phố đủ Gym, Ăn Uống & Lv.3.',
      hireable: true,
    },
    {
      spriteId: 'lady',
      name: 'Thảo Nhi',
      handle: '@nhi.hautefloral',
      job: 'Giám đốc nghệ thuật hoa',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1050,
      incomePerHour: 1050,
      rentBonusPerCycle: 40,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      habit: 'admireTrees',
      habitLabel: 'Hay đứng ngắm cây hoa vỉa hè & uống trà chiều',
      bio: 'Gu thẩm mỹ tinh tế, chỉ hài lòng với nội thất Lv.3 sang trọng kèm Phòng Gym & Khu Ăn Uống.',
      hireable: true,
    },

    // ------------------------------------------------------------------------
    // NHÂN VẬT CHÍNH: CHỦ NHÀ (Đủ bộ 18/18 sprites.js — không đưa vào danh sách tuyển)
    // ------------------------------------------------------------------------
    {
      spriteId: 'landlord',
      name: 'Chủ Nhà',
      handle: '@cozy.landlord',
      job: 'Chủ khu phố Cozy Town',
      tier: 3,
      tierKey: 'owner',
      tierLabel: 'Chủ Trọ',
      maxBudgetPerHour: 9999,
      incomePerHour: 9999,
      rentBonusPerCycle: 0,
      minFurnitureLevel: 1,
      requiredFacilities: [],
      habit: 'admireTrees',
      habitLabel: 'Dạo phố chăm sóc cư dân & thu tiền thuê',
      bio: 'Người xây dựng thị trấn khu trọ ấm áp kết hợp học từ vựng mỗi ngày.',
      hireable: false,
      isPlayer: true,
    },
  ];

  const HIREABLE_PROFILES = RESIDENT_PROFILES.filter((p) => p.hireable !== false);
  const PROFILE_MAP = new Map(RESIDENT_PROFILES.map((p) => [p.spriteId, p]));

  const RESIDENTS_CONFIG = {
    storageKey: 'cozy_apt_residents_v1',
    gameMinutesPerRealSec: 7.5, // ~3.2 phút = 1 ngày đêm trọn vẹn trong game
    walkSpeedTiles: 1.55,       // Tốc độ đi bộ trên bản đồ 2.5D (ô/giây)
    jogSpeedTiles: 2.55,        // Tốc độ chạy bộ tới Phòng Gym (ô/giây)
    overBudgetTickSec: 12,      // Cứ 12 giây quá sức chi trả -> giảm dần độ hài lòng (-1♥)
    feedIntervalSec: 28,
    maxFeedPosts: 36,
    candidatesPerRoom: 4,
  };

  // ==========================================================================
  // 2. BỘ LƯU TRỮ RIÊNG (cozy_apt_residents_v1) — BẢO TOÀN 100% LOCALSTORAGE CŨ
  // ==========================================================================
  function createDefaultResidentStorage() {
    // Khởi tạo 3 căn nhà mở sẵn ở Lv.1 bằng nhóm Tiết Kiệm (Bé Thảo, Khánh Duy, Tuấn Kiệt)
    // để người chơi trải nghiệm tự nhiên vòng lặp nâng nội thất -> vượt ngân sách -> giảm phụ phí hoặc đổi khách giàu hơn
    return {
      knownLotIds: ['house_101', 'house_102', 'house_103'],
      houseTenants: {
        house_101: 'student',  // Bé Thảo (tối đa 150 xu/h)
        house_102: 'cozyguy',  // Khánh Duy (tối đa 145 xu/h)
        house_103: 'handyman', // Tuấn Kiệt (tối đa 165 xu/h)
      },
      // feeWaivers[lotId] = { capPerHour: number, rawRentAtWaiver: number }
      feeWaivers: {},
      gameMinutes: 8 * 60 + 45,
      feedPosts: [],
      unreadCount: 0,
      candidatePools: {},
      moveInMap: {},
    };
  }

  function loadResidentStorage() {
    const def = createDefaultResidentStorage();
    try {
      const raw = localStorage.getItem(RESIDENTS_CONFIG.storageKey);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        knownLotIds: Array.isArray(p.knownLotIds) ? p.knownLotIds : def.knownLotIds,
        houseTenants: p.houseTenants && typeof p.houseTenants === 'object' ? { ...def.houseTenants, ...p.houseTenants } : def.houseTenants,
        feeWaivers: p.feeWaivers && typeof p.feeWaivers === 'object' ? p.feeWaivers : {},
        gameMinutes: Number.isFinite(p.gameMinutes) ? p.gameMinutes : def.gameMinutes,
        feedPosts: Array.isArray(p.feedPosts) ? p.feedPosts.slice(0, RESIDENTS_CONFIG.maxFeedPosts) : [],
        unreadCount: Number.isFinite(p.unreadCount) ? p.unreadCount : 0,
        candidatePools: p.candidatePools && typeof p.candidatePools === 'object' ? p.candidatePools : {},
        moveInMap: p.moveInMap && typeof p.moveInMap === 'object' ? p.moveInMap : {},
      };
    } catch {
      return def;
    }
  }

  let resData = loadResidentStorage();

  function saveResidentStorage() {
    try {
      localStorage.setItem(RESIDENTS_CONFIG.storageKey, JSON.stringify(resData));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. CẦU NỐI DỮ LIỆU 2.5D VỚI BUILDING.JS, TOWN-MAP.JS & UPGRADES.JS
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

  function isoToWorld(gx, gy) {
    if (global.BuildingEngine && typeof global.BuildingEngine.isoToWorld === 'function') {
      return global.BuildingEngine.isoToWorld(gx, gy);
    }
    return { x: (gx - gy) * 46, y: (gx + gy) * 23 };
  }

  function getHouseTenantId(lotId) {
    if (Object.prototype.hasOwnProperty.call(resData.houseTenants, lotId)) {
      return resData.houseTenants[lotId];
    }
    return null;
  }

  function getHouseFurnitureLevels(lotId) {
    const up = global.UpgradesEngine?.getState?.();
    const furn = up?.houses?.[lotId]?.furniture;
    if (furn) {
      return {
        bed: furn.bed || 1,
        kitchen: furn.kitchen || 1,
        study: furn.study || 1,
        bath: furn.bath || 1,
      };
    }
    return { bed: 1, kitchen: 1, study: 1, bath: 1 };
  }

  function getHouseMinFurnitureLevel(lotId) {
    const f = getHouseFurnitureLevels(lotId);
    return Math.min(f.bed, f.kitchen, f.study, f.bath);
  }

  function getHouseAvgFurnitureLevel(lotId) {
    const f = getHouseFurnitureLevels(lotId);
    return (f.bed + f.kitchen + f.study + f.bath) / 4;
  }

  function isTownFacilityAvailable(facId, minLevel = 1) {
    if (global.TOWN_MAP_CONFIG && global.TownMapEngine) {
      const fac = global.TOWN_MAP_CONFIG.facilities.find((f) => f.id === facId);
      if (!fac) return true;
      if (!global.TownMapEngine.isFacilityUnlocked(fac)) return false;
      const lv = global.TownMapEngine.getState()?.facilities?.[facId]?.level || 1;
      return lv >= minLevel;
    }
    // Dự phòng nếu chưa gắn town-map.js
    const unlockMap = { reception: 1, laundry: 2, cafe: 3, gym: 5 };
    return getTownLevel() >= (unlockMap[facId] || 1);
  }

  function checkCandidateEligibility(profile, lotId) {
    const missing = [];

    // 1. Kiểm tra tiện ích thị trấn yêu cầu
    for (const req of profile.requiredFacilities || []) {
      if (!isTownFacilityAvailable(req.id, req.minLevel || 1)) {
        missing.push(req.label);
      }
    }

    // 2. Kiểm tra cấp độ nội thất trong phòng (Lv.2+ cho Trung Lưu, Lv.3 cho Thượng Lưu/VIP)
    const minNeeded = profile.minFurnitureLevel || 1;
    if (minNeeded >= 2 && lotId) {
      const f = getHouseFurnitureLevels(lotId);
      const countAtLevel = [f.bed, f.kitchen, f.study, f.bath].filter((lv) => lv >= minNeeded).length;
      // Trung Lưu cần ít nhất 2 món đạt Lv.2+, Thượng Lưu/VIP khó tính đòi hỏi tất cả 4 món đạt Lv.3
      const requiredCount = minNeeded >= 3 ? 4 : 2;
      if (countAtLevel < requiredCount) {
        missing.push(
          minNeeded >= 3
            ? `Nội thất phòng Lv.3 (${countAtLevel}/4 món)`
            : `Nội thất Lv.2+ (${countAtLevel}/2 món)`
        );
      }
    }

    return {
      ok: missing.length === 0,
      missing,
    };
  }

  // Giá thuê niêm yết của căn nhà (xu/giờ) dựa trên nội thất + tiện ích
  function getRawHouseRentPerHour(lotId) {
    if (global.UpgradesEngine && typeof global.UpgradesEngine.getHouseRentPerHour === 'function') {
      return global.UpgradesEngine.getHouseRentPerHour(lotId);
    }
    const f = getHouseFurnitureLevels(lotId);
    const base = 40 + (f.bed + f.kitchen + f.study + f.bath) * 20;
    const boost = global.TownMapEngine?.getTotalRentBoostPct?.() || 0;
    return Math.round(base * (1 + boost / 100));
  }

  /**
   * Kiểm tra cơ chế "Giá thuê vượt quá khả năng chi trả" cho 1 căn nhà
   */
  function getBudgetStatus(lotId) {
    const tenantId = getHouseTenantId(lotId);
    const profile = tenantId ? PROFILE_MAP.get(tenantId) : null;
    const rawRent = getRawHouseRentPerHour(lotId);

    if (!profile) {
      return {
        hasTenant: false,
        rawRent,
        effectiveRent: 0,
        maxBudget: 0,
        overBudget: false,
        waiverActive: false,
      };
    }

    const waiver = resData.feeWaivers[lotId];
    // Nếu chủ nhà đã bấm "Giảm bớt phụ phí giữ khách" ở mức giá hiện tại -> giữ giá đúng bằng ngân sách tối đa
    const waiverValid = Boolean(waiver && rawRent <= waiver.rawRentAtWaiver && waiver.tenantId === tenantId);
    const effectiveRent = waiverValid ? Math.min(rawRent, profile.maxBudgetPerHour) : rawRent;
    const overBudget = effectiveRent > profile.maxBudgetPerHour;

    return {
      hasTenant: true,
      profile,
      rawRent,
      effectiveRent,
      maxBudget: profile.maxBudgetPerHour,
      overBudget,
      waiverActive: waiverValid,
      excess: Math.max(0, effectiveRent - profile.maxBudgetPerHour),
    };
  }

  function waiveExtraFees(lotId) {
    const status = getBudgetStatus(lotId);
    if (!status.hasTenant || !status.profile) return false;

    resData.feeWaivers[lotId] = {
      tenantId: status.profile.spriteId,
      capPerHour: status.profile.maxBudgetPerHour,
      rawRentAtWaiver: status.rawRent,
      at: Date.now(),
    };
    saveResidentStorage();

    // Cộng lại +2♥ cảm ơn chủ nhà tốt bụng giảm phụ phí
    const cur = global.CozyBridge?.getState?.();
    if (cur) {
      global.CozyBridge.updateState({ hearts: cur.hearts + 2 });
    }

    publishFeedPost({
      spriteId: status.profile.spriteId,
      roomId: getLotCode(lotId),
      mood: 'praise',
      text: `Thương chủ nhà quá trời! Biết mình còn eo hẹp nên đã giảm phụ phí giữ nguyên ${status.profile.maxBudgetPerHour} xu/h cho ${getLotCode(lotId)}. Mãi ủng hộ khu trọ này! 💖🏡`,
    });

    global.CozyBridge?.toast(
      `Đã giảm phụ phí giữ ${status.profile.name} ở mức ${status.profile.maxBudgetPerHour} xu/h (+2♥)!`,
      'sage'
    );
    refreshHouseCardTenantSection();
    return true;
  }

  function getLotCode(lotId) {
    const lot = getLots().find((l) => l.id === lotId);
    return lot ? lot.code : lotId;
  }

  // ==========================================================================
  // 4. LỊCH TRÌNH & THÓI QUEN SINH HOẠT TRÊN BẢN ĐỒ 2.5D (CHẠY BỘ GYM, GHÉ QUÁN, NGẮM CÂY)
  // ==========================================================================
  const scheduledActors = new Map(); // Map<lotId, Actor25D>
  const overBudgetNotified = new Set();
  let overBudgetHeartTimer = 0;
  let feedTimer = 14;
  let clockSaveTimer = 0;
  let animClock = 0;

  function getTimeInfo() {
    const mins = ((resData.gameMinutes % 1440) + 1440) % 1440;
    const hour = Math.floor(mins / 60);
    const minute = Math.floor(mins % 60);
    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    let period = 'Sáng';
    let icon = '☀';
    if (hour >= 22 || hour < 5) { period = 'Đêm'; icon = '🌙'; }
    else if (hour < 11) { period = 'Sáng'; icon = '☀'; }
    else if (hour < 14) { period = 'Trưa'; icon = '🌤'; }
    else if (hour < 18) { period = 'Chiều'; icon = '⛅'; }
    else { period = 'Tối'; icon = '🌆'; }
    return { hour, minute, text: `${hh}:${mm}`, period, icon };
  }

  function getLotDoorPoint(lot) {
    const midX = lot.gx + lot.w * 0.5;
    return lot.doorSide === 'north'
      ? { gx: midX, gy: lot.gy - 0.6 }
      : { gx: midX, gy: lot.gy + lot.d + 0.6 };
  }

  function getHouseSpot(lot, spot) {
    switch (spot) {
      case 'bed':     return { gx: lot.gx + 0.85, gy: lot.gy + 0.72 };
      case 'study':   return { gx: lot.gx + 2.25, gy: lot.gy + 0.92 };
      case 'kitchen': return { gx: lot.gx + lot.w - 0.65, gy: lot.gy + 1.85 };
      case 'bath':    return { gx: lot.gx + 0.58, gy: lot.gy + lot.d - 0.72 };
      default:        return { gx: lot.gx + lot.w * 0.5, gy: lot.gy + lot.d * 0.56 };
    }
  }

  function getFacilitySidewalkSpot(facId) {
    const facs = global.TOWN_MAP_CONFIG?.facilities || [];
    const f = facs.find((item) => item.id === facId);
    if (f) {
      const gx = f.walkwaySide === 'east' ? f.gx + f.w + 0.72 : f.gx - 0.72;
      const gy = f.gy + f.d * 0.55;
      return { gx, gy };
    }
    const fallback = {
      reception: { gx: 12.9, gy: 1.35 },
      laundry:   { gx: 12.9, gy: 15.1 },
      cafe:      { gx: 15.65, gy: 1.35 },
      gym:       { gx: 15.65, gy: 15.1 },
    };
    return fallback[facId] || { gx: 12.9, gy: 6.8 };
  }

  function pickSidewalkTreeSpot() {
    const spots = global.TOWN_MAP_CONFIG?.sidewalkTreeSpots;
    if (Array.isArray(spots) && spots.length) {
      // Chọn các cây dọc đại lộ trung tâm (gy ~ 6.08 hoặc 10.12) để cư dân đứng trên vỉa hè ngắm cây
      const avenueTrees = spots.filter((s) => Math.abs(s.gy - 6.08) < 0.3 || Math.abs(s.gy - 10.12) < 0.3);
      const list = avenueTrees.length ? avenueTrees : spots;
      const pick = list[Math.floor(Math.random() * list.length)];
      return {
        gx: pick.gx,
        gy: pick.gy < 8 ? 6.72 : 9.45,
      };
    }
    return { gx: 4.5 + Math.random() * 7, gy: 6.75 };
  }

  /**
   * Tạo lộ trình 2.5D tự nhiên theo đường phố & vỉa hè (không đi xuyên qua các nhà khác)
   */
  function buildTownWaypoints(actor, destGx, destGy, homeLot, isInsideHomeDest) {
    const waypoints = [];
    const curInside =
      actor.gx >= homeLot.gx &&
      actor.gx <= homeLot.gx + homeLot.w &&
      actor.gy >= homeLot.gy &&
      actor.gy <= homeLot.gy + homeLot.d;

    const door = getLotDoorPoint(homeLot);
    const homeSidewalkY = homeLot.doorSide === 'north' ? 9.42 : 6.78;
    const destSidewalkY = destGy < 8.1 ? 6.78 : 9.42;

    if (curInside && !isInsideHomeDest) {
      waypoints.push({ gx: door.gx, gy: door.gy });
      waypoints.push({ gx: door.gx, gy: homeSidewalkY });
    }

    if (!isInsideHomeDest) {
      // Nếu cần sang khu Đông/Tây qua ngã tư hoặc đi lên/xuống đường nhánh
      const needCrossRoadBranch = Math.abs(destGy - 6.78) > 1.2 && Math.abs(destGy - 9.42) > 1.2;
      if (needCrossRoadBranch) {
        const branchX = destGx > 14.3 ? 15.55 : 13.05;
        waypoints.push({ gx: branchX, gy: homeSidewalkY });
        waypoints.push({ gx: branchX, gy: destGy });
      } else {
        if (Math.abs(destSidewalkY - homeSidewalkY) > 0.5) {
          waypoints.push({ gx: 13.05, gy: homeSidewalkY });
          waypoints.push({ gx: 13.05, gy: destSidewalkY });
        }
      }
      waypoints.push({ gx: destGx, gy: destGy });
      return waypoints;
    }

    // Đích nằm bên trong nhà
    if (!curInside) {
      const curBranch = Math.abs(actor.gy - 6.78) > 1.4 && Math.abs(actor.gy - 9.42) > 1.4;
      if (curBranch) {
        const branchX = actor.gx > 14.3 ? 15.55 : 13.05;
        waypoints.push({ gx: branchX, gy: homeSidewalkY });
      }
      waypoints.push({ gx: door.gx, gy: homeSidewalkY });
      waypoints.push({ gx: door.gx, gy: door.gy });
    }
    waypoints.push({ gx: destGx, gy: destGy });
    return waypoints;
  }

  function pickHabitGoal(lot, profile) {
    const { hour } = getTimeInfo();

    // 22:00 – 06:00: Về giường ngủ ngon
    if (hour >= 22 || hour < 6) {
      const p = getHouseSpot(lot, 'bed');
      return {
        ...p,
        insideHome: true,
        pose: 'sleep',
        icon: '💤',
        jogging: false,
        label: 'Đang ngủ ngon trên giường',
        duration: 9 + Math.random() * 6,
      };
    }

    // 55% thời gian ban ngày thực hiện THÓI QUEN ĐẶC TRƯNG ngoài bản đồ thị trấn
    if (Math.random() < 0.58) {
      const habit = profile.habit || 'admireTrees';

      if (habit === 'jogToGym') {
        if (isTownFacilityAvailable('gym', 1)) {
          const gymPt = getFacilitySidewalkSpot('gym');
          return {
            ...gymPt,
            insideHome: false,
            pose: 'idle',
            icon: '🏋️',
            jogging: true,
            label: 'Chạy bộ tới Phòng Tập Gym & Yoga',
            duration: 7 + Math.random() * 5,
          };
        }
        // Nếu Gym chưa mở, chạy bộ rèn luyện dọc đại lộ
        return {
          gx: 2.0 + Math.random() * 10,
          gy: Math.random() < 0.5 ? 6.78 : 9.42,
          insideHome: false,
          pose: 'idle',
          icon: '🏃',
          jogging: true,
          label: 'Đang chạy bộ rèn thể lực dọc vỉa hè',
          duration: 4 + Math.random() * 3,
        };
      }

      if (habit === 'visitCafe') {
        const targetFac = isTownFacilityAvailable('cafe', 1) ? 'cafe' : 'reception';
        const pt = getFacilitySidewalkSpot(targetFac);
        return {
          ...pt,
          insideHome: false,
          pose: 'idle',
          icon: targetFac === 'cafe' ? '☕' : '🥐',
          jogging: false,
          label: targetFac === 'cafe'
            ? 'Đang ghé Khu Ăn Uống & Cà Phê thưởng thức đồ uống'
            : 'Ghé góc ăn sáng bình dân gần Quầy Lễ Tân',
          duration: 8 + Math.random() * 5,
        };
      }

      if (habit === 'visitLaundry') {
        const targetFac = isTownFacilityAvailable('laundry', 1) ? 'laundry' : 'reception';
        const pt = getFacilitySidewalkSpot(targetFac);
        return {
          ...pt,
          insideHome: false,
          pose: 'idle',
          icon: targetFac === 'laundry' ? '🫧' : '📦',
          jogging: false,
          label: targetFac === 'laundry'
            ? 'Đang ghé Tiệm Giặt Sấy Tự Động lấy đồ thơm tho'
            : 'Đi dạo ghé Quầy Lễ Tân & Trạm Giao Hàng',
          duration: 7 + Math.random() * 5,
        };
      }

      if (habit === 'visitReception') {
        const pt = getFacilitySidewalkSpot('reception');
        return {
          ...pt,
          insideHome: false,
          pose: 'idle',
          icon: '📦',
          jogging: false,
          label: 'Ghé Quầy Lễ Tân & Trạm Giao Hàng nhận bưu kiện',
          duration: 7 + Math.random() * 4,
        };
      }

      // Mặc định: admireTrees — đứng ngắm cây xanh / hoa anh đào dọc đường
      const treePt = pickSidewalkTreeSpot();
      const treeIcons = { pine: '🌲', sakura: '🌸', pastelCream: '🍦', flowerBush: '🌼' };
      const curTree = global.TownMapEngine?.getTreeStyle?.() || 'pine';
      return {
        ...treePt,
        insideHome: false,
        pose: 'idle',
        icon: treeIcons[curTree] || '🌿',
        jogging: false,
        label: 'Đang đứng ngắm hàng cây cảnh dọc vỉa hè',
        duration: 7 + Math.random() * 5,
      };
    }

    // 42% thời gian còn lại: sinh hoạt ấm cúng bên trong căn nhà
    const roomActivities = [
      { spot: 'study', pose: 'sit', icon: '📖', label: 'Đang đọc sách & làm việc tại bàn học' },
      { spot: 'kitchen', pose: 'idle', icon: '🍳', label: 'Đang chuẩn bị bữa ăn ở góc bếp' },
      { spot: 'bath', pose: 'idle', icon: '🛁', label: 'Đang thư giãn ở phòng tắm' },
      { spot: 'center', pose: 'idle', icon: '✨', label: 'Đang thư giãn trong căn nhà' },
    ];
    const pick = roomActivities[Math.floor(Math.random() * roomActivities.length)];
    const pt = getHouseSpot(lot, pick.spot);
    return {
      ...pt,
      insideHome: true,
      pose: pick.pose,
      icon: pick.icon,
      jogging: false,
      label: pick.label,
      duration: 7 + Math.random() * 5,
    };
  }

  function ensureActorForLot(lot) {
    const tenantId = getHouseTenantId(lot.id);
    if (!tenantId) {
      scheduledActors.delete(lot.id);
      return null;
    }

    let actor = scheduledActors.get(lot.id);
    if (!actor || actor.spriteId !== tenantId) {
      const start = getHouseSpot(lot, 'center');
      const wp = isoToWorld(start.gx, start.gy);
      const profile = PROFILE_MAP.get(tenantId) || HIREABLE_PROFILES[0];
      actor = {
        lotId: lot.id,
        roomId: lot.code,
        spriteId: tenantId,
        gx: start.gx,
        gy: start.gy,
        x: wp.x,
        y: wp.y,
        floor: 0,
        inElevator: false,
        facingLeft: false,
        pose: 'idle',
        icon: '✨',
        jogging: false,
        activityLabel: 'Đang ổn định chỗ ở mới',
        queue: [],
        stayTimer: 1.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      };
      const firstGoal = pickHabitGoal(lot, profile);
      actor.pendingGoal = firstGoal;
      actor.jogging = Boolean(firstGoal.jogging);
      actor.queue = buildTownWaypoints(actor, firstGoal.gx, firstGoal.gy, lot, firstGoal.insideHome);
      scheduledActors.set(lot.id, actor);
    }
    return actor;
  }

  function updateResidents(dt) {
    const unlockedLots = getUnlockedLots();
    if (!unlockedLots.length) return;

    // 1. Đồng hồ khung giờ trong game
    resData.gameMinutes = (resData.gameMinutes + dt * RESIDENTS_CONFIG.gameMinutesPerRealSec) % 1440;
    clockSaveTimer += dt;
    if (clockSaveTimer >= 6) {
      clockSaveTimer = 0;
      saveResidentStorage();
    }
    updateClockPill();

    // 2. Phát hiện lô nhà mới tháo rào chắn -> để trống sẵn cho Chủ nhà tự tuyển ứng viên
    for (const lot of unlockedLots) {
      if (!resData.knownLotIds.includes(lot.id)) {
        resData.knownLotIds.push(lot.id);
        if (!Object.prototype.hasOwnProperty.call(resData.houseTenants, lot.id)) {
          resData.houseTenants[lot.id] = null; // Phòng mới mở trống để tuyển ứng viên
        }
        saveResidentStorage();
      }
    }

    // 3. Cập nhật vị trí 2.5D & kiểm tra quá sức chi trả cho từng nhà
    let anyOverBudget = false;
    const activeLotIds = new Set();

    for (const lot of unlockedLots) {
      activeLotIds.add(lot.id);
      const tenantId = getHouseTenantId(lot.id);

      // Phòng trống: giữ tiền thuê chờ thu = 0
      if (!tenantId) {
        const upHouse = global.UpgradesEngine?.getState?.()?.houses?.[lot.id];
        if (upHouse && (upHouse.pendingRent > 0 || upHouse.pendingStacks > 0)) {
          upHouse.pendingRent = 0;
          upHouse.pendingStacks = 0;
          upHouse.rentTimer = 0;
        }
        scheduledActors.delete(lot.id);
        overBudgetNotified.delete(lot.id);
        continue;
      }

      const profile = PROFILE_MAP.get(tenantId);
      const budget = getBudgetStatus(lot.id);

      if (budget.overBudget) {
        anyOverBudget = true;
        if (!overBudgetNotified.has(lot.id)) {
          overBudgetNotified.add(lot.id);
          global.CozyBridge?.toast(
            `💸 Giá thuê ${lot.code} (${budget.effectiveRent} xu/h) đang vượt ngân sách của ${profile.name} (tối đa ${budget.maxBudget} xu/h)!`,
            'peach'
          );
          publishFeedPost({
            spriteId: profile.spriteId,
            roomId: lot.code,
            mood: 'feedback',
            text: `Phòng ${lot.code} nâng cấp đẹp lung linh thật, nhưng giá thuê ${budget.effectiveRent} xu/h đang vượt quá ngân sách ${budget.maxBudget} xu/h của mình rồi chủ nhà ơi 💸😅`,
          });
          refreshHouseCardTenantSection();
        }
      } else {
        overBudgetNotified.delete(lot.id);
      }

      const actor = ensureActorForLot(lot);
      if (!actor || !profile) continue;

      if (actor.queue.length > 0) {
        const wp = actor.queue[0];
        const dx = wp.gx - actor.gx;
        const dy = wp.gy - actor.gy;
        const dist = Math.hypot(dx, dy);
        const spd = actor.jogging ? RESIDENTS_CONFIG.jogSpeedTiles : RESIDENTS_CONFIG.walkSpeedTiles;

        if (dist <= spd * dt + 0.05) {
          actor.gx = wp.gx;
          actor.gy = wp.gy;
          actor.queue.shift();
          if (actor.queue.length === 0 && actor.pendingGoal) {
            actor.pose = actor.pendingGoal.pose;
            actor.icon = actor.pendingGoal.icon;
            actor.activityLabel = actor.pendingGoal.label;
            actor.stayTimer = actor.pendingGoal.duration;
            actor.jogging = false;
          }
        } else {
          const prevW = isoToWorld(actor.gx, actor.gy);
          actor.gx += (dx / dist) * spd * dt;
          actor.gy += (dy / dist) * spd * dt;
          const nextW = isoToWorld(actor.gx, actor.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.05) actor.facingLeft = nextW.x < prevW.x;
          actor.pose = 'walk';
          actor.icon = actor.jogging ? '🏃' : (actor.pendingGoal?.icon || '🚶');
        }
      } else {
        actor.stayTimer -= dt;
        if (actor.stayTimer <= 0) {
          const nextGoal = pickHabitGoal(lot, profile);
          actor.pendingGoal = nextGoal;
          actor.jogging = Boolean(nextGoal.jogging);
          actor.queue = buildTownWaypoints(actor, nextGoal.gx, nextGoal.gy, lot, nextGoal.insideHome);
        }
      }

      const curW = isoToWorld(actor.gx, actor.gy);
      actor.x = curW.x;
      actor.y = curW.y;
    }

    for (const id of scheduledActors.keys()) {
      if (!activeLotIds.has(id)) scheduledActors.delete(id);
    }

    // 4. Giảm dần độ hài lòng khi có cư dân bị quá sức chi trả
    if (anyOverBudget) {
      overBudgetHeartTimer += dt;
      if (overBudgetHeartTimer >= RESIDENTS_CONFIG.overBudgetTickSec) {
        overBudgetHeartTimer = 0;
        const bridge = global.CozyBridge?.getState?.();
        if (bridge && bridge.hearts > 15) {
          global.CozyBridge.updateState({ hearts: Math.max(15, bridge.hearts - 1) });
        }
      }
    } else {
      overBudgetHeartTimer = 0;
    }

    // 5. Định kỳ đăng tin đời thường lên Bảng Tin Phố Trọ
    feedTimer -= dt;
    if (feedTimer <= 0) {
      feedTimer = RESIDENTS_CONFIG.feedIntervalSec + Math.random() * 14;
      generateContextualPost(false);
    }
  }

  // ==========================================================================
  // 5. VẼ CƯ DÂN 2.5D, ICON CẢM XÚC & BONG BÓNG CẢNH BÁO "💸 Quá sức chi trả!"
  // ==========================================================================
  let origGetSprite = null;
  let emptySpriteCanvas = null;
  let resInRender = false;
  let resRendering = false;
  let resSaveDepth = 0;

  function getEmptySprite() {
    if (!emptySpriteCanvas && typeof document !== 'undefined') {
      emptySpriteCanvas = document.createElement('canvas');
      emptySpriteCanvas.width = 2;
      emptySpriteCanvas.height = 2;
    }
    return emptySpriteCanvas;
  }

  function drawTinyEmotionBubble(ctx, x, y, iconChar, phase) {
    const bob = Math.sin(animClock * 2.8 + phase) * 2.4;
    const cy = y + bob;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
    ctx.strokeStyle = '#5C4B43';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, cy, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x - 2.5, cy + 13.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '12px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconChar || '✨', x, cy + 0.6);
    ctx.restore();
  }

  function drawOverBudgetWarningBubble(ctx, x, y, phase) {
    const bob = Math.sin(animClock * 3.6 + phase) * 2.8;
    const cy = y + bob;
    const text = '💸 Quá sức chi trả!';

    ctx.save();
    ctx.font = '800 10.5px "Nunito", sans-serif';
    const w = Math.max(114, ctx.measureText(text).width + 16);
    const h = 23;

    ctx.fillStyle = '#FBEFEF';
    ctx.strokeStyle = '#C96868';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, cy - h / 2, w, h, 11.5);
    ctx.fill();
    ctx.stroke();

    // Đuôi bong bóng nhỏ
    ctx.fillStyle = '#FBEFEF';
    ctx.beginPath();
    ctx.moveTo(x - 4, cy + h / 2 - 1);
    ctx.lineTo(x, cy + h / 2 + 4.5);
    ctx.lineTo(x + 4, cy + h / 2 - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#963D3D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, cy + 0.5);
    ctx.restore();
  }

  function drawVacantHouseKey(ctx, lot) {
    const pt = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.55);
    const cy = pt.y - 26 + Math.sin(animClock * 2.4 + lot.gx) * 2.6;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 249, 0.92)';
    ctx.strokeStyle = '#9DC095';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(pt.x, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '15px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔑', pt.x, cy + 1);
    ctx.restore();
  }

  function drawResidentsOverlay(ctx) {
    if (!origGetSprite) return;

    // 1. Vẽ biểu tượng chìa khóa trên các nhà đã mở nhưng đang trống
    for (const lot of getUnlockedLots()) {
      if (!getHouseTenantId(lot.id)) {
        drawVacantHouseKey(ctx, lot);
      }
    }

    // 2. Sắp xếp cư dân theo chiều sâu 2.5D (gx + gy)
    const sorted = Array.from(scheduledActors.values()).sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
    const dispW = global.ChibiSprites?.DISPLAY_WIDTH || 64;
    const dispH = global.ChibiSprites?.DISPLAY_HEIGHT || 80;
    const scale = 0.80;
    const drawW = dispW * scale;
    const drawH = dispH * scale;

    for (const actor of sorted) {
      const budget = getBudgetStatus(actor.lotId);
      let frame = 'idle';
      if (actor.pose === 'walk') {
        const rate = actor.jogging ? 9.2 : 5.2;
        frame = Math.floor(animClock * rate + actor.phase) % 2 === 0 ? 'walk1' : 'walk2';
      } else if (actor.pose === 'sit') {
        frame = 'sit';
      } else if (actor.pose === 'sleep') {
        frame = 'sleep';
      } else {
        frame = Math.floor(animClock * 1.7 + actor.phase) % 2 === 0 ? 'idle' : 'idle2';
      }

      let sp = null;
      try {
        sp = origGetSprite(actor.spriteId, frame);
      } catch {
        continue;
      }
      if (!sp) continue;

      const drawX = actor.x;
      const drawY = actor.y + 4;

      if (actor.facingLeft) {
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(sp, -drawW / 2, -drawH, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(sp, drawX - drawW / 2, drawY - drawH, drawW, drawH);
      }

      // Hiện bong bóng cảnh báo ví tiền khi giá thuê vượt quá khả năng chi trả, ngược lại hiện icon sinh hoạt nhỏ xinh
      if (budget.overBudget) {
        drawOverBudgetWarningBubble(ctx, drawX, drawY - drawH - 12, actor.phase);
      } else {
        drawTinyEmotionBubble(ctx, drawX, drawY - drawH - 10, actor.icon, actor.phase);
      }
    }
  }

  function installCanvasAndSpriteHooks() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx || ctx._residents25dHooked) return Boolean(ctx?._residents25dHooked);
    ctx._residents25dHooked = true;

    // 1. Hook ChibiSprites.getSprite để ẩn cư dân mặc định của building.js trong khung hình render (không tạo bóng đôi)
    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function' && !global.ChibiSprites._res25dSpriteHooked) {
      origGetSprite = global.ChibiSprites.getSprite.bind(global.ChibiSprites);
      global.ChibiSprites._res25dSpriteHooked = true;
      global.ChibiSprites.getSprite = function (charId, frame) {
        if (resInRender && !resRendering && charId !== 'landlord') {
          return getEmptySprite() || origGetSprite(charId, frame);
        }
        return origGetSprite(charId, frame);
      };
    }

    // 2. Hook ctx.setTransform / save / restore sau upgrades.js & town-map.js để vẽ cư dân theo đúng ma trận camera 2.5D
    const prevSetTransform = ctx.setTransform.bind(ctx);
    const prevSave = ctx.save.bind(ctx);
    const prevRestore = ctx.restore.bind(ctx);

    ctx.setTransform = function (...args) {
      if (!resRendering) {
        resInRender = true;
        resSaveDepth = 0;
      }
      return prevSetTransform(...args);
    };

    ctx.save = function () {
      if (resInRender && !resRendering) resSaveDepth += 1;
      return prevSave();
    };

    ctx.restore = function () {
      if (resInRender && !resRendering && resSaveDepth === 1) {
        let camMatrix = null;
        try {
          camMatrix = ctx.getTransform();
        } catch {
          camMatrix = null;
        }
        resInRender = false;
        resSaveDepth = 0;

        // Cho phép upgrades.js (nội thất Lv.2/Lv.3 & Chủ nhà) và town-map.js (cây & 4 tiện ích) vẽ xong trước
        const ret = prevRestore();

        // Khôi phục lại đúng ma trận camera 2.5D để vẽ toàn bộ cư dân đang dạo phố / chạy bộ / trong nhà & bong bóng cảnh báo
        if (camMatrix) {
          resRendering = true;
          try {
            prevSave();
            prevSetTransform(camMatrix);
            drawResidentsOverlay(ctx);
            prevRestore();
          } finally {
            resRendering = false;
          }
        }
        return ret;
      }

      if (resInRender && !resRendering && resSaveDepth > 0) resSaveDepth -= 1;
      return prevRestore();
    };

    return true;
  }

  // Vẽ ảnh chân dung 2x sắc nét cho thẻ ứng viên & avatar Bảng Tin
  function renderAvatarCanvas(spriteId, size = 46) {
    const c = document.createElement('canvas');
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    c.className = 'res-avatar-canvas';

    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, c.width, c.height);

    const getter = origGetSprite || global.ChibiSprites?.getSprite;
    if (typeof getter === 'function' && spriteId) {
      try {
        const sp = getter(spriteId, 'idle');
        if (sp && sp.width > 10) {
          ctx.drawImage(sp, 14, 14, 100, 100, 0, 2, c.width, c.height);
        }
      } catch {
        /* ignore */
      }
    }
    return c;
  }

  // ==========================================================================
  // 6. HỆ THỐNG TUYỂN CHỌN ỨNG VIÊN (3 NHÓM THU NHẬP) & MỜI TRẢ PHÒNG LỊCH SỰ
  // ==========================================================================
  function getOccupiedSpriteIds() {
    const set = new Set();
    for (const lot of getUnlockedLots()) {
      const tid = getHouseTenantId(lot.id);
      if (tid) set.add(tid);
    }
    return set;
  }

  function generateCandidatesForHouse(lotId, forceRefresh = false) {
    if (!forceRefresh && Array.isArray(resData.candidatePools[lotId]) && resData.candidatePools[lotId].length >= 3) {
      const valid = resData.candidatePools[lotId].filter((id) => PROFILE_MAP.has(id) && id !== 'landlord');
      if (valid.length >= 3) return valid;
    }

    const occupied = getOccupiedSpriteIds();
    const available = HIREABLE_PROFILES.filter((p) => !occupied.has(p.spriteId));
    const pool = available.length >= 4 ? available : [...HIREABLE_PROFILES];

    const eligible = pool.filter((p) => checkCandidateEligibility(p, lotId).ok).sort(() => Math.random() - 0.5);
    const aspirational = pool.filter((p) => !checkCandidateEligibility(p, lotId).ok).sort(() => Math.random() - 0.5);

    const chosen = [];
    // Bảo đảm luôn có ít nhất 2 ứng viên đủ điều kiện dọn vào ngay + 1-2 ứng viên hạng cao hơn để người chơi biết mục tiêu nâng cấp
    for (const p of eligible.slice(0, 2)) chosen.push(p.spriteId);
    for (const p of aspirational.slice(0, 2)) {
      if (chosen.length < RESIDENTS_CONFIG.candidatesPerRoom) chosen.push(p.spriteId);
    }
    for (const p of [...eligible.slice(2), ...aspirational.slice(2)]) {
      if (chosen.length < RESIDENTS_CONFIG.candidatesPerRoom) chosen.push(p.spriteId);
    }

    resData.candidatePools[lotId] = chosen;
    saveResidentStorage();
    return chosen;
  }

  function hireCandidateForHouse(lotId, spriteId) {
    const lot = getLots().find((l) => l.id === lotId);
    const profile = PROFILE_MAP.get(spriteId);
    if (!lot || !profile || !profile.hireable) return;

    const elig = checkCandidateEligibility(profile, lotId);
    if (!elig.ok) {
      global.CozyBridge?.toast(`${profile.name} cần thêm: ${elig.missing.join(' & ')}.`, 'peach');
      return;
    }

    resData.houseTenants[lotId] = spriteId;
    delete resData.feeWaivers[lotId];
    delete resData.candidatePools[lotId];
    resData.moveInMap[lotId] = Date.now();
    overBudgetNotified.delete(lotId);
    saveResidentStorage();

    ensureActorForLot(lot);
    closeCandidatesModal();

    const cur = global.CozyBridge?.getState?.();
    if (cur) {
      global.CozyBridge.updateState({ hearts: cur.hearts + 3 });
    }

    publishFeedPost({
      spriteId: profile.spriteId,
      roomId: lot.code,
      mood: 'praise',
      text: `Xin chào cả phố trọ! Mình là ${profile.name} (${profile.job} · nhóm ${profile.tierLabel}), vừa dọn vào ${lot.code}. Rất vui được làm hàng xóm cùng mọi người! 🏡✨`,
    });

    global.CozyBridge?.toast(`Chào đón ${profile.name} chuyển vào ${lot.code} (+3♥)!`, 'sage');
    global.UpgradesEngine?.openHouseUpgradeCard?.(lotId);
    refreshHouseCardTenantSection();
  }

  function evictResidentPolitely(lotId) {
    const lot = getLots().find((l) => l.id === lotId);
    const oldId = getHouseTenantId(lotId);
    if (!lot || !oldId) return;

    const oldProfile = PROFILE_MAP.get(oldId);
    const oldName = oldProfile ? oldProfile.name : 'Cư dân';

    if (oldProfile) {
      publishFeedPost({
        spriteId: oldProfile.spriteId,
        roomId: lot.code,
        mood: 'life',
        text: `Cảm ơn chủ nhà đã hỗ trợ thanh lý hợp đồng ${lot.code} thật nhẹ nhàng. Chúc khu phố ngày càng sầm uất và đón thêm nhiều cư dân mới nhé! 💐`,
      });
    }

    resData.houseTenants[lotId] = null;
    delete resData.feeWaivers[lotId];
    delete resData.moveInMap[lotId];
    overBudgetNotified.delete(lotId);
    scheduledActors.delete(lotId);
    saveResidentStorage();

    global.CozyBridge?.toast(`Đã mời ${oldName} trả phòng lịch sự. ${lot.code} sẵn sàng đón khách thu nhập cao hơn!`, '');
    refreshHouseCardTenantSection();
    openCandidatesModal(lotId, true);
  }

  // ==========================================================================
  // 7. BẢNG TIN PHỐ TRỌ — TỰ ĐỘNG SINH BÌNH LUẬN HÀI HƯỚC TỪ TRẠNG THÁI THẬT
  // ==========================================================================
  function generateContextualPost(showToast = false) {
    const occupied = getUnlockedLots().filter((l) => Boolean(getHouseTenantId(l.id)));
    if (!occupied.length) return null;

    const lot = occupied[Math.floor(Math.random() * occupied.length)];
    const tenantId = getHouseTenantId(lot.id);
    const profile = PROFILE_MAP.get(tenantId);
    if (!profile) return null;

    const budget = getBudgetStatus(lot.id);
    const furn = getHouseFurnitureLevels(lot.id);
    const candidates = [];

    if (budget.overBudget) {
      candidates.push({
        mood: 'feedback',
        text: `Cứu ví tiền mình với! Giá thuê ${lot.code} (${budget.effectiveRent} xu/h) vượt ngân sách ${budget.maxBudget} xu/h rồi, chủ nhà xem giảm phụ phí giúp nhé 💸😭`,
      });
    } else if (budget.waiverActive) {
      candidates.push({
        mood: 'praise',
        text: `Chủ nhà tốt bụng giảm bớt phụ phí cho ${lot.code}, tháng này vẫn dư tiền mua thêm ly cà phê sáng rồi! 💖`,
      });
    }

    if (furn.bed >= 3) {
      candidates.push({
        mood: 'praise',
        text: `Giường Luxury có rèm canopy ở ${lot.code} êm quá mức quy định, sáng nay tắt báo thức 3 lần mới chịu dậy! 🛏️💤`,
      });
    } else if (furn.bed === 2) {
      candidates.push({
        mood: 'praise',
        text: `Giường gỗ chăn mây mới ở ${lot.code} nằm êm ru, chấm chủ nhà 10 điểm! 🛏️✨`,
      });
    }

    if (furn.bath === 3) {
      candidates.push({
        mood: 'praise',
        text: `Chú vịt vàng trong bồn tắm bọt phòng ${lot.code} dễ thương xỉu, ngâm mình xong hết sạch mệt mỏi! 🛁🐥`,
      });
    }

    if (isTownFacilityAvailable('gym', 1) && profile.habit === 'jogToGym') {
      candidates.push({
        mood: 'praise',
        text: 'Sáng chạy bộ ra Phòng Tập Gym & Yoga ngay góc ngã tư tiện hết sảy, không khí khu phố này chuẩn sống khỏe! 🏋️✨',
      });
    }

    if (isTownFacilityAvailable('cafe', 1)) {
      candidates.push({
        mood: 'praise',
        text: 'Ngồi bàn ngoài trời dưới ô pastel ở Khu Ăn Uống & Cà Phê uống ly cà phê sáng, ngắm người qua lại chill hết nấc! ☕🥐',
      });
    }

    if (isTownFacilityAvailable('laundry', 1)) {
      candidates.push({
        mood: 'praise',
        text: 'Tiệm Giặt Sấy Tự Động quay êm ru, quần áo thơm phức mùi nắng sớm. Quá tiện cho dân văn phòng luôn! 🫧',
      });
    } else {
      candidates.push({
        mood: 'feedback',
        text: 'Ước gì khu phố sớm lên Lv.2 mở Tiệm Giặt Sấy Tự Động để đỡ phải vắt quần áo bằng tay nhỉ 🫧😅',
      });
    }

    const treeNames = {
      pine: 'hàng thông xanh mát',
      sakura: 'hàng hoa anh đào hồng rơi cánh đẹp như phim',
      pastelCream: 'mấy cây kem pastel ngọt ngào',
      flowerBush: 'mấy bụi hoa nhỏ xinh dọc lối đi',
    };
    const treeStyle = global.TownMapEngine?.getTreeStyle?.() || 'pine';
    candidates.push({
      mood: 'life',
      text: `Chiều nay đi dạo vỉa hè ngắm ${treeNames[treeStyle] || 'hàng cây xanh'} mà thấy yêu khu phố Cozy Town này ghê! 🌿`,
    });

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    return publishFeedPost({
      spriteId: profile.spriteId,
      roomId: lot.code,
      mood: pick.mood,
      text: pick.text,
    }, showToast);
  }

  function publishFeedPost({ spriteId, roomId, mood = 'life', text }, showMiniToast = false) {
    const profile = PROFILE_MAP.get(spriteId);
    const post = {
      id: `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      spriteId,
      name: profile ? profile.name : 'Cư dân',
      handle: profile ? profile.handle : '@cudan',
      job: profile ? profile.job : 'Cư dân phố trọ',
      roomId,
      mood,
      text,
      createdAt: Date.now(),
      gameTime: getTimeInfo().text,
      liked: false,
    };

    resData.feedPosts.unshift(post);
    if (resData.feedPosts.length > RESIDENTS_CONFIG.maxFeedPosts) {
      resData.feedPosts.length = RESIDENTS_CONFIG.maxFeedPosts;
    }

    const feedModal = document.getElementById('resFeedModal');
    if (!feedModal || feedModal.hidden) {
      resData.unreadCount = Math.min(99, (resData.unreadCount || 0) + 1);
    } else {
      renderFeedModal();
    }

    saveResidentStorage();
    updateFeedBadge();

    if (showMiniToast) {
      global.CozyBridge?.toast(`💬 ${post.name} vừa đăng tin mới trên Phố Trọ`, '');
    }
    return post;
  }

  // ==========================================================================
  // 8. GIAO DIỆN COZY PASTEL: ĐỒNG HỒ, BẢNG TIN, HỒ SƠ ỨNG VIÊN & CẢNH BÁO NGÂN SÁCH
  // ==========================================================================
  let currentCandidateLotId = null;
  let currentFeedFilter = 'all';
  let lastAutoOpenedVacantLot = null;

  function injectUIAndStyles() {
    if (document.getElementById('residentsDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'residentsDynamicStyles';
    style.textContent = `
      .res-top-bar {
        position: fixed;
        top: 58px;
        left: 18px;
        z-index: 23;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .res-top-bar {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(-10px);
      }
      .res-clock-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 999px;
        background: rgba(255, 253, 249, 0.94);
        border: 1.5px solid #5C4B43;
        color: #5C4B43;
        font: 700 12.5px/1 'Nunito', sans-serif;
        box-shadow: 0 4px 12px rgba(92, 75, 67, 0.06);
      }
      .res-clock-period { color: #8B776D; font-weight: 700; }
      .res-feed-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 13px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1.5px solid #5C4B43;
        color: #5C4B43;
        font: 800 12.5px/1 'Nunito', sans-serif;
        box-shadow: 0 4px 12px rgba(92, 75, 67, 0.07);
        cursor: pointer;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .res-feed-btn:hover { background: #FBEFEF; transform: translateY(-1px); }
      .res-unread-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 19px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: #F3C6C6;
        color: #5C4B43;
        font-size: 11px;
        font-weight: 800;
      }
      .res-unread-badge.is-zero { display: none; }

      /* Khối Hồ Sơ Cư Dân tiêm vào thẻ #upHouseCard của upgrades.js */
      .res-tenant-box {
        margin: 0 0 12px;
        padding: 11px 12px;
        border-radius: 15px;
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.22);
      }
      .res-tenant-box.is-overbudget {
        background: #FFF7F5;
        border-color: #D47A7A;
      }
      .res-tenant-top {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .res-avatar-canvas {
        border-radius: 12px;
        border: 1.5px solid #5C4B43;
        background: #FAF6F0;
        flex-shrink: 0;
      }
      .res-tenant-name {
        font-size: 14px;
        font-weight: 800;
        color: #5C4B43;
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .res-tier-tag {
        font-size: 10.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
        border: 1px solid rgba(92, 75, 67, 0.25);
        background: #FFFDF9;
      }
      .res-tier-tag.t1 { background: #F5EFE6; }
      .res-tier-tag.t2 { background: #EBF4E8; color: #4A6F43; }
      .res-tier-tag.t3 { background: #FAF0CE; color: #7C5C1D; }
      .res-tenant-sub {
        font-size: 12px;
        color: #8B776D;
        margin-top: 2px;
      }
      .res-tenant-activity {
        margin-top: 8px;
        padding: 6px 9px;
        border-radius: 10px;
        background: #FFFDF9;
        font-size: 12px;
        color: #5C4B43;
        border: 1px solid rgba(92, 75, 67, 0.14);
      }

      /* Hộp cảnh báo "Giá thuê vượt quá khả năng chi trả" + 2 lựa chọn gọn gàng */
      .res-budget-alert {
        margin-top: 9px;
        padding: 10px 11px;
        border-radius: 13px;
        background: #FBEFEF;
        border: 1.5px solid #C96868;
        color: #7D3636;
        font-size: 12px;
        line-height: 1.48;
      }
      .res-budget-alert strong { font-weight: 800; }
      .res-budget-actions {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 8px;
      }
      .res-waive-btn {
        width: 100%;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1.5px solid #5C4B43;
        background: #EBF4E8;
        color: #41653C;
        font: 800 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-waive-btn:hover { background: #9DC095; color: #FFFDF9; }
      .res-evict-btn {
        width: 100%;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1.5px dashed rgba(92, 75, 67, 0.45);
        background: #FFFDF9;
        color: #7D5852;
        font: 700 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-evict-btn:hover { background: #F3C6C6; border-style: solid; border-color: #5C4B43; color: #5C4B43; }
      .res-evict-btn.solid {
        border-style: solid;
        border-color: #5C4B43;
        background: #F3C6C6;
        color: #5C4B43;
        font-weight: 800;
      }
      .res-waiver-note {
        margin-top: 7px;
        padding: 5px 9px;
        border-radius: 9px;
        background: #EBF4E8;
        border: 1px solid #9DC095;
        font-size: 11.5px;
        font-weight: 700;
        color: #466B41;
      }

      .res-vacant-box {
        text-align: center;
        padding: 13px 12px;
        background: #EBF4E8;
        border: 1.5px dashed #5C4B43;
        border-radius: 14px;
        margin-bottom: 12px;
      }
      .res-vacant-box p { margin: 0 0 9px; font-size: 12.5px; color: #5C4B43; }

      /* Modal Hồ Sơ Ứng Viên & Bảng Tin Phố Trọ */
      .res-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 48;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(92, 75, 67, 0.26);
        backdrop-filter: blur(4px);
      }
      .res-modal-backdrop[hidden] { display: none; }
      .res-modal-card {
        width: min(700px, 100%);
        max-height: min(86vh, 710px);
        display: flex;
        flex-direction: column;
        background: #FFFDF9;
        border: 1.5px solid #5C4B43;
        border-radius: 22px;
        padding: 20px 22px;
        box-shadow: 0 12px 32px rgba(92, 75, 67, 0.14);
        color: #5C4B43;
        user-select: text;
      }
      .res-modal-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .res-modal-head h2 { margin: 0; font-size: 19px; font-weight: 800; }
      .res-modal-sub { margin: 3px 0 0; font-size: 12.5px; color: #8B776D; }
      .res-modal-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
        flex-wrap: wrap;
      }
      .res-filter-pills { display: flex; gap: 6px; flex-wrap: wrap; }
      .res-pill {
        border: 1.5px solid rgba(92, 75, 67, 0.24);
        background: #FAF6F0;
        color: #5C4B43;
        border-radius: 999px;
        padding: 5px 12px;
        font: 700 12px/1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-pill.active { background: #EBF4E8; border-color: #5C4B43; }

      .res-cand-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 11px;
        overflow-y: auto;
        padding-right: 3px;
      }
      .res-cand-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.24);
        border-radius: 16px;
        padding: 13px;
      }
      .res-cand-bio { margin: 0; font-size: 12px; line-height: 1.45; color: #6F5D54; }
      .res-cand-stats { display: flex; flex-wrap: wrap; gap: 6px; }
      .res-chip {
        font-size: 11.5px;
        font-weight: 800;
        padding: 3px 9px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1px solid rgba(92, 75, 67, 0.22);
      }
      .res-chip.butter { background: #FAF0CE; }
      .res-chip.sage { background: #EBF4E8; color: #4A6F43; }
      .res-chip.peach { background: #FBEFEF; color: #9C5A5A; }
      .res-req-pill {
        display: inline-block;
        font-size: 11.5px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(92, 75, 67, 0.2);
      }
      .res-req-pill.ok { background: #EBF4E8; color: #4A6F43; }
      .res-req-pill.warn { background: #FBEFEF; color: #9C5A5A; }

      .res-hire-btn {
        width: 100%;
        padding: 8px 12px;
        border-radius: 11px;
        border: 1.5px solid #5C4B43;
        background: #9DC095;
        color: #5C4B43;
        font: 800 12.5px/1.2 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-hire-btn:hover:not(:disabled) { background: #7FA777; color: #FFFDF9; }
      .res-hire-btn:disabled {
        background: #EAE2D7;
        color: #8B776D;
        border-color: rgba(92, 75, 67, 0.28);
        cursor: not-allowed;
      }

      /* Bảng Tin Phố Trọ */
      .res-feed-list { display: flex; flex-direction: column; gap: 10px; overflow-y: auto; padding-right: 4px; }
      .res-post-card {
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.18);
        border-radius: 16px;
        padding: 13px 14px;
        display: flex;
        gap: 11px;
      }
      .res-post-body { flex: 1; min-width: 0; }
      .res-post-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .res-post-author { font-size: 13.5px; font-weight: 800; }
      .res-post-handle { font-size: 11.5px; font-weight: 600; color: #8B776D; margin-left: 5px; }
      .res-post-time { font-size: 11px; color: #8B776D; }
      .res-post-text { margin: 6px 0 9px; font-size: 13.5px; line-height: 1.5; color: #5C4B43; }
      .res-post-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .res-mood-tag {
        font-size: 11px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1px solid rgba(92, 75, 67, 0.2);
      }
      .res-mood-tag.praise { background: #EBF4E8; color: #4A6F43; }
      .res-mood-tag.feedback { background: #FBEFEF; color: #9C5A5A; }
      .res-like-btn {
        border: 1.5px solid rgba(92, 75, 67, 0.25);
        background: #FFFDF9;
        color: #5C4B43;
        border-radius: 999px;
        padding: 4px 10px;
        font: 700 12px/1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-like-btn.liked { background: #FBEFEF; border-color: #5C4B43; color: #B95D5D; }

      .res-mini-btn {
        padding: 5px 10px;
        border-radius: 9px;
        border: 1.5px solid #5C4B43;
        background: #FFFDF9;
        color: #5C4B43;
        font: 800 11.5px/1.1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-mini-btn.danger { background: #F3C6C6; }

      @media (max-width: 640px) {
        .res-top-bar { top: 52px; left: 10px; gap: 6px; }
        .res-cand-grid { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);

    const topBar = document.createElement('div');
    topBar.className = 'res-top-bar';
    topBar.id = 'resTopBar';
    topBar.innerHTML = `
      <div class="res-clock-pill" id="resClockPill" title="Khung giờ sinh hoạt của cư dân">
        <span id="resClockIcon">☀</span>
        <span id="resClockText">08:45</span>
        <span class="res-clock-period" id="resClockPeriod">· Sáng</span>
      </div>
      <button class="res-feed-btn" id="btnOpenFeed" type="button" title="Xem bình luận đời thường của cư dân">
        <span>💬 Phố Trọ</span>
        <span class="res-unread-badge is-zero" id="resUnreadBadge">0</span>
      </button>
    `;
    document.body.appendChild(topBar);

    const candModal = document.createElement('div');
    candModal.id = 'resCandidateModal';
    candModal.className = 'res-modal-backdrop';
    candModal.hidden = true;
    candModal.setAttribute('role', 'dialog');
    candModal.setAttribute('aria-modal', 'true');
    candModal.innerHTML = `
      <div class="res-modal-card">
        <div class="res-modal-head">
          <div>
            <h2 id="resCandTitle">Hồ Sơ Ứng Viên</h2>
            <p class="res-modal-sub" id="resCandSub">Chọn khách thuê có ngân sách và yêu cầu phù hợp với nội thất phòng & tiện ích khu phố.</p>
          </div>
          <button class="icon-close" id="btnCloseCandModal" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="res-modal-toolbar">
          <div id="resCandSummary" class="res-filter-pills"></div>
          <button class="btn-soft" id="btnRefreshCandidates" type="button" style="padding:6px 12px;font-size:12.5px;">
            ↻ Đổi nhóm ứng viên
          </button>
        </div>
        <div class="res-cand-grid" id="resCandGrid"></div>
      </div>
    `;
    document.body.appendChild(candModal);

    const feedModal = document.createElement('div');
    feedModal.id = 'resFeedModal';
    feedModal.className = 'res-modal-backdrop';
    feedModal.hidden = true;
    feedModal.setAttribute('role', 'dialog');
    feedModal.setAttribute('aria-modal', 'true');
    feedModal.innerHTML = `
      <div class="res-modal-card" style="width:min(560px,100%);">
        <div class="res-modal-head">
          <div>
            <h2>💬 Bảng Tin Phố Trọ</h2>
            <p class="res-modal-sub">Nhịp sống đời thường & phản hồi thật từ cư dân khu phố Cozy Town.</p>
          </div>
          <button class="icon-close" id="btnCloseFeedModal" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="res-modal-toolbar">
          <div class="res-filter-pills" id="resFeedFilters">
            <button class="res-pill active" data-ff="all" type="button">Tất cả</button>
            <button class="res-pill" data-ff="praise" type="button">Khen ngợi</button>
            <button class="res-pill" data-ff="feedback" type="button">Góp ý</button>
          </div>
          <button class="btn-soft" id="btnNewFeedPost" type="button" style="padding:6px 12px;font-size:12.5px;">
            ↻ Nghe ngóng tin mới
          </button>
        </div>
        <div class="res-feed-list" id="resFeedList"></div>
      </div>
    `;
    document.body.appendChild(feedModal);

    document.getElementById('btnOpenFeed')?.addEventListener('click', openFeedModal);
    document.getElementById('btnCloseFeedModal')?.addEventListener('click', closeFeedModal);
    document.getElementById('btnCloseCandModal')?.addEventListener('click', closeCandidatesModal);

    document.getElementById('btnRefreshCandidates')?.addEventListener('click', () => {
      if (!currentCandidateLotId) return;
      generateCandidatesForHouse(currentCandidateLotId, true);
      renderCandidatesModal();
    });

    document.getElementById('btnNewFeedPost')?.addEventListener('click', () => {
      generateContextualPost(false);
      renderFeedModal();
    });

    document.querySelectorAll('#resFeedFilters .res-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentFeedFilter = btn.dataset.ff;
        document.querySelectorAll('#resFeedFilters .res-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderFeedModal();
      });
    });

    candModal.addEventListener('click', (e) => {
      if (e.target === candModal) closeCandidatesModal();
    });
    feedModal.addEventListener('click', (e) => {
      if (e.target === feedModal) closeFeedModal();
    });

    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!candModal.hidden) closeCandidatesModal();
        else if (!feedModal.hidden) closeFeedModal();
      }
    });
  }

  function updateClockPill() {
    const t = getTimeInfo();
    const iconEl = document.getElementById('resClockIcon');
    const textEl = document.getElementById('resClockText');
    const periodEl = document.getElementById('resClockPeriod');
    if (iconEl && iconEl.textContent !== t.icon) iconEl.textContent = t.icon;
    if (textEl && textEl.textContent !== t.text) textEl.textContent = t.text;
    if (periodEl && periodEl.textContent !== `· ${t.period}`) periodEl.textContent = `· ${t.period}`;
  }

  function updateFeedBadge() {
    const badge = document.getElementById('resUnreadBadge');
    if (!badge) return;
    const count = resData.unreadCount || 0;
    badge.textContent = count;
    badge.classList.toggle('is-zero', count <= 0);
  }

  // ==========================================================================
  // 9. RENDER MODAL HỒ SƠ ỨNG VIÊN & BẢNG TIN PHỐ TRỌ
  // ==========================================================================
  function openCandidatesModal(lotId, forceRefresh = false) {
    currentCandidateLotId = lotId;
    generateCandidatesForHouse(lotId, forceRefresh);
    renderCandidatesModal();
    const modal = document.getElementById('resCandidateModal');
    if (modal) modal.hidden = false;
  }

  function closeCandidatesModal() {
    const modal = document.getElementById('resCandidateModal');
    if (modal) modal.hidden = true;
    currentCandidateLotId = null;
  }

  function renderCandidatesModal() {
    const lotId = currentCandidateLotId;
    if (!lotId) return;

    const titleEl = document.getElementById('resCandTitle');
    const sumEl = document.getElementById('resCandSummary');
    const gridEl = document.getElementById('resCandGrid');
    if (!gridEl) return;

    const lotCode = getLotCode(lotId);
    const rawRent = getRawHouseRentPerHour(lotId);
    const avgFurn = getHouseAvgFurnitureLevel(lotId).toFixed(1);

    if (titleEl) titleEl.textContent = `🔑 Hồ Sơ Ứng Viên · ${lotCode}`;
    if (sumEl) {
      sumEl.innerHTML = `
        <span class="res-chip butter">Giá thuê phòng: ${rawRent} xu/h</span>
        <span class="res-chip">Nội thất TB: Lv.${avgFurn}</span>
        <span class="res-chip ${isTownFacilityAvailable('laundry') ? 'sage' : ''}">🫧 Giặt Sấy ${isTownFacilityAvailable('laundry') ? '✓' : '🔒'}</span>
        <span class="res-chip ${isTownFacilityAvailable('cafe') ? 'sage' : ''}">☕ Ăn Uống ${isTownFacilityAvailable('cafe') ? '✓' : '🔒'}</span>
        <span class="res-chip ${isTownFacilityAvailable('gym') ? 'sage' : ''}">🏋️ Gym ${isTownFacilityAvailable('gym') ? '✓' : '🔒'}</span>
      `;
    }

    const candIds = generateCandidatesForHouse(lotId, false);
    gridEl.innerHTML = '';

    candIds.forEach((spriteId) => {
      const p = PROFILE_MAP.get(spriteId);
      if (!p) return;
      const elig = checkCandidateEligibility(p, lotId);
      const canAffordRoom = p.maxBudgetPerHour >= rawRent;

      const card = document.createElement('article');
      card.className = 'res-cand-card';

      const top = document.createElement('div');
      top.className = 'res-tenant-top';
      top.appendChild(renderAvatarCanvas(p.spriteId, 48));

      const meta = document.createElement('div');
      meta.innerHTML = `
        <div class="res-tenant-name">
          <span>${p.name}</span>
          <span class="res-tier-tag t${p.tier}">${p.tierLabel}</span>
        </div>
        <div class="res-tenant-sub">${p.job}</div>
      `;
      top.appendChild(meta);

      const stats = document.createElement('div');
      stats.className = 'res-cand-stats';
      stats.innerHTML = `
        <span class="res-chip ${canAffordRoom ? 'butter' : 'peach'}">Ngân sách: tối đa ${p.maxBudgetPerHour.toLocaleString('vi-VN')} xu/h</span>
        <span class="res-chip">${p.habitLabel}</span>
      `;

      const bio = document.createElement('p');
      bio.className = 'res-cand-bio';
      bio.textContent = p.bio;

      const req = document.createElement('div');
      if (elig.ok) {
        req.innerHTML = `<span class="res-req-pill ok">${canAffordRoom ? '✓ Phù hợp hoàn toàn với phòng này' : '⚠ Phòng đang cao hơn ngân sách tối đa'}</span>`;
      } else {
        req.innerHTML = `<span class="res-req-pill warn">✕ Yêu cầu: ${elig.missing.join(' · ')}</span>`;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'res-hire-btn';
      btn.disabled = !elig.ok;
      btn.textContent = elig.ok ? `Ký hợp đồng đón ${p.name}` : 'Chưa đủ điều kiện đón khách này';
      btn.addEventListener('click', () => hireCandidateForHouse(lotId, p.spriteId));

      card.append(top, stats, bio, req, btn);
      gridEl.appendChild(card);
    });
  }

  function openFeedModal() {
    const modal = document.getElementById('resFeedModal');
    if (!modal) return;
    resData.unreadCount = 0;
    saveResidentStorage();
    updateFeedBadge();

    if (resData.feedPosts.length === 0) {
      generateContextualPost(false);
      generateContextualPost(false);
    }

    renderFeedModal();
    modal.hidden = false;
  }

  function closeFeedModal() {
    const modal = document.getElementById('resFeedModal');
    if (modal) modal.hidden = true;
  }

  function formatRelativeTime(ts) {
    const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (sec < 30) return 'Vừa xong';
    if (sec < 60) return `${sec} giây trước`;
    const mins = Math.floor(sec / 60);
    if (mins < 60) return `${mins} phút trước`;
    return `${Math.floor(mins / 60)} giờ trước`;
  }

  function renderFeedModal() {
    const listEl = document.getElementById('resFeedList');
    if (!listEl) return;

    const posts = resData.feedPosts.filter((p) => currentFeedFilter === 'all' || p.mood === currentFeedFilter);
    if (!posts.length) {
      listEl.innerHTML = `<div class="res-modal-sub" style="text-align:center;padding:24px 0;">Chưa có tin mới ở mục này. Bấm "Nghe ngóng tin mới" nhé!</div>`;
      return;
    }

    listEl.innerHTML = '';
    const moodText = { praise: 'Khen ngợi', feedback: 'Góp ý', life: 'Đời thường' };

    for (const post of posts) {
      const card = document.createElement('article');
      card.className = 'res-post-card';
      card.appendChild(renderAvatarCanvas(post.spriteId, 42));

      const body = document.createElement('div');
      body.className = 'res-post-body';
      body.innerHTML = `
        <div class="res-post-meta">
          <div>
            <span class="res-post-author">${post.name}</span>
            <span class="res-post-handle">${post.handle} · ${post.roomId}</span>
          </div>
          <span class="res-post-time">${post.gameTime || ''} · ${formatRelativeTime(post.createdAt)}</span>
        </div>
        <p class="res-post-text">${post.text}</p>
        <div class="res-post-actions">
          <span class="res-mood-tag ${post.mood}">${moodText[post.mood] || 'Đời thường'}</span>
          <button class="res-like-btn ${post.liked ? 'liked' : ''}" type="button">
            ${post.liked ? '♥ Đã thả tim' : '♡ Thả tim (+1♥)'}
          </button>
        </div>
      `;

      body.querySelector('.res-like-btn')?.addEventListener('click', () => {
        if (!post.liked) {
          post.liked = true;
          saveResidentStorage();
          const cur = global.CozyBridge?.getState?.();
          if (cur) global.CozyBridge.updateState({ hearts: cur.hearts + 1 });
          global.CozyBridge?.toast(`Bạn đã thả tim cho ${post.name} (+1♥)`, 'sage');
          renderFeedModal();
        }
      });

      card.appendChild(body);
      listEl.appendChild(card);
    }
  }

  // ==========================================================================
  // 10. TIÊM HỒ SƠ CƯ DÂN & CẢNH BÁO NGÂN SÁCH VÀO THẺ NHÀ CỦA UPGRADES.JS (#upHouseCard)
  // ==========================================================================
  function detectLotFromCard(cardEl) {
    const titleEl = cardEl.querySelector('.up-card-title, .bld-insp-title');
    if (!titleEl) return null;
    const text = titleEl.textContent || '';
    for (const lot of getLots()) {
      if (text.includes(lot.code) || text.includes(lot.name)) {
        return lot;
      }
    }
    return null;
  }

  function enhanceHouseCard() {
    const cardEl = document.getElementById('upHouseCard') || document.getElementById('bldInspector');
    if (!cardEl || cardEl.hidden) {
      lastAutoOpenedVacantLot = null;
      return;
    }

    if (cardEl.querySelector('[data-res-enhanced="1"]')) return;

    const lot = detectLotFromCard(cardEl);
    if (!lot || !isLotUnlocked(lot)) return;

    const anchorEl = cardEl.querySelector('.up-summary, .bld-summary-bar') || cardEl.querySelector('.up-card-head');
    const tenantId = getHouseTenantId(lot.id);

    // TRƯỜNG HỢP A: NHÀ ĐANG TRỐNG -> MỞ HỒ SƠ ỨNG VIÊN
    if (!tenantId) {
      const box = document.createElement('div');
      box.className = 'res-vacant-box';
      box.dataset.resEnhanced = '1';
      box.innerHTML = `
        <p><strong>${lot.code}</strong> đang trống. Hãy chọn ứng viên có ngân sách phù hợp với nội thất & tiện ích khu phố!</p>
        <button class="res-hire-btn" type="button">🔑 Mở Hồ Sơ Ứng Viên (4 khách)</button>
      `;
      box.querySelector('button')?.addEventListener('click', () => openCandidatesModal(lot.id, false));
      anchorEl?.insertAdjacentElement('afterend', box);

      if (lastAutoOpenedVacantLot !== lot.id) {
        lastAutoOpenedVacantLot = lot.id;
        openCandidatesModal(lot.id, false);
      }
      return;
    }

    // TRƯỜNG HỢP B: NHÀ CÓ CƯ DÂN -> HIỆN HỒ SƠ + CẢNH BÁO QUÁ SỨC CHI TRẢ (NẾU CÓ)
    lastAutoOpenedVacantLot = null;
    const budget = getBudgetStatus(lot.id);
    const profile = budget.profile;
    if (!profile) return;

    const actor = scheduledActors.get(lot.id);
    const box = document.createElement('div');
    box.className = `res-tenant-box ${budget.overBudget ? 'is-overbudget' : ''}`;
    box.dataset.resEnhanced = '1';

    const top = document.createElement('div');
    top.className = 'res-tenant-top';
    top.appendChild(renderAvatarCanvas(profile.spriteId, 44));

    const info = document.createElement('div');
    info.innerHTML = `
      <div class="res-tenant-name">
        <span>${profile.name}</span>
        <span class="res-tier-tag t${profile.tier}">${profile.tierLabel}</span>
      </div>
      <div class="res-tenant-sub">${profile.job} · Ngân sách tối đa ${profile.maxBudgetPerHour.toLocaleString('vi-VN')} xu/h</div>
    `;
    top.appendChild(info);

    const act = document.createElement('div');
    act.className = 'res-tenant-activity';
    act.textContent = `${actor?.icon || '✨'} ${actor?.activityLabel || profile.habitLabel}`;

    box.append(top, act);

    // Nếu giá thuê vượt quá ngân sách tối đa -> hiện thông báo rõ + 2 nút chọn gọn gàng
    if (budget.overBudget) {
      const alertEl = document.createElement('div');
      alertEl.className = 'res-budget-alert';
      alertEl.innerHTML = `
        <div>
          💸 <strong>Giá thuê (${budget.effectiveRent.toLocaleString('vi-VN')} xu/h)</strong> đang vượt ngân sách của
          <strong>${profile.name}</strong> (tối đa ${budget.maxBudget.toLocaleString('vi-VN')} xu/h). Độ hài lòng đang giảm dần!
        </div>
        <div class="res-budget-actions">
          <button class="res-waive-btn" data-act="waive" type="button">
            🤝 Giảm bớt phụ phí giữ khách (${budget.maxBudget} xu/h)
          </button>
          <button class="res-evict-btn solid" data-act="evict" type="button">
            💐 Mời trả phòng lịch sự (tuyển khách giàu hơn)
          </button>
        </div>
      `;
      alertEl.querySelector('[data-act="waive"]')?.addEventListener('click', () => waiveExtraFees(lot.id));
      alertEl.querySelector('[data-act="evict"]')?.addEventListener('click', () => evictResidentPolitely(lot.id));
      box.appendChild(alertEl);
    } else {
      if (budget.waiverActive) {
        const note = document.createElement('div');
        note.className = 'res-waiver-note';
        note.textContent = `✓ Đã giảm phụ phí giữ khách (${budget.effectiveRent} xu/h thay vì ${budget.rawRent} xu/h)`;
        box.appendChild(note);
      }

      const evictWrap = document.createElement('div');
      evictWrap.style.marginTop = '8px';
      const evictBtn = document.createElement('button');
      evictBtn.type = 'button';
      evictBtn.className = 'res-evict-btn';
      evictBtn.textContent = 'Mời trả phòng lịch sự (Thanh lý hợp đồng)';
      evictBtn.addEventListener('click', () => {
        evictWrap.innerHTML = `
          <div class="res-budget-alert" style="margin-top:0;background:#FAF6F0;border-color:#5C4B43;color:#5C4B43;">
            Gửi lời cảm ơn và mời <strong>${profile.name}</strong> trả phòng để tuyển khách thu nhập cao hơn?
            <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:7px;">
              <button class="res-mini-btn" data-c="no" type="button">Giữ lại</button>
              <button class="res-mini-btn danger" data-c="yes" type="button">Xác nhận</button>
            </div>
          </div>
        `;
        evictWrap.querySelector('[data-c="no"]')?.addEventListener('click', () => {
          evictWrap.innerHTML = '';
          evictWrap.appendChild(evictBtn);
        });
        evictWrap.querySelector('[data-c="yes"]')?.addEventListener('click', () => evictResidentPolitely(lot.id));
      });
      evictWrap.appendChild(evictBtn);
      box.appendChild(evictWrap);
    }

    anchorEl?.insertAdjacentElement('afterend', box);
  }

  function refreshHouseCardTenantSection() {
    const old = document.querySelector('#upHouseCard [data-res-enhanced="1"], #bldInspector [data-res-enhanced="1"]');
    if (old) old.remove();
    enhanceHouseCard();
  }

  function observeHouseCards() {
    for (const id of ['upHouseCard', 'bldInspector']) {
      const el = document.getElementById(id);
      if (!el || el._resObserved) continue;
      el._resObserved = true;
      const obs = new MutationObserver(() => enhanceHouseCard());
      obs.observe(el, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function hookModalOpenCheck() {
    if (!global.CozyBridge || typeof global.CozyBridge.isAnyModalOpen !== 'function') return;
    if (global.CozyBridge._resModalHooked) return;
    const orig = global.CozyBridge.isAnyModalOpen.bind(global.CozyBridge);
    global.CozyBridge._resModalHooked = true;
    global.CozyBridge.isAnyModalOpen = function () {
      const cand = document.getElementById('resCandidateModal');
      const feed = document.getElementById('resFeedModal');
      if ((cand && !cand.hidden) || (feed && !feed.hidden)) return true;
      return orig();
    };
  }

  // ==========================================================================
  // 11. VÒNG LẶP CẬP NHẬT & KHỞI TẠO MODULE
  // ==========================================================================
  let lastTs = 0;

  function residentLoop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animClock += dt;

    updateResidents(dt);
    requestAnimationFrame(residentLoop);
  }

  function initResidents() {
    injectUIAndStyles();
    hookModalOpenCheck();
    updateClockPill();
    updateFeedBadge();

    const waitReady = (tries = 0) => {
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas?.getContext?.('2d');
      // Đợi upgrades.js & town-map.js gắn xong hook canvas trước để thứ tự vẽ chuẩn 100%
      const upReady = !global.UpgradesEngine || Boolean(ctx?._upgradesHooked) || tries > 22;

      if (canvas && global.BuildingEngine && upReady) {
        installCanvasAndSpriteHooks();
        observeHouseCards();
        enhanceHouseCard();
        if (resData.feedPosts.length === 0) {
          generateContextualPost(false);
        }
      } else if (tries < 60) {
        setTimeout(() => waitReady(tries + 1), 50);
      }
    };
    waitReady();

    requestAnimationFrame(residentLoop);
  }

  // Xuất API sạch ra global (giữ nguyên tên biến & hàm để không lỗi events.js)
  global.RESIDENT_PROFILES = RESIDENT_PROFILES;
  global.ResidentsEngine = {
    PROFILES: RESIDENT_PROFILES,
    HIREABLE_PROFILES,
    CONFIG: RESIDENTS_CONFIG,
    getProfile: (id) => PROFILE_MAP.get(id) || null,
    getTimeInfo,
    getActors: () => scheduledActors,
    getHouseTenant: getHouseTenantId,
    getBudgetStatus,
    waiveExtraFees,
    openCandidatesModal,
    closeCandidatesModal,
    openFeedModal,
    closeFeedModal,
    evictResidentPolitely,
    generatePostNow: () => generateContextualPost(true),
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResidents);
  } else {
    initResidents();
  }
})(window);
