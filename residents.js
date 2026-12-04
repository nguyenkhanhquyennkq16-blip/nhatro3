/**
 * ============================================================================
 * COZY APARTMENT — RESIDENTS, RECRUITMENT, ROUTINES & SOCIAL FEED (residents.js)
 * ============================================================================
 * Module độc lập, tương thích trực tiếp với:
 *   - sprites.js   (window.ChibiSprites)
 *   - srs.js       (window.SRS, window.CozyBridge)
 *   - building.js  (window.BUILDING_CONFIG, window.BuildingEngine)
 *
 * Tuyệt đối giữ nguyên code và dữ liệu localStorage cũ:
 *   - cozy_apt_vocab_v1, cozy_apt_state_v1, lastOnlineTime, cozy_apt_building_v1
 * Dữ liệu riêng của cư dân & Bảng Tin Phố Trọ lưu tách biệt tại: cozy_apt_residents_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. RESIDENT_PROFILES — DỮ LIỆU CƯ DÂN TÁCH BẠCH ĐỂ DỄ CHỈNH SỬA / MỞ RỘNG
  // ==========================================================================
  const RESIDENT_PROFILES = [
    // --- HẠNG 1: KHÁCH THUÊ KHỞI ĐẦU (Tiện ích T0 Lv.1) ---
    {
      spriteId: 'student',
      name: 'Minh Anh',
      handle: '@minhanh.intern',
      job: 'Sinh viên thực tập',
      tier: 1,
      tierLabel: 'Phổ thông',
      incomePerHour: 72,
      rentBonusPerCycle: 6,
      requiredFacility: { id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân Lv.1' },
      bio: 'Chăm ôn tiếng Anh mỗi tối, thích phòng yên tĩnh và ánh đèn bàn dịu mắt.',
      favoriteRoomSpot: 'study',
      favoriteShop: 'cafe',
    },
    {
      spriteId: 'cozyguy',
      name: 'Khánh Duy',
      handle: '@duy.timviec',
      job: 'Người đang tìm việc',
      tier: 1,
      tierLabel: 'Phổ thông',
      incomePerHour: 65,
      rentBonusPerCycle: 5,
      requiredFacility: { id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Ủi Lv.1' },
      bio: 'Hay mặc hoodie uống cacao nóng, đang rải CV khắp nơi nhưng trả tiền trọ luôn đúng hẹn.',
      favoriteRoomSpot: 'bed',
      favoriteShop: 'laundry',
    },
    {
      spriteId: 'handyman',
      name: 'Tuấn Kiệt',
      handle: '@kiet.suachua',
      job: 'Thợ sửa chữa đa năng',
      tier: 1,
      tierLabel: 'Phổ thông',
      incomePerHour: 86,
      rentBonusPerCycle: 8,
      requiredFacility: { id: 'courier', minLevel: 1, label: 'Trạm Chuyển Phát Lv.1' },
      bio: 'Thường đặt linh kiện online giao về trạm bưu kiện, tính tình xởi lởi hay giúp hàng xóm.',
      favoriteRoomSpot: 'balcony',
      favoriteShop: 'courier',
    },
    {
      spriteId: 'artist',
      name: 'Hà My',
      handle: '@hamy.pastel',
      job: 'Họa sĩ tự do',
      tier: 1,
      tierLabel: 'Phổ thông',
      incomePerHour: 96,
      rentBonusPerCycle: 10,
      requiredFacility: { id: 'cafe', minLevel: 1, label: 'Quán Cà Phê Lv.1' },
      bio: 'Vẽ minh họa màu nước bên ban công, nghiện cà phê sữa mỗi sáng để lấy cảm hứng.',
      favoriteRoomSpot: 'balcony',
      favoriteShop: 'cafe',
    },

    // --- HẠNG 2: KHÁCH THUÊ ỔN ĐỊNH (Tiện ích T0 Lv.2) ---
    {
      spriteId: 'grandma',
      name: 'Bà Tư Lan',
      handle: '@batulan.tra',
      job: 'Nghệ nhân đan len về hưu',
      tier: 2,
      tierLabel: 'Ổn định',
      incomePerHour: 132,
      rentBonusPerCycle: 15,
      requiredFacility: { id: 'reception', minLevel: 2, label: 'Quầy Lễ Tân Lv.2' },
      bio: 'Yêu sự gọn gàng, hay pha trà hoa cúc mời chủ nhà và tặng khăn len cho cả tầng.',
      favoriteRoomSpot: 'balcony',
      favoriteShop: 'reception',
    },
    {
      spriteId: 'baker',
      name: 'Gia Bảo',
      handle: '@bao.croissant',
      job: 'Thợ làm bánh',
      tier: 2,
      tierLabel: 'Ổn định',
      incomePerHour: 145,
      rentBonusPerCycle: 17,
      requiredFacility: { id: 'cafe', minLevel: 2, label: 'Quán Cà Phê Lv.2' },
      bio: 'Dậy sớm nướng bánh sừng bò thơm nức hành lang, chỉ mong bếp và quán cà phê thật ấm cúng.',
      favoriteRoomSpot: 'kitchen',
      favoriteShop: 'cafe',
    },
    {
      spriteId: 'musician',
      name: 'Hoàng Nam',
      handle: '@nam.ukulele',
      job: 'Nhạc công indie',
      tier: 2,
      tierLabel: 'Ổn định',
      incomePerHour: 156,
      rentBonusPerCycle: 19,
      requiredFacility: { id: 'laundry', minLevel: 2, label: 'Tiệm Giặt Ủi Lv.2' },
      bio: 'Luôn đeo tai nghe sáng tác nhạc dịu nhẹ, cần tiệm giặt ủi nhanh gọn cho đồ diễn.',
      favoriteRoomSpot: 'study',
      favoriteShop: 'laundry',
    },
    {
      spriteId: 'developer',
      name: 'Quốc Minh',
      handle: '@minh.devlife',
      job: 'Kỹ sư phần mềm',
      tier: 2,
      tierLabel: 'Ổn định',
      incomePerHour: 178,
      rentBonusPerCycle: 23,
      requiredFacility: { id: 'courier', minLevel: 2, label: 'Trạm Chuyển Phát Lv.2' },
      bio: 'Làm việc từ xa, đặt bàn phím cơ và sách ngoại văn liên tục nên rất cần trạm bưu kiện xịn.',
      favoriteRoomSpot: 'study',
      favoriteShop: 'courier',
    },

    // --- HẠNG 3: KHÁCH THUÊ CAO CẤP (Tiện ích T0 Lv.3) ---
    {
      spriteId: 'lady',
      name: 'Thảo Nhi',
      handle: '@nhi.bloom',
      job: 'Nhà thiết kế hoa',
      tier: 3,
      tierLabel: 'Cao cấp',
      incomePerHour: 215,
      rentBonusPerCycle: 30,
      requiredFacility: { id: 'cafe', minLevel: 3, label: 'Quán Cà Phê Lv.3' },
      bio: 'Ưa phong cách thanh lịch, yêu ban công tràn ngập hoa và quán cà phê bánh ngọt chuẩn gu.',
      favoriteRoomSpot: 'balcony',
      favoriteShop: 'cafe',
    },
    {
      spriteId: 'idol',
      name: 'Yến Vy',
      handle: '@vy.starlight',
      job: 'Ca sĩ phòng trà',
      tier: 3,
      tierLabel: 'Cao cấp',
      incomePerHour: 242,
      rentBonusPerCycle: 36,
      requiredFacility: { id: 'laundry', minLevel: 3, label: 'Tiệm Giặt Ủi Lv.3' },
      bio: 'Lịch diễn dày đặc nhưng sống rất tình cảm, sẵn sàng trả thuê cao nếu giặt ủi luôn mượt mà.',
      favoriteRoomSpot: 'bath',
      favoriteShop: 'laundry',
    },
    {
      spriteId: 'manager',
      name: 'Chú Thành',
      handle: '@thanh.mentor',
      job: 'Quản lý dự án cấp cao',
      tier: 3,
      tierLabel: 'Cao cấp',
      incomePerHour: 268,
      rentBonusPerCycle: 42,
      requiredFacility: { id: 'reception', minLevel: 3, label: 'Quầy Lễ Tân Lv.3' },
      bio: 'Đĩnh đạc, thích dịch vụ lễ tân chu đáo; hễ hài lòng là thưởng thêm tiền thuê hậu hĩnh.',
      favoriteRoomSpot: 'study',
      favoriteShop: 'reception',
    },
  ];

  const PROFILE_MAP = new Map(RESIDENT_PROFILES.map((p) => [p.spriteId, p]));

  const RESIDENTS_CONFIG = {
    storageKey: 'cozy_apt_residents_v1',
    gameMinutesPerRealSec: 7.5, // 1 giờ trong game ~ 8 giây ngoài đời -> 1 ngày trọn vẹn ~ 3.2 phút
    walkSpeed: 76,              // Tốc độ đi bộ nhẹ nhàng của cư dân (px/s)
    elevatorSpeed: 185,         // Tốc độ cư dân đi thang máy xuống tầng trệt (px/s)
    feedIntervalSec: 28,        // Tự sinh 1 bài đăng Bảng Tin Phố Trọ mỗi ~28 giây
    maxFeedPosts: 36,
    candidatesPerRoom: 4,
  };

  // ==========================================================================
  // 2. BỘ LƯU TRỮ RIÊNG (cozy_apt_residents_v1) — KHÔNG ĐỤNG KEY CŨ
  // ==========================================================================
  function createDefaultResidentStorage() {
    return {
      knownRoomIds: [],
      gameMinutes: 8 * 60 + 45, // Bắt đầu lúc 08:45 sáng nắng đẹp
      feedPosts: [],
      unreadCount: 0,
      candidatePools: {},
      moveInMap: {},
    };
  }

  function loadResidentStorage() {
    try {
      const raw = localStorage.getItem(RESIDENTS_CONFIG.storageKey);
      if (!raw) return createDefaultResidentStorage();
      const parsed = JSON.parse(raw);
      return {
        knownRoomIds: Array.isArray(parsed.knownRoomIds) ? parsed.knownRoomIds : [],
        gameMinutes: Number.isFinite(parsed.gameMinutes) ? parsed.gameMinutes : 525,
        feedPosts: Array.isArray(parsed.feedPosts) ? parsed.feedPosts.slice(0, RESIDENTS_CONFIG.maxFeedPosts) : [],
        unreadCount: Number.isFinite(parsed.unreadCount) ? parsed.unreadCount : 0,
        candidatePools: parsed.candidatePools && typeof parsed.candidatePools === 'object' ? parsed.candidatePools : {},
        moveInMap: parsed.moveInMap && typeof parsed.moveInMap === 'object' ? parsed.moveInMap : {},
      };
    } catch {
      return createDefaultResidentStorage();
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
  // 3. TIỆN ÍCH HÌNH HỌC ĐỒNG BỘ 100% VỚI BUILDING_CONFIG
  // ==========================================================================
  function getLayout() {
    const cfg = global.BUILDING_CONFIG?.layout || {};
    const buildingWidth = cfg.buildingWidth || 920;
    const elevatorWidth = cfg.elevatorWidth || 76;
    const floorHeight = cfg.floorHeight || 176;
    const balconyWidth = cfg.balconyWidth || 64;
    const groundY = cfg.groundY || 0;
    const halfW = buildingWidth / 2;
    const halfElev = elevatorWidth / 2;
    const wingW = halfW - halfElev;
    return { buildingWidth, elevatorWidth, floorHeight, balconyWidth, groundY, halfW, halfElev, wingW };
  }

  function getFloorBaselineY(floorNum) {
    const L = getLayout();
    return L.groundY - floorNum * L.floorHeight;
  }

  function getRoomRect(floorNum, sideIndex) {
    const L = getLayout();
    const floorY = getFloorBaselineY(floorNum);
    const x = sideIndex === 0 ? -L.halfW : L.halfElev;
    return {
      x,
      y: floorY - L.floorHeight,
      w: L.wingW,
      h: L.floorHeight,
      floorY,
      balconyX: sideIndex === 0 ? -L.halfW - L.balconyWidth : L.halfW,
    };
  }

  function getFacilityRect(facId) {
    const L = getLayout();
    const slotMap = { reception: 0, laundry: 1, cafe: 2, courier: 3 };
    const slot = slotMap[facId] ?? 0;
    const slotW = L.wingW / 2;
    let x;
    if (slot === 0) x = -L.halfW;
    else if (slot === 1) x = -L.halfW + slotW;
    else if (slot === 2) x = L.halfElev;
    else x = L.halfElev + slotW;
    return {
      x,
      y: L.groundY - L.floorHeight,
      w: slotW,
      h: L.floorHeight,
      floorY: L.groundY,
    };
  }

  function getSpotXInRoom(room, spot) {
    const r = getRoomRect(room.floor, room.side);
    const isLeft = room.side === 0;
    const ratios = isLeft
      ? { bath: 0.14, bed: 0.37, study: 0.63, kitchen: 0.86 }
      : { kitchen: 0.14, study: 0.37, bed: 0.63, bath: 0.86 };

    if (spot === 'balcony') {
      // Đứng ngay sát cửa ban công để không lấn ra ngoài lan can
      return isLeft ? r.x + 28 : r.x + r.w - 28;
    }
    return r.x + r.w * (ratios[spot] || 0.5);
  }

  function getFacilityLevel(facId) {
    const st = global.BuildingEngine?.getState?.();
    return st?.facilities?.[facId]?.level || 1;
  }

  function isRequirementMet(profile) {
    if (!profile?.requiredFacility) return true;
    const curLv = getFacilityLevel(profile.requiredFacility.id);
    return curLv >= profile.requiredFacility.minLevel;
  }

  function getFacilityNameVi(facId) {
    const cfg = global.BUILDING_CONFIG?.facilities?.find((f) => f.id === facId);
    return cfg ? cfg.name : facId;
  }

  // ==========================================================================
  // 4. HỆ THỐNG LỊCH TRÌNH SINH HOẠT THEO KHUNG GIỜ & ICON CẢM XÚC
  // ==========================================================================
  // Map<roomId, ActorState>
  const scheduledActors = new Map();
  const prevRentStacks = new Map();
  let lastBuildingSnapshot = null;
  let feedTimer = 12;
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
    if (hour >= 22 || hour < 5) {
      period = 'Đêm';
      icon = '🌙';
    } else if (hour < 11) {
      period = 'Sáng';
      icon = '☀';
    } else if (hour < 14) {
      period = 'Trưa';
      icon = '🌤';
    } else if (hour < 18) {
      period = 'Chiều';
      icon = '⛅';
    } else {
      period = 'Tối';
      icon = '🌆';
    }
    return { hour, minute, text: `${hh}:${mm}`, period, icon };
  }

  function pickActivityGoal(room, profile) {
    const { hour } = getTimeInfo();
    const happy = isRequirementMet(profile);
    const jitter = (Math.random() - 0.5) * 24;

    // 22:00 - 06:00: Ngủ ngon trên giường
    if (hour >= 22 || hour < 6) {
      return {
        floor: room.floor,
        x: getSpotXInRoom(room, 'bed'),
        pose: 'sleep',
        icon: '💤',
        label: 'Đang ngủ ngon trên giường',
        duration: 10 + Math.random() * 6,
      };
    }

    // 06:00 - 09:00: Sáng sớm (tắm rửa, nấu bữa sáng, hoặc xuống quán cà phê T0)
    if (hour >= 6 && hour < 9) {
      const r = Math.random();
      if (r < 0.36) {
        const shop = getFacilityRect('cafe');
        return {
          floor: 0,
          x: shop.x + shop.w * (0.35 + Math.random() * 0.42),
          pose: 'idle',
          icon: '☕',
          label: 'Xuống quán cà phê tầng trệt mua bữa sáng',
          duration: 8 + Math.random() * 5,
        };
      }
      if (r < 0.68) {
        return {
          floor: room.floor,
          x: getSpotXInRoom(room, 'kitchen') + jitter * 0.4,
          pose: 'idle',
          icon: '🍳',
          label: 'Đang chuẩn bị bữa sáng ở góc bếp',
          duration: 7 + Math.random() * 5,
        };
      }
      return {
        floor: room.floor,
        x: getSpotXInRoom(room, 'bath'),
        pose: 'idle',
        icon: '🛁',
        label: 'Đang vệ sinh buổi sáng',
        duration: 6 + Math.random() * 4,
      };
    }

    // 09:00 - 12:00: Làm việc / học tập / xuống nhận bưu kiện hoặc giặt đồ
    if (hour >= 9 && hour < 12) {
      const r = Math.random();
      if (r < 0.34) {
        const targetShop = Math.random() < 0.5 ? 'courier' : 'laundry';
        const shop = getFacilityRect(targetShop);
        return {
          floor: 0,
          x: shop.x + shop.w * (0.28 + Math.random() * 0.44),
          pose: 'idle',
          icon: targetShop === 'courier' ? '📦' : '🫧',
          label: targetShop === 'courier' ? 'Xuống trạm chuyển phát nhận bưu kiện' : 'Xuống tầng trệt giặt đồ',
          duration: 8 + Math.random() * 5,
        };
      }
      const spot = Math.random() < 0.65 ? (profile.favoriteRoomSpot || 'study') : 'study';
      return {
        floor: room.floor,
        x: getSpotXInRoom(room, spot) + jitter * 0.35,
        pose: spot === 'study' ? 'sit' : 'idle',
        icon: happy ? (spot === 'balcony' ? '🪴' : '📖') : '💭',
        label: spot === 'balcony' ? 'Đang chăm cây ngoài ban công' : 'Đang làm việc & đọc sách tại bàn',
        duration: 8 + Math.random() * 6,
      };
    }

    // 12:00 - 14:00: Bữa trưa & nghỉ trưa
    if (hour >= 12 && hour < 14) {
      const r = Math.random();
      if (r < 0.45) {
        const shop = getFacilityRect('cafe');
        return {
          floor: 0,
          x: shop.x + shop.w * (0.4 + Math.random() * 0.38),
          pose: 'sit',
          icon: '🥐',
          label: 'Ăn trưa nhẹ ở quán ăn tầng trệt',
          duration: 8 + Math.random() * 5,
        };
      }
      if (r < 0.78) {
        return {
          floor: room.floor,
          x: getSpotXInRoom(room, 'kitchen'),
          pose: 'idle',
          icon: '🍳',
          label: 'Đang nấu bữa trưa ấm cúng',
          duration: 7 + Math.random() * 4,
        };
      }
      return {
        floor: room.floor,
        x: getSpotXInRoom(room, 'bed'),
        pose: 'sleep',
        icon: '💤',
        label: 'Đang chợp mắt nghỉ trưa',
        duration: 7 + Math.random() * 4,
      };
    }

    // 14:00 - 18:00: Chiều chill — ưu tiên xuống các tiện ích tầng trệt & thư giãn ban công
    if (hour >= 14 && hour < 18) {
      const r = Math.random();
      if (r < 0.48) {
        const shops = [profile.favoriteShop || 'cafe', 'laundry', 'courier', 'reception'];
        const chosen = shops[Math.floor(Math.random() * shops.length)];
        const shop = getFacilityRect(chosen);
        const iconMap = { laundry: '🫧', cafe: '☕', courier: '📦', reception: '💬' };
        const labelMap = {
          laundry: 'Xuống tiệm giặt ủi tầng trệt',
          cafe: 'Thưởng thức cà phê chiều ở tầng trệt',
          courier: 'Xuống trạm bưu kiện kiểm tra đơn hàng',
          reception: 'Đang trò chuyện tại quầy lễ tân',
        };
        return {
          floor: 0,
          x: shop.x + shop.w * (0.26 + Math.random() * 0.48),
          pose: chosen === 'cafe' ? 'sit' : 'idle',
          icon: happy ? iconMap[chosen] : '💭',
          label: labelMap[chosen],
          duration: 8 + Math.random() * 5,
        };
      }
      const spot = Math.random() < 0.5 ? 'balcony' : 'study';
      return {
        floor: room.floor,
        x: getSpotXInRoom(room, spot) + jitter * 0.3,
        pose: spot === 'study' ? 'sit' : 'idle',
        icon: spot === 'balcony' ? '🌸' : '🎵',
        label: spot === 'balcony' ? 'Hóng gió chiều ngoài ban công' : 'Đang nghe nhạc thư giãn trong phòng',
        duration: 8 + Math.random() * 5,
      };
    }

    // 18:00 - 22:00: Tối ấm áp trong căn hộ
    const eveningSpots = [
      { spot: 'kitchen', pose: 'idle', icon: '🍳', label: 'Đang nấu bữa tối thơm lừng' },
      { spot: 'bath', pose: 'idle', icon: '🛁', label: 'Đang tắm thư giãn sau một ngày dài' },
      { spot: 'study', pose: 'sit', icon: '📖', label: 'Đang đọc sách & viết nhật ký buổi tối' },
      { spot: 'balcony', pose: 'idle', icon: '✨', label: 'Ngắm phố tối ngoài ban công' },
    ];
    const pick = eveningSpots[Math.floor(Math.random() * eveningSpots.length)];
    return {
      floor: room.floor,
      x: getSpotXInRoom(room, pick.spot) + jitter * 0.25,
      pose: pick.pose,
      icon: happy ? pick.icon : '💭',
      label: pick.label,
      duration: 8 + Math.random() * 5,
    };
  }

  function buildPathQueue(actor, targetFloor, targetX) {
    const queue = [];
    if (actor.floor !== targetFloor) {
      // Đi tới thang máy trung tâm (x = 0) -> đi thang máy lên/xuống -> đi vào điểm đích
      queue.push({ x: 0, y: getFloorBaselineY(actor.floor), floor: actor.floor, elevator: false });
      queue.push({ x: 0, y: getFloorBaselineY(targetFloor), floor: targetFloor, elevator: true });
    }
    queue.push({ x: targetX, y: getFloorBaselineY(targetFloor), floor: targetFloor, elevator: false });
    return queue;
  }

  function ensureActorForRoom(room) {
    if (!room.tenantId) {
      scheduledActors.delete(room.id);
      return null;
    }
    let actor = scheduledActors.get(room.id);
    if (!actor || actor.spriteId !== room.tenantId) {
      const startX = getSpotXInRoom(room, 'study');
      const profile = PROFILE_MAP.get(room.tenantId) || RESIDENT_PROFILES[0];
      actor = {
        roomId: room.id,
        spriteId: room.tenantId,
        floor: room.floor,
        x: startX,
        y: getFloorBaselineY(room.floor),
        facingLeft: room.side === 1,
        pose: 'idle',
        icon: '✨',
        activityLabel: 'Đang dọn dẹp làm quen căn hộ',
        queue: [],
        stayTimer: 1.5 + Math.random() * 3,
        inElevator: false,
        iconPhase: Math.random() * Math.PI * 2,
      };
      // Đặt mục tiêu sinh hoạt đầu tiên theo đúng khung giờ hiện tại
      const firstGoal = pickActivityGoal(room, profile);
      actor.pendingGoal = firstGoal;
      actor.queue = buildPathQueue(actor, firstGoal.floor, firstGoal.x);
      scheduledActors.set(room.id, actor);
    }
    return actor;
  }

  function updateResidents(dt) {
    const st = global.BuildingEngine?.getState?.();
    if (!st || !Array.isArray(st.rooms)) return;

    // 1. Tiến đồng hồ khung giờ trong game
    resData.gameMinutes = (resData.gameMinutes + dt * RESIDENTS_CONFIG.gameMinutesPerRealSec) % 1440;
    clockSaveTimer += dt;
    if (clockSaveTimer >= 6) {
      clockSaveTimer = 0;
      saveResidentStorage();
    }
    updateClockPill();

    // 2. Phát hiện tầng mới xây để để trống phòng cho Chủ nhà tự tuyển ứng viên
    let buildingDirty = false;
    if (resData.knownRoomIds.length === 0) {
      // Lần đầu tiên gắn residents.js: ghi nhận các phòng sẵn có để bảo toàn cư dân cũ
      resData.knownRoomIds = st.rooms.map((r) => r.id);
      saveResidentStorage();
    } else {
      for (const room of st.rooms) {
        if (!resData.knownRoomIds.includes(room.id)) {
          resData.knownRoomIds.push(room.id);
          // Phòng mới xây ở tầng mới sẽ mở trống sẵn để người chơi tự chọn khách thuê!
          room.tenantId = null;
          room.pendingRent = 0;
          room.pendingStacks = 0;
          room.rentTimer = 0;
          buildingDirty = true;
          saveResidentStorage();
        }
      }
    }

    // 3. Đồng bộ tiền thuê & cập nhật lộ trình từng cư dân
    const activeIds = new Set();
    for (const room of st.rooms) {
      activeIds.add(room.id);

      // Phòng trống không sinh tiền thuê
      if (!room.tenantId) {
        if (room.pendingRent > 0 || room.pendingStacks > 0 || room.rentTimer > 0) {
          room.pendingRent = 0;
          room.pendingStacks = 0;
          room.rentTimer = 0;
        }
        prevRentStacks.set(room.id, 0);
        scheduledActors.delete(room.id);
        continue;
      }

      const profile = PROFILE_MAP.get(room.tenantId);
      // Cộng thưởng tiền thuê theo Mức thu nhập/giờ của cư dân mỗi khi phòng sinh 1 chu kỳ thuê mới
      const prevSt = prevRentStacks.get(room.id) ?? room.pendingStacks;
      if (room.pendingStacks > prevSt && profile) {
        const diff = room.pendingStacks - prevSt;
        const mult = isRequirementMet(profile) ? 1 : 0.65;
        const extra = Math.round((profile.rentBonusPerCycle || 0) * mult * diff);
        if (extra > 0) {
          room.pendingRent += extra;
          buildingDirty = true;
        }
      }
      prevRentStacks.set(room.id, room.pendingStacks);

      const actor = ensureActorForRoom(room);
      if (!actor || !profile) continue;

      if (actor.queue.length > 0) {
        const wp = actor.queue[0];
        const dx = wp.x - actor.x;
        const dy = wp.y - actor.y;
        const dist = Math.hypot(dx, dy);
        const speed = wp.elevator ? RESIDENTS_CONFIG.elevatorSpeed : RESIDENTS_CONFIG.walkSpeed;
        actor.inElevator = Boolean(wp.elevator);

        if (dist <= speed * dt + 1.5) {
          actor.x = wp.x;
          actor.y = wp.y;
          actor.floor = wp.floor;
          actor.queue.shift();
          if (actor.queue.length === 0 && actor.pendingGoal) {
            actor.pose = actor.pendingGoal.pose;
            actor.icon = actor.pendingGoal.icon;
            actor.activityLabel = actor.pendingGoal.label;
            actor.stayTimer = actor.pendingGoal.duration;
            actor.inElevator = false;
          }
        } else {
          actor.x += (dx / dist) * speed * dt;
          actor.y += (dy / dist) * speed * dt;
          if (Math.abs(dx) > 1.5) actor.facingLeft = dx < 0;
          actor.pose = wp.elevator ? 'idle' : 'walk';
          actor.icon = wp.elevator ? '🛗' : (actor.pendingGoal?.icon || '🚶');
        }
      } else {
        actor.stayTimer -= dt;
        if (actor.stayTimer <= 0) {
          const nextGoal = pickActivityGoal(room, profile);
          actor.pendingGoal = nextGoal;
          actor.queue = buildPathQueue(actor, nextGoal.floor, nextGoal.x);
        }
      }
    }

    // Dọn actor thừa nếu có
    for (const id of scheduledActors.keys()) {
      if (!activeIds.has(id)) scheduledActors.delete(id);
    }

    if (buildingDirty) {
      global.BuildingEngine?.save?.();
    }

    // 4. Kiểm tra nâng cấp phòng/tiện ích để tự đăng bình luận phản hồi ngay lên Bảng Tin Phố Trọ
    detectUpgradesAndReact(st);

    // 5. Định kỳ sinh bình luận đời thường mới trên Bảng Tin Phố Trọ
    feedTimer -= dt;
    if (feedTimer <= 0) {
      feedTimer = RESIDENTS_CONFIG.feedIntervalSec + Math.random() * 14;
      generateContextualPost(st, false);
    }
  }

  // ==========================================================================
  // 5. VẼ CƯ DÂN & ICON CẢM XÚC NHỎ XINH (TUYỆT ĐỐI KHÔNG VẼ CHỮ TRÊN CANVAS)
  // ==========================================================================
  let origSpriteDraw = null;

  function drawTinyEmotionIcon(ctx, x, y, iconChar, phase) {
    const bob = Math.sin(animClock * 2.8 + phase) * 2.6;
    const cy = y + bob;

    ctx.save();
    // Bong bóng tròn pastel nhỏ xinh, tuyệt đối không chứa chữ
    ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
    ctx.strokeStyle = '#5C4B43';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, cy, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chấm đuôi bong bóng nhỏ mềm
    ctx.beginPath();
    ctx.arc(x - 3, cy + 14.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chỉ vẽ đúng 1 biểu tượng icon cảm xúc ở tâm
    ctx.font = '13px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconChar || '✨', x, cy + 0.8);
    ctx.restore();
  }

  function drawVacantRoomMarker(ctx, room) {
    const r = getRoomRect(room.floor, room.side);
    const cx = r.x + r.w * 0.5;
    const cy = r.floorY - 68 + Math.sin(animClock * 2.4 + room.floor) * 2.8;

    ctx.save();
    // Khung tròn nét đứt + icon chìa khóa (không chữ lơ lửng trên Canvas)
    ctx.fillStyle = 'rgba(255, 253, 249, 0.9)';
    ctx.strokeStyle = '#9DC095';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '18px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔑', cx, cy + 1);
    ctx.restore();
  }

  function drawAllScheduledResidents(ctx) {
    const st = global.BuildingEngine?.getState?.();
    if (!st || !origSpriteDraw) return;

    // 1. Vẽ biểu tượng phòng trống (chỉ icon chìa khóa, không chữ)
    for (const room of st.rooms) {
      if (!room.tenantId) {
        drawVacantRoomMarker(ctx, room);
      }
    }

    // 2. Vẽ toàn bộ cư dân theo lịch trình (cả ở phòng T1+ lẫn đi xuống tầng trệt T0)
    for (const actor of scheduledActors.values()) {
      if (!actor.spriteId) continue;

      let frame = 'idle';
      if (actor.pose === 'walk') {
        frame = Math.floor(animClock * 5.2 + actor.iconPhase) % 2 === 0 ? 'walk1' : 'walk2';
      } else if (actor.pose === 'sit') {
        frame = 'sit';
      } else if (actor.pose === 'sleep') {
        frame = 'sleep';
      } else {
        frame = Math.floor(animClock * 1.7 + actor.iconPhase) % 2 === 0 ? 'idle' : 'idle2';
      }

      const drawY = actor.y - 8;
      origSpriteDraw(ctx, actor.spriteId, frame, actor.x, drawY, {
        scale: 0.96,
        flipX: actor.facingLeft,
      });

      // Vẽ icon cảm xúc nhỏ xinh trên đỉnh đầu (không chữ)
      if (!actor.inElevator) {
        drawTinyEmotionIcon(ctx, actor.x, drawY - 82, actor.icon, actor.iconPhase);
      }
    }
  }

  function installSpriteHook() {
    if (!global.ChibiSprites || typeof global.ChibiSprites.draw !== 'function') return;
    if (global.ChibiSprites._residentsHooked) return;

    origSpriteDraw = global.ChibiSprites.draw;
    global.ChibiSprites._residentsHooked = true;

    global.ChibiSprites.draw = function hookedDraw(ctx, charId, frame, x, y, opts) {
      // Nếu là Chủ nhà: vẽ toàn bộ cư dân có lịch trình trước, sau đó vẽ Chủ nhà lên trên
      if (charId === 'landlord') {
        drawAllScheduledResidents(ctx);
        return origSpriteDraw.call(this, ctx, charId, frame, x, y, opts);
      }
      // Bỏ qua lượt vẽ cư dân ngẫu nhiên mặc định của building.js (đồng thời chống lỗi nếu tenantId === null)
      return;
    };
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

    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function' && spriteId) {
      try {
        const sp = global.ChibiSprites.getSprite(spriteId, 'idle');
        // Cắt cận phần đầu & vai (từ 128x160) để chân dung rõ nét dễ thương
        ctx.drawImage(sp, 14, 14, 100, 100, 0, 2, c.width, c.height);
      } catch {
        /* ignore */
      }
    }
    return c;
  }

  // ==========================================================================
  // 6. HỆ THỐNG TUYỂN CHỌN ỨNG VIÊN & THANH LÝ HỢP ĐỒNG LỊCH SỰ
  // ==========================================================================
  function getOccupiedSpriteIds() {
    const st = global.BuildingEngine?.getState?.();
    if (!st) return new Set();
    return new Set(st.rooms.map((r) => r.tenantId).filter(Boolean));
  }

  function generateCandidatesForRoom(roomId, forceRefresh = false) {
    if (!forceRefresh && Array.isArray(resData.candidatePools[roomId]) && resData.candidatePools[roomId].length >= 3) {
      const valid = resData.candidatePools[roomId].filter((id) => PROFILE_MAP.has(id));
      if (valid.length >= 3) return valid;
    }

    const occupied = getOccupiedSpriteIds();
    const available = RESIDENT_PROFILES.filter((p) => !occupied.has(p.spriteId));
    const pool = available.length >= 3 ? available : [...RESIDENT_PROFILES];

    const met = pool.filter((p) => isRequirementMet(p)).sort(() => Math.random() - 0.5);
    const unmet = pool.filter((p) => !isRequirementMet(p)).sort(() => Math.random() - 0.5);

    const chosen = [];
    // Bảo đảm luôn có ít nhất 2 ứng viên đủ điều kiện tiện ích hiện tại + 1-2 ứng viên hạng cao hơn để định hướng nâng cấp
    for (const p of met.slice(0, 2)) chosen.push(p.spriteId);
    for (const p of unmet.slice(0, 2)) {
      if (chosen.length < RESIDENTS_CONFIG.candidatesPerRoom) chosen.push(p.spriteId);
    }
    for (const p of [...met.slice(2), ...unmet.slice(2)]) {
      if (chosen.length < RESIDENTS_CONFIG.candidatesPerRoom) chosen.push(p.spriteId);
    }

    resData.candidatePools[roomId] = chosen;
    saveResidentStorage();
    return chosen;
  }

  function hireCandidateForRoom(roomId, spriteId) {
    const st = global.BuildingEngine?.getState?.();
    const room = st?.rooms?.find((r) => r.id === roomId);
    const profile = PROFILE_MAP.get(spriteId);
    if (!room || !profile) return;

    if (!isRequirementMet(profile)) {
      global.CozyBridge?.toast(
        `${profile.name} cần ${profile.requiredFacility.label} ở tầng trệt trước khi dọn vào.`,
        'peach'
      );
      return;
    }

    room.tenantId = spriteId;
    room.rentTimer = 4;
    room.pendingRent = Math.max(room.pendingRent, 10);
    room.pendingStacks = Math.max(room.pendingStacks, 1);
    prevRentStacks.set(room.id, room.pendingStacks);
    global.BuildingEngine?.save?.();

    delete resData.candidatePools[roomId];
    resData.moveInMap[roomId] = Date.now();
    saveResidentStorage();

    ensureActorForRoom(room);
    closeCandidatesModal();

    // Cộng nhẹ tim hài lòng chào đón cư dân mới & cập nhật thu nhập ngoại tuyến
    const bridge = global.CozyBridge?.getState?.();
    if (bridge) {
      global.CozyBridge.updateState({ hearts: bridge.hearts + 3 });
    }
    syncResidentIncomeToOfflineRate();

    // Đăng bài chào hàng xóm lên Bảng Tin Phố Trọ
    publishFeedPost({
      spriteId: profile.spriteId,
      roomId: room.id,
      mood: 'praise',
      text: `Chào cả khu trọ nha! Mình là ${profile.name} (${profile.job}), vừa nhận chìa khóa ${room.id}. Mong được làm hàng xóm vui vẻ cùng mọi người! 🏡✨`,
    });

    global.CozyBridge?.toast(`Chào đón ${profile.name} chuyển vào ${room.id} (+3♥)!`, 'sage');
    global.BuildingEngine?.openInspector?.({ type: 'room', id: room.id });
  }

  function evictResidentPolitely(roomId) {
    const st = global.BuildingEngine?.getState?.();
    const room = st?.rooms?.find((r) => r.id === roomId);
    if (!room || !room.tenantId) return;

    const oldProfile = PROFILE_MAP.get(room.tenantId);
    const oldName = oldProfile ? oldProfile.name : 'Cư dân';

    if (oldProfile) {
      publishFeedPost({
        spriteId: oldProfile.spriteId,
        roomId: room.id,
        mood: 'life',
        text: `Cảm ơn chủ nhà đã hỗ trợ thanh lý hợp đồng ${room.id} thật nhẹ nhàng. Chúc khu trọ ngày càng đông vui và sớm đón hàng xóm mới nhé! 💐`,
      });
    }

    room.tenantId = null;
    room.pendingRent = 0;
    room.pendingStacks = 0;
    room.rentTimer = 0;
    prevRentStacks.set(room.id, 0);
    scheduledActors.delete(room.id);
    delete resData.moveInMap[roomId];
    global.BuildingEngine?.save?.();
    saveResidentStorage();
    syncResidentIncomeToOfflineRate();

    global.CozyBridge?.toast(`Đã thanh lý hợp đồng lịch sự với ${oldName}. Phòng ${room.id} đã sẵn sàng đón khách mới!`, '');
    // Mở ngay bảng Hồ Sơ Ứng Viên để chủ nhà chọn khách hạng cao hơn
    openCandidatesModal(room.id, true);
  }

  function syncResidentIncomeToOfflineRate() {
    const st = global.BuildingEngine?.getState?.();
    if (!st || !global.CozyBridge) return;
    let perMin = 0;
    for (const f of global.BUILDING_CONFIG?.facilities || []) {
      const lv = Math.min(f.maxLevel, Math.max(1, st.facilities[f.id]?.level || 1));
      perMin += f.passiveCoinsPerMin[lv - 1] || 0;
    }
    for (const room of st.rooms) {
      if (!room.tenantId) continue;
      const profile = PROFILE_MAP.get(room.tenantId);
      const baseCycle = global.BuildingEngine.getRoomRentPerCycle(room);
      const bonus = profile ? profile.rentBonusPerCycle : 0;
      const cyclesPerMin = 60 / (global.BUILDING_CONFIG?.economy?.rentCycleSeconds || 22);
      perMin += (baseCycle + bonus) * cyclesPerMin * 0.45;
    }
    global.CozyBridge.setCoinsPerMinute(Math.max(4, Math.round(perMin)));
  }

  // ==========================================================================
  // 7. BẢNG TIN PHỐ TRỌ — TỰ ĐỘNG SINH BÌNH LUẬN HÀI HƯỚC TỪ TRẠNG THÁI THẬT
  // ==========================================================================
  function takeBuildingSnapshot(st) {
    const snap = { facilities: {}, rooms: {} };
    for (const [id, f] of Object.entries(st.facilities || {})) {
      snap.facilities[id] = f.level || 1;
    }
    for (const r of st.rooms || []) {
      snap.rooms[r.id] = { ...(r.furniture || {}) };
    }
    return snap;
  }

  function detectUpgradesAndReact(st) {
    const cur = takeBuildingSnapshot(st);
    if (!lastBuildingSnapshot) {
      lastBuildingSnapshot = cur;
      return;
    }

    const occupiedRooms = st.rooms.filter((r) => Boolean(r.tenantId));
    if (!occupiedRooms.length) {
      lastBuildingSnapshot = cur;
      return;
    }

    // 1. Kiểm tra nâng cấp tiện ích T0
    for (const [facId, lv] of Object.entries(cur.facilities)) {
      const oldLv = lastBuildingSnapshot.facilities[facId] || 1;
      if (lv > oldLv) {
        const speakerRoom = occupiedRooms[Math.floor(Math.random() * occupiedRooms.length)];
        const reactions = {
          laundry: `Ôi trời ơi Tiệm Giặt Ủi vừa lên Lv.${lv}! Hết cảnh ôm giỏ đồ đứng nhìn nhau cười trừ rồi, máy quay êm ru luôn! 🫧✨`,
          cafe: `Quán Cà Phê tầng trệt vừa nâng lên Lv.${lv}, mùi bánh croissant nướng bay lên tận ${speakerRoom.id} làm bụng kêu réo cả chiều! ☕🥐`,
          reception: `Quầy Lễ Tân lên Lv.${lv} trông xịn như boutique hotel vậy, bước vào sảnh mà cứ ngỡ đi nghỉ dưỡng! 🛎️💐`,
          courier: `Trạm Chuyển Phát lên Lv.${lv} rồi, kệ bưu kiện thẳng tắp nhìn đã con mắt. Chuẩn bị săn sale tiếp thôi! 📦😆`,
        };
        publishFeedPost({
          spriteId: speakerRoom.tenantId,
          roomId: speakerRoom.id,
          mood: 'praise',
          text: reactions[facId] || `Tiện ích tầng trệt vừa nâng cấp lên Lv.${lv}, sống ở khu này đúng là sướng thật!`,
        });
      }
    }

    // 2. Kiểm tra nâng cấp nội thất phòng
    for (const room of occupiedRooms) {
      const oldFurn = lastBuildingSnapshot.rooms[room.id];
      if (!oldFurn) continue;
      for (const [fKey, lv] of Object.entries(room.furniture || {})) {
        if (lv > (oldFurn[fKey] || 1)) {
          const furnReactions = {
            bed: lv === 3
              ? `Cứu tôi với, giường màn canopy Lv.3 ở ${room.id} êm quá mức quy định, sáng nay tắt báo thức 3 lần rồi! 🛏️💤`
              : `Giường gỗ pastel mới ở ${room.id} nằm êm ru, hết đau lưng hẳn. Chấm chủ nhà 10 điểm! 🛏️✨`,
            balcony: lv === 3
              ? `Ban công ${room.id} giờ có cả vườn hoa, ghế mây lẫn đèn dây lung linh. Chiều nay chụp 50 tấm ảnh sống ảo luôn! 🪴🌸`
              : `Chủ nhà mới sắm thêm hoa cho ban công ${room.id}, sáng mở cửa hít thở thấy yêu đời hẳn! 🌿`,
            bath: lv === 3
              ? `Bồn tắm bọt Lv.3 còn có cả chú vịt vàng nhỏ xinh! Ngâm mình 45 phút mà vẫn chưa muốn bước ra! 🛁🐥`
              : `Phòng tắm ${room.id} có bồn sứ tròn mới tinh, đi làm về ngâm nước ấm hết mệt liền! 🛁`,
            study: lv === 3
              ? `Tủ sách cao chạm trần + bảng ghim ở ${room.id} quá đỉnh! Ngồi vào bàn tự dưng có động lực học thêm 20 từ tiếng Anh! 📚✨`
              : `Bàn học mới có đèn cổ ngỗng ấm áp quá, tối nay cày hết đống thẻ từ vựng thôi! 💡📖`,
            kitchen: lv === 3
              ? `Bếp ${room.id} có hẳn lò nướng mới, tối nay thử nướng bánh thơm lừng mời cả tầng sang ăn ké nha! 🍳🥧`
              : `Góc bếp mới gọn gàng sạch bóng, nấu tô mì trứng cũng thấy ngon như nhà hàng 5 sao! 🍜`,
          };
          publishFeedPost({
            spriteId: room.tenantId,
            roomId: room.id,
            mood: 'praise',
            text: furnReactions[fKey] || `Phòng ${room.id} vừa được nâng cấp nội thất mới tinh, mê quá chủ nhà ơi! ✨`,
          });
        }
      }
    }

    lastBuildingSnapshot = cur;
  }

  function generateContextualPost(st, forceToast = false) {
    const occupied = (st?.rooms || []).filter((r) => Boolean(r.tenantId));
    if (!occupied.length) return null;

    const candidates = [];
    const laundryLv = st.facilities?.laundry?.level || 1;
    const cafeLv = st.facilities?.cafe?.level || 1;
    const courierLv = st.facilities?.courier?.level || 1;
    const receptionLv = st.facilities?.reception?.level || 1;
    const parcelCount = (st.parcels || []).length;

    // 1. Bình luận theo tình trạng thật của Tầng Trệt (T0)
    if (laundryLv === 1 && occupied.length >= 2) {
      candidates.push({
        mood: 'feedback',
        text: 'Tiệm giặt ủi có đúng 1 cái máy, cả khu ôm chậu đồ đứng xếp hàng nhìn nhau mà thương 😂 Chủ nhà nâng cấp Tiệm Giặt Ủi nhé!',
      });
    } else if (laundryLv >= 2) {
      candidates.push({
        mood: 'praise',
        text: `Tiệm giặt ủi Lv.${laundryLv} rộng rãi hẳn, bỏ đồ vào quay vèo cái thơm phức mùi nắng sớm! 🫧`,
      });
    }

    if (cafeLv === 1) {
      candidates.push({
        mood: 'feedback',
        text: 'Quán cà phê tầng trệt pha ngon nhưng hơi ít bánh ngọt quá, mong chủ nhà sớm mở rộng thêm tủ bánh nha ☕🥐',
      });
    } else {
      candidates.push({
        mood: 'praise',
        text: `Sáng nào cũng phải làm 1 ly cà phê + bánh croissant ở tầng trệt mới tỉnh ngủ nổi. Quán Lv.${cafeLv} đỉnh thật sự! ☕✨`,
      });
    }

    if (parcelCount >= 2) {
      candidates.push({
        mood: 'feedback',
        text: `Trạm chuyển phát đang chất ${parcelCount} kiện hàng kìa chủ nhà ơi, xuống chạm thu kẻo shipper gọi cháy máy mất! 📦😅`,
      });
    } else if (courierLv >= 2) {
      candidates.push({
        mood: 'praise',
        text: 'Nhận bưu kiện ở tầng trệt nhanh như chớp, đặt sách hôm trước hôm sau đã thấy ngay ngắn trên kệ rồi! 📦',
      });
    }

    if (receptionLv >= 2) {
      candidates.push({
        mood: 'praise',
        text: 'Sảnh lễ tân có ghế chờ pastel êm ru, hôm qua bạn tới chơi cứ khen khu trọ này xinh như phim! 🛎️💛',
      });
    }

    // 2. Bình luận theo tình trạng thật của từng phòng cụ thể
    const room = occupied[Math.floor(Math.random() * occupied.length)];
    const profile = PROFILE_MAP.get(room.tenantId);
    const furn = room.furniture || {};

    if ((furn.bed || 1) >= 2) {
      candidates.push({
        room,
        mood: 'praise',
        text: (furn.bed || 1) === 3
          ? `Ngủ trên chiếc giường canopy ở ${room.id} đúng kiểu công chúa ngủ trong rừng, êm không muốn dậy đi làm luôn! 🛏️`
          : `Giường mới ở ${room.id} êm ghê, tối qua đặt lưng xuống 3 phút là ngủ thẳng tới sáng! 💤`,
      });
    } else {
      candidates.push({
        room,
        mood: 'feedback',
        text: `Đệm ở ${room.id} hơi mỏng nhẹ, lăn một vòng là chạm sàn gỗ mát lạnh 😅 Chủ nhà rảnh nâng cấp giường giúp mình nha!`,
      });
    }

    if ((furn.balcony || 1) >= 2) {
      candidates.push({
        room,
        mood: 'praise',
        text: `Ban công ${room.id} nhiều hoa quá trời, chiều nào cũng bưng ly trà ra ngắm mây trôi chill hết sảy! 🪴🌸`,
      });
    }

    if ((furn.study || 1) >= 2) {
      candidates.push({
        room,
        mood: 'praise',
        text: `Góc bàn học ở ${room.id} sáng sủa gọn gàng, thấy chủ nhà chăm ôn từ vựng nên mình cũng có động lực đọc sách theo! 📚`,
      });
    }

    if ((furn.bath || 1) === 3) {
      candidates.push({
        room,
        mood: 'praise',
        text: `Xin phép chấm 100/10 cho chú vịt vàng trong bồn tắm bọt phòng ${room.id}, tắm xong hết sạch stress! 🛁🐥`,
      });
    }

    if ((furn.kitchen || 1) >= 2) {
      candidates.push({
        room,
        mood: 'life',
        text: `Tối nay trổ tài nấu súp ở góc bếp mới phòng ${room.id}, hàng xóm kế bên ngửi mùi có thấy đói bụng không nào? 🍲😆`,
      });
    }

    // Nếu tiện ích yêu cầu của cư dân chưa đạt -> nhắc khéo dễ thương
    if (profile && !isRequirementMet(profile)) {
      candidates.push({
        room,
        mood: 'feedback',
        text: `Mình rất thích ${room.id}, nhưng ước gì tầng trệt sớm nâng ${profile.requiredFacility.label} thì cuộc sống hoàn hảo 100% luôn! 💭`,
      });
    }

    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (!picked) return null;

    const speakerRoom = picked.room || room;
    // Tránh trùng lặp y hệt bài đăng gần nhất
    const latestText = resData.feedPosts[0]?.text;
    if (latestText === picked.text && candidates.length > 1) {
      const alt = candidates.find((c) => c.text !== latestText) || picked;
      return publishFeedPost({
        spriteId: (alt.room || room).tenantId,
        roomId: (alt.room || room).id,
        mood: alt.mood,
        text: alt.text,
      }, forceToast);
    }

    return publishFeedPost({
      spriteId: speakerRoom.tenantId,
      roomId: speakerRoom.id,
      mood: picked.mood,
      text: picked.text,
    }, forceToast);
  }

  function publishFeedPost({ spriteId, roomId, mood = 'life', text }, showMiniToast = false) {
    const profile = PROFILE_MAP.get(spriteId);
    const post = {
      id: `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      spriteId,
      name: profile ? profile.name : 'Cư dân',
      handle: profile ? profile.handle : '@cudan',
      job: profile ? profile.job : 'Cư dân khu trọ',
      roomId,
      mood, // 'praise' | 'feedback' | 'life'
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
  // 8. GIAO DIỆN ĐỒNG BỘ COZY PASTEL (TỰ TIÊM CSS & MODAL)
  // ==========================================================================
  let currentCandidateRoomId = null;
  let currentFeedFilter = 'all';
  let lastAutoOpenedVacantRoom = null;

  function injectUIAndStyles() {
    if (document.getElementById('residentsDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'residentsDynamicStyles';
    style.textContent = `
      /* Thanh nhỏ gọn bên trái dưới HUD top: Đồng hồ khung giờ + Nút Bảng Tin Phố Trọ */
      .res-top-bar {
        position: fixed;
        top: 58px;
        left: 18px;
        z-index: 22;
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
      .res-clock-period {
        color: #8B776D;
        font-weight: 700;
      }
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
      .res-feed-btn:hover {
        background: #FBEFEF;
        transform: translateY(-1px);
      }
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
      .res-unread-badge.is-zero {
        display: none;
      }

      /* Khối Hồ Sơ Cư Dân tiêm vào thẻ Inspector của building.js */
      .res-tenant-box {
        margin: 0 0 12px;
        padding: 11px 12px;
        border-radius: 15px;
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.22);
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
      .res-tier-tag.t2 { background: #EBF4E8; }
      .res-tier-tag.t3 { background: #FAF0CE; }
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
      .res-req-pill {
        display: inline-block;
        margin-top: 7px;
        font-size: 11.5px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(92, 75, 67, 0.2);
      }
      .res-req-pill.ok { background: #EBF4E8; color: #4A6F43; }
      .res-req-pill.warn { background: #FBEFEF; color: #9C5A5A; }

      .res-evict-btn {
        margin-top: 9px;
        width: 100%;
        padding: 7px 10px;
        border-radius: 11px;
        border: 1.5px dashed rgba(92, 75, 67, 0.45);
        background: #FFFDF9;
        color: #7D5852;
        font: 700 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .res-evict-btn:hover {
        background: #FBEFEF;
        border-color: #5C4B43;
      }
      .res-evict-confirm {
        margin-top: 8px;
        padding: 9px 10px;
        border-radius: 11px;
        background: #FBEFEF;
        border: 1.5px solid #5C4B43;
        font-size: 12px;
        line-height: 1.45;
      }
      .res-evict-confirm-btns {
        display: flex;
        gap: 7px;
        margin-top: 8px;
        justify-content: flex-end;
      }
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
      .res-mini-btn.sage { background: #9DC095; }

      .res-vacant-box {
        text-align: center;
        padding: 13px 12px;
        background: #EBF4E8;
        border: 1.5px dashed #5C4B43;
        border-radius: 14px;
        margin-bottom: 12px;
      }
      .res-vacant-box p {
        margin: 0 0 9px;
        font-size: 12.5px;
        color: #5C4B43;
      }

      /* Modal Hồ Sơ Ứng Viên & Modal Bảng Tin Phố Trọ */
      .res-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 46;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(92, 75, 67, 0.25);
        backdrop-filter: blur(4px);
      }
      .res-modal-backdrop[hidden] {
        display: none;
      }
      .res-modal-card {
        width: min(680px, 100%);
        max-height: min(86vh, 700px);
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
      .res-modal-head h2 {
        margin: 0;
        font-size: 19px;
        font-weight: 800;
      }
      .res-modal-sub {
        margin: 3px 0 0;
        font-size: 12.5px;
        color: #8B776D;
      }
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
        gap: 9px;
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.24);
        border-radius: 16px;
        padding: 13px;
        transition: border-color 0.15s ease, transform 0.12s ease;
      }
      .res-cand-card:hover {
        border-color: #5C4B43;
        transform: translateY(-1px);
      }
      .res-cand-bio {
        margin: 0;
        font-size: 12px;
        line-height: 1.45;
        color: #6F5D54;
      }
      .res-cand-stats {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .res-cand-foot {
        display: flex;
        justify-content: flex-end;
      }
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
      .res-hire-btn:hover:not(:disabled) {
        background: #7FA777;
        color: #FFFDF9;
      }
      .res-hire-btn:disabled {
        background: #EAE2D7;
        color: #8B776D;
        border-color: rgba(92, 75, 67, 0.28);
        cursor: not-allowed;
      }
      .res-modal-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
        flex-wrap: wrap;
      }
      .res-filter-pills {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .res-pill {
        border: 1.5px solid rgba(92, 75, 67, 0.24);
        background: #FAF6F0;
        color: #5C4B43;
        border-radius: 999px;
        padding: 5px 12px;
        font: 700 12px/1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-pill.active {
        background: #EBF4E8;
        border-color: #5C4B43;
      }

      /* Bảng Tin Phố Trọ (Social Feed) */
      .res-feed-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        overflow-y: auto;
        padding-right: 4px;
      }
      .res-post-card {
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.18);
        border-radius: 16px;
        padding: 13px 14px;
        display: flex;
        gap: 11px;
      }
      .res-post-body {
        flex: 1;
        min-width: 0;
      }
      .res-post-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .res-post-author {
        font-size: 13.5px;
        font-weight: 800;
      }
      .res-post-handle {
        font-size: 11.5px;
        font-weight: 600;
        color: #8B776D;
        margin-left: 5px;
      }
      .res-post-time {
        font-size: 11px;
        color: #8B776D;
      }
      .res-post-text {
        margin: 6px 0 9px;
        font-size: 13.5px;
        line-height: 1.5;
        color: #5C4B43;
      }
      .res-post-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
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
      .res-like-btn.liked {
        background: #FBEFEF;
        border-color: #5C4B43;
        color: #B95D5D;
      }

      @media (max-width: 640px) {
        .res-top-bar { top: 52px; left: 10px; gap: 6px; }
        .res-cand-grid { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);

    // 1. Thanh đồng hồ khung giờ + nút mở Bảng Tin Phố Trọ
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

    // 2. Modal Hồ Sơ Ứng Viên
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
            <h2 id="resCandTitle">Hồ Sơ Ứng Viên · Phòng trống</h2>
            <p class="res-modal-sub" id="resCandSub">Chọn khách thuê có mức thu nhập và yêu cầu phù hợp với tiện ích tầng trệt hiện có.</p>
          </div>
          <button class="icon-close" id="btnCloseCandModal" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="res-modal-toolbar">
          <div id="resCandFacSummary" class="res-filter-pills"></div>
          <button class="btn-soft" id="btnRefreshCandidates" type="button" style="padding:6px 12px;font-size:12.5px;">
            ↻ Đổi nhóm ứng viên
          </button>
        </div>
        <div class="res-cand-grid" id="resCandGrid"></div>
      </div>
    `;
    document.body.appendChild(candModal);

    // 3. Modal Bảng Tin Phố Trọ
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
            <p class="res-modal-sub">Nhịp sống đời thường & đánh giá thật từ các cư dân trong tòa nhà.</p>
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

    // Gắn sự kiện Modal
    document.getElementById('btnOpenFeed')?.addEventListener('click', openFeedModal);
    document.getElementById('btnCloseFeedModal')?.addEventListener('click', closeFeedModal);
    document.getElementById('btnCloseCandModal')?.addEventListener('click', closeCandidatesModal);

    document.getElementById('btnRefreshCandidates')?.addEventListener('click', () => {
      if (!currentCandidateRoomId) return;
      generateCandidatesForRoom(currentCandidateRoomId, true);
      renderCandidatesModal();
    });

    document.getElementById('btnNewFeedPost')?.addEventListener('click', () => {
      const st = global.BuildingEngine?.getState?.();
      const post = generateContextualPost(st, false);
      if (!post) {
        global.CozyBridge?.toast('Cần ít nhất 1 cư dân đang sinh sống để có tin mới.', '');
      }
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
  function openCandidatesModal(roomId, forceRefresh = false) {
    currentCandidateRoomId = roomId;
    generateCandidatesForRoom(roomId, forceRefresh);
    renderCandidatesModal();
    const modal = document.getElementById('resCandidateModal');
    if (modal) modal.hidden = false;
  }

  function closeCandidatesModal() {
    const modal = document.getElementById('resCandidateModal');
    if (modal) modal.hidden = true;
    currentCandidateRoomId = null;
  }

  function renderCandidatesModal() {
    const roomId = currentCandidateRoomId;
    if (!roomId) return;

    const titleEl = document.getElementById('resCandTitle');
    const facSumEl = document.getElementById('resCandFacSummary');
    const gridEl = document.getElementById('resCandGrid');
    if (!gridEl) return;

    if (titleEl) titleEl.textContent = `🔑 Hồ Sơ Ứng Viên · Phòng ${roomId}`;

    // Hiển thị nhanh cấp độ 4 tiện ích Tầng Trệt hiện có để người chơi dễ đối chiếu
    if (facSumEl) {
      const facs = global.BUILDING_CONFIG?.facilities || [];
      facSumEl.innerHTML = facs
        .map((f) => `<span class="bld-chip">${f.icon} ${f.shortName} Lv.${getFacilityLevel(f.id)}</span>`)
        .join('');
    }

    const candIds = generateCandidatesForRoom(roomId, false);
    gridEl.innerHTML = '';

    candIds.forEach((spriteId) => {
      const p = PROFILE_MAP.get(spriteId);
      if (!p) return;
      const met = isRequirementMet(p);
      const curLv = getFacilityLevel(p.requiredFacility.id);

      const card = document.createElement('article');
      card.className = 'res-cand-card';

      const top = document.createElement('div');
      top.className = 'res-tenant-top';
      top.appendChild(renderAvatarCanvas(p.spriteId, 48));

      const meta = document.createElement('div');
      meta.innerHTML = `
        <div class="res-tenant-name">
          <span>${p.name}</span>
          <span class="res-tier-tag t${p.tier}">Hạng ${p.tier} · ${p.tierLabel}</span>
        </div>
        <div class="res-tenant-sub">${p.job}</div>
      `;
      top.appendChild(meta);

      const stats = document.createElement('div');
      stats.className = 'res-cand-stats';
      stats.innerHTML = `
        <span class="bld-chip butter">Thu nhập: ${p.incomePerHour} xu/giờ</span>
        <span class="bld-chip sage">+${p.rentBonusPerCycle} xu/lượt thuê</span>
      `;

      const bio = document.createElement('p');
      bio.className = 'res-cand-bio';
      bio.textContent = p.bio;

      const req = document.createElement('div');
      req.innerHTML = `
        <span class="res-req-pill ${met ? 'ok' : 'warn'}">
          ${met ? '✓ Đạt yêu cầu:' : '✕ Cần nâng:'} ${p.requiredFacility.label}${met ? '' : ` (hiện Lv.${curLv})`}
        </span>
      `;

      const foot = document.createElement('div');
      foot.className = 'res-cand-foot';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'res-hire-btn';
      btn.disabled = !met;
      btn.textContent = met ? `Ký hợp đồng cho ${p.name}` : `Cần nâng ${getFacilityNameVi(p.requiredFacility.id)}`;
      btn.addEventListener('click', () => hireCandidateForRoom(roomId, p.spriteId));
      foot.appendChild(btn);

      card.append(top, stats, bio, req, foot);
      gridEl.appendChild(card);
    });
  }

  function openFeedModal() {
    const modal = document.getElementById('resFeedModal');
    if (!modal) return;
    resData.unreadCount = 0;
    saveResidentStorage();
    updateFeedBadge();

    // Nếu bảng tin chưa có bài nào, sinh ngay 2 bài mở màn từ trạng thái thật
    const st = global.BuildingEngine?.getState?.();
    if (resData.feedPosts.length === 0 && st) {
      generateContextualPost(st, false);
      generateContextualPost(st, false);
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

    const posts = resData.feedPosts.filter((p) => {
      if (currentFeedFilter === 'all') return true;
      return p.mood === currentFeedFilter;
    });

    if (!posts.length) {
      listEl.innerHTML = `<div class="res-modal-sub" style="text-align:center;padding:26px 0;">Chưa có bài đăng nào ở mục này. Bấm "Nghe ngóng tin mới" nhé!</div>`;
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
  // 10. TỰ ĐỘNG GẮN HỒ SƠ CƯ DÂN / ỨNG VIÊN VÀO INSPECTOR CỦA BUILDING.JS
  // ==========================================================================
  function enhanceBuildingInspector() {
    const insp = document.getElementById('bldInspector');
    if (!insp || insp.hidden) {
      lastAutoOpenedVacantRoom = null;
      return;
    }

    // Tránh chèn trùng khi MutationObserver tự kích hoạt lại
    if (insp.querySelector('[data-res-enhanced="1"]')) return;

    const titleEl = insp.querySelector('.bld-insp-title');
    if (!titleEl) return;
    const match = titleEl.textContent.match(/P\.\d+/);
    if (!match) return;

    const roomId = match[0];
    const st = global.BuildingEngine?.getState?.();
    const room = st?.rooms?.find((r) => r.id === roomId);
    if (!room) return;

    const summaryBar = insp.querySelector('.bld-summary-bar');
    const anchorEl = summaryBar || titleEl.parentElement;

    // TRƯỜNG HỢP A: PHÒNG TRỐNG -> MỞ HỒ SƠ ỨNG VIÊN
    if (!room.tenantId) {
      titleEl.textContent = `Phòng ${room.id} · Đang trống`;

      const box = document.createElement('div');
      box.className = 'res-vacant-box';
      box.dataset.resEnhanced = '1';
      box.innerHTML = `
        <p><strong>Phòng ${room.id}</strong> hiện chưa có người thuê. Hãy chọn ứng viên phù hợp với tiện ích tầng trệt!</p>
        <button class="res-hire-btn" type="button">🔑 Mở Hồ Sơ Ứng Viên (4 khách)</button>
      `;
      box.querySelector('button')?.addEventListener('click', () => openCandidatesModal(room.id, false));
      anchorEl?.insertAdjacentElement('afterend', box);

      // Tự động mở bảng Hồ Sơ Ứng Viên khi người chơi vừa bấm vào phòng trống
      if (lastAutoOpenedVacantRoom !== room.id) {
        lastAutoOpenedVacantRoom = room.id;
        openCandidatesModal(room.id, false);
      }
      return;
    }

    // TRƯỜNG HỢP B: PHÒNG ĐANG CÓ CƯ DÂN -> HIỆN HỒ SƠ + NÚT MỜI RỜI ĐI LỊCH SỰ
    lastAutoOpenedVacantRoom = null;
    const profile = PROFILE_MAP.get(room.tenantId);
    if (!profile) return;

    titleEl.textContent = `Phòng ${room.id} · ${profile.name}`;
    const met = isRequirementMet(profile);
    const actor = scheduledActors.get(room.id);

    const card = document.createElement('div');
    card.className = 'res-tenant-box';
    card.dataset.resEnhanced = '1';

    const top = document.createElement('div');
    top.className = 'res-tenant-top';
    top.appendChild(renderAvatarCanvas(profile.spriteId, 44));

    const info = document.createElement('div');
    info.innerHTML = `
      <div class="res-tenant-name">
        <span>${profile.name}</span>
        <span class="res-tier-tag t${profile.tier}">Hạng ${profile.tier}</span>
      </div>
      <div class="res-tenant-sub">${profile.job} · ${profile.incomePerHour} xu/giờ</div>
    `;
    top.appendChild(info);

    const act = document.createElement('div');
    act.className = 'res-tenant-activity';
    act.textContent = `${actor?.icon || '✨'} ${actor?.activityLabel || 'Đang thư giãn trong khu trọ'}`;

    const req = document.createElement('div');
    req.innerHTML = `
      <span class="res-req-pill ${met ? 'ok' : 'warn'}">
        ${met ? '✓ Hài lòng:' : '⚠ Mong muốn:'} ${profile.requiredFacility.label}
      </span>
    `;

    const evictWrap = document.createElement('div');
    const evictBtn = document.createElement('button');
    evictBtn.type = 'button';
    evictBtn.className = 'res-evict-btn';
    evictBtn.textContent = 'Mời rời đi lịch sự (Thanh lý hợp đồng)';

    evictBtn.addEventListener('click', () => {
      evictWrap.innerHTML = `
        <div class="res-evict-confirm">
          Gửi lời cảm ơn và thanh lý hợp đồng với <strong>${profile.name}</strong> để nhường ${room.id} cho khách thuê hạng cao hơn?
          <div class="res-evict-confirm-btns">
            <button class="res-mini-btn" data-act="cancel" type="button">Giữ lại</button>
            <button class="res-mini-btn danger" data-act="ok" type="button">Xác nhận thanh lý</button>
          </div>
        </div>
      `;
      evictWrap.querySelector('[data-act="cancel"]')?.addEventListener('click', () => {
        evictWrap.innerHTML = '';
        evictWrap.appendChild(evictBtn);
      });
      evictWrap.querySelector('[data-act="ok"]')?.addEventListener('click', () => {
        evictResidentPolitely(room.id);
      });
    });

    evictWrap.appendChild(evictBtn);
    card.append(top, act, req, evictWrap);
    anchorEl?.insertAdjacentElement('afterend', card);
  }

  function observeBuildingInspector() {
    const insp = document.getElementById('bldInspector');
    if (!insp) return;
    const observer = new MutationObserver(() => {
      enhanceBuildingInspector();
    });
    observer.observe(insp, { childList: true, attributes: true, attributeFilter: ['hidden'] });
  }

  // Bảo đảm CozyBridge.isAnyModalOpen nhận diện thêm 2 modal mới để khóa phím di chuyển khi đang xem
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
  // 11. VÒNG LẶP CẬP NHẬT ĐỘC LẬP & KHỞI TẠO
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
    installSpriteHook();
    injectUIAndStyles();
    hookModalOpenCheck();
    updateClockPill();
    updateFeedBadge();

    // Đợi building.js dựng xong #bldInspector (nếu gọi cùng DOMContentLoaded)
    const waitAndBind = (attempts = 0) => {
      if (document.getElementById('bldInspector') && global.BuildingEngine) {
        observeBuildingInspector();
        const st = global.BuildingEngine.getState();
        lastBuildingSnapshot = takeBuildingSnapshot(st);
        syncResidentIncomeToOfflineRate();
        if (resData.feedPosts.length === 0) {
          generateContextualPost(st, false);
        }
      } else if (attempts < 40) {
        setTimeout(() => waitAndBind(attempts + 1), 60);
      }
    };
    waitAndBind();

    requestAnimationFrame(residentLoop);
  }

  // Gắn hook sprite ngay lập tức trước khung hình đầu tiên của building.js
  installSpriteHook();

  // Xuất API sạch ra global
  global.RESIDENT_PROFILES = RESIDENT_PROFILES;
  global.ResidentsEngine = {
    PROFILES: RESIDENT_PROFILES,
    CONFIG: RESIDENTS_CONFIG,
    getProfile: (id) => PROFILE_MAP.get(id) || null,
    getTimeInfo,
    getActors: () => scheduledActors,
    openCandidatesModal,
    closeCandidatesModal,
    openFeedModal,
    closeFeedModal,
    evictResidentPolitely,
    generatePostNow: () => generateContextualPost(global.BuildingEngine?.getState?.(), true),
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResidents);
  } else {
    initResidents();
  }
})(window);
