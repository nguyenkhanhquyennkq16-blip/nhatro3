/**
 * ============================================================================
 * COZY APARTMENT — HỆ THỐNG ĐIỀU KHIỂN CHỦ NHÀ THÔNG SUỐT & ĐI TRONG CAO TẦNG
 * File: landlord-roam.js (Độc lập — không sửa building.js / highrise-render.js)
 * ============================================================================
 * Tính năng chính:
 *  1. Thông suốt bản đồ Khu Phố Cũ <-> Đại Lộ Cao Tầng <-> Khu Tiện Ích:
 *     - Đồng bộ hóa vùng đi bộ (walkable zone) trên window.TownEngine (0..51 x 0..17),
 *       cho phép Chủ nhà di chuyển tự do bằng ↑ ↓ ← → / WASD / D-Pad / click chuột
 *       từ các biệt thự, ngã tư khu phố cũ sang sảnh trệt T0 của cả 3 tòa cao tầng
 *       và toàn bộ lối đi quanh Quán Ăn, Siêu Thị, Phòng Gym không có rào cản vô hình.
 *  2. Chế độ đi trong tòa nhà (Indoor Cutaway Mode — T0 -> T5+):
 *     - Tự động chuyển sang Indoor Cutaway Mode khi Chủ nhà bước tới trước cửa kính
 *       sảnh trệt T0 của tòa cao tầng đã mở khóa, hoặc khi người chơi click thẳng vào
 *       bất kỳ tầng / căn hộ nào trên tòa nhà.
 *     - Bấm ArrowUp / W (hoặc click tầng trên): Chủ nhà di chuyển tới trục giao thông
 *       dọc — bước từng bậc theo hình ziczac trên cầu thang bộ gỗ (tòa 3 tầng) hoặc
 *       bước vào cabin thang máy kính trượt êm lên tầng trên (tòa 4–5+ tầng).
 *     - Trên mỗi tầng (T1, T2, T3...): bấm ArrowLeft / ArrowRight (A / D) để đi dọc
 *       hành lang và bước sâu vào từng phòng trong căn hộ (phòng ngủ, phòng khách,
 *       bếp, phòng tắm).
 *     - Bấm ArrowDown / S ở T1 để đi thang máy / cầu thang xuống T0 và bước ra lại
 *       đường phố bình thường (nhấn/giữ ↓ ở T0 hoặc T1 đều xuống phố mượt mà).
 *  3. Camera bám theo mượt mà & Bảo toàn camera.zoom:
 *     - Camera trượt êm theo Chủ nhà ở cả ngoài phố lẫn khi đi cầu thang / thang máy
 *       và đi trong từng căn hộ, giữ nguyên 100% mức camera.zoom của người chơi.
 *
 * Xuất ra global: window.LandlordRoam
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ ĐỒNG BỘ BẢN ĐỒ & MỸ THUẬT COZY PASTEL
  // ==========================================================================
  const UNIFIED_MAP_COLS = 51;
  const UNIFIED_MAP_ROWS = 17;
  const OLD_MAP_COLS = 22;

  const THEME = {
    outline: '#523B31',
    cream: '#FFFDF9',
    sage: '#8DB882',
    sageSoft: 'rgba(157, 192, 149, 0.42)',
    gold: '#FFE79A',
    glassShine: 'rgba(255, 255, 255, 0.52)',
  };

  // Fallback layout khớp 100% với highrise-render.js trong trường hợp gọi sớm
  const FALLBACK_BUILDING_LAYOUTS = {
    mini_nang_mai: {
      isoGx: 27.4, isoGy: 3.85,
      bodyW: 244, floorH: 58, lobbyH: 64, wallThick: 8, slabThick: 6,
      coreW: 42, coreType: 'stairs',
      shellColors: { accent: '#A8C69F', parapet: '#E8A598' },
    },
    couple_hoa_giay: {
      isoGx: 35.6, isoGy: 3.8,
      bodyW: 280, floorH: 60, lobbyH: 68, wallThick: 8, slabThick: 6,
      coreW: 36, coreType: 'elevator',
      shellColors: { accent: '#9EC5A8', parapet: '#D88B9D' },
    },
    ritzy_beverly: {
      isoGx: 44.8, isoGy: 3.55,
      bodyW: 360, floorH: 64, lobbyH: 74, wallThick: 9, slabThick: 7,
      coreW: 40, coreType: 'elevator',
      shellColors: { accent: '#E4BD79', parapet: '#7E9BB5' },
    },
  };

  const FALLBACK_AMENITY_ISO = {
    restaurant: { isoGx: 27.4, isoGy: 11.4, label: 'Quán Ăn' },
    supermarket: { isoGx: 35.6, isoGy: 11.4, label: 'Siêu Thị' },
    gym: { isoGx: 44.8, isoGy: 11.4, label: 'Phòng Gym' },
  };

  const KEY_TO_DIR = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right',
  };

  // ==========================================================================
  // 2. TRẠNG THÁI ĐIỀU KHIỂN & INDOOR CUTAWAY STATE MACHINE
  // ==========================================================================
  const roam = {
    initialized: false,
    registered: false,
    restoredExtendedPos: false,

    // Chế độ hiện tại: 'outdoor' | 'indoor'
    mode: 'outdoor',

    // Trạng thái bên trong tòa nhà cao tầng
    buildingId: null,
    floor: 0,              // Tầng hiện tại (0 = T0 sảnh trệt, 1..N = T1..TN)
    visualFloor: 0,        // Tầng nội suy liên tục cho thang máy / cầu thang
    x: 0,                  // Tọa độ world X của Chủ nhà khi indoor
    y: 0,                  // Tọa độ world Y (bàn chân) khi indoor
    facingLeft: false,
    moving: false,
    walkClock: 0,

    // Trạng thái hành động indoor:
    // 'idle' | 'walk' | 'to_core' | 'stairs' | 'elevator_board' | 'elevator_move' | 'elevator_exit' | 'to_door_exit'
    action: 'idle',

    // Mục tiêu điều hướng indoor nhiều chặng
    targetFloor: null,
    targetX: null,
    exitAfterArriveT0: false,
    pendingOutdoorTarget: null,    // { gx, gy } sau khi bước ra khỏi tòa nhà
    pendingNextBuilding: null,     // { buildingId, floor, x } chuyển sang tòa khác

    // Điều hướng outdoor -> tự động bước vào tòa nhà khi click từ xa
    pendingEnterBuilding: null,    // { buildingId, floor, x }

    // Dữ liệu animation cầu thang bộ (ziczac 2 vế, mỗi vế 5 bậc)
    stairAnim: {
      fromFloor: 0,
      toFloor: 1,
      progress: 0,        // 0..1 cho toàn bộ 1 tầng
      duration: 1.05,     // giây / tầng
    },

    // Dữ liệu animation cabin thang máy kính
    elevatorAnim: {
      active: false,
      fromFloor: 0,
      toFloor: 0,
      currentFloor: 0,
      progress: 0,
      duration: 0.7,
      doorTimer: 0,
      direction: 1,
      sparkleTimer: 0,
    },

    // Phím bấm riêng trong chế độ Indoor (tách hoàn toàn khỏi phím outdoor của building.js)
    indoorKeys: { up: false, down: false, left: false, right: false },
    indoorDpad: { up: false, down: false, left: false, right: false },
    allowSyntheticKeyupPass: false,

    // Cooldown & chống kẹt cửa khi vừa bước ra đường phố
    exitCooldown: 0,
    lastExitedBuildingId: null,
    downHoldAtT0Timer: 0,

    // Bám camera mượt khi đang ở trong tòa nhà (bảo toàn 100% camera.zoom)
    cameraFollowIndoor: true,

    // Hiệu ứng gợn sóng click bên trong tòa nhà & gợi ý cửa sảnh T0
    indoorRipples: [],
    nearEntranceBuildingId: null,
    currentZoneText: '',
    currentRoomCode: '',

    // Đồng hồ frame riêng ổn định 60fps
    lastTs: 0,
    animTime: 0,
  };

  // Tham chiếu HUD gọn nhẹ (chỉ hiện khi đang ở trong tòa nhà, tự ẩn theo phím H)
  let indoorHudEl = null;
  let lastHudSignature = '';

  // ==========================================================================
  // 3. TIỆN ÍCH TỌA ĐỘ & ĐỒNG BỘ VÙNG ĐI BỘ (WALKABLE ZONE)
  // ==========================================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function smoothstep(t) {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  }

  function isTextInputActive() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }

  function isBlockingOverlayOpen() {
    if (global.CozyBridge?.isAnyModalOpen?.()) return true;
    const activeModal = document.querySelector(
      '.modal.open, .modal.is-open, .modal.show, .srs-modal.open, .sol-confession-card.is-open, .rl-dialogue-card.is-open'
    );
    return Boolean(activeModal);
  }

  function getIsoMetrics() {
    const iso = global.BUILDING_CONFIG?.iso;
    const tileW = Number(iso?.tileW) || 92;
    const tileH = Number(iso?.tileH) || 46;
    const mapCols = Math.max(Number(iso?.mapCols) || OLD_MAP_COLS, UNIFIED_MAP_COLS);
    const mapRows = Math.max(Number(iso?.mapRows) || 17, UNIFIED_MAP_ROWS);
    return {
      tileW,
      tileH,
      halfW: tileW / 2,
      halfH: tileH / 2,
      mapCols,
      mapRows,
    };
  }

  function isoToWorld(gx, gy) {
    if (global.TownEngine && typeof global.TownEngine.isoToWorld === 'function') {
      return global.TownEngine.isoToWorld(gx, gy);
    }
    const m = getIsoMetrics();
    return {
      x: (gx - gy) * m.halfW,
      y: (gx + gy) * m.halfH,
    };
  }

  function worldToIso(wx, wy) {
    if (global.TownEngine && typeof global.TownEngine.worldToIso === 'function') {
      return global.TownEngine.worldToIso(wx, wy);
    }
    const m = getIsoMetrics();
    const a = wx / m.halfW;
    const b = wy / m.halfH;
    return {
      gx: (a + b) / 2,
      gy: (b - a) / 2,
    };
  }

  /**
   * Đồng bộ hoàn toàn hệ tọa độ walkable zone giữa Khu Phố Cũ (0..22)
   * và Đại Lộ Cao Tầng + Khu Tiện Ích (22..51), xóa bỏ mọi rào cản vô hình.
   */
  function syncUnifiedWalkableZone() {
    const cfg = global.BUILDING_CONFIG;
    if (cfg && cfg.iso) {
      if ((Number(cfg.iso.mapCols) || 0) < UNIFIED_MAP_COLS) {
        cfg.iso.mapCols = UNIFIED_MAP_COLS;
      }
      if ((Number(cfg.iso.mapRows) || 0) < UNIFIED_MAP_ROWS) {
        cfg.iso.mapRows = UNIFIED_MAP_ROWS;
      }
    }

    const m = getIsoMetrics();
    const bounds = {
      minGx: 0.35,
      maxGx: m.mapCols - 0.35,
      minGy: 0.35,
      maxGy: m.mapRows - 0.35,
      oldTownMaxGx: OLD_MAP_COLS,
      extendedMapCols: m.mapCols,
      extendedMapRows: m.mapRows,
      unified: true,
    };

    if (global.TownEngine) {
      global.TownEngine.walkableBounds = bounds;
    }

    // Khôi phục vị trí Chủ nhà ở khu Cao Tầng nếu reload trước khi mapCols mở rộng
    if (!roam.restoredExtendedPos && global.TownEngine?.player && cfg?.storageKey) {
      roam.restoredExtendedPos = true;
      try {
        const raw = global.localStorage?.getItem(cfg.storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          const savedGx = Number(parsed?.townState?.landlord?.gx);
          const savedGy = Number(parsed?.townState?.landlord?.gy);
          if (
            Number.isFinite(savedGx) &&
            savedGx > OLD_MAP_COLS - 0.6 &&
            savedGx <= m.mapCols - 0.35
          ) {
            const p = global.TownEngine.player;
            p.gx = clamp(savedGx, bounds.minGx, bounds.maxGx);
            if (Number.isFinite(savedGy)) {
              p.gy = clamp(savedGy, bounds.minGy, bounds.maxGy);
            }
            const wp = isoToWorld(p.gx, p.gy);
            p.x = wp.x;
            p.y = wp.y;
          }
        }
      } catch {
        /* Giữ nguyên vị trí hiện tại */
      }
    }

    return bounds;
  }

  // ==========================================================================
  // 4. ĐỌC HÌNH HỌC & CẤU TRÚC CÁC TÒA NHÀ CAO TẦNG TỪ HighriseRender / Core
  // ==========================================================================
  function getAllHighriseBuildings() {
    if (!global.HighriseCore || typeof global.HighriseCore.getAllBuildings !== 'function') {
      return [];
    }
    try {
      return global.HighriseCore.getAllBuildings() || [];
    } catch {
      return [];
    }
  }

  function getBuildingById(buildingId) {
    if (!buildingId) return null;
    return getAllHighriseBuildings().find((b) => b.id === buildingId) || null;
  }

  function getBuildingMetrics(building) {
    if (!building) return null;
    const renderLayouts = global.HighriseRender?.getLayoutConfig?.() || {};
    const raw = renderLayouts[building.id] || FALLBACK_BUILDING_LAYOUTS[building.id];
    const totalFloors = Math.max(3, Number(building.currentTotalFloors) || 3);
    const maxFloor = totalFloors - 1;

    let isoGx;
    let isoGy;
    let cx;
    let baseY;

    if (raw) {
      isoGx = Number(raw.isoGx);
      isoGy = Number(raw.isoGy);
      const pt = Number.isFinite(isoGx) && Number.isFinite(isoGy) ? isoToWorld(isoGx, isoGy) : null;
      cx = Number.isFinite(raw.cx) ? raw.cx : (pt ? pt.x : 1083.3);
      baseY = Number.isFinite(raw.baseY) ? raw.baseY : (pt ? pt.y : 718.8);
    } else {
      const wp = building.plot?.worldPos || isoToWorld(35.6, 3.8);
      const iso = worldToIso(wp.x, wp.y);
      isoGx = iso.gx;
      isoGy = iso.gy;
      cx = wp.x;
      baseY = wp.y + 78;
    }

    const bodyW = Number(raw?.bodyW) || 260;
    const floorH = Number(raw?.floorH) || 60;
    const lobbyH = Number(raw?.lobbyH) || 66;
    const wallThick = Number(raw?.wallThick) || 8;
    const slabThick = Number(raw?.slabThick) || 6;
    const coreW = Number(raw?.coreW) || 38;
    // Tòa 3 tầng dùng cầu thang bộ gỗ; tòa 4–5+ tầng dùng thang máy kính
    const coreType = raw?.coreType || (totalFloors >= 4 ? 'elevator' : 'stairs');

    const leftX = cx - bodyW / 2;
    const rightX = cx + bodyW / 2;
    const innerLeft = leftX + wallThick;
    const innerRight = rightX - wallThick;
    const coreLeft = cx - coreW / 2;
    const coreRight = cx + coreW / 2;
    const totalH = lobbyH + maxFloor * floorH;
    const topY = baseY - totalH;

    return {
      id: building.id,
      building,
      isoGx,
      isoGy,
      cx,
      baseY,
      bodyW,
      floorH,
      lobbyH,
      wallThick,
      slabThick,
      coreW,
      coreType,
      totalFloors,
      maxFloor,
      leftX,
      rightX,
      innerLeft,
      innerRight,
      coreLeft,
      coreRight,
      topY,
      totalH,
      walkMinX: innerLeft + 12,
      walkMaxX: innerRight - 12,
      stairXLeft: coreLeft + 8,
      stairXRight: coreRight - 10,
      shellColors: raw?.shellColors || {
        accent: building.palette?.accent || '#A8C69F',
        parapet: building.palette?.roof || '#E8A598',
      },
    };
  }

  /**
   * Tọa độ Y mặt sàn đứng của Chủ nhà theo tầng (0 = T0, 1..N = T1..TN).
   * Khớp chính xác floorY = baseY - 4 (T0) và fBot - 4 (T1..TN) của highrise-render.js.
   */
  function getFloorStandY(metrics, floorNum) {
    if (floorNum <= 0) {
      return metrics.baseY - 4;
    }
    const fBot = metrics.baseY - metrics.lobbyH - (floorNum - 1) * metrics.floorH;
    return fBot - 4;
  }

  function getFloorBaseY(metrics, floorNum) {
    if (floorNum <= 0) return metrics.baseY;
    return metrics.baseY - metrics.lobbyH - (floorNum - 1) * metrics.floorH;
  }

  /**
   * Điểm đứng ngay ngoài cửa kính T0 (trên thềm gạch nối ra vỉa hè Bắc).
   */
  function getBuildingOutsideDoorIso(metrics, extraOutPx = 36) {
    const wx = metrics.cx;
    const wy = metrics.baseY + extraOutPx;
    const iso = worldToIso(wx, wy);
    const bounds = syncUnifiedWalkableZone();
    return {
      gx: clamp(iso.gx, bounds.minGx, bounds.maxGx),
      gy: clamp(iso.gy, bounds.minGy, bounds.maxGy),
    };
  }

  /**
   * Xác định tên khu vực / mã căn hộ tại vị trí (floor, worldX) trong tòa nhà.
   */
  function describeIndoorLocation(metrics, floorNum, worldX) {
    if (!metrics) return { roomCode: '', zoneName: '' };
    if (floorNum <= 0) {
      if (worldX < metrics.coreLeft) return { roomCode: 'T0', zoneName: 'Quầy Lễ Tân' };
      if (worldX > metrics.coreRight) return { roomCode: 'T0', zoneName: 'Khu Hòm Thư & Ghế Chờ' };
      return { roomCode: 'T0', zoneName: 'Sảnh Trệt' };
    }

    if (worldX >= metrics.coreLeft && worldX <= metrics.coreRight) {
      return {
        roomCode: `T${floorNum}`,
        zoneName: metrics.coreType === 'stairs' ? 'Cầu Thang Bộ' : 'Sảnh Thang Máy',
      };
    }

    const units = (metrics.building.units || []).filter((u) => u.floor === floorNum);
    const isLeft = worldX < metrics.cx;

    // Căn hộ Penthouse nguyên tầng (Ritzy Luxury 1 căn / tầng)
    if (units.length === 1 && metrics.building.unitType === 'ritzy_luxury') {
      const u = units[0];
      if (isLeft) {
        const ratio = clamp((worldX - metrics.innerLeft) / Math.max(1, metrics.coreLeft - metrics.innerLeft), 0, 1);
        return {
          roomCode: u.roomCode || `P.${floorNum}01`,
          zoneName: ratio < 0.52 ? 'Phòng Ngủ Master' : 'Phòng Khách VIP',
        };
      }
      const ratio = clamp((worldX - metrics.coreRight) / Math.max(1, metrics.innerRight - metrics.coreRight), 0, 1);
      return {
        roomCode: u.roomCode || `P.${floorNum}01`,
        zoneName: ratio < 0.58 ? 'Bếp Đảo Sang Trọng' : 'Phòng Tắm Spa',
      };
    }

    const unit = isLeft ? units[0] : (units[1] || units[0]);
    const wingLeft = isLeft ? metrics.innerLeft : metrics.coreRight;
    const wingW = Math.max(1, (isLeft ? metrics.coreLeft : metrics.innerRight) - wingLeft);
    const ratio = clamp((worldX - wingLeft) / wingW, 0, 1);
    const code = unit?.roomCode || `P.${floorNum}0${isLeft ? 1 : 2}`;
    const uType = unit?.unitType || metrics.building.unitType;

    if (uType === 'single_studio') {
      const z = ratio < 0.42 ? 'Phòng Ngủ' : (ratio < 0.76 ? 'Góc Học Tập' : 'Góc Bếp Nhỏ');
      return { roomCode: code, zoneName: z };
    }
    if (uType === 'couple_apartment') {
      const z = ratio < 0.46 ? 'Phòng Ngủ' : (ratio < 0.72 ? 'Phòng Khách' : 'Khu Bếp');
      return { roomCode: code, zoneName: z };
    }
    const z =
      ratio < 0.28 ? 'Phòng Ngủ' :
      ratio < 0.58 ? 'Phòng Khách' :
      ratio < 0.82 ? 'Khu Bếp' : 'Phòng Tắm';
    return { roomCode: code, zoneName: z };
  }

  /**
   * Hit-test chính xác từng tòa cao tầng (cả tầng cao, hành lang, trục cầu thang/thang máy, sảnh T0).
   */
  function hitTestHighriseDetailed(worldX, worldY) {
    const buildings = getAllHighriseBuildings();
    for (let i = buildings.length - 1; i >= 0; i -= 1) {
      const b = buildings[i];
      if (!b || !b.unlocked) continue;
      const m = getBuildingMetrics(b);
      if (!m) continue;

      if (worldX < m.leftX - 8 || worldX > m.rightX + 8) continue;
      if (worldY < m.topY - 6 || worldY > m.baseY + 8) continue;

      let floor = 0;
      if (worldY >= m.baseY - m.lobbyH) {
        floor = 0;
      } else {
        const aboveLobby = (m.baseY - m.lobbyH) - worldY;
        floor = clamp(Math.floor(aboveLobby / m.floorH) + 1, 1, m.maxFloor);
      }

      const clampedX = clamp(worldX, m.walkMinX, m.walkMaxX);
      const loc = describeIndoorLocation(m, floor, clampedX);
      const inCore = worldX >= m.coreLeft && worldX <= m.coreRight;

      return {
        buildingId: b.id,
        building: b,
        metrics: m,
        floor,
        worldX: clampedX,
        inCore,
        roomCode: loc.roomCode,
        zoneName: loc.zoneName,
      };
    }
    return null;
  }

  /**
   * Hit-test 3 khu tiện ích chân tòa nhà (Quán Ăn, Siêu Thị, Phòng Gym)
   * để click trực tiếp vào quán sẽ đưa Chủ nhà tới ngay trước cửa quán.
   */
  function hitTestAmenityPavilion(worldX, worldY) {
    const cfgs = global.HighriseRender?.getAmenityLayoutConfig?.() || {};
    const ids = ['restaurant', 'supermarket', 'gym'];
    for (const id of ids) {
      const info = cfgs[id] || FALLBACK_AMENITY_ISO[id];
      if (!info) continue;
      const pt = Number.isFinite(info.x) && Number.isFinite(info.y)
        ? { x: info.x, y: info.y }
        : isoToWorld(info.isoGx, info.isoGy);
      const cx = pt.x;
      const baseY = pt.y + 12;
      if (worldX >= cx - 44 && worldX <= cx + 48 && worldY >= baseY - 58 && worldY <= baseY + 6) {
        // Cửa phía trước hướng ra vỉa hè Nam
        const isoGx = Number.isFinite(info.isoGx) ? info.isoGx : worldToIso(cx, pt.y).gx;
        const isoGy = Number.isFinite(info.isoGy) ? info.isoGy : worldToIso(cx, pt.y).gy;
        return {
          id,
          frontIso: { gx: isoGx, gy: isoGy - 1.05 },
        };
      }
    }
    return null;
  }

  // ==========================================================================
  // 5. CHUYỂN ĐỔI MƯỢT GIỮA CHẾ ĐỘ NGOÀI PHỐ (OUTDOOR) <-> TRONG TÒA NHÀ (INDOOR)
  // ==========================================================================
  function releaseBuildingOutdoorKeys() {
    // Gửi keyup sạch sang building.js để xóa localKeys đang giữ mà không gây giật
    roam.allowSyntheticKeyupPass = true;
    const keysToRelease = [
      ['ArrowUp', 'ArrowUp'],
      ['ArrowDown', 'ArrowDown'],
      ['ArrowLeft', 'ArrowLeft'],
      ['ArrowRight', 'ArrowRight'],
      ['w', 'KeyW'],
      ['s', 'KeyS'],
      ['a', 'KeyA'],
      ['d', 'KeyD'],
    ];
    for (const [key, code] of keysToRelease) {
      try {
        window.dispatchEvent(new KeyboardEvent('keyup', { key, code, bubbles: true }));
      } catch {
        /* ignore */
      }
    }
    roam.allowSyntheticKeyupPass = false;

    if (global.TownEngine?.keys) {
      global.TownEngine.keys.up = false;
      global.TownEngine.keys.down = false;
      global.TownEngine.keys.left = false;
      global.TownEngine.keys.right = false;
    }
    if (global.CozyBridge?.keys) {
      global.CozyBridge.keys.up = false;
      global.CozyBridge.keys.down = false;
      global.CozyBridge.keys.left = false;
      global.CozyBridge.keys.right = false;
    }
    if (global.TownEngine?.player) {
      global.TownEngine.player.waypoints = [];
      global.TownEngine.player.vx = 0;
      global.TownEngine.player.vy = 0;
    }
    document.querySelectorAll('.key-btn[data-dir].is-pressed').forEach((btn) => {
      const dir = btn.dataset.dir;
      if (!roam.indoorKeys[dir] && !roam.indoorDpad[dir]) {
        btn.classList.remove('is-pressed');
      }
    });
  }

  function enterIndoorMode(buildingId, opts = {}) {
    const b = getBuildingById(buildingId);
    if (!b || !b.unlocked) return false;
    const m = getBuildingMetrics(b);
    if (!m) return false;

    // Thoát zoom cận cảnh biệt thự cũ nếu đang mở
    if (global.TownEngine?.getFocusedHouseId?.()) {
      global.UpgradesEngine?.closeHouseUpgradeCard?.(false);
      global.TownEngine.exitHouseFocus();
    }

    // Nếu người chơi đang giữ phím mũi tên khi bước qua cửa, giữ nguyên ý định phím đó
    const wasHoldingUp = Boolean(global.TownEngine?.keys?.up);
    const wasHoldingLeft = Boolean(global.TownEngine?.keys?.left);
    const wasHoldingRight = Boolean(global.TownEngine?.keys?.right);

    releaseBuildingOutdoorKeys();

    roam.mode = 'indoor';
    roam.buildingId = b.id;
    roam.floor = 0;
    roam.visualFloor = 0;
    roam.x = m.cx;
    roam.y = getFloorStandY(m, 0);
    roam.facingLeft = false;
    roam.moving = false;
    roam.action = 'idle';
    roam.targetFloor = null;
    roam.targetX = null;
    roam.exitAfterArriveT0 = false;
    roam.pendingOutdoorTarget = null;
    roam.pendingNextBuilding = null;
    roam.pendingEnterBuilding = null;
    roam.elevatorAnim.active = false;
    roam.elevatorAnim.currentFloor = 0;
    roam.downHoldAtT0Timer = 0;
    roam.cameraFollowIndoor = true;

    // Không giữ lại phím Up cũ khi vừa tự động bước qua cửa sảnh để tránh tự leo ngay lên tầng ngoài ý muốn
    // (trừ khi người chơi tiếp tục nhấn ↑ mới hoặc đã có mục tiêu tầng rõ ràng)
    roam.indoorKeys.up = false;
    roam.indoorKeys.down = false;
    roam.indoorKeys.left = wasHoldingLeft && !opts.fromClick;
    roam.indoorKeys.right = wasHoldingRight && !opts.fromClick;
    roam.indoorDpad.up = roam.indoorDpad.down = roam.indoorDpad.left = roam.indoorDpad.right = false;

    // Khóa tọa độ outdoor của player ngay tại tâm sảnh T0 và tắt follow outdoor của building.js
    const player = global.TownEngine?.player;
    if (player) {
      player.gx = m.isoGx;
      player.gy = m.isoGy;
      player.x = roam.x;
      player.y = roam.y;
      player.floor = 0;
      player.waypoints = [];
    }
    if (global.TownEngine?.camera) {
      global.TownEngine.camera.followLandlord = false;
    }

    // Nếu có chỉ định tầng / tọa độ đích (ví dụ click thẳng vào P.302) -> bắt đầu đi lên ngay!
    const destFloor = Number.isFinite(opts.targetFloor) ? clamp(Math.round(opts.targetFloor), 0, m.maxFloor) : 0;
    const destX = Number.isFinite(opts.targetX) ? clamp(opts.targetX, m.walkMinX, m.walkMaxX) : null;

    if (destFloor > 0 || destX !== null) {
      navigateIndoorTo(destFloor, destX);
    } else if (wasHoldingUp && !opts.fromClick) {
      // Đứng sẵn ngay giữa sảnh T0
      roam.x = m.cx;
    }

    updateIndoorHud();
    return true;
  }

  function finishExitToOutdoor() {
    const b = getBuildingById(roam.buildingId);
    const m = b ? getBuildingMetrics(b) : null;
    const nextBld = roam.pendingNextBuilding;
    const nextOutdoor = roam.pendingOutdoorTarget;

    const exitedId = roam.buildingId;
    roam.mode = 'outdoor';
    roam.buildingId = null;
    roam.floor = 0;
    roam.visualFloor = 0;
    roam.action = 'idle';
    roam.targetFloor = null;
    roam.targetX = null;
    roam.exitAfterArriveT0 = false;
    roam.pendingOutdoorTarget = null;
    roam.pendingNextBuilding = null;
    roam.elevatorAnim.active = false;
    roam.exitCooldown = 0.72;
    roam.lastExitedBuildingId = exitedId;
    roam.indoorKeys.up = roam.indoorKeys.down = roam.indoorKeys.left = roam.indoorKeys.right = false;
    roam.indoorDpad.up = roam.indoorDpad.down = roam.indoorDpad.left = roam.indoorDpad.right = false;

    const player = global.TownEngine?.player;
    if (player && m) {
      const outside = getBuildingOutsideDoorIso(m, 38);
      player.gx = outside.gx;
      player.gy = outside.gy;
      const wp = isoToWorld(outside.gx, outside.gy);
      player.x = wp.x;
      player.y = wp.y;
      player.floor = 0;
      player.waypoints = [];
      player.facingLeft = roam.facingLeft;
    }

    if (global.TownEngine?.camera) {
      global.TownEngine.camera.followLandlord = true;
    }

    updateIndoorHud();

    // Nếu người chơi đã click sang tòa nhà cao tầng khác
    if (nextBld) {
      enterOrRouteToBuilding(nextBld.buildingId, nextBld.floor, nextBld.x);
      return;
    }

    // Nếu người chơi đã click ra một điểm ngoài phố
    if (nextOutdoor && global.BuildingEngine?.sendLandlordToIso) {
      global.BuildingEngine.sendLandlordToIso(nextOutdoor.gx, nextOutdoor.gy);
    }
  }

  function requestExitBuilding(opts = {}) {
    if (roam.mode !== 'indoor') return false;
    const b = getBuildingById(roam.buildingId);
    const m = getBuildingMetrics(b);
    if (!m) {
      finishExitToOutdoor();
      return true;
    }

    roam.pendingOutdoorTarget = opts.outdoorTarget || null;
    roam.pendingNextBuilding = opts.nextBuilding || null;
    roam.exitAfterArriveT0 = true;
    roam.cameraFollowIndoor = true;

    if (roam.floor === 0 && (roam.action === 'idle' || roam.action === 'walk' || roam.action === 'to_door_exit')) {
      roam.targetFloor = 0;
      roam.targetX = m.cx;
      roam.action = 'to_door_exit';
      return true;
    }

    // Đang ở tầng cao -> xuống T0 bằng cầu thang / thang máy rồi tự bước ra cửa
    navigateIndoorTo(0, m.cx, { exitAfterT0: true });
    return true;
  }

  /**
   * Điều hướng Chủ nhà từ ngoài phố vào một tòa cao tầng & lên đúng tầng/căn hộ đã click.
   */
  function enterOrRouteToBuilding(buildingId, targetFloor = 0, targetX = null) {
    const b = getBuildingById(buildingId);
    if (!b || !b.unlocked) return false;
    const m = getBuildingMetrics(b);
    if (!m) return false;

    const destFloor = clamp(Math.round(Number(targetFloor) || 0), 0, m.maxFloor);
    const destX = Number.isFinite(targetX) ? clamp(targetX, m.walkMinX, m.walkMaxX) : m.cx;

    if (roam.mode === 'indoor') {
      if (roam.buildingId === b.id) {
        roam.exitAfterArriveT0 = false;
        roam.pendingOutdoorTarget = null;
        roam.pendingNextBuilding = null;
        navigateIndoorTo(destFloor, destX);
        return true;
      }
      // Đang ở tòa khác -> nhanh chóng xuống sảnh tòa hiện tại rồi sang tòa mới
      requestExitBuilding({
        nextBuilding: { buildingId: b.id, floor: destFloor, x: destX },
      });
      return true;
    }

    const player = global.TownEngine?.player;
    if (!player) return false;

    const doorIso = getBuildingOutsideDoorIso(m, 16);
    const distTiles = Math.hypot(player.gx - doorIso.gx, player.gy - doorIso.gy);

    // Nếu Chủ nhà đứng gần tòa nhà (<= 6 ô): chạy bộ mượt tới cửa T0 rồi tự bước vào & lên tầng
    if (distTiles <= 6.2 && global.BuildingEngine?.sendLandlordToIso) {
      roam.pendingEnterBuilding = { buildingId: b.id, floor: destFloor, x: destX };
      global.BuildingEngine.sendLandlordToIso(doorIso.gx, doorIso.gy, {
        onArrive: () => {
          const pending = roam.pendingEnterBuilding;
          if (pending && pending.buildingId === b.id) {
            roam.pendingEnterBuilding = null;
            enterIndoorMode(b.id, { targetFloor: pending.floor, targetX: pending.x, fromClick: true });
          }
        },
      });
      return true;
    }

    // Nếu người chơi đang xem khu Cao Tầng từ xa và click thẳng vào phòng trên tầng cao:
    // Chủ nhà vào thẳng sảnh T0 của tòa đó rồi đi thang máy/cầu thang lên đúng căn hộ!
    return enterIndoorMode(b.id, { targetFloor: destFloor, targetX: destX, fromClick: true });
  }

  // ==========================================================================
  // 6. LOGIC DI CHUYỂN BÊN TRONG TÒA NHÀ (HÀNH LANG, CẦU THANG BỘ, THANG MÁY KÍNH)
  // ==========================================================================
  function navigateIndoorTo(destFloor, destX = null, opts = {}) {
    const b = getBuildingById(roam.buildingId);
    const m = getBuildingMetrics(b);
    if (!m) return;

    const safeFloor = clamp(Math.round(destFloor), 0, m.maxFloor);
    const safeX = Number.isFinite(destX) ? clamp(destX, m.walkMinX, m.walkMaxX) : null;

    roam.cameraFollowIndoor = true;
    roam.targetFloor = safeFloor;
    roam.targetX = safeX;
    if (opts.exitAfterT0) roam.exitAfterArriveT0 = true;

    // Nếu đang giữa chuyến cầu thang hoặc thang máy: cập nhật mục tiêu nối tiếp, không ngắt giữa không trung
    if (
      roam.action === 'stairs' ||
      roam.action === 'elevator_board' ||
      roam.action === 'elevator_move' ||
      roam.action === 'elevator_exit'
    ) {
      return;
    }

    if (safeFloor !== roam.floor) {
      roam.action = 'to_core';
    } else if (opts.exitAfterT0 && safeFloor === 0) {
      roam.targetX = m.cx;
      roam.action = 'to_door_exit';
    } else if (safeX !== null) {
      roam.action = 'walk';
    } else {
      roam.action = 'idle';
    }
  }

  function startVerticalStep(m, nextFloor) {
    const clampedNext = clamp(nextFloor, 0, m.maxFloor);
    if (clampedNext === roam.floor) {
      roam.action = 'idle';
      return;
    }

    if (m.coreType === 'stairs') {
      // Tòa 3 tầng: bước từng bậc theo vế cầu thang gỗ (mỗi lần 1 tầng)
      const stepTo = roam.floor + Math.sign(clampedNext - roam.floor);
      roam.action = 'stairs';
      roam.stairAnim.fromFloor = roam.floor;
      roam.stairAnim.toFloor = stepTo;
      roam.stairAnim.progress = 0;
      roam.stairAnim.duration = 0.96;
      roam.moving = true;
    } else {
      // Tòa 4–5+ tầng: bước vào cabin thang máy kính trượt êm thẳng tới tầng đích
      const floorDelta = Math.abs(clampedNext - roam.floor);
      roam.action = 'elevator_board';
      roam.elevatorAnim.active = true;
      roam.elevatorAnim.fromFloor = roam.floor;
      roam.elevatorAnim.toFloor = clampedNext;
      roam.elevatorAnim.currentFloor = roam.floor;
      roam.elevatorAnim.progress = 0;
      roam.elevatorAnim.duration = clamp(0.45 + floorDelta * 0.48, 0.72, 2.6);
      roam.elevatorAnim.doorTimer = 0.2;
      roam.elevatorAnim.direction = Math.sign(clampedNext - roam.floor) || 1;
      roam.elevatorAnim.sparkleTimer = 0;
      roam.x = m.cx;
      roam.moving = false;
    }
  }

  function getActiveIndoorDirs() {
    if (isTextInputActive() || isBlockingOverlayOpen()) {
      return { up: false, down: false, left: false, right: false };
    }
    return {
      up: Boolean(roam.indoorKeys.up || roam.indoorDpad.up),
      down: Boolean(roam.indoorKeys.down || roam.indoorDpad.down),
      left: Boolean(roam.indoorKeys.left || roam.indoorDpad.left),
      right: Boolean(roam.indoorKeys.right || roam.indoorDpad.right),
    };
  }

  function updateIndoorState(dt) {
    const b = getBuildingById(roam.buildingId);
    const m = getBuildingMetrics(b);
    if (!b || !b.unlocked || !m) {
      finishExitToOutdoor();
      return;
    }

    const dirs = getActiveIndoorDirs();
    const walkSpeed = 128; // px / giây dọc hành lang & vào từng phòng
    const coreTargetX = m.coreType === 'stairs' ? m.stairXLeft : m.cx;

    // 1. Điều khiển bàn phím ưu tiên cao khi đang đứng / đi bộ trên tầng
    if (roam.action === 'idle' || roam.action === 'walk' || roam.action === 'to_door_exit') {
      if (dirs.left || dirs.right) {
        roam.cameraFollowIndoor = true;
        roam.exitAfterArriveT0 = false;
        roam.pendingOutdoorTarget = null;
        roam.pendingNextBuilding = null;
        roam.targetFloor = null;
        roam.targetX = null;
        roam.action = 'idle';

        const dirX = (dirs.right ? 1 : 0) - (dirs.left ? 1 : 0);
        if (dirX !== 0) {
          roam.x = clamp(roam.x + dirX * walkSpeed * dt, m.walkMinX, m.walkMaxX);
          roam.y = getFloorStandY(m, roam.floor);
          roam.facingLeft = dirX < 0;
          roam.moving = true;
          roam.walkClock += dt;
        }
      } else if (dirs.up) {
        roam.cameraFollowIndoor = true;
        roam.exitAfterArriveT0 = false;
        roam.pendingOutdoorTarget = null;
        roam.pendingNextBuilding = null;
        if (roam.floor < m.maxFloor) {
          roam.targetFloor = roam.floor + 1;
          roam.targetX = null;
          roam.action = 'to_core';
        }
      } else if (dirs.down) {
        roam.cameraFollowIndoor = true;
        roam.pendingOutdoorTarget = null;
        roam.pendingNextBuilding = null;
        if (roam.floor > 0) {
          roam.targetFloor = roam.floor - 1;
          roam.targetX = null;
          roam.action = 'to_core';
        } else {
          // Đang ở T0 và bấm ArrowDown / S -> đi tới cửa kính T0 và bước ra đường phố
          roam.exitAfterArriveT0 = true;
          roam.targetFloor = 0;
          roam.targetX = m.cx;
          roam.action = 'to_door_exit';
        }
      }
    }

    // 2. Xử lý từng trạng thái chuyển động indoor
    if (roam.action === 'idle') {
      if (!dirs.left && !dirs.right) {
        roam.moving = false;
        roam.y = getFloorStandY(m, roam.floor);
      }
    } else if (roam.action === 'walk') {
      const destX = clamp(roam.targetX ?? roam.x, m.walkMinX, m.walkMaxX);
      const dx = destX - roam.x;
      if (Math.abs(dx) <= walkSpeed * dt * 1.15) {
        roam.x = destX;
        roam.y = getFloorStandY(m, roam.floor);
        roam.targetX = null;
        roam.moving = false;
        roam.action = 'idle';
      } else {
        const s = Math.sign(dx);
        roam.x += s * walkSpeed * dt;
        roam.y = getFloorStandY(m, roam.floor);
        roam.facingLeft = s < 0;
        roam.moving = true;
        roam.walkClock += dt;
      }
    } else if (roam.action === 'to_door_exit') {
      const dx = m.cx - roam.x;
      if (Math.abs(dx) <= walkSpeed * dt * 1.25) {
        roam.x = m.cx;
        roam.y = getFloorStandY(m, 0);
        finishExitToOutdoor();
        return;
      }
      const s = Math.sign(dx);
      roam.x += s * walkSpeed * dt;
      roam.y = getFloorStandY(m, 0);
      roam.facingLeft = s < 0;
      roam.moving = true;
      roam.walkClock += dt;
    } else if (roam.action === 'to_core') {
      // Nếu người chơi đổi ý bấm ngang lúc đang đi tới cầu thang/thang máy bằng phím -> ưu tiên đi ngang
      if ((dirs.left || dirs.right) && roam.targetX === null && !roam.exitAfterArriveT0) {
        roam.action = 'idle';
        roam.targetFloor = null;
      } else {
        const dx = coreTargetX - roam.x;
        if (Math.abs(dx) <= walkSpeed * dt * 1.2) {
          roam.x = coreTargetX;
          roam.y = getFloorStandY(m, roam.floor);
          const nextFl = roam.targetFloor !== null ? roam.targetFloor : roam.floor;
          if (nextFl !== roam.floor) {
            startVerticalStep(m, nextFl);
          } else {
            roam.action = 'idle';
          }
        } else {
          const s = Math.sign(dx);
          roam.x += s * walkSpeed * dt;
          roam.y = getFloorStandY(m, roam.floor);
          roam.facingLeft = s < 0;
          roam.moving = true;
          roam.walkClock += dt;
        }
      }
    } else if (roam.action === 'stairs') {
      // Bước từng bậc theo 2 vế ziczac khớp 100% với drawWoodenStaircaseCore của highrise-render.js
      const sa = roam.stairAnim;
      sa.progress = Math.min(1, sa.progress + dt / sa.duration);
      const p = sa.progress;

      const lowFloor = Math.min(sa.fromFloor, sa.toFloor);
      const startY = lowFloor === 0 ? m.baseY - 2 : m.baseY - m.lobbyH - (lowFloor - 1) * m.floorH;
      const endY = m.baseY - m.lobbyH - lowFloor * m.floorH + m.slabThick;
      const midY = (startY + endY) * 0.5;

      const goingUp = sa.toFloor > sa.fromFloor;
      const xA = m.stairXLeft;
      const xB = m.stairXRight;

      let curX;
      let curY;
      let stepHop = 0;

      if (goingUp) {
        if (p < 0.48) {
          const t = p / 0.48;
          curX = xA + (xB - xA) * t;
          curY = startY + (midY - startY) * t;
          stepHop = Math.abs(Math.sin(t * 5 * Math.PI)) * 3.0;
          roam.facingLeft = false;
        } else if (p < 0.54) {
          // Chiếu nghỉ giữa tầng
          curX = xB;
          curY = midY;
          roam.facingLeft = true;
        } else {
          const t = (p - 0.54) / 0.46;
          curX = xB + (xA - xB) * t;
          curY = midY + (endY - midY) * t;
          stepHop = Math.abs(Math.sin(t * 5 * Math.PI)) * 3.0;
          roam.facingLeft = true;
        }
      } else {
        if (p < 0.46) {
          const t = p / 0.46;
          curX = xA + (xB - xA) * t;
          curY = endY + (midY - endY) * t;
          stepHop = Math.abs(Math.sin(t * 5 * Math.PI)) * 2.4;
          roam.facingLeft = false;
        } else if (p < 0.52) {
          curX = xB;
          curY = midY;
          roam.facingLeft = true;
        } else {
          const t = (p - 0.52) / 0.48;
          curX = xB + (xA - xB) * t;
          curY = midY + (startY - midY) * t;
          stepHop = Math.abs(Math.sin(t * 5 * Math.PI)) * 2.4;
          roam.facingLeft = true;
        }
      }

      roam.x = curX;
      roam.y = curY - stepHop;
      roam.visualFloor = sa.fromFloor + (sa.toFloor - sa.fromFloor) * p;
      roam.moving = true;
      roam.walkClock += dt * 1.35;

      if (sa.progress >= 1) {
        roam.floor = sa.toFloor;
        roam.visualFloor = roam.floor;
        roam.x = xA;
        roam.y = getFloorStandY(m, roam.floor);
        handleVerticalArrival(m, dirs);
      }
    } else if (roam.action === 'elevator_board') {
      const ev = roam.elevatorAnim;
      ev.doorTimer -= dt;
      roam.x = m.cx;
      roam.y = getFloorStandY(m, roam.floor);
      roam.moving = false;
      if (ev.doorTimer <= 0) {
        roam.action = 'elevator_move';
      }
    } else if (roam.action === 'elevator_move') {
      const ev = roam.elevatorAnim;
      ev.progress = Math.min(1, ev.progress + dt / ev.duration);
      const eased = smoothstep(ev.progress);
      ev.currentFloor = ev.fromFloor + (ev.toFloor - ev.fromFloor) * eased;
      roam.visualFloor = ev.currentFloor;

      // Tính vị trí đứng trong cabin thang máy kính
      const low = Math.floor(ev.currentFloor);
      const high = Math.min(m.maxFloor, low + 1);
      const frac = ev.currentFloor - low;
      const yLow = getFloorBaseY(m, low);
      const yHigh = getFloorBaseY(m, high);
      const cabinBot = yLow + (yHigh - yLow) * frac;

      roam.x = m.cx;
      roam.y = cabinBot - 4;
      roam.moving = false;

      if (ev.progress >= 1) {
        roam.floor = ev.toFloor;
        roam.visualFloor = roam.floor;
        ev.currentFloor = roam.floor;
        ev.doorTimer = 0.16;
        ev.sparkleTimer = 0.45;
        roam.action = 'elevator_exit';
      }
    } else if (roam.action === 'elevator_exit') {
      const ev = roam.elevatorAnim;
      ev.doorTimer -= dt;
      if (ev.sparkleTimer > 0) ev.sparkleTimer = Math.max(0, ev.sparkleTimer - dt);
      roam.x = m.cx;
      roam.y = getFloorStandY(m, roam.floor);
      roam.moving = false;

      if (ev.doorTimer <= 0) {
        ev.active = false;
        handleVerticalArrival(m, dirs);
      }
    }

    // 3. Đồng bộ lại player & camera (KHÔNG BAO GIỜ đụng tới camera.zoom / targetZoom!)
    const player = global.TownEngine?.player;
    if (player) {
      player.gx = m.isoGx;
      player.gy = m.isoGy;
      player.x = roam.x;
      player.y = roam.y;
      player.floor = roam.floor;
      player.facingLeft = roam.facingLeft;
      player.moving = roam.moving;
      player.waypoints = [];
      player.vx = 0;
      player.vy = 0;
    }

    const cam = global.TownEngine?.camera;
    if (cam) {
      cam.followLandlord = false;
      if (cam.isDragging && cam.dragMoved) {
        roam.cameraFollowIndoor = false;
      }
      if (roam.cameraFollowIndoor && !cam.isDragging) {
        cam.targetX = roam.x;
        cam.targetY = roam.y - 24;
      }
    }

    // Cập nhật nhãn phòng / khu vực hiện tại
    const loc = describeIndoorLocation(m, roam.floor, roam.x);
    roam.currentRoomCode = loc.roomCode;
    roam.currentZoneText = loc.zoneName;
    updateIndoorHud();
  }

  function handleVerticalArrival(m, dirs) {
    // 1. Còn tầng đích tiếp theo (ví dụ đi cầu thang bộ nhiều tầng T0 -> T2)
    if (roam.targetFloor !== null && roam.targetFloor !== roam.floor) {
      startVerticalStep(m, roam.targetFloor);
      return;
    }

    // 2. Nếu có lệnh ra phố sau khi về T0
    if (roam.exitAfterArriveT0 && roam.floor === 0) {
      roam.targetFloor = 0;
      roam.targetX = m.cx;
      roam.action = 'to_door_exit';
      return;
    }

    // 3. Nếu người chơi đang giữ phím ArrowUp / ArrowDown liên tục
    if (dirs.up && roam.floor < m.maxFloor && roam.targetX === null) {
      roam.targetFloor = roam.floor + 1;
      startVerticalStep(m, roam.floor + 1);
      return;
    }
    if (dirs.down && roam.targetX === null) {
      if (roam.floor > 0) {
        roam.targetFloor = roam.floor - 1;
        startVerticalStep(m, roam.floor - 1);
        return;
      }
      // Từ T1 giữ ↓ xuống tới T0 -> bước thẳng ra đường phố luôn!
      roam.exitAfterArriveT0 = true;
      roam.targetFloor = 0;
      roam.targetX = m.cx;
      roam.action = 'to_door_exit';
      return;
    }

    // 4. Có điểm X đích trên tầng vừa tới (click thẳng vào căn hộ P.101 / P.202...)
    roam.targetFloor = null;
    if (roam.targetX !== null) {
      roam.action = 'walk';
      return;
    }

    roam.action = 'idle';
    roam.moving = false;
  }

  // ==========================================================================
  // 7. PHÁT HIỆN TỰ ĐỘNG BƯỚC VÀO CỬA SẢNH T0 KHI ĐANG ĐI NGOÀI PHỐ
  // ==========================================================================
  function updateOutdoorWatch(dt) {
    if (roam.exitCooldown > 0) {
      roam.exitCooldown = Math.max(0, roam.exitCooldown - dt);
    }

    const player = global.TownEngine?.player;
    if (!player) return;

    // Không tự kích hoạt vào tòa cao tầng nếu đang zoom cận cảnh biệt thự khu phố cũ
    if (global.TownEngine?.getFocusedHouseId?.()) {
      roam.nearEntranceBuildingId = null;
      return;
    }

    const buildings = getAllHighriseBuildings();
    let nearestDoorId = null;
    let nearestDist = Infinity;

    for (const b of buildings) {
      if (!b || !b.unlocked) continue;
      const m = getBuildingMetrics(b);
      if (!m) continue;

      const dx = Math.abs(player.x - m.cx);
      const dy = player.y - m.baseY;
      const dist = Math.hypot(player.x - m.cx, dy);

      if (dist < 105 && dist < nearestDist) {
        nearestDist = dist;
        nearestDoorId = b.id;
      }

      // Kiểm tra vùng bước vào cửa kính sảnh trệt T0
      const inDoorTrigger = dx <= 34 && dy >= -14 && dy <= 22;

      if (inDoorTrigger) {
        // Chống tự hút ngược lại ngay sau khi vừa bước ra khỏi chính tòa nhà này
        if (roam.exitCooldown > 0 && roam.lastExitedBuildingId === b.id) {
          continue;
        }
        // Chỉ tự vào khi không phải đang đi ngang qua đường hay bấm lùi ra
        const pending = roam.pendingEnterBuilding;
        if (pending && pending.buildingId === b.id) {
          roam.pendingEnterBuilding = null;
          enterIndoorMode(b.id, { targetFloor: pending.floor, targetX: pending.x, fromClick: true });
          return;
        }
        enterIndoorMode(b.id, { targetFloor: 0, fromClick: false });
        return;
      }
    }

    // Xóa dấu vừa thoát nếu Chủ nhà đã bước xa khỏi cửa > 45px
    if (roam.lastExitedBuildingId && roam.exitCooldown <= 0) {
      const prevB = getBuildingById(roam.lastExitedBuildingId);
      const prevM = prevB ? getBuildingMetrics(prevB) : null;
      if (!prevM || Math.hypot(player.x - prevM.cx, player.y - prevM.baseY) > 45) {
        roam.lastExitedBuildingId = null;
      }
    }

    roam.nearEntranceBuildingId = nearestDoorId;
  }

  // ==========================================================================
  // 8. VẼ CHỦ NHÀ TRONG TÒA NHÀ, CABIN THANG MÁY KÍNH & GỢI Ý CỬA T0
  // ==========================================================================
  function drawFallbackIndoorLandlord(ctx, x, y, facingLeft, walking, walkClock) {
    const dir = facingLeft ? -1 : 1;
    const stride = walking ? Math.sin(walkClock * 11) * 2.5 : 0;
    const bob = walking ? Math.abs(Math.sin(walkClock * 11)) * 1.4 : Math.sin(roam.animTime * 2.4) * 0.6;

    ctx.save();
    ctx.translate(x, y - bob);
    ctx.strokeStyle = THEME.outline;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Hai chân nhỏ bước nhịp
    ctx.beginPath();
    ctx.moveTo(-2.5, -5);
    ctx.lineTo(-2.5 - stride, 0);
    ctx.moveTo(2.5, -5);
    ctx.lineTo(2.5 + stride, 0);
    ctx.stroke();

    // Áo khoác cardigan xanh xô thơm pastel của Chủ nhà
    ctx.fillStyle = '#8DB882';
    ctx.beginPath();
    ctx.roundRect(-6, -16, 12, 11.5, 4);
    ctx.fill();
    ctx.stroke();

    // Áo trong kem
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(-2, -15, 4, 9);

    // Đầu chibi
    ctx.fillStyle = '#FCE1CC';
    ctx.beginPath();
    ctx.arc(0, -21, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tóc nâu sô-cô-la
    ctx.fillStyle = THEME.outline;
    ctx.beginPath();
    ctx.arc(0, -22.8, 6.4, Math.PI * 1.05, Math.PI * -0.05);
    ctx.fill();

    // Mắt nhỏ hướng nhìn
    ctx.fillStyle = THEME.outline;
    ctx.beginPath();
    ctx.arc(dir * 2.2 - 1.4, -20.5, 1.0, 0, Math.PI * 2);
    ctx.arc(dir * 2.2 + 2.0, -20.5, 1.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawLandlordSpriteIndoor(ctx, x, y, scale = 0.43) {
    let frame = 'idle';
    if (roam.moving) {
      frame = Math.floor(roam.walkClock * 8.2) % 2 === 0 ? 'walk1' : 'walk2';
    } else {
      frame = Math.floor(roam.animTime * 1.9) % 2 === 0 ? 'idle' : 'idle2';
    }

    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function') {
      try {
        const sp = global.ChibiSprites.getSprite('landlord', frame);
        if (sp) {
          const drawW = (global.ChibiSprites.DISPLAY_WIDTH || 64) * scale;
          const drawH = (global.ChibiSprites.DISPLAY_HEIGHT || 80) * scale;
          ctx.save();
          if (roam.facingLeft) {
            ctx.translate(x, y);
            ctx.scale(-1, 1);
            ctx.drawImage(sp, -drawW / 2, -drawH, drawW, drawH);
          } else {
            ctx.drawImage(sp, x - drawW / 2, y - drawH, drawW, drawH);
          }
          ctx.restore();
          return;
        }
      } catch {
        /* fallback */
      }
    }

    drawFallbackIndoorLandlord(ctx, x, y, roam.facingLeft, roam.moving, roam.walkClock);
  }

  function drawIndoorPlayerAndElevator(ctx, m, lightPhase) {
    const isLit = (lightPhase?.nightAlpha || 0) > 0.15 || (lightPhase?.duskAlpha || 0) > 0.35;
    const inElevator =
      roam.elevatorAnim.active &&
      (roam.action === 'elevator_board' || roam.action === 'elevator_move' || roam.action === 'elevator_exit');

    ctx.save();

    // 1. Vẽ gợn sóng click phòng bên trong tòa nhà
    for (const rp of roam.indoorRipples) {
      const k = 1 - rp.life / rp.maxLife;
      ctx.save();
      ctx.globalAlpha = (1 - k) * 0.85;
      ctx.strokeStyle = THEME.sage;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, 6 + k * 16, 3 + k * 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Nếu Chủ nhà đang đi thang máy kính -> vẽ cabin thang máy kính trượt êm + Chủ nhà bên trong
    if (inElevator) {
      const ev = roam.elevatorAnim;
      const cabinW = m.coreW - 8;
      const cabinH = 38;
      const cabinX = m.coreLeft + 4;
      const cabinBottomY = roam.y + 4;
      const cabinY = cabinBottomY - cabinH - 2;

      // Dây cáp nối lên đỉnh giếng thang
      ctx.strokeStyle = '#6E7884';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(m.cx - 3.5, m.topY + m.slabThick);
      ctx.lineTo(m.cx - 3.5, cabinY);
      ctx.moveTo(m.cx + 3.5, m.topY + m.slabThick);
      ctx.lineTo(m.cx + 3.5, cabinY);
      ctx.stroke();

      // Khung cabin thang máy pastel viền #523B31
      ctx.fillStyle = m.shellColors.accent || '#E4BD79';
      ctx.strokeStyle = THEME.outline;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(cabinX, cabinY, cabinW, cabinH, 4);
      ctx.fill();
      ctx.stroke();

      // Buồng kính ấm áp bên trong cabin
      ctx.fillStyle = isLit ? '#FFF2BD' : '#FFFDF8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(cabinX + 2.5, cabinY + 5, cabinW - 5, cabinH - 8, 2.5);
      ctx.fill();
      ctx.stroke();

      // Đèn trần ấm bên trong cabin
      ctx.fillStyle = '#FFE48E';
      ctx.fillRect(cabinX + 6, cabinY + 6, cabinW - 12, 3);

      // Vẽ Chủ nhà đứng rõ ràng bên trong cabin thang máy kính
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cabinX + 2.5, cabinY + 5, cabinW - 5, cabinH - 8, 2.5);
      ctx.clip();
      drawLandlordSpriteIndoor(ctx, m.cx, cabinBottomY - 3.5, 0.39);
      ctx.restore();

      // Lớp phản chiếu kính trượt phía trước nhân vật
      const doorOpenRatio =
        roam.action === 'elevator_board'
          ? clamp(ev.doorTimer / 0.2, 0, 1)
          : roam.action === 'elevator_exit'
          ? clamp(1 - ev.doorTimer / 0.16, 0, 1)
          : 0;

      const glassCover = (1 - doorOpenRatio) * ((cabinW - 6) / 2);
      if (glassCover > 0.5) {
        ctx.fillStyle = 'rgba(205, 234, 248, 0.34)';
        ctx.fillRect(cabinX + 3, cabinY + 6, glassCover, cabinH - 10);
        ctx.fillRect(cabinX + cabinW - 3 - glassCover, cabinY + 6, glassCover, cabinH - 10);

        ctx.strokeStyle = THEME.glassShine;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cabinX + 5, cabinY + cabinH - 8);
        ctx.lineTo(cabinX + 12, cabinY + 11);
        ctx.stroke();
      }

      // Bảng LED nhỏ báo tầng đang di chuyển ngay trên nóc cabin
      const dispFl = Math.round(ev.currentFloor);
      const arrow = roam.action === 'elevator_move' ? (ev.direction > 0 ? '▲' : '▼') : '●';
      const ledW = 26;
      const ledH = 11;
      const ledX = m.cx - ledW / 2;
      const ledY = cabinY - 12;
      ctx.fillStyle = '#3E3330';
      ctx.strokeStyle = THEME.outline;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(ledX, ledY, ledW, ledH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE787';
      ctx.font = '800 7.5px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`T${dispFl}${arrow}`, m.cx, ledY + ledH / 2 + 0.5);

      ctx.restore();
      return;
    }

    // 3. Vẽ Chủ nhà đi bộ trong căn hộ / hành lang / cầu thang bộ
    // Bóng chân + vòng nhận diện màu xanh xô thơm dịu
    ctx.fillStyle = 'rgba(62, 54, 72, 0.22)';
    ctx.beginPath();
    ctx.ellipse(roam.x, roam.y + 1, 9.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = THEME.sageSoft;
    ctx.beginPath();
    ctx.ellipse(roam.x, roam.y + 0.5, 11.5, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    drawLandlordSpriteIndoor(ctx, roam.x, roam.y + 2, 0.43);

    // Mũi tên nhỏ mềm mại nhấp nhô trên đầu để dễ theo dõi Chủ nhà trong tòa nhà nhiều tầng
    const pointerBob = Math.sin(roam.animTime * 4.2) * 1.8;
    const py = roam.y - 36 + pointerBob;
    ctx.fillStyle = '#FFE79A';
    ctx.strokeStyle = THEME.outline;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(roam.x, py + 4.5);
    ctx.lineTo(roam.x - 4.2, py - 1.5);
    ctx.lineTo(roam.x + 4.2, py - 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawEntranceDoorHint(ctx, m) {
    const bob = Math.sin(roam.animTime * 3.4) * 2.2;
    const label = '🚪 Bước vào sảnh T0';
    ctx.save();
    ctx.font = '800 10.5px "Nunito", sans-serif';
    const w = Math.max(114, ctx.measureText(label).width + 16);
    const h = 21;
    const x = m.cx - w / 2;
    const y = m.baseY - m.lobbyH - 18 + bob;

    ctx.fillStyle = 'rgba(255, 253, 249, 0.96)';
    ctx.strokeStyle = THEME.outline;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = THEME.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, m.cx, y + h / 2 + 0.5);
    ctx.restore();
  }

  /**
   * Hook vào pipeline render của window.TownEngine:
   * - Khi đang ở chế độ Indoor Cutaway: ẩn bóng Chủ nhà ngoài trời bị trùng lặp
   *   và vẽ Chủ nhà (cùng cabin thang máy kính nếu đang đi) đúng độ sâu mặt cắt tòa nhà.
   * - Khi ở ngoài phố gần cửa T0: vẽ gợi ý nhỏ gọn trên cửa sảnh.
   */
  function collectRoamDrawables(drawables, lightPhase) {
    // Đảm bảo vòng cập nhật luôn đồng bộ 100% với mỗi khung hình
    stepFrame();

    const halfH = getIsoMetrics().halfH;

    if (roam.mode === 'indoor') {
      const b = getBuildingById(roam.buildingId);
      const m = getBuildingMetrics(b);
      const player = global.TownEngine?.player;

      // Xóa drawable Chủ nhà ngoài trời mặc định do building.js đẩy vào để không vẽ đúp
      if (player) {
        const expectedSort = player.gx + player.gy + 0.12;
        for (let i = drawables.length - 1; i >= 0; i -= 1) {
          const item = drawables[i];
          if (
            item &&
            Math.abs((item.sortKey || 0) - expectedSort) < 0.002 &&
            typeof item.draw === 'function' &&
            String(item.draw).includes("'landlord'")
          ) {
            drawables.splice(i, 1);
            break;
          }
        }
      }

      if (m) {
        // Vẽ ngay phía trên mặt cắt tòa nhà hiện tại (sortKey = baseY / halfH + 0.05)
        drawables.push({
          sortKey: m.baseY / halfH + 0.05,
          draw: (c) => drawIndoorPlayerAndElevator(c, m, lightPhase),
        });
      }
      return;
    }

    // Chế độ ngoài phố: hiển thị gợi ý nhẹ khi Chủ nhà đến gần cửa sảnh T0
    if (roam.nearEntranceBuildingId) {
      const b = getBuildingById(roam.nearEntranceBuildingId);
      const m = b && b.unlocked ? getBuildingMetrics(b) : null;
      if (m) {
        drawables.push({
          sortKey: m.baseY / halfH + 0.12,
          draw: (c) => drawEntranceDoorHint(c, m),
        });
      }
    }
  }

  // ==========================================================================
  // 9. THANH TRẠNG THÁI INDOOR TỐI GIẢN (COZY PASTEL, TỰ ẨN THEO PHÍM H)
  // ==========================================================================
  function ensureIndoorHud() {
    if (indoorHudEl) return indoorHudEl;

    if (!document.getElementById('landlordRoamStyles')) {
      const style = document.createElement('style');
      style.id = 'landlordRoamStyles';
      style.textContent = `
        .lr-indoor-hud {
          position: fixed;
          left: 50%;
          bottom: 20px;
          transform: translateX(-50%) translateY(16px);
          z-index: 34;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 7px 11px;
          border-radius: 16px;
          background: rgba(255, 253, 249, 0.96);
          border: 1.8px solid #523B31;
          box-shadow: 0 6px 18px rgba(82, 59, 49, 0.14);
          font: 700 12px/1.2 'Nunito', sans-serif;
          color: #523B31;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
          max-width: calc(100vw - 24px);
          flex-wrap: wrap;
          justify-content: center;
        }
        .lr-indoor-hud.is-visible {
          opacity: 1;
          pointer-events: auto;
          transform: translateX(-50%) translateY(0);
        }
        body.hud-hidden .lr-indoor-hud {
          opacity: 0 !important;
          pointer-events: none !important;
          transform: translateX(-50%) translateY(16px) !important;
        }
        .lr-loc-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }
        .lr-loc-badge strong {
          font-weight: 800;
        }
        .lr-room-pill {
          background: #E7F3E3;
          border: 1.2px solid #523B31;
          border-radius: 9px;
          padding: 2px 7px;
          font-size: 11px;
          font-weight: 800;
        }
        .lr-floors {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .lr-floor-btn {
          min-width: 26px;
          height: 24px;
          padding: 0 6px;
          border-radius: 8px;
          border: 1.3px solid #523B31;
          background: #FAF6F0;
          color: #523B31;
          font: 800 11px/1 'Nunito', sans-serif;
          cursor: pointer;
          transition: background 0.12s ease, transform 0.1s ease;
        }
        .lr-floor-btn:hover {
          background: #E7F3E3;
          transform: translateY(-1px);
        }
        .lr-floor-btn.is-active {
          background: #FFE79A;
        }
        .lr-exit-btn {
          height: 24px;
          padding: 0 9px;
          border-radius: 9px;
          border: 1.3px solid #523B31;
          background: #F4C6CE;
          color: #523B31;
          font: 800 11px/1 'Nunito', sans-serif;
          cursor: pointer;
          transition: filter 0.12s ease, transform 0.1s ease;
        }
        .lr-exit-btn:hover {
          filter: brightness(0.97);
          transform: translateY(-1px);
        }
        @media (max-width: 640px) {
          .lr-indoor-hud {
            bottom: 72px;
            font-size: 11px;
            padding: 6px 9px;
          }
        }
      `;
      document.head.appendChild(style);
    }

    indoorHudEl = document.createElement('div');
    indoorHudEl.id = 'landlordRoamHud';
    indoorHudEl.className = 'lr-indoor-hud';
    indoorHudEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const flBtn = e.target.closest?.('.lr-floor-btn');
      if (flBtn) {
        const fl = Number(flBtn.dataset.floor);
        if (Number.isFinite(fl)) {
          roam.exitAfterArriveT0 = false;
          navigateIndoorTo(fl, null);
        }
        return;
      }
      if (e.target.closest?.('.lr-exit-btn')) {
        requestExitBuilding();
      }
    });
    document.body.appendChild(indoorHudEl);
    return indoorHudEl;
  }

  function updateIndoorHud() {
    const hud = ensureIndoorHud();
    if (roam.mode !== 'indoor') {
      if (lastHudSignature !== 'hidden') {
        hud.classList.remove('is-visible');
        lastHudSignature = 'hidden';
      }
      return;
    }

    const b = getBuildingById(roam.buildingId);
    const m = getBuildingMetrics(b);
    if (!b || !m) {
      hud.classList.remove('is-visible');
      lastHudSignature = 'hidden';
      return;
    }

    const activeFl = Math.round(roam.visualFloor);
    const sig = `${b.id}|${activeFl}|${m.maxFloor}|${roam.currentRoomCode}|${roam.currentZoneText}`;
    if (sig === lastHudSignature) return;
    lastHudSignature = sig;

    const floorBtns = [];
    for (let f = 0; f <= m.maxFloor; f += 1) {
      floorBtns.push(
        `<button type="button" class="lr-floor-btn${f === activeFl ? ' is-active' : ''}" data-floor="${f}">T${f}</button>`
      );
    }

    const coreIco = m.coreType === 'stairs' ? '🪜' : '🛗';
    const bName = b.shortName || b.name;
    const roomPart = roam.currentRoomCode
      ? `<span class="lr-room-pill">${roam.currentRoomCode} · ${roam.currentZoneText}</span>`
      : '';

    hud.innerHTML = `
      <span class="lr-loc-badge">${coreIco} <strong>${bName}</strong> ${roomPart}</span>
      <span class="lr-floors">${floorBtns.join('')}</span>
      <button type="button" class="lr-exit-btn" title="Xuống sảnh T0 và ra phố">🚪 Ra phố</button>
    `;
    hud.classList.add('is-visible');
  }

  // ==========================================================================
  // 10. XỬ LÝ SỰ KIỆN PHÍM, D-PAD & CLICK CHUỘT (CAPTURE AN TOÀN)
  // ==========================================================================
  function bindInputHandlers() {
    if (global._landlordRoamInputBound) return;
    global._landlordRoamInputBound = true;

    // 1. Phím mũi tên / WASD (capture phase):
    //    - Khi đang ở chế độ Indoor Cutaway: chặn truyền xuống building.js để không
    //      kéo tọa độ ngoài trời, đồng thời điều khiển mượt trong tòa nhà.
    //    - Khi ở ngoài phố: để building.js chạy tự nhiên 100%, chỉ xóa lệnh chờ vào tòa.
    window.addEventListener(
      'keydown',
      (e) => {
        if (isTextInputActive() || isBlockingOverlayOpen()) return;

        const dir = KEY_TO_DIR[e.key] || KEY_TO_DIR[e.code];
        if (roam.mode === 'indoor') {
          if (dir) {
            if (e.key.startsWith('Arrow')) e.preventDefault();
            e.stopImmediatePropagation();
            roam.indoorKeys[dir] = true;
            roam.cameraFollowIndoor = true;
            document.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.add('is-pressed');
            return;
          }
        } else if (dir) {
          // Người chơi bấm phím đi tự do ngoài phố -> hủy lệnh tự động vào tòa (nếu có)
          roam.pendingEnterBuilding = null;
        }
      },
      true
    );

    window.addEventListener(
      'keyup',
      (e) => {
        if (roam.allowSyntheticKeyupPass) return;
        const dir = KEY_TO_DIR[e.key] || KEY_TO_DIR[e.code];
        if (!dir) return;

        if (roam.indoorKeys[dir]) {
          roam.indoorKeys[dir] = false;
          document.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.remove('is-pressed');
        }
        if (roam.mode === 'indoor') {
          e.stopImmediatePropagation();
        }
      },
      true
    );

    window.addEventListener('blur', () => {
      roam.indoorKeys.up = roam.indoorKeys.down = roam.indoorKeys.left = roam.indoorKeys.right = false;
      roam.indoorDpad.up = roam.indoorDpad.down = roam.indoorDpad.left = roam.indoorDpad.right = false;
    });

    // 2. Nút D-Pad ảo trên màn hình (.key-btn[data-dir])
    const bindDpadButtons = () => {
      document.querySelectorAll('.key-btn[data-dir]').forEach((btn) => {
        if (btn._lrDpadBound) return;
        btn._lrDpadBound = true;
        const dir = btn.dataset.dir;
        if (!dir) return;

        const onStart = (e) => {
          if (roam.mode !== 'indoor') return;
          if (e.cancelable) e.preventDefault();
          e.stopImmediatePropagation();
          roam.indoorDpad[dir] = true;
          roam.cameraFollowIndoor = true;
          btn.classList.add('is-pressed');
        };
        const onEnd = () => {
          if (roam.indoorDpad[dir]) {
            roam.indoorDpad[dir] = false;
            btn.classList.remove('is-pressed');
          }
        };

        btn.addEventListener('mousedown', onStart, true);
        btn.addEventListener('touchstart', onStart, { capture: true, passive: false });
        btn.addEventListener('mouseup', onEnd, true);
        btn.addEventListener('mouseleave', onEnd, true);
        btn.addEventListener('touchend', onEnd, true);
        btn.addEventListener('touchcancel', onEnd, true);
      });
    };
    bindDpadButtons();
    window.addEventListener('mouseup', () => {
      roam.indoorDpad.up = roam.indoorDpad.down = roam.indoorDpad.left = roam.indoorDpad.right = false;
    });

    // 3. Nút ⌂ (Về vị trí Chủ nhà) cũng hoạt động mượt khi đang ở trong tòa cao tầng
    const bindFocusBtn = () => {
      const btn = document.getElementById('townFocusLandlord');
      if (!btn || btn._lrFocusBound) return;
      btn._lrFocusBound = true;
      btn.addEventListener(
        'click',
        (e) => {
          if (roam.mode !== 'indoor') return;
          e.preventDefault();
          e.stopImmediatePropagation();
          roam.cameraFollowIndoor = true;
          if (global.TownEngine?.camera) {
            global.TownEngine.camera.followLandlord = false;
            global.TownEngine.camera.targetX = roam.x;
            global.TownEngine.camera.targetY = roam.y - 24;
          }
        },
        true
      );
    };
    bindFocusBtn();

    // 4. Click trên #gameCanvas:
    //    Theo dõi tọa độ pointerdown -> pointerup riêng để không cản trở kéo-pan bản đồ
    //    và không làm hỏng trạng thái camera.isDragging của building.js.
    const canvas = document.getElementById('gameCanvas');
    if (canvas && !canvas._lrCanvasBound) {
      canvas._lrCanvasBound = true;
      let downX = 0;
      let downY = 0;
      let downValid = false;

      canvas.addEventListener(
        'pointerdown',
        (e) => {
          if (e.button !== 0) return;
          downX = e.clientX;
          downY = e.clientY;
          downValid = true;
        },
        { passive: true }
      );

      // Chạy ở bubble phase (ngay sau building.js) để dễ dàng ghi đè hướng đi ngoài trời
      // khi người chơi click thẳng vào tòa nhà cao tầng, tiện ích hoặc đang ở chế độ indoor.
      canvas.addEventListener('pointerup', (e) => {
        if (!downValid) return;
        downValid = false;

        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
        if (isBlockingOverlayOpen()) return;
        if (global.TownEngine?.getFocusedHouseId?.()) return;
        if (!global.TownEngine || typeof global.TownEngine.screenToWorld !== 'function') return;

        syncUnifiedWalkableZone();
        const w = global.TownEngine.screenToWorld(e.clientX, e.clientY);

        // Trường hợp A: Click thẳng vào một căn hộ / tầng / sảnh của tòa cao tầng đã mở khóa
        const hrHit = hitTestHighriseDetailed(w.x, w.y);
        if (hrHit) {
          // Hủy waypoint đi ra bãi cỏ phía sau tòa nhà mà building.js vừa đặt (nếu có)
          if (global.TownEngine.player) {
            global.TownEngine.player.waypoints = [];
          }
          roam.indoorRipples.push({
            x: hrHit.worldX,
            y: getFloorStandY(hrHit.metrics, hrHit.floor),
            life: 0.52,
            maxLife: 0.52,
          });
          enterOrRouteToBuilding(hrHit.buildingId, hrHit.floor, hrHit.worldX);
          return;
        }

        // Trường hợp B: Click vào 1 trong 3 tiện ích chân tòa nhà (Quán Ăn, Siêu Thị, Phòng Gym)
        const amenHit = hitTestAmenityPavilion(w.x, w.y);
        if (amenHit) {
          if (roam.mode === 'indoor') {
            requestExitBuilding({ outdoorTarget: amenHit.frontIso });
          } else {
            roam.pendingEnterBuilding = null;
            global.BuildingEngine?.sendLandlordToIso?.(amenHit.frontIso.gx, amenHit.frontIso.gy);
          }
          return;
        }

        // Trường hợp C: Đang ở trong tòa nhà và người chơi click ra ngoài đường phố / biệt thự
        if (roam.mode === 'indoor') {
          const iso = worldToIso(w.x, w.y);
          const bounds = syncUnifiedWalkableZone();
          if (
            iso.gx >= bounds.minGx - 0.5 &&
            iso.gx <= bounds.maxGx + 0.5 &&
            iso.gy >= bounds.minGy - 0.5 &&
            iso.gy <= bounds.maxGy + 0.5
          ) {
            if (global.TownEngine.player) {
              global.TownEngine.player.waypoints = [];
            }
            requestExitBuilding({
              outdoorTarget: {
                gx: clamp(iso.gx, bounds.minGx, bounds.maxGx),
                gy: clamp(iso.gy, bounds.minGy, bounds.maxGy),
              },
            });
          }
          return;
        }

        // Trường hợp D: Đang ở ngoài phố và click bình thường -> hủy pending vào tòa cũ
        roam.pendingEnterBuilding = null;
      });
    }
  }

  // ==========================================================================
  // 11. VÒNG CẬP NHẬT CHÍNH (ĐỒNG BỘ THEO FRAME CỦA TownEngine)
  // ==========================================================================
  function stepFrame() {
    const now = performance.now();
    if (!roam.lastTs) roam.lastTs = now;
    const dt = Math.min(0.05, Math.max(0, (now - roam.lastTs) / 1000));
    roam.lastTs = now;
    if (dt <= 0) return;

    roam.animTime += dt;

    // Đảm bảo vùng đi bộ 0..51 luôn thông suốt
    if ((global.BUILDING_CONFIG?.iso?.mapCols || 0) < UNIFIED_MAP_COLS) {
      syncUnifiedWalkableZone();
    }

    // Cập nhật hiệu ứng click ripple indoor
    for (let i = roam.indoorRipples.length - 1; i >= 0; i -= 1) {
      roam.indoorRipples[i].life -= dt;
      if (roam.indoorRipples[i].life <= 0) {
        roam.indoorRipples.splice(i, 1);
      }
    }

    if (roam.mode === 'indoor') {
      updateIndoorState(dt);
    } else {
      updateOutdoorWatch(dt);
    }
  }

  // ==========================================================================
  // 12. KHỞI TẠO AN TOÀN & ĐĂNG KÝ VÀO window.TownEngine
  // ==========================================================================
  function registerIntoEngine() {
    if (roam.registered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerDrawables !== 'function') return false;

    syncUnifiedWalkableZone();
    engine.registerDrawables(collectRoamDrawables);
    bindInputHandlers();
    ensureIndoorHud();

    roam.registered = true;
    roam.initialized = true;
    return true;
  }

  function bootstrap() {
    syncUnifiedWalkableZone();
    if (registerIntoEngine()) return;

    let tries = 0;
    const timer = global.setInterval(() => {
      tries += 1;
      syncUnifiedWalkableZone();
      if (registerIntoEngine() || tries >= 100) {
        global.clearInterval(timer);
      }
    }, 100);
  }

  // ==========================================================================
  // 13. XUẤT GLOBAL API: window.LandlordRoam
  // ==========================================================================
  const LandlordRoam = {
    isIndoor: () => roam.mode === 'indoor',
    getState: () => ({
      mode: roam.mode,
      buildingId: roam.buildingId,
      floor: roam.floor,
      visualFloor: +roam.visualFloor.toFixed(2),
      roomCode: roam.currentRoomCode,
      zoneName: roam.currentZoneText,
      action: roam.action,
      x: Math.round(roam.x),
      y: Math.round(roam.y),
    }),
    syncWalkableArea: syncUnifiedWalkableZone,
    enterBuilding: (buildingId, targetFloor = 0, targetWorldX = null) =>
      enterOrRouteToBuilding(buildingId, targetFloor, targetWorldX),
    exitBuilding: (outdoorTargetIso = null) =>
      requestExitBuilding({ outdoorTarget: outdoorTargetIso }),
    goToFloor: (floor, targetWorldX = null) => {
      if (roam.mode !== 'indoor') return false;
      roam.exitAfterArriveT0 = false;
      navigateIndoorTo(floor, targetWorldX);
      return true;
    },
    goToUnit: (buildingId, unitIdOrRoomCode) => {
      const b = getBuildingById(buildingId);
      if (!b || !b.unlocked) return false;
      const m = getBuildingMetrics(b);
      if (!m) return false;
      const bounds = global.HighriseRender?.getBuildingBounds?.(b.id);
      const unitRect = (bounds?.unitRects || []).find(
        (u) => u.unitId === unitIdOrRoomCode || u.roomCode === unitIdOrRoomCode
      );
      if (unitRect) {
        return enterOrRouteToBuilding(b.id, unitRect.floor, unitRect.x + unitRect.w * 0.5);
      }
      const unitObj = (b.units || []).find(
        (u) => u.unitId === unitIdOrRoomCode || u.roomCode === unitIdOrRoomCode
      );
      return enterOrRouteToBuilding(b.id, unitObj?.floor || 1, m.cx);
    },
    walkToIso: (gx, gy) => {
      const bounds = syncUnifiedWalkableZone();
      const safe = {
        gx: clamp(Number(gx) || 0, bounds.minGx, bounds.maxGx),
        gy: clamp(Number(gy) || 0, bounds.minGy, bounds.maxGy),
      };
      if (roam.mode === 'indoor') {
        return requestExitBuilding({ outdoorTarget: safe });
      }
      roam.pendingEnterBuilding = null;
      global.BuildingEngine?.sendLandlordToIso?.(safe.gx, safe.gy);
      return true;
    },
  };

  global.LandlordRoam = LandlordRoam;

  syncUnifiedWalkableZone();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
