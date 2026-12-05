/**
 * ============================================================================
 * COZY APARTMENT — 2.5D ISOMETRIC COZY TOWN ENGINE (building.js)
 * ============================================================================
 * Phiên bản nâng cấp trải nghiệm Happy Citizens:
 *  1. Camera Zoom Cận Cảnh (enterHouseFocus / exitHouseFocus):
 *     - Khi click vào một ngôi nhà (S. Villa A, S. Villa B...), camera tự động
 *       zoom mượt sát vào ngôi nhà và đẩy ngôi nhà lên nửa trên màn hình để
 *       nhường nửa dưới cho bảng quản lý 2 tab (Tòa nhà / Cư dân).
 *  2. Sàn nhà 2.5D chia rõ khu vực chức năng (sàn gỗ phòng ngủ/sinh hoạt +
 *     góc gạch pastel phòng tắm) và tường hậu cắt mở thoáng rộng để nhìn rõ
 *     trọn vẹn 10 vị trí nội thất độc lập.
 *  3. Cư dân bên trong nhà sinh hoạt sống động liên tục (kể cả khi đang xem
 *     cận cảnh): nằm ngủ có chữ zZ bay lên, ngồi bấm điện thoại phát sáng,
 *     ngâm bồn tắm gỗ đầy bọt trắng bồng bềnh, ngồi ăn tại bàn.
 *  4. Hiệu ứng xây nhà mới trên ô đất trống:
 *     - Ô đất có thể mở khóa hiện dấu `+` màu trắng sáng nổi bật có hào quang.
 *     - Khi bấm xây mới, vẽ đám mây bụi trắng bồng bềnh thi công + đồng hồ
 *       đếm ngược nhỏ (hoặc giải nhanh 2 từ vựng hoàn thành tức thì) rồi bung
 *       ra ngôi nhà mới với hiệu ứng nhún nảy.
 *
 * Bảo toàn 100% khóa localStorage và tương thích đầy đủ với srs.js, sprites.js,
 * town-map.js, upgrades.js, residents.js và events.js.
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH THỊ TRẤN 2.5D COZY CEL-SHADED (BUILDING_CONFIG)
  // ==========================================================================
  const BUILDING_CONFIG = {
    storageKey: 'cozy_apt_building_v1',

    iso: {
      tileW: 92,
      tileH: 46,
      mapCols: 22, // gx: 0 .. 22
      mapRows: 17, // gy: 0 .. 17
    },

    palette: {
      skyBg: '#DCE9CF',
      grass: '#B5DC9A',
      grassLight: '#C6E7AE',
      grassShade: '#9AC57E',
      walkway: '#F4E9CC',
      walkwayBorder: '#DFCFA8',
      road: '#858D9B',
      roadShade: '#747C8A',
      curbTop: '#E5E8EE',
      curbFront: '#D8DBE2',
      curbSide: '#BFC4CE',
      roadMark: '#F4F5F7',
      outline: '#5C4B43',
      shadow: 'rgba(62, 54, 72, 0.16)',

      // Kiến trúc nhà trọ mái đỏ san hô pastel
      roofLight: '#E86A6A',
      roofDark: '#C64F52',
      roofRidge: '#B24347',
      roofTrim: '#FFFDF9',
      deckTop: '#F0D7B4',
      deckPlank: '#DFC096',
      bathTileA: '#DDF1F4',
      bathTileB: '#CEE7EC',
      woodStepTop: '#AE8665',
      woodStepFront: '#9A7456',
      woodStepSide: '#7F5D43',
      pillarLight: '#FCF8F0',
      pillarShade: '#E2D8C7',
      wallBackLight: '#FCF6EC',
      wallBackShade: '#F2E7D8',
      wainscotLight: '#E9D6BE',
      wainscotShade: '#DEC7AB',

      // Hàng rào bụi cây & cây cối
      hedgeTop: '#74B568',
      hedgeBody: '#558E4C',
      hedgeDark: '#477A3F',
      sakuraBody: '#F2A8B8',
      sakuraHighlight: '#FAD0D9',
      sakuraShade: '#DF8EA1',
      nightVeil: 'rgba(36, 40, 74, 0.42)',
      duskVeil: 'rgba(244, 174, 128, 0.13)',
    },

    camera: {
      minZoom: 0.55,
      maxZoom: 2.35,
      defaultZoom: 1.0,
      landlordSpeed: 3.45, // Ô lưới (tile) / giây
    },

    // 8 lô đất thị trấn: 3 căn Villa xây sẵn + 1 lô trống sẵn sàng xây ngay ở Lv.1 + 4 lô mở dần
    lotTemplates: [
      {
        id: 'house_101',
        code: 'S. Villa A',
        name: 'Biệt Thự Nắng Mai A',
        unlockLevel: 1,
        startsBuilt: true,
        buildCost: 0,
        buildDuration: 25,
        gx: 1.4,
        gy: 2.5,
        w: 3.1,
        d: 3.1,
        doorSide: 'south',
        roofLight: '#E86A6A',
        roofDark: '#C64F52',
        rugColor: '#F4C9C9',
        bedColor: '#F6DF9B',
        defaultTenant: 'artist',
        extraTenants: ['milkTeaLady'],
      },
      {
        id: 'house_102',
        code: 'S. Villa B',
        name: 'Biệt Thự Xô Thơm B',
        unlockLevel: 1,
        startsBuilt: true,
        buildCost: 0,
        buildDuration: 25,
        gx: 5.2,
        gy: 2.5,
        w: 3.1,
        d: 3.1,
        doorSide: 'south',
        roofLight: '#EA7070',
        roofDark: '#C85356',
        rugColor: '#CDE4C3',
        bedColor: '#A9CBE0',
        defaultTenant: 'student',
        extraTenants: ['cozyguy'],
      },
      {
        id: 'house_103',
        code: 'S. Villa C',
        name: 'Biệt Thự Phố Hoa C',
        unlockLevel: 1,
        startsBuilt: true,
        buildCost: 0,
        buildDuration: 25,
        gx: 9.0,
        gy: 2.5,
        w: 3.1,
        d: 3.1,
        doorSide: 'south',
        roofLight: '#E46567',
        roofDark: '#C14A4E',
        rugColor: '#F6E2B3',
        bedColor: '#F2C0C8',
        defaultTenant: 'developer',
        extraTenants: ['officeLady'],
      },
      {
        id: 'lot_lv2',
        code: 'S. Villa D',
        name: 'Biệt Thự Cà Phê D',
        unlockLevel: 1,
        startsBuilt: false,
        buildCost: 60,
        buildDuration: 30,
        gx: 1.4,
        gy: 10.6,
        w: 3.1,
        d: 3.1,
        doorSide: 'north',
        roofLight: '#E86A6A',
        roofDark: '#C64F52',
        rugColor: '#EAD7C2',
        bedColor: '#F6DF9B',
        defaultTenant: 'baker',
        extraTenants: ['foodCritic'],
      },
      {
        id: 'lot_lv4',
        code: 'S. Villa E',
        name: 'Biệt Thự Sân Vườn E',
        unlockLevel: 2,
        startsBuilt: false,
        buildCost: 120,
        buildDuration: 40,
        gx: 5.2,
        gy: 10.6,
        w: 3.1,
        d: 3.1,
        doorSide: 'north',
        roofLight: '#E76C6E',
        roofDark: '#C55054',
        rugColor: '#D9CBEB',
        bedColor: '#B3D9BF',
        defaultTenant: 'musician',
        extraTenants: ['grandma'],
      },
      {
        id: 'lot_lv6',
        code: 'S. Villa F',
        name: 'Biệt Thự Phố Nắng F',
        unlockLevel: 4,
        startsBuilt: false,
        buildCost: 200,
        buildDuration: 50,
        gx: 9.0,
        gy: 10.6,
        w: 3.1,
        d: 3.1,
        doorSide: 'north',
        roofLight: '#EC7272',
        roofDark: '#C95456',
        rugColor: '#F5C9D3',
        bedColor: '#A9C8DF',
        defaultTenant: 'lady',
        extraTenants: ['streamer'],
      },
      {
        id: 'lot_lv8',
        code: 'S. Villa G',
        name: 'Biệt Thự Pastel Đông G',
        unlockLevel: 6,
        startsBuilt: false,
        buildCost: 300,
        buildDuration: 60,
        gx: 16.4,
        gy: 2.5,
        w: 3.2,
        d: 3.1,
        doorSide: 'south',
        roofLight: '#E56768',
        roofDark: '#C34C4F',
        rugColor: '#CEE3C8',
        bedColor: '#F3C6C6',
        defaultTenant: 'idol',
        extraTenants: ['gymCoach'],
      },
      {
        id: 'lot_lv10',
        code: 'S. Villa H',
        name: 'Dinh Thự Phố Trọ VIP',
        unlockLevel: 8,
        startsBuilt: false,
        buildCost: 420,
        buildDuration: 75,
        gx: 16.4,
        gy: 10.6,
        w: 3.2,
        d: 3.1,
        doorSide: 'north',
        roofLight: '#DF5F62',
        roofDark: '#BC4549',
        rugColor: '#F6DF9B',
        bedColor: '#C7B8E4',
        defaultTenant: 'manager',
        extraTenants: ['vipBusinessman'],
      },
    ],

    roads: {
      mainY1: 7.2,
      mainY2: 9.0,
      sidewalkNorthY1: 6.32,
      sidewalkNorthY2: 7.2,
      sidewalkSouthY1: 9.0,
      sidewalkSouthY2: 9.88,

      crossX1: 13.5,
      crossX2: 15.1,
      sidewalkWestX1: 12.68,
      sidewalkWestX2: 13.5,
      sidewalkEastX1: 15.1,
      sidewalkEastX2: 15.92,
    },

    streetLamps: [
      { gx: 0.75, gy: 6.68, flip: false },
      { gx: 4.85, gy: 6.68, flip: false },
      { gx: 8.65, gy: 6.68, flip: false },
      { gx: 12.92, gy: 6.68, flip: true },
      { gx: 15.66, gy: 6.68, flip: false },
      { gx: 20.1, gy: 6.68, flip: true },
      { gx: 2.95, gy: 9.54, flip: false },
      { gx: 6.95, gy: 9.54, flip: true },
      { gx: 10.95, gy: 9.54, flip: false },
      { gx: 17.95, gy: 9.54, flip: true },
    ],

    benches: [
      { gx: 4.85, gy: 9.52, dir: 'h' },
      { gx: 8.65, gy: 9.52, dir: 'h' },
      { gx: 15.62, gy: 4.5, dir: 'v' },
      { gx: 12.98, gy: 12.1, dir: 'v' },
      { gx: 6.75, gy: 1.4, dir: 'h' },
    ],

    scenicTrees: [
      { kind: 'sakura',  gx: 4.85,  gy: 4.15,  size: 1.04 },
      { kind: 'sakura',  gx: 8.65,  gy: 2.02,  size: 0.95 },
      { kind: 'sakura',  gx: 12.38, gy: 4.35,  size: 1.00 },
      { kind: 'sakura',  gx: 4.85,  gy: 12.15, size: 1.02 },
      { kind: 'sakura',  gx: 20.02, gy: 4.10,  size: 1.05 },

      { kind: 'round',   gx: 0.72,  gy: 4.10,  size: 1.00 },
      { kind: 'round',   gx: 8.65,  gy: 4.95,  size: 0.92 },
      { kind: 'round',   gx: 12.38, gy: 11.85, size: 0.98 },
      { kind: 'round',   gx: 20.15, gy: 12.00, size: 1.02 },

      { kind: 'cypress', gx: 0.82,  gy: 2.30,  size: 1.05 },
      { kind: 'cypress', gx: 4.85,  gy: 2.10,  size: 0.98 },
      { kind: 'cypress', gx: 8.65,  gy: 11.35, size: 0.96 },
      { kind: 'cypress', gx: 16.05, gy: 4.10,  size: 1.00 },
      { kind: 'cypress', gx: 19.95, gy: 1.95,  size: 1.04 },
    ],

    trees: [
      { gx: 1.2, gy: 6.08, size: 0.95, tone: 0 },
      { gx: 5.5, gy: 6.08, size: 0.95, tone: 1 },
      { gx: 9.3, gy: 6.08, size: 0.95, tone: 2 },
      { gx: 16.5, gy: 6.08, size: 0.95, tone: 0 },
      { gx: 1.2, gy: 10.12, size: 0.95, tone: 1 },
      { gx: 5.5, gy: 10.12, size: 0.95, tone: 2 },
      { gx: 9.3, gy: 10.12, size: 0.95, tone: 0 },
    ],

    flowerBeds: [
      { gx: 2.05, gy: 6.02, c1: '#FFFDF9', c2: '#F6B4C4' },
      { gx: 3.85, gy: 6.02, c1: '#F9E48E', c2: '#FFFDF9' },
      { gx: 5.85, gy: 6.02, c1: '#F6B4C4', c2: '#FFFDF9' },
      { gx: 7.65, gy: 6.02, c1: '#FFFDF9', c2: '#F9E48E' },
      { gx: 9.65, gy: 6.02, c1: '#F9E48E', c2: '#F6B4C4' },
      { gx: 11.45, gy: 6.02, c1: '#FFFDF9', c2: '#F6B4C4' },
      { gx: 4.85, gy: 5.25, c1: '#F6B4C4', c2: '#F9E48E' },
      { gx: 8.65, gy: 3.35, c1: '#FFFDF9', c2: '#F6B4C4' },
    ],

    wildflowers: [
      { gx: 1.1, gy: 1.35 }, { gx: 3.4, gy: 1.55 }, { gx: 6.2, gy: 1.15 },
      { gx: 8.1, gy: 1.45 }, { gx: 12.1, gy: 5.2 }, { gx: 16.9, gy: 1.65 },
      { gx: 19.3, gy: 5.4 }, { gx: 1.3, gy: 14.3 }, { gx: 3.8, gy: 14.9 },
      { gx: 7.4, gy: 14.5 }, { gx: 12.1, gy: 14.2 }, { gx: 18.8, gy: 14.6 },
      { gx: 20.6, gy: 10.8 }, { gx: 0.9, gy: 11.4 },
    ],

    // Danh bạ cư dân nhỏ gọn cho tab Cư dân trong bảng quản lý nhà
    residentProfiles: {
      artist:         { name: 'Minh An',   role: 'Họa sĩ minh họa',  mood: 'Yêu ánh nắng & góc vẽ' },
      milkTeaLady:    { name: 'Trà My',    role: 'Tiểu thư trà sữa', mood: 'Mê bồn tắm gỗ đầy bọt' },
      student:        { name: 'Gia Huy',   role: 'Sinh viên kiến trúc', mood: 'Cần bàn học gọn gàng' },
      cozyguy:        { name: 'Nhật Nam',  role: 'Chàng trai Hoodie', mood: 'Thích lướt điện thoại & cacao' },
      developer:      { name: 'Khánh Linh',role: 'Lập trình viên',   mood: 'Ngủ trưa sâu để code khỏe' },
      officeLady:     { name: 'Thu Hà',    role: 'Chuyên viên sáng tạo', mood: 'Ưa phòng tắm sạch tinh tươm' },
      baker:          { name: 'Hải Đăng',  role: 'Thợ làm bánh',     mood: 'Đam mê bếp mini ấm cúng' },
      foodCritic:     { name: 'Bác Thành', role: 'Nhà phê bình ẩm thực', mood: 'Chấm điểm cao bàn ăn ngon' },
      musician:       { name: 'Lam Anh',   role: 'Nhạc công indie',  mood: 'Thích không gian ấm đèn đêm' },
      grandma:        { name: 'Bà Mai',    role: 'Bà cụ đan len',    mood: 'Thích chậu hoa nhỏ bên cửa sổ' },
      lady:           { name: 'Ngọc Hân',  role: 'Tiểu thư hoa',     mood: 'Thích giường đệm hồng pastel' },
      streamer:       { name: 'Yến Nhi',   role: 'Nữ Streamer',      mood: 'Ưa đèn ngủ ấm & thảm êm' },
      idol:           { name: 'Sora',      role: 'Ca sĩ Idol',       mood: 'Nghiện bồn tắm spa thư giãn' },
      gymCoach:       { name: 'Tuấn Kiệt', role: 'HLV Thể hình',     mood: 'Ăn uống chuẩn bữa tại bàn' },
      manager:        { name: 'Chú Hùng',  role: 'Quản lý cao cấp',  mood: 'Trả tiền thuê đúng hạn' },
      vipBusinessman: { name: 'Anh Quân',  role: 'Doanh nhân VIP',   mood: 'Yêu thích biệt thự tiện nghi' },
    },

    layout: {
      buildingWidth: 920,
      elevatorWidth: 76,
      floorHeight: 176,
      balconyWidth: 64,
      groundY: 0,
    },
    facilities: [
      { id: 'reception', name: 'Quầy Lễ Tân', shortName: 'Lễ Tân', icon: '🛎️', maxLevel: 3, passiveCoinsPerMin: [1, 3, 6], rentBoostPct: [0, 8, 18] },
      { id: 'laundry', name: 'Tiệm Giặt Ủi', shortName: 'Giặt Ủi', icon: '🫧', maxLevel: 3, passiveCoinsPerMin: [2, 5, 9], rentBoostPct: [0, 4, 10] },
      { id: 'cafe', name: 'Quán Cà Phê', shortName: 'Cà Phê', icon: '☕', maxLevel: 3, passiveCoinsPerMin: [3, 7, 13], rentBoostPct: [0, 5, 12] },
      { id: 'courier', name: 'Trạm Bưu Kiện', shortName: 'Bưu Kiện', icon: '📦', maxLevel: 3, passiveCoinsPerMin: [2, 4, 8], rentBoostPct: [0, 3, 8] },
    ],
    economy: {
      rentCycleSeconds: 22,
      srsMasteredReps: 2,
    },
  };

  // ==========================================================================
  // 2. PHÉP CHIẾU ISOMETRIC 2.5D (GRID <-> WORLD)
  // ==========================================================================
  const ISO = BUILDING_CONFIG.iso;
  const HALF_TW = ISO.tileW / 2;
  const HALF_TH = ISO.tileH / 2;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function isoToWorld(gx, gy) {
    return {
      x: (gx - gy) * HALF_TW,
      y: (gx + gy) * HALF_TH,
    };
  }

  function worldToIso(wx, wy) {
    const a = wx / HALF_TW;
    const b = wy / HALF_TH;
    return {
      gx: (a + b) / 2,
      gy: (b - a) / 2,
    };
  }

  // ==========================================================================
  // 3. QUẢN LÝ TOWN_STATE, TRẠNG THÁI XÂY DỰNG & BẢO TOÀN LOCALSTORAGE
  // ==========================================================================
  function createDefaultTownState() {
    const builtLots = BUILDING_CONFIG.lotTemplates
      .filter((lot) => lot.startsBuilt)
      .map((lot) => lot.id);

    return {
      level: 1,
      maxLevel: 10,
      unlockedLots: [...builtLots],
      builtLots: [...builtLots],
      constructingLots: {}, // { [lotId]: { startedAt, endTime, duration } }
      landlord: {
        gx: 6.75,
        gy: 6.76,
        facingLeft: false,
        currentHouseId: null,
      },
      camera: {
        x: null,
        y: null,
        zoom: BUILDING_CONFIG.camera.defaultZoom,
      },
    };
  }

  let rawStoredBuilding = {};

  function loadTownState() {
    const fallback = createDefaultTownState();
    try {
      const raw = localStorage.getItem(BUILDING_CONFIG.storageKey);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        rawStoredBuilding = parsed;
      }
      const savedTown = parsed?.townState;
      if (!savedTown || typeof savedTown !== 'object') return fallback;

      const lv = clamp(Number(savedTown.level) || 1, 1, 10);
      const validIds = new Set(BUILDING_CONFIG.lotTemplates.map((l) => l.id));
      const starterBuilt = BUILDING_CONFIG.lotTemplates
        .filter((l) => l.startsBuilt)
        .map((l) => l.id);

      let builtLots;
      if (Array.isArray(savedTown.builtLots)) {
        builtLots = Array.from(new Set([...starterBuilt, ...savedTown.builtLots.filter((id) => validIds.has(id))]));
      } else if (Array.isArray(savedTown.unlockedLots)) {
        builtLots = Array.from(new Set([...starterBuilt, ...savedTown.unlockedLots.filter((id) => validIds.has(id))]));
      } else {
        builtLots = [...starterBuilt];
      }

      const constructingLots = {};
      if (savedTown.constructingLots && typeof savedTown.constructingLots === 'object') {
        for (const [id, info] of Object.entries(savedTown.constructingLots)) {
          if (validIds.has(id) && !builtLots.includes(id) && info && Number.isFinite(info.endTime)) {
            constructingLots[id] = {
              startedAt: Number(info.startedAt) || Date.now(),
              endTime: Number(info.endTime),
              duration: Math.max(5, Number(info.duration) || 30),
            };
          }
        }
      }

      const gx = Number.isFinite(savedTown.landlord?.gx) ? savedTown.landlord.gx : fallback.landlord.gx;
      const gy = Number.isFinite(savedTown.landlord?.gy) ? savedTown.landlord.gy : fallback.landlord.gy;

      return {
        level: lv,
        maxLevel: 10,
        unlockedLots: [...builtLots],
        builtLots,
        constructingLots,
        landlord: {
          gx: clamp(gx, 0.5, ISO.mapCols - 0.5),
          gy: clamp(gy, 0.5, ISO.mapRows - 0.5),
          facingLeft: Boolean(savedTown.landlord?.facingLeft),
          currentHouseId: savedTown.landlord?.currentHouseId || null,
        },
        camera: {
          x: Number.isFinite(savedTown.camera?.x) ? savedTown.camera.x : null,
          y: Number.isFinite(savedTown.camera?.y) ? savedTown.camera.y : null,
          zoom: Number.isFinite(savedTown.camera?.zoom)
            ? clamp(savedTown.camera.zoom, BUILDING_CONFIG.camera.minZoom, BUILDING_CONFIG.camera.maxZoom)
            : BUILDING_CONFIG.camera.defaultZoom,
        },
      };
    } catch {
      return fallback;
    }
  }

  const TOWN_STATE = loadTownState();

  function saveTownState() {
    try {
      const payload = {
        ...rawStoredBuilding,
        unlockedFloors: rawStoredBuilding.unlockedFloors || TOWN_STATE.level,
        townState: {
          level: TOWN_STATE.level,
          unlockedLots: [...TOWN_STATE.builtLots],
          builtLots: [...TOWN_STATE.builtLots],
          constructingLots: { ...TOWN_STATE.constructingLots },
          landlord: {
            gx: +TOWN_STATE.landlord.gx.toFixed(2),
            gy: +TOWN_STATE.landlord.gy.toFixed(2),
            facingLeft: Boolean(TOWN_STATE.landlord.facingLeft),
            currentHouseId: TOWN_STATE.landlord.currentHouseId,
          },
          camera: {
            x: Math.round(camera.targetX),
            y: Math.round(camera.targetY),
            zoom: +camera.targetZoom.toFixed(2),
          },
        },
      };
      rawStoredBuilding = payload;
      localStorage.setItem(BUILDING_CONFIG.storageKey, JSON.stringify(payload));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  function isLotBuilt(lot) {
    if (!lot) return false;
    return TOWN_STATE.builtLots.includes(lot.id);
  }

  function isLotConstructing(lot) {
    if (!lot) return false;
    return Boolean(TOWN_STATE.constructingLots[lot.id]);
  }

  function isLotAvailableToBuild(lot) {
    if (!lot) return false;
    if (isLotBuilt(lot) || isLotConstructing(lot)) return false;
    return TOWN_STATE.level >= lot.unlockLevel;
  }

  // Giữ tương thích tên cũ isLotUnlocked -> chỉ trả true khi nhà đã xây xong
  function isLotUnlocked(lot) {
    return isLotBuilt(lot);
  }

  // Hiệu ứng bung nhà mới & đám mây bụi thi công
  const lotRevealTimers = new Map(); // lotId -> progress 0..1
  const buildDustBursts = [];        // hạt mây/sao khi hoàn thành xây nhà

  function spawnBuildBurst(lot) {
    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const cols = ['#FFFFFF', '#FAF6F0', '#FFE48E', '#F3C6C6', '#9DC095'];
    for (let i = 0; i < 28; i++) {
      const ang = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.25;
      const spd = 34 + Math.random() * 82;
      buildDustBursts.push({
        x: center.x + (Math.random() - 0.5) * 34,
        y: center.y - 24 + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 32,
        r: i % 3 === 0 ? 11 + Math.random() * 9 : 4.5 + Math.random() * 4,
        isCloud: i % 3 === 0,
        color: cols[i % cols.length],
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4,
      });
    }
  }

  function startLotConstruction(lotId, freeByVocab = false) {
    const lot = BUILDING_CONFIG.lotTemplates.find((l) => l.id === lotId);
    if (!lot || !isLotAvailableToBuild(lot)) return false;

    const cost = freeByVocab ? 0 : (lot.buildCost || 60);
    if (cost > 0 && global.CozyBridge) {
      const st = global.CozyBridge.getState();
      if (st.coins < cost) {
        if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
          global.SRS.openQuickChallenge({
            title: `Chưa đủ ${cost} xu — Giải 2 từ vựng để khởi công ${lot.code} miễn phí!`,
            count: 2,
            onSuccess: () => startLotConstruction(lotId, true),
          });
        } else {
          global.CozyBridge.toast(`Cần ${cost} xu để khởi công ${lot.code}.`, 'peach');
        }
        return false;
      }
      global.CozyBridge.updateState({ coins: st.coins - cost });
    }

    const duration = lot.buildDuration || 30;
    const now = Date.now();
    TOWN_STATE.constructingLots[lot.id] = {
      startedAt: now,
      endTime: now + duration * 1000,
      duration,
    };
    saveTownState();
    global.CozyBridge?.toast(
      `🔨 Đang thi công ${lot.code} (${duration}s) — Bấm vào đám mây để giải 2 từ xong ngay!`,
      'sage'
    );
    return true;
  }

  function completeLotConstruction(lotId) {
    const lot = BUILDING_CONFIG.lotTemplates.find((l) => l.id === lotId);
    if (!lot) return false;

    delete TOWN_STATE.constructingLots[lot.id];
    if (!TOWN_STATE.builtLots.includes(lot.id)) {
      TOWN_STATE.builtLots.push(lot.id);
    }
    if (!TOWN_STATE.unlockedLots.includes(lot.id)) {
      TOWN_STATE.unlockedLots.push(lot.id);
    }

    lotRevealTimers.set(lot.id, 0.001);
    spawnBuildBurst(lot);
    syncHouseResidents();
    updateTownBadge();
    saveTownState();

    global.CozyBridge?.toast(`🏡 Hoàn thành ${lot.code} · ${lot.name}! Bấm vào nhà để trang trí nội thất nhé!`, 'sage');
    global.UpgradesEngine?.onLotConstructed?.(lot.id);
    return true;
  }

  function triggerInstantFinishConstruction(lot) {
    if (!lot || !isLotConstructing(lot)) return;
    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Giải nhanh 2 từ vựng để hoàn thành ${lot.code} ngay lập tức!`,
        count: 2,
        onSuccess: () => completeLotConstruction(lot.id),
      });
    } else {
      completeLotConstruction(lot.id);
    }
  }

  function setTownLevel(nextLevel) {
    const lv = clamp(Math.round(Number(nextLevel) || 1), 1, TOWN_STATE.maxLevel);
    TOWN_STATE.level = lv;
    syncHouseResidents();
    if (global.CozyBridge) {
      global.CozyBridge.updateState({ buildingLevel: lv });
    }
    updateTownBadge();
    saveTownState();
    return lv;
  }

  // ==========================================================================
  // 4. CHỦ NHÀ, ĐIỀU KHIỂN ĐỘC LẬP, CƯ DÂN SINH HOẠT SỐNG ĐỘNG & CAMERA FOCUS
  // ==========================================================================
  const sharedKeys = { up: false, down: false, left: false, right: false };
  const localKeys = { up: false, down: false, left: false, right: false };
  const dpadKeys = { up: false, down: false, left: false, right: false };

  function syncSharedKeys() {
    const b = global.CozyBridge?.keys || {};
    sharedKeys.up = Boolean(localKeys.up || dpadKeys.up || b.up);
    sharedKeys.down = Boolean(localKeys.down || dpadKeys.down || b.down);
    sharedKeys.left = Boolean(localKeys.left || dpadKeys.left || b.left);
    sharedKeys.right = Boolean(localKeys.right || dpadKeys.right || b.right);
  }

  const landlord = {
    get gx() { return TOWN_STATE.landlord.gx; },
    set gx(v) { TOWN_STATE.landlord.gx = v; },
    get gy() { return TOWN_STATE.landlord.gy; },
    set gy(v) { TOWN_STATE.landlord.gy = v; },
    vx: 0,
    vy: 0,
    x: 0,
    y: 0,
    floor: 0,
    facingLeft: TOWN_STATE.landlord.facingLeft,
    moving: false,
    walkClock: 0,
    waypoints: [],
  };

  const clickRipples = [];
  // Map<lotId, Array<ResidentActor>> — mỗi căn nhà có 1-2 cư dân sinh hoạt sống động
  const houseResidents = new Map();

  // Tọa độ các hoạt động bên trong ngôi nhà khớp chính xác với 10 vị trí nội thất ở upgrades.js
  function getActivityAnchor(lot, activity) {
    switch (activity) {
      case 'sleep':
        return { gx: lot.gx + 1.62, gy: lot.gy + 0.72 };
      case 'bath':
        return { gx: lot.gx + 0.94, gy: lot.gy + 2.20 };
      case 'eat':
        return { gx: lot.gx + 2.38, gy: lot.gy + 2.24 };
      case 'phone':
        return { gx: lot.gx + 1.68, gy: lot.gy + 1.84 };
      default:
        return { gx: lot.gx + 1.55, gy: lot.gy + 1.65 };
    }
  }

  function getActivityLabel(activity) {
    const labels = {
      sleep: '😴 Đang ngủ trưa (zZ)',
      bath: '🛁 Đang ngâm bồn tắm gỗ đầy bọt',
      eat: '🍽️ Đang ngồi ăn tại bàn',
      phone: '📱 Đang ngồi bấm điện thoại',
      walk: '🚶 Đang đi dạo quanh nhà',
    };
    return labels[activity] || '✨ Đang thư giãn trong nhà';
  }

  function getFurnitureLevelSafe(lotId, furnId) {
    const fn = global.UpgradesEngine?.getFurnitureLevel;
    if (typeof fn === 'function') return fn(lotId, furnId);
    return 1;
  }

  function pickNextActivity(lot, actor, otherActors) {
    const busy = new Set(otherActors.filter((a) => a !== actor).map((a) => a.activity));
    const options = [];
    if (getFurnitureLevelSafe(lot.id, 'bed') >= 1 && !busy.has('sleep')) options.push('sleep');
    if (getFurnitureLevelSafe(lot.id, 'tub') >= 1 && !busy.has('bath')) options.push('bath');
    if (getFurnitureLevelSafe(lot.id, 'table') >= 1 && !busy.has('eat')) options.push('eat');
    if (!busy.has('phone')) options.push('phone');
    options.push('walk');

    const chosen = options[Math.floor(Math.random() * options.length)] || 'phone';
    return chosen;
  }

  function assignResidentActivity(lot, actor, activity) {
    if (activity === 'walk') {
      actor.activity = 'walk';
      actor.pendingActivity = null;
      actor.targetGx = lot.gx + 1.15 + Math.random() * 1.15;
      actor.targetGy = lot.gy + 1.35 + Math.random() * 0.95;
      actor.timer = 3.5 + Math.random() * 2.5;
      return;
    }
    const anchor = getActivityAnchor(lot, activity);
    const dist = Math.hypot(anchor.gx - actor.gx, anchor.gy - actor.gy);
    if (dist > 0.22) {
      actor.activity = 'walk';
      actor.pendingActivity = activity;
      actor.targetGx = anchor.gx;
      actor.targetGy = anchor.gy;
      actor.timer = 6.0;
    } else {
      actor.gx = anchor.gx;
      actor.gy = anchor.gy;
      actor.activity = activity;
      actor.pendingActivity = null;
      actor.timer = 6.5 + Math.random() * 5.5;
    }
  }

  function syncHouseResidents() {
    const starterActivities = ['sleep', 'bath', 'eat', 'phone'];
    let globalIdx = 0;

    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (!isLotBuilt(lot)) {
        houseResidents.delete(lot.id);
        continue;
      }
      if (!houseResidents.has(lot.id)) {
        const list = [];
        const ids = [lot.defaultTenant, ...(lot.extraTenants || [])].slice(0, 2);
        ids.forEach((spriteId, idx) => {
          const act = starterActivities[(globalIdx + idx) % starterActivities.length];
          const anchor = getActivityAnchor(lot, act);
          const profile = BUILDING_CONFIG.residentProfiles[spriteId] || {
            name: 'Cư dân Cozy',
            role: 'Khách thuê thân thiện',
            mood: 'Yêu căn hộ pastel',
          };
          list.push({
            id: `${lot.id}_res_${idx}`,
            spriteId,
            name: profile.name,
            role: profile.role,
            mood: profile.mood,
            gx: anchor.gx,
            gy: anchor.gy,
            targetGx: anchor.gx,
            targetGy: anchor.gy,
            facingLeft: idx % 2 === 1,
            activity: act,
            pendingActivity: null,
            timer: 7.0 + idx * 3.2 + Math.random() * 3.5,
            phase: Math.random() * Math.PI * 2,
          });
        });
        houseResidents.set(lot.id, list);
      }
      globalIdx += 2;
    }
  }

  // Camera & Focus Mode (Zoom cận cảnh nửa trên màn hình)
  const initialCenter = isoToWorld(7.6, 6.8);
  const camera = {
    x: TOWN_STATE.camera.x ?? initialCenter.x,
    y: TOWN_STATE.camera.y ?? initialCenter.y,
    targetX: TOWN_STATE.camera.x ?? initialCenter.x,
    targetY: TOWN_STATE.camera.y ?? initialCenter.y,
    zoom: TOWN_STATE.camera.zoom,
    targetZoom: TOWN_STATE.camera.zoom,
    followLandlord: true,
    isDragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    camStartX: 0,
    camStartY: 0,
  };

  let focusedHouseId = null;
  let preFocusCamera = null;
  let timePreviewOverride = null;

  let canvas = null;
  let ctx = null;
  let viewW = 1280;
  let viewH = 720;
  let dpr = 1;
  let animTime = 0;
  let saveTimer = 0;
  let hoveredLotId = null;

  const pluginDrawablesCollectors = [];
  const pluginPostAtmosphereLayers = [];
  const focusChangeListeners = [];

  function computeHouseFocusCamera(lot) {
    // Tâm sàn ngôi nhà theo thế giới 2.5D
    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const houseVisualY = center.y - 26;

    // Tính độ phóng mượt để ngôi nhà vừa vặn, sắc nét trong nửa trên màn hình
    const sheetRatio = viewW <= 640 ? 0.50 : 0.46;
    const topSpace = viewH * (1 - sheetRatio);
    const idealZoom = clamp(Math.min(viewW / 430, topSpace / 230), 1.38, 2.08);

    // Đẩy ngôi nhà lên đúng tâm nửa trên (screenY ≈ topSpace * 0.54)
    const desiredScreenY = Math.max(125, topSpace * 0.54);
    const offsetWorldY = (viewH * 0.5 - desiredScreenY) / idealZoom;

    return {
      x: center.x,
      y: houseVisualY + offsetWorldY,
      zoom: idealZoom,
    };
  }

  function enterHouseFocus(lotId) {
    const lot = BUILDING_CONFIG.lotTemplates.find((l) => l.id === lotId);
    if (!lot || !isLotBuilt(lot)) return false;

    if (!focusedHouseId) {
      preFocusCamera = {
        x: camera.targetX,
        y: camera.targetY,
        zoom: camera.targetZoom,
        followLandlord: camera.followLandlord,
      };
    }

    focusedHouseId = lot.id;
    camera.followLandlord = false;

    const target = computeHouseFocusCamera(lot);
    camera.targetX = target.x;
    camera.targetY = target.y;
    camera.targetZoom = target.zoom;
    document.body.classList.add('house-focused');
    updateTownBadge();

    for (const fn of focusChangeListeners) {
      try { fn(focusedHouseId); } catch { /* ignore */ }
    }
    return true;
  }

  function exitHouseFocus() {
    if (!focusedHouseId) return;
    focusedHouseId = null;
    document.body.classList.remove('house-focused');

    if (preFocusCamera) {
      camera.targetX = preFocusCamera.x;
      camera.targetY = preFocusCamera.y;
      camera.targetZoom = clamp(preFocusCamera.zoom, BUILDING_CONFIG.camera.minZoom, 1.35);
      camera.followLandlord = preFocusCamera.followLandlord;
      preFocusCamera = null;
    } else {
      camera.targetZoom = 1.0;
      camera.followLandlord = true;
    }
    updateTownBadge();

    for (const fn of focusChangeListeners) {
      try { fn(null); } catch { /* ignore */ }
    }
  }

  function isTextInputActive() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function getActiveDirectionalInput() {
    syncSharedKeys();
    return sharedKeys;
  }

  function clearAllMovementKeys() {
    localKeys.up = localKeys.down = localKeys.left = localKeys.right = false;
    dpadKeys.up = dpadKeys.down = dpadKeys.left = dpadKeys.right = false;
    sharedKeys.up = sharedKeys.down = sharedKeys.left = sharedKeys.right = false;
    if (global.CozyBridge?.keys) {
      global.CozyBridge.keys.up = false;
      global.CozyBridge.keys.down = false;
      global.CozyBridge.keys.left = false;
      global.CozyBridge.keys.right = false;
    }
    document.querySelectorAll('.key-btn[data-dir].is-pressed').forEach((b) => b.classList.remove('is-pressed'));
  }

  // ==========================================================================
  // 5. DI CHUYỂN CHỦ NHÀ & CẬP NHẬT CƯ DÂN / TIẾN ĐỘ THI CÔNG
  // ==========================================================================
  function getLotDoorOutsidePoint(lot) {
    const midX = lot.gx + lot.w * 0.5;
    if (lot.doorSide === 'north') {
      return { gx: midX, gy: lot.gy - 0.52 };
    }
    return { gx: midX, gy: lot.gy + lot.d + 0.52 };
  }

  function findLotContaining(gx, gy, pad = 0) {
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (
        gx >= lot.gx - pad &&
        gx <= lot.gx + lot.w + pad &&
        gy >= lot.gy - pad &&
        gy <= lot.gy + lot.d + pad
      ) {
        return lot;
      }
    }
    return null;
  }

  function sendLandlordToIso(targetGx, targetGy, opts = {}) {
    const safeGx = clamp(targetGx, 0.45, ISO.mapCols - 0.45);
    const safeGy = clamp(targetGy, 0.45, ISO.mapRows - 0.45);
    const destLot = findLotContaining(safeGx, safeGy, 0.05);
    const queue = [];

    if (destLot && isLotBuilt(destLot)) {
      const startLot = findLotContaining(landlord.gx, landlord.gy, 0.05);
      if (!startLot || startLot.id !== destLot.id) {
        queue.push(getLotDoorOutsidePoint(destLot));
      }
    }
    queue.push({ gx: safeGx, gy: safeGy, onArrive: opts.onArrive });
    landlord.waypoints = queue;
    if (!focusedHouseId) camera.followLandlord = true;
  }

  function updateLandlord(dt) {
    const typing = isTextInputActive();
    const dirs = typing ? { up: false, down: false, left: false, right: false } : getActiveDirectionalInput();

    let sx = 0;
    let sy = 0;
    if (dirs.left) sx -= 1;
    if (dirs.right) sx += 1;
    if (dirs.up) sy -= 1;
    if (dirs.down) sy += 1;

    let targetVx = 0;
    let targetVy = 0;

    if (sx !== 0 || sy !== 0) {
      if (focusedHouseId) {
        global.UpgradesEngine?.closeHouseUpgradeCard?.(false);
        exitHouseFocus();
      }
      landlord.waypoints = [];
      const len = Math.hypot(sx, sy);
      const nx = sx / len;
      const ny = sy / len;

      const rawGx = nx * 0.5 + ny;
      const rawGy = ny - nx * 0.5;
      const isoLen = Math.hypot(rawGx, rawGy) || 1;
      const spd = BUILDING_CONFIG.camera.landlordSpeed;

      targetVx = (rawGx / isoLen) * spd;
      targetVy = (rawGy / isoLen) * spd;

      if (nx !== 0) landlord.facingLeft = nx < 0;
      camera.followLandlord = true;
    } else if (landlord.waypoints.length > 0) {
      const wp = landlord.waypoints[0];
      const dx = wp.gx - landlord.gx;
      const dy = wp.gy - landlord.gy;
      const dist = Math.hypot(dx, dy);
      const spd = BUILDING_CONFIG.camera.landlordSpeed;

      if (dist <= Math.max(0.08, spd * dt * 1.15)) {
        landlord.gx = wp.gx;
        landlord.gy = wp.gy;
        landlord.waypoints.shift();
        if (typeof wp.onArrive === 'function') wp.onArrive();
      } else {
        targetVx = (dx / dist) * spd;
        targetVy = (dy / dist) * spd;
        const curW = isoToWorld(landlord.gx, landlord.gy);
        const nxtW = isoToWorld(landlord.gx + targetVx * 0.1, landlord.gy + targetVy * 0.1);
        if (Math.abs(nxtW.x - curW.x) > 0.15) {
          landlord.facingLeft = nxtW.x < curW.x;
        }
      }
    }

    const accel = 1 - Math.exp(-16 * dt);
    landlord.vx += (targetVx - landlord.vx) * accel;
    landlord.vy += (targetVy - landlord.vy) * accel;

    if (Math.hypot(landlord.vx, landlord.vy) < 0.04 && targetVx === 0 && targetVy === 0) {
      landlord.vx = 0;
      landlord.vy = 0;
    }

    landlord.gx = clamp(landlord.gx + landlord.vx * dt, 0.35, ISO.mapCols - 0.35);
    landlord.gy = clamp(landlord.gy + landlord.vy * dt, 0.35, ISO.mapRows - 0.35);

    const speedNow = Math.hypot(landlord.vx, landlord.vy);
    landlord.moving = speedNow > 0.15;
    if (landlord.moving) {
      landlord.walkClock += dt;
    }

    const wpPos = isoToWorld(landlord.gx, landlord.gy);
    landlord.x = wpPos.x;
    landlord.y = wpPos.y;

    const insideLot = findLotContaining(landlord.gx, landlord.gy, 0);
    TOWN_STATE.landlord.currentHouseId = insideLot && isLotBuilt(insideLot) ? insideLot.id : null;
    TOWN_STATE.landlord.facingLeft = landlord.facingLeft;
  }

  function updateHouseResidents(dt) {
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (!isLotBuilt(lot)) continue;
      const list = houseResidents.get(lot.id);
      if (!list) continue;

      for (const actor of list) {
        actor.timer -= dt;
        if (actor.activity === 'walk') {
          const dx = actor.targetGx - actor.gx;
          const dy = actor.targetGy - actor.gy;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.09) {
            actor.gx = actor.targetGx;
            actor.gy = actor.targetGy;
            if (actor.pendingActivity) {
              actor.activity = actor.pendingActivity;
              actor.pendingActivity = null;
              actor.timer = 7.0 + Math.random() * 5.0;
            } else {
              const nextAct = pickNextActivity(lot, actor, list);
              assignResidentActivity(lot, actor, nextAct);
            }
          } else {
            const step = 0.85 * dt;
            const prevW = isoToWorld(actor.gx, actor.gy);
            actor.gx += (dx / dist) * step;
            actor.gy += (dy / dist) * step;
            const nextW = isoToWorld(actor.gx, actor.gy);
            if (Math.abs(nextW.x - prevW.x) > 0.04) actor.facingLeft = nextW.x < prevW.x;
          }
        } else if (actor.timer <= 0) {
          const nextAct = pickNextActivity(lot, actor, list);
          assignResidentActivity(lot, actor, nextAct);
        }
      }
    }
  }

  function updateConstructionTimers(dt) {
    const now = Date.now();
    for (const lotId of Object.keys(TOWN_STATE.constructingLots)) {
      const info = TOWN_STATE.constructingLots[lotId];
      if (!info) continue;
      if (now >= info.endTime) {
        completeLotConstruction(lotId);
      }
    }

    for (const [lotId, prog] of lotRevealTimers.entries()) {
      const next = prog + dt * 1.65;
      if (next >= 1) lotRevealTimers.delete(lotId);
      else lotRevealTimers.set(lotId, next);
    }

    for (let i = buildDustBursts.length - 1; i >= 0; i--) {
      const p = buildDustBursts[i];
      p.life -= dt;
      if (p.life <= 0) {
        buildDustBursts.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy += (p.isCloud ? -8 : 55) * dt;
    }
  }

  function update(dt) {
    animTime += dt;

    updateLandlord(dt);
    updateHouseResidents(dt);
    updateConstructionTimers(dt);

    for (let i = clickRipples.length - 1; i >= 0; i--) {
      clickRipples[i].life -= dt;
      if (clickRipples[i].life <= 0) clickRipples.splice(i, 1);
    }

    if (focusedHouseId) {
      const lot = BUILDING_CONFIG.lotTemplates.find((l) => l.id === focusedHouseId);
      if (lot) {
        const target = computeHouseFocusCamera(lot);
        camera.targetX = target.x;
        camera.targetY = target.y;
        camera.targetZoom = target.zoom;
      }
    } else if (camera.followLandlord && !camera.isDragging) {
      camera.targetX = landlord.x;
      camera.targetY = landlord.y - 24;
    }

    const camSmooth = 1 - Math.exp(-8.5 * dt);
    camera.x += (camera.targetX - camera.x) * camSmooth;
    camera.y += (camera.targetY - camera.y) * camSmooth;
    camera.zoom += (camera.targetZoom - camera.zoom) * camSmooth;

    saveTimer += dt;
    if (saveTimer >= 4) {
      saveTimer = 0;
      saveTownState();
    }
  }

  // ==========================================================================
  // 6. ÁNH SÁNG NGÀY / CHIỀU / TỐI
  // ==========================================================================
  function getLightingPhase() {
    if (timePreviewOverride === 'night') return { mode: 'night', nightAlpha: 1, duskAlpha: 0 };
    if (timePreviewOverride === 'dusk') return { mode: 'dusk', nightAlpha: 0, duskAlpha: 1 };
    if (timePreviewOverride === 'day') return { mode: 'day', nightAlpha: 0, duskAlpha: 0 };

    const tInfo = global.ResidentsEngine?.getTimeInfo?.();
    if (!tInfo) return { mode: 'day', nightAlpha: 0, duskAlpha: 0 };

    const h = tInfo.hour + (tInfo.minute || 0) / 60;
    if (h >= 19.5 || h < 5.0) {
      return { mode: 'night', nightAlpha: 1, duskAlpha: 0 };
    }
    if (h >= 18.0 && h < 19.5) {
      const k = (h - 18.0) / 1.5;
      return { mode: 'night', nightAlpha: k, duskAlpha: 1 - k };
    }
    if (h >= 5.0 && h < 6.2) {
      const k = 1 - (h - 5.0) / 1.2;
      return { mode: 'night', nightAlpha: k, duskAlpha: (1 - k) * 0.4 };
    }
    if (h >= 16.5 && h < 18.0) {
      const k = (h - 16.5) / 1.5;
      return { mode: 'dusk', nightAlpha: 0, duskAlpha: k };
    }
    return { mode: 'day', nightAlpha: 0, duskAlpha: 0 };
  }

  // ==========================================================================
  // 7. TIỆN ÍCH VẼ CEL-SHADED 2.5D
  // ==========================================================================
  function setOutline(w = 1.6) {
    ctx.strokeStyle = BUILDING_CONFIG.palette.outline;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function fillPoly(points, fill, strokeW = 0) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      if (i === 0) ctx.moveTo(points[i].x, points[i].y);
      else ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setOutline(strokeW);
      ctx.stroke();
    }
  }

  function drawIsoQuad(gx, gy, w, d, fill, strokeW = 0, elev = 0) {
    const p0 = isoToWorld(gx, gy);
    const p1 = isoToWorld(gx + w, gy);
    const p2 = isoToWorld(gx + w, gy + d);
    const p3 = isoToWorld(gx, gy + d);
    if (elev !== 0) {
      p0.y -= elev; p1.y -= elev; p2.y -= elev; p3.y -= elev;
    }
    fillPoly([p0, p1, p2, p3], fill, strokeW);
  }

  function drawIsoBox(gx, gy, w, d, h, colors, strokeW = 1.4, baseElev = 0) {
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

    fillPoly(leftFace, colors.left, strokeW);
    fillPoly(rightFace, colors.right, strokeW);
    fillPoly(top, colors.top, strokeW);
  }

  function drawIsoWall(gx1, gy1, gx2, gy2, h, fill, strokeW = 1.6, baseElev = 0) {
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    fillPoly(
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

  function drawSoftShadowEllipse(x, y, rx, ry) {
    ctx.fillStyle = BUILDING_CONFIG.palette.shadow;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSpriteCached(charId, frame, worldX, worldY, scale = 0.84, flipX = false) {
    if (!global.ChibiSprites) return;
    let sprite = null;
    try {
      if (typeof global.ChibiSprites.getSprite === 'function') {
        sprite = global.ChibiSprites.getSprite(charId, frame);
      }
    } catch {
      return;
    }
    if (!sprite) return;

    const drawW = (global.ChibiSprites.DISPLAY_WIDTH || 64) * scale;
    const drawH = (global.ChibiSprites.DISPLAY_HEIGHT || 80) * scale;

    if (flipX) {
      ctx.save();
      ctx.translate(worldX, worldY);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, -drawW / 2, -drawH, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, worldX - drawW / 2, worldY - drawH, drawW, drawH);
    }
  }

  // ==========================================================================
  // 8. VẼ NỀN THỊ TRẤN 2.5D COZY CEL-SHADED
  // ==========================================================================
  function drawTownGround() {
    const P = BUILDING_CONFIG.palette;
    const R = BUILDING_CONFIG.roads;

    drawIsoBox(0, 0, ISO.mapCols, ISO.mapRows, 26, {
      top: P.grass,
      left: '#CBB89D',
      right: '#B19D83',
    }, 2.0, -26);

    drawIsoQuad(0.55, 0.65, 11.9, 5.45, P.grassLight, 0);
    drawIsoQuad(0.55, 10.05, 11.9, 5.75, P.grassLight, 0);
    drawIsoQuad(16.1, 0.65, 5.2, 5.45, P.grassLight, 0);
    drawIsoQuad(16.1, 10.05, 5.2, 5.75, P.grassLight, 0);

    drawIsoQuad(0.95, 1.05, 11.1, 0.7, 'rgba(154, 197, 126, 0.35)', 0);
    drawIsoQuad(0.95, 14.95, 11.1, 0.65, 'rgba(154, 197, 126, 0.35)', 0);

    drawWalkwayStrip(0, R.sidewalkNorthY1, ISO.mapCols, R.sidewalkNorthY2 - R.sidewalkNorthY1);
    drawWalkwayStrip(0, R.sidewalkSouthY1, ISO.mapCols, R.sidewalkSouthY2 - R.sidewalkSouthY1);
    drawWalkwayStrip(R.sidewalkWestX1, 0, R.sidewalkWestX2 - R.sidewalkWestX1, ISO.mapRows);
    drawWalkwayStrip(R.sidewalkEastX1, 0, R.sidewalkEastX2 - R.sidewalkEastX1, ISO.mapRows);

    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (!isLotBuilt(lot)) continue;
      const midX = lot.gx + lot.w * 0.5;
      if (lot.doorSide === 'south') {
        drawWalkwayStrip(midX - 0.65, lot.gy + lot.d - 0.05, 1.3, R.sidewalkNorthY1 - (lot.gy + lot.d) + 0.12);
      } else {
        drawWalkwayStrip(midX - 0.65, R.sidewalkSouthY2 - 0.08, 1.3, lot.gy - R.sidewalkSouthY2 + 0.15);
      }
    }

    drawIsoQuad(0, R.mainY1, ISO.mapCols, R.mainY2 - R.mainY1, P.road, 0);
    drawIsoQuad(R.crossX1, 0, R.crossX2 - R.crossX1, ISO.mapRows, P.road, 0);

    drawIsoQuad(0, R.mainY1, R.crossX1, 0.16, P.roadShade, 0);
    drawIsoQuad(R.crossX2, R.mainY1, ISO.mapCols - R.crossX2, 0.16, P.roadShade, 0);
    drawIsoQuad(R.crossX1, 0, 0.16, R.mainY1, P.roadShade, 0);
    drawIsoQuad(R.crossX1, R.mainY2, 0.16, ISO.mapRows - R.mainY2, P.roadShade, 0);

    const curbH = 4.2;
    const curbColors = { top: P.curbTop, left: P.curbFront, right: P.curbSide };
    drawIsoBox(0, R.mainY1 - 0.16, R.crossX1 - 0.14, 0.16, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2 + 0.14, R.mainY1 - 0.16, ISO.mapCols - (R.crossX2 + 0.14), 0.16, curbH, curbColors, 0.9);
    drawIsoBox(0, R.mainY2, R.crossX1 - 0.14, 0.16, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2 + 0.14, R.mainY2, ISO.mapCols - (R.crossX2 + 0.14), 0.16, curbH, curbColors, 0.9);

    drawIsoBox(R.crossX1 - 0.16, 0, 0.16, R.mainY1 - 0.14, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX1 - 0.16, R.mainY2 + 0.14, 0.16, ISO.mapRows - (R.mainY2 + 0.14), curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2, 0, 0.16, R.mainY1 - 0.14, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2, R.mainY2 + 0.14, 0.16, ISO.mapRows - (R.mainY2 + 0.14), curbH, curbColors, 0.9);

    ctx.save();
    ctx.strokeStyle = P.roadMark;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    const midMainY = (R.mainY1 + R.mainY2) / 2;
    for (let x = 0.45; x < ISO.mapCols - 0.45; x += 1.25) {
      if (x > R.crossX1 - 0.75 && x < R.crossX2 + 0.3) continue;
      const a = isoToWorld(x, midMainY);
      const b = isoToWorld(Math.min(ISO.mapCols - 0.35, x + 0.62), midMainY);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    const midCrossX = (R.crossX1 + R.crossX2) / 2;
    for (let y = 0.45; y < ISO.mapRows - 0.45; y += 1.25) {
      if (y > R.mainY1 - 0.75 && y < R.mainY2 + 0.3) continue;
      const a = isoToWorld(midCrossX, y);
      const b = isoToWorld(midCrossX, Math.min(ISO.mapRows - 0.35, y + 0.62));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    for (let i = 0; i < 4; i++) {
      const yBand = R.mainY1 + 0.22 + i * 0.42;
      drawIsoQuad(R.crossX1 - 0.62, yBand, 0.46, 0.22, P.roadMark, 0);
      drawIsoQuad(R.crossX2 + 0.16, yBand, 0.46, 0.22, P.roadMark, 0);
    }
    for (let i = 0; i < 3; i++) {
      const xBand = R.crossX1 + 0.2 + i * 0.46;
      drawIsoQuad(xBand, R.mainY1 - 0.6, 0.24, 0.44, P.roadMark, 0);
      drawIsoQuad(xBand, R.mainY2 + 0.16, 0.24, 0.44, P.roadMark, 0);
    }
    ctx.restore();

    for (const wf of BUILDING_CONFIG.wildflowers) {
      const pt = isoToWorld(wf.gx, wf.gy);
      ctx.fillStyle = '#97C57D';
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 1.5, 9, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(pt.x - 4, pt.y - 0.5, 2.2, 0, Math.PI * 2);
      ctx.arc(pt.x + 4.5, pt.y + 0.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F9E48E';
      ctx.beginPath();
      ctx.arc(pt.x + 0.5, pt.y - 2.2, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (isLotBuilt(lot)) {
        drawHouseYardAndDeckBase(lot);
      } else if (isLotConstructing(lot)) {
        drawConstructingLotGround(lot);
      } else if (isLotAvailableToBuild(lot)) {
        drawAvailableBuildLotGround(lot);
      } else {
        drawCleanLockedLotGround(lot);
      }
    }

    for (const rp of clickRipples) {
      const progress = 1 - rp.life / rp.maxLife;
      const pt = isoToWorld(rp.gx, rp.gy);
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.8;
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, 10 + progress * 24, 5 + progress * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWalkwayStrip(gx, gy, w, d) {
    const P = BUILDING_CONFIG.palette;
    drawIsoQuad(gx, gy, w, d, P.walkwayBorder, 0);
    const pad = 0.08;
    if (w > pad * 2 && d > pad * 2) {
      drawIsoQuad(gx + pad, gy + pad, w - pad * 2, d - pad * 2, P.walkway, 0);
    }
  }

  // ==========================================================================
  // 9. NHÀ TRỌ CẮT MỞ HAPPY CITIZENS: SÀN PHÂN KHU, TƯỜNG HẬU & MÁI NGÓI ĐỎ
  // ==========================================================================
  const DECK_H = 10;

  function getLotRevealScale(lotId) {
    if (!lotRevealTimers.has(lotId)) return 1;
    const t = lotRevealTimers.get(lotId);
    // Spring overshoot nhẹ: 0.25 -> 1.07 -> 1.0
    if (t < 0.65) {
      const k = t / 0.65;
      return 0.25 + 0.82 * (1 - Math.pow(1 - k, 3));
    }
    const k = (t - 0.65) / 0.35;
    return 1.07 - 0.07 * k;
  }

  function drawHouseYardAndDeckBase(lot) {
    const P = BUILDING_CONFIG.palette;
    const isFocused = focusedHouseId === lot.id;

    // Bóng đổ mềm dưới toàn bộ ngôi nhà
    drawIsoQuad(lot.gx + 0.16, lot.gy + 0.18, lot.w + 0.14, lot.d + 0.14, P.shadow, 0);

    // Khối sàn gỗ nâng cao (3 sắc độ)
    drawIsoBox(lot.gx, lot.gy, lot.w, lot.d, DECK_H, {
      top: P.deckTop,
      left: P.woodStepFront,
      right: P.woodStepSide,
    }, 1.5);

    // Vân ván sàn gỗ ấm bên trong phòng ngủ / sinh hoạt
    ctx.strokeStyle = P.deckPlank;
    ctx.lineWidth = 1.0;
    for (let s = 0.44; s < lot.d; s += 0.44) {
      const a = isoToWorld(lot.gx + 0.06, lot.gy + s);
      const b = isoToWorld(lot.gx + lot.w - 0.06, lot.gy + s);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - DECK_H);
      ctx.lineTo(b.x, b.y - DECK_H);
      ctx.stroke();
    }

    // Khu vực sàn gạch phòng tắm pastel (góc trái: gx + 0.04..1.32, gy + 1.38..3.04)
    const bx = lot.gx + 0.04;
    const by = lot.gy + 1.38;
    const bw = 1.28;
    const bd = lot.d - 1.42;
    drawIsoQuad(bx, by, bw, bd, P.bathTileA, 1.0, DECK_H);

    // Hoa văn caro gạch pastel cực xinh trong khu tắm
    const cols = 4;
    const rows = 5;
    const tw = bw / cols;
    const td = bd / rows;
    for (let cx = 0; cx < cols; cx++) {
      for (let cy = 0; cy < rows; cy++) {
        if ((cx + cy) % 2 === 0) {
          drawIsoQuad(bx + cx * tw, by + cy * td, tw, td, P.bathTileB, 0, DECK_H);
        }
      }
    }
    // Gờ ngăn nước mảnh bo quanh khu phòng tắm
    drawIsoBox(bx + bw - 0.05, by, 0.05, bd, 2.2, {
      top: '#FFFDF9', left: '#D4E4E8', right: '#BED4DA',
    }, 0.8, DECK_H);
    drawIsoBox(bx, by, bw, 0.05, 2.2, {
      top: '#FFFDF9', left: '#D4E4E8', right: '#BED4DA',
    }, 0.8, DECK_H);

    // 2 bậc tam cấp gỗ nâu trước cửa nhà
    const stepW = 0.92;
    const stepX = lot.gx + lot.w * 0.5 - stepW / 2;
    const stepCols = { top: P.woodStepTop, left: P.woodStepFront, right: P.woodStepSide };
    if (lot.doorSide === 'south') {
      drawIsoBox(stepX, lot.gy + lot.d, stepW, 0.34, 6.5, stepCols, 1.3);
      drawIsoBox(stepX, lot.gy + lot.d + 0.24, stepW, 0.32, 3.2, stepCols, 1.3);
    } else {
      drawIsoBox(stepX, lot.gy - 0.34, stepW, 0.34, 6.5, stepCols, 1.3);
      drawIsoBox(stepX, lot.gy - 0.56, stepW, 0.32, 3.2, stepCols, 1.3);
    }

    // Viền sáng dịu khi chuột rê qua nhà hoặc đang xem cận cảnh
    if (hoveredLotId === lot.id || isFocused) {
      drawIsoQuad(
        lot.gx - 0.04,
        lot.gy - 0.04,
        lot.w + 0.08,
        lot.d + 0.08,
        isFocused ? 'rgba(255, 245, 214, 0.14)' : 'rgba(255, 253, 249, 0.16)',
        0,
        DECK_H
      );
    }
  }

  function drawHouseBackPillarsAndWainscot(lot, lightPhase) {
    const P = BUILDING_CONFIG.palette;
    const postH = 62;
    const backWallH = 48; // Tường hậu sáng thoáng kiểu Happy Citizens để treo đèn ngủ, tranh & cửa sổ
    const isLit = lightPhase.nightAlpha > 0.2 || lightPhase.duskAlpha > 0.45;

    // 2 mặt tường hậu (trái-sau & phải-sau)
    drawIsoWall(lot.gx, lot.gy, lot.gx, lot.gy + lot.d, backWallH, P.wallBackLight, 1.5, DECK_H);
    drawIsoWall(lot.gx, lot.gy, lot.gx + lot.w, lot.gy, backWallH, P.wallBackShade, 1.5, DECK_H);

    // Phần ốp chân tường gỗ pastel (wainscot) ấm áp
    drawIsoWall(lot.gx, lot.gy, lot.gx, lot.gy + 1.38, 16, P.wainscotLight, 0.9, DECK_H);
    drawIsoWall(lot.gx, lot.gy + 1.38, lot.gx, lot.gy + lot.d, 22, '#D7EEF3', 0.9, DECK_H); // Ốp gạch tường phòng tắm
    drawIsoWall(lot.gx, lot.gy, lot.gx + lot.w, lot.gy, 16, P.wainscotShade, 0.9, DECK_H);

    // Viền chỉ tường phía trên
    drawIsoBox(lot.gx, lot.gy, 0.08, lot.d, 3, { top: '#DFC39F', left: '#C9A882', right: '#B89670' }, 0.9, DECK_H + backWallH);
    drawIsoBox(lot.gx, lot.gy, lot.w, 0.08, 3, { top: '#DFC39F', left: '#C9A882', right: '#B89670' }, 0.9, DECK_H + backWallH);

    // Khung tranh nhỏ dễ thương trên tường trái-sau (gần bếp)
    drawIsoWall(lot.gx + 0.02, lot.gy + 0.48, lot.gx + 0.02, lot.gy + 0.96, 14, '#FFFDF9', 1.1, DECK_H + 24);
    drawIsoWall(lot.gx + 0.03, lot.gy + 0.56, lot.gx + 0.03, lot.gy + 0.88, 9, '#F3C6C6', 0, DECK_H + 26.5);

    // Cửa sổ kính ấm áp trên tường phải-sau (cạnh góc tủ đầu giường / cây)
    drawIsoWall(lot.gx + 2.28, lot.gy + 0.02, lot.gx + 2.86, lot.gy + 0.02, 20, '#E3C39B', 1.3, DECK_H + 20);
    drawIsoWall(lot.gx + 2.34, lot.gy + 0.03, lot.gx + 2.80, lot.gy + 0.03, 15, isLit ? '#FFE59A' : '#CFE9F5', 1.0, DECK_H + 22.5);
    // Song cửa sổ chữ thập
    const wMidTop = isoToWorld(lot.gx + 2.57, lot.gy + 0.03);
    const wLeft = isoToWorld(lot.gx + 2.34, lot.gy + 0.03);
    const wRight = isoToWorld(lot.gx + 2.80, lot.gy + 0.03);
    setOutline(1.0);
    ctx.beginPath();
    ctx.moveTo(wMidTop.x, wMidTop.y - DECK_H - 22.5);
    ctx.lineTo(wMidTop.x, wMidTop.y - DECK_H - 37.5);
    ctx.moveTo(wLeft.x, wLeft.y - DECK_H - 30);
    ctx.lineTo(wRight.x, wRight.y - DECK_H - 30);
    ctx.stroke();

    // 3 cột góc sau trắng kem thanh mảnh
    const pSize = 0.14;
    const pCols = { top: '#FFFDF9', left: P.pillarLight, right: P.pillarShade };
    drawIsoBox(lot.gx, lot.gy, pSize, pSize, postH, pCols, 1.2, DECK_H);
    drawIsoBox(lot.gx + lot.w - pSize, lot.gy, pSize, pSize, postH, pCols, 1.2, DECK_H);
    drawIsoBox(lot.gx, lot.gy + lot.d - pSize, pSize, pSize, postH, pCols, 1.2, DECK_H);
  }

  function drawHouseFrontPillarAndCoralRoof(lot, lightPhase) {
    const P = BUILDING_CONFIG.palette;
    const postH = 62;
    const roofEaveY = DECK_H + postH;
    const roofPeakH = 32;
    const isFocused = focusedHouseId === lot.id;

    // Khi zoom cận cảnh vào ngôi nhà, ẩn nhẹ cột trước và nâng gọn mái cắt mở để KHÔNG che khuất 10 món nội thất
    ctx.save();
    if (isFocused) {
      ctx.globalAlpha = 0.34;
    }

    const pSize = 0.14;
    drawIsoBox(lot.gx + lot.w - pSize, lot.gy + lot.d - pSize, pSize, pSize, postH, {
      top: '#FFFDF9',
      left: P.pillarLight,
      right: P.pillarShade,
    }, 1.2, DECK_H);

    const c1 = isoToWorld(lot.gx + lot.w, lot.gy);
    const c2 = isoToWorld(lot.gx + lot.w, lot.gy + lot.d);
    const c3 = isoToWorld(lot.gx, lot.gy + lot.d);
    ctx.strokeStyle = '#EFE7D8';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(c3.x, c3.y - roofEaveY);
    ctx.lineTo(c2.x, c2.y - roofEaveY);
    ctx.lineTo(c1.x, c1.y - roofEaveY);
    ctx.stroke();
    ctx.restore();

    // Mái ngói đỏ san hô pastel ôm gọn phía sau (khi focus thu gọn mái lên mép tường sau giống Happy Citizens!)
    const ov = 0.18;
    const frontCut = isFocused ? 0.24 : 0.48;
    const rBackL = isoToWorld(lot.gx - ov, lot.gy + lot.d * frontCut);
    const rBackTop = isoToWorld(lot.gx - ov, lot.gy - ov);
    const rBackR = isoToWorld(lot.gx + lot.w + ov, lot.gy - ov);
    const rFrontR = isoToWorld(lot.gx + lot.w + ov, lot.gy + lot.d * frontCut);

    const ridgeLeft = isoToWorld(lot.gx - ov, lot.gy + lot.d * 0.10);
    const ridgeRight = isoToWorld(lot.gx + lot.w + ov, lot.gy + lot.d * 0.10);
    const rL = { x: ridgeLeft.x, y: ridgeLeft.y - roofEaveY - roofPeakH };
    const rR = { x: ridgeRight.x, y: ridgeRight.y - roofEaveY - roofPeakH };

    const eaveBL = { x: rBackL.x, y: rBackL.y - roofEaveY + 3 };
    const eaveBT = { x: rBackTop.x, y: rBackTop.y - roofEaveY + 3 };
    const eaveBR = { x: rBackR.x, y: rBackR.y - roofEaveY + 3 };
    const eaveFR = { x: rFrontR.x, y: rFrontR.y - roofEaveY + 3 };

    const roofBright = lot.roofLight || P.roofLight;
    const roofDark = lot.roofDark || P.roofDark;

    fillPoly([rL, rR, eaveBR, eaveBT], roofDark, 1.8);
    fillPoly([rL, rR, eaveFR, eaveBL], roofBright, 1.8);

    ctx.save();
    ctx.strokeStyle = 'rgba(154, 48, 52, 0.24)';
    ctx.lineWidth = 1.2;
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const x1 = rL.x + (rR.x - rL.x) * t;
      const y1 = rL.y + (rR.y - rL.y) * t;
      const x2 = eaveBL.x + (eaveFR.x - eaveBL.x) * t;
      const y2 = eaveBL.y + (eaveFR.y - eaveBL.y) * t;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();

    fillPoly([rR, eaveBR, eaveFR], '#FBF5EC', 1.7);
    const gCenter = {
      x: (rR.x + eaveBR.x + eaveFR.x) / 3,
      y: (rR.y + eaveBR.y + eaveFR.y) / 3 + 1.5,
    };
    const isLit = lightPhase.nightAlpha > 0.2 || lightPhase.duskAlpha > 0.5;
    ctx.fillStyle = isLit ? '#FFE79A' : '#DCEEF5';
    setOutline(1.2);
    ctx.beginPath();
    ctx.arc(gCenter.x, gCenter.y - 2, 5.0, Math.PI, 0);
    ctx.lineTo(gCenter.x + 5.0, gCenter.y + 3.5);
    ctx.lineTo(gCenter.x - 5.0, gCenter.y + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = P.roofTrim;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(eaveBL.x + 1, eaveBL.y + 1);
    ctx.lineTo(eaveFR.x - 1, eaveFR.y + 1);
    ctx.stroke();
    setOutline(1.5);
    ctx.beginPath();
    ctx.moveTo(rL.x, rL.y); ctx.lineTo(rR.x, rR.y);
    ctx.stroke();

    // Ống khói trắng
    drawIsoBox(lot.gx + 0.35, lot.gy + 0.14, 0.36, 0.36, 15, {
      top: '#FFFDF9',
      left: '#F2ECE2',
      right: '#DDD5C9',
    }, 1.3, roofEaveY + roofPeakH - 12);
    drawIsoQuad(lot.gx + 0.42, lot.gy + 0.21, 0.22, 0.22, '#8F7E74', 0, roofEaveY + roofPeakH + 3);

    // Biển tên nhà (S. Villa A, S. Villa B...)
    if (!isFocused) {
      const tagPt = { x: (rL.x + rR.x) * 0.5, y: (rL.y + rR.y) * 0.5 - 12 };
      ctx.save();
      ctx.font = '800 10.5px "Nunito", sans-serif';
      const tw = Math.max(62, ctx.measureText(lot.code).width + 16);
      ctx.fillStyle = '#FFFDF9';
      setOutline(1.4);
      ctx.beginPath();
      ctx.roundRect(tagPt.x - tw / 2, tagPt.y - 9.5, tw, 19, 9.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.outline;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lot.code, tagPt.x, tagPt.y + 0.5);
      ctx.restore();
    }
  }

  // Nội thất dự phòng (chỉ dùng nếu upgrades.js chưa tải)
  function drawIsoBedBase(lot) {
    const bx = lot.gx + 1.14;
    const by = lot.gy + 0.18;
    drawIsoBox(bx, by, 0.98, 1.14, 10, { top: '#FFFDF9', left: '#D6AC84', right: '#BC9069' }, 1.3, DECK_H);
    drawIsoBox(bx, by, 0.98, 0.16, 20, { top: '#E3BA92', left: '#CC9E74', right: '#B3865E' }, 1.2, DECK_H);
  }

  // --- HÀNG RÀO BỤI CÂY XANH BO CHỮ U ---
  function drawRoundedHedgeSegment(gx1, gy1, gx2, gy2) {
    const P = BUILDING_CONFIG.palette;
    const dist = Math.hypot(gx2 - gx1, gy2 - gy1);
    const steps = Math.max(3, Math.round(dist * 3.4));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push(isoToWorld(gx1 + (gx2 - gx1) * t, gy1 + (gy2 - gy1) * t));
    }

    for (const p of pts) {
      drawSoftShadowEllipse(p.x + 2, p.y + 3, 11, 5.5);
    }

    ctx.save();
    setOutline(1.4);
    for (const p of pts) {
      ctx.fillStyle = P.hedgeBody;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 6.5, 9.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const p of pts) {
      ctx.fillStyle = P.hedgeTop;
      ctx.beginPath();
      ctx.arc(p.x - 1.2, p.y - 9.2, 7.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 10. LÔ ĐẤT TRỐNG CÓ DẤU `+` TRẮNG SÁNG, ĐÁM MÂY THI CÔNG & LÔ KHÓA
  // ==========================================================================
  function drawAvailableBuildLotGround(lot) {
    const isHover = hoveredLotId === lot.id;
    drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, isHover ? '#E4F1D1' : '#D5E9BD', 0);
    drawIsoQuad(lot.gx + 0.14, lot.gy + 0.14, lot.w - 0.28, lot.d - 0.28, isHover ? '#F3F9E8' : '#E7F3D8', 0);

    // Viền nét đứt trắng sáng nổi bật báo hiệu đất sẵn sàng xây nhà mới
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = isHover ? '#FFFFFF' : 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = isHover ? 2.6 : 2.1;
    const p0 = isoToWorld(lot.gx + 0.12, lot.gy + 0.12);
    const p1 = isoToWorld(lot.gx + lot.w - 0.12, lot.gy + 0.12);
    const p2 = isoToWorld(lot.gx + lot.w - 0.12, lot.gy + lot.d - 0.12);
    const p3 = isoToWorld(lot.gx + 0.12, lot.gy + lot.d - 0.12);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawAvailableBuildLotPlusSign(lot) {
    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const isHover = hoveredLotId === lot.id;
    const pulse = 1 + Math.sin(animTime * 3.4 + lot.gx) * 0.08;
    const bob = Math.sin(animTime * 2.6 + lot.gx) * 3.2;
    const cy = center.y - 24 + bob;

    ctx.save();
    // Hào quang trắng dịu tỏa sáng dưới ô đất
    const glow = ctx.createRadialGradient(center.x, cy, 6, center.x, cy, 42 * pulse);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    glow.addColorStop(0.55, 'rgba(255, 255, 255, 0.25)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(center.x, cy, 42 * pulse, 0, Math.PI * 2);
    ctx.fill();

    drawSoftShadowEllipse(center.x, center.y + 4, 24, 10);

    // Đĩa tròn pastel xanh dịu nâng dấu `+` màu trắng sáng nổi bật
    ctx.translate(center.x, cy);
    ctx.scale(isHover ? 1.12 : pulse, isHover ? 1.12 : pulse);

    ctx.fillStyle = isHover ? '#8DB882' : 'rgba(130, 178, 122, 0.92)';
    setOutline(2.0);
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dấu `+` màu trắng sáng nổi bật (bo tròn, có bóng nhẹ)
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(-4.5, -13.5, 9, 27, 4.5);
    ctx.roundRect(-13.5, -4.5, 27, 9, 4.5);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();

    // Nhãn gọn dưới dấu +: "Xây S. Villa D · 60 xu"
    const label = `Xây ${lot.code} · ${lot.buildCost || 60} xu`;
    ctx.save();
    ctx.font = '800 11.5px "Nunito", sans-serif';
    const bw = Math.max(106, ctx.measureText(label).width + 18);
    ctx.fillStyle = '#FFFDF9';
    setOutline(1.5);
    ctx.beginPath();
    ctx.roundRect(center.x - bw / 2, center.y + 8, bw, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = BUILDING_CONFIG.palette.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, center.x, center.y + 19.5);
    ctx.restore();
  }

  function drawConstructingLotGround(lot) {
    drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, '#DFD2B8', 0);
    drawIsoQuad(lot.gx + 0.14, lot.gy + 0.14, lot.w - 0.28, lot.d - 0.28, '#EADFC8', 0);
    // Móng gỗ đang dựng bên dưới đám mây bụi
    drawIsoBox(lot.gx + 0.25, lot.gy + 0.25, lot.w - 0.5, lot.d - 0.5, 6, {
      top: '#D8B78E', left: '#BE9A70', right: '#A6835B',
    }, 1.2);
  }

  function drawConstructingCloudAndTimer(lot) {
    const info = TOWN_STATE.constructingLots[lot.id];
    if (!info) return;
    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const remainMs = Math.max(0, info.endTime - Date.now());
    const remainSec = Math.ceil(remainMs / 1000);
    const pct = clamp(1 - remainMs / (info.duration * 1000), 0, 1);

    drawSoftShadowEllipse(center.x, center.y + 6, 62, 26);

    // Đám mây bụi trắng bồng bềnh thi công xoay cuộn liên tục
    const puffs = [
      { ox: -36, oy: -18, r: 22, spd: 2.8, ph: 0.0 },
      { ox: 34,  oy: -16, r: 21, spd: 3.1, ph: 1.2 },
      { ox: -16, oy: -36, r: 25, spd: 2.5, ph: 2.1 },
      { ox: 18,  oy: -34, r: 24, spd: 2.9, ph: 3.4 },
      { ox: 0,   oy: -14, r: 27, spd: 2.4, ph: 0.7 },
      { ox: -24, oy: -6,  r: 18, spd: 3.4, ph: 4.1 },
      { ox: 26,  oy: -5,  r: 18, spd: 3.2, ph: 5.0 },
      { ox: 0,   oy: -44, r: 21, spd: 2.7, ph: 1.8 },
    ];

    ctx.save();
    // Lớp viền & bóng kem mềm dưới đám mây
    for (const p of puffs) {
      const dx = Math.cos(animTime * p.spd + p.ph) * 4.5;
      const dy = Math.sin(animTime * (p.spd + 0.6) + p.ph) * 4.0;
      const rr = p.r * (0.92 + Math.sin(animTime * 4.2 + p.ph) * 0.1);
      ctx.fillStyle = '#EFE9E0';
      setOutline(1.7);
      ctx.beginPath();
      ctx.arc(center.x + p.ox + dx, center.y + p.oy + dy, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Lớp mây trắng tinh khôi bồng bềnh phía trên
    for (const p of puffs) {
      const dx = Math.cos(animTime * p.spd + p.ph) * 4.5;
      const dy = Math.sin(animTime * (p.spd + 0.6) + p.ph) * 4.0;
      const rr = p.r * 0.88 * (0.94 + Math.sin(animTime * 4.2 + p.ph) * 0.08);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(center.x + p.ox + dx - 1.5, center.y + p.oy + dy - 2.5, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Các hạt bụi nhỏ & tia sao thi công bật ra xung quanh mây
    for (let i = 0; i < 6; i++) {
      const a = animTime * 2.2 + (Math.PI * 2 * i) / 6;
      const dist = 48 + Math.sin(animTime * 5 + i) * 7;
      const px = center.x + Math.cos(a) * dist;
      const py = center.y - 24 + Math.sin(a) * (dist * 0.45);
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#FFE48E';
      setOutline(1.1);
      ctx.beginPath();
      ctx.arc(px, py, i % 2 === 0 ? 5.2 : 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Biểu tượng búa nhỏ nhún nhịp giữa mây
    const hammerSwing = Math.sin(animTime * 9.5) * 0.35;
    ctx.save();
    ctx.translate(center.x, center.y - 26);
    ctx.rotate(hammerSwing);
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔨', 0, 0);
    ctx.restore();

    // Đồng hồ đếm ngược nhỏ + thanh tiến trình
    const mm = String(Math.floor(remainSec / 60)).padStart(2, '0');
    const ss = String(remainSec % 60).padStart(2, '0');
    const timerY = center.y - 76;

    ctx.fillStyle = 'rgba(255, 253, 249, 0.96)';
    setOutline(1.6);
    ctx.beginPath();
    ctx.roundRect(center.x - 54, timerY - 14, 108, 28, 14);
    ctx.fill();
    ctx.stroke();

    // Thanh tiến độ xanh pastel bên dưới chữ
    ctx.fillStyle = '#EAE2D7';
    ctx.beginPath();
    ctx.roundRect(center.x - 42, timerY + 6, 84, 4.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#8DB882';
    ctx.beginPath();
    ctx.roundRect(center.x - 42, timerY + 6, Math.max(4, 84 * pct), 4.5, 2.5);
    ctx.fill();

    ctx.fillStyle = BUILDING_CONFIG.palette.outline;
    ctx.font = '800 11.5px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`⏱ ${mm}:${ss}`, center.x, timerY - 2);

    // Nút nhỏ nhắc "⚡ 2 từ · Xong ngay"
    const fastY = center.y - 104 + Math.sin(animTime * 4) * 2;
    const fastTxt = '⚡ 2 từ · Xong ngay';
    const fw = Math.max(114, ctx.measureText(fastTxt).width + 18);
    ctx.fillStyle = '#F6DF9B';
    setOutline(1.5);
    ctx.beginPath();
    ctx.roundRect(center.x - fw / 2, fastY - 11, fw, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = BUILDING_CONFIG.palette.outline;
    ctx.fillText(fastTxt, center.x, fastY + 0.5);

    ctx.restore();
  }

  function drawCleanLockedLotGround(lot) {
    drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, '#D9DFC0', 0);
    drawIsoQuad(lot.gx + 0.16, lot.gy + 0.16, lot.w - 0.32, lot.d - 0.32, '#E5DFC5', 0);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(128, 114, 94, 0.35)';
    ctx.lineWidth = 1.4;
    const p0 = isoToWorld(lot.gx + 0.12, lot.gy + 0.12);
    const p1 = isoToWorld(lot.gx + lot.w - 0.12, lot.gy + 0.12);
    const p2 = isoToWorld(lot.gx + lot.w - 0.12, lot.gy + lot.d - 0.12);
    const p3 = isoToWorld(lot.gx + 0.12, lot.gy + lot.d - 0.12);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawSmallWoodenFence(gx1, gy1, gx2, gy2) {
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    drawSoftShadowEllipse((a.x + b.x) * 0.5 + 2, (a.y + b.y) * 0.5 + 2.5, 22, 6);

    setOutline(2.2);
    ctx.strokeStyle = '#7D5C43';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - 17);
    ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - 17);
    ctx.stroke();

    for (const [topOff, botOff, fill] of [[15, 10.5, '#CFA67C'], [8.5, 4.5, '#BC9167']]) {
      fillPoly(
        [
          { x: a.x, y: a.y - topOff },
          { x: b.x, y: b.y - topOff },
          { x: b.x, y: b.y - botOff },
          { x: a.x, y: a.y - botOff },
        ],
        fill,
        1.2
      );
    }
  }

  function drawCleanLockedLotProps(lot) {
    const P = BUILDING_CONFIG.palette;
    const edgeY = lot.doorSide === 'north' ? lot.gy + 0.08 : lot.gy + lot.d - 0.08;

    drawSmallWoodenFence(lot.gx + 0.25, edgeY, lot.gx + 1.15, edgeY);
    drawSmallWoodenFence(lot.gx + lot.w - 1.15, edgeY, lot.gx + lot.w - 0.25, edgeY);

    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const bob = Math.sin(animTime * 2.2 + lot.gx) * 1.8;
    const cy = center.y - 14 + bob;
    const label = `Lv.${lot.unlockLevel} Mở`;

    ctx.save();
    drawSoftShadowEllipse(center.x, center.y + 4, 24, 9);

    ctx.font = '800 12.5px "Nunito", sans-serif';
    const bw = Math.max(92, ctx.measureText(label).width + 40);
    const bh = 30;
    ctx.fillStyle = hoveredLotId === lot.id ? '#FFF7DC' : 'rgba(54, 62, 78, 0.88)';
    setOutline(1.8);
    ctx.beginPath();
    ctx.roundRect(center.x - bw / 2, cy - bh / 2, bw, bh, 15);
    ctx.fill();
    ctx.stroke();

    const sx = center.x - bw / 2 + 16;
    ctx.fillStyle = '#F7CF5B';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 8.2 : 3.8;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(sx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(sx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    setOutline(1.2);
    ctx.stroke();

    ctx.fillStyle = hoveredLotId === lot.id ? P.outline : '#FFFDF9';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, sx + 13, cy + 0.5);
    ctx.restore();
  }

  // ==========================================================================
  // 11. VẼ CƯ DÂN SINH HOẠT SỐNG ĐỘNG TRONG NHÀ (NGỦ zZ, TẮM BỌT, ĐT, ĂN)
  // ==========================================================================
  function drawAnimatedHouseResident(lot, actor) {
    const pt = isoToWorld(actor.gx, actor.gy);
    const baseY = pt.y - DECK_H;

    if (actor.activity === 'sleep') {
      // Nằm ngủ êm trên giường kèm chăn đắp pastel & chữ zZ bay lên
      ctx.save();
      ctx.translate(pt.x + 2, baseY - 14);
      ctx.rotate(-0.42);
      drawSpriteCached(actor.spriteId, 'sit', 0, 14, 0.66, false);
      ctx.restore();

      // Nếp chăn đắp ấm nhẹ che nửa thân dưới
      ctx.save();
      ctx.fillStyle = 'rgba(247, 198, 208, 0.88)';
      setOutline(1.1);
      ctx.beginPath();
      ctx.ellipse(pt.x + 8, baseY - 11, 13, 7, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hiệu ứng chữ z, Z, zZ bay lên nhịp nhàng
      ctx.font = '900 10.5px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const cycle = (animTime * 0.72 + i * 0.33 + actor.phase) % 1;
        const zx = pt.x - 4 + Math.sin(cycle * Math.PI * 2) * 5 + i * 5;
        const zy = baseY - 28 - cycle * 26;
        ctx.globalAlpha = Math.sin(cycle * Math.PI);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#FFFDF9';
        const txt = i === 2 ? 'zZ' : (i === 1 ? 'Z' : 'z');
        ctx.strokeText(txt, zx, zy);
        ctx.fillStyle = '#5C4B43';
        ctx.fillText(txt, zx, zy);
      }
      ctx.restore();
      return;
    }

    if (actor.activity === 'bath') {
      // Ngồi ngâm mình trong bồn tắm gỗ đầy bọt trắng bồng bềnh
      ctx.save();
      // Cắt nhẹ phần chân để cư dân trông thật sự đang ngâm trong bồn gỗ
      ctx.beginPath();
      ctx.rect(pt.x - 32, baseY - 68, 64, 52);
      ctx.clip();
      drawSpriteCached(actor.spriteId, 'sit', pt.x, baseY + 6, 0.72, actor.facingLeft);
      ctx.restore();

      // Lớp bọt trắng bồng bềnh nổi phía trước ngực + bong bóng bay lên
      ctx.save();
      const foam = [[-12, -16, 6.2], [-4, -18, 7.2], [5, -17, 6.8], [13, -15, 5.8], [0, -13, 6.5]];
      setOutline(1.0);
      for (let i = 0; i < foam.length; i++) {
        const [ox, oy, r] = foam[i];
        const bob = Math.sin(animTime * 3.1 + i + actor.phase) * 1.2;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(pt.x + ox, baseY + oy + bob, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Bong bóng xà phòng lấp lánh bay lên
      for (let i = 0; i < 3; i++) {
        const cycle = (animTime * 0.65 + i * 0.34 + actor.phase) % 1;
        const bx = pt.x - 6 + i * 7 + Math.sin(cycle * 6) * 3.5;
        const by = baseY - 24 - cycle * 24;
        ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.9;
        ctx.fillStyle = 'rgba(232, 249, 255, 0.85)';
        ctx.strokeStyle = '#9BCAD8';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(bx, by, 2.8 + (i % 2), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (actor.activity === 'eat') {
      // Ngồi ăn ngon lành trên ghế đẩu bên bàn ăn
      const chew = Math.sin(animTime * 8.5 + actor.phase) * 1.0;
      drawSoftShadowEllipse(pt.x, baseY + 2, 11, 5);
      drawSpriteCached(actor.spriteId, 'sit', pt.x, baseY + 4 + chew, 0.75, true);

      // Bong bóng nhỏ món ăn / vị ngon
      const pulse = Math.sin(animTime * 2.6 + actor.phase);
      if (pulse > -0.2) {
        ctx.save();
        const by = baseY - 52 + Math.sin(animTime * 3.5) * 2;
        ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
        setOutline(1.2);
        ctx.beginPath();
        ctx.roundRect(pt.x + 6, by - 10, 22, 18, 9);
        ctx.fill();
        ctx.stroke();
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🍜', pt.x + 17, by - 0.5);
        ctx.restore();
      }
      return;
    }

    if (actor.activity === 'phone') {
      // Ngồi thư giãn bấm điện thoại phát ánh sáng dịu
      drawSoftShadowEllipse(pt.x, baseY + 2, 12, 5.5);
      drawSpriteCached(actor.spriteId, 'sit', pt.x, baseY + 5, 0.76, actor.facingLeft);

      const dir = actor.facingLeft ? -1 : 1;
      const px = pt.x + dir * 10;
      const py = baseY - 19 + Math.sin(animTime * 4.5 + actor.phase) * 0.8;
      ctx.save();
      // Ánh sáng màn hình điện thoại
      const glow = ctx.createRadialGradient(px, py, 1, px, py, 12);
      glow.addColorStop(0, 'rgba(186, 232, 255, 0.75)');
      glow.addColorStop(1, 'rgba(186, 232, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, 12, 0, Math.PI * 2);
      ctx.fill();

      // Thân máy điện thoại nhỏ xinh
      ctx.fillStyle = '#5C4B43';
      ctx.beginPath();
      ctx.roundRect(px - 3.5, py - 5, 7, 10, 1.8);
      ctx.fill();
      ctx.fillStyle = '#D6F2FF';
      ctx.fillRect(px - 2.4, py - 3.8, 4.8, 7.2);

      // Bong bóng tin nhắn nhỏ
      const blink = Math.sin(animTime * 3.0 + actor.phase);
      if (blink > 0.1) {
        const by = baseY - 54 + Math.sin(animTime * 4) * 1.5;
        ctx.fillStyle = '#FFFDF9';
        setOutline(1.1);
        ctx.beginPath();
        ctx.roundRect(pt.x - 11, by - 8, 22, 15, 7.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9DC095';
        ctx.beginPath();
        ctx.arc(pt.x - 4.5, by - 0.5, 1.6, 0, Math.PI * 2);
        ctx.arc(pt.x, by - 0.5, 1.6, 0, Math.PI * 2);
        ctx.arc(pt.x + 4.5, by - 0.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Mặc định: đi bộ nhẹ nhàng trong nhà
    drawSoftShadowEllipse(pt.x, baseY + 2, 11, 5);
    const frame = Math.floor(animTime * 4.8 + actor.phase) % 2 === 0 ? 'walk1' : 'walk2';
    drawSpriteCached(actor.spriteId, frame, pt.x, baseY + 5, 0.76, actor.facingLeft);
  }

  // ==========================================================================
  // 12. CÂY CẢNH, ĐÈN CONG, GHẾ GỖ & BỒN HOA
  // ==========================================================================
  function drawScenicTree(tree) {
    const P = BUILDING_CONFIG.palette;
    const pt = isoToWorld(tree.gx, tree.gy);
    const s = tree.size || 1;
    const sway = Math.sin(animTime * 1.45 + tree.gx * 0.8 + tree.gy * 0.5) * 1.3;

    drawSoftShadowEllipse(pt.x + 3, pt.y + 3, 20 * s, 9.5 * s);

    ctx.save();
    setOutline(1.55);

    if (tree.kind === 'sakura') {
      ctx.fillStyle = '#9C735B';
      ctx.beginPath();
      ctx.roundRect(pt.x - 4.2 * s, pt.y - 25 * s, 8.4 * s, 26 * s, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = P.sakuraShade;
      ctx.beginPath();
      ctx.arc(pt.x - 11.5 * s + sway * 0.6, pt.y - 28 * s, 12 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 11.5 * s + sway * 0.6, pt.y - 27 * s, 11.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = P.sakuraBody;
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 38 * s, 16 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = P.sakuraHighlight;
      ctx.beginPath();
      ctx.arc(pt.x - 4.5 * s + sway, pt.y - 43 * s, 9.2 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 6 * s + sway, pt.y - 37 * s, 6.2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (tree.kind === 'cypress') {
      ctx.fillStyle = '#8F6A52';
      ctx.beginPath();
      ctx.roundRect(pt.x - 3.2 * s, pt.y - 16 * s, 6.4 * s, 17 * s, 2.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#569454';
      ctx.beginPath();
      ctx.moveTo(pt.x + sway, pt.y - 60 * s);
      ctx.bezierCurveTo(pt.x + 13 * s + sway * 0.4, pt.y - 38 * s, pt.x + 14 * s, pt.y - 14 * s, pt.x, pt.y - 12 * s);
      ctx.bezierCurveTo(pt.x - 14 * s, pt.y - 14 * s, pt.x - 13 * s + sway * 0.4, pt.y - 38 * s, pt.x + sway, pt.y - 60 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#73B86A';
      ctx.beginPath();
      ctx.moveTo(pt.x + sway, pt.y - 57 * s);
      ctx.bezierCurveTo(pt.x - 10 * s + sway * 0.4, pt.y - 38 * s, pt.x - 10 * s, pt.y - 18 * s, pt.x - 1 * s, pt.y - 15 * s);
      ctx.bezierCurveTo(pt.x + 2 * s, pt.y - 30 * s, pt.x + 2 * s + sway * 0.6, pt.y - 44 * s, pt.x + sway, pt.y - 57 * s);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#A1785B';
      ctx.beginPath();
      ctx.roundRect(pt.x - 4.2 * s, pt.y - 25 * s, 8.4 * s, 26 * s, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#5E9B59';
      ctx.beginPath();
      ctx.arc(pt.x - 10.5 * s + sway * 0.6, pt.y - 29 * s, 11.5 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 10.5 * s + sway * 0.6, pt.y - 28 * s, 11 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#79BC6E';
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 39 * s, 15.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9CD48C';
      ctx.beginPath();
      ctx.arc(pt.x - 4.5 * s + sway, pt.y - 44 * s, 8.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawFlowerBed(bed) {
    const pt = isoToWorld(bed.gx, bed.gy);
    drawSoftShadowEllipse(pt.x + 1.5, pt.y + 2, 16, 7.5);
    ctx.save();
    setOutline(1.25);
    ctx.fillStyle = '#E8E3D8';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 1, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6FB064';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 3.5, 12.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [ox, oy, c] of [[-6, -4, bed.c1], [0, -6.5, bed.c2], [6.5, -4, bed.c1], [-2, -2.5, bed.c2], [4, -2, bed.c1]]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(pt.x + ox, pt.y + oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCurvedStreetLamp(lamp, lightPhase) {
    const pt = isoToWorld(lamp.gx, lamp.gy);
    const dir = lamp.flip ? -1 : 1;
    const isLit = lightPhase.nightAlpha > 0.15 || lightPhase.duskAlpha > 0.45;

    drawSoftShadowEllipse(pt.x + 2, pt.y + 2, 9.5, 4.5);
    drawIsoBox(lamp.gx - 0.1, lamp.gy - 0.1, 0.2, 0.2, 6, {
      top: '#C7CCD6',
      left: '#A8AFBC',
      right: '#8F96A4',
    }, 1.1);

    ctx.save();
    ctx.strokeStyle = '#9BA2B0';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - 5);
    ctx.lineTo(pt.x, pt.y - 46);
    ctx.quadraticCurveTo(pt.x, pt.y - 57, pt.x + dir * 11, pt.y - 55);
    ctx.stroke();

    setOutline(1.2);
    ctx.beginPath();
    ctx.moveTo(pt.x - 1.5, pt.y - 5);
    ctx.lineTo(pt.x - 1.5, pt.y - 46);
    ctx.stroke();

    const bx = pt.x + dir * 11;
    const by = pt.y - 51;
    ctx.fillStyle = isLit ? '#FFE78D' : '#F4F1E8';
    setOutline(1.3);
    ctx.beginPath();
    ctx.arc(bx, by, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#868E9D';
    ctx.beginPath();
    ctx.arc(bx, by - 2.5, 6.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWoodenBench(bench) {
    const isH = bench.dir === 'h';
    const w = isH ? 0.96 : 0.44;
    const d = isH ? 0.44 : 0.96;
    const gx = bench.gx - w / 2;
    const gy = bench.gy - d / 2;

    drawIsoQuad(gx + 0.08, gy + 0.1, w, d, BUILDING_CONFIG.palette.shadow, 0);
    drawIsoBox(gx + 0.08, gy + 0.08, isH ? 0.14 : w - 0.16, isH ? d - 0.16 : 0.14, 6, {
      top: '#8F96A4', left: '#7B8290', right: '#6A707E',
    }, 1.1);
    drawIsoBox(
      isH ? gx + w - 0.22 : gx + 0.08,
      isH ? gy + 0.08 : gy + d - 0.22,
      isH ? 0.14 : w - 0.16,
      isH ? d - 0.16 : 0.14,
      6,
      { top: '#8F96A4', left: '#7B8290', right: '#6A707E' },
      1.1
    );
    drawIsoBox(gx, gy, w, d, 4.2, {
      top: '#DFB68A',
      left: '#C59A6E',
      right: '#AF845A',
    }, 1.3, 6);
  }

  // ==========================================================================
  // 13. LỚP PHỦ ÁNH SÁNG NGÀY / CHIỀU / TỐI & BỤI BUNG NHÀ MỚI
  // ==========================================================================
  function drawAtmosphereAndNightLights(lightPhase) {
    const P = BUILDING_CONFIG.palette;

    if (lightPhase.duskAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = lightPhase.duskAlpha;
      ctx.fillStyle = P.duskVeil;
      ctx.fillRect(-2600, -1400, 5200, 3200);
      ctx.restore();
    }

    if (lightPhase.nightAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = lightPhase.nightAlpha;
      ctx.fillStyle = P.nightVeil;
      ctx.fillRect(-2600, -1400, 5200, 3200);

      ctx.globalCompositeOperation = 'screen';
      for (const lot of BUILDING_CONFIG.lotTemplates) {
        if (!isLotBuilt(lot)) continue;
        const mid = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
        const roomGlow = ctx.createRadialGradient(mid.x, mid.y - 26, 8, mid.x, mid.y - 26, 92);
        roomGlow.addColorStop(0, 'rgba(255, 224, 146, 0.44)');
        roomGlow.addColorStop(0.5, 'rgba(255, 206, 120, 0.16)');
        roomGlow.addColorStop(1, 'rgba(255, 206, 120, 0)');
        ctx.fillStyle = roomGlow;
        ctx.beginPath();
        ctx.arc(mid.x, mid.y - 26, 92, 0, Math.PI * 2);
        ctx.fill();

        const winPt = isoToWorld(lot.gx + lot.w + 0.1, lot.gy + lot.d * 0.2);
        const wGlow = ctx.createRadialGradient(winPt.x, winPt.y - 80, 3, winPt.x, winPt.y - 80, 32);
        wGlow.addColorStop(0, 'rgba(255, 232, 152, 0.62)');
        wGlow.addColorStop(1, 'rgba(255, 232, 152, 0)');
        ctx.fillStyle = wGlow;
        ctx.beginPath();
        ctx.arc(winPt.x, winPt.y - 80, 32, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const lamp of BUILDING_CONFIG.streetLamps) {
        const pt = isoToWorld(lamp.gx, lamp.gy);
        const dir = lamp.flip ? -1 : 1;
        const lx = pt.x + dir * 11;
        const ly = pt.y - 51;

        const topGlow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 44);
        topGlow.addColorStop(0, 'rgba(255, 236, 162, 0.72)');
        topGlow.addColorStop(0.45, 'rgba(255, 218, 132, 0.25)');
        topGlow.addColorStop(1, 'rgba(255, 218, 132, 0)');
        ctx.fillStyle = topGlow;
        ctx.beginPath();
        ctx.arc(lx, ly, 44, 0, Math.PI * 2);
        ctx.fill();

        const groundGlow = ctx.createRadialGradient(lx, pt.y + 2, 4, lx, pt.y + 2, 34);
        groundGlow.addColorStop(0, 'rgba(255, 226, 148, 0.28)');
        groundGlow.addColorStop(1, 'rgba(255, 226, 148, 0)');
        ctx.fillStyle = groundGlow;
        ctx.beginPath();
        ctx.ellipse(lx, pt.y + 2, 34, 17, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Hạt mây trắng & sao bung khi xây xong nhà mới
    for (const p of buildDustBursts) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (p.isCloud) {
        setOutline(1.2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ==========================================================================
  // 14. PIPELINE RENDER CHÍNH 60FPS
  // ==========================================================================
  function render() {
    if (!ctx) return;
    const P = BUILDING_CONFIG.palette;
    const lightPhase = getLightingPhase();
    const fullInteriorHandled = Boolean(global.UpgradesEngine?.handlesFullInterior);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = lightPhase.nightAlpha > 0.5 ? '#7E8E85' : P.skyBg;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    drawTownGround();

    const drawables = [];

    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (isLotBuilt(lot)) {
        const revealScale = getLotRevealScale(lot.id);
        const centerWorld = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
        const wrapReveal = (fn) => (c) => {
          if (revealScale !== 1) {
            c.save();
            c.translate(centerWorld.x, centerWorld.y);
            c.scale(revealScale, revealScale);
            c.translate(-centerWorld.x, -centerWorld.y);
            fn(c);
            c.restore();
          } else {
            fn(c);
          }
        };

        const hPad = 0.26;
        if (lot.doorSide === 'south') {
          drawables.push({
            sortKey: lot.gx + lot.gy - 0.15,
            draw: wrapReveal(() => drawRoundedHedgeSegment(lot.gx - hPad, lot.gy - hPad, lot.gx + lot.w + hPad, lot.gy - hPad)),
          });
          drawables.push({
            sortKey: lot.gx + lot.gy + lot.d * 0.48,
            draw: wrapReveal(() => drawRoundedHedgeSegment(lot.gx - hPad, lot.gy - hPad, lot.gx - hPad, lot.gy + lot.d + 0.05)),
          });
          drawables.push({
            sortKey: lot.gx + lot.w + lot.gy + lot.d * 0.48,
            draw: wrapReveal(() => drawRoundedHedgeSegment(lot.gx + lot.w + hPad, lot.gy - hPad, lot.gx + lot.w + hPad, lot.gy + lot.d + 0.05)),
          });
        } else {
          drawables.push({
            sortKey: lot.gx + lot.gy + lot.d * 0.48,
            draw: wrapReveal(() => drawRoundedHedgeSegment(lot.gx - hPad, lot.gy - 0.05, lot.gx - hPad, lot.gy + lot.d + hPad)),
          });
          drawables.push({
            sortKey: lot.gx + lot.w + lot.gy + lot.d * 0.48,
            draw: wrapReveal(() => drawRoundedHedgeSegment(lot.gx + lot.w + hPad, lot.gy - 0.05, lot.gx + lot.w + hPad, lot.gy + lot.d + hPad)),
          });
          drawables.push({
            sortKey: lot.gx + lot.w * 0.5 + lot.gy + lot.d + 0.35,
            draw: wrapReveal(() => drawRoundedHedgeSegment(lot.gx - hPad, lot.gy + lot.d + hPad, lot.gx + lot.w + hPad, lot.gy + lot.d + hPad)),
          });
        }

        drawables.push({
          sortKey: lot.gx + lot.gy + 0.18,
          draw: wrapReveal(() => drawHouseBackPillarsAndWainscot(lot, lightPhase)),
        });

        if (!fullInteriorHandled) {
          drawables.push({
            sortKey: lot.gx + 1.62 + lot.gy + 0.72,
            draw: wrapReveal(() => drawIsoBedBase(lot)),
          });
        }

        drawables.push({
          sortKey: lot.gx + lot.w + lot.gy + lot.d - 0.04,
          draw: wrapReveal(() => drawHouseFrontPillarAndCoralRoof(lot, lightPhase)),
        });
      } else if (isLotConstructing(lot)) {
        drawables.push({
          sortKey: lot.gx + lot.w * 0.5 + lot.gy + lot.d * 0.5 + 0.4,
          draw: () => drawConstructingCloudAndTimer(lot),
        });
      } else if (isLotAvailableToBuild(lot)) {
        drawables.push({
          sortKey: lot.gx + lot.w * 0.5 + lot.gy + lot.d * 0.5 + 0.3,
          draw: () => drawAvailableBuildLotPlusSign(lot),
        });
      } else {
        drawables.push({
          sortKey: lot.gx + lot.w * 0.5 + lot.gy + lot.d * 0.5,
          draw: () => drawCleanLockedLotProps(lot),
        });
      }
    }

    for (const bed of BUILDING_CONFIG.flowerBeds) {
      drawables.push({ sortKey: bed.gx + bed.gy, draw: () => drawFlowerBed(bed) });
    }
    for (const lamp of BUILDING_CONFIG.streetLamps) {
      drawables.push({ sortKey: lamp.gx + lamp.gy, draw: () => drawCurvedStreetLamp(lamp, lightPhase) });
    }
    for (const bench of BUILDING_CONFIG.benches) {
      drawables.push({ sortKey: bench.gx + bench.gy, draw: () => drawWoodenBench(bench) });
    }
    for (const tree of BUILDING_CONFIG.scenicTrees) {
      drawables.push({ sortKey: tree.gx + tree.gy, draw: () => drawScenicTree(tree) });
    }
    for (const tree of BUILDING_CONFIG.trees) {
      drawables.push({
        sortKey: tree.gx + tree.gy,
        draw: () => drawScenicTree({ kind: 'round', gx: tree.gx, gy: tree.gy, size: tree.size }),
      });
    }

    // Cư dân sinh hoạt sống động bên trong từng ngôi nhà
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (!isLotBuilt(lot)) continue;
      const list = houseResidents.get(lot.id);
      if (!list) continue;
      for (const actor of list) {
        let sortBias = 0.08;
        if (actor.activity === 'sleep') sortBias = 0.16;
        else if (actor.activity === 'bath') sortBias = 0.18;
        else if (actor.activity === 'eat') sortBias = 0.15;

        drawables.push({
          sortKey: actor.gx + actor.gy + sortBias,
          draw: () => drawAnimatedHouseResident(lot, actor),
        });
      }
    }

    // Chủ nhà (ẩn tạm nếu đang đứng chắn ngay bên trong căn nhà được zoom cận cảnh)
    const hideLandlordInsideFocused = focusedHouseId && TOWN_STATE.landlord.currentHouseId === focusedHouseId;
    if (!hideLandlordInsideFocused) {
      drawables.push({
        sortKey: landlord.gx + landlord.gy + 0.12,
        draw: () => {
          const pt = isoToWorld(landlord.gx, landlord.gy);
          const insideHouse = Boolean(TOWN_STATE.landlord.currentHouseId);
          const elev = insideHouse ? DECK_H : 0;

          drawSoftShadowEllipse(pt.x, pt.y - elev + 2.5, 16, 7.5);
          ctx.fillStyle = 'rgba(157, 192, 149, 0.36)';
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y - elev + 1.5, 18.5, 8.8, 0, 0, Math.PI * 2);
          ctx.fill();

          let frame = 'idle';
          if (landlord.moving) {
            frame = Math.floor(landlord.walkClock * 7.2) % 2 === 0 ? 'walk1' : 'walk2';
          } else {
            frame = Math.floor(animTime * 1.85) % 2 === 0 ? 'idle' : 'idle2';
          }
          drawSpriteCached('landlord', frame, pt.x, pt.y - elev + 5, 0.88, landlord.facingLeft);
        },
      });
    }

    for (const collector of pluginDrawablesCollectors) {
      try {
        collector(drawables, lightPhase, ctx);
      } catch (err) {
        console.error('[TownEngine] Lỗi thu thập lớp vẽ mở rộng:', err);
      }
    }

    drawables.sort((a, b) => a.sortKey - b.sortKey);
    for (const item of drawables) {
      try {
        item.draw(ctx);
      } catch (err) {
        console.error('[TownEngine] Lỗi vẽ vật thể 2.5D:', err);
      }
    }

    drawAtmosphereAndNightLights(lightPhase);

    for (const layerFn of pluginPostAtmosphereLayers) {
      try {
        layerFn(ctx, lightPhase);
      } catch (err) {
        console.error('[TownEngine] Lỗi vẽ lớp ánh sáng/hiệu ứng:', err);
      }
    }

    ctx.restore();
  }

  // ==========================================================================
  // 15. GIAO DIỆN THU PHÓNG, ĐỊNH VỊ & CHUYỂN NGÀY/ĐÊM
  // ==========================================================================
  function injectTownUI() {
    if (document.getElementById('townDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'townDynamicStyles';
    style.textContent = `
      .town-hud {
        position: fixed;
        z-index: 30;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .town-hud,
      body.house-focused .town-mini-badge {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(12px);
      }
      body.house-focused .town-zoom-dock {
        bottom: auto;
        top: 66px;
        right: 14px;
      }
      .town-zoom-dock {
        right: 16px;
        bottom: 84px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        pointer-events: auto;
      }
      .town-zoom-btn {
        width: 40px;
        height: 40px;
        border-radius: 13px;
        border: 1.5px solid #5C4B43;
        background: rgba(255, 253, 249, 0.96);
        color: #5C4B43;
        font: 800 17px/1 'Nunito', sans-serif;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(92, 75, 67, 0.1);
        transition: background 0.14s ease, transform 0.1s ease;
        display: grid;
        place-items: center;
      }
      .town-zoom-btn:hover {
        background: #EBF4E8;
        transform: translateY(-1px);
      }
      .town-zoom-btn:active {
        transform: translateY(1px);
      }
      .town-zoom-btn.is-reset {
        font-size: 11px;
        font-weight: 800;
      }
      .town-zoom-btn.is-night {
        background: #3A4069;
        color: #FFE79A;
      }
      .town-mini-badge {
        left: 16px;
        bottom: 84px;
        background: rgba(255, 253, 249, 0.94);
        backdrop-filter: blur(8px);
        border: 1.5px solid #5C4B43;
        border-radius: 14px;
        padding: 7px 12px;
        font: 700 12px/1.35 'Nunito', sans-serif;
        color: #5C4B43;
        box-shadow: 0 4px 12px rgba(92, 75, 67, 0.08);
      }
      .town-mini-badge strong { font-weight: 800; }
      @media (max-width: 640px) {
        .town-zoom-dock { right: 10px; bottom: 112px; }
        .town-zoom-btn { width: 36px; height: 36px; }
        .town-mini-badge { left: 10px; bottom: 112px; font-size: 11px; padding: 6px 10px; }
      }
    `;
    document.head.appendChild(style);

    const zoomDock = document.createElement('div');
    zoomDock.id = 'townZoomDock';
    zoomDock.className = 'town-hud town-zoom-dock';
    zoomDock.innerHTML = `
      <button class="town-zoom-btn" id="townZoomIn" data-zoom="in" type="button" title="Phóng to (+)">+</button>
      <button class="town-zoom-btn" id="townZoomOut" data-zoom="out" type="button" title="Thu nhỏ (−)">−</button>
      <button class="town-zoom-btn is-reset" id="townZoomReset" data-zoom="reset" type="button" title="Đặt lại thu phóng (0)">1:1</button>
      <button class="town-zoom-btn" id="townFocusLandlord" type="button" title="Về vị trí Chủ nhà" style="font-size:15px;">⌂</button>
      <button class="town-zoom-btn" id="townTimeToggle" type="button" title="Chuyển ánh sáng: Tự động / Chiều / Đêm" style="font-size:15px;">☀</button>
    `;
    document.body.appendChild(zoomDock);

    const badge = document.createElement('div');
    badge.id = 'townMiniBadge';
    badge.className = 'town-hud town-mini-badge';
    document.body.appendChild(badge);
    updateTownBadge();
  }

  function updateTownBadge() {
    const el = document.getElementById('townMiniBadge');
    if (!el) return;
    const openCount = BUILDING_CONFIG.lotTemplates.filter(isLotBuilt).length;
    const pct = Math.round(camera.targetZoom * 100);
    el.innerHTML = `🏡 Thị trấn <strong>Lv.${TOWN_STATE.level}</strong> · ${openCount}/${BUILDING_CONFIG.lotTemplates.length} nhà · ${pct}%`;
  }

  function setZoom(val) {
    if (focusedHouseId) return;
    camera.targetZoom = clamp(Number(val) || BUILDING_CONFIG.camera.defaultZoom, BUILDING_CONFIG.camera.minZoom, BUILDING_CONFIG.camera.maxZoom);
    updateTownBadge();
  }

  function resetZoom() {
    if (focusedHouseId) {
      global.UpgradesEngine?.closeHouseUpgradeCard?.(true);
      exitHouseFocus();
      return;
    }
    setZoom(1.0);
    focusLandlord();
  }

  function focusLandlord() {
    if (focusedHouseId) {
      global.UpgradesEngine?.closeHouseUpgradeCard?.(false);
      exitHouseFocus();
    }
    camera.followLandlord = true;
    camera.targetX = landlord.x;
    camera.targetY = landlord.y - 24;
  }

  function fitTownOverview() {
    if (focusedHouseId) {
      global.UpgradesEngine?.closeHouseUpgradeCard?.(false);
      exitHouseFocus();
    }
    camera.followLandlord = false;
    const center = isoToWorld(9.4, 8.0);
    camera.targetX = center.x;
    camera.targetY = center.y;
    const idealZoom = Math.min(viewW / 1820, viewH / 980);
    setZoom(clamp(idealZoom, BUILDING_CONFIG.camera.minZoom, 1.0));
  }

  function cycleTimePreview() {
    const order = [null, 'dusk', 'night', 'day'];
    const idx = order.indexOf(timePreviewOverride);
    timePreviewOverride = order[(idx + 1) % order.length];

    const btn = document.getElementById('townTimeToggle');
    const labels = {
      null: ['☀', 'Ánh sáng: Tự động theo giờ phố'],
      dusk: ['🌇', 'Ánh sáng: Hoàng hôn dịu ấm'],
      night: ['🌙', 'Ánh sáng: Ban đêm bật đèn ngủ & đèn phố'],
      day: ['☀', 'Ánh sáng: Ban ngày tươi sáng'],
    };
    const [ico, msg] = labels[String(timePreviewOverride)];
    if (btn) {
      btn.textContent = ico;
      btn.classList.toggle('is-night', timePreviewOverride === 'night');
      btn.title = msg;
    }
    global.CozyBridge?.toast(msg, '');
  }

  // ==========================================================================
  // 16. GẮN SỰ KIỆN PHÍM, D-PAD, ZOOM & CLICK XÂY NHÀ / XEM NHÀ
  // ==========================================================================
  function bindMovementAndZoomControls() {
    const keyToDir = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right',
    };

    window.addEventListener('keydown', (e) => {
      if (isTextInputActive()) return;

      const dir = keyToDir[e.key] || keyToDir[e.code];
      if (dir) {
        if (e.key.startsWith('Arrow')) e.preventDefault();
        localKeys[dir] = true;
        syncSharedKeys();
        document.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.add('is-pressed');
        return;
      }

      if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
        e.preventDefault();
        setZoom(camera.targetZoom + 0.14);
      } else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
        e.preventDefault();
        setZoom(camera.targetZoom - 0.14);
      } else if (e.key === '0' || e.code === 'Numpad0') {
        e.preventDefault();
        resetZoom();
      }
    });

    window.addEventListener('keyup', (e) => {
      const dir = keyToDir[e.key] || keyToDir[e.code];
      if (dir) {
        localKeys[dir] = false;
        syncSharedKeys();
        document.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.remove('is-pressed');
      }
    });

    window.addEventListener('blur', clearAllMovementKeys);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearAllMovementKeys();
    });

    document.querySelectorAll('.key-btn[data-dir]').forEach((btn) => {
      const dir = btn.dataset.dir;
      if (!dir) return;

      const startHold = (e) => {
        if (e.cancelable) e.preventDefault();
        dpadKeys[dir] = true;
        syncSharedKeys();
        btn.classList.add('is-pressed');
      };
      const endHold = () => {
        dpadKeys[dir] = false;
        syncSharedKeys();
        btn.classList.remove('is-pressed');
      };

      btn.addEventListener('mousedown', startHold);
      btn.addEventListener('mouseup', endHold);
      btn.addEventListener('mouseleave', endHold);
      btn.addEventListener('touchstart', startHold, { passive: false });
      btn.addEventListener('touchend', endHold);
      btn.addEventListener('touchcancel', endHold);
    });
    window.addEventListener('mouseup', () => {
      dpadKeys.up = dpadKeys.down = dpadKeys.left = dpadKeys.right = false;
      document.querySelectorAll('.key-btn[data-dir].is-pressed').forEach((b) => {
        if (!localKeys[b.dataset.dir]) b.classList.remove('is-pressed');
      });
    });

    const bindClick = (ids, fn) => {
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && !el._bldZoomBound) {
          el._bldZoomBound = true;
          el.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            fn();
          });
        }
      }
    };

    bindClick(['townZoomIn', 'btnZoomIn', 'zoomIn'], () => setZoom(camera.targetZoom + 0.16));
    bindClick(['townZoomOut', 'btnZoomOut', 'zoomOut'], () => setZoom(camera.targetZoom - 0.16));
    bindClick(['townZoomReset', 'btnZoomReset', 'zoomReset'], resetZoom);
    bindClick(['townFocusLandlord'], focusLandlord);
    bindClick(['townTimeToggle'], cycleTimePreview);
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - viewW / 2) / camera.zoom + camera.x,
      y: (sy - viewH / 2) / camera.zoom + camera.y,
    };
  }

  function handleCanvasClick(clientX, clientY) {
    if (global.CozyBridge?.isAnyModalOpen?.()) return;

    const w = screenToWorld(clientX, clientY);
    const iso = worldToIso(w.x, w.y);
    const isoElevated = worldToIso(w.x, w.y + 38);

    if (iso.gx < -0.5 || iso.gx > ISO.mapCols + 0.5 || iso.gy < -0.5 || iso.gy > ISO.mapRows + 0.5) {
      return;
    }

    const clickedLot = findLotContaining(iso.gx, iso.gy, 0.08) || findLotContaining(isoElevated.gx, isoElevated.gy, 0.08);

    // Nếu đang ở chế độ xem cận cảnh nhà: click ra ngoài ngôi nhà sẽ thoát chế độ xem cận cảnh
    if (focusedHouseId) {
      if (!clickedLot || clickedLot.id !== focusedHouseId) {
        global.UpgradesEngine?.closeHouseUpgradeCard?.(true);
        exitHouseFocus();
      }
      return;
    }

    // 1. Click vào ô đất đang thi công (đám mây bụi + đếm ngược) -> giải nhanh 2 từ hoàn thành ngay
    if (clickedLot && isLotConstructing(clickedLot)) {
      triggerInstantFinishConstruction(clickedLot);
      return;
    }

    // 2. Click vào ô đất trống có dấu `+` sáng nổi bật -> khởi công xây nhà mới!
    if (clickedLot && isLotAvailableToBuild(clickedLot)) {
      startLotConstruction(clickedLot.id, false);
      return;
    }

    // 3. Click vào ô đất chưa đạt cấp thị trấn -> báo mốc cấp cần mở
    if (clickedLot && !isLotBuilt(clickedLot)) {
      const front = getLotDoorOutsidePoint(clickedLot);
      clickRipples.push({ gx: front.gx, gy: front.gy, life: 0.55, maxLife: 0.55 });
      sendLandlordToIso(front.gx, front.gy, {
        onArrive: () => {
          global.CozyBridge?.toast(
            `${clickedLot.code} sẽ mở ô đất trống (+) khi Thị trấn đạt Lv.${clickedLot.unlockLevel}!`,
            ''
          );
        },
      });
      return;
    }

    // 4. Click vào nhà đã xây -> upgrades.js sẽ tự kích hoạt zoom cận cảnh + bảng nửa dưới; không kéo Chủ nhà đi lung tung
    if (clickedLot && isLotBuilt(clickedLot)) {
      return;
    }

    // 5. Click vào đường phố / vỉa hè -> Chủ nhà bước tới
    clickRipples.push({ gx: iso.gx, gy: iso.gy, life: 0.55, maxLife: 0.55 });
    sendLandlordToIso(iso.gx, iso.gy);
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
      canvas.style.cursor = focusedHouseId ? 'pointer' : 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (camera.isDragging && !focusedHouseId) {
        const dx = e.clientX - camera.dragStartX;
        const dy = e.clientY - camera.dragStartY;
        if (Math.hypot(dx, dy) > 6) {
          camera.dragMoved = true;
          camera.followLandlord = false;
          camera.targetX = camera.camStartX - dx / camera.zoom;
          camera.targetY = camera.camStartY - dy / camera.zoom;
        }
        return;
      }

      const w = screenToWorld(e.clientX, e.clientY);
      const iso = worldToIso(w.x, w.y);
      const isoUp = worldToIso(w.x, w.y + 34);
      const lot = findLotContaining(iso.gx, iso.gy, 0.06) || findLotContaining(isoUp.gx, isoUp.gy, 0.06);
      hoveredLotId = lot ? lot.id : null;
      canvas.style.cursor = lot ? 'pointer' : (focusedHouseId ? 'default' : 'grab');
    });

    canvas.addEventListener('pointerup', (e) => {
      if (!camera.isDragging) return;
      camera.isDragging = false;
      canvas.style.cursor = focusedHouseId ? 'default' : 'grab';
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      if (!camera.dragMoved) {
        handleCanvasClick(e.clientX, e.clientY);
      }
    });

    canvas.addEventListener('pointercancel', () => {
      camera.isDragging = false;
      canvas.style.cursor = 'grab';
    });

    const onWheelZoom = (e) => {
      if (focusedHouseId) return;
      if (e.target !== canvas && !e.target.closest?.('.stage-wrap')) return;
      e.preventDefault();
      const step = clamp(-e.deltaY * 0.0011, -0.18, 0.18);
      if (Math.abs(step) > 0.001) {
        setZoom(camera.targetZoom + step);
      }
    };
    canvas.addEventListener('wheel', onWheelZoom, { passive: false });
  }

  // ==========================================================================
  // 17. KHỞI TẠO & VÒNG LẶP 60FPS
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
    requestAnimationFrame(loop);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    try {
      update(dt);
      render();
    } catch (err) {
      console.error('[TownEngine] Lỗi vòng lặp 60fps:', err);
    }
  }

  function init() {
    canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    canvas.style.cursor = 'grab';

    if (global.ChibiSprites && typeof global.ChibiSprites.preloadAll === 'function') {
      global.ChibiSprites.preloadAll();
    }

    syncHouseResidents();
    injectTownUI();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    bindCanvasControls();
    bindMovementAndZoomControls();

    if (global.CozyBridge) {
      global.CozyBridge.updateState({ buildingLevel: TOWN_STATE.level });
    }

    const wpPos = isoToWorld(landlord.gx, landlord.gy);
    landlord.x = wpPos.x;
    landlord.y = wpPos.y;
    if (TOWN_STATE.camera.x === null || TOWN_STATE.camera.y === null) {
      camera.x = camera.targetX = landlord.x;
      camera.y = camera.targetY = landlord.y - 24;
    }

    window.addEventListener('beforeunload', saveTownState);
    requestAnimationFrame(loop);
  }

  // ==========================================================================
  // 18. XUẤT API TOÀN CỤC TƯƠNG THÍCH 100% VỚI MỌI MODULE
  // ==========================================================================
  function getCompatibleState() {
    const rooms = BUILDING_CONFIG.lotTemplates
      .filter(isLotBuilt)
      .map((lot, idx) => ({
        id: lot.code,
        lotId: lot.id,
        floor: 1,
        side: idx % 2,
        tenantId: lot.defaultTenant,
        furniture: { bed: 1, kitchen: 1, study: 1, bath: 1, balcony: 1 },
        pendingRent: 0,
        pendingStacks: 0,
        rentTimer: 0,
      }));
    return {
      unlockedFloors: TOWN_STATE.level,
      facilities: {
        reception: { level: 1 },
        laundry: { level: 1 },
        cafe: { level: 1 },
        courier: { level: 1 },
      },
      rooms,
      parcels: [],
      town: TOWN_STATE,
    };
  }

  const TownEngine = {
    player: landlord,
    camera,
    keys: sharedKeys,
    DECK_H,
    isoToWorld,
    worldToIso,
    screenToWorld: (clientX, clientY) => (canvas ? screenToWorld(clientX, clientY) : { x: camera.x, y: camera.y }),
    getLightingPhase,
    setZoom,
    resetZoom,
    focusLandlord,
    fitTownOverview,
    enterHouseFocus,
    exitHouseFocus,
    getFocusedHouseId: () => focusedHouseId,
    onFocusChange: (fn) => {
      if (typeof fn === 'function') focusChangeListeners.push(fn);
    },
    isLotBuilt,
    isLotConstructing,
    isLotAvailableToBuild,
    startLotConstruction,
    completeLotConstruction,
    triggerInstantFinishConstruction,
    getHouseResidents: (lotId) => {
      const list = houseResidents.get(lotId) || [];
      return list.map((a) => ({
        ...a,
        activityLabel: getActivityLabel(a.activity),
      }));
    },
    setResidentActivity: (lotId, resId, activity) => {
      const lot = BUILDING_CONFIG.lotTemplates.find((l) => l.id === lotId);
      const list = houseResidents.get(lotId);
      if (!lot || !list) return;
      const actor = list.find((a) => a.id === resId);
      if (actor) {
        const anchor = getActivityAnchor(lot, activity);
        actor.gx = anchor.gx;
        actor.gy = anchor.gy;
        actor.activity = activity;
        actor.pendingActivity = null;
        actor.timer = 10;
      }
    },
    registerDrawables: (fn) => {
      if (typeof fn === 'function' && !pluginDrawablesCollectors.includes(fn)) {
        pluginDrawablesCollectors.push(fn);
      }
    },
    registerPostAtmosphere: (fn) => {
      if (typeof fn === 'function' && !pluginPostAtmosphereLayers.includes(fn)) {
        pluginPostAtmosphereLayers.push(fn);
      }
    },
  };

  global.TownEngine = TownEngine;
  global.TOWN_STATE = TOWN_STATE;
  global.BUILDING_CONFIG = BUILDING_CONFIG;
  global.BuildingEngine = {
    CONFIG: BUILDING_CONFIG,
    TOWN_STATE,
    getTownState: () => TOWN_STATE,
    getState: getCompatibleState,
    getLandlord: () => landlord,
    getRoomRentPerCycle: () => 20,
    getSrsLv2Count: () => {
      if (!global.SRS || typeof global.SRS.getAllWords !== 'function') return 0;
      return global.SRS.getAllWords().filter((w) => (w.reps || 0) >= 2).length;
    },
    isoToWorld,
    worldToIso,
    setTownLevel,
    sendLandlordToIso,
    sendLandlordTo: (x) => sendLandlordToIso(clamp(x / 60 + 8, 1, 19), 6.76),
    openInspector: (lotId) => enterHouseFocus(lotId),
    closeInspector: () => exitHouseFocus(),
    enterHouseFocus,
    exitHouseFocus,
    isLotBuilt,
    isLotConstructing,
    isLotAvailableToBuild,
    startLotConstruction,
    completeLotConstruction,
    setZoom,
    resetZoom,
    focusLandlord,
    fitTownOverview,
    setTimePreview: (mode) => { timePreviewOverride = mode; },
    save: saveTownState,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
