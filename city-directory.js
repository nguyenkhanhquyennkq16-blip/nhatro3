/**
 * ============================================================================
 * COZY APARTMENT — DANH SÁCH CÔNG TRÌNH 2 TAB (city-directory.js)
 * ============================================================================
 * Module độc lập phong cách Happy Citizens (nền kem ấm #FFFDF9, viền nâu #523B31)
 * - Nút mở "Công trình" gọn gàng trên thanh công cụ (hỗ trợ phím tắt B / Esc / 1-2)
 * - Tab 1: Tòa nhà dân cư (S. Villa A -> S. Villa E & Căn hộ nhiều tầng)
 *          Hiển thị hình thu nhỏ, avatar sticker từ sprites.js (hoặc Đang trống),
 *          cấp độ Lv.1 -> Lv.10, tiền thuê/giờ và nút "Xem" trượt + zoom camera mượt.
 * - Tab 2: Tòa nhà công cộng (8 công trình: Quán Ăn, Công Viên, Tiệm Giặt Sấy,
 *          Phòng Gym, Tòa Nhà Văn Phòng, Quán Cà Phê, Bến Xe Buýt, Ga Tàu)
 *          Hiển thị trạng thái Đã mở / Chưa mở, điều kiện Sao thành phố + từ SRS Cấp 2+,
 *          buff thu nhập/khách thuê, nút "Xem" và "Mở khóa / Nâng cấp" qua srs.js.
 *
 * API toàn cục: window.CityDirectory
 */
