/**
 * ============================================================================
 * COZY APARTMENT — BỘ VẼ CHUNG CƯ CAO TẦNG ISOMETRIC 2.5D MẶT CẮT CHỮ V
 * File: highrise-render.js (Độc lập — không sửa highrise-core.js / building.js)
 * ============================================================================
 *  - Giữ nguyên nền cỏ liền mạch, đại lộ nhựa, vỉa hè, camera.zoom, phím mũi
 *    tên, vùng đi bộ của landlord-roam.js và dữ liệu localStorage.
 *  - Chuyển toàn bộ 3 tòa cao tầng & 3 tiện ích chân tòa nhà (Quán Ăn, Siêu
 *    Thị, Phòng Gym) sang chuẩn Isometric 2.5D khớp song song mép đường nhựa
 *    trong building.js (tileW: 92, tileH: 46, độ dốc ±0.5).
 *  - Kiến trúc mặt cắt chữ V kiểu Happy Citizens: sàn hình thoi xếp chồng,
 *    2 tường sau khép góc chữ V (trái sáng, phải tối hơn 12%), 4 cột trụ dọc
 *    màu xanh xám/kem ở 4 góc, mặt trước mở thoáng, mái bằng hình thoi có gờ
 *    nổi/ống thông gió/bồn cây, bệ móng + bậc tam cấp + hàng rào bụi cây xanh.
 *  - Chừa cổng window.HighriseInteriorArt.drawFloor(ctx, floorCorners,
 *    floorData, lightPhase) để tách file nội thất cho nhẹ.
 *
 * Xuất ra global: window.HighriseRender
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ MỸ THUẬT COZY CEL-SHADED & THAM SỐ ISOMETRIC ĐỒNG BỘ
  // ==========================================================================
  const ART = {
    outline: '#4A352C',
    outlineOuter: 2.0,
    outlineInner: 1.3,
    outlineWidth: 2.0,
    shadow: 'rgba(48, 42, 68, 0.22)',
    shadowSoft: 'rgba(48, 42, 68, 0.13)',
    creamBg: '#FFFDF9',
    woodLight: '#E8CAA1',
    woodMid: '#D4AC7D',
    woodDark: '#B38659',
    lobbyTileA: '#F7EFE0',
    lobbyTileB: '#EADCC5',
    glassDay: 'rgba(202, 232, 246, 0.52)',
    glassNight: 'rgba(255, 232, 162, 0.62)',
    glassShine: 'rgba(255, 255, 255, 0.60)',
    hedgeTop: '#76B76A',
    hedgeBody: '#558E4C',
    hedgeShade: '#45763E',
  };

  // Vùng mở rộng liền mạch từ khu phố cũ (gx: 0..22) sang Đại Lộ Cao Tầng (gx: 0..51)
  const OLD_MAP_COLS = 22;
  const EXTENDED_MAP_COLS = 51;
  const DEFAULT_MAP_ROWS = 17;

  const DEFAULT_TOWN_PALETTE = {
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
    outline: '#4A352C',
    shadow: 'rgba(48, 42, 68, 0.22)',
    sakuraBody: '#F2A8B8',
    sakuraHighlight: '#FAD0D9',
    sakuraShade: '#DF8EA1',
  };

  const DEFAULT_ROADS = {
    mainY1: 7.2,
    mainY2: 9.0,
    sidewalkNorthY1: 6.32,
    sidewalkNorthY2: 7.2,
    sidewalkSouthY1: 9.0,
    sidewalkSouthY2: 9.88,
  };

  function getTownPalette() {
    return global.BUILDING_CONFIG?.palette || DEFAULT_TOWN_PALETTE;
  }

  function getTownRoads() {
    return global.BUILDING_CONFIG?.roads || DEFAULT_ROADS;
  }

  function getIsoMetrics() {
    const iso = global.BUILDING_CONFIG?.iso;
    const tileW = Number(iso?.tileW) || 92;
    const tileH = Number(iso?.tileH) || 46;
    const mapCols = Math.max(Number(iso?.mapCols) || OLD_MAP_COLS, EXTENDED_MAP_COLS);
    const mapRows = Number(iso?.mapRows) || DEFAULT_MAP_ROWS;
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

  // Bố cục 3 tòa cao tầng chuẩn Isometric 2.5D dọc mặt tiền phía Bắc Đại Lộ
  const BUILDING_LAYOUTS = {
    mini_nang_mai: {
      isoGx: 27.4,
      isoGy: 3.85,
      plaza: { gx: 25.3, gy: 2.0, w: 4.3, d: 4.42 },
      footprint: { gx: 26.15, gy: 2.95, w: 2.5, d: 2.05 },
      cx: 1083.3,
      baseY: 718.8,
      bodyW: 210,
      floorH: 74,
      lobbyH: 80,
      plinthH: 12,
      slabThick: 7,
      pillarSize: 0.17,
      coreType: 'stairs',
      shellColors: {
        wallLeft: '#FAF0DE',
        wallRight: '#DCD3C3', // Tối hơn 12%
        wainscotLeft: '#ECDAC0',
        wainscotRight: '#CFC0A9',
        slabTop: '#F4E7D2',
        slabLeft: '#DFCBB0',
        slabRight: '#C4B199',
        pillarTop: '#F6F4EE',
        pillarLeft: '#D6DFE4',
        pillarRight: '#BCC8D0',
        plinthTop: '#EFE6D8',
        plinthLeft: '#D4C8B8',
        plinthRight: '#BCB0A0',
        roofTop: '#F3E7D4',
        parapet: '#E7A396',
        parapetShade: '#CC8B7F',
        accent: '#A8C69F',
        awningA: '#E7A396',
        awningB: '#FFFDF9',
      },
    },
    couple_hoa_giay: {
      isoGx: 35.6,
      isoGy: 3.8,
      plaza: { gx: 33.4, gy: 1.75, w: 4.5, d: 4.67 },
      footprint: { gx: 34.2, gy: 2.8, w: 2.8, d: 2.2 },
      cx: 1462.8,
      baseY: 906.2,
      bodyW: 230,
      floorH: 78,
      lobbyH: 84,
      plinthH: 13,
      slabThick: 7,
      pillarSize: 0.18,
      coreType: 'elevator',
      shellColors: {
        wallLeft: '#FBECEB',
        wallRight: '#DDD0CF', // Tối hơn 12%
        wainscotLeft: '#EED6D4',
        wainscotRight: '#D2BCBA',
        slabTop: '#F5E5E3',
        slabLeft: '#DFC7C4',
        slabRight: '#C4AEAB',
        pillarTop: '#F7F4F1',
        pillarLeft: '#D4DCE3',
        pillarRight: '#BAC4CD',
        plinthTop: '#EFE5E0',
        plinthLeft: '#D4C6C0',
        plinthRight: '#BCAEAA',
        roofTop: '#F6E8E7',
        parapet: '#D88B9D',
        parapetShade: '#BE7586',
        accent: '#9EC5A8',
        awningA: '#D88B9D',
        awningB: '#FFFDF9',
      },
    },
    ritzy_beverly: {
      isoGx: 44.8,
      isoGy: 3.55,
      plaza: { gx: 42.1, gy: 1.05, w: 5.5, d: 5.37 },
      footprint: { gx: 43.15, gy: 2.55, w: 3.25, d: 2.4 },
      cx: 1897.5,
      baseY: 1112.0,
      bodyW: 260,
      floorH: 84,
      lobbyH: 90,
      plinthH: 14,
      slabThick: 8,
      pillarSize: 0.19,
      coreType: 'elevator',
      shellColors: {
        wallLeft: '#EEF4F8',
        wallRight: '#D1D7DA', // Tối hơn 12%
        wainscotLeft: '#DCE6EE',
        wainscotRight: '#C2CBD2',
        slabTop: '#E7EFF4',
        slabLeft: '#CDD9E3',
        slabRight: '#B4C1CC',
        pillarTop: '#F5F7F9',
        pillarLeft: '#C8D7E2',
        pillarRight: '#AEBECB',
        plinthTop: '#EAE8E0',
        plinthLeft: '#CECBC1',
        plinthRight: '#B6B3A9',
        roofTop: '#F1EFE6',
        parapet: '#7E9BB5',
        parapetShade: '#69849C',
        accent: '#E4BD79',
        awningA: '#7E9BB5',
        awningB: '#FAF4E6',
      },
    },
  };

  // 3 tiện ích chân tòa nhà chuẩn Isometric 2.5D trên dải vỉa hè phía Nam đại lộ
  const AMENITY_LAYOUTS = {
    restaurant: {
      isoGx: 27.4,
      isoGy: 11.4,
      plaza: { gx: 25.8, gy: 9.8, w: 3.2, d: 2.75 },
      footprint: { gx: 26.35, gy: 10.35, w: 2.05, d: 1.65 },
    },
    supermarket: {
      isoGx: 35.6,
      isoGy: 11.4,
      plaza: { gx: 34.0, gy: 9.8, w: 3.2, d: 2.75 },
      footprint: { gx: 34.55, gy: 10.35, w: 2.05, d: 1.65 },
    },
    gym: {
      isoGx: 44.8,
      isoGy: 11.4,
      plaza: { gx: 43.2, gy: 9.8, w: 3.2, d: 2.75 },
      footprint: { gx: 43.75, gy: 10.35, w: 2.05, d: 1.65 },
    },
  };

  // Cảnh quan đồng bộ Đại Lộ Cao Tầng
  const BOULEVARD_PROPS = {
    crosswalks: [22.5, 27.1, 35.3, 44.5],
    streetLamps: [
      { gx: 24.0, gy: 6.68, flip: false },
      { gx: 31.1, gy: 6.68, flip: true },
      { gx: 39.7, gy: 6.68, flip: false },
      { gx: 48.8, gy: 6.68, flip: true },
      { gx: 24.1, gy: 9.54, flip: false },
      { gx: 31.3, gy: 9.54, flip: true },
      { gx: 39.9, gy: 9.54, flip: false },
      { gx: 48.8, gy: 9.54, flip: true },
    ],
    stoneBenches: [
      { gx: 24.6, gy: 6.52, dir: 'h' },
      { gx: 31.7, gy: 6.52, dir: 'h' },
      { gx: 40.3, gy: 6.52, dir: 'h' },
      { gx: 49.4, gy: 6.52, dir: 'h' },
      { gx: 24.8, gy: 9.60, dir: 'h' },
      { gx: 31.9, gy: 9.60, dir: 'h' },
      { gx: 40.5, gy: 9.60, dir: 'h' },
      { gx: 48.2, gy: 9.60, dir: 'h' },
    ],
    trees: [
      { kind: 'cypress', gx: 22.8, gy: 1.8, size: 1.00 },
      { kind: 'sakura',  gx: 23.4, gy: 3.6, size: 1.02 },
      { kind: 'round',   gx: 24.3, gy: 5.45, size: 0.94 },
      { kind: 'cypress', gx: 32.1, gy: 1.65, size: 1.00 },
      { kind: 'sakura',  gx: 31.4, gy: 3.3, size: 1.04 },
      { kind: 'round',   gx: 30.6, gy: 5.45, size: 0.94 },
      { kind: 'cypress', gx: 40.7, gy: 1.55, size: 1.02 },
      { kind: 'sakura',  gx: 39.8, gy: 3.1, size: 1.05 },
      { kind: 'round',   gx: 38.9, gy: 5.45, size: 0.95 },
      { kind: 'cypress', gx: 49.4, gy: 1.65, size: 1.02 },
      { kind: 'sakura',  gx: 49.0, gy: 3.45, size: 1.05 },
      { kind: 'round',   gx: 48.6, gy: 5.5, size: 0.96 },
      { kind: 'round',   gx: 23.5, gy: 11.4, size: 0.98 },
      { kind: 'sakura',  gx: 24.2, gy: 13.8, size: 1.02 },
      { kind: 'cypress', gx: 28.4, gy: 14.5, size: 0.98 },
      { kind: 'sakura',  gx: 31.5, gy: 11.6, size: 1.04 },
      { kind: 'round',   gx: 32.4, gy: 14.2, size: 0.98 },
      { kind: 'cypress', gx: 36.2, gy: 14.6, size: 0.98 },
      { kind: 'round',   gx: 40.2, gy: 11.6, size: 1.00 },
      { kind: 'sakura',  gx: 41.2, gy: 14.2, size: 1.04 },
      { kind: 'cypress', gx: 45.4, gy: 14.6, size: 0.98 },
      { kind: 'sakura',  gx: 48.6, gy: 11.8, size: 1.04 },
      { kind: 'round',   gx: 49.2, gy: 14.4, size: 1.00 },
    ],
    flowerBeds: [
      { gx: 23.6, gy: 5.95, c1: '#FFFDF9', c2: '#F6B4C4' },
      { gx: 31.3, gy: 5.95, c1: '#F9E48E', c2: '#FFFDF9' },
      { gx: 39.8, gy: 5.95, c1: '#F6B4C4', c2: '#FFFDF9' },
      { gx: 48.2, gy: 5.95, c1: '#FFFDF9', c2: '#F9E48E' },
      { gx: 24.4, gy: 10.22, c1: '#F6B4C4', c2: '#F9E48E' },
      { gx: 31.6, gy: 10.22, c1: '#FFFDF9', c2: '#F6B4C4' },
      { gx: 40.2, gy: 10.22, c1: '#F9E48E', c2: '#FFFDF9' },
      { gx: 48.4, gy: 10.22, c1: '#F6B4C4', c2: '#FFFDF9' },
    ],
    wildflowers: [
      { gx: 22.8, gy: 4.7 },  { gx: 30.8, gy: 2.2 },  { gx: 32.5, gy: 4.5 },
      { gx: 39.2, gy: 2.0 },  { gx: 41.1, gy: 4.2 },  { gx: 48.8, gy: 4.6 },
      { gx: 22.9, gy: 13.0 }, { gx: 26.2, gy: 14.6 }, { gx: 30.6, gy: 13.4 },
      { gx: 34.4, gy: 14.9 }, { gx: 38.8, gy: 13.2 }, { gx: 43.0, gy: 14.7 },
      { gx: 47.4, gy: 13.8 }, { gx: 49.6, gy: 12.6 },
    ],
  };

  const state = {
    registered: false,
    mapExpanded: false,
    restoredLandlordPos: false,
    showAmenityPavilions: true,
    hoveredBuildingId: null,
    boundsCache: new Map(),
    elevators: {
      couple_hoa_giay: { currentFloor: 0, targetFloor: 2, pauseTimer: 1.2, speed: 0.72, direction: 1 },
      ritzy_beverly: { currentFloor: 1, targetFloor: 4, pauseTimer: 0.6, speed: 0.85, direction: 1 },
    },
    lastAnimTs: 0,
    animTime: 0,
  };

  function syncLayoutWorldCoords() {
    Object.values(BUILDING_LAYOUTS).forEach((lay) => {
      const fp = lay.footprint;
      if (fp) {
        const frontCenter = isoToWorld(fp.gx + fp.w * 0.5, fp.gy + fp.d);
        const center = isoToWorld(fp.gx + fp.w * 0.5, fp.gy + fp.d * 0.5);
        lay.cx = Math.round(center.x * 10) / 10;
        lay.baseY = Math.round(frontCenter.y * 10) / 10;
        lay.bodyW = Math.round((fp.w + fp.d) * getIsoMetrics().halfW);
      } else if (Number.isFinite(lay.isoGx) && Number.isFinite(lay.isoGy)) {
        const pt = isoToWorld(lay.isoGx, lay.isoGy);
        lay.cx = Math.round(pt.x * 10) / 10;
        lay.baseY = Math.round(pt.y * 10) / 10;
      }
    });
  }

  // ==========================================================================
  // 2. MỞ RỘNG VÙNG DI CHUYỂN (WALKABLE AREA) & ĐỒNG BỘ BẢN ĐỒ VỚI TownEngine
  // ==========================================================================
  function expandUnifiedTownWalkableArea() {
    const cfg = global.BUILDING_CONFIG;
    if (!cfg || !cfg.iso) return false;

    if (cfg.iso.mapCols < EXTENDED_MAP_COLS) {
      cfg.iso.mapCols = EXTENDED_MAP_COLS;
    }
    state.mapExpanded = true;

    const mapRows = Number(cfg.iso.mapRows) || DEFAULT_MAP_ROWS;
    const walkableBounds = {
      minGx: 0.35,
      maxGx: cfg.iso.mapCols - 0.35,
      minGy: 0.35,
      maxGy: mapRows - 0.35,
      oldTownMaxGx: OLD_MAP_COLS,
      extendedMapCols: cfg.iso.mapCols,
      extendedMapRows: mapRows,
    };

    if (global.TownEngine) {
      global.TownEngine.walkableBounds = walkableBounds;
    }

    // Chỉ đọc vị trí Chủ nhà từ localStorage để khôi phục nếu building.js tạm kẹp về gx <= 21.5
    if (!state.restoredLandlordPos && global.TownEngine?.player && cfg.storageKey) {
      state.restoredLandlordPos = true;
      try {
        const raw = global.localStorage?.getItem(cfg.storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          const savedGx = Number(parsed?.townState?.landlord?.gx);
          const savedGy = Number(parsed?.townState?.landlord?.gy);
          if (
            Number.isFinite(savedGx) &&
            savedGx > OLD_MAP_COLS - 0.5 &&
            savedGx <= cfg.iso.mapCols - 0.45
          ) {
            const p = global.TownEngine.player;
            p.gx = clamp(savedGx, 0.45, cfg.iso.mapCols - 0.45);
            if (Number.isFinite(savedGy)) {
              p.gy = clamp(savedGy, 0.45, mapRows - 0.45);
            }
            const wp = isoToWorld(p.gx, p.gy);
            p.x = wp.x;
            p.y = wp.y;
          }
        }
      } catch {
        /* Giữ nguyên vị trí hiện tại nếu không đọc được storage */
      }
    }

    syncLayoutWorldCoords();
    return true;
  }

  // ==========================================================================
  // 3. TIỆN ÍCH HÌNH HỌC & VẼ COZY CEL-SHADED ISOMETRIC 2.5D
  // ==========================================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function shadeHex(hex, factor = 0.88) {
    if (typeof hex !== 'string' || !hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) {
      return hex;
    }
    let full = hex.slice(1);
    if (full.length === 3) {
      full = full[0] + full[0] + full[1] + full[1] + full[2] + full[2];
    }
    const r = clamp(Math.round(parseInt(full.slice(0, 2), 16) * factor), 0, 255);
    const g = clamp(Math.round(parseInt(full.slice(2, 4), 16) * factor), 0, 255);
    const b = clamp(Math.round(parseInt(full.slice(4, 6), 16) * factor), 0, 255);
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  function setOutline(ctx, width = ART.outlineOuter, color = ART.outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function fillPoly(ctx, pts, fill, strokeW = ART.outlineInner, outlineCol = ART.outline) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setOutline(ctx, strokeW, outlineCol);
      ctx.stroke();
    }
  }

  function fillPill(ctx, x, y, w, h, fill, strokeW = ART.outlineInner, radius = 8) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, radius);
    } else {
      ctx.rect(x, y, w, h);
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setOutline(ctx, strokeW);
      ctx.stroke();
    }
  }

  function isoPt(gx, gy, elev = 0) {
    const p = isoToWorld(gx, gy);
    return { x: p.x, y: p.y - elev };
  }

  function getDiamondCorners(gx, gy, w, d, elev = 0) {
    const top = isoPt(gx, gy, elev);             // N (góc sau)
    const right = isoPt(gx + w, gy, elev);       // E (góc phải)
    const bottom = isoPt(gx + w, gy + d, elev);  // S (góc trước)
    const left = isoPt(gx, gy + d, elev);        // W (góc trái)
    const center = isoPt(gx + w * 0.5, gy + d * 0.5, elev);
    return {
      top,
      right,
      bottom,
      left,
      center,
      elev,
      gx,
      gy,
      w,
      d,
      isoToFloorWorld: (u, v, z = 0) => isoPt(gx + u * w, gy + v * d, elev + z),
    };
  }

  function drawIsoQuad(ctx, gx, gy, w, d, fill, strokeW = 0, elev = 0) {
    const c = getDiamondCorners(gx, gy, w, d, elev);
    fillPoly(
      ctx,
      [
        [c.top.x, c.top.y],
        [c.right.x, c.right.y],
        [c.bottom.x, c.bottom.y],
        [c.left.x, c.left.y],
      ],
      fill,
      strokeW,
      ART.outline
    );
  }

  function drawIsoWall(ctx, gx1, gy1, gx2, gy2, h, fill, strokeW = ART.outlineInner, baseElev = 0) {
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    fillPoly(
      ctx,
      [
        [a.x, a.y - baseElev - h],
        [b.x, b.y - baseElev - h],
        [b.x, b.y - baseElev],
        [a.x, a.y - baseElev],
      ],
      fill,
      strokeW,
      ART.outline
    );
  }

  function drawIsoBox(ctx, gx, gy, w, d, h, colors, strokeW = ART.outlineInner, baseElev = 0, outerW = 0) {
    const t0 = isoToWorld(gx, gy);
    const t1 = isoToWorld(gx + w, gy);
    const t2 = isoToWorld(gx + w, gy + d);
    const t3 = isoToWorld(gx, gy + d);

    const top = [
      [t0.x, t0.y - baseElev - h],
      [t1.x, t1.y - baseElev - h],
      [t2.x, t2.y - baseElev - h],
      [t3.x, t3.y - baseElev - h],
    ];
    const leftFace = [
      [t3.x, t3.y - baseElev - h],
      [t2.x, t2.y - baseElev - h],
      [t2.x, t2.y - baseElev],
      [t3.x, t3.y - baseElev],
    ];
    const rightFace = [
      [t2.x, t2.y - baseElev - h],
      [t1.x, t1.y - baseElev - h],
      [t1.x, t1.y - baseElev],
      [t2.x, t2.y - baseElev],
    ];

    fillPoly(ctx, leftFace, colors.left, strokeW, ART.outline);
    fillPoly(ctx, rightFace, colors.right, strokeW, ART.outline);
    fillPoly(ctx, top, colors.top, strokeW, ART.outline);

    // Viền ngoài silhouette 2px sắc nét kiểu Cel-Shaded nếu yêu cầu
    if (outerW > 0) {
      fillPoly(
        ctx,
        [
          [t0.x, t0.y - baseElev - h],
          [t1.x, t1.y - baseElev - h],
          [t1.x, t1.y - baseElev],
          [t2.x, t2.y - baseElev],
          [t3.x, t3.y - baseElev],
          [t3.x, t3.y - baseElev - h],
        ],
        null,
        outerW,
        ART.outline
      );
    }
  }

  function drawIsoWalkwayStrip(ctx, gx, gy, w, d) {
    const P = getTownPalette();
    drawIsoQuad(ctx, gx, gy, w, d, P.walkwayBorder, 0);
    const pad = 0.08;
    if (w > pad * 2 && d > pad * 2) {
      drawIsoQuad(ctx, gx + pad, gy + pad, w - pad * 2, d - pad * 2, P.walkway, 0);
    }
  }

  function drawSoftShadow(ctx, cx, cy, rx, ry, color = ART.shadow) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function pointInPoly(px, py, poly) {
    if (!poly || poly.length < 3) return false;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const yi = poly[i].y;
      const xj = poly[j].x;
      const yj = poly[j].y;
      const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  // Hàng rào bụi cây xanh cắt tỉa bo gọn quanh chân tòa nhà
  function drawTrimmedIsoHedge(ctx, gx1, gy1, gx2, gy2) {
    const dist = Math.hypot(gx2 - gx1, gy2 - gy1);
    const steps = Math.max(2, Math.round(dist * 3.2));
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      pts.push(isoToWorld(gx1 + (gx2 - gx1) * t, gy1 + (gy2 - gy1) * t));
    }

    for (let i = 0; i < pts.length; i += 1) {
      drawSoftShadow(ctx, pts[i].x + 2, pts[i].y + 3, 10.5, 5.2, ART.shadow);
    }

    ctx.save();
    // Lớp tán tối bên dưới + viền ngoài 2px
    setOutline(ctx, ART.outlineOuter, ART.outline);
    for (let i = 0; i < pts.length; i += 1) {
      ctx.fillStyle = ART.hedgeBody;
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y - 6.2, 8.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Lớp tán sáng trên đỉnh cắt tỉa mềm mại
    for (let i = 0; i < pts.length; i += 1) {
      ctx.fillStyle = ART.hedgeTop;
      ctx.beginPath();
      ctx.arc(pts[i].x - 1.2, pts[i].y - 8.6, 6.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Điểm hoa nhỏ pastel rải nhẹ
    for (let i = 1; i < pts.length; i += 2) {
      ctx.fillStyle = i % 4 === 1 ? '#FFFDF9' : '#F6B4C4';
      ctx.beginPath();
      ctx.arc(pts[i].x + 2, pts[i].y - 9.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function getMasteredSrsCount() {
    if (global.SRS && typeof global.SRS.getAllWords === 'function') {
      try {
        return global.SRS.getAllWords().filter((w) => (w.reps || 0) >= 2 || (w.interval || 0) >= 2).length;
      } catch {
        return 0;
      }
    }
    if (global.BuildingEngine && typeof global.BuildingEngine.getSrsLv2Count === 'function') {
      try {
        return global.BuildingEngine.getSrsLv2Count();
      } catch {
        return 0;
      }
    }
    return 0;
  }

  function getCurrentCityLevel() {
    if (global.TOWN_STATE && Number.isFinite(global.TOWN_STATE.level)) {
      return global.TOWN_STATE.level;
    }
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      return Number(global.CozyBridge.getState().buildingLevel) || 1;
    }
    return 1;
  }

  function getBuildingsSafe() {
    if (!global.HighriseCore || typeof global.HighriseCore.getAllBuildings !== 'function') {
      return [];
    }
    try {
      return global.HighriseCore.getAllBuildings();
    } catch (err) {
      console.warn('[HighriseRender] Lỗi đọc HighriseCore.getAllBuildings:', err);
      return [];
    }
  }

  function getLayoutForBuilding(building) {
    syncLayoutWorldCoords();
    if (BUILDING_LAYOUTS[building.id]) {
      return BUILDING_LAYOUTS[building.id];
    }
    const wp = building.plot?.worldPos || isoToWorld(35.6, 3.8);
    const iso = worldToIso(wp.x, wp.y);
    const baseWall = building.palette?.facade || '#FAF0DE';
    return {
      isoGx: iso.gx,
      isoGy: iso.gy,
      plaza: { gx: iso.gx - 2.1, gy: Math.max(0.8, iso.gy - 1.8), w: 4.2, d: 4.4 },
      footprint: { gx: iso.gx - 1.35, gy: Math.max(1.2, iso.gy - 1.05), w: 2.7, d: 2.1 },
      cx: wp.x,
      baseY: wp.y + 72,
      bodyW: 225,
      floorH: 76,
      lobbyH: 82,
      plinthH: 12,
      slabThick: 7,
      pillarSize: 0.17,
      coreType: (building.currentTotalFloors || 3) >= 4 ? 'elevator' : 'stairs',
      shellColors: {
        wallLeft: baseWall,
        wallRight: shadeHex(baseWall, 0.88),
        wainscotLeft: shadeHex(baseWall, 0.93),
        wainscotRight: shadeHex(baseWall, 0.82),
        slabTop: shadeHex(baseWall, 0.96),
        slabLeft: shadeHex(baseWall, 0.88),
        slabRight: shadeHex(baseWall, 0.78),
        pillarTop: '#F6F4EE',
        pillarLeft: '#D6DFE4',
        pillarRight: '#BCC8D0',
        plinthTop: '#EFE6D8',
        plinthLeft: '#D4C8B8',
        plinthRight: '#BCB0A0',
        roofTop: '#F3E7D4',
        parapet: building.palette?.roof || '#E7A396',
        parapetShade: shadeHex(building.palette?.roof || '#E7A396', 0.88),
        accent: building.palette?.accent || '#A8C69F',
        awningA: building.palette?.roof || '#E7A396',
        awningB: '#FFFDF9',
      },
    };
  }

  function getAmenityWorldPos(amenityId, info) {
    const cfg = AMENITY_LAYOUTS[amenityId];
    if (cfg) {
      const pt = isoToWorld(cfg.isoGx, cfg.isoGy);
      return {
        x: pt.x,
        y: pt.y,
        isoGx: cfg.isoGx,
        isoGy: cfg.isoGy,
        plaza: cfg.plaza,
        footprint: cfg.footprint,
      };
    }
    const wp = info?.worldPos || isoToWorld(35.6, 11.4);
    const iso = worldToIso(wp.x, wp.y);
    return {
      x: wp.x,
      y: wp.y,
      isoGx: iso.gx,
      isoGy: iso.gy,
      plaza: null,
      footprint: { gx: iso.gx - 1.0, gy: iso.gy - 0.8, w: 2.0, d: 1.6 },
    };
  }

  function updateAnimClock() {
    const now = performance.now();
    if (!state.lastAnimTs) state.lastAnimTs = now;
    const dt = Math.min(0.05, Math.max(0, (now - state.lastAnimTs) / 1000));
    state.lastAnimTs = now;
    state.animTime += dt;

    getBuildingsSafe().forEach((b) => {
      const layout = getLayoutForBuilding(b);
      if (layout.coreType !== 'elevator' || !b.unlocked) return;

      if (!state.elevators[b.id]) {
        state.elevators[b.id] = {
          currentFloor: 0,
          targetFloor: Math.max(1, (b.currentTotalFloors || 4) - 1),
          pauseTimer: 1.0,
          speed: 0.78,
          direction: 1,
        };
      }
      const ev = state.elevators[b.id];
      const maxFloor = Math.max(1, (b.currentTotalFloors || 4) - 1);
      ev.currentFloor = clamp(ev.currentFloor, 0, maxFloor);
      ev.targetFloor = clamp(ev.targetFloor, 0, maxFloor);

      if (ev.pauseTimer > 0) {
        ev.pauseTimer -= dt;
        return;
      }

      const diff = ev.targetFloor - ev.currentFloor;
      if (Math.abs(diff) <= 0.02) {
        ev.currentFloor = ev.targetFloor;
        ev.pauseTimer = 1.6 + (b.tier || 1) * 0.45;
        let next = ev.targetFloor + ev.direction;
        if (next > maxFloor) {
          ev.direction = -1;
          next = maxFloor - 1;
        } else if (next < 0) {
          ev.direction = 1;
          next = 1;
        }
        ev.targetFloor = clamp(next, 0, maxFloor);
      } else {
        const dir = Math.sign(diff);
        ev.direction = dir;
        const step = ev.speed * dt;
        ev.currentFloor = Math.abs(diff) <= step ? ev.targetFloor : ev.currentFloor + dir * step;
      }
    });
  }

  // ==========================================================================
  // 4. NỀN ĐẤT CỎ ISOMETRIC LIỀN MẠCH, ĐƯỜNG NHỰA, VỈA HÈ & QUẢNG TRƯỜNG T0
  // ==========================================================================
  function drawHighriseDistrictGround(ctx, buildings, lightPhase) {
    const P = getTownPalette();
    const R = getTownRoads();
    const M = getIsoMetrics();
    const maxCols = M.mapCols;
    const maxRows = M.mapRows;

    ctx.save();

    if (!state.mapExpanded) {
      drawIsoBox(ctx, OLD_MAP_COLS - 0.05, 0, maxCols - OLD_MAP_COLS + 0.05, maxRows, 26, {
        top: P.grass,
        left: '#CBB89D',
        right: '#B19D83',
      }, 2.0, -26);
      drawIsoWalkwayStrip(ctx, OLD_MAP_COLS - 0.1, R.sidewalkNorthY1, maxCols - OLD_MAP_COLS + 0.1, R.sidewalkNorthY2 - R.sidewalkNorthY1);
      drawIsoWalkwayStrip(ctx, OLD_MAP_COLS - 0.1, R.sidewalkSouthY1, maxCols - OLD_MAP_COLS + 0.1, R.sidewalkSouthY2 - R.sidewalkSouthY1);
      drawIsoQuad(ctx, OLD_MAP_COLS - 0.1, R.mainY1, maxCols - OLD_MAP_COLS + 0.1, R.mainY2 - R.mainY1, P.road, 0);
      drawIsoQuad(ctx, OLD_MAP_COLS - 0.1, R.mainY1, maxCols - OLD_MAP_COLS + 0.1, 0.16, P.roadShade, 0);
      const curbCols = { top: P.curbTop, left: P.curbFront, right: P.curbSide };
      drawIsoBox(ctx, OLD_MAP_COLS - 0.05, R.mainY1 - 0.16, maxCols - OLD_MAP_COLS + 0.05, 0.16, 4.2, curbCols, 0.9);
      drawIsoBox(ctx, OLD_MAP_COLS - 0.05, R.mainY2, maxCols - OLD_MAP_COLS + 0.05, 0.16, 4.2, curbCols, 0.9);
    }

    // Mảng thảm cỏ sáng pastel nối liền từ rìa Đông khu phố cũ
    const lawnStartX = 21.25;
    const lawnWidth = maxCols - 0.65 - lawnStartX;
    drawIsoQuad(ctx, lawnStartX, 0.65, lawnWidth, 5.45, P.grassLight, 0);
    drawIsoQuad(ctx, lawnStartX, 10.05, lawnWidth, 5.75, P.grassLight, 0);
    drawIsoQuad(ctx, lawnStartX + 0.35, 1.05, lawnWidth - 0.7, 0.70, 'rgba(154, 197, 126, 0.35)', 0);
    drawIsoQuad(ctx, lawnStartX + 0.35, 14.95, lawnWidth - 0.7, 0.65, 'rgba(154, 197, 126, 0.35)', 0);

    // Đường ron gạch vỉa hè dọc tuyến phố mới
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 166, 128, 0.42)';
    ctx.lineWidth = 1.05;
    for (let gx = 21.8; gx < maxCols - 0.4; gx += 0.75) {
      const nA = isoToWorld(gx, R.sidewalkNorthY1 + 0.08);
      const nB = isoToWorld(gx, R.sidewalkNorthY2 - 0.14);
      ctx.beginPath();
      ctx.moveTo(nA.x, nA.y);
      ctx.lineTo(nB.x, nB.y);
      ctx.stroke();

      const sA = isoToWorld(gx, R.sidewalkSouthY1 + 0.14);
      const sB = isoToWorld(gx, R.sidewalkSouthY2 - 0.08);
      ctx.beginPath();
      ctx.moveTo(sA.x, sA.y);
      ctx.lineTo(sB.x, sB.y);
      ctx.stroke();
    }
    ctx.restore();

    // Vạch qua đường zebra nối sảnh T0 sang khu tiện ích
    BOULEVARD_PROPS.crosswalks.forEach((cwGx) => {
      for (let i = 0; i < 4; i += 1) {
        drawIsoQuad(ctx, cwGx, R.mainY1 + 0.22 + i * 0.42, 0.56, 0.22, P.roadMark, 0);
      }
    });

    // Quảng trường gạch T0 & lối đi bộ nối thẳng từ bậc tam cấp ra vỉa hè Bắc
    buildings.forEach((b) => {
      const lay = getLayoutForBuilding(b);
      if (lay.plaza) {
        drawTiledIsoPlaza(ctx, lay.plaza.gx, lay.plaza.gy, lay.plaza.w, lay.plaza.d, b.unlocked);
      }
      const fp = lay.footprint;
      const doorGx = fp ? fp.gx + fp.w * 0.5 : lay.isoGx;
      const doorGy = fp ? fp.gy + fp.d : lay.isoGy;
      drawIsoWalkwayStrip(ctx, doorGx - 0.65, doorGy - 0.05, 1.3, R.sidewalkNorthY1 - doorGy + 0.18);

      if (b.unlocked && b.lobby?.activeAmenities?.length) {
        const pStart = isoToWorld(doorGx, doorGy + 0.25);
        const pEnd = isoToWorld(doorGx, R.sidewalkNorthY1 + 0.42);
        ctx.save();
        ctx.strokeStyle =
          lightPhase.nightAlpha > 0.3
            ? 'rgba(255, 232, 152, 0.65)'
            : 'rgba(130, 178, 122, 0.65)';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([5, 6]);
        ctx.lineDashOffset = -state.animTime * 16;
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pEnd.x, pEnd.y);
        ctx.stroke();
        ctx.restore();
      }
    });

    // Sân gạch & lối đi cho 3 tiện ích chân tòa nhà phía Nam đại lộ
    if (state.showAmenityPavilions) {
      ['restaurant', 'supermarket', 'gym'].forEach((aid) => {
        const cfg = AMENITY_LAYOUTS[aid];
        if (!cfg?.plaza) return;
        drawTiledIsoPlaza(ctx, cfg.plaza.gx, cfg.plaza.gy, cfg.plaza.w, cfg.plaza.d, true);
        drawIsoWalkwayStrip(ctx, cfg.isoGx - 0.6, R.sidewalkSouthY2 - 0.14, 1.2, cfg.footprint.gy - R.sidewalkSouthY2 + 0.28);
      });
    }

    // Cụm hoa dại pastel rải tự nhiên trên thảm cỏ
    BOULEVARD_PROPS.wildflowers.forEach((wf) => {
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
    });

    ctx.restore();
  }

  function drawTiledIsoPlaza(ctx, gx, gy, w, d, isUnlocked) {
    const P = getTownPalette();
    drawIsoQuad(ctx, gx, gy, w, d, isUnlocked ? P.walkwayBorder : '#D9CEB8', 0);
    const pad = 0.1;
    drawIsoQuad(ctx, gx + pad, gy + pad, w - pad * 2, d - pad * 2, isUnlocked ? P.walkway : '#ECE4D2', 0);

    ctx.save();
    ctx.strokeStyle = isUnlocked ? 'rgba(186, 166, 128, 0.34)' : 'rgba(158, 144, 122, 0.25)';
    ctx.lineWidth = 0.95;
    for (let x = gx + 0.65; x < gx + w - 0.2; x += 0.65) {
      const a = isoToWorld(x, gy + pad);
      const b = isoToWorld(x, gy + d - pad);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (let y = gy + 0.65; y < gy + d - 0.2; y += 0.65) {
      const a = isoToWorld(gx + pad, y);
      const b = isoToWorld(gx + w - pad, y);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 5. CẢNH QUAN VỈA HÈ: ĐÈN ĐƯỜNG, GHẾ ĐÁ, CÂY XANH & BỒN HOA
  // ==========================================================================
  function drawBoulevardLamp(ctx, lamp, lightPhase) {
    const pt = isoToWorld(lamp.gx, lamp.gy);
    const dir = lamp.flip ? -1 : 1;
    const isLit = lightPhase.nightAlpha > 0.15 || lightPhase.duskAlpha > 0.45;

    drawSoftShadow(ctx, pt.x + 2, pt.y + 2, 9.5, 4.5);
    drawIsoBox(ctx, lamp.gx - 0.1, lamp.gy - 0.1, 0.2, 0.2, 6, {
      top: '#C7CCD6',
      left: '#A8AFBC',
      right: '#8F96A4',
    }, ART.outlineInner);

    ctx.save();
    ctx.strokeStyle = '#9BA2B0';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - 5);
    ctx.lineTo(pt.x, pt.y - 46);
    ctx.quadraticCurveTo(pt.x, pt.y - 57, pt.x + dir * 11, pt.y - 55);
    ctx.stroke();

    setOutline(ctx, ART.outlineInner);
    ctx.beginPath();
    ctx.moveTo(pt.x - 1.5, pt.y - 5);
    ctx.lineTo(pt.x - 1.5, pt.y - 46);
    ctx.stroke();

    const bx = pt.x + dir * 11;
    const by = pt.y - 51;
    ctx.fillStyle = isLit ? '#FFE78D' : '#F4F1E8';
    setOutline(ctx, ART.outlineInner);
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

  function drawBoulevardStoneBench(ctx, bench) {
    const isH = bench.dir === 'h';
    const w = isH ? 0.96 : 0.44;
    const d = isH ? 0.44 : 0.96;
    const gx = bench.gx - w / 2;
    const gy = bench.gy - d / 2;

    drawIsoQuad(ctx, gx + 0.08, gy + 0.1, w, d, ART.shadow, 0);
    const legCols = { top: '#C8CED8', left: '#B2B8C4', right: '#9AA1AF' };
    drawIsoBox(ctx, gx + 0.08, gy + 0.08, isH ? 0.15 : w - 0.16, isH ? d - 0.16 : 0.15, 5.5, legCols, ART.outlineInner);
    drawIsoBox(
      ctx,
      isH ? gx + w - 0.23 : gx + 0.08,
      isH ? gy + 0.08 : gy + d - 0.23,
      isH ? 0.15 : w - 0.16,
      isH ? d - 0.16 : 0.15,
      5.5,
      legCols,
      ART.outlineInner
    );
    drawIsoBox(ctx, gx, gy, w, d, 4.2, {
      top: '#F4F1E8',
      left: '#DFDBD1',
      right: '#C9C4B8',
    }, ART.outlineInner, 5.5, ART.outlineOuter);
  }

  function drawBoulevardTree(ctx, tree) {
    const P = getTownPalette();
    const pt = isoToWorld(tree.gx, tree.gy);
    const s = tree.size || 1;
    const sway = Math.sin(state.animTime * 1.45 + tree.gx * 0.8 + tree.gy * 0.5) * 1.3;

    drawSoftShadow(ctx, pt.x + 3, pt.y + 3, 20 * s, 9.5 * s);

    ctx.save();
    setOutline(ctx, ART.outlineOuter);

    if (tree.kind === 'sakura') {
      ctx.fillStyle = '#9C735B';
      ctx.beginPath();
      ctx.roundRect(pt.x - 4.2 * s, pt.y - 25 * s, 8.4 * s, 26 * s, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = P.sakuraShade || '#DF8EA1';
      ctx.beginPath();
      ctx.arc(pt.x - 11.5 * s + sway * 0.6, pt.y - 28 * s, 12 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 11.5 * s + sway * 0.6, pt.y - 27 * s, 11.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = P.sakuraBody || '#F2A8B8';
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 38 * s, 16 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = P.sakuraHighlight || '#FAD0D9';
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

  function drawBoulevardFlowerBed(ctx, bed) {
    const pt = isoToWorld(bed.gx, bed.gy);
    drawSoftShadow(ctx, pt.x + 1.5, pt.y + 2, 16, 7.5);
    ctx.save();
    setOutline(ctx, ART.outlineInner);
    ctx.fillStyle = '#E8E3D8';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 1, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6FB064';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 3.5, 12.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    [
      [-6, -4, bed.c1],
      [0, -6.5, bed.c2],
      [6.5, -4, bed.c1],
      [-2, -2.5, bed.c2],
      [4, -2, bed.c1],
    ].forEach(([ox, oy, c]) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(pt.x + ox, pt.y + oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // ==========================================================================
  // 6. TIỆN ÍCH CHÂN TÒA NHÀ ISOMETRIC 2.5D (QUÁN ĂN, SIÊU THỊ, PHÒNG GYM)
  // ==========================================================================
  function drawIsoStripedAwning(ctx, gx, gy, w, depthOut, topElev, dropH, stripes, colA, colB) {
    const sw = w / stripes;
    const frontElev = topElev - dropH;
    const flapH = 4.5;

    // Bóng đổ nhẹ của mái hiên lên tường mặt tiền
    drawIsoWall(ctx, gx + 0.04, gy + 0.01, gx + w - 0.04, gy + 0.01, 5.5, 'rgba(48, 42, 68, 0.14)', 0, frontElev - 4.5);

    for (let i = 0; i < stripes; i += 1) {
      const sx0 = gx + i * sw;
      const sx1 = sx0 + sw;
      const col = i % 2 === 0 ? colA : colB;
      const colFlap = i % 2 === 0 ? shadeHex(colA, 0.88) : '#ECE4D8';

      const a = isoPt(sx0, gy, topElev);
      const b = isoPt(sx1, gy, topElev);
      const c = isoPt(sx1, gy + depthOut, frontElev);
      const d = isoPt(sx0, gy + depthOut, frontElev);

      // Mặt nghiêng mái hiên
      fillPoly(ctx, [[a.x, a.y], [b.x, b.y], [c.x, c.y], [d.x, d.y]], col, ART.outlineInner);
      // Diềm rủ phía trước mái hiên
      fillPoly(
        ctx,
        [
          [d.x, d.y],
          [c.x, c.y],
          [c.x, c.y + flapH],
          [d.x, d.y + flapH],
        ],
        colFlap,
        ART.outlineInner
      );
    }

    // Mặt tam giác bên phải đóng khối 2.5D cho mái hiên
    const rTop = isoPt(gx + w, gy, topElev);
    const rFront = isoPt(gx + w, gy + depthOut, frontElev);
    const rWall = isoPt(gx + w, gy, frontElev);
    fillPoly(
      ctx,
      [[rTop.x, rTop.y], [rFront.x, rFront.y], [rWall.x, rWall.y]],
      shadeHex(colA, 0.84),
      ART.outlineInner
    );
  }

  function drawAmenityPavilion(ctx, amenityId, info, lightPhase) {
    const pos = getAmenityWorldPos(amenityId, info);
    const fp = pos.footprint;
    const isLit = lightPhase.nightAlpha > 0.18 || lightPhase.duskAlpha > 0.42;

    const presets = {
      restaurant: {
        title: 'Quán Ăn',
        icon: '🍜',
        wallLeft: '#FCEFD8',
        wallRight: '#DED2BE',
        roofTop: '#F5E7CF',
        parapet: '#E88B7B',
        parapetShade: '#CC7869',
        awningA: '#E88B7B',
        awningB: '#FFFDF9',
        signBg: '#FFF3E4',
      },
      supermarket: {
        title: 'Siêu Thị',
        icon: '🛒',
        wallLeft: '#EAF5EE',
        wallRight: '#CED8D2',
        roofTop: '#E5F2EA',
        parapet: '#7FB685',
        parapetShade: '#6D9F73',
        awningA: '#7FB685',
        awningB: '#FFFDF9',
        signBg: '#EEF9EE',
      },
      gym: {
        title: 'Phòng Gym',
        icon: '🏋️',
        wallLeft: '#EAF1F8',
        wallRight: '#CED4DA',
        roofTop: '#E4ECF4',
        parapet: '#7B9EC2',
        parapetShade: '#6989AA',
        awningA: '#7B9EC2',
        awningB: '#FFFDF9',
        signBg: '#EDF4FB',
      },
    };
    const p = presets[amenityId] || presets.restaurant;

    const plinthH = 6;
    const wallH = 44;
    const roofElev = plinthH + wallH;
    const parapetH = 7;

    ctx.save();

    // 1. Bóng đổ mềm Isometric khớp góc dưới đất
    drawIsoQuad(ctx, fp.gx + 0.16, fp.gy + 0.18, fp.w + 0.14, fp.d + 0.14, ART.shadow, 0);

    // 2. Bệ móng Isometric & bậc thềm trước cửa
    drawIsoBox(ctx, fp.gx - 0.08, fp.gy - 0.08, fp.w + 0.16, fp.d + 0.16, plinthH, {
      top: '#F3EBDC',
      left: '#D6CBB8',
      right: '#BDB29F',
    }, ART.outlineInner, 0, ART.outlineOuter);

    drawIsoBox(ctx, fp.gx + fp.w * 0.52, fp.gy + fp.d + 0.08, 0.62, 0.24, 3.5, {
      top: '#E5D8C2',
      left: '#CBBCA4',
      right: '#B3A48C',
    }, ART.outlineInner);

    // 3. Khối thân nhà Isometric 2.5D (trái sáng, phải tối hơn 12%)
    drawIsoBox(ctx, fp.gx, fp.gy, fp.w, fp.d, wallH, {
      top: p.roofTop,
      left: p.wallLeft,
      right: p.wallRight,
    }, ART.outlineInner, plinthH, ART.outlineOuter);

    // Dải ốp chân tường pastel hai mặt tiền
    drawIsoWall(ctx, fp.gx, fp.gy + fp.d, fp.gx + fp.w, fp.gy + fp.d, 9, shadeHex(p.wallLeft, 0.92), ART.outlineInner, plinthH);
    drawIsoWall(ctx, fp.gx + fp.w, fp.gy + fp.d, fp.gx + fp.w, fp.gy, 9, shadeHex(p.wallRight, 0.92), ART.outlineInner, plinthH);

    // 4. Cửa kính lớn & cửa ra vào mặt tiền trái (song song trục gx)
    const winFill = isLit ? '#FFE599' : '#CBE6F2';
    const doorFill = isLit ? '#FFDF85' : '#D9EFF8';
    drawIsoWall(ctx, fp.gx + 0.16, fp.gy + fp.d + 0.01, fp.gx + 1.06, fp.gy + fp.d + 0.01, 21, winFill, ART.outlineInner, plinthH + 7);
    drawIsoWall(ctx, fp.gx + 1.24, fp.gy + fp.d + 0.01, fp.gx + 1.84, fp.gy + fp.d + 0.01, 27, doorFill, ART.outlineInner, plinthH + 1);

    // Cửa sổ trưng bày mặt hông phải (song song trục gy)
    drawIsoWall(ctx, fp.gx + fp.w + 0.01, fp.gy + 0.34, fp.gx + fp.w + 0.01, fp.gy + fp.d - 0.32, 19, isLit ? '#F5D684' : '#B8D9E8', ART.outlineInner, plinthH + 9);

    // Phản chiếu kính nghiêng theo góc Isometric
    ctx.save();
    ctx.strokeStyle = ART.glassShine;
    ctx.lineWidth = 1.6;
    const g1 = isoPt(fp.gx + 0.30, fp.gy + fp.d + 0.01, plinthH + 10);
    const g2 = isoPt(fp.gx + 0.62, fp.gy + fp.d + 0.01, plinthH + 25);
    const g3 = isoPt(fp.gx + 1.38, fp.gy + fp.d + 0.01, plinthH + 7);
    const g4 = isoPt(fp.gx + 1.66, fp.gy + fp.d + 0.01, plinthH + 24);
    ctx.beginPath();
    ctx.moveTo(g1.x, g1.y);
    ctx.lineTo(g2.x, g2.y);
    ctx.moveTo(g3.x, g3.y);
    ctx.lineTo(g4.x, g4.y);
    ctx.stroke();
    ctx.restore();

    // 5. Mái hiên sọc pastel Isometric 2.5D nhô ra mặt tiền
    drawIsoStripedAwning(
      ctx,
      fp.gx + 0.06,
      fp.gy + fp.d,
      fp.w - 0.12,
      0.38,
      plinthH + wallH - 6,
      9,
      6,
      p.awningA,
      p.awningB
    );

    // 6. Mái bằng hình thoi có gờ tường nổi (parapet) & chi tiết nóc
    const rim = 0.12;
    drawIsoBox(ctx, fp.gx - 0.04, fp.gy - 0.04, fp.w + 0.08, fp.d + 0.08, parapetH, {
      top: p.parapet,
      left: p.parapet,
      right: p.parapetShade,
    }, ART.outlineInner, roofElev, ART.outlineOuter);
    drawIsoQuad(ctx, fp.gx + rim, fp.gy + rim, fp.w - rim * 2, fp.d - rim * 2, p.roofTop, ART.outlineInner, roofElev + parapetH - 1);

    // Chi tiết nóc Isometric gọn xinh (ống thông gió / giếng trời)
    drawIsoBox(ctx, fp.gx + 0.34, fp.gy + 0.32, 0.44, 0.44, 9, {
      top: '#EEF2F5',
      left: '#CFD8DF',
      right: '#B5C2CC',
    }, ART.outlineInner, roofElev + parapetH - 1);
    drawIsoBox(ctx, fp.gx + fp.w - 0.68, fp.gy + 0.36, 0.38, 0.38, 6, {
      top: '#D4EAEF',
      left: '#B2D4DF',
      right: '#97BCC9',
    }, ART.outlineInner, roofElev + parapetH - 1);

    // 7. Biển tên nổi gọn phía trên nóc tiệm
    const topCenter = isoPt(fp.gx + fp.w * 0.5, fp.gy + fp.d * 0.5, roofElev + parapetH + 20);
    const label = `${p.icon} ${p.title} Lv.${info?.level || 1}`;
    ctx.font = '800 10.5px "Nunito", sans-serif';
    const tw = Math.max(76, ctx.measureText(label).width + 16);
    fillPill(ctx, topCenter.x - tw / 2, topCenter.y - 9, tw, 18, p.signBg, 1.5, 9);
    ctx.fillStyle = ART.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, topCenter.x, topCenter.y + 0.5);

    ctx.restore();
  }

  // ==========================================================================
  // 7. Ô ĐẤT TÒA CAO TẦNG CHƯA MỞ KHÓA (ISOMETRIC + HUY HIỆU SRS CẤP 2+)
  // ==========================================================================
  function drawLockedHighrisePlot(ctx, building, layout) {
    const fp = layout.footprint;
    const pl = layout.plaza;
    const center = isoPt(fp.gx + fp.w * 0.5, fp.gy + fp.d * 0.5, 0);
    const c = getDiamondCorners(fp.gx, fp.gy, fp.w, fp.d, 0);

    const minX = c.left.x - 18;
    const maxX = c.right.x + 18;
    const minY = c.top.y - 110;
    const maxY = c.bottom.y + 20;

    state.boundsCache.set(building.id, {
      id: building.id,
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      cx: center.x,
      baseY: c.bottom.y,
      unlocked: false,
      unitRects: [],
      floorDiamonds: [],
    });

    const isHover = state.hoveredBuildingId === building.id;
    const cityLv = getCurrentCityLevel();
    const masteredVocab = getMasteredSrsCount();
    const reqLv = building.unlockRequirements?.cityLevel || 1;
    const reqVocab = building.unlockRequirements?.masteredVocab || 0;
    const lvOk = cityLv >= reqLv;
    const vocabOk = masteredVocab >= reqVocab;
    const ready = Boolean(building.unlockCheck?.ok);

    ctx.save();

    // Đường viền nét đứt Isometric trên sân quảng trường
    if (pl) {
      const p = getDiamondCorners(pl.gx + 0.25, pl.gy + 0.25, pl.w - 0.5, pl.d - 0.72, 0);
      ctx.save();
      ctx.fillStyle = isHover ? 'rgba(255, 253, 249, 0.34)' : 'rgba(255, 253, 249, 0.14)';
      ctx.beginPath();
      ctx.moveTo(p.top.x, p.top.y);
      ctx.lineTo(p.right.x, p.right.y);
      ctx.lineTo(p.bottom.x, p.bottom.y);
      ctx.lineTo(p.left.x, p.left.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ready ? '#7BAE70' : '#A99886';
      ctx.lineWidth = 1.7;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.restore();

      const frontY = pl.gy + pl.d - 0.42;
      drawIsoWoodenFence(ctx, pl.gx + 0.32, frontY, pl.gx + 1.4, frontY);
      drawIsoWoodenFence(ctx, pl.gx + pl.w - 1.4, frontY, pl.gx + pl.w - 0.32, frontY);
    }

    // Hình bóng khối hộp Isometric mờ nhạt đúng góc 2.5D
    const ghostH = (building.currentTotalFloors || 4) * 24;
    ctx.save();
    ctx.globalAlpha = 0.25;
    drawIsoBox(ctx, fp.gx, fp.gy, fp.w, fp.d, ghostH, {
      top: layout.shellColors.roofTop,
      left: layout.shellColors.wallLeft,
      right: layout.shellColors.wallRight,
    }, ART.outlineInner, 0, ART.outlineOuter);
    ctx.restore();

    // Thẻ điều kiện mở khóa Cozy Pastel nổi nhẹ
    const bob = Math.sin(state.animTime * 2.2 + (building.tier || 1)) * 2.5;
    const cardW = 228;
    const cardH = 82;
    const cardX = center.x - cardW / 2;
    const cardY = center.y - 78 + bob;

    drawSoftShadow(ctx, center.x, center.y + 8, 72, 16, ART.shadowSoft);
    fillPill(ctx, cardX, cardY, cardW, cardH, ART.creamBg, ART.outlineOuter, 16);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(cardX + 1.5, cardY + 1.5, cardW - 3, 24, [14, 14, 4, 4]);
    ctx.fillStyle = ready ? '#E3F3DD' : '#F8EFE3';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = ART.outline;
    ctx.font = '800 11.5px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🔒 ${building.name}`, center.x, cardY + 13.5);

    const pillY = cardY + 33;
    const pillH = 22;
    const gap = 8;
    const leftPillW = 84;
    const rightPillW = cardW - leftPillW - gap - 22;

    const p1X = cardX + 11;
    fillPill(ctx, p1X, pillY, leftPillW, pillH, lvOk ? '#E3F3DD' : '#FFF4D8', ART.outlineInner, 11);
    ctx.fillStyle = ART.outline;
    ctx.font = '800 10.5px "Nunito", sans-serif';
    ctx.fillText(`★ Cấp ${cityLv}/${reqLv}`, p1X + leftPillW / 2, pillY + pillH / 2 + 0.5);

    const p2X = p1X + leftPillW + gap;
    fillPill(ctx, p2X, pillY, rightPillW, pillH, vocabOk ? '#E3F3DD' : '#FDECEC', ART.outlineInner, 11);
    ctx.fillStyle = ART.outline;
    ctx.font = '800 10px "Nunito", sans-serif';
    ctx.fillText(`📘 SRS Cấp 2+: ${masteredVocab}/${reqVocab}`, p2X + rightPillW / 2, pillY + pillH / 2 + 0.5);

    ctx.font = '800 10.5px "Nunito", sans-serif';
    ctx.fillStyle = ready ? '#5E8E53' : '#7D685E';
    const costTxt = (building.unlockCost || 0).toLocaleString('vi-VN');
    ctx.fillText(
      ready ? `✨ Đủ điều kiện mở khóa (${costTxt} xu)` : `🪙 Phí xây dựng: ${costTxt} xu`,
      center.x,
      cardY + 68
    );

    ctx.restore();
  }

  function drawIsoWoodenFence(ctx, gx1, gy1, gx2, gy2) {
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    drawSoftShadow(ctx, (a.x + b.x) * 0.5 + 2, (a.y + b.y) * 0.5 + 2.5, 22, 6);

    ctx.save();
    setOutline(ctx, 2.2, '#7D5C43');
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x, a.y - 17);
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x, b.y - 17);
    ctx.stroke();

    [
      [15, 10.5, '#CFA67C'],
      [8.5, 4.5, '#BC9167'],
    ].forEach(([topOff, botOff, fill]) => {
      fillPoly(
        ctx,
        [
          [a.x, a.y - topOff],
          [b.x, b.y - topOff],
          [b.x, b.y - botOff],
          [a.x, a.y - botOff],
        ],
        fill,
        ART.outlineInner
      );
    });
    ctx.restore();
  }

  // ==========================================================================
  // 8. TÒA NHÀ CAO TẦNG ISOMETRIC 2.5D MẶT CẮT CHỮ V (HAPPY CITIZENS STYLE)
  // ==========================================================================
  function drawUnlockedHighrise(ctx, building, layout, lightPhase) {
    const fp = layout.footprint;
    const colors = layout.shellColors;
    const totalFloors = Math.max(3, building.currentTotalFloors || 3);
    const resFloors = totalFloors - 1;
    const plinthH = layout.plinthH || 12;
    const lobbyH = layout.lobbyH || 80;
    const floorH = layout.floorH || 74;
    const slabH = layout.slabThick || 7;
    const colS = layout.pillarSize || 0.17;
    const isLit = lightPhase.nightAlpha > 0.15 || lightPhase.duskAlpha > 0.35;

    const unitsByFloor = new Map();
    (building.units || []).forEach((u) => {
      if (!unitsByFloor.has(u.floor)) unitsByFloor.set(u.floor, []);
      unitsByFloor.get(u.floor).push(u);
    });

    const floorDiamonds = [];
    const unitRects = [];
    const hPad = 0.24;
    const stepW = Math.min(1.1, fp.w * 0.42);
    const stepGx = fp.gx + (fp.w - stepW) * 0.5;

    ctx.save();

    // 8.1 Bóng đổ mềm Isometric dưới toàn bộ chân tòa nhà
    drawIsoQuad(ctx, fp.gx + 0.20, fp.gy + 0.22, fp.w + 0.24, fp.d + 0.22, ART.shadow, 0);

    // 8.2 Hàng rào bụi cây xanh cắt tỉa ôm sát mặt sau & mặt trái
    drawTrimmedIsoHedge(ctx, fp.gx - hPad, fp.gy - hPad, fp.gx + fp.w + hPad, fp.gy - hPad);
    drawTrimmedIsoHedge(ctx, fp.gx - hPad, fp.gy - hPad, fp.gx - hPad, fp.gy + fp.d + hPad);

    // 8.3 Bệ móng dày Isometric + bậc tam cấp nối thẳng ra vỉa hè
    drawIsoBox(ctx, fp.gx - 0.10, fp.gy - 0.10, fp.w + 0.20, fp.d + 0.20, plinthH, {
      top: colors.plinthTop,
      left: colors.plinthLeft,
      right: colors.plinthRight,
    }, ART.outlineInner, 0, ART.outlineOuter);

    // Bậc tam cấp 3 bậc nối xuống lối đi bộ trước sảnh T0 (mặt trước-trái gy = fp.gy + fp.d)
    const stepCols = { top: '#EADAC2', left: '#CBB89B', right: '#B29F83' };
    drawIsoBox(ctx, stepGx, fp.gy + fp.d + 0.08, stepW, 0.24, 9, stepCols, ART.outlineInner);
    drawIsoBox(ctx, stepGx, fp.gy + fp.d + 0.28, stepW, 0.24, 6, stepCols, ART.outlineInner);
    drawIsoBox(ctx, stepGx, fp.gy + fp.d + 0.48, stepW, 0.22, 3, stepCols, ART.outlineInner);

    // 8.4 Hàng rào bụi cây xanh ôm mặt phải & bo hai bên bậc tam cấp phía trước
    drawTrimmedIsoHedge(ctx, fp.gx + fp.w + hPad, fp.gy - hPad, fp.gx + fp.w + hPad, fp.gy + fp.d + hPad);
    if (stepGx - (fp.gx - hPad) > 0.28) {
      drawTrimmedIsoHedge(ctx, fp.gx - hPad, fp.gy + fp.d + hPad, stepGx - 0.16, fp.gy + fp.d + hPad);
    }
    if (fp.gx + fp.w + hPad - (stepGx + stepW) > 0.28) {
      drawTrimmedIsoHedge(ctx, stepGx + stepW + 0.16, fp.gy + fp.d + hPad, fp.gx + fp.w + hPad, fp.gy + fp.d + hPad);
    }

    // 8.5 Xếp chồng từng tầng Isometric mặt cắt chữ V (f = 0 là sảnh T0, f = 1..resFloors là tầng căn hộ)
    let curElev = plinthH;
    const pillarCols = {
      top: colors.pillarTop,
      left: colors.pillarLeft,
      right: colors.pillarRight,
    };

    for (let f = 0; f < totalFloors; f += 1) {
      const curH = f === 0 ? lobbyH : floorH;
      const isLobby = f === 0;
      const floorUnits = isLobby ? [] : (unitsByFloor.get(f) || []);
      const wallInnerH = curH - slabH;
      const floorSurfaceElev = curElev + slabH;

      // (a) Sàn hình bình hành/thoi nghiêng của tầng f
      drawIsoBox(ctx, fp.gx, fp.gy, fp.w, fp.d, slabH, {
        top: isLobby ? ART.lobbyTileA : colors.slabTop,
        left: colors.slabLeft,
        right: colors.slabRight,
      }, ART.outlineInner, curElev, ART.outlineOuter);

      // (b) 2 bức tường sau khép góc chữ V bên trong (mặt trái sáng hơn, mặt phải tối hơn 12%)
      drawIsoWall(ctx, fp.gx, fp.gy, fp.gx, fp.gy + fp.d, wallInnerH, colors.wallLeft, ART.outlineInner, floorSurfaceElev);
      drawIsoWall(ctx, fp.gx, fp.gy, fp.gx + fp.w, fp.gy, wallInnerH, colors.wallRight, ART.outlineInner, floorSurfaceElev);

      // Ốp chân tường (wainscot) tạo chiều sâu ấm cúng
      drawIsoWall(ctx, fp.gx, fp.gy, fp.gx, fp.gy + fp.d, 14, colors.wainscotLeft, 0.9, floorSurfaceElev);
      drawIsoWall(ctx, fp.gx, fp.gy, fp.gx + fp.w, fp.gy, 14, colors.wainscotRight, 0.9, floorSurfaceElev);

      // Cửa sổ nhỏ trên hai bức tường sau (phát sáng vàng ấm ban đêm)
      drawBackWallWindows(ctx, fp, floorSurfaceElev, wallInnerH, isLobby, isLit);

      // (c) Cột trụ góc sau N (góc khép chữ V)
      drawIsoBox(ctx, fp.gx, fp.gy, colS, colS, wallInnerH, pillarCols, ART.outlineInner, floorSurfaceElev);

      // (d) Cổng gọi nội thất tách file (window.HighriseInteriorArt.drawFloor) hoặc bản cơ bản
      const floorCorners = getDiamondCorners(fp.gx, fp.gy, fp.w, fp.d, floorSurfaceElev);
      floorCorners.floorH = wallInnerH;
      floorCorners.slabH = slabH;

      const evState = state.elevators[building.id] || null;
      const floorData = {
        buildingId: building.id,
        building,
        floor: f,
        isLobby,
        totalFloors,
        units: floorUnits,
        lobby: building.lobby,
        coreType: layout.coreType,
        elevatorFloor: evState ? evState.currentFloor : 0,
        palette: colors,
      };
      const lightInfo = {
        mode: lightPhase.mode || 'day',
        nightAlpha: lightPhase.nightAlpha || 0,
        duskAlpha: lightPhase.duskAlpha || 0,
        isLit,
      };

      if (global.HighriseInteriorArt && typeof global.HighriseInteriorArt.drawFloor === 'function') {
        try {
          global.HighriseInteriorArt.drawFloor(ctx, floorCorners, floorData, lightInfo);
        } catch (err) {
          console.warn('[HighriseRender] Lỗi HighriseInteriorArt.drawFloor:', err);
          drawBasicIsoFloorInterior(ctx, fp, floorSurfaceElev, wallInnerH, floorData, lightInfo);
        }
      } else {
        drawBasicIsoFloorInterior(ctx, fp, floorSurfaceElev, wallInnerH, floorData, lightInfo);
      }

      // (e) Hai cột trụ góc trái (W) và góc phải (E)
      drawIsoBox(ctx, fp.gx, fp.gy + fp.d - colS, colS, colS, wallInnerH, pillarCols, ART.outlineInner, floorSurfaceElev, ART.outlineOuter);
      drawIsoBox(ctx, fp.gx + fp.w - colS, fp.gy, colS, colS, wallInnerH, pillarCols, ART.outlineInner, floorSurfaceElev, ART.outlineOuter);

      // (f) Mặt cắt mở phía trước: lan can thanh mảnh cho tầng ở / mái hiên sảnh cho T0
      if (isLobby) {
        drawIsoStripedAwning(
          ctx,
          stepGx - 0.08,
          fp.gy + fp.d,
          stepW + 0.16,
          0.34,
          floorSurfaceElev + wallInnerH - 6,
          9,
          6,
          colors.awningA,
          colors.awningB
        );
      } else {
        drawFrontCutawayRailing(ctx, fp, colS, floorSurfaceElev, isLit);
      }

      // (g) Cột trụ góc trước (S) dày dặn hoàn thiện 4 cột góc của tòa nhà
      drawIsoBox(
        ctx,
        fp.gx + fp.w - colS,
        fp.gy + fp.d - colS,
        colS,
        colS,
        wallInnerH,
        pillarCols,
        ART.outlineInner,
        floorSurfaceElev,
        ART.outlineOuter
      );

      // Nhãn số tầng (T0, T1...) gắn gọn bên cạnh cột trái W
      const tagPt = isoPt(fp.gx - 0.18, fp.gy + fp.d - 0.05, floorSurfaceElev + wallInnerH * 0.5);
      drawFloorTag(ctx, tagPt.x, tagPt.y, `T${f}`, isLobby);

      // Lưu hình học hit-test cho từng tầng & căn hộ
      const poly = [floorCorners.top, floorCorners.right, floorCorners.bottom, floorCorners.left];
      floorDiamonds.push({ floor: f, poly, elev: floorSurfaceElev, h: wallInnerH });

      if (!isLobby && floorUnits.length > 0) {
        if (floorUnits.length === 1) {
          const u = floorUnits[0];
          const xs = poly.map((p) => p.x);
          const ys = poly.map((p) => p.y);
          unitRects.push({
            unitId: u.unitId,
            roomCode: u.roomCode,
            floor: f,
            x: Math.min(...xs),
            y: Math.min(...ys) - wallInnerH,
            w: Math.max(...xs) - Math.min(...xs),
            h: Math.max(...ys) - Math.min(...ys) + wallInnerH,
            poly,
          });
        } else {
          // Chia sàn hình thoi thành 2 nửa căn hộ (trái & phải) để hit-test chính xác
          const midN = isoPt(fp.gx + fp.w * 0.5, fp.gy, floorSurfaceElev);
          const midS = isoPt(fp.gx + fp.w * 0.5, fp.gy + fp.d, floorSurfaceElev);
          const halfPolys = [
            [floorCorners.top, midN, midS, floorCorners.left],
            [midN, floorCorners.right, floorCorners.bottom, midS],
          ];
          floorUnits.slice(0, 2).forEach((u, idx) => {
            const hp = halfPolys[idx];
            const xs = hp.map((p) => p.x);
            const ys = hp.map((p) => p.y);
            unitRects.push({
              unitId: u.unitId,
              roomCode: u.roomCode,
              floor: f,
              x: Math.min(...xs),
              y: Math.min(...ys) - wallInnerH,
              w: Math.max(...xs) - Math.min(...xs),
              h: Math.max(...ys) - Math.min(...ys) + wallInnerH,
              poly: hp,
            });
          });
        }
      }

      curElev += curH;
    }

    // 8.6 Mái bằng hình thoi có gờ tường nổi, ống thông gió & bồn cây nhỏ
    const roofElev = curElev;
    drawIsoHighriseRoof(ctx, building, fp, roofElev, colors, isLit);

    // Hiệu ứng viền sáng nhẹ khi rê chuột
    if (state.hoveredBuildingId === building.id) {
      const rTop = getDiamondCorners(fp.gx - 0.06, fp.gy - 0.06, fp.w + 0.12, fp.d + 0.12, roofElev + 12);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 253, 249, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(rTop.top.x, rTop.top.y);
      ctx.lineTo(rTop.right.x, rTop.right.y);
      ctx.lineTo(rTop.bottom.x, rTop.bottom.y);
      ctx.lineTo(rTop.left.x, rTop.left.y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Cập nhật bounds cache cho hitTest & các module bên ngoài
    const baseC = getDiamondCorners(fp.gx, fp.gy, fp.w, fp.d, 0);
    const roofC = getDiamondCorners(fp.gx, fp.gy, fp.w, fp.d, roofElev + 36);
    state.boundsCache.set(building.id, {
      id: building.id,
      x: baseC.left.x - 24,
      y: roofC.top.y - 24,
      width: baseC.right.x - baseC.left.x + 48,
      height: baseC.bottom.y - roofC.top.y + 38,
      cx: baseC.center.x,
      baseY: baseC.bottom.y,
      unlocked: true,
      floors: totalFloors,
      unitRects,
      floorDiamonds,
    });
  }

  function drawBackWallWindows(ctx, fp, floorElev, wallH, isLobby, isLit) {
    const winFill = isLit ? '#FFE79A' : '#CBE6F3';
    const frameCol = '#FFFDF9';
    const wElev = floorElev + Math.round(wallH * 0.36);
    const wH = Math.min(24, Math.round(wallH * 0.36));

    // Cửa sổ trên bức tường sau-trái (song song gy)
    const dMid = fp.d * 0.56;
    drawIsoWall(ctx, fp.gx + 0.02, fp.gy + dMid - 0.32, fp.gx + 0.02, fp.gy + dMid + 0.32, wH, frameCol, ART.outlineInner, wElev);
    drawIsoWall(ctx, fp.gx + 0.03, fp.gy + dMid - 0.26, fp.gx + 0.03, fp.gy + dMid + 0.26, wH - 4, winFill, 0.9, wElev + 2);

    // Cửa sổ trên bức tường sau-phải (song song gx)
    const wMid = fp.w * 0.62;
    drawIsoWall(ctx, fp.gx + wMid - 0.36, fp.gy + 0.02, fp.gx + wMid + 0.36, fp.gy + 0.02, wH, frameCol, ART.outlineInner, wElev);
    drawIsoWall(ctx, fp.gx + wMid - 0.30, fp.gy + 0.03, fp.gx + wMid + 0.30, fp.gy + 0.03, wH - 4, isLit ? '#F5D684' : '#B7D8E8', 0.9, wElev + 2);

    // Đường song cửa sổ chữ thập nhỏ
    if (!isLobby) {
      ctx.save();
      setOutline(ctx, 0.9);
      const a1 = isoPt(fp.gx + 0.03, fp.gy + dMid, wElev + 2);
      const a2 = isoPt(fp.gx + 0.03, fp.gy + dMid, wElev + wH - 2);
      const b1 = isoPt(fp.gx + wMid, fp.gy + 0.03, wElev + 2);
      const b2 = isoPt(fp.gx + wMid, fp.gy + 0.03, wElev + wH - 2);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFrontCutawayRailing(ctx, fp, colS, floorElev, isLit) {
    const railH = 12;
    const glassCol = isLit ? 'rgba(255, 238, 184, 0.16)' : 'rgba(205, 232, 245, 0.20)';

    // Kính lan can cực mảnh dọc hai cạnh cắt mở phía trước (W -> S và E -> S)
    drawIsoWall(ctx, fp.gx + colS, fp.gy + fp.d - 0.03, fp.gx + fp.w - colS, fp.gy + fp.d - 0.03, railH, glassCol, 0, floorElev);
    drawIsoWall(ctx, fp.gx + fp.w - 0.03, fp.gy + colS, fp.gx + fp.w - 0.03, fp.gy + fp.d - colS, railH, glassCol, 0, floorElev);

    // Thanh tay vịn trên cùng
    ctx.save();
    setOutline(ctx, ART.outlineInner, 'rgba(74, 53, 44, 0.72)');
    const l1 = isoPt(fp.gx + colS, fp.gy + fp.d - 0.03, floorElev + railH);
    const l2 = isoPt(fp.gx + fp.w - colS, fp.gy + fp.d - 0.03, floorElev + railH);
    const r1 = isoPt(fp.gx + fp.w - 0.03, fp.gy + colS, floorElev + railH);
    const r2 = isoPt(fp.gx + fp.w - 0.03, fp.gy + fp.d - colS, floorElev + railH);
    ctx.beginPath();
    ctx.moveTo(l1.x, l1.y);
    ctx.lineTo(l2.x, l2.y);
    ctx.moveTo(r1.x, r1.y);
    ctx.lineTo(r2.x, r2.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawFloorTag(ctx, x, y, text, isLobby = false) {
    ctx.save();
    const w = 22;
    const h = 15;
    fillPill(ctx, x - w / 2, y - h / 2, w, h, isLobby ? '#FFE79A' : ART.creamBg, ART.outlineInner, 6);
    ctx.fillStyle = ART.outline;
    ctx.font = '800 8.5px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  // ==========================================================================
  // 9. NỘI THẤT CƠ BẢN (FALLBACK KHI CHƯA CÓ window.HighriseInteriorArt)
  //    Chỉ vẽ sàn gỗ / gạch sảnh + cầu thang gỗ hoặc thang máy kính cơ bản
  // ==========================================================================
  function drawBasicIsoFloorInterior(ctx, fp, floorElev, wallH, floorData, lightInfo) {
    const { isLobby, coreType, floor, totalFloors, elevatorFloor, units, palette } = floorData;

    // 1. Vẽ sàn gỗ (tầng ở) hoặc sàn gạch caro nhẹ (sảnh T0)
    if (isLobby) {
      const cols = 4;
      const rows = 4;
      const tw = fp.w / cols;
      const td = fp.d / rows;
      for (let i = 0; i < cols; i += 1) {
        for (let j = 0; j < rows; j += 1) {
          if ((i + j) % 2 === 1) {
            drawIsoQuad(ctx, fp.gx + i * tw, fp.gy + j * td, tw, td, ART.lobbyTileB, 0, floorElev);
          }
        }
      }
    } else {
      drawIsoQuad(ctx, fp.gx + 0.04, fp.gy + 0.04, fp.w - 0.08, fp.d - 0.08, ART.woodLight, 0, floorElev);
      ctx.save();
      ctx.strokeStyle = ART.woodMid;
      ctx.lineWidth = 1.0;
      for (let s = 0.36; s < fp.d - 0.08; s += 0.36) {
        const a = isoPt(fp.gx + 0.06, fp.gy + s, floorElev);
        const b = isoPt(fp.gx + fp.w - 0.06, fp.gy + s, floorElev);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Cầu thang gỗ hoặc trục thang máy kính cơ bản ở góc sau (gần đỉnh chữ V)
    if (coreType === 'elevator') {
      drawBasicIsoElevatorCore(ctx, fp, floorElev, wallH, floor, elevatorFloor, palette, lightInfo.isLit);
    } else {
      drawBasicIsoStairCore(ctx, fp, floorElev, wallH, floor < totalFloors - 1);
    }

    // 3. Điểm nhấn cực nhẹ: quầy lễ tân cơ bản ở T0 hoặc mã phòng + xu chờ thu ở tầng trên
    if (isLobby) {
      drawIsoBox(ctx, fp.gx + 0.32, fp.gy + 1.02, 0.72, 0.34, 15, {
        top: '#FFFDF9',
        left: '#D9B186',
        right: '#BE966C',
      }, ART.outlineInner, floorElev);
    } else if (Array.isArray(units) && units.length > 0) {
      units.slice(0, 2).forEach((u, idx) => {
        const uGx = fp.gx + (units.length === 1 ? fp.w * 0.56 : idx === 0 ? fp.w * 0.30 : fp.w * 0.74);
        const uGy = fp.gy + (units.length === 1 ? fp.d * 0.62 : idx === 0 ? fp.d * 0.72 : fp.d * 0.54);
        const pt = isoPt(uGx, uGy, floorElev + 6);

        if (u.roomCode) {
          ctx.save();
          ctx.font = '800 8px "Nunito", sans-serif';
          fillPill(ctx, pt.x - 15, pt.y - 6, 30, 12, 'rgba(255, 253, 249, 0.90)', 1.0, 5);
          ctx.fillStyle = ART.outline;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(u.roomCode, pt.x, pt.y + 0.4);
          ctx.restore();
        }
        if ((u.pendingCoins || 0) >= 1) {
          const bob = Math.sin(state.animTime * 4 + idx + floor) * 1.6;
          ctx.save();
          ctx.fillStyle = '#FFD966';
          setOutline(ctx, 1.1);
          ctx.beginPath();
          ctx.arc(pt.x + 16, pt.y - 7 + bob, 4.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      });
    }
  }

  function drawBasicIsoStairCore(ctx, fp, floorElev, wallH, hasUpperFloor) {
    const sx = fp.gx + 0.24;
    const sy = fp.gy + 0.22;
    const sw = 0.78;
    const sd = 0.52;

    if (!hasUpperFloor) {
      // Chiếu nghỉ tầng trên cùng với lan can gỗ nhỏ
      drawIsoBox(ctx, sx, sy, sw, sd, 3, {
        top: ART.woodLight,
        left: ART.woodMid,
        right: ART.woodDark,
      }, 1.0, floorElev);
      return;
    }

    const steps = 6;
    const stepW = sw / steps;
    const stepH = Math.max(6, (wallH - 4) / steps);
    for (let i = 0; i < steps; i += 1) {
      drawIsoBox(
        ctx,
        sx + i * stepW,
        sy,
        stepW + 0.02,
        sd,
        stepH * (i + 1),
        {
          top: ART.woodLight,
          left: ART.woodMid,
          right: ART.woodDark,
        },
        0.95,
        floorElev
      );
    }

    // Tay vịn cầu thang nghiêng theo trục bậc
    ctx.save();
    setOutline(ctx, ART.outlineInner);
    const r0 = isoPt(sx, sy + sd, floorElev + 12);
    const r1 = isoPt(sx + sw, sy + sd, floorElev + wallH + 6);
    ctx.beginPath();
    ctx.moveTo(r0.x, r0.y);
    ctx.lineTo(r1.x, r1.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawBasicIsoElevatorCore(ctx, fp, floorElev, wallH, floor, elevatorFloor, palette, isLit) {
    const ex = fp.gx + 0.24;
    const ey = fp.gy + 0.22;
    const ew = 0.66;
    const ed = 0.56;

    // Giếng thang máy kính trong suốt (khung dọc mảnh)
    const shaftGlass = isLit ? 'rgba(255, 232, 165, 0.22)' : 'rgba(196, 228, 244, 0.28)';
    drawIsoWall(ctx, ex, ey + ed, ex + ew, ey + ed, wallH, shaftGlass, 1.0, floorElev);
    drawIsoWall(ctx, ex + ew, ey + ed, ex + ew, ey, wallH, shaftGlass, 1.0, floorElev);

    // Nếu cabin đang đi ngang tầng này thì vẽ khối cabin Isometric
    const diff = elevatorFloor - floor;
    if (diff > -0.65 && diff < 0.85) {
      const cabinH = Math.min(38, wallH * 0.64);
      const cabinElev = floorElev + clamp(diff, -0.35, 0.55) * wallH;
      drawIsoBox(ctx, ex + 0.06, ey + 0.06, ew - 0.12, ed - 0.12, cabinH, {
        top: palette.accent || '#E4BD79',
        left: isLit ? '#FFF0B8' : '#FFFDF7',
        right: isLit ? '#F2DF9E' : '#EAE4D8',
      }, ART.outlineInner, Math.max(floorElev, cabinElev));
    }
  }

  // ==========================================================================
  // 10. MÁI BẰNG HÌNH THOI CÓ GỜ TƯỜNG NỔI, ỐNG THÔNG GIÓ & BỒN CÂY NHỎ
  // ==========================================================================
  function drawIsoHighriseRoof(ctx, building, fp, roofElev, colors, isLit) {
    const parapetH = 12;
    const rim = 0.16;

    // Khối mái bằng hình thoi với gờ tường nổi bao quanh
    drawIsoBox(ctx, fp.gx - 0.04, fp.gy - 0.04, fp.w + 0.08, fp.d + 0.08, parapetH, {
      top: colors.parapet,
      left: colors.parapet,
      right: colors.parapetShade,
    }, ART.outlineInner, roofElev, ART.outlineOuter);

    // Sân mái phẳng lõm nhẹ bên trong gờ tường
    const deckElev = roofElev + parapetH - 2;
    drawIsoQuad(ctx, fp.gx + rim, fp.gy + rim, fp.w - rim * 2, fp.d - rim * 2, colors.roofTop, ART.outlineInner, deckElev);

    // Ống thông gió & hộp kỹ thuật mái (Isometric HVAC unit)
    drawIsoBox(ctx, fp.gx + 0.34, fp.gy + 0.32, 0.56, 0.46, 13, {
      top: '#F1F4F7',
      left: '#CFD8DF',
      right: '#B5C2CC',
    }, ART.outlineInner, deckElev, ART.outlineOuter);
    // Nắp ống gió nhỏ phía trên hộp kỹ thuật
    drawIsoBox(ctx, fp.gx + 0.46, fp.gy + 0.42, 0.24, 0.24, 5, {
      top: '#8FA0AE',
      left: '#7E8F9D',
      right: '#6C7D8B',
    }, 1.0, deckElev + 13);

    // Chòi kỹ thuật thang máy / tum cầu thang nhỏ xinh trên mái
    if (building.tier >= 2) {
      drawIsoBox(ctx, fp.gx + fp.w * 0.48, fp.gy + 0.34, 0.68, 0.58, 17, {
        top: colors.parapet,
        left: colors.wallLeft,
        right: colors.wallRight,
      }, ART.outlineInner, deckElev, ART.outlineOuter);
      drawIsoWall(
        ctx,
        fp.gx + fp.w * 0.48 + 0.12,
        fp.gy + 0.93,
        fp.gx + fp.w * 0.48 + 0.56,
        fp.gy + 0.93,
        9,
        isLit ? '#FFE599' : '#CBE6F3',
        1.0,
        deckElev + 4
      );
    }

    // Hai bồn cây xanh nhỏ trên sân thượng
    drawRoofIsoPlanter(ctx, fp.gx + 0.34, fp.gy + fp.d - 0.68, 0.68, 0.34, deckElev, 0);
    drawRoofIsoPlanter(ctx, fp.gx + fp.w - 0.96, fp.gy + fp.d - 0.64, 0.62, 0.34, deckElev, 1);

    // Biển tên tòa nhà gọn đẹp nổi phía trên đỉnh mái
    const badgePt = isoPt(fp.gx + fp.w * 0.5, fp.gy + fp.d * 0.35, deckElev + 34);
    const badgeText = building.shortName || building.name;
    ctx.save();
    ctx.font = '800 10.5px "Nunito", sans-serif';
    const bw = Math.max(92, ctx.measureText(badgeText).width + 24);
    fillPill(ctx, badgePt.x - bw / 2, badgePt.y - 10, bw, 20, ART.creamBg, 1.7, 10);
    ctx.fillStyle = ART.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, badgePt.x, badgePt.y + 0.5);
    ctx.restore();
  }

  function drawRoofIsoPlanter(ctx, gx, gy, w, d, deckElev, seed) {
    drawIsoBox(ctx, gx, gy, w, d, 7, {
      top: '#C7926A',
      left: '#B9825A',
      right: '#9F6D48',
    }, ART.outlineInner, deckElev);

    const p1 = isoPt(gx + w * 0.3, gy + d * 0.5, deckElev + 9);
    const p2 = isoPt(gx + w * 0.7, gy + d * 0.5, deckElev + 9);
    const pm = isoPt(gx + w * 0.5, gy + d * 0.5, deckElev + 13);

    ctx.save();
    setOutline(ctx, ART.outlineInner);
    ctx.fillStyle = ART.hedgeBody;
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, 5.5, 0, Math.PI * 2);
    ctx.arc(p2.x, p2.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.hedgeTop;
    ctx.beginPath();
    ctx.arc(pm.x, pm.y, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = seed % 2 === 0 ? '#F6B4C4' : '#FFE48E';
    ctx.beginPath();
    ctx.arc(pm.x - 3, pm.y - 1, 1.8, 0, Math.PI * 2);
    ctx.arc(pm.x + 3.5, pm.y + 0.5, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 11. QUẦNG SÁNG VÀNG ẤM BAN ĐÊM (Post-Atmosphere Layer)
  // ==========================================================================
  function drawHighriseNightGlows(ctx, lightPhase) {
    const nightStrength = Math.max(lightPhase.nightAlpha || 0, (lightPhase.duskAlpha || 0) * 0.35);
    if (nightStrength <= 0.02) return;

    const buildings = getBuildingsSafe();

    ctx.save();
    ctx.globalAlpha = clamp(nightStrength, 0, 1);
    ctx.globalCompositeOperation = 'screen';

    buildings.forEach((b) => {
      if (!b.unlocked) return;
      const layout = getLayoutForBuilding(b);
      const fp = layout.footprint;
      const totalFloors = Math.max(3, b.currentTotalFloors || 3);
      const plinthH = layout.plinthH || 12;
      const lobbyH = layout.lobbyH || 80;
      const floorH = layout.floorH || 74;

      let elev = plinthH;
      for (let f = 0; f < totalFloors; f += 1) {
        const h = f === 0 ? lobbyH : floorH;
        const mid = isoPt(fp.gx + fp.w * 0.5, fp.gy + fp.d * 0.5, elev + h * 0.48);
        drawWarmHalo(ctx, mid.x, mid.y, f === 0 ? 96 : 84, f === 0 ? 0.52 : 0.38);
        elev += h;
      }

      // Quầng sáng hắt xuống bậc tam cấp sảnh T0
      const entry = isoPt(fp.gx + fp.w * 0.5, fp.gy + fp.d + 0.45, 0);
      drawWarmEllipticalPool(ctx, entry.x, entry.y + 6, 72, 24, 0.32);
    });

    if (state.showAmenityPavilions) {
      const summary = global.HighriseCore?.getSummary?.();
      const amenities = summary?.amenities || {};
      ['restaurant', 'supermarket', 'gym'].forEach((aid) => {
        const pos = getAmenityWorldPos(aid, amenities[aid]);
        const fp = pos.footprint;
        const glowPt = isoPt(fp.gx + fp.w * 0.5, fp.gy + fp.d, 22);
        drawWarmHalo(ctx, glowPt.x, glowPt.y, 64, 0.48);
      });
    }

    BOULEVARD_PROPS.streetLamps.forEach((lamp) => {
      const pt = isoToWorld(lamp.gx, lamp.gy);
      const dir = lamp.flip ? -1 : 1;
      const lx = pt.x + dir * 11;
      drawWarmHalo(ctx, lx, pt.y - 51, 44, 0.68);
      drawWarmEllipticalPool(ctx, lx, pt.y + 2, 34, 17, 0.28);
    });

    ctx.restore();
  }

  function drawWarmHalo(ctx, x, y, radius, peakAlpha) {
    const grad = ctx.createRadialGradient(x, y, Math.max(2, radius * 0.08), x, y, radius);
    grad.addColorStop(0, `rgba(255, 232, 156, ${peakAlpha})`);
    grad.addColorStop(0.45, `rgba(255, 206, 122, ${(peakAlpha * 0.42).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 206, 122, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawWarmEllipticalPool(ctx, x, y, rx, ry, peakAlpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / Math.max(1, rx));
    const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grad.addColorStop(0, `rgba(255, 228, 152, ${peakAlpha})`);
    grad.addColorStop(0.6, `rgba(255, 208, 124, ${(peakAlpha * 0.35).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 208, 124, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 12. HIT-TEST ISOMETRIC & HOVER THỤ ĐỘNG (KHÔNG CHẶN ZOOM / PHÍM MŨI TÊN)
  // ==========================================================================
  function hitTest(worldX, worldY) {
    for (const [id, b] of state.boundsCache.entries()) {
      if (worldX < b.x || worldX > b.x + b.width || worldY < b.y || worldY > b.y + b.height) {
        continue;
      }
      if (!b.unlocked) {
        return { buildingId: id, zone: 'locked', unitId: null, floor: 0 };
      }

      // Kiểm tra từ tầng cao nhất xuống tầng thấp nhất theo hình thoi Isometric
      const units = b.unitRects || [];
      for (let i = units.length - 1; i >= 0; i -= 1) {
        const ur = units[i];
        if (
          (ur.poly && (pointInPoly(worldX, worldY, ur.poly) || pointInPoly(worldX, worldY + 34, ur.poly))) ||
          (worldX >= ur.x && worldX <= ur.x + ur.w && worldY >= ur.y && worldY <= ur.y + ur.h)
        ) {
          return {
            buildingId: id,
            zone: 'unit',
            unitId: ur.unitId,
            roomCode: ur.roomCode,
            floor: ur.floor,
          };
        }
      }

      const fds = b.floorDiamonds || [];
      if (fds.length > 0 && (pointInPoly(worldX, worldY, fds[0].poly) || pointInPoly(worldX, worldY + 34, fds[0].poly))) {
        return { buildingId: id, zone: 'lobby', unitId: null, floor: 0 };
      }
      return { buildingId: id, zone: 'building', unitId: null, floor: null };
    }
    return null;
  }

  function bindPassiveHover() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._highriseHoverBound) return;
    canvas._highriseHoverBound = true;

    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (!global.TownEngine || typeof global.TownEngine.screenToWorld !== 'function') return;
        const w = global.TownEngine.screenToWorld(e.clientX, e.clientY);
        const hit = hitTest(w.x, w.y);
        state.hoveredBuildingId = hit ? hit.buildingId : null;
      },
      { passive: true }
    );
  }

  // ==========================================================================
  // 13. ĐĂNG KÝ AN TOÀN VÀO window.TownEngine
  // ==========================================================================
  function collectHighriseDrawables(drawables, lightPhase) {
    if (!state.mapExpanded) {
      expandUnifiedTownWalkableArea();
    }
    updateAnimClock();
    syncLayoutWorldCoords();

    const buildings = getBuildingsSafe();

    drawables.push({
      sortKey: -40,
      draw: (c) => drawHighriseDistrictGround(c, buildings, lightPhase),
    });

    BOULEVARD_PROPS.flowerBeds.forEach((bed) => {
      drawables.push({ sortKey: bed.gx + bed.gy, draw: (c) => drawBoulevardFlowerBed(c, bed) });
    });
    BOULEVARD_PROPS.streetLamps.forEach((lamp) => {
      drawables.push({ sortKey: lamp.gx + lamp.gy, draw: (c) => drawBoulevardLamp(c, lamp, lightPhase) });
    });
    BOULEVARD_PROPS.stoneBenches.forEach((bench) => {
      drawables.push({ sortKey: bench.gx + bench.gy, draw: (c) => drawBoulevardStoneBench(c, bench) });
    });
    BOULEVARD_PROPS.trees.forEach((tree) => {
      drawables.push({ sortKey: tree.gx + tree.gy, draw: (c) => drawBoulevardTree(c, tree) });
    });

    // 3 tòa cao tầng chuẩn Isometric (sortKey theo mép trước footprint gx + w + gy + d)
    buildings.forEach((b) => {
      const layout = getLayoutForBuilding(b);
      const fp = layout.footprint;
      const sortKey = fp ? fp.gx + fp.w * 0.5 + fp.gy + fp.d : layout.isoGx + layout.isoGy;
      drawables.push({
        sortKey,
        draw: (c) => {
          if (b.unlocked) {
            drawUnlockedHighrise(c, b, layout, lightPhase);
          } else {
            drawLockedHighrisePlot(c, b, layout);
          }
        },
      });
    });

    // 3 tiện ích chân tòa nhà chuẩn Isometric
    if (state.showAmenityPavilions) {
      const summary = global.HighriseCore?.getSummary?.();
      const amenities = summary?.amenities || {};
      ['restaurant', 'supermarket', 'gym'].forEach((aid) => {
        const info = amenities[aid] || { level: 1 };
        const pos = getAmenityWorldPos(aid, info);
        const fp = pos.footprint;
        const sortKey = fp ? fp.gx + fp.w * 0.5 + fp.gy + fp.d : pos.isoGx + pos.isoGy;
        drawables.push({
          sortKey,
          draw: (c) => drawAmenityPavilion(c, aid, info, lightPhase),
        });
      });
    }
  }

  function registerIntoTownEngine() {
    if (state.registered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerDrawables !== 'function') return false;

    expandUnifiedTownWalkableArea();
    engine.registerDrawables(collectHighriseDrawables);
    if (typeof engine.registerPostAtmosphere === 'function') {
      engine.registerPostAtmosphere(drawHighriseNightGlows);
    }

    bindPassiveHover();
    state.registered = true;
    return true;
  }

  function bootstrap() {
    expandUnifiedTownWalkableArea();
    if (registerIntoTownEngine()) return;
    let tries = 0;
    const timer = global.setInterval(() => {
      tries += 1;
      expandUnifiedTownWalkableArea();
      if (registerIntoTownEngine() || tries >= 80) {
        global.clearInterval(timer);
      }
    }, 100);
  }

  // ==========================================================================
  // 14. XUẤT GLOBAL API: window.HighriseRender
  // ==========================================================================
  const HighriseRender = {
    ART: { ...ART },
    getLayoutConfig: () => {
      syncLayoutWorldCoords();
      return JSON.parse(JSON.stringify(BUILDING_LAYOUTS));
    },
    getAmenityLayoutConfig: () => {
      const out = {};
      Object.keys(AMENITY_LAYOUTS).forEach((k) => {
        out[k] = getAmenityWorldPos(k, null);
      });
      return out;
    },
    getWalkableBounds: () => {
      const m = getIsoMetrics();
      return {
        minGx: 0.35,
        maxGx: m.mapCols - 0.35,
        minGy: 0.35,
        maxGy: m.mapRows - 0.35,
        mapCols: m.mapCols,
        mapRows: m.mapRows,
      };
    },
    getBuildingBounds: (buildingId) => {
      const b = state.boundsCache.get(buildingId);
      return b ? JSON.parse(JSON.stringify(b)) : null;
    },
    getAllBounds: () => {
      const out = {};
      state.boundsCache.forEach((v, k) => {
        out[k] = JSON.parse(JSON.stringify(v));
      });
      return out;
    },
    hitTest,
    setShowAmenityPavilions: (visible) => {
      state.showAmenityPavilions = Boolean(visible);
    },
    isRegistered: () => state.registered,
    refresh: () => {
      expandUnifiedTownWalkableArea();
      if (!state.registered) registerIntoTownEngine();
    },
  };

  global.HighriseRender = HighriseRender;

  expandUnifiedTownWalkableArea();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
