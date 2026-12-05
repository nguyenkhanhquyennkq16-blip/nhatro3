/**
 * ============================================================================
 * COZY APARTMENT — HỆ THỐNG MỞ KHÓA THEO CẤP ĐỘ (level_unlocks.js)
 * ============================================================================
 * File độc lập — KHÔNG làm hỏng srs.js & localStorage ('cozy_unlocks_v1').
 *
 * Cải tiến giao diện gọn thoáng:
 *  - XÓA HOÀN TOÀN khung trắng 2 dòng ở đáy màn hình (.lu-dock) và các nhãn nổi
 *    dư thừa (Mốc Lv.2, Thuê nhà +4%, .lu-float-requests).
 *  - Thu gọn toàn bộ tính năng thành 1 nút viên thuốc siêu gọn duy nhất
 *    (`⭐ Lộ trình`, cao tối đa 30px, đệm 4px 10px) gắn gọn trên Header / Menu.
 *  - Chỉ khi bấm vào nút mới mở Pop-up chi tiết các mốc Lv.1 -> Lv.6 (và mở rộng)
 *    cùng các nút mở nhanh Yêu cầu, Thú cưng, Thu tầng, Ghép đôi, BBQ.
 *
 * Xuất ra global:
 *  - window.LevelUnlocks
 *  - window.LEVEL_MILESTONES
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cozy_unlocks_v1';
  const SCHEMA_VERSION = 1;
  const CHORE_SPAWN_INTERVAL_MS = 45 * 1000;
  const BBQ_COOLDOWN_MS = 10 * 60 * 1000;
  const BBQ_COOLDOWN_LV7_MS = 5 * 60 * 1000;
  const PET_BONUS_PAYOUT_INTERVAL_MS = 30 * 1000;

  // ==========================================================================
  // 1. BẢNG LỘ TRÌNH THĂNG CẤP (LEVEL_MILESTONES: Lv.1 -> Lv.8)
  // ==========================================================================
  const LEVEL_MILESTONES = [
    {
      level: 1,
      featureKey: 'starter',
      icon: '🏡',
      badge: 'Khởi đầu',
      title: 'Khởi Nghiệp Chủ Trọ',
      shortName: 'Khu Trọ Nắng Mai',
      req: { coins: 0, happiness: 0, srsLv2Words: 0 },
      rewards: { diamonds: 0, coins: 0, maxHappinessBonus: 0 },
      summary: 'Mở cửa khu trọ đầu tiên, thu tiền thuê và bắt đầu ôn tập từ vựng SRS.',
      guide: 'Thu tiền phòng bằng Space, nhấn Kho Từ để ôn tập và đưa từ vựng lên SRS Cấp 2+.',
      ctaLabel: 'Bắt đầu quản lý',
    },
    {
      level: 2,
      featureKey: 'resident_requests',
      icon: '🛎️',
      badge: 'Tính năng mới',
      title: 'Yêu Cầu Vặt Của Cư Dân',
      shortName: 'Yêu Cầu Vặt',
      req: { coins: 350, happiness: 80, srsLv2Words: 3 },
      rewards: { diamonds: 15, coins: 120, maxHappinessBonus: 0 },
      summary: 'Định kỳ xuất hiện yêu cầu nhỏ trên phòng (chỉnh bản lề cửa, siết ốc kệ sách, pha trà sữa sắn...).',
      guide: 'Khi có yêu cầu mới, bấm phím Space hoặc mở mục Yêu Cầu trong bảng Lộ trình để giải 1 từ yếu nhận Kim cương + Tim!',
      ctaLabel: 'Xem Yêu Cầu Vặt ngay',
    },
    {
      level: 3,
      featureKey: 'resident_pets',
      icon: '🐾',
      badge: 'Tính năng mới',
      title: 'Thú Cưng Cư Dân',
      shortName: 'Thú Cưng Mini',
      req: { coins: 850, happiness: 86, srsLv2Words: 6 },
      rewards: { diamonds: 25, coins: 200, maxHappinessBonus: 5 },
      summary: 'Nhận nuôi mèo/cún mini vào các căn phòng đã nâng cấp; thú cưng tự đi lon ton, phát tim nhỏ và cộng +10% tiền thuê.',
      guide: 'Mở bảng Thú Cưng trong Pop-up Lộ trình, chọn phòng đã lắp nội thất và nhận nuôi 1 bé mèo/cún mini.',
      ctaLabel: 'Nhận nuôi Thú Cưng',
    },
    {
      level: 4,
      featureKey: 'floor_collect',
      icon: '⚡',
      badge: 'Tính năng mới',
      title: 'Thu Tiền Nhanh Cả Tầng',
      shortName: 'Thu x2 Cả Tầng',
      req: { coins: 1600, happiness: 90, srsLv2Words: 10 },
      rewards: { diamonds: 35, coins: 320, maxHappinessBonus: 5 },
      summary: 'Mở nút Thu cả tầng và Thu x2 cả tầng — giải 1 từ vựng đến hạn để thu gộp x2 toàn bộ phòng đang có tiền trên cùng 1 tầng.',
      guide: 'Mở bảng Thu Cả Tầng trong Pop-up Lộ trình, chọn tầng có xu chờ thu rồi bấm "Thu x2 cả tầng".',
      ctaLabel: 'Mở Thu Nhanh Cả Tầng',
    },
    {
      level: 5,
      featureKey: 'couple_bonus',
      icon: '💑',
      badge: 'Tính năng mới',
      title: 'Ghép Đôi Cư Dân (Couple Bonus)',
      shortName: 'Ghép Đôi +20%',
      req: { coins: 2800, happiness: 94, srsLv2Words: 15 },
      rewards: { diamonds: 50, coins: 480, maxHappinessBonus: 5 },
      summary: 'Ghép 2 cư dân vào Căn hộ đôi để tăng +20% tiền thuê và kích hoạt các hoạt động nấu ăn, trò chuyện đôi ấm cúng.',
      guide: 'Mở bảng Ghép Đôi trong Pop-up Lộ trình, chọn một Căn hộ đôi và bấm Ghép Đôi ngay!',
      ctaLabel: 'Ghép Đôi Cư Dân',
    },
    {
      level: 6,
      featureKey: 'rooftop_bbq',
      icon: '🍖',
      badge: 'Sự kiện lớn',
      title: 'Tiệc BBQ Sân Thượng & Sự Kiện Cuối Tuần',
      shortName: 'BBQ Sân Thượng',
      req: { coins: 4500, happiness: 98, srsLv2Words: 22 },
      rewards: { diamonds: 75, coins: 700, maxHappinessBonus: 10 },
      summary: 'Mở sân thượng ban công hoa với đèn dây lấp lánh + bàn nướng khói thơm; vượt thử thách nhanh 3 từ vựng để nhận rương Xu lớn & tăng max độ hài lòng cả khu nhà.',
      guide: 'Mở Tiệc BBQ Sân Thượng từ Pop-up Lộ trình và bấm "Thử thách 3 từ vựng" để khui rương Xu lớn!',
      ctaLabel: 'Tổ chức Tiệc BBQ',
    },
    {
      level: 7,
      featureKey: 'language_club',
      icon: '📚',
      badge: 'Nâng cao',
      title: 'Câu Lạc Bộ Ngoại Ngữ Chung Cư',
      shortName: 'CLB Ngoại Ngữ',
      req: { coins: 7200, happiness: 105, srsLv2Words: 32 },
      rewards: { diamonds: 100, coins: 1100, maxHappinessBonus: 10 },
      summary: 'Cư dân cùng nhau học tiếng Anh mỗi tối: +15% thưởng Kim cương & Xu từ mọi hoạt động SRS, giảm 50% thời gian hồi Tiệc BBQ.',
      guide: 'Hiệu ứng tự động kích hoạt toàn khu trọ mỗi khi bạn hoàn thành yêu cầu vặt, thu x2 tầng hoặc tổ chức BBQ.',
      ctaLabel: 'Xem Lộ Trình',
    },
    {
      level: 8,
      featureKey: 'five_star_city',
      icon: '👑',
      badge: 'Đỉnh cao',
      title: 'Khu Đô Thị Đáng Sống 5 Sao',
      shortName: 'Chủ Trọ 5 Sao',
      req: { coins: 11000, happiness: 115, srsLv2Words: 45 },
      rewards: { diamonds: 180, coins: 2000, maxHappinessBonus: 15 },
      summary: 'Đạt danh hiệu Chủ Trọ Huyền Thoại! Tăng +25% toàn bộ thưởng thu hoạch, mở khóa Vương Miện 5 Sao và Rương BBQ Siêu Cấp.',
      guide: 'Tất cả tính năng đã mở khóa tối đa — tiếp tục duy trì chuỗi ôn tập SRS mỗi ngày để khu trọ luôn rực rỡ!',
      ctaLabel: 'Tuyệt vời!',
    },
  ];

  // ==========================================================================
  // 2. DỮ LIỆU YÊU CẦU VẶT (Lv.2), THÚ CƯNG (Lv.3), HOẠT ĐỘNG ĐÔI (Lv.5)
  // ==========================================================================
  const CHORE_TEMPLATES = [
    {
      id: 'balcony_hinge',
      icon: '🪟',
      title: 'Chỉnh bản lề cửa ban công đón gió',
      detail: 'Cửa ban công hơi kêu cót két mỗi khi gió chiều thổi qua.',
      diamonds: 4,
      hearts: 3,
      coins: 35,
    },
    {
      id: 'bookshelf_screw',
      icon: '🪛',
      title: 'Siết lại ốc kệ sách',
      detail: 'Kệ sách gỗ thông hơi lung lay sau khi xếp thêm sách mới.',
      diamonds: 4,
      hearts: 3,
      coins: 32,
    },
    {
      id: 'cassava_milk_tea',
      icon: '🧋',
      title: 'Pha trà sữa sắn',
      detail: 'Cư dân thèm một ly trà sữa sắn ấm béo để vừa uống vừa ôn bài.',
      diamonds: 5,
      hearts: 4,
      coins: 40,
    },
    {
      id: 'warm_lamp',
      icon: '💡',
      title: 'Thay bóng đèn vàng góc đọc sách',
      detail: 'Ánh sáng vàng dịu giúp phòng ấm cúng hơn vào buổi tối.',
      diamonds: 3,
      hearts: 3,
      coins: 30,
    },
    {
      id: 'water_succulents',
      icon: '🪴',
      title: 'Tưới chậu sen đá ngoài ban công',
      detail: 'Cư dân đi làm về muộn nhờ chủ nhà chăm hộ mấy chậu cây nhỏ.',
      diamonds: 3,
      hearts: 4,
      coins: 28,
    },
    {
      id: 'pastel_curtain',
      icon: '🎀',
      title: 'Chỉnh lại thanh rèm cửa pastel',
      detail: 'Rèm cửa bị kẹt nhẹ một góc, chỉnh lại để nắng sáng vào đều.',
      diamonds: 4,
      hearts: 3,
      coins: 36,
    },
    {
      id: 'key_hook',
      icon: '🔑',
      title: 'Dán móc treo chìa khóa cạnh cửa',
      detail: 'Giúp cư dân không còn tìm chìa khóa mỗi sáng vội đi làm.',
      diamonds: 3,
      hearts: 2,
      coins: 30,
    },
    {
      id: 'matcha_cookie',
      icon: '🍪',
      title: 'Mời đĩa bánh quy bơ nóng hổi',
      detail: 'Bánh mới ra lò từ bếp chung, mang lên mời hàng xóm thân thiện.',
      diamonds: 5,
      hearts: 5,
      coins: 45,
    },
  ];

  const PET_CATALOG = [
    {
      id: 'milo_orange_cat',
      species: 'cat',
      name: 'Mèo Mướp Cam',
      icon: '🐱',
      costCoins: 180,
      costDiamonds: 5,
      rentBonusRate: 0.1,
      bodyColor: '#F2A96B',
      earColor: '#DE8544',
      bellyColor: '#FFF3E4',
      desc: 'Thích nằm sưởi nắng bên ban công và chạy lon ton đón chủ nhà.',
    },
    {
      id: 'mochi_british_cat',
      species: 'cat',
      name: 'Mèo Mochi Xám Kem',
      icon: '🐈',
      costCoins: 220,
      costDiamonds: 6,
      rentBonusRate: 0.1,
      bodyColor: '#B8C4CE',
      earColor: '#8B9AA8',
      bellyColor: '#F3F6F9',
      desc: 'Tròn trịa mềm mịn, hay dụi đầu phát tim nhỏ làm cư dân rất vui.',
    },
    {
      id: 'bento_corgi',
      species: 'dog',
      name: 'Cún Corgi Chân Ngắn',
      icon: '🐶',
      costCoins: 240,
      costDiamonds: 8,
      rentBonusRate: 0.1,
      bodyColor: '#E8A86C',
      earColor: '#C57B40',
      bellyColor: '#FFF9F0',
      desc: 'Lắc mông đi lon ton khắp phòng, tăng +10% tiền thuê căn hộ.',
    },
    {
      id: 'latte_poodle',
      species: 'dog',
      name: 'Cún Poodle Kem Sữa',
      icon: '🐩',
      costCoins: 260,
      costDiamonds: 8,
      rentBonusRate: 0.1,
      bodyColor: '#F3DEC5',
      earColor: '#D6B692',
      bellyColor: '#FFFDF8',
      desc: 'Thông minh và quấn người, thích ngồi nghe cư dân luyện phát âm.',
    },
    {
      id: 'tama_calico',
      species: 'cat',
      name: 'Mèo Tam Thể May Mắn',
      icon: '🐱',
      costCoins: 290,
      costDiamonds: 10,
      rentBonusRate: 0.1,
      bodyColor: '#FFF7EE',
      earColor: '#E5955B',
      bellyColor: '#4E4440',
      desc: 'Mang lại may mắn cho cả tầng và liên tục thả tim nhỏ.',
    },
    {
      id: 'yuzu_shiba',
      species: 'dog',
      name: 'Cún Shiba Cười Tươi',
      icon: '🐕',
      costCoins: 320,
      costDiamonds: 12,
      rentBonusRate: 0.1,
      bodyColor: '#E79F5B',
      earColor: '#B96F31',
      bellyColor: '#FFF6EA',
      desc: 'Luôn nở nụ cười hiền lành, tiếp thêm năng lượng cho cư dân.',
    },
  ];

  const COUPLE_ACTIVITIES = [
    { icon: '🍳', text: 'Cùng nấu mì Ý kem nấm thơm lừng trong bếp' },
    { icon: '☕', text: 'Pha trà đào & trò chuyện bên ban công hoa' },
    { icon: '📖', text: 'Cùng nhau dò từ vựng tiếng Anh buổi tối' },
    { icon: '🧁', text: 'Nướng bánh quy bơ và trang trí bàn ăn đôi' },
    { icon: '🎬', text: 'Xem phim ấm cúng trên sofa phòng khách' },
    { icon: '🪴', text: 'Cùng chăm sóc giàn hoa giấy ngoài ban công' },
  ];

  const COUPLE_CANDIDATE_POOL = [
    { name: 'Minh Khôi', rank: 'D', job: 'Thiết kế đồ họa' },
    { name: 'Thảo Vy', rank: 'D', job: 'Biên tập viên' },
    { name: 'Gia Huy', rank: 'C', job: 'Kỹ sư phần mềm' },
    { name: 'Ngọc Hân', rank: 'C', job: 'Chuyên viên marketing' },
    { name: 'Quốc Bảo', rank: 'B', job: 'Kiến trúc sư' },
    { name: 'Khánh Linh', rank: 'B', job: 'Giảng viên ngoại ngữ' },
    { name: 'Hoàng Nam', rank: 'A', job: 'Giám đốc sáng tạo' },
    { name: 'Thanh Trúc', rank: 'A', job: 'Chuyên gia tài chính' },
  ];

  // ==========================================================================
  // 3. QUẢN LÝ TRẠNG THÁI (localStorage: cozy_unlocks_v1) & SỰ KIỆN
  // ==========================================================================
  const listeners = new Map();

  function emit(eventName, payload) {
    listeners.get(eventName)?.forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[LevelUnlocks] Lỗi listener "${eventName}":`, err);
      }
    });
    if (global.CozyBridge && typeof global.CozyBridge.emit === 'function') {
      global.CozyBridge.emit(`unlocks:${eventName}`, payload);
    }
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      global.dispatchEvent(new CustomEvent(`unlocks:${eventName}`, { detail: payload }));
    }
  }

  function on(eventName, fn) {
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(fn);
    return () => listeners.get(eventName)?.delete(fn);
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createInitialState() {
    const initialLevel = Math.max(1, getBridgeLevel());
    const celebrated = [];
    for (let i = 1; i <= initialLevel; i += 1) celebrated.push(i);
    return {
      schemaVersion: SCHEMA_VERSION,
      unlockedLevel: initialLevel,
      celebratedLevels: celebrated,
      diamonds: 10,
      maxHappiness: 100,
      activeRequests: [],
      completedRequestsCount: 0,
      pets: {},
      couples: {},
      bbq: {
        hostedCount: 0,
        lastHostedAt: 0,
        activePartyUntil: 0,
      },
      updatedAt: Date.now(),
    };
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createInitialState();
        saveState(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      return {
        ...base,
        ...parsed,
        unlockedLevel: clamp(
          Math.max(Number(parsed.unlockedLevel) || 1, getBridgeLevel()),
          1,
          LEVEL_MILESTONES.length
        ),
        celebratedLevels: Array.isArray(parsed.celebratedLevels)
          ? parsed.celebratedLevels
          : base.celebratedLevels,
        diamonds: Math.max(0, Number(parsed.diamonds) || 0),
        maxHappiness: Math.max(100, Number(parsed.maxHappiness) || 100),
        activeRequests: Array.isArray(parsed.activeRequests) ? parsed.activeRequests : [],
        completedRequestsCount: Math.max(0, Number(parsed.completedRequestsCount) || 0),
        pets: parsed.pets && typeof parsed.pets === 'object' ? parsed.pets : {},
        couples: parsed.couples && typeof parsed.couples === 'object' ? parsed.couples : {},
        bbq: {
          hostedCount: Math.max(0, Number(parsed.bbq?.hostedCount) || 0),
          lastHostedAt: Math.max(0, Number(parsed.bbq?.lastHostedAt) || 0),
          activePartyUntil: Math.max(0, Number(parsed.bbq?.activePartyUntil) || 0),
        },
      };
    } catch {
      return createInitialState();
    }
  }

  function saveState(target = state) {
    try {
      target.updatedAt = Date.now();
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(target));
      return true;
    } catch {
      return false;
    }
  }

  // ==========================================================================
  // 4. CẦU NỐI DỮ LIỆU VỚI srs.js & highrise-core.js
  // ==========================================================================
  function getBridgeState() {
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      return global.CozyBridge.getState();
    }
    return { coins: 250, hearts: 85, buildingLevel: 1, coinsPerMinute: 4 };
  }

  function getBridgeLevel() {
    return Number(getBridgeState().buildingLevel) || 1;
  }

  function getPlayerCoins() {
    return Number(getBridgeState().coins) || 0;
  }

  function getPlayerHappiness() {
    return Number(getBridgeState().hearts) || 0;
  }

  function addCoins(amount, reason = '') {
    const val = Math.round(Number(amount) || 0);
    if (!val) return;
    if (global.CozyBridge && typeof global.CozyBridge.addCoins === 'function') {
      global.CozyBridge.addCoins(val, reason);
    }
  }

  function addHappiness(delta) {
    const cur = getPlayerHappiness();
    const next = clamp(Math.round(cur + delta), 0, state.maxHappiness);
    if (global.CozyBridge && typeof global.CozyBridge.updateState === 'function') {
      global.CozyBridge.updateState({ hearts: next });
    }
    return next;
  }

  function addDiamonds(amount) {
    const val = Math.round(Number(amount) || 0);
    state.diamonds = Math.max(0, state.diamonds + val);
    saveState();
    renderCompactTrigger();
    return state.diamonds;
  }

  function toast(msg, tone = 'sage') {
    if (global.CozyBridge && typeof global.CozyBridge.toast === 'function') {
      global.CozyBridge.toast(msg, tone);
    }
  }

  function getSrsLevel2Count() {
    if (global.SRS && typeof global.SRS.getAllWords === 'function') {
      const words = global.SRS.getAllWords();
      return words.filter((w) => (w.reps || 0) >= 2).length;
    }
    return 0;
  }

  function getDueWordsCount() {
    if (global.SRS && typeof global.SRS.getDueWords === 'function') {
      return global.SRS.getDueWords().length;
    }
    return 0;
  }

  function getRewardBoostMultiplier() {
    let mult = 1.0;
    if (state.unlockedLevel >= 7) mult += 0.15;
    if (state.unlockedLevel >= 8) mult += 0.25;
    return mult;
  }

  function isWeekendNow() {
    const day = new Date().getDay();
    return day === 0 || day === 6;
  }

  function getAllUnitsFlat() {
    if (global.HighriseCore && typeof global.HighriseCore.getAllBuildings === 'function') {
      const buildings = global.HighriseCore.getAllBuildings();
      const list = [];
      buildings.forEach((b) => {
        if (!b.unlocked) return;
        b.units.forEach((u) => {
          list.push({
            buildingId: b.id,
            buildingName: b.name,
            buildingShortName: b.shortName,
            ...u,
          });
        });
      });
      return list;
    }
    return [
      {
        buildingId: 'default_apt',
        buildingName: 'Chung Cư Nắng Mai',
        buildingShortName: 'Nắng Mai',
        unitId: 'room_101',
        roomCode: 'P.101',
        floor: 1,
        unitType: 'single_studio',
        maxTenants: 1,
        installedCount: 2,
        totalSlots: 5,
        avgFurnitureLevel: 1.0,
        tenants: [{ id: 't1', name: 'Minh Anh', rank: 'D' }],
        tenantCount: 1,
        actualHourlyRent: 36,
        pendingCoins: 24,
      },
      {
        buildingId: 'default_apt',
        buildingName: 'Chung Cư Nắng Mai',
        buildingShortName: 'Nắng Mai',
        unitId: 'room_102',
        roomCode: 'P.102',
        floor: 1,
        unitType: 'couple_apartment',
        maxTenants: 2,
        installedCount: 2,
        totalSlots: 6,
        avgFurnitureLevel: 1.0,
        tenants: [{ id: 't2', name: 'Hoàng Minh', rank: 'D' }],
        tenantCount: 1,
        actualHourlyRent: 54,
        pendingCoins: 36,
      },
    ];
  }

  let state = loadState();

  // ==========================================================================
  // 5. KIỂM TRA & THĂNG CẤP KHU TRỌ (Lv.1 -> Lv.8) + THIỆP CHÚC MỪNG
  // ==========================================================================
  function getMilestone(level) {
    return LEVEL_MILESTONES.find((m) => m.level === level) || null;
  }

  function getLevelProgress(targetLevel = state.unlockedLevel + 1) {
    const milestone = getMilestone(targetLevel);
    if (!milestone) {
      return {
        isMaxLevel: true,
        currentLevel: state.unlockedLevel,
        targetLevel: LEVEL_MILESTONES.length,
        canLevelUp: false,
      };
    }

    const coins = getPlayerCoins();
    const happiness = getPlayerHappiness();
    const srsLv2Words = getSrsLevel2Count();

    const coinsOk = coins >= milestone.req.coins;
    const happinessOk = happiness >= milestone.req.happiness;
    const vocabOk = srsLv2Words >= milestone.req.srsLv2Words;

    return {
      isMaxLevel: false,
      currentLevel: state.unlockedLevel,
      targetLevel: milestone.level,
      milestone,
      current: { coins, happiness, srsLv2Words },
      req: { ...milestone.req },
      checks: { coinsOk, happinessOk, vocabOk },
      canLevelUp: coinsOk && happinessOk && vocabOk && targetLevel === state.unlockedLevel + 1,
    };
  }

  function applyLevelUp(targetLevel) {
    const milestone = getMilestone(targetLevel);
    if (!milestone) return { ok: false, reason: 'Cấp độ không hợp lệ.' };
    if (targetLevel <= state.unlockedLevel) {
      return { ok: false, reason: 'Cấp độ này đã được mở khóa.' };
    }

    state.unlockedLevel = targetLevel;
    if (milestone.rewards.maxHappinessBonus > 0) {
      state.maxHappiness += milestone.rewards.maxHappinessBonus;
    }
    if (milestone.rewards.diamonds > 0) {
      state.diamonds += milestone.rewards.diamonds;
    }
    if (milestone.rewards.coins > 0) {
      addCoins(milestone.rewards.coins, `Thưởng thăng cấp Lv.${targetLevel}`);
    }

    if (global.CozyBridge && typeof global.CozyBridge.updateState === 'function') {
      global.CozyBridge.updateState({
        buildingLevel: targetLevel,
        hearts: clamp(getPlayerHappiness() + 5, 0, state.maxHappiness),
      });
    }

    if (!state.celebratedLevels.includes(targetLevel)) {
      state.celebratedLevels.push(targetLevel);
    }

    saveState();
    renderCompactTrigger();
    emit('levelUp', { level: targetLevel, milestone });

    if (targetLevel === 2 && state.activeRequests.length === 0) {
      spawnResidentRequest();
    }

    showLevelUpCard(milestone);
    return { ok: true, level: targetLevel, milestone };
  }

  function checkLevelUp(autoTrigger = true) {
    const bridgeLv = getBridgeLevel();
    if (bridgeLv > state.unlockedLevel && bridgeLv <= LEVEL_MILESTONES.length) {
      return applyLevelUp(bridgeLv);
    }

    const progress = getLevelProgress(state.unlockedLevel + 1);
    if (progress.canLevelUp && autoTrigger) {
      return applyLevelUp(progress.targetLevel);
    }
    renderCompactTrigger();
    return { ok: false, progress };
  }

  function triggerLevelUp() {
    const progress = getLevelProgress(state.unlockedLevel + 1);
    if (progress.isMaxLevel) {
      toast('Khu trọ đã đạt cấp tối đa Lv.8!', 'sage');
      return { ok: false, reason: 'Đã đạt cấp tối đa.' };
    }
    if (!progress.canLevelUp) {
      toast('Chưa đủ điều kiện Xu, Độ hài lòng hoặc Từ SRS Cấp 2+.', 'peach');
      return { ok: false, progress };
    }
    return applyLevelUp(progress.targetLevel);
  }

  // ==========================================================================
  // 6. TÍNH NĂNG LV.2 — YÊU CẦU VẶT CỦA CƯ DÂN
  // ==========================================================================
  function pickChoreTemplate(excludeChoreId = null) {
    const pool = CHORE_TEMPLATES.filter((c) => c.id !== excludeChoreId);
    return pool[Math.floor(Math.random() * pool.length)] || CHORE_TEMPLATES[0];
  }

  function spawnResidentRequest(opts = {}) {
    if (state.unlockedLevel < 2 && !opts.force) return null;
    if (state.activeRequests.length >= 2 && !opts.force) return state.activeRequests[0];

    const units = getAllUnitsFlat();
    if (!units.length) return null;

    const usedUnitIds = new Set(state.activeRequests.map((r) => r.unitId));
    const occupied = units.filter((u) => u.tenantCount > 0 && !usedUnitIds.has(u.unitId));
    const fallback = units.filter((u) => !usedUnitIds.has(u.unitId));
    const candidates = occupied.length ? occupied : fallback.length ? fallback : units;
    const chosenUnit = candidates[Math.floor(Math.random() * candidates.length)];
    const chore = pickChoreTemplate();

    const residentName =
      chosenUnit.tenants && chosenUnit.tenants.length
        ? chosenUnit.tenants[0].name
        : `Cư dân ${chosenUnit.roomCode}`;

    const req = {
      id: `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      buildingId: chosenUnit.buildingId,
      buildingShortName: chosenUnit.buildingShortName || 'Khu Trọ',
      unitId: chosenUnit.unitId,
      roomCode: chosenUnit.roomCode,
      residentName,
      choreId: chore.id,
      icon: chore.icon,
      title: chore.title,
      detail: chore.detail,
      diamonds: chore.diamonds,
      hearts: chore.hearts,
      coins: chore.coins,
      spawnedAt: Date.now(),
    };

    state.activeRequests.push(req);
    saveState();
    renderCompactTrigger();
    emit('requestSpawned', req);
    return req;
  }

  function dismissRequest(reqId) {
    const idx = state.activeRequests.findIndex((r) => r.id === reqId);
    if (idx === -1) return false;
    const [removed] = state.activeRequests.splice(idx, 1);
    saveState();
    closeOverlayModal('luRequestModal');
    renderCompactTrigger();
    toast(`Đã từ chối yêu cầu tại ${removed.roomCode}.`, '');
    emit('requestDismissed', removed);
    return true;
  }

  function swapRequest(reqId) {
    const req = state.activeRequests.find((r) => r.id === reqId);
    if (!req) return null;
    const nextChore = pickChoreTemplate(req.choreId);
    req.choreId = nextChore.id;
    req.icon = nextChore.icon;
    req.title = nextChore.title;
    req.detail = nextChore.detail;
    req.diamonds = nextChore.diamonds;
    req.hearts = nextChore.hearts;
    req.coins = nextChore.coins;
    saveState();
    openRequestCard(req.id);
    toast(`Đã đổi sang yêu cầu: ${nextChore.title}`, 'sage');
    return req;
  }

  function solveRequestWithWeakWord(reqId) {
    const req = state.activeRequests.find((r) => r.id === reqId);
    if (!req) return false;

    closeOverlayModal('luRequestModal');

    const completeChore = () => {
      const idx = state.activeRequests.findIndex((r) => r.id === req.id);
      if (idx !== -1) state.activeRequests.splice(idx, 1);
      state.completedRequestsCount += 1;

      const boost = getRewardBoostMultiplier();
      const gainedDiamonds = Math.round(req.diamonds * boost);
      const gainedCoins = Math.round(req.coins * boost);
      const gainedHearts = req.hearts;

      addDiamonds(gainedDiamonds);
      addHappiness(gainedHearts);
      addCoins(gainedCoins, `Hoàn thành yêu cầu ${req.roomCode}`);

      saveState();
      renderCompactTrigger();
      toast(
        `✨ Xong "${req.title}"! +${gainedDiamonds} 💎 · +${gainedHearts} ❤️ Tim & Hài lòng`,
        'sage'
      );
      emit('requestCompleted', { req, gainedDiamonds, gainedHearts, gainedCoins });
      checkLevelUp(true);
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      const hasDue = getDueWordsCount() > 0;
      global.SRS.openQuickChallenge({
        title: `🛎️ ${req.roomCode}: ${req.title} (Giải 1 từ yếu)`,
        count: 1,
        forceDueOnly: hasDue,
        onSuccess: completeChore,
        onCancel: () => {
          toast('Đã hủy giải từ — yêu cầu vẫn chờ bạn xử lý.', '');
        },
      });
      return true;
    }

    completeChore();
    return true;
  }

  // ==========================================================================
  // 7. TÍNH NĂNG LV.3 — THÚ CƯNG CƯ DÂN (MÈO/CÚN MINI +10% TIỀN THUÊ)
  // ==========================================================================
  const petMotionCache = new Map();

  function getPetCatalogItem(petTypeId) {
    return PET_CATALOG.find((p) => p.id === petTypeId) || PET_CATALOG[0];
  }

  function isUnitEligibleForPet(unit) {
    if (!unit) return false;
    return (unit.installedCount || 0) >= 1 && ((unit.avgFurnitureLevel || 0) >= 0.4 || (unit.completionPercent || 0) >= 15);
  }

  function adoptPet(buildingId, unitId, petTypeId) {
    if (state.unlockedLevel < 3) {
      return { ok: false, reason: 'Cần đạt Lv.3 để mở khóa Thú Cưng Cư Dân.' };
    }
    const unit = getAllUnitsFlat().find((u) => u.unitId === unitId && u.buildingId === buildingId);
    if (!unit) return { ok: false, reason: 'Không tìm thấy căn hộ.' };
    if (!isUnitEligibleForPet(unit)) {
      return { ok: false, reason: `Phòng ${unit.roomCode} cần nâng cấp ít nhất 1 món nội thất trước khi nuôi thú cưng.` };
    }
    if (state.pets[unitId]) {
      return { ok: false, reason: `Phòng ${unit.roomCode} đã có thú cưng rồi.` };
    }

    const petDef = getPetCatalogItem(petTypeId);
    if (getPlayerCoins() < petDef.costCoins) {
      return { ok: false, reason: `Cần ${petDef.costCoins.toLocaleString('vi-VN')} xu để nhận nuôi ${petDef.name}.` };
    }
    if (state.diamonds < petDef.costDiamonds) {
      return { ok: false, reason: `Cần ${petDef.costDiamonds} 💎 Kim cương để nhận nuôi ${petDef.name}.` };
    }

    addCoins(-petDef.costCoins, `Nhận nuôi ${petDef.name} (${unit.roomCode})`);
    addDiamonds(-petDef.costDiamonds);

    const record = {
      id: `pet_${Date.now().toString(36)}`,
      buildingId,
      unitId,
      roomCode: unit.roomCode,
      petTypeId: petDef.id,
      name: petDef.name,
      adoptedAt: Date.now(),
      heartsEmitted: 0,
    };

    state.pets[unitId] = record;
    addHappiness(2);
    saveState();
    renderCompactTrigger();
    toast(`🐾 ${petDef.name} đã dọn vào ${unit.roomCode}! (+10% tiền thuê)`, 'sage');
    emit('petAdopted', record);
    return { ok: true, pet: record };
  }

  function getOrCreatePetMotion(unitId) {
    if (!petMotionCache.has(unitId)) {
      petMotionCache.set(unitId, {
        x: 0.25 + Math.random() * 0.5,
        vx: (Math.random() > 0.5 ? 1 : -1) * (0.11 + Math.random() * 0.06),
        bobPhase: Math.random() * Math.PI * 2,
        heartCooldown: 1.8 + Math.random() * 2.5,
        hearts: [],
        lastTick: performance.now(),
      });
    }
    return petMotionCache.get(unitId);
  }

  function stepPetMotion(unitId, now = performance.now()) {
    const m = getOrCreatePetMotion(unitId);
    const dt = Math.min(0.08, Math.max(0.001, (now - m.lastTick) / 1000));
    m.lastTick = now;

    m.x += m.vx * dt;
    if (m.x < 0.14) {
      m.x = 0.14;
      m.vx = Math.abs(m.vx);
    } else if (m.x > 0.86) {
      m.x = 0.86;
      m.vx = -Math.abs(m.vx);
    }
    m.bobPhase += dt * 9.5;

    m.heartCooldown -= dt;
    if (m.heartCooldown <= 0) {
      m.heartCooldown = 2.6 + Math.random() * 2.8;
      m.hearts.push({ x: m.x, y: 0, life: 1.0 });
      if (state.pets[unitId]) {
        state.pets[unitId].heartsEmitted = (state.pets[unitId].heartsEmitted || 0) + 1;
      }
    }

    m.hearts = m.hearts
      .map((h) => ({ ...h, y: h.y - dt * 26, life: h.life - dt * 0.72 }))
      .filter((h) => h.life > 0);

    return m;
  }

  function drawMiniPetOnCanvas(ctx, petRecord, rect, now = performance.now()) {
    if (!ctx || !petRecord || !rect) return;
    const def = getPetCatalogItem(petRecord.petTypeId);
    const m = stepPetMotion(petRecord.unitId, now);

    const px = rect.x + rect.w * m.x;
    const py = rect.y + rect.h * 0.76 + Math.abs(Math.sin(m.bobPhase)) * -4;
    const dir = m.vx >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(px, py);

    ctx.fillStyle = 'rgba(82, 59, 49, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(dir, 1);

    const tailWag = Math.sin(m.bobPhase * 1.3) * 5;
    ctx.strokeStyle = def.earColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, 1);
    ctx.quadraticCurveTo(-17, -6 + tailWag * 0.5, -15, -11 + tailWag);
    ctx.stroke();

    ctx.fillStyle = def.bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 1, 12, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = def.bellyColor;
    ctx.beginPath();
    ctx.ellipse(1, 3.5, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const legSwing = Math.sin(m.bobPhase) * 3;
    ctx.fillStyle = def.earColor;
    ctx.beginPath();
    ctx.arc(-5 + legSwing, 8.5, 2.6, 0, Math.PI * 2);
    ctx.arc(5 - legSwing, 8.5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = def.bodyColor;
    ctx.beginPath();
    ctx.arc(8, -5, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = def.earColor;
    if (def.species === 'cat') {
      ctx.beginPath();
      ctx.moveTo(3, -10);
      ctx.lineTo(5, -17);
      ctx.lineTo(9, -11);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(8, -11);
      ctx.lineTo(12, -17);
      ctx.lineTo(14, -10);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(3.5, -6, 3, 5.5, 0.25, 0, Math.PI * 2);
      ctx.ellipse(12.5, -6, 3, 5.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#3B2B26';
    ctx.beginPath();
    ctx.arc(10.5, -5.5, 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F59CA9';
    ctx.beginPath();
    ctx.arc(9, -3.2, 1.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    m.hearts.forEach((h) => {
      ctx.save();
      ctx.globalAlpha = clamp(h.life, 0, 1);
      ctx.font = "13px 'Quicksand', 'Segoe UI', sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText('💖', rect.x + rect.w * h.x, py - 18 + h.y);
      ctx.restore();
    });
  }

  function payoutPetPassiveBonus() {
    if (state.unlockedLevel < 3) return 0;
    const units = getAllUnitsFlat();
    let bonusCoins = 0;

    Object.values(state.pets).forEach((pet) => {
      const unit = units.find((u) => u.unitId === pet.unitId);
      if (!unit || !unit.actualHourlyRent) return;
      const delta = unit.actualHourlyRent * 0.1 * (PET_BONUS_PAYOUT_INTERVAL_MS / 3600000);
      bonusCoins += delta;
    });

    const whole = Math.floor(bonusCoins);
    if (whole >= 1) {
      addCoins(whole, 'Thưởng +10% Thú Cưng Cư Dân');
    }
    return whole;
  }

  // ==========================================================================
  // 8. TÍNH NĂNG LV.4 — THU TIỀN NHANH CẢ TẦNG
  // ==========================================================================
  function getFloorGroups() {
    if (global.HighriseCore && typeof global.HighriseCore.accrueAllRent === 'function') {
      global.HighriseCore.accrueAllRent();
    }
    const units = getAllUnitsFlat();
    const map = new Map();

    units.forEach((u) => {
      const key = `${u.buildingId}::${u.floor}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          buildingId: u.buildingId,
          buildingName: u.buildingName,
          buildingShortName: u.buildingShortName || u.buildingName,
          floor: u.floor,
          label: `Tầng ${u.floor}`,
          units: [],
          totalPendingBase: 0,
          totalPendingWithBonuses: 0,
          roomsWithMoney: 0,
        });
      }
      const group = map.get(key);
      const pending = Math.max(0, Math.floor(u.pendingCoins || 0));
      const bonusMult = getUnitRentBonusMultiplier(u.unitId);
      const adjusted = Math.round(pending * bonusMult);

      group.units.push({ ...u, pendingBase: pending, pendingAdjusted: adjusted, bonusMult });
      group.totalPendingBase += pending;
      group.totalPendingWithBonuses += adjusted;
      if (pending > 0) group.roomsWithMoney += 1;
    });

    return Array.from(map.values()).sort((a, b) => {
      if (a.buildingId !== b.buildingId) return a.buildingId.localeCompare(b.buildingId);
      return a.floor - b.floor;
    });
  }

  function collectFloor(buildingId, floorNum, isDouble = false) {
    if (state.unlockedLevel < 4) {
      return { ok: false, reason: 'Cần đạt Lv.4 để mở khóa Thu Tiền Nhanh Cả Tầng.' };
    }

    const group = getFloorGroups().find((g) => g.buildingId === buildingId && g.floor === floorNum);
    if (!group || group.roomsWithMoney === 0) {
      toast(`Tầng ${floorNum} hiện chưa có phòng nào đang chờ thu tiền.`, 'peach');
      return { ok: false, reason: 'Chưa có tiền chờ thu trên tầng này.' };
    }

    const executeCollect = (multiplier) => {
      let totalCollected = 0;
      let bonusExtra = 0;

      group.units.forEach((u) => {
        if (u.pendingBase <= 0) return;

        if (global.HighriseCore && typeof global.HighriseCore.collectUnitRent === 'function') {
          const res = global.HighriseCore.collectUnitRent(buildingId, u.unitId, { multiplier });
          if (res && res.ok) {
            totalCollected += res.amount;
            const extraRate = Math.max(0, getUnitRentBonusMultiplier(u.unitId) - 1);
            if (extraRate > 0) {
              const extra = Math.round(res.amount * extraRate);
              bonusExtra += extra;
            }
          }
        } else {
          const amt = Math.round(u.pendingAdjusted * multiplier);
          totalCollected += amt;
          addCoins(amt, `Thu ${multiplier > 1 ? 'x2 ' : ''}Tầng ${floorNum}`);
        }
      });

      if (bonusExtra > 0) {
        addCoins(bonusExtra, `Cộng hưởng Thú Cưng & Cấp khu trọ (Tầng ${floorNum})`);
        totalCollected += bonusExtra;
      }

      toast(
        `⚡ Đã thu ${multiplier > 1 ? 'x2 ' : ''}Tầng ${floorNum} (${group.buildingShortName}): +${totalCollected.toLocaleString('vi-VN')} xu!`,
        'sage'
      );
      emit('floorCollected', { buildingId, floor: floorNum, multiplier, totalCollected });
      checkLevelUp(true);
      if (isModalOpen('luFloorModal')) openFloorCollectModal();
      return { ok: true, totalCollected, multiplier };
    };

    if (!isDouble) {
      return executeCollect(1);
    }

    closeOverlayModal('luFloorModal');
    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      const hasDue = getDueWordsCount() > 0;
      global.SRS.openQuickChallenge({
        title: `⚡ Thu x2 Tầng ${floorNum} — ${group.buildingShortName} (+${(group.totalPendingWithBonuses * 2).toLocaleString('vi-VN')} xu)`,
        count: 1,
        forceDueOnly: hasDue,
        onSuccess: () => executeCollect(2),
        onCancel: () => {
          toast('Đã hủy thu x2 — bạn vẫn có thể thu thường hoặc thử lại.', '');
        },
      });
      return { ok: true, pendingChallenge: true };
    }

    return executeCollect(2);
  }

  // ==========================================================================
  // 9. TÍNH NĂNG LV.5 — GHÉP ĐÔI CƯ DÂN (COUPLE BONUS +20%)
  // ==========================================================================
  function getCoupleRooms() {
    const units = getAllUnitsFlat();
    return units
      .filter((u) => u.maxTenants >= 2 || u.unitType === 'couple_apartment' || u.unitType === 'ritzy_luxury')
      .map((u) => {
        const coupleMeta = state.couples[u.unitId] || null;
        const isPaired = Boolean(u.isCoupleOccupied || u.tenantCount >= 2 || coupleMeta);
        const activityIdx = coupleMeta ? coupleMeta.activityIndex % COUPLE_ACTIVITIES.length : 0;
        return {
          ...u,
          isPaired,
          coupleMeta,
          activity: COUPLE_ACTIVITIES[activityIdx],
        };
      });
  }

  function pickCandidateForUnit(unit) {
    const eligible = Array.isArray(unit.eligibleRanks) && unit.eligibleRanks.length ? unit.eligibleRanks : ['D'];
    const existingNames = new Set((unit.tenants || []).map((t) => t.name));
    const matching = COUPLE_CANDIDATE_POOL.filter(
      (c) => eligible.includes(c.rank) && !existingNames.has(c.name)
    );
    if (matching.length) return matching[Math.floor(Math.random() * matching.length)];
    const fallback = COUPLE_CANDIDATE_POOL.find((c) => !existingNames.has(c.name)) || COUPLE_CANDIDATE_POOL[0];
    return { ...fallback, rank: eligible[0] || 'D' };
  }

  function pairCouple(buildingId, unitId) {
    if (state.unlockedLevel < 5) {
      return { ok: false, reason: 'Cần đạt Lv.5 để mở khóa Ghép Đôi Cư Dân.' };
    }

    const rooms = getCoupleRooms();
    const unit = rooms.find((u) => u.unitId === unitId && u.buildingId === buildingId);
    if (!unit) {
      return { ok: false, reason: 'Không tìm thấy Căn hộ đôi phù hợp.' };
    }

    const currentCount = unit.tenantCount || 0;
    const needed = Math.max(0, 2 - currentCount);

    if (needed > 0 && global.HighriseCore && typeof global.HighriseCore.assignResident === 'function') {
      for (let i = 0; i < needed; i += 1) {
        const refreshed = global.HighriseCore.getUnitSnapshot(buildingId, unitId);
        if (!refreshed.canMoveIn) {
          return {
            ok: false,
            reason: `Phòng ${unit.roomCode} cần lắp nội thất thiết yếu (${(refreshed.missingEssentials || []).join(', ')}) trước khi ghép đôi.`,
          };
        }
        const cand = pickCandidateForUnit(refreshed);
        const res = global.HighriseCore.assignResident(buildingId, unitId, cand);
        if (!res.ok) {
          return { ok: false, reason: res.reason };
        }
      }
    }

    const actIdx = Math.floor(Math.random() * COUPLE_ACTIVITIES.length);
    state.couples[unitId] = {
      buildingId,
      unitId,
      roomCode: unit.roomCode,
      pairedAt: Date.now(),
      activityIndex: actIdx,
      bondLevel: (state.couples[unitId]?.bondLevel || 0) + 1,
    };

    addHappiness(4);
    saveState();
    renderCompactTrigger();
    toast(
      `💑 Đã ghép đôi thành công tại ${unit.roomCode}! (+20% Couple Bonus & kích hoạt nấu ăn/trò chuyện đôi)`,
      'sage'
    );
    emit('couplePaired', state.couples[unitId]);
    return { ok: true, couple: state.couples[unitId] };
  }

  function rotateCoupleActivities() {
    let changed = false;
    Object.values(state.couples).forEach((c) => {
      c.activityIndex = (c.activityIndex + 1) % COUPLE_ACTIVITIES.length;
      changed = true;
    });
    if (changed) saveState();
  }

  // ==========================================================================
  // 10. TÍNH NĂNG LV.6 — TIỆC BBQ SÂN THƯỢNG & SỰ KIỆN CUỐI TUẦN
  // ==========================================================================
  function getBbqCooldownRemainingMs() {
    const cooldown = state.unlockedLevel >= 7 ? BBQ_COOLDOWN_LV7_MS : BBQ_COOLDOWN_MS;
    const elapsed = Date.now() - (state.bbq.lastHostedAt || 0);
    return Math.max(0, cooldown - elapsed);
  }

  function startBbqChallenge() {
    if (state.unlockedLevel < 6) {
      toast('Cần đạt Lv.6 để tổ chức Tiệc BBQ Sân Thượng!', 'peach');
      return { ok: false, reason: 'Chưa đạt Lv.6.' };
    }

    const remain = getBbqCooldownRemainingMs();
    if (remain > 0) {
      const mins = Math.ceil(remain / 60000);
      toast(`Bếp nướng đang nghỉ ngơi — mở lại sau ~${mins} phút nhé!`, 'peach');
      return { ok: false, reason: `Còn ${mins} phút hồi chiêu.` };
    }

    const weekend = isWeekendNow();
    const finishBbqParty = () => {
      const boost = getRewardBoostMultiplier();
      const baseChest = 450 + state.unlockedLevel * 90 + state.bbq.hostedCount * 40;
      const weekendMult = weekend ? 1.5 : 1.0;
      const finalCoins = Math.round(baseChest * weekendMult * boost);
      const finalDiamonds = Math.round((weekend ? 30 : 20) * boost);
      const maxCapGain = state.maxHappiness < 180 ? 10 : 5;

      state.bbq.hostedCount += 1;
      state.bbq.lastHostedAt = Date.now();
      state.bbq.activePartyUntil = Date.now() + 3 * 60 * 1000;
      state.maxHappiness += maxCapGain;

      addCoins(finalCoins, weekend ? 'Rương Xu Lớn BBQ Cuối Tuần' : 'Rương Xu Lớn Tiệc BBQ');
      addDiamonds(finalDiamonds);
      if (global.CozyBridge && typeof global.CozyBridge.updateState === 'function') {
        global.CozyBridge.updateState({ hearts: state.maxHappiness });
      }

      saveState();
      renderCompactTrigger();
      toast(
        `🍖 Tiệc BBQ thành công! Khui Rương +${finalCoins.toLocaleString('vi-VN')} xu · +${finalDiamonds} 💎 · Max Hài Lòng lên ${state.maxHappiness}!`,
        'sage'
      );
      emit('bbqCompleted', { finalCoins, finalDiamonds, maxHappiness: state.maxHappiness, weekend });
      openBbqModal();
      checkLevelUp(true);
    };

    closeOverlayModal('luBbqModal');
    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: weekend
          ? '🍖 Sự Kiện BBQ Cuối Tuần — Vượt 3 từ vựng mở Rương Xu x1.5!'
          : '🍖 Tiệc BBQ Sân Thượng — Vượt 3 từ vựng mở Rương Xu Lớn!',
        count: 3,
        onSuccess: finishBbqParty,
        onCancel: () => {
          toast('Hẹn gặp lại ở bếp nướng BBQ sân thượng nhé!', '');
        },
      });
      return { ok: true, pendingChallenge: true };
    }

    finishBbqParty();
    return { ok: true };
  }

  let bbqRafId = null;
  function startBbqCanvasAnimation(canvas) {
    stopBbqCanvasAnimation();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const smokeParticles = Array.from({ length: 18 }, (_, i) => ({
      x: 245 + (Math.random() - 0.5) * 44,
      y: 125 - Math.random() * 60,
      r: 5 + Math.random() * 9,
      vy: 14 + Math.random() * 14,
      vx: (Math.random() - 0.5) * 8,
      alpha: Math.random() * 0.6,
      seed: i * 0.7,
    }));

    const flowers = [
      { x: 48, y: 175, c: '#F497A9' },
      { x: 86, y: 178, c: '#F9C784' },
      { x: 126, y: 174, c: '#F497A9' },
      { x: 374, y: 174, c: '#F9C784' },
      { x: 414, y: 178, c: '#F497A9' },
      { x: 452, y: 175, c: '#C7A6F5' },
    ];

    let prev = performance.now();

    function frame(now) {
      if (!document.body.contains(canvas)) {
        stopBbqCanvasAnimation();
        return;
      }
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const t = now / 1000;
      const w = canvas.width;
      const h = canvas.height;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#3C486B');
      sky.addColorStop(0.45, '#8B6D9C');
      sky.addColorStop(0.78, '#F0A88A');
      sky.addColorStop(1, '#FCE6C9');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 16; i += 1) {
        const sx = (i * 73 + 29) % (w - 20) + 10;
        const sy = (i * 31 + 14) % 72 + 10;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
        ctx.fillStyle = `rgba(255, 249, 224, ${twinkle})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#D7B08A';
      ctx.fillRect(0, 148, w, h - 148);
      ctx.strokeStyle = 'rgba(105, 68, 43, 0.22)';
      ctx.lineWidth = 1;
      for (let y = 158; y < h; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      ctx.strokeStyle = '#6D4C3D';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, 152);
      ctx.lineTo(w - 14, 152);
      ctx.stroke();
      for (let x = 26; x <= w - 26; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 152);
        ctx.lineTo(x, 186);
        ctx.stroke();
      }

      ctx.fillStyle = '#5F9A6E';
      ctx.beginPath();
      ctx.roundRect(24, 168, 126, 18, 9);
      ctx.roundRect(350, 168, 126, 18, 9);
      ctx.fill();

      flowers.forEach((f, idx) => {
        const sway = Math.sin(t * 2.2 + idx) * 2;
        ctx.fillStyle = f.c;
        ctx.beginPath();
        ctx.arc(f.x + sway, f.y - 4, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5C2';
        ctx.beginPath();
        ctx.arc(f.x + sway, f.y - 4, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#5E4234';
      ctx.fillRect(26, 26, 7, 130);
      ctx.fillRect(w - 33, 26, 7, 130);

      ctx.strokeStyle = '#4B362C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 38);
      ctx.quadraticCurveTo(w / 2, 76, w - 30, 38);
      ctx.stroke();

      const bulbColors = ['#FFE28A', '#FFD1A9', '#FFB5C2', '#FFF4B8'];
      for (let i = 1; i <= 11; i += 1) {
        const u = i / 12;
        const bx = (1 - u) * (1 - u) * 30 + 2 * (1 - u) * u * (w / 2) + u * u * (w - 30);
        const by = (1 - u) * (1 - u) * 38 + 2 * (1 - u) * u * 76 + u * u * 38;
        const pulse = 0.65 + 0.35 * Math.sin(t * 4.2 + i * 0.9);

        ctx.save();
        ctx.fillStyle = bulbColors[i % bulbColors.length];
        ctx.shadowColor = '#FFD76A';
        ctx.shadowBlur = 12 * pulse;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(bx, by + 5, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      smokeParticles.forEach((p) => {
        p.y -= p.vy * dt;
        p.x += Math.sin(t * 2 + p.seed) * 10 * dt + p.vx * dt * 0.3;
        p.alpha -= dt * 0.28;
        if (p.alpha <= 0 || p.y < 36) {
          p.x = 250 + (Math.random() - 0.5) * 52;
          p.y = 124;
          p.r = 5 + Math.random() * 8;
          p.alpha = 0.55;
        }
        ctx.fillStyle = `rgba(255, 250, 244, ${clamp(p.alpha, 0, 0.55)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = '#4B3A35';
      ctx.fillRect(216, 134, 6, 36);
      ctx.fillRect(278, 134, 6, 36);

      const emberGlow = 0.75 + 0.25 * Math.sin(t * 6);
      ctx.fillStyle = '#3A2E2B';
      ctx.beginPath();
      ctx.roundRect(204, 118, 92, 22, 8);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 118, 66, ${emberGlow})`;
      ctx.beginPath();
      ctx.roundRect(212, 121, 76, 8, 4);
      ctx.fill();

      ctx.strokeStyle = '#E5DFD7';
      ctx.lineWidth = 1.6;
      for (let gx = 216; gx <= 284; gx += 10) {
        ctx.beginPath();
        ctx.moveTo(gx, 117);
        ctx.lineTo(gx, 127);
        ctx.stroke();
      }
      ctx.fillStyle = '#C9613B';
      ctx.beginPath();
      ctx.roundRect(220, 115, 18, 7, 3);
      ctx.roundRect(244, 114, 16, 7, 3);
      ctx.roundRect(264, 115, 16, 7, 3);
      ctx.fill();

      const drawTinyGuest = (gx, gy, shirt, bobOffset) => {
        const bounce = Math.abs(Math.sin(t * 3 + bobOffset)) * -3;
        ctx.fillStyle = shirt;
        ctx.beginPath();
        ctx.roundRect(gx - 9, gy - 6 + bounce, 18, 22, 7);
        ctx.fill();
        ctx.fillStyle = '#FDE2C8';
        ctx.beginPath();
        ctx.arc(gx, gy - 14 + bounce, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4B362C';
        ctx.beginPath();
        ctx.arc(gx, gy - 17 + bounce, 8.5, Math.PI, Math.PI * 2);
        ctx.fill();
      };
      drawTinyGuest(168, 152, '#86B89A', 0);
      drawTinyGuest(332, 152, '#E896A8', 1.4);

      bbqRafId = global.requestAnimationFrame(frame);
    }

    bbqRafId = global.requestAnimationFrame(frame);
  }

  function stopBbqCanvasAnimation() {
    if (bbqRafId) {
      global.cancelAnimationFrame(bbqRafId);
      bbqRafId = null;
    }
  }

  // ==========================================================================
  // 11. HỆ SỐ THƯỞNG TIỀN THUÊ & HOOK CANVAS
  // ==========================================================================
  function getUnitRentBonusMultiplier(unitId) {
    let mult = 1.0;
    if (state.unlockedLevel >= 3 && state.pets[unitId]) {
      mult += 0.1;
    }
    if (state.unlockedLevel >= 8) {
      mult += 0.25;
    }
    return Number(mult.toFixed(3));
  }

  function drawRoomDecor(ctx, unitId, rect, now = performance.now()) {
    if (!ctx || !rect) return;
    const req = state.activeRequests.find((r) => r.unitId === unitId);
    if (req) {
      const bob = Math.sin(now / 260) * 3;
      ctx.save();
      ctx.fillStyle = '#FFF5E1';
      ctx.strokeStyle = '#E89C4B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 18, rect.y + 18 + bob, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = "14px 'Quicksand', 'Segoe UI', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(req.icon, rect.x + rect.w - 18, rect.y + 19 + bob);
      ctx.restore();
    }

    const pet = state.pets[unitId];
    if (pet) {
      drawMiniPetOnCanvas(ctx, pet, rect, now);
    }

    const couple = state.couples[unitId];
    if (couple) {
      const act = COUPLE_ACTIVITIES[couple.activityIndex % COUPLE_ACTIVITIES.length];
      ctx.save();
      ctx.fillStyle = 'rgba(255, 240, 245, 0.94)';
      ctx.strokeStyle = '#E08DA4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(rect.x + 8, rect.y + 8, 28, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.font = "13px 'Quicksand', 'Segoe UI', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(act.icon, rect.x + 22, rect.y + 19);
      ctx.restore();
    }
  }

  // ==========================================================================
  // 12. TIÊM CSS GỌN NHẸ (CHỈ 1 NÚT VIÊN THUỐC ⭐ LỘ TRÌNH + POP-UP ĐẸP MẮT)
  // ==========================================================================
  function injectStyles() {
    if (document.getElementById('lu-unlocks-styles')) return;
    const style = document.createElement('style');
    style.id = 'lu-unlocks-styles';
    style.textContent = `
      /* Xóa hoàn toàn thanh Dock cũ ở đáy màn hình & nhãn nổi dư thừa */
      #luDock,
      .lu-dock,
      #luFloatRequests,
      .lu-float-requests {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      /* 1 nút viên thuốc siêu gọn duy nhất (<= 30px, đệm 4px 10px) */
      .lu-header-pill {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        height: 28px;
        max-height: 30px;
        padding: 4px 10px;
        border-radius: 999px;
        border: 1.5px solid #DFD1C0;
        background: #FFFDF9;
        color: #4E3E35;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 12px;
        font-weight: 700;
        line-height: 1;
        white-space: nowrap;
        flex: 0 0 auto;
        cursor: pointer;
        box-shadow: 0 2px 6px rgba(92, 75, 67, 0.08);
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
      }
      .lu-header-pill:hover {
        background: #F5EFE6;
        border-color: #CEBCA7;
        transform: translateY(-1px);
      }
      .lu-header-pill.is-ready {
        background: #EBF4E8;
        border-color: #7FA777;
        color: #2B5939;
      }
      .lu-header-pill.is-floating-fallback {
        position: fixed;
        top: 12px;
        right: 12px;
        z-index: 34;
      }
      body.hud-hidden .lu-header-pill.is-floating-fallback {
        opacity: 0;
        pointer-events: none;
      }
      .lu-pill-dot {
        display: inline-block;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #E86B5C;
        flex-shrink: 0;
      }

      /* --- Overlay Pop-up Modals --- */
      .lu-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1050;
        background: rgba(58, 46, 40, 0.38);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
      }
      .lu-backdrop[hidden] {
        display: none !important;
      }
      .lu-modal {
        width: 100%;
        max-width: 620px;
        max-height: 86vh;
        overflow-y: auto;
        background: #FFFDF9;
        border: 1.5px solid #DFD1C0;
        border-radius: 22px;
        padding: 20px 22px;
        box-shadow: 0 18px 46px rgba(78, 62, 53, 0.2);
        color: #4E3E35;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
      }
      .lu-modal.is-compact {
        max-width: 440px;
      }
      .lu-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 12px;
      }
      .lu-modal-title {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        color: #4E3E35;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .lu-close-btn {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1.5px solid #DFD1C0;
        background: #FAF6F0;
        color: #4E3E35;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
      }
      .lu-close-btn:hover {
        background: #F3C6C6;
      }

      /* Thanh nút mở nhanh tính năng ngay trong Pop-up Lộ trình */
      .lu-quick-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 14px;
        padding: 10px;
        border-radius: 14px;
        background: #FAF6F0;
        border: 1px solid #E8DDD0;
      }
      .lu-quick-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 11px;
        border-radius: 999px;
        border: 1.5px solid #DFD1C0;
        background: #FFFDF9;
        color: #4E3E35;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.14s ease, transform 0.12s ease;
      }
      .lu-quick-btn:hover:not(.is-locked) {
        background: #EBF4E8;
        border-color: #9DC095;
        transform: translateY(-1px);
      }
      .lu-quick-btn.is-locked {
        opacity: 0.55;
        background: #F4EFE8;
        color: #847064;
      }
      .lu-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 17px;
        height: 17px;
        padding: 0 5px;
        border-radius: 999px;
        background: #E86B5C;
        color: #FFFFFF;
        font-size: 11px;
        font-weight: 700;
      }

      /* --- Level-Up Celebration Card --- */
      .lu-celebrate-card {
        text-align: center;
        background: linear-gradient(180deg, #F6FBF4 0%, #FFFDF9 100%);
      }
      .lu-celebrate-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 14px;
        border-radius: 999px;
        background: #FFECC8;
        color: #9A5508;
        font-size: 12.5px;
        font-weight: 700;
      }
      .lu-celebrate-icon {
        font-size: 48px;
        margin: 10px 0 6px;
        line-height: 1.1;
      }
      .lu-celebrate-title {
        margin: 0;
        font-size: 20px;
        font-weight: 700;
        color: #3E312A;
      }
      .lu-celebrate-sub {
        margin: 8px auto 14px;
        max-width: 460px;
        font-size: 14px;
        line-height: 1.55;
        color: #6E5B51;
      }
      .lu-guide-box {
        text-align: left;
        padding: 12px 14px;
        border-radius: 14px;
        background: #EBF4E8;
        border: 1.5px solid #B7D8B0;
        font-size: 13.5px;
        line-height: 1.5;
        color: #2E4F34;
        margin-bottom: 14px;
      }
      .lu-reward-row {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 14px;
      }
      .lu-reward-chip {
        padding: 5px 11px;
        border-radius: 999px;
        background: #FFFFFF;
        border: 1px solid #DFD1C0;
        font-size: 12.5px;
        font-weight: 700;
        color: #4E3E35;
      }

      /* --- Cards, Lists, Buttons --- */
      .lu-card-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .lu-item-card {
        padding: 13px 15px;
        border-radius: 15px;
        background: #FFFFFF;
        border: 1.5px solid #E6DACB;
      }
      .lu-item-card.is-unlocked {
        background: #F4FAF2;
        border-color: #B4D4AD;
      }
      .lu-item-card.is-next {
        background: #FFFCF3;
        border-color: #ECC882;
      }
      .lu-row-between {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .lu-req-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
      .lu-req-chip {
        padding: 4px 9px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        background: #F5EFE6;
        color: #6B594F;
      }
      .lu-req-chip.is-ok {
        background: #E5F5E7;
        color: #23613B;
      }
      .lu-btn-primary {
        padding: 9px 15px;
        border: none;
        border-radius: 999px;
        background: #7C6FD6;
        color: #FFFFFF;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.14s ease, transform 0.1s ease;
      }
      .lu-btn-primary:hover:not(:disabled) {
        background: #685BC2;
        transform: translateY(-1px);
      }
      .lu-btn-primary:disabled {
        background: #C4BCE3;
        cursor: not-allowed;
      }
      .lu-btn-secondary {
        padding: 8px 13px;
        border: 1.5px solid #DFD1C0;
        border-radius: 999px;
        background: #FAF6F0;
        color: #4E3E35;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .lu-btn-secondary:hover {
        background: #EFE7DB;
      }
      .lu-btn-danger {
        padding: 8px 13px;
        border: 1.5px solid #F2C8C4;
        border-radius: 999px;
        background: #FFF5F5;
        color: #A83935;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .lu-btn-danger:hover {
        background: #FFE8E7;
      }
      .lu-btn-gold {
        padding: 9px 15px;
        border: none;
        border-radius: 999px;
        background: linear-gradient(135deg, #E79B44, #D97828);
        color: #FFFFFF;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .lu-btn-gold:hover:not(:disabled) {
        filter: brightness(1.05);
      }
      .lu-btn-gold:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .lu-3btn-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 14px;
      }
      .lu-3btn-row .lu-btn-primary {
        flex: 1 1 100%;
      }
      .lu-3btn-row .lu-btn-danger,
      .lu-3btn-row .lu-btn-secondary {
        flex: 1 1 45%;
      }
      .lu-canvas-frame {
        width: 100%;
        border-radius: 16px;
        border: 1.5px solid #DFD1C0;
        display: block;
        background: #FAF3E6;
        margin-bottom: 12px;
      }
      .lu-pet-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(175px, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .lu-pet-tile {
        padding: 11px;
        border-radius: 14px;
        border: 1.5px solid #E6DACB;
        background: #FFFFFF;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
      }
      .lu-select {
        width: 100%;
        padding: 9px 12px;
        border-radius: 11px;
        border: 1.5px solid #DFD1C0;
        background: #FFFFFF;
        color: #4E3E35;
        font-family: 'Quicksand', 'Segoe UI', sans-serif;
        font-size: 13.5px;
        font-weight: 700;
      }
      .lu-note {
        font-size: 12.5px;
        line-height: 1.5;
        color: #7A675C;
        margin: 6px 0 0;
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 13. GẮN DUY NHẤT 1 NÚT VIÊN THUỐC (⭐ LỘ TRÌNH) & DỌN NHÃN NỔI DƯ THỪA
  // ==========================================================================
  function ensureModalHosts() {
    // Xóa triệt để thanh Dock cũ hoặc nhãn yêu cầu nổi cũ nếu còn sót lại
    document.getElementById('luDock')?.remove();
    document.getElementById('luFloatRequests')?.remove();

    const modalIds = [
      'luCelebrateModal',
      'luRoadmapModal',
      'luRequestModal',
      'luPetModal',
      'luFloorModal',
      'luCoupleModal',
      'luBbqModal',
    ];
    modalIds.forEach((id) => {
      if (!document.getElementById(id)) {
        const el = document.createElement('div');
        el.id = id;
        el.className = 'lu-backdrop';
        el.hidden = true;
        el.addEventListener('click', (e) => {
          if (e.target === el) closeOverlayModal(id);
        });
        document.body.appendChild(el);
      }
    });
  }

  /**
   * Dọn gọn các nhãn nổi lẻ tẻ dư thừa ("Mốc Lv.2", "Thuê nhà +4%", ...)
   * để không gian chơi game rộng thoáng tối đa.
   */
  function cleanupStrayFloatingLabels() {
    const clutterRe = /^(?:.*?(?:Mốc\s*Lv\.?\s*\d+|Thuê\s*nhà\s*\+\d+%))$/i;
    const candidates = document.querySelectorAll('div, span, button, p');
    candidates.forEach((el) => {
      if (!el || el.id === 'luRoadmapTrigger') return;
      if (el.closest('.lu-backdrop, .modal-backdrop, .ht-popover, .card-modal')) return;
      if (el.children.length > 2) return;
      const text = (el.textContent || '').trim();
      if (!text || text.length > 36) return;
      if (clutterRe.test(text)) {
        el.style.setProperty('display', 'none', 'important');
        el.setAttribute('data-lu-hidden-clutter', '1');
      }
    });
  }

  function findCompactMountTarget() {
    // Ưu tiên tích hợp gọn vào Hàng 2 (thanh chỉ số Header) hoặc Hàng 1 Header hoặc Ngăn kéo Menu
    const statsBar = document.querySelector('.hud-top .ht-stats-bar');
    if (statsBar) return { container: statsBar, mode: 'header' };

    const topRow = document.querySelector('.hud-top .ht-row');
    if (topRow) return { container: topRow, mode: 'header' };

    const statGroup = document.querySelector('.hud-top .stat-group');
    if (statGroup) return { container: statGroup, mode: 'header' };

    const menuList = document.querySelector('.ht-popover .ht-drawer-list');
    if (menuList) return { container: menuList, mode: 'menu' };

    return { container: document.body, mode: 'fallback' };
  }

  function renderCompactTrigger() {
    ensureModalHosts();
    const lv = state.unlockedLevel;
    const nextProg = getLevelProgress(lv + 1);
    const hasAlert = nextProg.canLevelUp || (lv >= 2 && state.activeRequests.length > 0);

    let btn = document.getElementById('luRoadmapTrigger');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'luRoadmapTrigger';
      btn.type = 'button';
      btn.addEventListener('click', openRoadmapModal);
    }

    btn.className = `lu-header-pill${nextProg.canLevelUp ? ' is-ready' : ''}`;
    btn.title = `Xem Lộ trình Lv.1 → Lv.6 (Hiện tại: Lv.${lv} · ${state.diamonds} 💎)`;
    btn.innerHTML = `⭐ Lộ trình${hasAlert ? '<span class="lu-pill-dot" aria-hidden="true"></span>' : ''}`;

    const target = findCompactMountTarget();
    if (target.mode === 'fallback') {
      btn.classList.add('is-floating-fallback');
    } else {
      btn.classList.remove('is-floating-fallback');
    }

    if (btn.parentElement !== target.container) {
      target.container.appendChild(btn);
    }

    cleanupStrayFloatingLabels();
  }

  function isModalOpen(id) {
    const el = document.getElementById(id);
    return Boolean(el && !el.hidden);
  }

  function isAnyUnlocksModalOpen() {
    return [
      'luCelebrateModal',
      'luRoadmapModal',
      'luRequestModal',
      'luPetModal',
      'luFloorModal',
      'luCoupleModal',
      'luBbqModal',
    ].some(isModalOpen);
  }

  function closeOverlayModal(id) {
    const el = document.getElementById(id);
    if (el) el.hidden = true;
    if (id === 'luBbqModal') stopBbqCanvasAnimation();
    if (id === 'luPetModal') stopPetPreviewAnimation();
  }

  function closeAllUnlocksModals() {
    [
      'luCelebrateModal',
      'luRoadmapModal',
      'luRequestModal',
      'luPetModal',
      'luFloorModal',
      'luCoupleModal',
      'luBbqModal',
    ].forEach(closeOverlayModal);
  }

  // --- Thiệp Chúc Mừng Thăng Cấp ---
  function showLevelUpCard(milestone) {
    ensureModalHosts();
    const host = document.getElementById('luCelebrateModal');
    if (!host || !milestone) return;

    const rewardChips = [];
    if (milestone.rewards.diamonds) rewardChips.push(`+${milestone.rewards.diamonds} 💎 Kim cương`);
    if (milestone.rewards.coins) rewardChips.push(`+${milestone.rewards.coins.toLocaleString('vi-VN')} 🪙 Xu`);
    if (milestone.rewards.maxHappinessBonus) {
      rewardChips.push(`+${milestone.rewards.maxHappinessBonus} ❤️ Max Độ Hài Lòng`);
    }

    host.innerHTML = `
      <div class="lu-modal is-compact lu-celebrate-card">
        <div class="lu-celebrate-badge">🎉 CHÚC MỪNG THĂNG CẤP KHU TRỌ · LV.${milestone.level}</div>
        <div class="lu-celebrate-icon">${milestone.icon}</div>
        <h3 class="lu-celebrate-title">Mở Khóa: ${escapeHtml(milestone.title)}</h3>
        <p class="lu-celebrate-sub">${escapeHtml(milestone.summary)}</p>
        ${
          rewardChips.length
            ? `<div class="lu-reward-row">${rewardChips.map((c) => `<span class="lu-reward-chip">${c}</span>`).join('')}</div>`
            : ''
        }
        <div class="lu-guide-box">
          <strong>✨ Hướng dẫn dùng ngay:</strong><br />
          ${escapeHtml(milestone.guide)}
        </div>
        <div class="lu-row-between" style="justify-content:center;">
          <button class="lu-btn-secondary" data-lu-close type="button">Để sau</button>
          <button class="lu-btn-primary" data-lu-cta type="button">${escapeHtml(milestone.ctaLabel || 'Dùng ngay')} →</button>
        </div>
      </div>
    `;

    host.hidden = false;
    host.querySelector('[data-lu-close]')?.addEventListener('click', () => closeOverlayModal('luCelebrateModal'));
    host.querySelector('[data-lu-cta]')?.addEventListener('click', () => {
      closeOverlayModal('luCelebrateModal');
      if (milestone.featureKey === 'resident_requests') {
        if (!state.activeRequests.length) spawnResidentRequest();
        if (state.activeRequests[0]) openRequestCard(state.activeRequests[0].id);
      } else if (milestone.featureKey === 'resident_pets') {
        openPetModal();
      } else if (milestone.featureKey === 'floor_collect') {
        openFloorCollectModal();
      } else if (milestone.featureKey === 'couple_bonus') {
        openCoupleModal();
      } else if (milestone.featureKey === 'rooftop_bbq') {
        openBbqModal();
      } else {
        openRoadmapModal();
      }
    });
  }

  // --- Modal 1: Pop-up Bảng Lộ Trình Chi Tiết (Lv.1 -> Lv.6 & mở rộng) ---
  function openRoadmapModal() {
    ensureModalHosts();
    const host = document.getElementById('luRoadmapModal');
    if (!host) return;

    const lv = state.unlockedLevel;
    const coins = getPlayerCoins();
    const happiness = getPlayerHappiness();
    const srsLv2 = getSrsLevel2Count();
    const nextProg = getLevelProgress(lv + 1);
    const reqCount = state.activeRequests.length;
    const petCount = Object.keys(state.pets).length;

    // Hiển thị các mốc chính Lv.1 -> Lv.6 (và tự mở thêm Lv.7-Lv.8 khi người chơi đạt Lv.6+)
    const visibleMilestones = lv >= 6 ? LEVEL_MILESTONES : LEVEL_MILESTONES.slice(0, 6);

    const rowsHtml = visibleMilestones
      .map((m) => {
        const unlocked = m.level <= lv;
        const isNext = m.level === lv + 1;
        const cOk = coins >= m.req.coins;
        const hOk = happiness >= m.req.happiness;
        const vOk = srsLv2 >= m.req.srsLv2Words;

        return `
          <div class="lu-item-card ${unlocked ? 'is-unlocked' : isNext ? 'is-next' : ''}">
            <div class="lu-row-between">
              <div>
                <strong>${m.icon} Lv.${m.level} — ${escapeHtml(m.title)}</strong>
              </div>
              <span class="lu-req-chip ${unlocked ? 'is-ok' : ''}">
                ${unlocked ? '✅ Đã mở' : isNext ? '🎯 Kế tiếp' : '🔒 Khóa'}
              </span>
            </div>
            <p class="lu-note">${escapeHtml(m.summary)}</p>
            ${
              m.level > 1
                ? `
                  <div class="lu-req-chips">
                    <span class="lu-req-chip ${cOk ? 'is-ok' : ''}">🪙 Xu: ${Math.min(coins, m.req.coins).toLocaleString('vi-VN')}/${m.req.coins.toLocaleString('vi-VN')}</span>
                    <span class="lu-req-chip ${hOk ? 'is-ok' : ''}">❤️ Hài lòng: ${happiness}/${m.req.happiness}</span>
                    <span class="lu-req-chip ${vOk ? 'is-ok' : ''}">📘 SRS Cấp 2+: ${srsLv2}/${m.req.srsLv2Words}</span>
                  </div>
                `
                : ''
            }
          </div>
        `;
      })
      .join('');

    host.innerHTML = `
      <div class="lu-modal">
        <div class="lu-modal-head">
          <h3 class="lu-modal-title">⭐ Lộ Trình Khu Trọ (Lv.1 → Lv.${lv >= 6 ? '8' : '6'})</h3>
          <button class="lu-close-btn" data-lu-close type="button">✕</button>
        </div>

        <div class="lu-row-between" style="margin-bottom:10px;">
          <div style="font-size:13px;color:#5D4C42;font-weight:600;">
            Cấp hiện tại: <strong>Lv.${lv}</strong> · 💎 <strong>${state.diamonds}</strong> · Max Hài lòng: <strong>${state.maxHappiness}</strong> · SRS Lv.2+: <strong>${srsLv2}</strong>
          </div>
          ${
            !nextProg.isMaxLevel
              ? `<button class="lu-btn-primary" id="luBtnDoLevelUp" type="button" ${nextProg.canLevelUp ? '' : 'disabled'}>
                  ${nextProg.canLevelUp ? `🎉 Lên Lv.${nextProg.targetLevel}!` : `Mục tiêu Lv.${nextProg.targetLevel}`}
                 </button>`
              : `<span class="lu-req-chip is-ok">👑 Đạt cấp tối đa!</span>`
          }
        </div>

        <div class="lu-quick-actions">
          <button class="lu-quick-btn ${lv < 2 ? 'is-locked' : ''}" data-lu-open="requests" type="button">
            🛎️ Yêu cầu ${lv < 2 ? '🔒Lv.2' : reqCount > 0 ? `<span class="lu-badge">${reqCount}</span>` : ''}
          </button>
          <button class="lu-quick-btn ${lv < 3 ? 'is-locked' : ''}" data-lu-open="pets" type="button">
            🐾 Thú cưng ${lv < 3 ? '🔒Lv.3' : petCount > 0 ? `(${petCount})` : ''}
          </button>
          <button class="lu-quick-btn ${lv < 4 ? 'is-locked' : ''}" data-lu-open="floor" type="button">
            ⚡ Thu tầng ${lv < 4 ? '🔒Lv.4' : ''}
          </button>
          <button class="lu-quick-btn ${lv < 5 ? 'is-locked' : ''}" data-lu-open="couple" type="button">
            💑 Ghép đôi ${lv < 5 ? '🔒Lv.5' : ''}
          </button>
          <button class="lu-quick-btn ${lv < 6 ? 'is-locked' : ''}" data-lu-open="bbq" type="button">
            🍖 BBQ ${lv < 6 ? '🔒Lv.6' : isWeekendNow() ? '✨' : ''}
          </button>
        </div>

        <div class="lu-card-list">${rowsHtml}</div>
      </div>
    `;

    host.hidden = false;
    host.querySelector('[data-lu-close]')?.addEventListener('click', () => closeOverlayModal('luRoadmapModal'));
    host.querySelector('#luBtnDoLevelUp')?.addEventListener('click', () => {
      closeOverlayModal('luRoadmapModal');
      triggerLevelUp();
    });

    host.querySelector('[data-lu-open="requests"]')?.addEventListener('click', () => {
      if (lv < 2) return toast('Đạt Lv.2 để mở khóa Yêu Cầu Vặt Của Cư Dân!', 'peach');
      closeOverlayModal('luRoadmapModal');
      if (state.activeRequests.length === 0) spawnResidentRequest();
      if (state.activeRequests[0]) openRequestCard(state.activeRequests[0].id);
    });
    host.querySelector('[data-lu-open="pets"]')?.addEventListener('click', () => {
      if (lv < 3) return toast('Đạt Lv.3 để mở khóa Thú Cưng Cư Dân!', 'peach');
      closeOverlayModal('luRoadmapModal');
      openPetModal();
    });
    host.querySelector('[data-lu-open="floor"]')?.addEventListener('click', () => {
      if (lv < 4) return toast('Đạt Lv.4 để mở khóa Thu Tiền Nhanh Cả Tầng!', 'peach');
      closeOverlayModal('luRoadmapModal');
      openFloorCollectModal();
    });
    host.querySelector('[data-lu-open="couple"]')?.addEventListener('click', () => {
      if (lv < 5) return toast('Đạt Lv.5 để mở khóa Ghép Đôi Cư Dân!', 'peach');
      closeOverlayModal('luRoadmapModal');
      openCoupleModal();
    });
    host.querySelector('[data-lu-open="bbq"]')?.addEventListener('click', () => {
      if (lv < 6) return toast('Đạt Lv.6 để mở khóa Tiệc BBQ Sân Thượng!', 'peach');
      closeOverlayModal('luRoadmapModal');
      openBbqModal();
    });
  }

  // --- Modal 2: Thẻ Gọn Yêu Cầu Vặt (Lv.2 — 3 nút + Phím [1]) ---
  let activeRequestCardId = null;

  function openRequestCard(reqId) {
    ensureModalHosts();
    const host = document.getElementById('luRequestModal');
    const req = state.activeRequests.find((r) => r.id === reqId) || state.activeRequests[0];
    if (!host || !req) return;

    activeRequestCardId = req.id;

    host.innerHTML = `
      <div class="lu-modal is-compact">
        <div class="lu-modal-head">
          <h3 class="lu-modal-title">${req.icon} Yêu Cầu Vặt · ${escapeHtml(req.roomCode)}</h3>
          <button class="lu-close-btn" data-lu-close type="button">✕</button>
        </div>
        <div class="lu-item-card is-next">
          <div style="font-size:12.5px;font-weight:700;color:#9B5A14;">
            ${escapeHtml(req.residentName)} (${escapeHtml(req.buildingShortName)}) nhờ bạn:
          </div>
          <div style="font-size:16px;font-weight:700;color:#4E3E35;margin-top:4px;">
            ${escapeHtml(req.title)}
          </div>
          <p class="lu-note">${escapeHtml(req.detail)}</p>
          <div class="lu-req-chips">
            <span class="lu-req-chip is-ok">+${req.diamonds} 💎 Kim cương</span>
            <span class="lu-req-chip is-ok">+${req.hearts} ❤️ Tim & Hài lòng</span>
            <span class="lu-req-chip is-ok">+${req.coins} 🪙 Xu</span>
          </div>
        </div>
        <div class="lu-3btn-row">
          <button class="lu-btn-primary" id="luReqSolveBtn" type="button">[1] Giải 1 Từ Yếu & Hoàn Thành!</button>
          <button class="lu-btn-danger" id="luReqRejectBtn" type="button">Từ chối</button>
          <button class="lu-btn-secondary" id="luReqSwapBtn" type="button">Đổi yêu cầu</button>
        </div>
      </div>
    `;

    host.hidden = false;
    host.querySelector('[data-lu-close]')?.addEventListener('click', () => {
      activeRequestCardId = null;
      closeOverlayModal('luRequestModal');
    });
    host.querySelector('#luReqRejectBtn')?.addEventListener('click', () => {
      activeRequestCardId = null;
      dismissRequest(req.id);
    });
    host.querySelector('#luReqSwapBtn')?.addEventListener('click', () => {
      swapRequest(req.id);
    });
    host.querySelector('#luReqSolveBtn')?.addEventListener('click', () => {
      activeRequestCardId = null;
      solveRequestWithWeakWord(req.id);
    });
  }

  // --- Modal 3: Thú Cưng Cư Dân (Lv.3) ---
  let petPreviewRafId = null;
  function stopPetPreviewAnimation() {
    if (petPreviewRafId) {
      global.cancelAnimationFrame(petPreviewRafId);
      petPreviewRafId = null;
    }
  }

  function startPetPreviewAnimation(canvas) {
    stopPetPreviewAnimation();
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    function frame(now) {
      if (!document.body.contains(canvas)) {
        stopPetPreviewAnimation();
        return;
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#FDF6EA';
      ctx.fillRect(0, 0, w, h * 0.68);
      ctx.fillStyle = '#E8D3B5';
      ctx.fillRect(0, h * 0.68, w, h * 0.32);

      ctx.fillStyle = '#DFF1FA';
      ctx.strokeStyle = '#C9A882';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(w - 110, 18, 76, 54, 8);
      ctx.fill();
      ctx.stroke();

      const adoptedList = Object.values(state.pets);
      if (!adoptedList.length) {
        ctx.fillStyle = '#6A5B52';
        ctx.font = "600 13px 'Quicksand', 'Segoe UI', sans-serif";
        ctx.textAlign = 'center';
        ctx.fillText('Hãy nhận nuôi bé mèo/cún đầu tiên để xem bé đi lon ton trong phòng!', w / 2, h / 2 + 8);
      } else {
        const slotW = w / Math.min(3, adoptedList.length);
        adoptedList.slice(0, 3).forEach((pet, idx) => {
          const rect = { x: idx * slotW + 10, y: 12, w: slotW - 20, h: h - 22 };
          drawMiniPetOnCanvas(ctx, pet, rect, now);
          ctx.fillStyle = '#4B3A32';
          ctx.font = "700 11px 'Quicksand', 'Segoe UI', sans-serif";
          ctx.textAlign = 'center';
          ctx.fillText(`${pet.roomCode} · ${pet.name}`, rect.x + rect.w / 2, h - 8);
        });
      }

      petPreviewRafId = global.requestAnimationFrame(frame);
    }

    petPreviewRafId = global.requestAnimationFrame(frame);
  }

  function openPetModal() {
    ensureModalHosts();
    const host = document.getElementById('luPetModal');
    if (!host) return;

    const units = getAllUnitsFlat();
    const eligibleRooms = units.filter((u) => isUnitEligibleForPet(u) && !state.pets[u.unitId]);
    const adoptedList = Object.values(state.pets);

    const roomOptionsHtml = eligibleRooms.length
      ? eligibleRooms
          .map(
            (u) =>
              `<option value="${escapeHtml(u.buildingId)}::${escapeHtml(u.unitId)}">${escapeHtml(u.buildingShortName)} — ${escapeHtml(u.roomCode)} (Tiện nghi: ${u.comfortScore || 10})</option>`
          )
          .join('')
      : `<option value="">Chưa có phòng trống đã nâng cấp nội thất</option>`;

    const catalogHtml = PET_CATALOG.map(
      (p) => `
      <div class="lu-pet-tile">
        <div>
          <div style="font-size:22px;">${p.icon}</div>
          <div style="font-weight:700;font-size:13.5px;margin-top:2px;">${escapeHtml(p.name)}</div>
          <div class="lu-note" style="font-size:11.5px;">${escapeHtml(p.desc)}</div>
        </div>
        <div>
          <div style="font-size:12px;font-weight:700;color:#4E3E35;margin-bottom:6px;">
            🪙 ${p.costCoins} · 💎 ${p.costDiamonds} · <span style="color:#C2410C;">+10% thuê</span>
          </div>
          <button class="lu-btn-primary" style="width:100%;padding:7px 10px;font-size:12.5px;" data-adopt-pet="${p.id}" type="button" ${eligibleRooms.length ? '' : 'disabled'}>
            Nhận nuôi
          </button>
        </div>
      </div>
    `
    ).join('');

    host.innerHTML = `
      <div class="lu-modal">
        <div class="lu-modal-head">
          <h3 class="lu-modal-title">🐾 Thú Cưng Cư Dân (+10% Tiền Thuê)</h3>
          <button class="lu-close-btn" data-lu-close type="button">✕</button>
        </div>
        <canvas id="luPetCanvas" class="lu-canvas-frame" width="580" height="132"></canvas>
        <div class="lu-item-card" style="margin-bottom:12px;">
          <div style="font-size:13px;font-weight:700;margin-bottom:6px;">
            Chọn căn phòng đã nâng cấp để nhận nuôi (${adoptedList.length} bé đang sống trong khu trọ):
          </div>
          <select id="luPetRoomSelect" class="lu-select">${roomOptionsHtml}</select>
        </div>
        <div class="lu-pet-grid">${catalogHtml}</div>
      </div>
    `;

    host.hidden = false;
    startPetPreviewAnimation(host.querySelector('#luPetCanvas'));

    host.querySelector('[data-lu-close]')?.addEventListener('click', () => closeOverlayModal('luPetModal'));
    host.querySelectorAll('[data-adopt-pet]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = host.querySelector('#luPetRoomSelect')?.value || '';
        const [buildingId, unitId] = val.split('::');
        if (!buildingId || !unitId) return;
        const res = adoptPet(buildingId, unitId, btn.dataset.adoptPet);
        if (!res.ok) {
          toast(res.reason, 'peach');
        } else {
          openPetModal();
        }
      });
    });
  }

  // --- Modal 4: Thu Tiền Nhanh Cả Tầng (Lv.4) ---
  function openFloorCollectModal() {
    ensureModalHosts();
    const host = document.getElementById('luFloorModal');
    if (!host) return;

    const floors = getFloorGroups();
    const dueCount = getDueWordsCount();

    const rowsHtml = floors.length
      ? floors
          .map(
            (g) => `
          <div class="lu-item-card">
            <div class="lu-row-between">
              <div>
                <strong>🏢 ${escapeHtml(g.buildingShortName)} — ${escapeHtml(g.label)}</strong>
                <div class="lu-note">${g.roomsWithMoney}/${g.units.length} phòng đang có tiền chờ thu</div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:16px;font-weight:700;color:#23613B;">
                  🪙 ${g.totalPendingWithBonuses.toLocaleString('vi-VN')} xu
                </div>
                <div style="font-size:11.5px;color:#B85D12;font-weight:700;">
                  Thu x2: +${(g.totalPendingWithBonuses * 2).toLocaleString('vi-VN')} xu
                </div>
              </div>
            </div>
            <div class="lu-row-between" style="margin-top:10px;">
              <button class="lu-btn-secondary" data-floor-act="normal" data-bid="${escapeHtml(g.buildingId)}" data-fl="${g.floor}" type="button" ${g.roomsWithMoney ? '' : 'disabled'}>
                Thu cả tầng
              </button>
              <button class="lu-btn-primary" data-floor-act="double" data-bid="${escapeHtml(g.buildingId)}" data-fl="${g.floor}" type="button" ${g.roomsWithMoney ? '' : 'disabled'}>
                ⚡ Thu x2 cả tầng (Giải 1 từ ${dueCount > 0 ? 'đến hạn' : 'SRS'})
              </button>
            </div>
          </div>
        `
          )
          .join('')
      : `<div class="lu-item-card">Chưa có tầng nào đang hoạt động.</div>`;

    host.innerHTML = `
      <div class="lu-modal">
        <div class="lu-modal-head">
          <h3 class="lu-modal-title">⚡ Thu Tiền Nhanh Cả Tầng</h3>
          <button class="lu-close-btn" data-lu-close type="button">✕</button>
        </div>
        <p class="lu-note" style="margin:0 0 12px;">
          Thu gộp toàn bộ phòng đang có tiền trên cùng 1 tầng chỉ với 1 chạm, hoặc giải 1 từ vựng đến hạn để nhân đôi <strong>x2</strong> ngay lập tức!
        </p>
        <div class="lu-card-list">${rowsHtml}</div>
      </div>
    `;

    host.hidden = false;
    host.querySelector('[data-lu-close]')?.addEventListener('click', () => closeOverlayModal('luFloorModal'));
    host.querySelectorAll('[data-floor-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isDouble = btn.dataset.floorAct === 'double';
        collectFloor(btn.dataset.bid, Number(btn.dataset.fl), isDouble);
      });
    });
  }

  // --- Modal 5: Ghép Đôi Cư Dân (Lv.5) ---
  function openCoupleModal() {
    ensureModalHosts();
    const host = document.getElementById('luCoupleModal');
    if (!host) return;

    const rooms = getCoupleRooms();
    const rowsHtml = rooms.length
      ? rooms
          .map((u) => {
            const tenantNames = (u.tenants || []).map((t) => t.name).join(' & ') || 'Phòng trống';
            return `
              <div class="lu-item-card ${u.isPaired ? 'is-unlocked' : ''}">
                <div class="lu-row-between">
                  <div>
                    <strong>💑 ${escapeHtml(u.buildingShortName)} — ${escapeHtml(u.roomCode)}</strong>
                    <div class="lu-note">Cư dân: <strong>${escapeHtml(tenantNames)}</strong> (${u.tenantCount || 0}/${u.maxTenants})</div>
                  </div>
                  ${
                    u.isPaired
                      ? `<span class="lu-req-chip is-ok">+20% Couple Bonus</span>`
                      : `<button class="lu-btn-primary" data-pair-bid="${escapeHtml(u.buildingId)}" data-pair-uid="${escapeHtml(u.unitId)}" type="button">💑 Ghép Đôi Ngay</button>`
                  }
                </div>
                ${
                  u.isPaired
                    ? `<div class="lu-note" style="margin-top:8px;color:#23613B;font-weight:600;">
                        ${u.activity.icon} Hoạt động đôi hiện tại: ${escapeHtml(u.activity.text)}
                       </div>`
                    : ''
                }
              </div>
            `;
          })
          .join('')
      : `<div class="lu-item-card">
          Hãy mở khóa tòa <strong>Couple Apartment Hoa Giấy</strong> hoặc <strong>Ritzy Residence</strong> để ghép đôi cư dân vào Căn hộ đôi (+20% tiền thuê)!
         </div>`;

    host.innerHTML = `
      <div class="lu-modal">
        <div class="lu-modal-head">
          <h3 class="lu-modal-title">💑 Ghép Đôi Cư Dân (Couple Bonus +20%)</h3>
          <button class="lu-close-btn" data-lu-close type="button">✕</button>
        </div>
        <p class="lu-note" style="margin:0 0 12px;">
          Ghép 2 cư dân vào cùng một Căn hộ đôi để kích hoạt <strong>+20% tiền thuê</strong> và các hoạt động nấu ăn, trò chuyện đôi ấm cúng.
        </p>
        <div class="lu-card-list">${rowsHtml}</div>
      </div>
    `;

    host.hidden = false;
    host.querySelector('[data-lu-close]')?.addEventListener('click', () => closeOverlayModal('luCoupleModal'));
    host.querySelectorAll('[data-pair-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = pairCouple(btn.dataset.pairBid, btn.dataset.pairUid);
        if (!res.ok) toast(res.reason, 'peach');
        else openCoupleModal();
      });
    });
  }

  // --- Modal 6: Tiệc BBQ Sân Thượng (Lv.6) ---
  function openBbqModal() {
    ensureModalHosts();
    const host = document.getElementById('luBbqModal');
    if (!host) return;

    const weekend = isWeekendNow();
    const remainMs = getBbqCooldownRemainingMs();
    const remainMin = Math.ceil(remainMs / 60000);

    host.innerHTML = `
      <div class="lu-modal">
        <div class="lu-modal-head">
          <h3 class="lu-modal-title">🍖 Tiệc BBQ Sân Thượng & Sự Kiện Cuối Tuần</h3>
          <button class="lu-close-btn" data-lu-close type="button">✕</button>
        </div>
        <canvas id="luBbqCanvas" class="lu-canvas-frame" width="500" height="205"></canvas>
        <div class="lu-item-card ${weekend ? 'is-next' : ''}" style="margin-bottom:12px;">
          <div class="lu-row-between">
            <strong>${weekend ? '🌟 ĐANG DIỄN RA SỰ KIỆN CUỐI TUẦN (x1.5 RƯƠNG XU!)' : '✨ Sân Thượng Ban Công Hoa Đã Sẵn Sàng'}</strong>
            <span class="lu-req-chip is-ok">Đã tổ chức: ${state.bbq.hostedCount} lần</span>
          </div>
          <p class="lu-note">
            Vượt qua thử thách nhanh <strong>3 từ vựng SRS</strong> để khui <strong>Rương Xu Lớn</strong>, nhận thêm Kim cương và <strong>tăng Max Độ Hài Lòng</strong> toàn khu nhà (hiện tại: ${state.maxHappiness}).
          </p>
        </div>
        <div class="lu-row-between">
          <button class="lu-btn-secondary" data-lu-close type="button">Đóng</button>
          <button class="lu-btn-gold" id="luBtnStartBbq" type="button" ${remainMs > 0 ? 'disabled' : ''}>
            ${remainMs > 0 ? `⏳ Mở lại sau ${remainMin} phút` : '🔥 Tổ chức Tiệc BBQ (Thử thách 3 từ vựng)'}
          </button>
        </div>
      </div>
    `;

    host.hidden = false;
    startBbqCanvasAnimation(host.querySelector('#luBbqCanvas'));

    host.querySelectorAll('[data-lu-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeOverlayModal('luBbqModal'));
    });
    host.querySelector('#luBtnStartBbq')?.addEventListener('click', startBbqChallenge);
  }

  // ==========================================================================
  // 14. PHÍM TẮT & VÒNG LẶP ĐỊNH KỲ
  // ==========================================================================
  function bindKeyboardAndLifecycle() {
    global.addEventListener(
      'keydown',
      (e) => {
        const tag = document.activeElement?.tagName;
        const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
        if (isTyping) return;

        const srsModalOpen = Boolean(
          global.CozyBridge && typeof global.CozyBridge.isAnyModalOpen === 'function' && global.CozyBridge.isAnyModalOpen()
        );
        if (srsModalOpen) return;

        if (e.key === 'Escape' && isAnyUnlocksModalOpen()) {
          e.preventDefault();
          e.stopPropagation();
          closeAllUnlocksModals();
          return;
        }

        if (isModalOpen('luRequestModal') && e.key === '1' && activeRequestCardId) {
          e.preventDefault();
          e.stopPropagation();
          const targetId = activeRequestCardId;
          activeRequestCardId = null;
          solveRequestWithWeakWord(targetId);
          return;
        }

        if (
          e.code === 'Space' &&
          !isAnyUnlocksModalOpen() &&
          state.unlockedLevel >= 2 &&
          state.activeRequests.length > 0
        ) {
          e.preventDefault();
          e.stopPropagation();
          openRequestCard(state.activeRequests[0].id);
        }
      },
      true
    );

    if (global.CozyBridge && typeof global.CozyBridge.on === 'function') {
      global.CozyBridge.on('stateChange', () => checkLevelUp(true));
      global.CozyBridge.on('coinsAdded', () => checkLevelUp(true));
    }
    if (global.HighriseCore && typeof global.HighriseCore.on === 'function') {
      global.HighriseCore.on('rentCollected', () => checkLevelUp(true));
      global.HighriseCore.on('furnitureUpgraded', () => renderCompactTrigger());
      global.HighriseCore.on('residentAssigned', () => renderCompactTrigger());
    }

    global.setInterval(() => {
      if (!document.hidden && state.unlockedLevel >= 2) {
        spawnResidentRequest();
      }
    }, CHORE_SPAWN_INTERVAL_MS);

    global.setInterval(() => {
      if (!document.hidden) {
        payoutPetPassiveBonus();
        rotateCoupleActivities();
        checkLevelUp(true);
      }
    }, PET_BONUS_PAYOUT_INTERVAL_MS);
  }

  function init() {
    injectStyles();
    ensureModalHosts();
    bindKeyboardAndLifecycle();
    renderCompactTrigger();
    checkLevelUp(true);

    // Gắn lại vào Header ngay khi hud-tidy.js dựng xong thanh .ht-stats-bar & dọn nhãn thừa
    let mountChecks = 0;
    const mountTimer = global.setInterval(() => {
      mountChecks += 1;
      renderCompactTrigger();
      if (mountChecks >= 15) {
        global.clearInterval(mountTimer);
      }
    }, 350);

    if (state.unlockedLevel >= 2 && state.activeRequests.length === 0) {
      global.setTimeout(() => spawnResidentRequest(), 3500);
    }
  }

  // ==========================================================================
  // 15. XUẤT GLOBAL API: window.LevelUnlocks & window.LEVEL_MILESTONES
  // ==========================================================================
  const LevelUnlocks = {
    STORAGE_KEY,
    LEVEL_MILESTONES,
    CHORE_TEMPLATES,
    PET_CATALOG,
    COUPLE_ACTIVITIES,

    getState: () => JSON.parse(JSON.stringify(state)),
    getLevelProgress,
    checkLevelUp,
    triggerLevelUp,

    spawnResidentRequest,
    dismissRequest,
    swapRequest,
    solveRequestWithWeakWord,
    getActiveRequests: () => [...state.activeRequests],

    adoptPet,
    getAdoptedPets: () => ({ ...state.pets }),
    getUnitRentBonusMultiplier,

    getFloorGroups,
    collectFloor,

    getCoupleRooms,
    pairCouple,

    startBbqChallenge,
    getBbqCooldownRemainingMs,

    openRoadmapModal,
    openRequestCard,
    openPetModal,
    openFloorCollectModal,
    openCoupleModal,
    openBbqModal,
    showLevelUpCard,
    drawRoomDecor,

    on,
    reset() {
      state = createInitialState();
      saveState();
      renderCompactTrigger();
      return LevelUnlocks.getState();
    },
  };

  global.LevelUnlocks = LevelUnlocks;
  global.LEVEL_MILESTONES = LEVEL_MILESTONES;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);