(function (global) {
  'use strict';

  const STORAGE_DIR = 'cozy_city_directory_v1';
  const STORAGE_VOCAB_FALLBACK = 'cozy_apt_vocab_v1';
  const STORAGE_STATE_FALLBACK = 'cozy_apt_state_v1';

  // ==========================================================================
  // 1. DỮ LIỆU CHUẨN (MẪU + FALLBACK KHI MODULE KHÁC CHƯA KHAI BÁO ĐỦ)
  // ==========================================================================
  const RESIDENTIAL_CATALOG = [
    {
      id: 'villa_a',
      aliases: ['s_villa_a', 'villa-a', 'villaa', 's. villa a', 'villa a', 'nha_a', 'house_a'],
      name: 'S. Villa A',
      subtitle: 'Biệt thự mái đào sân vườn',
      kind: 'villa',
      palette: { roof: '#F2B5A7', roofDark: '#DC9586', wall: '#FFF7EC', trim: '#EEDCC8', accent: '#9CC592' },
      defaultLevel: 1,
      maxLevel: 10,
      baseRentPerHour: 120,
      defaultPos: { x: -340, y: -150 },
      zoom: 1.48,
    },
    {
      id: 'villa_b',
      aliases: ['s_villa_b', 'villa-b', 'villab', 's. villa b', 'villa b', 'nha_b', 'house_b'],
      name: 'S. Villa B',
      subtitle: 'Biệt thự lá xô thơm hiên nắng',
      kind: 'villa',
      palette: { roof: '#A9CFA0', roofDark: '#87B47D', wall: '#FDF9F1', trim: '#E7DAC7', accent: '#F6C99E' },
      defaultLevel: 1,
      maxLevel: 10,
      baseRentPerHour: 150,
      defaultPos: { x: -120, y: -220 },
      zoom: 1.48,
    },
    {
      id: 'villa_c',
      aliases: ['s_villa_c', 'villa-c', 'villac', 's. villa c', 'villa c', 'nha_c', 'house_c'],
      name: 'S. Villa C',
      subtitle: 'Biệt thự bơ vàng ban công hoa',
      kind: 'villa',
      palette: { roof: '#F4D58D', roofDark: '#DFB968', wall: '#FFFDF7', trim: '#EFE1CC', accent: '#F2A9B6' },
      defaultLevel: 1,
      maxLevel: 10,
      baseRentPerHour: 185,
      defaultPos: { x: 140, y: -210 },
      zoom: 1.48,
    },
    {
      id: 'villa_d',
      aliases: ['s_villa_d', 'villa-d', 'villad', 's. villa d', 'villa d', 'nha_d', 'house_d'],
      name: 'S. Villa D',
      subtitle: 'Biệt thự oải hương góc phố',
      kind: 'villa',
      palette: { roof: '#C8B8E8', roofDark: '#A894D1', wall: '#FFF9F4', trim: '#E8DFEE', accent: '#A6D7E8' },
      defaultLevel: 1,
      maxLevel: 10,
      baseRentPerHour: 225,
      defaultPos: { x: 350, y: -125 },
      zoom: 1.48,
    },
    {
      id: 'villa_e',
      aliases: ['s_villa_e', 'villa-e', 'villae', 's. villa e', 'villa e', 'nha_e', 'house_e'],
      name: 'S. Villa E',
      subtitle: 'Biệt thự mây xanh ven hồ',
      kind: 'villa',
      palette: { roof: '#9FD0E8', roofDark: '#7BB6D4', wall: '#FFFDF9', trim: '#E2EBF0', accent: '#F7C6B6' },
      defaultLevel: 1,
      maxLevel: 10,
      baseRentPerHour: 270,
      defaultPos: { x: 250, y: 120 },
      zoom: 1.48,
    },
    {
      id: 'multi_apartment',
      aliases: [
        'apartment', 'apartments', 'multi_story_apartment', 'can_ho', 'can_ho_nhieu_tang',
        'căn hộ nhiều tầng', 'chung_cu', 'chung cư', 'main_building', 'building', 'tower'
      ],
      name: 'Căn hộ nhiều tầng',
      subtitle: 'Tòa nhà trung tâm nhiều phòng cho thuê',
      kind: 'apartment',
      palette: { roof: '#E6A795', roofDark: '#CC8A77', wall: '#FFF7EC', trim: '#E5D3C0', accent: '#9CC592' },
      defaultLevel: 1,
      maxLevel: 10,
      baseRentPerHour: 360,
      defaultPos: { x: 0, y: 0 },
      zoom: 1.32,
    },
  ];

  const PUBLIC_CATALOG = [
    {
      id: 'diner',
      aliases: ['quan_an', 'quán ăn', 'restaurant', 'eatery', 'food', 'food_shop', 'bistro'],
      name: 'Quán Ăn',
      reqStars: 1,
      reqSrsWords: 2,
      maxLevel: 5,
      buffBaseIncome: 8,
      buffStepIncome: 3,
      buffText: (lv) => `+${8 + Math.max(0, lv - 1) * 3}% thu nhập · +5% hài lòng cư dân`,
      challengeCountUnlock: 2,
      challengeCountUpgrade: 3,
      palette: { main: '#F4B092', accent: '#FFF2DA', roof: '#E4896B' },
      defaultPos: { x: -370, y: 85 },
      zoom: 1.42,
    },
    {
      id: 'park',
      aliases: ['cong_vien', 'công viên', 'garden', 'plaza', 'green_park'],
      name: 'Công Viên',
      reqStars: 2,
      reqSrsWords: 4,
      maxLevel: 5,
      buffBaseIncome: 6,
      buffStepIncome: 3,
      buffText: (lv) => `+${6 + Math.max(0, lv - 1) * 3}% tiền thuê · +12% tim hài lòng`,
      challengeCountUnlock: 2,
      challengeCountUpgrade: 3,
      palette: { main: '#9EC991', accent: '#C8E7F5', roof: '#7EB171' },
      defaultPos: { x: -185, y: 185 },
      zoom: 1.38,
    },
    {
      id: 'laundry',
      aliases: ['tiem_giat_say', 'tiệm giặt sấy', 'tiem_giat', 'laundromat', 'wash', 'laundry_shop'],
      name: 'Tiệm Giặt Sấy',
      reqStars: 3,
      reqSrsWords: 6,
      maxLevel: 5,
      buffBaseIncome: 10,
      buffStepIncome: 4,
      buffText: (lv) => `+${10 + Math.max(0, lv - 1) * 4}% tiền thuê/giờ · Hút khách hạng C+`,
      challengeCountUnlock: 2,
      challengeCountUpgrade: 3,
      palette: { main: '#A4D4EA', accent: '#FFFBF2', roof: '#7AB8D6' },
      defaultPos: { x: 40, y: 230 },
      zoom: 1.42,
    },
    {
      id: 'gym',
      aliases: ['phong_gym', 'phòng gym', 'fitness', 'fitness_center', 'sport'],
      name: 'Phòng Gym',
      reqStars: 4,
      reqSrsWords: 8,
      maxLevel: 5,
      buffBaseIncome: 12,
      buffStepIncome: 4,
      buffText: (lv) => `+${12 + Math.max(0, lv - 1) * 4}% tiền thuê · Hút khách hạng B+`,
      challengeCountUnlock: 3,
      challengeCountUpgrade: 3,
      palette: { main: '#F3C78E', accent: '#DCEFD7', roof: '#DD9E5E' },
      defaultPos: { x: 255, y: 245 },
      zoom: 1.42,
    },
    {
      id: 'office',
      aliases: ['toa_nha_van_phong', 'tòa nhà văn phòng', 'van_phong', 'office_building', 'workplace', 'tower_office'],
      name: 'Tòa Nhà Văn Phòng',
      reqStars: 5,
      reqSrsWords: 10,
      maxLevel: 5,
      buffBaseIncome: 16,
      buffStepIncome: 5,
      buffText: (lv) => `+${16 + Math.max(0, lv - 1) * 5}% thu nhập · Hút khách thuê hạng A`,
      challengeCountUnlock: 3,
      challengeCountUpgrade: 3,
      palette: { main: '#D4DFEA', accent: '#F2E7D8', roof: '#98B4CA' },
      defaultPos: { x: -460, y: -45 },
      zoom: 1.35,
    },
    {
      id: 'cafe',
      aliases: ['quan_ca_phe', 'quán cà phê', 'coffee', 'coffee_shop', 'bakery_cafe'],
      name: 'Quán Cà Phê',
      reqStars: 6,
      reqSrsWords: 12,
      maxLevel: 5,
      buffBaseIncome: 14,
      buffStepIncome: 4,
      buffText: (lv) => `+${14 + Math.max(0, lv - 1) * 4}% thu nhập · +10% tiền thưởng khách`,
      challengeCountUnlock: 3,
      challengeCountUpgrade: 3,
      palette: { main: '#F6C7CE', accent: '#FFF6E8', roof: '#D98E99' },
      defaultPos: { x: 425, y: 40 },
      zoom: 1.42,
    },
    {
      id: 'bus_stop',
      aliases: ['ben_xe_buyt', 'bến xe buýt', 'bus', 'tram_xe_buyt', 'bus_station'],
      name: 'Bến Xe Buýt',
      reqStars: 7,
      reqSrsWords: 15,
      maxLevel: 5,
      buffBaseIncome: 15,
      buffStepIncome: 5,
      buffText: (lv) => `+${15 + Math.max(0, lv - 1) * 5}% tiền thuê · +20% tốc độ tìm khách`,
      challengeCountUnlock: 3,
      challengeCountUpgrade: 4,
      palette: { main: '#9AD2CA', accent: '#FFF8EB', roof: '#6EAFA6' },
      defaultPos: { x: -60, y: 315 },
      zoom: 1.44,
    },
    {
      id: 'train_station',
      aliases: ['ga_tau', 'ga tàu', 'station', 'railway', 'metro', 'train'],
      name: 'Ga Tàu',
      reqStars: 8,
      reqSrsWords: 18,
      maxLevel: 5,
      buffBaseIncome: 22,
      buffStepIncome: 6,
      buffText: (lv) => `+${22 + Math.max(0, lv - 1) * 6}% tổng thu nhập · Hút khách VIP`,
      challengeCountUnlock: 4,
      challengeCountUpgrade: 4,
      palette: { main: '#9AB8D8', accent: '#E59B7C', roof: '#7698BD' },
      defaultPos: { x: 375, y: -275 },
      zoom: 1.32,
    },
  ];

  // ==========================================================================
  // 2. LƯU TRỮ CỤC BỘ ĐỘC LẬP (GIỮ NGUYÊN MỌI KEY LOCALSTORAGE HIỆN CÓ)
  // ==========================================================================
  function loadDirStore() {
    try {
      const raw = localStorage.getItem(STORAGE_DIR);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        publicState: parsed && typeof parsed.publicState === 'object' ? parsed.publicState : {},
        residentialLevels: parsed && typeof parsed.residentialLevels === 'object' ? parsed.residentialLevels : {},
      };
    } catch {
      return { publicState: {}, residentialLevels: {} };
    }
  }

  let dirStore = loadDirStore();

  function saveDirStore() {
    try {
      localStorage.setItem(STORAGE_DIR, JSON.stringify(dirStore));
    } catch {
      /* Bỏ qua nếu vượt quota */
    }
  }

  // ==========================================================================
  // 3. TIỆN ÍCH CHUẨN HÓA, ĐỌC SRS CẤP 2+, SAO THÀNH PHỐ & ENGINE LIVE
  // ==========================================================================
  function normKey(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getSrsWords() {
    if (global.SRS && typeof global.SRS.getAllWords === 'function') {
      const list = global.SRS.getAllWords();
      if (Array.isArray(list)) return list;
    }
    try {
      const raw = localStorage.getItem(STORAGE_VOCAB_FALLBACK);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function isWordSrsLevel2Plus(w) {
    if (!w || typeof w !== 'object') return false;
    const reps = Number(w.reps) || 0;
    const interval = Number(w.interval) || 0;
    const level = Number(w.level) || Number(w.srsLevel) || 0;
    return reps >= 2 || interval >= 3 || level >= 2;
  }

  function getSrsLevel2Count() {
    return getSrsWords().filter(isWordSrsLevel2Plus).length;
  }

  function getCozyAppState() {
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      return global.CozyBridge.getState();
    }
    try {
      const raw = localStorage.getItem(STORAGE_STATE_FALLBACK);
      return raw ? JSON.parse(raw) : { coins: 250, hearts: 85, buildingLevel: 1, coinsPerMinute: 4 };
    } catch {
      return { coins: 250, hearts: 85, buildingLevel: 1, coinsPerMinute: 4 };
    }
  }

  function getCityStars() {
    const te = global.TownEngine;
    if (te) {
      if (typeof te.getCityStars === 'function') {
        const s = Number(te.getCityStars());
        if (Number.isFinite(s) && s >= 0) return Math.floor(s);
      }
      const direct = te.cityStars ?? te.stars ?? te.state?.cityStars ?? te.state?.stars;
      if (Number.isFinite(Number(direct)) && Number(direct) >= 0) return Math.floor(Number(direct));
    }
    if (global.Upgrades && typeof global.Upgrades.getCityStars === 'function') {
      const s = Number(global.Upgrades.getCityStars());
      if (Number.isFinite(s) && s >= 0) return Math.floor(s);
    }
    if (global.ResidentBook && typeof global.ResidentBook.getCityStars === 'function') {
      const s = Number(global.ResidentBook.getCityStars());
      if (Number.isFinite(s) && s >= 0) return Math.floor(s);
    }
    const app = getCozyAppState();
    const lv = Math.max(1, Number(app.buildingLevel) || 1);
    const unlockedPubs = Object.values(dirStore.publicState || {}).filter((p) => p && p.unlocked).length;
    const heartBonus = Math.floor(Math.max(0, (Number(app.hearts) || 0) - 80) / 40);
    return Math.max(1, lv + Math.floor(unlockedPubs / 2) + heartBonus);
  }

  function collectEngineCollections(keys) {
    const found = [];
    const sources = [
      global.TownEngine,
      global.TownEngine?.state,
      global.TownMap,
      global.PublicArtA,
      global.PublicArtB,
      global.Upgrades,
      global.BuildingSystem,
    ].filter(Boolean);

    for (const src of sources) {
      for (const k of keys) {
        const val = src[k];
        if (!val) continue;
        if (Array.isArray(val)) {
          val.forEach((item) => item && typeof item === 'object' && found.push(item));
        } else if (typeof val === 'object') {
          Object.entries(val).forEach(([objKey, item]) => {
            if (item && typeof item === 'object') {
              found.push(item.id ? item : { ...item, _mapKey: objKey });
            }
          });
        }
      }
    }
    return found;
  }

  function matchesCatalog(liveObj, catalogItem) {
    if (!liveObj || typeof liveObj !== 'object') return false;
    const candidates = [
      liveObj.id,
      liveObj._mapKey,
      liveObj.key,
      liveObj.code,
      liveObj.type,
      liveObj.slug,
      liveObj.name,
      liveObj.title,
      liveObj.label,
    ]
      .filter(Boolean)
      .map(normKey);

    const targets = [catalogItem.id, catalogItem.name, ...(catalogItem.aliases || [])].map(normKey);
    return candidates.some((c) => targets.includes(c));
  }

  function extractWorldPosition(liveObj, fallbackPos) {
    if (liveObj && typeof liveObj === 'object') {
      const te = global.TownEngine;
      if (Number.isFinite(liveObj.worldX) && Number.isFinite(liveObj.worldY)) {
        return { x: liveObj.worldX, y: liveObj.worldY };
      }
      if (Number.isFinite(liveObj.cx) && Number.isFinite(liveObj.cy)) {
        return { x: liveObj.cx, y: liveObj.cy };
      }
      if (Number.isFinite(liveObj.x) && Number.isFinite(liveObj.y)) {
        const w = Number(liveObj.w || liveObj.width || 0);
        const h = Number(liveObj.h || liveObj.height || 0);
        return { x: liveObj.x + w * 0.5, y: liveObj.y + h * 0.5 };
      }
      if (liveObj.pos && Number.isFinite(liveObj.pos.x) && Number.isFinite(liveObj.pos.y)) {
        return { x: liveObj.pos.x, y: liveObj.pos.y };
      }
      if (
        te &&
        (Number.isFinite(liveObj.gx) || Number.isFinite(liveObj.col) || Number.isFinite(liveObj.gridX))
      ) {
        const gx = liveObj.gx ?? liveObj.col ?? liveObj.gridX;
        const gy = liveObj.gy ?? liveObj.row ?? liveObj.gridY;
        if (typeof te.gridToWorld === 'function') {
          const p = te.gridToWorld(gx, gy);
          if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
        }
        if (typeof te.isoToScreen === 'function') {
          const p = te.isoToScreen(gx, gy);
          if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
        }
      }
    }
    return { x: fallbackPos.x, y: fallbackPos.y };
  }

  // ==========================================================================
  // 4. ĐỌC DỮ LIỆU CƯ DÂN & RENDER STICKER TỪ sprites.js
  // ==========================================================================
  function getAllLiveResidents() {
    const list = [];
    const seen = new Set();
    const pushItem = (r) => {
      if (!r || typeof r !== 'object') return;
      const key = r.id || r.charId || r.spriteId || r.name || JSON.stringify(r);
      if (seen.has(key)) return;
      seen.add(key);
      list.push(r);
    };

    if (global.Residents) {
      if (typeof global.Residents.getAll === 'function') (global.Residents.getAll() || []).forEach(pushItem);
      if (typeof global.Residents.getActive === 'function') (global.Residents.getActive() || []).forEach(pushItem);
      if (Array.isArray(global.Residents.list)) global.Residents.list.forEach(pushItem);
      if (Array.isArray(global.Residents.residents)) global.Residents.residents.forEach(pushItem);
    }
    if (global.TownEngine) {
      if (Array.isArray(global.TownEngine.residents)) global.TownEngine.residents.forEach(pushItem);
      if (Array.isArray(global.TownEngine.tenants)) global.TownEngine.tenants.forEach(pushItem);
      if (Array.isArray(global.TownEngine.state?.residents)) global.TownEngine.state.residents.forEach(pushItem);
    }
    if (global.ResidentSystem && Array.isArray(global.ResidentSystem.residents)) {
      global.ResidentSystem.residents.forEach(pushItem);
    }
    return list;
  }

  function findResidentsForBuilding(catalogItem, liveBuilding) {
    const found = [];
    const pushUnique = (r) => {
      if (!r) return;
      const obj = typeof r === 'string' ? { id: r, spriteId: r, name: r } : r;
      const key = obj.id || obj.spriteId || obj.charId || obj.name;
      if (!found.some((x) => (x.id || x.spriteId || x.charId || x.name) === key)) {
        found.push(obj);
      }
    };

    if (liveBuilding) {
      if (liveBuilding.resident) pushUnique(liveBuilding.resident);
      if (liveBuilding.tenant) pushUnique(liveBuilding.tenant);
      if (liveBuilding.residentId) pushUnique(liveBuilding.residentId);
      if (liveBuilding.tenantId) pushUnique(liveBuilding.tenantId);
      if (Array.isArray(liveBuilding.residents)) liveBuilding.residents.forEach(pushUnique);
      if (Array.isArray(liveBuilding.tenants)) liveBuilding.tenants.forEach(pushUnique);
      if (Array.isArray(liveBuilding.rooms)) {
        liveBuilding.rooms.forEach((rm) => {
          if (!rm) return;
          if (rm.resident) pushUnique(rm.resident);
          if (rm.tenant) pushUnique(rm.tenant);
          if (rm.residentId) pushUnique(rm.residentId);
          if (rm.tenantId) pushUnique(rm.tenantId);
        });
      }
    }

    const targets = [catalogItem.id, catalogItem.name, ...(catalogItem.aliases || [])].map(normKey);
    const liveAll = getAllLiveResidents();
    liveAll.forEach((r) => {
      const homeKeys = [
        r.buildingId,
        r.houseId,
        r.villaId,
        r.homeId,
        r.buildingName,
        r.houseName,
        r.roomBuilding,
      ]
        .filter(Boolean)
        .map(normKey);
      if (homeKeys.some((hk) => targets.includes(hk))) {
        pushUnique(r);
      } else if (catalogItem.kind === 'apartment' && r.roomId && !r.villaId && !r.houseId) {
        pushUnique(r);
      }
    });

    // Làm giàu thông tin nếu chỉ có ID chuỗi
    if (liveAll.length && found.length) {
      return found.map((entry) => {
        if (entry.name && entry.name !== entry.id && (entry.spriteId || entry.charId)) return entry;
        const k = normKey(entry.id || entry.spriteId || entry.charId || entry.name);
        const match = liveAll.find(
          (r) => normKey(r.id) === k || normKey(r.spriteId) === k || normKey(r.charId) === k || normKey(r.name) === k
        );
        return match || entry;
      });
    }
    return found;
  }

  function resolveSpriteCanvasFromGlobal(resident) {
    const spriteLib =
      global.Sprites ||
      global.CharacterSprites ||
      global.CozySprites ||
      global.SpriteSystem ||
      global.ResidentSprites ||
      null;

    if (!spriteLib) return null;

    const idCandidates = [
      resident.spriteId,
      resident.charId,
      resident.characterId,
      resident.avatarId,
      resident.id,
      resident.key,
      resident.name,
    ].filter((v) => v !== undefined && v !== null && v !== '');

    for (const cid of idCandidates) {
      // 1. Hàm trả về canvas/image trực tiếp
      const fnNames = ['getCanvas', 'getSprite', 'getPortrait', 'getAvatar', 'get', 'getCharacterCanvas'];
      for (const fn of fnNames) {
        if (typeof spriteLib[fn] === 'function') {
          try {
            const res = spriteLib[fn](cid);
            if (res && (res instanceof HTMLCanvasElement || res instanceof HTMLImageElement)) return res;
            if (res && res.canvas instanceof HTMLCanvasElement) return res.canvas;
            if (res && res.idle instanceof HTMLCanvasElement) return res.idle;
            if (res && res.front instanceof HTMLCanvasElement) return res.front;
          } catch {
            /* Thử tiếp */
          }
        }
      }

      // 2. Truy cập cache map trực tiếp
      const mapNames = ['cache', 'sprites', 'canvases', 'characters', 'portraits', 'map'];
      for (const mn of mapNames) {
        const container = spriteLib[mn];
        if (!container) continue;
        const entry = container instanceof Map ? container.get(cid) : container[cid];
        if (entry instanceof HTMLCanvasElement || entry instanceof HTMLImageElement) return entry;
        if (entry && entry.canvas instanceof HTMLCanvasElement) return entry.canvas;
        if (entry && entry.idle instanceof HTMLCanvasElement) return entry.idle;
        if (entry && entry.front instanceof HTMLCanvasElement) return entry.front;
      }
    }

    // 3. Thử gọi hàm vẽ lên canvas tạm
    const drawFns = ['drawCharacter', 'drawPortrait', 'drawAvatar', 'draw', 'renderCharacter'];
    for (const dfn of drawFns) {
      if (typeof spriteLib[dfn] === 'function') {
        const cid = idCandidates[0];
        if (cid === undefined) break;
        try {
          const tmp = document.createElement('canvas');
          tmp.width = 128;
          tmp.height = 160;
          const tctx = tmp.getContext('2d');
          spriteLib[dfn](tctx, cid, 64, 136, 1);
          const data = tctx.getImageData(0, 0, 128, 160).data;
          let hasPixel = false;
          for (let i = 3; i < data.length; i += 16) {
            if (data[i] > 10) {
              hasPixel = true;
              break;
            }
          }
          if (hasPixel) return tmp;
        } catch {
          /* Bỏ qua nếu chữ ký tham số khác */
        }
      }
    }

    return null;
  }

  const stickerDataUrlCache = new Map();

  function getResidentStickerDataUrl(resident) {
    const cacheKey = resident.spriteId || resident.charId || resident.id || resident.name || 'resident';
    if (stickerDataUrlCache.has(cacheKey)) return stickerDataUrlCache.get(cacheKey);

    const size = 84;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const src = resolveSpriteCanvasFromGlobal(resident);

    if (src) {
      // Cắt phần đầu + vai của sprite (thường tỉ lệ 128x160) và thêm viền sticker trắng 3px
      const sw = src.width || 128;
      const sh = src.height || 160;
      const cropH = Math.min(sh, Math.round(sw * 1.02));
      const drawW = 64;
      const drawH = 64;
      const dx = (size - drawW) / 2;
      const dy = (size - drawH) / 2 + 2;

      // Vẽ bóng đổ + viền trắng sticker 3px bằng cách vẽ offset vòng tròn
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = size;
      maskCanvas.height = size;
      const mctx = maskCanvas.getContext('2d');
      mctx.drawImage(src, 0, 0, sw, cropH, dx, dy, drawW, drawH);
      mctx.globalCompositeOperation = 'source-in';
      mctx.fillStyle = '#FFFFFF';
      mctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.shadowColor = 'rgba(82, 59, 49, 0.28)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;
      const borderRadius = 3;
      for (let a = 0; a < 12; a++) {
        const rad = (a / 12) * Math.PI * 2;
        ctx.drawImage(maskCanvas, Math.cos(rad) * borderRadius, Math.sin(rad) * borderRadius);
      }
      ctx.restore();

      ctx.drawImage(src, 0, 0, sw, cropH, dx, dy, drawW, drawH);
    } else {
      // Fallback chibi pastel ấm (không bao giờ vỡ hình khi chưa có cache từ sprites.js)
      const seed = Array.from(String(cacheKey)).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
      const hairColors = ['#6D4C41', '#8C5E45', '#523B31', '#B57B5A', '#7A5969', '#A66F52'];
      const shirtColors = ['#F5B8B8', '#A8D8EA', '#B6D9A8', '#F6D79A', '#D3BCEB', '#F5C4A2'];
      const hair = hairColors[seed % hairColors.length];
      const shirt = shirtColors[(seed >> 1) % shirtColors.length];

      // Viền tròn sticker trắng + viền nâu mảnh
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(42, 42, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(42, 42, 31, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#FAF1E6';
      ctx.fillRect(0, 0, size, size);

      // Vai áo
      ctx.fillStyle = shirt;
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(42, 74, 22, 16, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tóc sau
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(42, 39, 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Khuôn mặt chibi mắt thấp miệng nhỏ
      ctx.fillStyle = '#FFE7D4';
      ctx.beginPath();
      ctx.arc(42, 43, 16.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tóc mái
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(42, 36, 17, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(42, 40, 25.5, 36);
      ctx.fill();

      // Má hồng & mắt thấp
      ctx.fillStyle = 'rgba(242, 148, 152, 0.55)';
      ctx.beginPath();
      ctx.ellipse(32, 48.5, 3.3, 2, 0, 0, Math.PI * 2);
      ctx.ellipse(52, 48.5, 3.3, 2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#523B31';
      ctx.beginPath();
      ctx.arc(36, 46.5, 2.2, 0, Math.PI * 2);
      ctx.arc(48, 46.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Miệng nhỏ xinh
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(42, 50.5, 2.1, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    const url = canvas.toDataURL('image/png');
    stickerDataUrlCache.set(cacheKey, url);
    return url;
  }

  // ==========================================================================
  // 5. HÌNH THU NHỎ COZY 2.5D CEL-SHADED (SVG) CHO NHÀ Ở & 8 CÔNG TRÌNH
  // ==========================================================================
  function renderResidentialThumbSvg(item) {
    const p = item.palette;
    if (item.kind === 'apartment') {
      return `
        <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
          <ellipse cx="32" cy="57" rx="24" ry="5" fill="rgba(62,54,72,0.14)"/>
          <rect x="13" y="13" width="38" height="42" rx="4" fill="${p.wall}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="10" y="9" width="44" height="7" rx="3" fill="${p.roof}" stroke="#523B31" stroke-width="2.2"/>
          <circle cx="19" cy="9" r="3.5" fill="${p.accent}" stroke="#523B31" stroke-width="1.8"/>
          <circle cx="45" cy="9" r="3.5" fill="${p.accent}" stroke="#523B31" stroke-width="1.8"/>
          <rect x="18" y="20" width="9" height="8" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.8"/>
          <rect x="37" y="20" width="9" height="8" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.8"/>
          <rect x="18" y="32" width="9" height="8" rx="2" fill="#FDE7B2" stroke="#523B31" stroke-width="1.8"/>
          <rect x="37" y="32" width="9" height="8" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.8"/>
          <line x1="16" y1="29" x2="29" y2="29" stroke="#523B31" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="35" y1="29" x2="48" y2="29" stroke="#523B31" stroke-width="1.8" stroke-linecap="round"/>
          <path d="M27 55V44a5 5 0 0 1 10 0v11z" fill="${p.roofDark}" stroke="#523B31" stroke-width="2"/>
          <circle cx="34.5" cy="50" r="1.2" fill="#FFFDF9"/>
        </svg>
      `;
    }

    return `
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="23" ry="5" fill="rgba(62,54,72,0.14)"/>
        <rect x="42" y="13" width="6" height="12" rx="1.5" fill="${p.roofDark}" stroke="#523B31" stroke-width="2"/>
        <rect x="14" y="29" width="36" height="25" rx="3.5" fill="${p.wall}" stroke="#523B31" stroke-width="2.2"/>
        <rect x="14" y="48" width="36" height="6" rx="2" fill="${p.trim}" stroke="#523B31" stroke-width="1.8"/>
        <path d="M9 32 L32 13 L55 32 Z" fill="${p.roof}" stroke="#523B31" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M32 13 L55 32 L47 32 L32 19 Z" fill="${p.roofDark}" opacity="0.45"/>
        <rect x="20" y="36" width="9" height="9" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.8"/>
        <line x1="24.5" y1="36" x2="24.5" y2="45" stroke="#523B31" stroke-width="1.3"/>
        <path d="M35 54V41a4.5 4.5 0 0 1 9 0v13z" fill="${p.roofDark}" stroke="#523B31" stroke-width="2"/>
        <circle cx="13" cy="50" r="5" fill="${p.accent}" stroke="#523B31" stroke-width="1.8"/>
        <circle cx="52" cy="50" r="4.5" fill="${p.accent}" stroke="#523B31" stroke-width="1.8"/>
      </svg>
    `;
  }

  function renderPublicThumbSvg(item, unlocked) {
    const p = item.palette;
    const dimStyle = unlocked ? '' : 'filter:saturate(0.38) opacity(0.78);';
    let inner = '';

    switch (item.id) {
      case 'diner':
        inner = `
          <rect x="12" y="25" width="40" height="29" rx="4" fill="${p.accent}" stroke="#523B31" stroke-width="2.2"/>
          <path d="M9 27 L14 15 H50 L55 27 Z" fill="${p.main}" stroke="#523B31" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M18 27 V15 M32 27 V15 M46 27 V15" stroke="#FFFDF9" stroke-width="3" opacity="0.8"/>
          <rect x="18" y="34" width="13" height="10" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.8"/>
          <rect x="36" y="34" width="10" height="20" rx="2" fill="${p.roof}" stroke="#523B31" stroke-width="2"/>
          <circle cx="32" cy="11" r="4" fill="#FFFDF9" stroke="#523B31" stroke-width="1.8"/>
        `;
        break;
      case 'park':
        inner = `
          <ellipse cx="32" cy="46" rx="22" ry="10" fill="#BFE0B2" stroke="#523B31" stroke-width="2"/>
          <ellipse cx="36" cy="48" rx="10" ry="4.5" fill="${p.accent}" stroke="#523B31" stroke-width="1.6"/>
          <rect x="19" y="30" width="4" height="14" rx="1.5" fill="#9E7358" stroke="#523B31" stroke-width="1.8"/>
          <circle cx="21" cy="24" r="10" fill="${p.main}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="43" y="34" width="3.5" height="10" rx="1.2" fill="#9E7358" stroke="#523B31" stroke-width="1.6"/>
          <circle cx="45" cy="28" r="7.5" fill="${p.roof}" stroke="#523B31" stroke-width="2"/>
          <rect x="25" y="40" width="12" height="4" rx="1.5" fill="#F2C69D" stroke="#523B31" stroke-width="1.6"/>
        `;
        break;
      case 'laundry':
        inner = `
          <rect x="13" y="21" width="38" height="33" rx="4" fill="${p.accent}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="11" y="15" width="42" height="8" rx="3" fill="${p.main}" stroke="#523B31" stroke-width="2.2"/>
          <circle cx="24" cy="40" r="7.5" fill="#D9F0FA" stroke="#523B31" stroke-width="2"/>
          <circle cx="24" cy="40" r="4" fill="#A4D4EA" stroke="#523B31" stroke-width="1.5"/>
          <circle cx="41" cy="40" r="7.5" fill="#D9F0FA" stroke="#523B31" stroke-width="2"/>
          <circle cx="41" cy="40" r="4" fill="#F6C8D0" stroke="#523B31" stroke-width="1.5"/>
          <circle cx="21" cy="11" r="2.5" fill="#E3F5FC" stroke="#523B31" stroke-width="1.5"/>
          <circle cx="28" cy="9" r="3.2" fill="#E3F5FC" stroke="#523B31" stroke-width="1.5"/>
        `;
        break;
      case 'gym':
        inner = `
          <rect x="12" y="22" width="40" height="32" rx="4" fill="${p.accent}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="10" y="15" width="44" height="9" rx="3" fill="${p.main}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="18" y="30" width="28" height="12" rx="2.5" fill="#CBE8F6" stroke="#523B31" stroke-width="1.8"/>
          <rect x="27" y="44" width="10" height="10" rx="2" fill="${p.roof}" stroke="#523B31" stroke-width="1.8"/>
          <line x1="23" y1="19.5" x2="41" y2="19.5" stroke="#523B31" stroke-width="2.4" stroke-linecap="round"/>
          <rect x="20" y="16.5" width="4" height="6" rx="1" fill="#523B31"/>
          <rect x="40" y="16.5" width="4" height="6" rx="1" fill="#523B31"/>
        `;
        break;
      case 'office':
        inner = `
          <rect x="16" y="11" width="32" height="43" rx="3.5" fill="${p.accent}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="13" y="8" width="38" height="6" rx="2.5" fill="${p.roof}" stroke="#523B31" stroke-width="2"/>
          <rect x="21" y="18" width="8" height="6" rx="1.5" fill="${p.main}" stroke="#523B31" stroke-width="1.6"/>
          <rect x="35" y="18" width="8" height="6" rx="1.5" fill="${p.main}" stroke="#523B31" stroke-width="1.6"/>
          <rect x="21" y="28" width="8" height="6" rx="1.5" fill="${p.main}" stroke="#523B31" stroke-width="1.6"/>
          <rect x="35" y="28" width="8" height="6" rx="1.5" fill="#FDE7B2" stroke="#523B31" stroke-width="1.6"/>
          <rect x="21" y="38" width="8" height="6" rx="1.5" fill="${p.main}" stroke="#523B31" stroke-width="1.6"/>
          <rect x="35" y="38" width="8" height="6" rx="1.5" fill="${p.main}" stroke="#523B31" stroke-width="1.6"/>
          <rect x="27" y="46" width="10" height="8" rx="1.5" fill="${p.roof}" stroke="#523B31" stroke-width="1.8"/>
        `;
        break;
      case 'cafe':
        inner = `
          <path d="M16 28 A16 14 0 0 1 48 28 Z" fill="${p.main}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="14" y="28" width="36" height="26" rx="3.5" fill="${p.accent}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="19" y="35" width="12" height="10" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.8"/>
          <path d="M35 54 V39 a4.5 4.5 0 0 1 9 0 V54 Z" fill="${p.roof}" stroke="#523B31" stroke-width="2"/>
          <circle cx="32" cy="21" r="3.5" fill="#FFFDF9" stroke="#523B31" stroke-width="1.7"/>
        `;
        break;
      case 'bus_stop':
        inner = `
          <path d="M12 28 Q32 13 52 28 Z" fill="${p.main}" stroke="#523B31" stroke-width="2.2" stroke-linejoin="round"/>
          <line x1="17" y1="28" x2="17" y2="53" stroke="#523B31" stroke-width="2.6" stroke-linecap="round"/>
          <line x1="47" y1="28" x2="47" y2="53" stroke="#523B31" stroke-width="2.6" stroke-linecap="round"/>
          <rect x="21" y="31" width="22" height="12" rx="2.5" fill="#E3F4F9" stroke="#523B31" stroke-width="1.8"/>
          <rect x="20" y="45" width="24" height="5" rx="2" fill="#F2C69D" stroke="#523B31" stroke-width="1.8"/>
          <circle cx="52" cy="36" r="4" fill="#F6D58E" stroke="#523B31" stroke-width="1.8"/>
          <line x1="52" y1="40" x2="52" y2="53" stroke="#523B31" stroke-width="2"/>
        `;
        break;
      case 'train_station':
      default:
        inner = `
          <rect x="10" y="25" width="44" height="28" rx="4" fill="#FFF6EA" stroke="#523B31" stroke-width="2.2"/>
          <path d="M7 27 L32 12 L57 27 Z" fill="${p.main}" stroke="#523B31" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="32" cy="22" r="5" fill="#FFFDF9" stroke="#523B31" stroke-width="1.8"/>
          <path d="M32 19.5 V22 L34 23" stroke="#523B31" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M25 53 V39 a7 7 0 0 1 14 0 V53 Z" fill="${p.accent}" stroke="#523B31" stroke-width="2"/>
          <rect x="14" y="35" width="7" height="9" rx="1.8" fill="#CBE8F6" stroke="#523B31" stroke-width="1.7"/>
          <rect x="43" y="35" width="7" height="9" rx="1.8" fill="#CBE8F6" stroke="#523B31" stroke-width="1.7"/>
        `;
        break;
    }

    return `
      <svg viewBox="0 0 64 64" width="56" height="56" style="${dimStyle}" aria-hidden="true">
        <ellipse cx="32" cy="56" rx="24" ry="5" fill="rgba(62,54,72,0.14)"/>
        ${inner}
      </svg>
    `;
  }

  // ==========================================================================
  // 6. TỔNG HỢP DỮ LIỆU SỐNG CHO 2 TAB
  // ==========================================================================
  function getPublicBonusMultiplier() {
    let pct = 0;
    const items = getPublicDirectoryData();
    items.forEach((b) => {
      if (b.unlocked) {
        pct += b.buffBaseIncome + Math.max(0, b.level - 1) * b.buffStepIncome;
      }
    });
    return 1 + pct / 100;
  }

  function getPublicDirectoryData() {
    const livePubs = collectEngineCollections([
      'publicBuildings',
      'utilities',
      'facilities',
      'publicPlots',
      'plots',
      'buildings',
      'structures',
    ]);

    const cityStars = getCityStars();
    const srs2Count = getSrsLevel2Count();

    return PUBLIC_CATALOG.map((cat) => {
      const live = livePubs.find((o) => matchesCatalog(o, cat)) || null;
      const saved = dirStore.publicState[cat.id] || {};

      const unlocked = Boolean(
        saved.unlocked ||
          live?.unlocked ||
          live?.isUnlocked ||
          live?.built ||
          live?.isBuilt ||
          (Number(live?.level) > 0 && live?.locked !== true)
      );

      const liveLv = Number(live?.level);
      const savedLv = Number(saved.level);
      const level = unlocked
        ? Math.min(cat.maxLevel, Math.max(1, Number.isFinite(savedLv) ? savedLv : 1, Number.isFinite(liveLv) ? liveLv : 1))
        : 0;

      const reqStars = Number.isFinite(Number(live?.reqStars ?? live?.requiredStars ?? live?.starsRequired))
        ? Number(live.reqStars ?? live.requiredStars ?? live.starsRequired)
        : cat.reqStars;

      const reqSrsWords = Number.isFinite(Number(live?.reqSrsWords ?? live?.requiredSrs ?? live?.srsRequired))
        ? Number(live.reqSrsWords ?? live.requiredSrs ?? live.srsRequired)
        : cat.reqSrsWords;

      const pos = extractWorldPosition(live, cat.defaultPos);
      const starsMet = cityStars >= reqStars;
      const srsMet = srs2Count >= reqSrsWords;

      return {
        ...cat,
        liveRef: live,
        unlocked,
        level,
        reqStars,
        reqSrsWords,
        cityStars,
        srs2Count,
        starsMet,
        srsMet,
        canUnlockNow: !unlocked && starsMet && srsMet,
        isMaxLevel: unlocked && level >= cat.maxLevel,
        buffLabel: cat.buffText(Math.max(1, level)),
        pos,
      };
    });
  }

  function getResidentialDirectoryData() {
    const liveRes = collectEngineCollections([
      'residentialBuildings',
      'villas',
      'houses',
      'apartments',
      'buildings',
      'plots',
    ]);
    const appState = getCozyAppState();
    const pubMult = getPublicBonusMultiplier();

    return RESIDENTIAL_CATALOG.map((cat, idx) => {
      const live = liveRes.find((o) => matchesCatalog(o, cat)) || null;
      const savedLv = Number(dirStore.residentialLevels[cat.id]);

      let level = cat.defaultLevel;
      if (Number.isFinite(Number(live?.level)) && Number(live.level) >= 1) {
        level = Math.round(Number(live.level));
      } else if (cat.kind === 'apartment' && Number.isFinite(Number(appState.buildingLevel))) {
        level = Math.max(1, Math.round(Number(appState.buildingLevel)));
      } else if (Number.isFinite(savedLv) && savedLv >= 1) {
        level = Math.round(savedLv);
      }
      level = Math.min(cat.maxLevel, Math.max(1, level));

      const residents = findResidentsForBuilding(cat, live);
      const pos = extractWorldPosition(live, cat.defaultPos);

      let rentPerHour = 0;
      if (Number.isFinite(Number(live?.rentPerHour)) && Number(live.rentPerHour) > 0) {
        rentPerHour = Math.round(Number(live.rentPerHour));
      } else if (Number.isFinite(Number(live?.rentPerMinute)) && Number(live.rentPerMinute) > 0) {
        rentPerHour = Math.round(Number(live.rentPerMinute) * 60);
      } else if (Number.isFinite(Number(live?.rent)) && Number(live.rent) > 0) {
        const rawRent = Number(live.rent);
        rentPerHour = rawRent < 45 ? Math.round(rawRent * 60) : Math.round(rawRent);
      } else {
        const lvFactor = 1 + (level - 1) * 0.32;
        const tenantFactor = residents.length > 0 ? 1 + (residents.length - 1) * 0.25 : 0.7;
        rentPerHour = Math.round(cat.baseRentPerHour * lvFactor * tenantFactor * pubMult);
      }

      return {
        ...cat,
        index: idx,
        liveRef: live,
        level,
        residents,
        rentPerHour,
        pos,
      };
    });
  }

  // ==========================================================================
  // 7. CAMERA TRƯỢT & ZOOM MƯỢT TRÊN window.TownEngine.camera
  // ==========================================================================
  let activeCamAnimId = null;

  function cancelCameraFlight() {
    if (activeCamAnimId !== null) {
      cancelAnimationFrame(activeCamAnimId);
      activeCamAnimId = null;
    }
  }

  function bindCameraInterruptOnce() {
    if (bindCameraInterruptOnce._bound) return;
    bindCameraInterruptOnce._bound = true;

    const canvas = document.getElementById('gameCanvas');
    if (canvas) {
      canvas.addEventListener('pointerdown', cancelCameraFlight, { passive: true });
      canvas.addEventListener('wheel', cancelCameraFlight, { passive: true });
    }
    global.addEventListener(
      'keydown',
      (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          cancelCameraFlight();
        }
      },
      { passive: true }
    );
  }

  function flyCameraToTarget(item, categoryLabel) {
    bindCameraInterruptOnce();
    cancelCameraFlight();

    const te = global.TownEngine;
    const tx = Number(item?.pos?.x) || 0;
    const ty = Number(item?.pos?.y) || 0;
    const rawZoom = Number(item?.zoom) || 1.42;

    if (te) {
      // Nếu TownEngine có camera object chuẩn -> trượt mượt x, y, zoom bằng easing cubic
      const cam = te.camera || te.state?.camera || null;
      if (cam && typeof cam === 'object') {
        const minZ = Number.isFinite(cam.minZoom) ? cam.minZoom : 0.55;
        const maxZ = Number.isFinite(cam.maxZoom) ? cam.maxZoom : 2.3;
        const targetZoom = Math.max(minZ, Math.min(maxZ, rawZoom));

        const startX = Number.isFinite(cam.x) ? cam.x : 0;
        const startY = Number.isFinite(cam.y) ? cam.y : 0;
        const startZoom = Number.isFinite(cam.zoom) ? cam.zoom : 1;

        // Tạm tắt bám theo chủ nhà nếu engine có cờ follow
        if ('followLandlord' in cam) cam.followLandlord = false;
        if ('follow' in cam) cam.follow = null;
        if ('locked' in cam) cam.locked = false;

        const duration = 640;
        const t0 = performance.now();

        const step = (now) => {
          const t = Math.min(1, (now - t0) / duration);
          const ease = 1 - Math.pow(1 - t, 3);

          const curX = startX + (tx - startX) * ease;
          const curY = startY + (ty - startY) * ease;
          const curZ = startZoom + (targetZoom - startZoom) * ease;

          cam.x = curX;
          cam.y = curY;
          cam.zoom = curZ;

          if ('targetX' in cam) cam.targetX = curX;
          if ('targetY' in cam) cam.targetY = curY;
          if ('targetZoom' in cam) cam.targetZoom = curZ;

          if (typeof te.requestRender === 'function') te.requestRender();

          if (t < 1) {
            activeCamAnimId = requestAnimationFrame(step);
          } else {
            activeCamAnimId = null;
            if ('targetX' in cam) cam.targetX = tx;
            if ('targetY' in cam) cam.targetY = ty;
            if ('targetZoom' in cam) cam.targetZoom = targetZoom;
          }
        };

        activeCamAnimId = requestAnimationFrame(step);
      } else if (typeof te.focusOn === 'function') {
        te.focusOn(tx, ty, rawZoom);
      } else if (typeof te.panTo === 'function') {
        te.panTo(tx, ty, rawZoom);
      }

      if (typeof te.highlightBuilding === 'function') {
        try {
          te.highlightBuilding(item.id);
        } catch {
          /* Bỏ qua */
        }
      }
    }

    global.CozyBridge?.emit?.('cameraFocusBuilding', {
      id: item.id,
      name: item.name,
      category: categoryLabel,
      x: tx,
      y: ty,
      zoom: rawZoom,
    });

    global.CozyBridge?.toast?.(`📍 Đang bay tới ${item.name}`, 'sage');
  }

  // ==========================================================================
  // 8. MỞ KHÓA / NÂNG CẤP CÔNG TRÌNH CÔNG CỘNG QUA srs.js
  // ==========================================================================
  function syncPublicStateToEngine(pubItem, nextLevel) {
    dirStore.publicState[pubItem.id] = {
      unlocked: true,
      level: nextLevel,
      updatedAt: Date.now(),
    };
    saveDirStore();

    // Đồng bộ trực tiếp vào các object sống trong TownEngine / public-art-a / public-art-b nếu có
    const livePubs = collectEngineCollections([
      'publicBuildings',
      'utilities',
      'facilities',
      'publicPlots',
      'plots',
      'buildings',
      'structures',
    ]);
    livePubs.forEach((obj) => {
      if (matchesCatalog(obj, pubItem)) {
        obj.unlocked = true;
        obj.isUnlocked = true;
        obj.built = true;
        obj.isBuilt = true;
        obj.locked = false;
        obj.level = nextLevel;
      }
    });

    const te = global.TownEngine;
    if (te) {
      if (typeof te.unlockPublicBuilding === 'function') {
        try {
          te.unlockPublicBuilding(pubItem.id, nextLevel);
        } catch {
          /* Bỏ qua */
        }
      }
      if (typeof te.save === 'function') {
        try {
          te.save();
        } catch {
          /* Bỏ qua */
        }
      }
    }

    // Cộng nhẹ tốc độ thu nhập ngoại tuyến trong CozyBridge
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      const st = global.CozyBridge.getState();
      const boost = Math.max(1, Math.round(pubItem.buffStepIncome * 0.5));
      global.CozyBridge.setCoinsPerMinute((Number(st.coinsPerMinute) || 4) + boost);
      global.CozyBridge.emit('publicBuildingChanged', {
        id: pubItem.id,
        name: pubItem.name,
        unlocked: true,
        level: nextLevel,
      });
    }
  }

  function handlePublicAction(pubId) {
    const pubItem = getPublicDirectoryData().find((b) => b.id === pubId);
    if (!pubItem) return;

    if (pubItem.isMaxLevel) {
      global.CozyBridge?.toast?.(`${pubItem.name} đã đạt cấp tối đa Lv.${pubItem.maxLevel}!`, 'sage');
      return;
    }

    // Trường hợp 1: Đã mở -> Nâng cấp bằng thử thách từ vựng srs.js
    if (pubItem.unlocked) {
      const nextLv = pubItem.level + 1;
      closeModal();

      if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
        global.SRS.openQuickChallenge({
          title: `Ôn từ nâng cấp ${pubItem.name} (Lv.${nextLv})`,
          count: pubItem.challengeCountUpgrade || 3,
          onSuccess: () => {
            syncPublicStateToEngine(pubItem, nextLv);
            global.CozyBridge?.toast?.(
              `🎉 Đã nâng cấp ${pubItem.name} lên Lv.${nextLv}!`,
              'sage'
            );
            flyCameraToTarget(pubItem, 'public');
          },
          onCancel: () => {
            global.CozyBridge?.toast?.(`Đã hủy nâng cấp ${pubItem.name}.`);
          },
        });
      } else {
        global.SRS?.openVault?.('practice');
      }
      return;
    }

    // Trường hợp 2: Chưa mở -> Kiểm tra điều kiện Sao & SRS Cấp 2+
    if (!pubItem.srsMet) {
      const missingWords = Math.max(1, pubItem.reqSrsWords - pubItem.srs2Count);
      global.CozyBridge?.toast?.(
        `Cần thêm ${missingWords} từ đạt SRS Cấp 2+ để mở ${pubItem.name} — mở ôn tập ngay!`,
        'peach'
      );
      closeModal();
      global.SRS?.openVault?.('practice');
      return;
    }

    if (!pubItem.starsMet) {
      const missingStars = Math.max(1, pubItem.reqStars - pubItem.cityStars);
      global.CozyBridge?.toast?.(
        `Cần thêm ${missingStars}★ thành phố để mở ${pubItem.name}. Bạn vẫn có thể ôn từ để tích lũy trước!`,
        'peach'
      );
      closeModal();
      global.SRS?.openVault?.('practice');
      return;
    }

    // Đủ điều kiện -> Làm bài ôn tập xác nhận mở khóa trong srs.js
    closeModal();
    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Ôn từ mở khóa ${pubItem.name}`,
        count: pubItem.challengeCountUnlock || 2,
        onSuccess: () => {
          syncPublicStateToEngine(pubItem, 1);
          global.CozyBridge?.toast?.(`✨ Đã khánh thành ${pubItem.name} (Lv.1)!`, 'sage');
          flyCameraToTarget(pubItem, 'public');
        },
        onCancel: () => {
          global.CozyBridge?.toast?.(`Chưa hoàn tất bài ôn mở khóa ${pubItem.name}.`);
        },
      });
    } else {
      syncPublicStateToEngine(pubItem, 1);
      openModal('public');
    }
  }

  // ==========================================================================
  // 9. GIAO DIỆN CSS & DOM (PHONG CÁCH HAPPY CITIZENS — #FFFDF9 & #523B31)
  // ==========================================================================
  let currentTab = 'residential'; // 'residential' | 'public'
  let modalEl = null;
  let toolbarBtnEl = null;

  function injectStyles() {
    if (document.getElementById('cityDirectoryStyles')) return;
    const style = document.createElement('style');
    style.id = 'cityDirectoryStyles';
    style.textContent = `
      /* Nút "Công trình" gọn gàng trên thanh công cụ */
      .cd-toolbar-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        height: 38px;
        padding: 0 13px;
        border-radius: 14px;
        border: 2px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        font-family: 'Nunito', system-ui, -apple-system, sans-serif;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 3px 0 #523B31;
        transition: transform 0.14s ease, box-shadow 0.14s ease, background-color 0.14s ease;
        white-space: nowrap;
      }
      .cd-toolbar-btn:hover {
        background: #FFF4E4;
        transform: translateY(-1px);
        box-shadow: 0 4px 0 #523B31;
      }
      .cd-toolbar-btn:active {
        transform: translateY(2px);
        box-shadow: 0 1px 0 #523B31;
      }
      .cd-toolbar-btn kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 19px;
        height: 19px;
        padding: 0 4px;
        border-radius: 6px;
        border: 1.5px solid #523B31;
        background: #F6E6D4;
        color: #523B31;
        font-size: 10.5px;
        font-weight: 800;
        font-family: inherit;
      }
      .cd-toolbar-dot {
        position: absolute;
        top: -5px;
        right: -5px;
        width: 13px;
        height: 13px;
        border-radius: 50%;
        background: #8DB882;
        border: 2px solid #523B31;
        box-shadow: 0 1px 2px rgba(82,59,49,0.25);
        display: none;
      }
      .cd-toolbar-btn.has-ready .cd-toolbar-dot {
        display: block;
      }

      /* Backdrop & Khung bảng "Danh Sách Công Trình" */
      .cd-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1200;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(66, 48, 39, 0.42);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        font-family: 'Nunito', system-ui, -apple-system, sans-serif;
        animation: cdFadeIn 0.18s ease-out;
      }
      .cd-backdrop[hidden] {
        display: none !important;
      }
      @keyframes cdFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes cdPopIn {
        from { opacity: 0; transform: translateY(10px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .cd-card {
        width: min(740px, 100%);
        max-height: min(86vh, 720px);
        display: flex;
        flex-direction: column;
        background: #FFFDF9;
        color: #523B31;
        border: 2.5px solid #523B31;
        border-radius: 26px;
        box-shadow: 0 10px 0 rgba(82, 59, 49, 0.22), 0 22px 44px rgba(52, 35, 28, 0.25);
        overflow: hidden;
        animation: cdPopIn 0.22s cubic-bezier(0.2, 0.85, 0.3, 1.05);
      }

      /* Header */
      .cd-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 18px 22px 14px;
        background: linear-gradient(180deg, #FFF7EA 0%, #FFFDF9 100%);
        border-bottom: 2px solid #EDE1D1;
      }
      .cd-title-wrap {
        display: flex;
        align-items: center;
        gap: 11px;
      }
      .cd-emblem {
        width: 40px;
        height: 40px;
        border-radius: 14px;
        background: #FBE4CE;
        border: 2px solid #523B31;
        box-shadow: 0 2px 0 #523B31;
        display: grid;
        place-items: center;
        font-size: 20px;
        flex-shrink: 0;
      }
      .cd-title {
        margin: 0;
        font-size: 20px;
        font-weight: 800;
        color: #523B31;
        letter-spacing: -0.01em;
        line-height: 1.15;
      }
      .cd-subtitle {
        margin: 2px 0 0;
        font-size: 12.5px;
        font-weight: 600;
        color: #8A7163;
      }
      .cd-close-btn {
        width: 36px;
        height: 36px;
        border-radius: 12px;
        border: 2px solid #523B31;
        background: #FAF2E6;
        color: #523B31;
        font-size: 16px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #523B31;
        transition: transform 0.12s ease, background-color 0.12s ease;
        flex-shrink: 0;
      }
      .cd-close-btn:hover {
        background: #F6D8CE;
      }
      .cd-close-btn:active {
        transform: translateY(2px);
        box-shadow: none;
      }

      /* Thanh 2 Tab chuyển đổi */
      .cd-tabs-wrap {
        padding: 12px 22px 10px;
        background: #FFFDF9;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .cd-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        padding: 5px;
        background: #F5ECE0;
        border: 2px solid #523B31;
        border-radius: 18px;
      }
      .cd-tab-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 9px 12px;
        border-radius: 13px;
        border: 2px solid transparent;
        background: transparent;
        color: #7D6457;
        font-family: inherit;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.16s ease;
      }
      .cd-tab-btn:hover {
        color: #523B31;
        background: rgba(255, 253, 249, 0.55);
      }
      .cd-tab-btn.is-active {
        background: #FFFDF9;
        color: #523B31;
        border-color: #523B31;
        box-shadow: 0 2.5px 0 #523B31;
      }
      .cd-tab-count {
        padding: 2px 7px;
        border-radius: 99px;
        font-size: 11.5px;
        font-weight: 800;
        background: #F6E5D2;
        color: #523B31;
        border: 1.5px solid #523B31;
      }

      /* Dải thông số tổng quan */
      .cd-summary-strip {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 13px;
        background: #FAF6F0;
        border: 1.8px solid #E3D3C1;
        border-radius: 14px;
        font-size: 12.5px;
        font-weight: 700;
        color: #6B5347;
      }
      .cd-summary-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .cd-mini-stat {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 9px;
        border-radius: 99px;
        background: #FFFDF9;
        border: 1.5px solid #D9C6B2;
        color: #523B31;
        font-weight: 800;
      }
      .cd-shortcut-hint {
        font-size: 11.5px;
        color: #8E7568;
        font-weight: 700;
      }

      /* Danh sách cuộn */
      .cd-body {
        flex: 1;
        overflow-y: auto;
        padding: 6px 22px 20px;
        background: #FFFDF9;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .cd-body::-webkit-scrollbar {
        width: 8px;
      }
      .cd-body::-webkit-scrollbar-track {
        background: #FAF6F0;
        border-radius: 8px;
      }
      .cd-body::-webkit-scrollbar-thumb {
        background: #D7C2AE;
        border-radius: 8px;
        border: 2px solid #FAF6F0;
      }

      /* Thẻ mỗi dòng công trình */
      .cd-row {
        display: grid;
        grid-template-columns: 64px minmax(0, 1fr) auto;
        align-items: center;
        gap: 13px;
        padding: 12px 14px;
        background: #FAF6F0;
        border: 2px solid #523B31;
        border-radius: 20px;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.16);
        transition: transform 0.14s ease, background-color 0.14s ease;
      }
      .cd-row:hover {
        background: #FFF9F0;
        transform: translateY(-1px);
      }
      .cd-row.is-locked {
        background: #F5EFE6;
        border-color: #8D7466;
      }
      .cd-row.is-ready-unlock {
        background: #F5FBF1;
        border-color: #523B31;
      }

      /* Khung hình thu nhỏ */
      .cd-thumb {
        width: 64px;
        height: 64px;
        border-radius: 16px;
        background: #FFFDF9;
        border: 2px solid #523B31;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        flex-shrink: 0;
        overflow: hidden;
      }
      .cd-row.is-locked .cd-thumb {
        border-color: #9A8376;
        background: #EFE8DE;
      }
      .cd-lock-corner {
        position: absolute;
        bottom: 3px;
        right: 3px;
        width: 21px;
        height: 21px;
        border-radius: 8px;
        background: #FFFDF9;
        border: 1.6px solid #523B31;
        display: grid;
        place-items: center;
        font-size: 11px;
      }

      /* Nội dung chính giữa */
      .cd-info {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cd-row-top {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
      }
      .cd-name {
        font-size: 15.5px;
        font-weight: 800;
        color: #523B31;
        line-height: 1.2;
      }
      .cd-level-pill {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 99px;
        background: #FCE5C8;
        border: 1.6px solid #523B31;
        font-size: 11.5px;
        font-weight: 800;
        color: #523B31;
      }
      .cd-rent-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 9px;
        border-radius: 99px;
        background: #FFFDF9;
        border: 1.6px solid #D4BC9F;
        font-size: 12px;
        font-weight: 800;
        color: #8A5A2B;
      }
      .cd-status-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 9px;
        border-radius: 99px;
        font-size: 11.5px;
        font-weight: 800;
        border: 1.6px solid #523B31;
      }
      .cd-status-pill.is-open {
        background: #D8EED1;
        color: #2E5F29;
      }
      .cd-status-pill.is-closed {
        background: #EAE0D4;
        color: #6F584C;
        border-color: #9A8376;
      }

      /* Cư dân đang ở (Sticker hoặc Đang trống) */
      .cd-resident-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .cd-sticker-group {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px 3px 4px;
        background: #FFFDF9;
        border: 1.6px solid #D8C5B2;
        border-radius: 99px;
      }
      .cd-sticker-stack {
        display: inline-flex;
        align-items: center;
      }
      .cd-sticker-img {
        width: 34px;
        height: 34px;
        object-fit: contain;
        border-radius: 50%;
        margin-left: -8px;
        filter: drop-shadow(0 1px 1.5px rgba(82,59,49,0.22));
      }
      .cd-sticker-img:first-child {
        margin-left: 0;
      }
      .cd-resident-names {
        font-size: 12.5px;
        font-weight: 700;
        color: #523B31;
      }
      .cd-vacant-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 10px;
        border-radius: 99px;
        background: #F4ECE1;
        border: 1.6px dashed #B59D8D;
        color: #887062;
        font-size: 12px;
        font-weight: 800;
      }

      /* Điều kiện mở khóa & Buff công trình công cộng */
      .cd-cond-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .cd-cond-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 10px;
        font-size: 11.5px;
        font-weight: 800;
        border: 1.5px solid #D6C3B0;
        background: #FFFDF9;
        color: #6B5347;
      }
      .cd-cond-chip.is-met {
        background: #E2F3DC;
        border-color: #8DB882;
        color: #2E602A;
      }
      .cd-cond-chip.is-missing {
        background: #FDECE4;
        border-color: #E3A793;
        color: #8B4635;
      }
      .cd-buff-line {
        font-size: 12.2px;
        font-weight: 700;
        color: #4D6B48;
        background: #ECF5E7;
        border: 1.4px solid #C5DFBB;
        border-radius: 10px;
        padding: 4px 9px;
        width: fit-content;
        max-width: 100%;
      }
      .cd-row.is-locked .cd-buff-line {
        background: #F7F0E7;
        border-color: #DECDBB;
        color: #7A6357;
      }

      /* Cụm nút hành động bên phải */
      .cd-actions {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 7px;
        min-width: 104px;
      }
      .cd-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        padding: 7px 13px;
        border-radius: 13px;
        border: 2px solid #523B31;
        font-family: inherit;
        font-size: 12.8px;
        font-weight: 800;
        color: #523B31;
        cursor: pointer;
        box-shadow: 0 2.5px 0 #523B31;
        transition: transform 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease;
        white-space: nowrap;
      }
      .cd-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 3.5px 0 #523B31;
        filter: brightness(1.02);
      }
      .cd-btn:active {
        transform: translateY(2px);
        box-shadow: 0 0.5px 0 #523B31;
      }
      .cd-btn-view {
        background: #B9E2F5;
      }
      .cd-btn-view:hover {
        background: #A4D8F0;
      }
      .cd-btn-unlock {
        background: #FAD5B3;
      }
      .cd-btn-unlock.is-ready {
        background: #C5E5B8;
      }
      .cd-btn-upgrade {
        background: #FCE0B6;
      }
      .cd-btn-max {
        background: #EAE2D7;
        border-color: #9A8477;
        color: #7D6659;
        box-shadow: none;
        cursor: default;
      }
      .cd-btn-max:hover {
        transform: none;
        box-shadow: none;
      }

      /* Responsive cho màn hình nhỏ */
      @media (max-width: 640px) {
        .cd-card {
          border-radius: 22px;
          max-height: 90vh;
        }
        .cd-header, .cd-tabs-wrap, .cd-body {
          padding-left: 14px;
          padding-right: 14px;
        }
        .cd-row {
          grid-template-columns: 56px minmax(0, 1fr);
          gap: 10px;
        }
        .cd-thumb {
          width: 56px;
          height: 56px;
        }
        .cd-actions {
          grid-column: 1 / -1;
          flex-direction: row;
          justify-content: flex-end;
        }
        .cd-btn {
          flex: 1;
        }
        .cd-toolbar-btn kbd {
          display: none;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function createModal() {
    if (modalEl) return modalEl;

    const wrap = document.createElement('div');
    wrap.id = 'cityDirectoryModal';
    wrap.className = 'cd-backdrop';
    wrap.hidden = true;
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'cdModalTitle');

    wrap.innerHTML = `
      <div class="cd-card">
        <div class="cd-header">
          <div class="cd-title-wrap">
            <div class="cd-emblem" aria-hidden="true">🏘️</div>
            <div>
              <h2 class="cd-title" id="cdModalTitle">Danh Sách Công Trình</h2>
              <p class="cd-subtitle">Quản lý khu nhà ở & công trình công cộng toàn khu phố</p>
            </div>
          </div>
          <button type="button" class="cd-close-btn" id="cdBtnClose" aria-label="Đóng bảng công trình">✕</button>
        </div>

        <div class="cd-tabs-wrap">
          <div class="cd-tabs" role="tablist" aria-label="Phân loại công trình">
            <button type="button" class="cd-tab-btn is-active" data-cd-tab="residential" role="tab" aria-selected="true">
              <span>Tòa nhà dân cư</span>
              <span class="cd-tab-count" id="cdCountRes">6</span>
            </button>
            <button type="button" class="cd-tab-btn" data-cd-tab="public" role="tab" aria-selected="false">
              <span>Tòa nhà công cộng</span>
              <span class="cd-tab-count" id="cdCountPub">0/8</span>
            </button>
          </div>
          <div class="cd-summary-strip" id="cdSummaryStrip"></div>
        </div>

        <div class="cd-body" id="cdListBody"></div>
      </div>
    `;

    document.body.appendChild(wrap);
    modalEl = wrap;

    wrap.querySelector('#cdBtnClose')?.addEventListener('click', closeModal);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) closeModal();
    });

    wrap.querySelectorAll('[data-cd-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.cdTab);
      });
    });

    return wrap;
  }

  function mountToolbarButton() {
    if (document.getElementById('btnOpenCityDirectory')) return;

    const btn = document.createElement('button');
    btn.id = 'btnOpenCityDirectory';
    btn.type = 'button';
    btn.className = 'cd-toolbar-btn';
    btn.title = 'Mở Danh Sách Công Trình (Phím B)';
    btn.innerHTML = `
      <span aria-hidden="true">🏘️</span>
      <span>Công trình</span>
      <kbd>B</kbd>
      <span class="cd-toolbar-dot" aria-hidden="true"></span>
    `;
    btn.addEventListener('click', () => toggleModal());

    const dock = document.querySelector('#hudBottom .control-dock');
    const toggleHudBtn = document.getElementById('btnToggleHud');
    const hudTop = document.getElementById('hudTop');

    if (dock && toggleHudBtn) {
      dock.insertBefore(btn, toggleHudBtn);
    } else if (dock) {
      dock.appendChild(btn);
    } else if (hudTop) {
      hudTop.appendChild(btn);
    } else {
      btn.style.position = 'fixed';
      btn.style.bottom = '18px';
      btn.style.right = '18px';
      btn.style.zIndex = '900';
      document.body.appendChild(btn);
    }

    toolbarBtnEl = btn;
    refreshToolbarIndicator();
  }

  function refreshToolbarIndicator() {
    if (!toolbarBtnEl) return;
    const pubs = getPublicDirectoryData();
    const anyReady = pubs.some((p) => p.canUnlockNow);
    toolbarBtnEl.classList.toggle('has-ready', anyReady);
  }

  // ==========================================================================
  // 10. RENDER NỘI DUNG 2 TAB
  // ==========================================================================
  function renderResidentialTab(bodyEl, summaryEl) {
    const houses = getResidentialDirectoryData();
    const occupiedCount = houses.filter((h) => h.residents.length > 0).length;
    const totalRent = houses.reduce((sum, h) => sum + h.rentPerHour, 0);

    summaryEl.innerHTML = `
      <div class="cd-summary-pills">
        <span class="cd-mini-stat">🏡 Có cư dân: ${occupiedCount}/${houses.length}</span>
        <span class="cd-mini-stat">🪙 Tổng thuê: +${totalRent.toLocaleString('vi-VN')} xu/giờ</span>
      </div>
      <span class="cd-shortcut-hint">Phím 1 / 2 đổi tab · Esc đóng</span>
    `;

    bodyEl.innerHTML = houses
      .map((house) => {
        let residentHtml = '';
        if (house.residents.length > 0) {
          const shown = house.residents.slice(0, 3);
          const extra = house.residents.length - shown.length;
          const imgs = shown
            .map((r) => {
              const url = getResidentStickerDataUrl(r);
              const rName = escapeHtml(r.name || r.id || 'Cư dân');
              return `<img class="cd-sticker-img" src="${url}" alt="${rName}" title="${rName}" />`;
            })
            .join('');
          const namesLabel = shown.map((r) => r.name || r.id || 'Cư dân').join(', ') + (extra > 0 ? ` +${extra}` : '');

          residentHtml = `
            <div class="cd-sticker-group">
              <span class="cd-sticker-stack">${imgs}</span>
              <span class="cd-resident-names">${escapeHtml(namesLabel)}</span>
            </div>
          `;
        } else {
          residentHtml = `<span class="cd-vacant-pill">☁️ Đang trống</span>`;
        }

        return `
          <article class="cd-row" data-res-id="${escapeHtml(house.id)}">
            <div class="cd-thumb">${renderResidentialThumbSvg(house)}</div>
            <div class="cd-info">
              <div class="cd-row-top">
                <span class="cd-name">${escapeHtml(house.name)}</span>
                <span class="cd-level-pill">Lv.${house.level} / ${house.maxLevel}</span>
                <span class="cd-rent-pill">● +${house.rentPerHour.toLocaleString('vi-VN')} xu/giờ</span>
              </div>
              <div class="cd-resident-line">
                ${residentHtml}
              </div>
            </div>
            <div class="cd-actions">
              <button type="button" class="cd-btn cd-btn-view" data-action="view-res" data-id="${escapeHtml(house.id)}">
                🔍 Xem
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    bodyEl.querySelectorAll('[data-action="view-res"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = houses.find((h) => h.id === btn.dataset.id);
        if (!target) return;
        closeModal();
        flyCameraToTarget(target, 'residential');
      });
    });
  }

  function renderPublicTab(bodyEl, summaryEl) {
    const pubs = getPublicDirectoryData();
    const unlockedCount = pubs.filter((p) => p.unlocked).length;
    const stars = getCityStars();
    const srs2 = getSrsLevel2Count();

    summaryEl.innerHTML = `
      <div class="cd-summary-pills">
        <span class="cd-mini-stat">🏛️ Đã mở: ${unlockedCount}/${pubs.length}</span>
        <span class="cd-mini-stat">⭐ Sao thành phố: ${stars}</span>
        <span class="cd-mini-stat">📘 Từ SRS Cấp 2+: ${srs2}</span>
      </div>
      <span class="cd-shortcut-hint">Ôn từ vựng để mở & nâng cấp</span>
    `;

    bodyEl.innerHTML = pubs
      .map((pub) => {
        const rowClass = pub.unlocked
          ? 'cd-row'
          : pub.canUnlockNow
            ? 'cd-row is-ready-unlock'
            : 'cd-row is-locked';

        const statusBadge = pub.unlocked
          ? `<span class="cd-status-pill is-open">✓ Đã mở · Lv.${pub.level}</span>`
          : `<span class="cd-status-pill is-closed">🔒 Chưa mở</span>`;

        const starChipClass = pub.starsMet ? 'is-met' : 'is-missing';
        const srsChipClass = pub.srsMet ? 'is-met' : 'is-missing';

        const condHtml = pub.unlocked
          ? `
            <div class="cd-cond-row">
              <span class="cd-cond-chip is-met">⭐ Đã đạt ${pub.reqStars} Sao</span>
              <span class="cd-cond-chip is-met">📘 Đã đạt ${pub.reqSrsWords} từ SRS Cấp 2+</span>
            </div>
          `
          : `
            <div class="cd-cond-row">
              <span class="cd-cond-chip ${starChipClass}">⭐ ${pub.cityStars}/${pub.reqStars} Sao thành phố</span>
              <span class="cd-cond-chip ${srsChipClass}">📘 ${pub.srs2Count}/${pub.reqSrsWords} từ SRS Cấp 2+</span>
            </div>
          `;

        let actionBtnHtml = '';
        if (!pub.unlocked) {
          actionBtnHtml = `
            <button type="button" class="cd-btn cd-btn-unlock ${pub.canUnlockNow ? 'is-ready' : ''}" data-action="pub-act" data-id="${escapeHtml(pub.id)}">
              ${pub.canUnlockNow ? '✨ Mở khóa' : '📖 Mở khóa'}
            </button>
          `;
        } else if (pub.isMaxLevel) {
          actionBtnHtml = `
            <button type="button" class="cd-btn cd-btn-max" disabled>
              ★ Tối đa
            </button>
          `;
        } else {
          actionBtnHtml = `
            <button type="button" class="cd-btn cd-btn-upgrade" data-action="pub-act" data-id="${escapeHtml(pub.id)}">
              ⬆ Nâng cấp
            </button>
          `;
        }

        return `
          <article class="${rowClass}" data-pub-id="${escapeHtml(pub.id)}">
            <div class="cd-thumb">
              ${renderPublicThumbSvg(pub, pub.unlocked)}
              ${!pub.unlocked ? '<span class="cd-lock-corner" aria-hidden="true">🔒</span>' : ''}
            </div>
            <div class="cd-info">
              <div class="cd-row-top">
                <span class="cd-name">${escapeHtml(pub.name)}</span>
                ${statusBadge}
              </div>
              ${condHtml}
              <div class="cd-buff-line">✨ ${escapeHtml(pub.buffLabel)}</div>
            </div>
            <div class="cd-actions">
              <button type="button" class="cd-btn cd-btn-view" data-action="view-pub" data-id="${escapeHtml(pub.id)}">
                🔍 Xem
              </button>
              ${actionBtnHtml}
            </div>
          </article>
        `;
      })
      .join('');

    bodyEl.querySelectorAll('[data-action="view-pub"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = pubs.find((p) => p.id === btn.dataset.id);
        if (!target) return;
        closeModal();
        flyCameraToTarget(target, 'public');
      });
    });

    bodyEl.querySelectorAll('[data-action="pub-act"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handlePublicAction(btn.dataset.id);
      });
    });
  }

  function renderDirectory() {
    if (!modalEl) return;
    const resList = getResidentialDirectoryData();
    const pubList = getPublicDirectoryData();
    const unlockedPubs = pubList.filter((p) => p.unlocked).length;

    const countResEl = modalEl.querySelector('#cdCountRes');
    const countPubEl = modalEl.querySelector('#cdCountPub');
    if (countResEl) countResEl.textContent = String(resList.length);
    if (countPubEl) countPubEl.textContent = `${unlockedPubs}/${pubList.length}`;

    modalEl.querySelectorAll('[data-cd-tab]').forEach((btn) => {
      const active = btn.dataset.cdTab === currentTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const bodyEl = modalEl.querySelector('#cdListBody');
    const summaryEl = modalEl.querySelector('#cdSummaryStrip');
    if (!bodyEl || !summaryEl) return;

    if (currentTab === 'residential') {
      renderResidentialTab(bodyEl, summaryEl);
    } else {
      renderPublicTab(bodyEl, summaryEl);
    }

    refreshToolbarIndicator();
  }

  function switchTab(tabName) {
    if (tabName !== 'residential' && tabName !== 'public') return;
    currentTab = tabName;
    renderDirectory();
  }

  function isOpen() {
    return Boolean(modalEl && !modalEl.hidden);
  }

  function openModal(tab) {
    createModal();
    if (tab === 'residential' || tab === 'public') currentTab = tab;
    stickerDataUrlCache.clear();
    modalEl.hidden = false;
    renderDirectory();
  }

  function closeModal() {
    if (modalEl) modalEl.hidden = true;
  }

  function toggleModal(tab) {
    if (isOpen()) closeModal();
    else openModal(tab);
  }

  // ==========================================================================
  // 11. TÍCH HỢP PHÍM TẮT & ĐỒNG BỘ MƯỢT VỚI CozyBridge / srs.js
  // ==========================================================================
  function patchCozyBridgeModalGuard() {
    const bridge = global.CozyBridge;
    if (!bridge || bridge._cityDirectoryPatched) return;
    bridge._cityDirectoryPatched = true;

    const origIsAnyModalOpen =
      typeof bridge.isAnyModalOpen === 'function' ? bridge.isAnyModalOpen.bind(bridge) : () => false;

    bridge.isAnyModalOpen = function () {
      return origIsAnyModalOpen() || isOpen();
    };

    if (typeof bridge.on === 'function') {
      bridge.on('stateChange', () => {
        if (isOpen()) renderDirectory();
        else refreshToolbarIndicator();
      });
    }
  }

  function bindGlobalShortcutsAndObservers() {
    global.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape' && isOpen()) {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
        return;
      }

      if (isOpen() && !isTyping) {
        if (e.key === '1') {
          e.preventDefault();
          switchTab('residential');
          return;
        }
        if (e.key === '2') {
          e.preventDefault();
          switchTab('public');
          return;
        }
      }

      if (!isTyping && (e.key === 'b' || e.key === 'B')) {
        const otherOpen = ['idleModal', 'vocabModal', 'challengeModal'].some((id) => {
          const el = document.getElementById(id);
          return el && !el.hidden;
        });
        if (!otherOpen) {
          e.preventDefault();
          toggleModal();
        }
      }
    });

    // Theo dõi đóng/mở vocabModal & challengeModal để cập nhật tiến độ SRS Cấp 2+ ngay lập tức
    ['vocabModal', 'challengeModal'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el || typeof MutationObserver === 'undefined') return;
      const obs = new MutationObserver(() => {
        refreshToolbarIndicator();
        if (isOpen()) renderDirectory();
      });
      obs.observe(el, { attributes: true, attributeFilter: ['hidden'] });
    });
  }

  function init() {
    injectStyles();
    createModal();
    mountToolbarButton();
    patchCozyBridgeModalGuard();
    bindGlobalShortcutsAndObservers();

    // Đồng bộ lại các công trình đã mở từ localStorage vào TownEngine sau khi engine sẵn sàng
    setTimeout(() => {
      const savedPubs = dirStore.publicState || {};
      PUBLIC_CATALOG.forEach((cat) => {
        if (savedPubs[cat.id]?.unlocked) {
          const livePubs = collectEngineCollections([
            'publicBuildings',
            'utilities',
            'facilities',
            'publicPlots',
            'plots',
            'buildings',
          ]);
          livePubs.forEach((obj) => {
            if (matchesCatalog(obj, cat)) {
              obj.unlocked = true;
              obj.isUnlocked = true;
              obj.built = true;
              obj.locked = false;
              obj.level = Math.max(Number(obj.level) || 1, Number(savedPubs[cat.id].level) || 1);
            }
          });
        }
      });
      refreshToolbarIndicator();
    }, 350);
  }

  // ==========================================================================
  // 12. XUẤT API TOÀN CỤC
  // ==========================================================================
  global.CityDirectory = {
    open: openModal,
    close: closeModal,
    toggle: toggleModal,
    switchTab,
    refresh: renderDirectory,
    isOpen,
    getResidentialList: getResidentialDirectoryData,
    getPublicList: getPublicDirectoryData,
    getSrsLevel2Count,
    getCityStars,
    flyToBuilding(id) {
      const all = [...getResidentialDirectoryData(), ...getPublicDirectoryData()];
      const found = all.find((x) => x.id === id || normKey(x.name) === normKey(id));
      if (found) {
        closeModal();
        flyCameraToTarget(found, found.kind ? 'residential' : 'public');
      }
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
