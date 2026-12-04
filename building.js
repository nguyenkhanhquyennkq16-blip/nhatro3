/**
 * ============================================================================
 * COZY APARTMENT — 2.5D ISOMETRIC COZY TOWN ENGINE (building.js — Phần 2A)
 * ============================================================================
 * Chuyển đổi từ mặt cắt dọc sang Bản Đồ Thị Trấn Khu Trọ 2.5D (Isometric Cozy Town):
 *  - Đường nhựa xám dịu (#7D8491) có vạch kẻ trắng đứt đoạn, vỉa hè kem nhạt,
 *    thảm cỏ xanh pastel (#B8D8A3), cột đèn đường & ghế đá.
 *  - 3 căn nhà trọ mái đỏ trung tâm có mặt cắt nhìn xuyên vào nội thất
 *    (giường ngủ, bàn học, thảm) + các lô đất trống rào chắn sọc vàng-đen
 *    (Lv.2 Mở, Lv.4 Mở, Lv.6 Mở, Lv.8 Mở, Lv.10 Mở).
 *  - Vùng dữ liệu TOWN_STATE (Lv.1 -> Lv.10, danh sách lô nhà, tọa độ Chủ nhà).
 *  - Di chuyển Chủ nhà bằng phím mũi tên (↑ ↓ ← →) hoặc click chuột trên phố & vào từng nhà.
 *  - Kéo chuột ngắm toàn cảnh + Zoom + / - mượt mà, ẩn/hiện đồng bộ phím H.
 *  - Giữ nguyên kết nối với sprites.js (Offscreen 2x Cache), srs.js & localStorage.
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH THỊ TRẤN 2.5D (BUILDING_CONFIG)
  // ==========================================================================
  const BUILDING_CONFIG = {
    storageKey: 'cozy_apt_building_v1',

    // Hệ trục Isometric 2:1 sắc nét
    iso: {
      tileW: 92,
      tileH: 46,
      mapCols: 22, // gx: 0 .. 22
      mapRows: 17, // gy: 0 .. 17
    },

    // Bảng màu Cozy Pastel dịu mắt
    palette: {
      skyBg: '#EFE7DA',
      grass: '#B8D8A3',
      grassLight: '#C5E1B2',
      grassDark: '#A3C68E',
      road: '#7D8491',
      roadEdge: '#69707D',
      roadDash: '#FFFDF9',
      sidewalk: '#F5EDE0',
      sidewalkEdge: '#DFD2BE',
      outline: '#5C4B43',
      roofRed: '#D97B6C',
      roofRedLight: '#E59082',
      roofRedDark: '#BD6254',
      roofTrim: '#FFFDF9',
      wallOuter: '#F8EFE3',
      wallSide: '#EADCCB',
      wallInnerLeft: '#FBF5EC',
      wallInnerRight: '#F3EAE0',
      floorWood: '#E5CAA9',
      floorWoodLine: '#D3B48F',
      dirtPad: '#E5D6BE',
      barrierYellow: '#F4CE5C',
      barrierDark: '#47413D',
      lampPost: '#6E6662',
      lampGlow: 'rgba(255, 241, 186, 0.42)',
      benchStone: '#E4DFD7',
      benchShadow: '#C7BFB4',
      sage: '#9DC095',
      sageSoft: '#EBF4E8',
      peach: '#F3C6C6',
      butter: '#F6DF9B',
      milk: '#FFFDF9',
    },

    camera: {
      minZoom: 0.48,
      maxZoom: 1.75,
      defaultZoom: 0.88,
      landlordSpeed: 3.15, // Đơn vị ô lưới (tile) / giây
    },

    // Danh sách 8 lô đất trong thị trấn: 3 nhà trọ mái đỏ mở sẵn (Lv.1) + 5 lô rào chắn mở dần tới Lv.10
    lotTemplates: [
      // --- 3 CĂN NHÀ TRỌ MÁI ĐỎ TRUNG TÂM (MỞ SẴN TỪ LV.1) ---
      {
        id: 'house_101',
        code: 'Nhà 101',
        name: 'Nhà Mái Đỏ 101',
        unlockLevel: 1,
        gx: 1.4,
        gy: 2.5,
        w: 3.1,
        d: 3.1,
        doorSide: 'south', // Mở cửa ra vỉa hè đại lộ trung tâm
        roofColor: '#D97B6C',
        rugColor: '#F3C6C6',
        bedColor: '#A8CEB4',
        defaultTenant: 'artist',
      },
      {
        id: 'house_102',
        code: 'Nhà 102',
        name: 'Nhà Mái Đỏ 102',
        unlockLevel: 1,
        gx: 5.2,
        gy: 2.5,
        w: 3.1,
        d: 3.1,
        doorSide: 'south',
        roofColor: '#DC8272',
        rugColor: '#F6DF9B',
        bedColor: '#A5C7DC',
        defaultTenant: 'student',
      },
      {
        id: 'house_103',
        code: 'Nhà 103',
        name: 'Nhà Mái Đỏ 103',
        unlockLevel: 1,
        gx: 9.0,
        gy: 2.5,
        w: 3.1,
        d: 3.1,
        doorSide: 'south',
        roofColor: '#D47568',
        rugColor: '#CFE4C6',
        bedColor: '#F3C6C6',
        defaultTenant: 'developer',
      },

      // --- 5 LÔ ĐẤT TRỐNG CÓ RÀO CHẮN SỌC VÀNG-ĐEN (MỞ THEO MỐC CẤP ĐỘ THỊ TRẤN) ---
      {
        id: 'lot_lv2',
        code: 'Lô 201',
        name: 'Góc Cà Phê & Nhà Trọ',
        unlockLevel: 2,
        gx: 1.4,
        gy: 10.6,
        w: 3.1,
        d: 3.1,
        doorSide: 'north',
        roofColor: '#D98574',
        rugColor: '#EBD9C5',
        bedColor: '#F6DF9B',
        defaultTenant: 'baker',
      },
      {
        id: 'lot_lv4',
        code: 'Lô 202',
        name: 'Khu Trọ Sân Vườn',
        unlockLevel: 4,
        gx: 5.2,
        gy: 10.6,
        w: 3.1,
        d: 3.1,
        doorSide: 'north',
        roofColor: '#D57C6E',
        rugColor: '#D7C9EA',
        bedColor: '#B7D9C2',
        defaultTenant: 'musician',
      },
      {
        id: 'lot_lv6',
        code: 'Lô 203',
        name: 'Nhà Trọ Phố Nắng',
        unlockLevel: 6,
        gx: 9.0,
        gy: 10.6,
        w: 3.1,
        d: 3.1,
        doorSide: 'north',
        roofColor: '#DD8475',
        rugColor: '#F4C9D2',
        bedColor: '#A9C8DF',
        defaultTenant: 'lady',
      },
      {
        id: 'lot_lv8',
        code: 'Lô 301',
        name: 'Biệt Thự Pastel Đông',
        unlockLevel: 8,
        gx: 16.4,
        gy: 2.5,
        w: 3.2,
        d: 3.1,
        doorSide: 'south',
        roofColor: '#D47669',
        rugColor: '#CCE2C8',
        bedColor: '#F3C6C6',
        defaultTenant: 'idol',
      },
      {
        id: 'lot_lv10',
        code: 'Lô 302',
        name: 'Dinh Thự Phố Trọ VIP',
        unlockLevel: 10,
        gx: 16.4,
        gy: 10.6,
        w: 3.2,
        d: 3.1,
        doorSide: 'north',
        roofColor: '#C96D60',
        rugColor: '#F6DF9B',
        bedColor: '#C7B8E4',
        defaultTenant: 'manager',
      },
    ],

    // Đường phố & vỉa hè (tọa độ lưới gx, gy)
    roads: {
      mainY1: 7.2,
      mainY2: 9.0,
      sidewalkNorthY1: 6.35,
      sidewalkNorthY2: 7.2,
      sidewalkSouthY1: 9.0,
      sidewalkSouthY2: 9.85,

      crossX1: 13.5,
      crossX2: 15.1,
      sidewalkWestX1: 12.7,
      sidewalkWestX2: 13.5,
      sidewalkEastX1: 15.1,
      sidewalkEastX2: 15.9,
    },

    // Cột đèn đường, ghế đá & cây xanh bố trí hài hòa dọc khu phố
    streetLamps: [
      { gx: 0.7, gy: 6.65 },
      { gx: 4.85, gy: 6.65 },
      { gx: 8.65, gy: 6.65 },
      { gx: 12.9, gy: 6.65 },
      { gx: 15.65, gy: 6.65 },
      { gx: 20.1, gy: 6.65 },
      { gx: 2.9, gy: 9.55 },
      { gx: 7.0, gy: 9.55 },
      { gx: 11.1, gy: 9.55 },
      { gx: 17.8, gy: 9.55 },
    ],

    benches: [
      { gx: 4.85, gy: 9.55, dir: 'h' },
      { gx: 8.65, gy: 9.55, dir: 'h' },
      { gx: 15.65, gy: 4.4, dir: 'v' },
      { gx: 12.95, gy: 12.1, dir: 'v' },
      { gx: 6.8, gy: 1.35, dir: 'h' },
    ],

    trees: [
      { gx: 0.55, gy: 1.4, size: 1.05, tone: 0 },
      { gx: 2.9, gy: 1.2, size: 0.92, tone: 1 },
      { gx: 10.6, gy: 1.25, size: 1.02, tone: 0 },
      { gx: 12.3, gy: 1.5, size: 0.88, tone: 2 },
      { gx: 16.2, gy: 1.3, size: 1.0, tone: 1 },
      { gx: 20.3, gy: 2.4, size: 1.08, tone: 0 },
      { gx: 20.4, gy: 5.3, size: 0.9, tone: 2 },
      { gx: 0.55, gy: 14.5, size: 1.04, tone: 1 },
      { gx: 4.85, gy: 14.7, size: 0.94, tone: 0 },
      { gx: 12.2, gy: 14.6, size: 1.0, tone: 2 },
      { gx: 16.0, gy: 14.8, size: 0.96, tone: 0 },
      { gx: 20.3, gy: 13.6, size: 1.05, tone: 1 },
    ],

    flowerTufts: [
      { gx: 1.7, gy: 1.6, c: '#F5B8C6' },
      { gx: 4.85, gy: 4.2, c: '#F9E097' },
      { gx: 8.65, gy: 4.3, c: '#F5B8C6' },
      { gx: 12.35, gy: 4.8, c: '#FFFDF9' },
      { gx: 17.8, gy: 1.5, c: '#F9E097' },
      { gx: 2.4, gy: 14.4, c: '#F5B8C6' },
      { gx: 8.7, gy: 14.5, c: '#FFFDF9' },
      { gx: 18.4, gy: 14.5, c: '#F5B8C6' },
    ],

    // Giữ lại cấu trúc tương thích nhẹ cho các module khác nếu cần đọc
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
  // 2. PHÉP CHIẾU ISOMETRIC 2.5D (GRID <-> WORLD <-> SCREEN)
  // ==========================================================================
  const ISO = BUILDING_CONFIG.iso;
  const HALF_TW = ISO.tileW / 2;
  const HALF_TH = ISO.tileH / 2;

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
  // 3. VÙNG DỮ LIỆU TOWN_STATE & LƯU TRỮ AN TOÀN LOCALSTORAGE
  // ==========================================================================
  function createDefaultTownState() {
    const unlockedLots = BUILDING_CONFIG.lotTemplates
      .filter((lot) => lot.unlockLevel <= 1)
      .map((lot) => lot.id);

    return {
      level: 1,         // Cấp độ thị trấn: Lv.1 -> Lv.10
      maxLevel: 10,
      unlockedLots,     // Danh sách ID các lô nhà đã mở khóa
      landlord: {
        gx: 6.75,       // Đứng trên vỉa hè trung tâm trước Nhà 102
        gy: 6.85,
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

  // Giữ lại mọi trường dữ liệu cũ trong cozy_apt_building_v1 để không làm mất dữ liệu localStorage cũ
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

      const lv = Math.max(1, Math.min(10, Number(savedTown.level) || 1));
      const validIds = new Set(BUILDING_CONFIG.lotTemplates.map((l) => l.id));
      const baseUnlocked = BUILDING_CONFIG.lotTemplates
        .filter((l) => l.unlockLevel <= lv)
        .map((l) => l.id);

      const mergedUnlocked = Array.from(
        new Set([
          ...baseUnlocked,
          ...(Array.isArray(savedTown.unlockedLots) ? savedTown.unlockedLots.filter((id) => validIds.has(id)) : []),
        ])
      );

      const gx = Number.isFinite(savedTown.landlord?.gx) ? savedTown.landlord.gx : fallback.landlord.gx;
      const gy = Number.isFinite(savedTown.landlord?.gy) ? savedTown.landlord.gy : fallback.landlord.gy;

      return {
        level: lv,
        maxLevel: 10,
        unlockedLots: mergedUnlocked,
        landlord: {
          gx: clamp(gx, 0.5, ISO.mapCols - 0.8),
          gy: clamp(gy, 1.2, ISO.mapRows - 1.2),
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
          unlockedLots: [...TOWN_STATE.unlockedLots],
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

  function isLotUnlocked(lot) {
    return TOWN_STATE.unlockedLots.includes(lot.id) || TOWN_STATE.level >= lot.unlockLevel;
  }

  function setTownLevel(nextLevel) {
    const lv = Math.max(1, Math.min(TOWN_STATE.maxLevel, Math.round(Number(nextLevel) || 1)));
    TOWN_STATE.level = lv;
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (lot.unlockLevel <= lv && !TOWN_STATE.unlockedLots.includes(lot.id)) {
        TOWN_STATE.unlockedLots.push(lot.id);
      }
    }
    if (global.CozyBridge) {
      global.CozyBridge.updateState({ buildingLevel: lv });
    }
    updateTownBadge();
    saveTownState();
    return lv;
  }

  // ==========================================================================
  // 4. THỰC THỂ CHỦ NHÀ, CƯ DÂN MẪU TRONG 3 NHÀ & CAMERA MƯỢT
  // ==========================================================================
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  const landlord = {
    get gx() { return TOWN_STATE.landlord.gx; },
    set gx(v) { TOWN_STATE.landlord.gx = v; },
    get gy() { return TOWN_STATE.landlord.gy; },
    set gy(v) { TOWN_STATE.landlord.gy = v; },
    x: 0,
    y: 0,
    floor: 0,
    facingLeft: TOWN_STATE.landlord.facingLeft,
    moving: false,
    walkClock: 0,
    waypoints: [],
  };

  // Vòng chạm phản hồi khi người chơi click di chuyển
  const clickRipples = [];

  // Cư dân thư giãn nhẹ bên trong các ngôi nhà đã mở khóa (lấy từ sprites.js)
  const houseResidents = new Map();

  function syncHouseResidents() {
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (!isLotUnlocked(lot)) {
        houseResidents.delete(lot.id);
        continue;
      }
      if (!houseResidents.has(lot.id)) {
        houseResidents.set(lot.id, {
          spriteId: lot.defaultTenant,
          gx: lot.gx + lot.w * 0.52,
          gy: lot.gy + lot.d * 0.58,
          targetGx: lot.gx + lot.w * 0.52,
          targetGy: lot.gy + lot.d * 0.58,
          facingLeft: false,
          state: 'idle',
          timer: 1.5 + Math.random() * 3.5,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  const initialCenter = isoToWorld(8.6, 7.6);
  const camera = {
    x: TOWN_STATE.camera.x ?? initialCenter.x,
    y: TOWN_STATE.camera.y ?? initialCenter.y,
    targetX: TOWN_STATE.camera.x ?? initialCenter.x,
    targetY: TOWN_STATE.camera.y ?? initialCenter.y,
    zoom: TOWN_STATE.camera.zoom,
    targetZoom: TOWN_STATE.camera.zoom,
    followLandlord: false,
    isDragging: false,
    dragMoved: false,
    dragStartX: 0,
    dragStartY: 0,
    camStartX: 0,
    camStartY: 0,
  };

  let canvas = null;
  let ctx = null;
  let viewW = 1280;
  let viewH = 720;
  let dpr = 1;
  let animTime = 0;
  let saveTimer = 0;
  let hoveredLotId = null;

  // ==========================================================================
  // 5. DI CHUYỂN CHỦ NHÀ TRÊN ĐƯỜNG PHỐ & VÀO TỪNG NHÀ (MŨI TÊN + CLICK)
  // ==========================================================================
  function getLotDoorOutsidePoint(lot) {
    const midX = lot.gx + lot.w * 0.5;
    if (lot.doorSide === 'north') {
      return { gx: midX, gy: lot.gy - 0.55 };
    }
    return { gx: midX, gy: lot.gy + lot.d + 0.55 };
  }

  function getLotInteriorCenter(lot) {
    return {
      gx: lot.gx + lot.w * 0.5,
      gy: lot.gy + lot.d * 0.56,
    };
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

  function isBlockedPosition(gx, gy) {
    if (gx < 0.45 || gx > ISO.mapCols - 0.65 || gy < 0.7 || gy > ISO.mapRows - 0.9) {
      return true;
    }
    // Chặn đi xuyên vào lô đất đang khóa có rào chắn sọc vàng-đen
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (!isLotUnlocked(lot)) {
        if (
          gx >= lot.gx - 0.12 &&
          gx <= lot.gx + lot.w + 0.12 &&
          gy >= lot.gy - 0.12 &&
          gy <= lot.gy + lot.d + 0.12
        ) {
          return true;
        }
      }
    }
    return false;
  }

  function sendLandlordToIso(targetGx, targetGy, opts = {}) {
    const safeGx = clamp(targetGx, 0.55, ISO.mapCols - 0.75);
    const safeGy = clamp(targetGy, 0.85, ISO.mapRows - 1.0);
    const startLot = findLotContaining(landlord.gx, landlord.gy, 0.05);
    const destLot = findLotContaining(safeGx, safeGy, 0.02);

    const queue = [];

    // Nếu đang ở trong một nhà và đi ra chỗ khác -> bước qua cửa ra vỉa hè trước cho tự nhiên
    if (startLot && isLotUnlocked(startLot) && (!destLot || destLot.id !== startLot.id)) {
      queue.push(getLotDoorOutsidePoint(startLot));
    }

    if (destLot && !isLotUnlocked(destLot)) {
      // Lô đất đang khóa -> Chủ nhà đi tới ngay trước hàng rào sọc vàng-đen
      const frontPt = getLotDoorOutsidePoint(destLot);
      queue.push({ ...frontPt, onArrive: opts.onArrive });
      landlord.waypoints = queue;
      return;
    }

    if (destLot && isLotUnlocked(destLot)) {
      // Đi vào trong căn nhà -> qua cửa trước rồi bước vào bên trong phòng
      if (!startLot || startLot.id !== destLot.id) {
        queue.push(getLotDoorOutsidePoint(destLot));
      }
      queue.push({
        gx: clamp(safeGx, destLot.gx + 0.45, destLot.gx + destLot.w - 0.45),
        gy: clamp(safeGy, destLot.gy + 0.55, destLot.gy + destLot.d - 0.35),
        onArrive: opts.onArrive,
      });
      landlord.waypoints = queue;
      return;
    }

    queue.push({ gx: safeGx, gy: safeGy, onArrive: opts.onArrive });
    landlord.waypoints = queue;
  }

  function updateLandlord(dt) {
    const keys = global.CozyBridge?.keys || {};
    const modalOpen = global.CozyBridge?.isAnyModalOpen?.() || false;

    // 1. Điều khiển trực tiếp bằng phím mũi tên (↑ ↓ ← →) theo hướng màn hình trực quan
    let sx = 0;
    let sy = 0;
    if (!modalOpen) {
      if (keys.left) sx -= 1;
      if (keys.right) sx += 1;
      if (keys.up) sy -= 1;
      if (keys.down) sy += 1;
    }

    if (sx !== 0 || sy !== 0) {
      landlord.waypoints = [];
      const len = Math.hypot(sx, sy);
      const nx = sx / len;
      const ny = sy / len;

      // Chuyển hướng màn hình (nx, ny) sang vector isometric (dgx, dgy)
      const isoDir = worldToIso(nx * HALF_TW, ny * HALF_TW * 0.62);
      const isoLen = Math.hypot(isoDir.gx, isoDir.gy) || 1;
      const step = BUILDING_CONFIG.camera.landlordSpeed * dt;
      const dgx = (isoDir.gx / isoLen) * step;
      const dgy = (isoDir.gy / isoLen) * step;

      const candX = landlord.gx + dgx;
      const candY = landlord.gy + dgy;

      if (!isBlockedPosition(candX, candY)) {
        landlord.gx = candX;
        landlord.gy = candY;
      } else if (!isBlockedPosition(candX, landlord.gy)) {
        landlord.gx = candX;
      } else if (!isBlockedPosition(landlord.gx, candY)) {
        landlord.gy = candY;
      }

      if (nx !== 0) landlord.facingLeft = nx < 0;
      landlord.moving = true;
      camera.followLandlord = true;
    } else if (landlord.waypoints.length > 0) {
      // 2. Đi theo điểm click chuột
      const wp = landlord.waypoints[0];
      const dx = wp.gx - landlord.gx;
      const dy = wp.gy - landlord.gy;
      const dist = Math.hypot(dx, dy);
      const step = BUILDING_CONFIG.camera.landlordSpeed * dt;

      if (dist <= step + 0.04) {
        landlord.gx = wp.gx;
        landlord.gy = wp.gy;
        landlord.waypoints.shift();
        if (typeof wp.onArrive === 'function') wp.onArrive();
      } else {
        const nextGx = landlord.gx + (dx / dist) * step;
        const nextGy = landlord.gy + (dy / dist) * step;
        const curWorld = isoToWorld(landlord.gx, landlord.gy);
        const nxtWorld = isoToWorld(nextGx, nextGy);
        if (Math.abs(nxtWorld.x - curWorld.x) > 0.25) {
          landlord.facingLeft = nxtWorld.x < curWorld.x;
        }
        landlord.gx = nextGx;
        landlord.gy = nextGy;
        landlord.moving = true;
      }
    } else {
      landlord.moving = false;
    }

    if (landlord.moving) {
      landlord.walkClock += dt;
    }

    // Cập nhật tọa độ thế giới & ngôi nhà hiện tại Chủ nhà đang đứng
    const wpPos = isoToWorld(landlord.gx, landlord.gy);
    landlord.x = wpPos.x;
    landlord.y = wpPos.y;
    const insideLot = findLotContaining(landlord.gx, landlord.gy, 0);
    TOWN_STATE.landlord.currentHouseId = insideLot && isLotUnlocked(insideLot) ? insideLot.id : null;
    TOWN_STATE.landlord.facingLeft = landlord.facingLeft;
  }

  function updateHouseResidents(dt) {
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (!isLotUnlocked(lot)) continue;
      const actor = houseResidents.get(lot.id);
      if (!actor) continue;

      actor.timer -= dt;
      if (actor.state === 'walk') {
        const dx = actor.targetGx - actor.gx;
        const dy = actor.targetGy - actor.gy;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.08) {
          actor.gx = actor.targetGx;
          actor.gy = actor.targetGy;
          actor.state = Math.random() < 0.45 ? 'sit' : 'idle';
          actor.timer = 2.6 + Math.random() * 4.2;
        } else {
          const step = 0.85 * dt;
          const prevW = isoToWorld(actor.gx, actor.gy);
          actor.gx += (dx / dist) * step;
          actor.gy += (dy / dist) * step;
          const nextW = isoToWorld(actor.gx, actor.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.05) actor.facingLeft = nextW.x < prevW.x;
        }
      } else if (actor.timer <= 0) {
        const roll = Math.random();
        if (roll < 0.55) {
          actor.state = 'walk';
          actor.targetGx = lot.gx + 0.75 + Math.random() * (lot.w - 1.45);
          actor.targetGy = lot.gy + 0.85 + Math.random() * (lot.d - 1.45);
          actor.timer = 4;
        } else if (roll < 0.78) {
          actor.state = 'sit';
          actor.timer = 3 + Math.random() * 3.5;
        } else {
          actor.state = 'idle';
          actor.timer = 2.5 + Math.random() * 3.5;
        }
      }
    }
  }

  // ==========================================================================
  // 6. CẬP NHẬT CHÍNH (60FPS)
  // ==========================================================================
  function update(dt) {
    animTime += dt;

    updateLandlord(dt);
    updateHouseResidents(dt);

    // Vòng sóng phản hồi khi click
    for (let i = clickRipples.length - 1; i >= 0; i--) {
      clickRipples[i].life -= dt;
      if (clickRipples[i].life <= 0) clickRipples.splice(i, 1);
    }

    // Camera bám mượt theo Chủ nhà hoặc điểm kéo tay
    if (camera.followLandlord && !camera.isDragging) {
      camera.targetX = landlord.x;
      camera.targetY = landlord.y - 26;
    }
    const smooth = 1 - Math.exp(-7.5 * dt);
    camera.x += (camera.targetX - camera.x) * smooth;
    camera.y += (camera.targetY - camera.y) * smooth;
    camera.zoom += (camera.targetZoom - camera.zoom) * smooth;

    // Lưu tọa độ Chủ nhà & camera định kỳ mỗi 4 giây
    saveTimer += dt;
    if (saveTimer >= 4) {
      saveTimer = 0;
      saveTownState();
    }
  }

  // ==========================================================================
  // 7. TIỆN ÍCH VẼ HÌNH KHỐI 2.5D ISOMETRIC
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

  /**
   * Vẽ khối hộp 2.5D (3 mặt nhìn thấy: nắp trên, mặt trước-trái, mặt trước-phải)
   */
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

  function drawIsoWall(gx1, gy1, gx2, gy2, h, fill, strokeW = 1.7, baseElev = 0) {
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

  // Vẽ nhân vật trực tiếp từ Offscreen Cache 2x của sprites.js (60fps)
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
  // 8. VẼ NỀN THỊ TRẤN 2.5D: CỎ PASTEL, VỈA HÈ KEM, ĐƯỜNG NHỰA VẠCH ĐỨT ĐOẠN
  // ==========================================================================
  function drawTownGround() {
    const P = BUILDING_CONFIG.palette;
    const R = BUILDING_CONFIG.roads;

    // 1. Khối nền thị trấn nổi 2.5D (thảm cỏ xanh pastel #B8D8A3 + mép đất dịu)
    drawIsoBox(0, 0, ISO.mapCols, ISO.mapRows, 22, {
      top: P.grass,
      left: '#C7B49A',
      right: '#B5A186',
    }, 2.2, -22);

    // Mảng cỏ sáng dịu tạo chiều sâu ô đất khu phố
    drawIsoQuad(0.6, 0.7, 11.7, 5.4, P.grassLight, 0);
    drawIsoQuad(0.6, 10.1, 11.7, 5.6, P.grassLight, 0);
    drawIsoQuad(16.1, 0.7, 5.1, 5.4, P.grassLight, 0);
    drawIsoQuad(16.1, 10.1, 5.1, 5.6, P.grassLight, 0);

    // 2. Vỉa hè kem nhạt chạy dọc 2 bên đại lộ & phố nhánh
    drawIsoQuad(0, R.sidewalkNorthY1, ISO.mapCols, R.sidewalkNorthY2 - R.sidewalkNorthY1, P.sidewalk, 1.2);
    drawIsoQuad(0, R.sidewalkSouthY1, ISO.mapCols, R.sidewalkSouthY2 - R.sidewalkSouthY1, P.sidewalk, 1.2);
    drawIsoQuad(R.sidewalkWestX1, 0, R.sidewalkWestX2 - R.sidewalkWestX1, ISO.mapRows, P.sidewalk, 1.2);
    drawIsoQuad(R.sidewalkEastX1, 0, R.sidewalkEastX2 - R.sidewalkEastX1, ISO.mapRows, P.sidewalk, 1.2);

    // Đường ron gạch vỉa hè tinh tế
    ctx.strokeStyle = 'rgba(165, 146, 126, 0.35)';
    ctx.lineWidth = 1;
    for (let x = 1; x < ISO.mapCols; x += 1) {
      if (x > R.sidewalkWestX1 && x < R.sidewalkEastX2) continue;
      const a1 = isoToWorld(x, R.sidewalkNorthY1);
      const b1 = isoToWorld(x, R.sidewalkNorthY2);
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(b1.x, b1.y); ctx.stroke();

      const a2 = isoToWorld(x, R.sidewalkSouthY1);
      const b2 = isoToWorld(x, R.sidewalkSouthY2);
      ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
    }

    // 3. Đường nhựa xám dịu (#7D8491) cắt nhau thành ngã tư thoáng đẹp
    drawIsoQuad(0, R.mainY1, ISO.mapCols, R.mainY2 - R.mainY1, P.road, 0);
    drawIsoQuad(R.crossX1, 0, R.crossX2 - R.crossX1, ISO.mapRows, P.road, 0);

    // Viền bó vỉa mềm dọc mép đường nhựa
    ctx.strokeStyle = P.roadEdge;
    ctx.lineWidth = 1.6;
    const curbLines = [
      [0, R.mainY1, R.crossX1, R.mainY1],
      [R.crossX2, R.mainY1, ISO.mapCols, R.mainY1],
      [0, R.mainY2, R.crossX1, R.mainY2],
      [R.crossX2, R.mainY2, ISO.mapCols, R.mainY2],
      [R.crossX1, 0, R.crossX1, R.mainY1],
      [R.crossX1, R.mainY2, R.crossX1, ISO.mapRows],
      [R.crossX2, 0, R.crossX2, R.mainY1],
      [R.crossX2, R.mainY2, R.crossX2, ISO.mapRows],
    ];
    for (const [x1, y1, x2, y2] of curbLines) {
      const a = isoToWorld(x1, y1);
      const b = isoToWorld(x2, y2);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // 4. Vạch kẻ đường màu trắng đứt đoạn giữa đường nhựa
    ctx.save();
    ctx.strokeStyle = P.roadDash;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    const midMainY = (R.mainY1 + R.mainY2) / 2;
    for (let x = 0.4; x < ISO.mapCols - 0.4; x += 1.25) {
      if (x > R.crossX1 - 0.6 && x < R.crossX2 + 0.2) continue;
      const a = isoToWorld(x, midMainY);
      const b = isoToWorld(Math.min(ISO.mapCols - 0.3, x + 0.65), midMainY);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    const midCrossX = (R.crossX1 + R.crossX2) / 2;
    for (let y = 0.4; y < ISO.mapRows - 0.4; y += 1.25) {
      if (y > R.mainY1 - 0.6 && y < R.mainY2 + 0.2) continue;
      const a = isoToWorld(midCrossX, y);
      const b = isoToWorld(midCrossX, Math.min(ISO.mapRows - 0.3, y + 0.65));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Vạch sang đường (zebra crosswalk) tại ngã tư
    for (let i = 0; i < 4; i++) {
      const yBand = R.mainY1 + 0.24 + i * 0.42;
      drawIsoQuad(R.crossX1 - 0.55, yBand, 0.4, 0.2, 'rgba(255, 253, 249, 0.85)', 0);
      drawIsoQuad(R.crossX2 + 0.15, yBand, 0.4, 0.2, 'rgba(255, 253, 249, 0.85)', 0);
    }
    ctx.restore();

    // 5. Cụm hoa nhỏ trang trí trên thảm cỏ
    for (const fl of BUILDING_CONFIG.flowerTufts) {
      const pt = isoToWorld(fl.gx, fl.gy);
      ctx.fillStyle = '#92B97C';
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 2, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [ox, oy] of [[-5, -1], [1, -3], [6, 0]]) {
        ctx.fillStyle = fl.c;
        ctx.beginPath();
        ctx.arc(pt.x + ox, pt.y + oy, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Nền sân, lối vào, sàn gỗ & thảm cho từng lô nhà (vẽ ở lớp đất để nhân vật đứng lên trên)
    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (isLotUnlocked(lot)) {
        drawHouseFloorAndRug(lot);
      } else {
        drawLockedLotPad(lot);
      }
    }

    // 7. Vòng sáng phản hồi điểm vừa click
    for (const rp of clickRipples) {
      const progress = 1 - rp.life / rp.maxLife;
      const pt = isoToWorld(rp.gx, rp.gy);
      ctx.save();
      ctx.globalAlpha = (1 - progress) * 0.75;
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, 10 + progress * 22, 5 + progress * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ==========================================================================
  // 9. VẼ NHÀ TRỌ MÁI ĐỎ MẶT CẮT 2.5D (GIƯỜNG NGỦ, BÀN HỌC, THẢM)
  // ==========================================================================
  function drawHouseFloorAndRug(lot) {
    const P = BUILDING_CONFIG.palette;

    // Lối lát đá nhỏ nối từ cửa nhà ra vỉa hè
    const doorMidX = lot.gx + lot.w * 0.5;
    if (lot.doorSide === 'south') {
      drawIsoQuad(doorMidX - 0.42, lot.gy + lot.d, 0.84, 0.8, '#EFE5D5', 1.1);
    } else {
      drawIsoQuad(doorMidX - 0.42, lot.gy - 0.8, 0.84, 0.8, '#EFE5D5', 1.1);
    }

    // Bóng đổ mềm của ngôi nhà trên cỏ
    drawIsoQuad(lot.gx + 0.12, lot.gy + 0.14, lot.w + 0.08, lot.d + 0.08, 'rgba(72, 62, 52, 0.14)', 0);

    // Sàn gỗ ấm bên trong căn nhà
    drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, P.floorWood, 1.8);

    // Vân ván sàn gỗ song song theo trục gx
    ctx.strokeStyle = P.floorWoodLine;
    ctx.lineWidth = 1.0;
    for (let s = 0.5; s < lot.d; s += 0.52) {
      const a = isoToWorld(lot.gx + 0.06, lot.gy + s);
      const b = isoToWorld(lot.gx + lot.w - 0.06, lot.gy + s);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Thảm trải sàn pastel êm ái ở trung tâm phòng (nổi bật khi nhìn xuyên vào nhà)
    drawIsoQuad(
      lot.gx + 0.85,
      lot.gy + 1.05,
      lot.w - 1.65,
      lot.d - 1.75,
      lot.rugColor || '#F3C6C6',
      1.3
    );
    drawIsoQuad(
      lot.gx + 1.0,
      lot.gy + 1.2,
      lot.w - 1.95,
      lot.d - 2.05,
      'rgba(255, 253, 249, 0.45)',
      0
    );

    // Viền sáng dịu nếu chuột đang rê vào ngôi nhà
    if (hoveredLotId === lot.id) {
      ctx.save();
      drawIsoQuad(lot.gx - 0.05, lot.gy - 0.05, lot.w + 0.1, lot.d + 0.1, 'rgba(255, 253, 249, 0.14)', 0);
      ctx.restore();
    }
  }

  function drawHouseBackShellAndRedRoof(lot) {
    const P = BUILDING_CONFIG.palette;
    const wallH = 62;
    const roofPeak = 34;

    // 1. Hai bức tường hậu (sau-trái & sau-phải) tạo góc cắt mở nhìn xuyên vào nhà
    drawIsoWall(lot.gx, lot.gy, lot.gx, lot.gy + lot.d, wallH, P.wallInnerLeft, 1.8);
    drawIsoWall(lot.gx, lot.gy, lot.gx + lot.w, lot.gy, wallH, P.wallInnerRight, 1.8);

    // Len chân tường gỗ ấm
    drawIsoWall(lot.gx, lot.gy, lot.gx, lot.gy + lot.d, 7, '#DFC4A2', 0);
    drawIsoWall(lot.gx, lot.gy, lot.gx + lot.w, lot.gy, 7, '#D5B896', 0);

    // Cửa sổ pastel sáng dịu trên tường sau-phải
    drawIsoWall(lot.gx + 0.9, lot.gy + 0.02, lot.gx + 2.15, lot.gy + 0.02, 24, '#DFF0F7', 1.5, 22);
    const wMidTop = isoToWorld(lot.gx + 1.52, lot.gy + 0.02);
    setOutline(1.2);
    ctx.beginPath();
    ctx.moveTo(wMidTop.x, wMidTop.y - 46);
    ctx.lineTo(wMidTop.x, wMidTop.y - 22);
    ctx.stroke();

    // Khung tranh nhỏ xinh trên tường sau-trái
    drawIsoWall(lot.gx + 0.02, lot.gy + 1.0, lot.gx + 0.02, lot.gy + 1.75, 17, '#FFFDF9', 1.3, 27);
    drawIsoWall(lot.gx + 0.03, lot.gy + 1.12, lot.gx + 0.03, lot.gy + 1.63, 12, lot.rugColor || '#F3C6C6', 0, 29.5);

    // 2. Mái ngói đỏ kiểu mặt cắt (phủ đẹp phần nóc hậu để vừa thấy mái đỏ đặc trưng vừa nhìn rõ nội thất)
    const roofCol = lot.roofColor || P.roofRed;
    const cBack = isoToWorld(lot.gx - 0.14, lot.gy - 0.14);
    const cRight = isoToWorld(lot.gx + lot.w + 0.12, lot.gy - 0.12);
    const cLeft = isoToWorld(lot.gx - 0.12, lot.gy + lot.d + 0.12);
    const cMidRight = isoToWorld(lot.gx + lot.w * 0.62, lot.gy + lot.d * 0.34);
    const cMidLeft = isoToWorld(lot.gx + lot.w * 0.34, lot.gy + lot.d * 0.62);

    const apex = { x: cBack.x, y: cBack.y - wallH - roofPeak };

    // Mái đỏ dốc bên trái
    fillPoly(
      [
        apex,
        { x: cLeft.x, y: cLeft.y - wallH + 4 },
        { x: cMidLeft.x, y: cMidLeft.y - wallH - 12 },
      ],
      roofCol,
      1.9
    );

    // Mái đỏ dốc bên phải (sáng hơn nhẹ đón nắng)
    fillPoly(
      [
        apex,
        { x: cMidRight.x, y: cMidRight.y - wallH - 12 },
        { x: cRight.x, y: cRight.y - wallH + 4 },
      ],
      P.roofRedLight,
      1.9
    );

    // Mảng nóc giữa nối 2 mái tạo hình mái nhà đầy đặn ấm áp
    fillPoly(
      [
        apex,
        { x: cMidLeft.x, y: cMidLeft.y - wallH - 12 },
        { x: cMidRight.x, y: cMidRight.y - wallH - 12 },
      ],
      P.roofRedDark,
      1.8
    );

    // Viền trắng bo mép mái & ống khói gạch nhỏ xinh
    ctx.strokeStyle = P.roofTrim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cLeft.x + 2, cLeft.y - wallH + 2);
    ctx.lineTo(apex.x, apex.y + 1);
    ctx.lineTo(cRight.x - 2, cRight.y - wallH + 2);
    ctx.stroke();

    // Ống khói nhỏ góc mái
    drawIsoBox(lot.gx + 0.28, lot.gy + 0.28, 0.42, 0.42, 16, {
      top: '#FFFDF9',
      left: '#DFB99B',
      right: '#C79F82',
    }, 1.4, wallH + roofPeak - 14);

    // Biển số nhà nhỏ xinh gắn trên đỉnh mái
    const tagPt = { x: apex.x, y: apex.y - 16 };
    ctx.save();
    ctx.font = '800 11px "Nunito", sans-serif';
    const tw = Math.max(58, ctx.measureText(lot.code).width + 16);
    ctx.fillStyle = '#FFFDF9';
    setOutline(1.5);
    ctx.beginPath();
    ctx.roundRect(tagPt.x - tw / 2, tagPt.y - 10, tw, 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = P.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lot.code, tagPt.x, tagPt.y + 0.5);
    ctx.restore();
  }

  function drawHouseFrontCutawayWalls(lot) {
    const P = BUILDING_CONFIG.palette;
    const lowH = 14; // Tường cắt thấp để nhìn xuyên trọn vẹn giường, bàn học, thảm & nhân vật
    const gx2 = lot.gx + lot.w;
    const gy2 = lot.gy + lot.d;

    // Tường trước-phải (cắt thấp liền mạch)
    drawIsoWall(gx2, lot.gy, gx2, gy2, lowH, P.wallSide, 1.7);

    // Tường trước-trái (chừa lối cửa rộng ở giữa để Chủ nhà bước thẳng vào)
    if (lot.doorSide === 'south') {
      const doorStart = lot.gx + lot.w * 0.34;
      const doorEnd = lot.gx + lot.w * 0.66;
      drawIsoWall(lot.gx, gy2, doorStart, gy2, lowH, P.wallOuter, 1.7);
      drawIsoWall(doorEnd, gy2, gx2, gy2, lowH, P.wallOuter, 1.7);
      // Thảm chùi chân nhỏ ngay ngưỡng cửa
      drawIsoQuad(doorStart + 0.08, gy2 - 0.12, doorEnd - doorStart - 0.16, 0.26, '#9DC095', 1.1);
    } else {
      drawIsoWall(lot.gx, gy2, gx2, gy2, lowH, P.wallOuter, 1.7);
    }
  }

  // Nội thất 2.5D bên trong từng căn nhà trọ: Giường ngủ, Bàn học & Chậu cây
  function drawIsoBed(lot) {
    const bx = lot.gx + 0.2;
    const by = lot.gy + 0.3;
    // Khung giường gỗ + đầu giường cao
    drawIsoBox(bx, by, 1.28, 0.85, 11, {
      top: '#FFFDF9',
      left: '#D2A67E',
      right: '#BC8F67',
    }, 1.4);
    // Đầu giường
    drawIsoBox(bx, by, 0.16, 0.85, 22, {
      top: '#DFB68E',
      left: '#C89B73',
      right: '#B38760',
    }, 1.3);
    // Gối trắng kem
    drawIsoBox(bx + 0.18, by + 0.12, 0.3, 0.6, 5, {
      top: '#FFFDF9',
      left: '#EFE6DA',
      right: '#E2D6C7',
    }, 1.1, 11);
    // Chăn pastel phủ nửa cuối giường
    drawIsoBox(bx + 0.5, by + 0.03, 0.77, 0.79, 4, {
      top: lot.bedColor || '#A8CEB4',
      left: '#93B99F',
      right: '#84AA90',
    }, 1.2, 11);
  }

  function drawIsoStudyDesk(lot) {
    const dx = lot.gx + 1.85;
    const dy = lot.gy + 0.2;
    // Chân & thân bàn học gỗ ấm
    drawIsoBox(dx, dy, 1.0, 0.58, 16, {
      top: '#EBD3B4',
      left: '#D4B38E',
      right: '#C19D77',
    }, 1.4);
    // Sách xếp trên mặt bàn
    drawIsoBox(dx + 0.12, dy + 0.12, 0.34, 0.28, 4.5, {
      top: '#9DC095',
      left: '#FFFDF9',
      right: '#EFE7DA',
    }, 1.1, 16);
    // Đèn học tròn pastel vàng ấm trên bàn
    const lampPt = isoToWorld(dx + 0.75, dy + 0.22);
    setOutline(1.3);
    ctx.beginPath();
    ctx.moveTo(lampPt.x, lampPt.y - 16);
    ctx.lineTo(lampPt.x, lampPt.y - 25);
    ctx.stroke();
    ctx.fillStyle = '#F6DF9B';
    ctx.beginPath();
    ctx.arc(lampPt.x, lampPt.y - 26, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ghế ngồi học nhỏ trước bàn
    drawIsoBox(dx + 0.34, dy + 0.72, 0.38, 0.38, 9, {
      top: '#F3C6C6',
      left: '#DFACAC',
      right: '#CE9898',
    }, 1.2);
  }

  function drawIsoIndoorPlant(lot) {
    const px = lot.gx + 0.24;
    const py = lot.gy + lot.d - 0.65;
    drawIsoBox(px, py, 0.36, 0.36, 10, {
      top: '#A67858',
      left: '#D99B7B',
      right: '#C38566',
    }, 1.2);
    const top = isoToWorld(px + 0.18, py + 0.18);
    ctx.fillStyle = '#8DB882';
    setOutline(1.3);
    ctx.beginPath();
    ctx.arc(top.x, top.y - 17, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // ==========================================================================
  // 10. VẼ LÔ ĐẤT TRỐNG CÓ RÀO CHẮN SỌC VÀNG-ĐEN (Lv.2 Mở, Lv.4 Mở...)
  // ==========================================================================
  function drawLockedLotPad(lot) {
    const P = BUILDING_CONFIG.palette;
    drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, P.dirtPad, 1.6);
    drawIsoQuad(lot.gx + 0.18, lot.gy + 0.18, lot.w - 0.36, lot.d - 0.36, '#DDD0B8', 0);
  }

  function drawStripedBarrierSegment(gx1, gy1, gx2, gy2) {
    const P = BUILDING_CONFIG.palette;
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    const barTop = 18;
    const barBot = 9;

    // 2 chân trụ gỗ/sắt hai đầu hàng rào
    setOutline(2.2);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - barTop - 2);
    ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - barTop - 2);
    ctx.stroke();

    // Thanh chắn sọc vàng-đen xen kẽ sắc nét
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      const t0 = i / stripes;
      const t1 = (i + 1) / stripes;
      const x0 = a.x + (b.x - a.x) * t0;
      const y0 = a.y + (b.y - a.y) * t0;
      const x1 = a.x + (b.x - a.x) * t1;
      const y1 = a.y + (b.y - a.y) * t1;

      fillPoly(
        [
          { x: x0, y: y0 - barTop },
          { x: x1, y: y1 - barTop },
          { x: x1, y: y1 - barBot },
          { x: x0, y: y0 - barBot },
        ],
        i % 2 === 0 ? P.barrierYellow : P.barrierDark,
        0
      );
    }

    // Viền bao thanh chắn cho gọn nét Cozy Pastel
    fillPoly(
      [
        { x: a.x, y: a.y - barTop },
        { x: b.x, y: b.y - barTop },
        { x: b.x, y: b.y - barBot },
        { x: a.x, y: a.y - barBot },
      ],
      null,
      1.5
    );
  }

  function drawLockedLotSign(lot) {
    const P = BUILDING_CONFIG.palette;
    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);

    // Chóp nón công trình nhỏ 2 bên biển báo
    for (const ox of [-26, 26]) {
      const cx = center.x + ox;
      const cy = center.y + 6;
      fillPoly(
        [
          { x: cx - 5, y: cy },
          { x: cx + 5, y: cy },
          { x: cx, y: cy - 11 },
        ],
        '#EE9B6B',
        1.3
      );
    }

    // Trụ biển báo
    setOutline(2.4);
    ctx.beginPath();
    ctx.moveTo(center.x, center.y + 4);
    ctx.lineTo(center.x, center.y - 26);
    ctx.stroke();

    // Tấm bảng ghi mốc cấp độ mở khóa: "Lv.2 Mở", "Lv.4 Mở", "Lv.6 Mở"...
    const label = `🔒 Lv.${lot.unlockLevel} Mở`;
    ctx.save();
    ctx.font = '800 12.5px "Nunito", sans-serif';
    const bw = Math.max(88, ctx.measureText(label).width + 22);
    const bh = 28;

    ctx.fillStyle = hoveredLotId === lot.id ? '#FFF4CE' : '#FFFDF9';
    setOutline(1.8);
    ctx.beginPath();
    ctx.roundRect(center.x - bw / 2, center.y - 46, bw, bh, 11);
    ctx.fill();
    ctx.stroke();

    // Dải vàng-đen nhỏ trang trí viền trên biển
    ctx.fillStyle = P.barrierYellow;
    ctx.fillRect(center.x - bw / 2 + 8, center.y - 44.5, bw - 16, 3.2);

    ctx.fillStyle = P.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, center.x, center.y - 30.5);
    ctx.restore();
  }

  // ==========================================================================
  // 11. VẼ ĐỒ TRANG TRÍ KHU PHỐ (CỘT ĐÈN ĐƯỜNG, GHẾ ĐÁ, CÂY XANH)
  // ==========================================================================
  function drawStreetLamp(lamp) {
    const P = BUILDING_CONFIG.palette;
    const pt = isoToWorld(lamp.gx, lamp.gy);

    // Bóng tròn & quầng sáng ấm dịu dưới đất
    ctx.fillStyle = 'rgba(78, 68, 60, 0.14)';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y + 1, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Đế trụ + thân cột đèn cổ điển
    drawIsoBox(lamp.gx - 0.1, lamp.gy - 0.1, 0.2, 0.2, 6, {
      top: '#958D88',
      left: '#7F7772',
      right: '#6E6662',
    }, 1.2);

    ctx.strokeStyle = P.lampPost;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - 5);
    ctx.lineTo(pt.x, pt.y - 52);
    ctx.stroke();

    // Chụp đèn & bóng đèn tỏa sáng dịu
    ctx.fillStyle = P.lampGlow;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 54, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF5C4';
    setOutline(1.4);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 54, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mũ đèn nhỏ trên đỉnh
    fillPoly(
      [
        { x: pt.x - 8, y: pt.y - 58 },
        { x: pt.x + 8, y: pt.y - 58 },
        { x: pt.x, y: pt.y - 64 },
      ],
      P.lampPost,
      1.3
    );
  }

  function drawStoneBench(bench) {
    const P = BUILDING_CONFIG.palette;
    const isH = bench.dir === 'h';
    const w = isH ? 0.92 : 0.42;
    const d = isH ? 0.42 : 0.92;
    const gx = bench.gx - w / 2;
    const gy = bench.gy - d / 2;

    // Bóng dưới ghế đá
    drawIsoQuad(gx + 0.06, gy + 0.08, w, d, 'rgba(80, 70, 62, 0.16)', 0);

    // 2 chân đá
    drawIsoBox(gx + 0.06, gy + 0.06, isH ? 0.18 : w - 0.12, isH ? d - 0.12 : 0.18, 6, {
      top: P.benchStone,
      left: P.benchShadow,
      right: '#B5ACA0',
    }, 1.2);
    drawIsoBox(
      isH ? gx + w - 0.24 : gx + 0.06,
      isH ? gy + 0.06 : gy + d - 0.24,
      isH ? 0.18 : w - 0.12,
      isH ? d - 0.12 : 0.18,
      6,
      { top: P.benchStone, left: P.benchShadow, right: '#B5ACA0' },
      1.2
    );

    // Mặt ghế đá mịn màu kem xám sáng
    drawIsoBox(gx, gy, w, d, 4.5, {
      top: '#F3EFE9',
      left: P.benchStone,
      right: P.benchShadow,
    }, 1.4, 6);
  }

  function drawPastelTree(tree) {
    const pt = isoToWorld(tree.gx, tree.gy);
    const s = tree.size || 1;
    const sway = Math.sin(animTime * 1.4 + tree.gx) * 1.3;
    const tones = [
      ['#9BC489', '#87B276'],
      ['#A9CE95', '#92BA80'],
      ['#91BC84', '#7CA970'],
    ];
    const [lightC, darkC] = tones[tree.tone % tones.length];

    // Bóng râm dưới gốc cây
    ctx.fillStyle = 'rgba(72, 92, 62, 0.18)';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y + 3, 21 * s, 10.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thân cây nâu ấm
    ctx.fillStyle = '#B88D6B';
    setOutline(1.6);
    ctx.beginPath();
    ctx.roundRect(pt.x - 4.5 * s, pt.y - 26 * s, 9 * s, 27 * s, 3);
    ctx.fill();
    ctx.stroke();

    // Tán lá tròn 3 cụm bồng bềnh
    ctx.fillStyle = darkC;
    ctx.beginPath();
    ctx.arc(pt.x - 11 * s + sway * 0.6, pt.y - 31 * s, 13 * s, 0, Math.PI * 2);
    ctx.arc(pt.x + 11 * s + sway * 0.6, pt.y - 30 * s, 12.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = lightC;
    ctx.beginPath();
    ctx.arc(pt.x + sway, pt.y - 41 * s, 17 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Điểm nhấn ánh nắng mềm trên đỉnh tán lá
    ctx.fillStyle = 'rgba(255, 253, 245, 0.25)';
    ctx.beginPath();
    ctx.arc(pt.x - 4 * s + sway, pt.y - 46 * s, 6.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // ==========================================================================
  // 12. PIPELINE RENDER CHÍNH (DEPTH-SORTING 2.5D MƯỢT 60FPS)
  // ==========================================================================
  function render() {
    if (!ctx) return;
    const P = BUILDING_CONFIG.palette;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = P.skyBg;
    ctx.fillRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW / 2, viewH / 2);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Lớp 1: Toàn bộ mặt đất, cỏ, đường nhựa, vạch trắng, vỉa hè, sàn & thảm trong nhà
    drawTownGround();

    // Lớp 2: Gom toàn bộ vật thể 3D (tường, mái, nội thất, rào chắn, đèn, ghế đá, cây, cư dân, Chủ nhà) để sắp xếp độ sâu chuẩn 2.5D
    const drawables = [];

    for (const lot of BUILDING_CONFIG.lotTemplates) {
      if (isLotUnlocked(lot)) {
        // Tường hậu + mái đỏ (nằm phía sau đồ đạc & nhân vật bên trong)
        drawables.push({
          sortKey: lot.gx + lot.gy + 0.4,
          draw: () => drawHouseBackShellAndRedRoof(lot),
        });
        // Nội thất bên trong: giường ngủ, bàn học, chậu cây
        drawables.push({
          sortKey: lot.gx + 0.85 + lot.gy + 0.72,
          draw: () => drawIsoBed(lot),
        });
        drawables.push({
          sortKey: lot.gx + 2.35 + lot.gy + 0.65,
          draw: () => drawIsoStudyDesk(lot),
        });
        drawables.push({
          sortKey: lot.gx + 0.42 + lot.gy + lot.d - 0.48,
          draw: () => drawIsoIndoorPlant(lot),
        });
        // Tường cắt thấp mặt trước (che nhẹ chân nhân vật bên trong nhưng nằm sau người đi trên vỉa hè)
        drawables.push({
          sortKey: lot.gx + lot.w + lot.gy + lot.d - 0.05,
          draw: () => drawHouseFrontCutawayWalls(lot),
        });
      } else {
        // Lô đất trống: rào chắn sọc vàng-đen 4 cạnh + biển mốc cấp độ ở giữa
        drawables.push({
          sortKey: lot.gx + lot.gy + 0.2,
          draw: () => {
            drawStripedBarrierSegment(lot.gx, lot.gy, lot.gx + lot.w, lot.gy);
            drawStripedBarrierSegment(lot.gx, lot.gy, lot.gx, lot.gy + lot.d);
          },
        });
        drawables.push({
          sortKey: lot.gx + lot.w * 0.5 + lot.gy + lot.d * 0.5,
          draw: () => drawLockedLotSign(lot),
        });
        drawables.push({
          sortKey: lot.gx + lot.w + lot.gy + lot.d,
          draw: () => {
            drawStripedBarrierSegment(lot.gx, lot.gy + lot.d, lot.gx + lot.w, lot.gy + lot.d);
            drawStripedBarrierSegment(lot.gx + lot.w, lot.gy, lot.gx + lot.w, lot.gy + lot.d);
          },
        });
      }
    }

    // Cột đèn đường, ghế đá & cây xanh
    for (const lamp of BUILDING_CONFIG.streetLamps) {
      drawables.push({ sortKey: lamp.gx + lamp.gy, draw: () => drawStreetLamp(lamp) });
    }
    for (const bench of BUILDING_CONFIG.benches) {
      drawables.push({ sortKey: bench.gx + bench.gy, draw: () => drawStoneBench(bench) });
    }
    for (const tree of BUILDING_CONFIG.trees) {
      drawables.push({ sortKey: tree.gx + tree.gy, draw: () => drawPastelTree(tree) });
    }

    // Cư dân đang sinh hoạt bên trong các nhà đã mở khóa (lấy từ sprites.js)
    for (const actor of houseResidents.values()) {
      const pt = isoToWorld(actor.gx, actor.gy);
      drawables.push({
        sortKey: actor.gx + actor.gy + 0.08,
        draw: () => {
          let frame = 'idle';
          if (actor.state === 'walk') frame = Math.floor(animTime * 4.8 + actor.phase) % 2 === 0 ? 'walk1' : 'walk2';
          else if (actor.state === 'sit') frame = 'sit';
          else frame = Math.floor(animTime * 1.7 + actor.phase) % 2 === 0 ? 'idle' : 'idle2';
          drawSpriteCached(actor.spriteId, frame, pt.x, pt.y + 4, 0.78, actor.facingLeft);
        },
      });
    }

    // Nhân vật Chủ nhà (ChibiSprites 'landlord')
    drawables.push({
      sortKey: landlord.gx + landlord.gy + 0.12,
      draw: () => {
        const pt = isoToWorld(landlord.gx, landlord.gy);
        // Vòng định vị xanh xô thơm dịu dưới chân Chủ nhà
        ctx.fillStyle = 'rgba(157, 192, 149, 0.45)';
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + 2, 18, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        let frame = 'idle';
        if (landlord.moving) {
          frame = Math.floor(landlord.walkClock * 6.8) % 2 === 0 ? 'walk1' : 'walk2';
        } else {
          frame = Math.floor(animTime * 1.85) % 2 === 0 ? 'idle' : 'idle2';
        }
        drawSpriteCached('landlord', frame, pt.x, pt.y + 5, 0.88, landlord.facingLeft);
      },
    });

    // Sắp xếp Painter's Algorithm theo chiều sâu Isometric (gx + gy)
    drawables.sort((a, b) => a.sortKey - b.sortKey);
    for (const item of drawables) {
      item.draw();
    }

    ctx.restore();
  }

  // ==========================================================================
  // 13. GIAO DIỆN ZOOM + / - & ĐỊNH VỊ GỌN GÀNG (ẨN THEO PHÍM H)
  // ==========================================================================
  function injectTownUI() {
    if (document.getElementById('townDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'townDynamicStyles';
    style.textContent = `
      .town-hud {
        position: fixed;
        z-index: 22;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .town-hud {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(12px);
      }
      .town-zoom-dock {
        right: 16px;
        bottom: 84px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .town-zoom-btn {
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
      .town-zoom-btn:hover {
        background: #EBF4E8;
        transform: translateY(-1px);
      }
      .town-mini-badge {
        left: 16px;
        bottom: 84px;
        background: rgba(255, 253, 249, 0.92);
        backdrop-filter: blur(8px);
        border: 1.5px solid #5C4B43;
        border-radius: 14px;
        padding: 7px 12px;
        font: 700 12px/1.35 'Nunito', sans-serif;
        color: #5C4B43;
        box-shadow: 0 4px 12px rgba(92, 75, 67, 0.07);
      }
      .town-mini-badge strong {
        font-weight: 800;
      }
      @media (max-width: 640px) {
        .town-zoom-dock { right: 10px; bottom: 112px; }
        .town-mini-badge { left: 10px; bottom: 112px; font-size: 11px; padding: 6px 10px; }
      }
    `;
    document.head.appendChild(style);

    const zoomDock = document.createElement('div');
    zoomDock.id = 'townZoomDock';
    zoomDock.className = 'town-hud town-zoom-dock';
    zoomDock.innerHTML = `
      <button class="town-zoom-btn" id="townZoomIn" type="button" title="Phóng to (+)">+</button>
      <button class="town-zoom-btn" id="townZoomOut" type="button" title="Thu nhỏ (-)">−</button>
      <button class="town-zoom-btn" id="townFocusLandlord" type="button" title="Về vị trí Chủ nhà" style="font-size:14px;">⌂</button>
      <button class="town-zoom-btn" id="townFitOverview" type="button" title="Ngắm toàn cảnh thị trấn" style="font-size:13px;">🗺</button>
    `;
    document.body.appendChild(zoomDock);

    const badge = document.createElement('div');
    badge.id = 'townMiniBadge';
    badge.className = 'town-hud town-mini-badge';
    document.body.appendChild(badge);
    updateTownBadge();

    document.getElementById('townZoomIn')?.addEventListener('click', () => setZoom(camera.targetZoom + 0.14));
    document.getElementById('townZoomOut')?.addEventListener('click', () => setZoom(camera.targetZoom - 0.14));
    document.getElementById('townFocusLandlord')?.addEventListener('click', focusLandlord);
    document.getElementById('townFitOverview')?.addEventListener('click', fitTownOverview);
  }

  function updateTownBadge() {
    const el = document.getElementById('townMiniBadge');
    if (!el) return;
    const openCount = BUILDING_CONFIG.lotTemplates.filter(isLotUnlocked).length;
    el.innerHTML = `🏡 Thị trấn <strong>Lv.${TOWN_STATE.level}</strong> · ${openCount}/${BUILDING_CONFIG.lotTemplates.length} nhà mở`;
  }

  function setZoom(val) {
    camera.targetZoom = clamp(val, BUILDING_CONFIG.camera.minZoom, BUILDING_CONFIG.camera.maxZoom);
  }

  function focusLandlord() {
    camera.followLandlord = true;
    camera.targetX = landlord.x;
    camera.targetY = landlord.y - 26;
  }

  function fitTownOverview() {
    camera.followLandlord = false;
    const center = isoToWorld(9.6, 8.1);
    camera.targetX = center.x;
    camera.targetY = center.y;
    const idealZoom = Math.min(viewW / 1850, viewH / 980);
    setZoom(clamp(idealZoom, BUILDING_CONFIG.camera.minZoom, 1.0));
  }

  // ==========================================================================
  // 14. TƯƠNG TÁC CHUỘT / CHẠM: KÉO NGẮM CẢNH, ZOOM CUỘN & CLICK DI CHUYỂN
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

  function handleCanvasClick(clientX, clientY) {
    const w = screenToWorld(clientX, clientY);
    const iso = worldToIso(w.x, w.y);

    // Bỏ qua nếu bấm quá xa ngoài viền bản đồ thị trấn
    if (iso.gx < -0.5 || iso.gx > ISO.mapCols + 0.5 || iso.gy < -0.5 || iso.gy > ISO.mapRows + 0.5) {
      return;
    }

    const clickedLot = findLotContaining(iso.gx, iso.gy, 0.05);

    if (clickedLot && !isLotUnlocked(clickedLot)) {
      const front = getLotDoorOutsidePoint(clickedLot);
      clickRipples.push({ gx: front.gx, gy: front.gy, life: 0.55, maxLife: 0.55 });
      sendLandlordToIso(front.gx, front.gy, {
        onArrive: () => {
          global.CozyBridge?.toast(
            `${clickedLot.name} sẽ mở khóa khi Thị trấn đạt Lv.${clickedLot.unlockLevel}!`,
            ''
          );
        },
      });
      return;
    }

    if (clickedLot && isLotUnlocked(clickedLot)) {
      const inside = getLotInteriorCenter(clickedLot);
      clickRipples.push({ gx: inside.gx, gy: inside.gy, life: 0.55, maxLife: 0.55 });
      sendLandlordToIso(iso.gx, iso.gy, {
        onArrive: () => {
          global.CozyBridge?.toast(`Chủ nhà vừa ghé thăm ${clickedLot.code}`, 'sage');
        },
      });
      return;
    }

    // Click lên đường nhựa, vỉa hè hoặc thảm cỏ -> Chủ nhà đi tới ngay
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
      canvas.style.cursor = 'grabbing';
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (camera.isDragging) {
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

      // Hover nhẹ lên nhà / lô đất
      const w = screenToWorld(e.clientX, e.clientY);
      const iso = worldToIso(w.x, w.y);
      const lot = findLotContaining(iso.gx, iso.gy, 0.05);
      hoveredLotId = lot ? lot.id : null;
      canvas.style.cursor = lot ? 'pointer' : 'grab';
    });

    canvas.addEventListener('pointerup', (e) => {
      if (!camera.isDragging) return;
      camera.isDragging = false;
      canvas.style.cursor = 'grab';
      try { canvas.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
      if (!camera.dragMoved) {
        handleCanvasClick(e.clientX, e.clientY);
      }
    });

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.11 : -0.11;
      setZoom(camera.targetZoom + delta);
    }, { passive: false });

    // Phím tắt Zoom + / -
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
      }
    });
  }

  // ==========================================================================
  // 15. KHỞI TẠO & VÒNG LẶP 60FPS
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
    canvas.style.cursor = 'grab';

    // Nạp sẵn cache Offscreen 2x từ sprites.js
    if (global.ChibiSprites && typeof global.ChibiSprites.preloadAll === 'function') {
      global.ChibiSprites.preloadAll();
    }

    syncHouseResidents();
    injectTownUI();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    bindCanvasControls();

    // Đồng bộ cấp độ thị trấn với thanh HUD của srs.js
    if (global.CozyBridge) {
      global.CozyBridge.updateState({ buildingLevel: TOWN_STATE.level });
      global.CozyBridge.on('upgrade', () => {
        global.CozyBridge.toast('Tính năng nâng cấp từng lô nhà sẽ gắn ở Phần 2B nhé!', '');
      });
      global.CozyBridge.on('collect', () => {
        global.CozyBridge.toast('Chủ nhà đang dạo quanh thị trấn Cozy Town 🏡', 'sage');
      });
    }

    // Căn góc nhìn khởi đầu cân đối vào trung tâm 3 căn nhà mái đỏ & ngã tư
    const wpPos = isoToWorld(landlord.gx, landlord.gy);
    landlord.x = wpPos.x;
    landlord.y = wpPos.y;
    if (TOWN_STATE.camera.x === null || TOWN_STATE.camera.y === null) {
      const mid = isoToWorld(8.2, 7.2);
      camera.x = camera.targetX = mid.x;
      camera.y = camera.targetY = mid.y;
    }

    window.addEventListener('beforeunload', saveTownState);
    requestAnimationFrame(loop);
  }

  // ==========================================================================
  // 16. XUẤT API TOÀN CỤC (TOWN_STATE, BUILDING_CONFIG, BuildingEngine)
  // ==========================================================================
  // Tạo đối tượng trạng thái tương thích nhẹ cho các module khác nếu còn nhúng kèm
  function getCompatibleState() {
    const rooms = BUILDING_CONFIG.lotTemplates
      .filter(isLotUnlocked)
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
    sendLandlordTo: (x) => sendLandlordToIso(clamp(x / 60 + 8, 1, 19), 6.85),
    openInspector: () => {},
    closeInspector: () => {},
    setZoom,
    focusLandlord,
    fitTownOverview,
    save: saveTownState,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
