/**
 * ============================================================================
 * COZY APARTMENT — ART FACILITIES: FOOD & DRINK (art-facilities-food.js)
 * ============================================================================
 * Module độc lập vẽ siêu chi tiết kiểu mặt cắt / kính trong suốt (Cutaway)
 * khớp chuẩn góc Isometric 2.5D của `window.TownEngine` cho 2 tiện ích Ẩm thực:
 *   1. Quán Ăn Ấm Cúng      (restaurant) — Mái hiên sọc kem-đỏ đất nung lượn sóng,
 *                                          đèn lồng giấy, bếp mở nồi nước dùng bốc khói,
 *                                          kệ gia vị, tủ kính trưng bày món ăn, bàn gỗ
 *                                          & ghế đẩu với bát mì / đĩa cơm nóng & đôi đũa.
 *   2. Quán Cà Phê Sân Vườn (cafe)       — Mặt tiền ấm cúng, bảng menu chữ A bằng gỗ,
 *                                          bồn hoa dọc thềm, quầy pha chế kính trong suốt
 *                                          với máy espresso bóng sáng & tủ bánh ngọt mini,
 *                                          sân vườn lát đá, bàn tròn, dù sọc pastel & tách cà phê.
 *
 * Kỹ thuật & Mỹ thuật:
 *   - Bảng màu đậm ấm dịu mắt, viền nâu cacao `#422E26` sắc nét (`1.6px`), đổ bóng 2–3 sắc độ.
 *   - Tuyệt đối KHÔNG dùng bóng làm mờ (blur) (chỉ dùng bóng oval / polygon bán trong suốt).
 *   - Bắt buộc dùng Offscreen Canvas Cache 2x cho toàn bộ kiến trúc & nội thất tĩnh (60fps);
 *     mỗi frame chỉ vẽ hoạt ảnh nhẹ (làn khói mỏng & ánh đèn đêm `screen`/`lighter`).
 *   - Đăng ký sẵn tọa độ ghế ngồi chính xác vào `window.FacilityHotspots.restaurant`
 *     và `window.FacilityHotspots.cafe`.
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ MỸ THUẬT & BẢNG MÀU ĐẬM ẤM DỊU MẮT
  // ==========================================================================
  const ART = {
    cacheScale: 2,
    outline: '#422E26',
    outlineW: 1.6,
    detailW: 1.2,
    fineW: 0.95,
    shadowFill: 'rgba(66, 46, 38, 0.16)',
    shadowSoft: 'rgba(66, 46, 38, 0.09)',
    shadowDeep: 'rgba(66, 46, 38, 0.22)',
    walkwayFill: '#F0E1C2',
    walkwayBorder: '#D5C09B',
    // Tông ấm Quán Ăn
    creamLit: '#FBF0DC',
    creamMid: '#EFE0C4',
    creamDark: '#D9C3A0',
    terracottaLit: '#D66B53',
    terracottaMid: '#C2553E',
    terracottaDark: '#9D3E2C',
    woodLit: '#D9A06C',
    woodMid: '#BC8150',
    woodDark: '#8F5B35',
    woodDeep: '#6E4427',
    // Tông ấm Quán Cà Phê
    latteLit: '#F8EDDC',
    latteMid: '#E9D6BC',
    latteDark: '#CEB696',
    mochaLit: '#9D6C4E',
    mochaMid: '#82563C',
    mochaDark: '#67422D',
    sageLit: '#9BC487',
    sageMid: '#7AA667',
    sageDark: '#5C854B',
    roseLit: '#EFAAB6',
    roseMid: '#DC8D9C',
    roseDark: '#BC6F7F',
    mintLit: '#A6D7C5',
    mintMid: '#82BBA7',
    mintDark: '#639C88',
    stoneLit: '#E7DAC4',
    stoneMid: '#D4C3A8',
    stoneDark: '#B8A589',
    glassDay: 'rgba(218, 239, 245, 0.34)',
    glassHighlight: 'rgba(255, 253, 247, 0.36)',
  };

  // ==========================================================================
  // 2. CẤU HÌNH 2 TIỆN ÍCH ẨM THỰC KHỚP BẢN ĐỒ window.TownEngine
  // ==========================================================================
  const FOOD_FACILITIES = [
    {
      id: 'restaurant',
      aliasIds: ['eatery', 'restaurant'],
      name: 'Quán Ăn Ấm Cúng',
      subtitle: 'Bếp Mở & Mì Nóng',
      icon: '🍜',
      gx: 9.20,
      gy: 14.48,
      w: 2.95,
      d: 2.08,
      baseElev: 5.5,
      reqStars: 1,
      reqSrsLv2: 0,
      walkwayConnect: { gx: 9.15, gy: 14.12, w: 3.58, d: 0.40 },
    },
    {
      id: 'cafe',
      aliasIds: ['cafe', 'coffee_garden'],
      name: 'Quán Cà Phê Sân Vườn',
      subtitle: 'Espresso & Bánh Ngọt',
      icon: '☕',
      gx: 20.15,
      gy: 14.48,
      w: 2.95,
      d: 2.08,
      baseElev: 5.5,
      reqStars: 3,
      reqSrsLv2: 18,
      walkwayConnect: { gx: 19.38, gy: 14.12, w: 3.78, d: 0.40 },
    },
  ];

  // Định nghĩa bàn ghế tĩnh & hotspot ngồi (dùng chung 1 nguồn tọa độ cho cả đồ họa và hotspot)
  const RESTAURANT_LAYOUT = {
    counterStools: [
      { id: 'rest_counter_1', gx: 9.88, gy: 15.86, facing: 'N', seatType: 'counter_stool', tableId: 'rest_counter' },
      { id: 'rest_counter_2', gx: 10.48, gy: 15.86, facing: 'N', seatType: 'counter_stool', tableId: 'rest_counter' },
    ],
    tables: [
      {
        id: 'rest_table_1',
        gx: 9.96,
        gy: 16.24,
        dish: 'noodle',
        seats: [
          { id: 'rest_t1_left', gx: 9.56, gy: 16.24, facing: 'E', seatType: 'stool' },
          { id: 'rest_t1_right', gx: 10.36, gy: 16.24, facing: 'W', seatType: 'stool' },
        ],
      },
      {
        id: 'rest_table_2',
        gx: 11.30,
        gy: 16.24,
        dish: 'rice',
        seats: [
          { id: 'rest_t2_left', gx: 10.90, gy: 16.24, facing: 'E', seatType: 'stool' },
          { id: 'rest_t2_right', gx: 11.70, gy: 16.24, facing: 'W', seatType: 'stool' },
        ],
      },
    ],
  };

  const CAFE_LAYOUT = {
    tables: [
      {
        id: 'cafe_table_1',
        gx: 20.96,
        gy: 16.20,
        umbrellaTheme: 'rose',
        seats: [
          { id: 'cafe_t1_left', gx: 20.54, gy: 16.20, facing: 'E', seatType: 'garden_chair' },
          { id: 'cafe_t1_right', gx: 21.38, gy: 16.20, facing: 'W', seatType: 'garden_chair' },
        ],
      },
      {
        id: 'cafe_table_2',
        gx: 22.28,
        gy: 16.20,
        umbrellaTheme: 'mint',
        seats: [
          { id: 'cafe_t2_left', gx: 21.86, gy: 16.20, facing: 'E', seatType: 'garden_chair' },
          { id: 'cafe_t2_right', gx: 22.70, gy: 16.20, facing: 'W', seatType: 'garden_chair' },
        ],
      },
    ],
  };

  const manualUnlockOverrides = new Map();
  let hoveredFacilityId = null;

  // ==========================================================================
  // 3. HÌNH HỌC ISOMETRIC 2.5D & CÔNG CỤ VẼ KHÔNG DÙNG bóng làm mờ (blur)
  // ==========================================================================
  function getTimeSec() {
    return (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001;
  }

  function iso(gx, gy, elev = 0) {
    const engine = global.TownEngine;
    if (engine && typeof engine.isoToWorld === 'function') {
      const pt = engine.isoToWorld(gx, gy);
      return { x: pt.x, y: pt.y - elev };
    }
    return {
      x: (gx - gy) * 46,
      y: (gx + gy) * 23 - elev,
    };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpPt(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  function setOutline(ctx, width = ART.outlineW, color = ART.outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, rr);
    } else {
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
    }
  }

  function fillPoly(ctx, pts, fill, strokeW = 0, strokeColor = ART.outline) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setOutline(ctx, strokeW, strokeColor);
      ctx.stroke();
    }
  }

  function drawIsoQuad(ctx, gx, gy, w, d, fill, strokeW = 0, elev = 0, strokeColor = ART.outline) {
    const p0 = iso(gx, gy, elev);
    const p1 = iso(gx + w, gy, elev);
    const p2 = iso(gx + w, gy + d, elev);
    const p3 = iso(gx, gy + d, elev);
    fillPoly(ctx, [p0, p1, p2, p3], fill, strokeW, strokeColor);
    return [p0, p1, p2, p3];
  }

  function drawIsoBox(ctx, gx, gy, w, d, h, colors, strokeW = ART.outlineW, baseElev = 0) {
    const top = [
      iso(gx, gy, baseElev + h),
      iso(gx + w, gy, baseElev + h),
      iso(gx + w, gy + d, baseElev + h),
      iso(gx, gy + d, baseElev + h),
    ];
    const leftFace = [
      iso(gx, gy + d, baseElev + h),
      iso(gx + w, gy + d, baseElev + h),
      iso(gx + w, gy + d, baseElev),
      iso(gx, gy + d, baseElev),
    ];
    const rightFace = [
      iso(gx + w, gy + d, baseElev + h),
      iso(gx + w, gy, baseElev + h),
      iso(gx + w, gy, baseElev),
      iso(gx + w, gy + d, baseElev),
    ];
    if (colors.left) fillPoly(ctx, leftFace, colors.left, strokeW);
    if (colors.right) fillPoly(ctx, rightFace, colors.right, strokeW);
    if (colors.top) fillPoly(ctx, top, colors.top, strokeW);
  }

  function drawSouthPanel(ctx, gx, gyFace, w, zBot, zTop, fill, strokeW = ART.detailW, strokeColor = ART.outline) {
    const pts = [
      iso(gx, gyFace, zTop),
      iso(gx + w, gyFace, zTop),
      iso(gx + w, gyFace, zBot),
      iso(gx, gyFace, zBot),
    ];
    fillPoly(ctx, pts, fill, strokeW, strokeColor);
    return pts;
  }

  function drawEastPanel(ctx, gxFace, gy, d, zBot, zTop, fill, strokeW = ART.detailW, strokeColor = ART.outline) {
    const pts = [
      iso(gxFace, gy + d, zTop),
      iso(gxFace, gy, zTop),
      iso(gxFace, gy, zBot),
      iso(gxFace, gy + d, zBot),
    ];
    fillPoly(ctx, pts, fill, strokeW, strokeColor);
    return pts;
  }

  // Bóng đổ oval bán trong suốt (TUYỆT ĐỐI không dùng bóng làm mờ (blur))
  function drawOvalShadow(ctx, x, y, rx, ry, fill = ART.shadowFill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSoftGroundShadow(ctx, gx, gy, w, d, padX = 0.20, padY = 0.20) {
    drawIsoQuad(ctx, gx + 0.14, gy + 0.14, w + padX, d + padY, ART.shadowFill, 0, 0);
    const c = iso(gx + w * 0.5 + 0.12, gy + d * 0.5 + 0.14, 0);
    drawOvalShadow(ctx, c.x, c.y + 3, (w + d) * 23, (w + d) * 10.5, ART.shadowSoft);
  }

  function drawConnectingWalkway(ctx, rect) {
    if (!rect) return;
    drawIsoQuad(ctx, rect.gx, rect.gy, rect.w, rect.d, ART.walkwayBorder, 0, 0);
    const pad = 0.07;
    if (rect.w > pad * 2 && rect.d > pad * 2) {
      drawIsoQuad(ctx, rect.gx + pad, rect.gy + pad, rect.w - pad * 2, rect.d - pad * 2, ART.walkwayFill, 0, 0);
    }
  }

  // ==========================================================================
  // 4. HỆ THỐNG OFFSCREEN CANVAS CACHE 2X (GIỮ MƯỢT 60FPS)
  // ==========================================================================
  const offscreenCache = new Map();

  function createOffscreenCanvas(pixelW, pixelH) {
    if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.ceil(pixelW));
      c.height = Math.max(1, Math.ceil(pixelH));
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(Math.max(1, Math.ceil(pixelW)), Math.max(1, Math.ceil(pixelH)));
    }
    return null;
  }

  /**
   * Tạo hoặc lấy lại bản cache 2x cho một khối kiến trúc/nội thất tĩnh.
   * boundsWorld: { minX, minY, maxX, maxY } theo hệ tọa độ World của TownEngine.
   */
  function getOrBuildStaticCache2x(cacheKey, boundsWorld, drawFn) {
    const existing = offscreenCache.get(cacheKey);
    if (existing) return existing;

    const scale = ART.cacheScale; // 2x HiDPI
    const pad = 18;
    const minX = Math.floor(boundsWorld.minX - pad);
    const minY = Math.floor(boundsWorld.minY - pad);
    const width = Math.ceil(boundsWorld.maxX - boundsWorld.minX + pad * 2);
    const height = Math.ceil(boundsWorld.maxY - boundsWorld.minY + pad * 2);

    const canvas = createOffscreenCanvas(width * scale, height * scale);
    if (!canvas) return null;

    const cctx = canvas.getContext('2d');
    if (!cctx) return null;

    cctx.save();
    cctx.scale(scale, scale);
    cctx.translate(-minX, -minY);
    cctx.lineCap = 'round';
    cctx.lineJoin = 'round';
    drawFn(cctx);
    cctx.restore();

    const entry = {
      canvas,
      minX,
      minY,
      width,
      height,
      scale,
    };
    offscreenCache.set(cacheKey, entry);
    return entry;
  }

  function blitStaticCache(ctx, entry) {
    if (!entry || !entry.canvas) return;
    ctx.drawImage(entry.canvas, entry.minX, entry.minY, entry.width, entry.height);
  }

  function computeIsoBounds(gx, gy, w, d, maxElev, extraPadX = 36, extraPadTop = 44, extraPadBot = 28) {
    const corners = [
      iso(gx, gy, 0),
      iso(gx + w, gy, 0),
      iso(gx + w, gy + d, 0),
      iso(gx, gy + d, 0),
      iso(gx, gy, maxElev),
      iso(gx + w, gy, maxElev),
      iso(gx + w, gy + d, maxElev),
      iso(gx, gy + d, maxElev),
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of corners) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      minX: minX - extraPadX,
      maxX: maxX + extraPadX,
      minY: minY - extraPadTop,
      maxY: maxY + extraPadBot,
    };
  }

  // ==========================================================================
  // 5. ĐĂNG KÝ TỌA ĐỘ GHẾ NGỒI VÀO window.FacilityHotspots
  // ==========================================================================
  function registerFacilityHotspots() {
    global.FacilityHotspots = global.FacilityHotspots || {};

    const restBase = FOOD_FACILITIES[0].baseElev;
    const cafeBase = FOOD_FACILITIES[1].baseElev;

    const restSeats = [];
    for (const cs of RESTAURANT_LAYOUT.counterStools) {
      const worldPt = iso(cs.gx, cs.gy, restBase);
      restSeats.push({
        id: cs.id,
        facility: 'restaurant',
        tableId: cs.tableId,
        seatType: cs.seatType,
        activity: 'eating',
        facing: cs.facing,
        gx: cs.gx,
        gy: cs.gy,
        elev: restBase,
        x: Math.round(worldPt.x * 100) / 100,
        y: Math.round(worldPt.y * 100) / 100,
        occupied: false,
      });
    }
    for (const tbl of RESTAURANT_LAYOUT.tables) {
      for (const s of tbl.seats) {
        const worldPt = iso(s.gx, s.gy, restBase);
        restSeats.push({
          id: s.id,
          facility: 'restaurant',
          tableId: tbl.id,
          seatType: s.seatType,
          dish: tbl.dish,
          activity: 'eating',
          facing: s.facing,
          gx: s.gx,
          gy: s.gy,
          elev: restBase,
          x: Math.round(worldPt.x * 100) / 100,
          y: Math.round(worldPt.y * 100) / 100,
          occupied: false,
        });
      }
    }

    const cafeSeats = [];
    for (const tbl of CAFE_LAYOUT.tables) {
      for (const s of tbl.seats) {
        const worldPt = iso(s.gx, s.gy, cafeBase);
        cafeSeats.push({
          id: s.id,
          facility: 'cafe',
          tableId: tbl.id,
          seatType: s.seatType,
          umbrellaTheme: tbl.umbrellaTheme,
          activity: 'drinking_coffee',
          facing: s.facing,
          gx: s.gx,
          gy: s.gy,
          elev: cafeBase,
          x: Math.round(worldPt.x * 100) / 100,
          y: Math.round(worldPt.y * 100) / 100,
          occupied: false,
        });
      }
    }

    global.FacilityHotspots.restaurant = restSeats;
    global.FacilityHotspots.cafe = cafeSeats;
    return global.FacilityHotspots;
  }

  // Khởi tạo ngay lập tức để các module khác (AI cư dân / pathfinding) đọc được ngay
  registerFacilityHotspots();

  // ==========================================================================
  // 6. KIỂM TRA ĐIỀU KIỆN MỞ KHÓA & PHA ÁNH SÁNG NGÀY/ĐÊM
  // ==========================================================================
  function getCityStars() {
    if (global.TOWN_STATE && Number.isFinite(global.TOWN_STATE.level)) {
      return Math.max(1, Math.floor(global.TOWN_STATE.level));
    }
    const bridgeState = global.CozyBridge?.getState?.();
    if (bridgeState && Number.isFinite(bridgeState.buildingLevel)) {
      return Math.max(1, Math.floor(bridgeState.buildingLevel));
    }
    return 1;
  }

  function getSrsLv2Count() {
    if (global.BuildingEngine && typeof global.BuildingEngine.getSrsLv2Count === 'function') {
      return Math.max(0, Number(global.BuildingEngine.getSrsLv2Count()) || 0);
    }
    if (global.SRS && typeof global.SRS.getAllWords === 'function') {
      try {
        return global.SRS.getAllWords().filter((w) => (w.reps || 0) >= 2).length;
      } catch {
        return 0;
      }
    }
    return 0;
  }

  function isFacilityUnlocked(f) {
    if (!f) return false;
    if (manualUnlockOverrides.has(f.id)) {
      return Boolean(manualUnlockOverrides.get(f.id));
    }
    // Nếu không có TOWN_STATE (chạy độc lập / demo), mặc định mở sẵn để hiển thị trọn vẹn
    if (!global.TOWN_STATE && !global.PublicBuildingsEngine) {
      return true;
    }
    for (const key of f.aliasIds) {
      if (typeof global.PublicBuildingsEngine?.isUnlocked === 'function') {
        const ext = global.PublicBuildingsEngine.isUnlocked(key);
        if (typeof ext === 'boolean') return ext;
      }
      const townPub = global.TOWN_STATE?.publicBuildings?.[key];
      if (townPub && typeof townPub.unlocked === 'boolean') {
        return townPub.unlocked;
      }
      if (Array.isArray(global.TOWN_STATE?.unlockedPublicBuildings)) {
        if (global.TOWN_STATE.unlockedPublicBuildings.includes(key)) return true;
      }
    }
    return getCityStars() >= f.reqStars && getSrsLv2Count() >= f.reqSrsLv2;
  }

  function getNightGlowStrength(lightPhase) {
    if (!lightPhase) return 0;
    const night = Number(lightPhase.nightAlpha) || 0;
    const dusk = Number(lightPhase.duskAlpha) || 0;
    return Math.max(0, Math.min(1, night + dusk * 0.45));
  }

  // ==========================================================================
  // 7. TIỆN ÍCH VẼ HOẠT ẢNH NHẸ MỖI FRAME (KHÓI MỎNG & ÁNH ĐÈN ĐÊM)
  // ==========================================================================
  function drawSteamWisp(ctx, x, y, t, phaseOffset, height = 16, amp = 2.4, alpha = 0.58) {
    const cyc = (t * 0.55 + phaseOffset) % 1;
    const fade = Math.sin(cyc * Math.PI) * alpha;
    if (fade <= 0.02) return;

    const rise = cyc * height;
    const sway1 = Math.sin(t * 2.8 + phaseOffset * 6.2) * amp;
    const sway2 = Math.cos(t * 2.3 + phaseOffset * 4.7) * (amp * 0.75);

    ctx.save();
    ctx.strokeStyle = `rgba(255, 252, 245, ${fade.toFixed(3)})`;
    ctx.lineWidth = 1.45 - cyc * 0.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - rise * 0.15);
    ctx.bezierCurveTo(
      x + sway1,
      y - rise * 0.45,
      x - sway2,
      y - rise * 0.78,
      x + sway1 * 0.45,
      y - rise
    );
    ctx.stroke();
    ctx.restore();
  }

  function drawWarmLightHalo(ctx, x, y, radius, alpha, ryRatio = 1, composite = 'screen') {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = composite;
    ctx.translate(x, y);
    if (ryRatio !== 1) ctx.scale(1, ryRatio);
    const g = ctx.createRadialGradient(0, 0, Math.max(1.5, radius * 0.08), 0, 0, radius);
    g.addColorStop(0, `rgba(255, 238, 170, ${(0.72 * alpha).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(255, 205, 112, ${(0.32 * alpha).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 185, 85, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 8. TIỆN ÍCH 1: QUÁN ĂN ẤM CÚNG (MẶT CẮT BẾP MỞ + MÁI HIÊN SỌC + BÀN GHẾ)
  // ==========================================================================
  function paintRestaurantBaseStatic(ctx, b) {
    const baseElev = b.baseElev;

    // 8.1 Lối nối vỉa hè + bóng đổ mềm dưới đất + nền lát gạch đất nung kem ấm
    drawConnectingWalkway(ctx, b.walkwayConnect);
    drawSoftGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.22);

    drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
      top: '#F1DFC1',
      left: '#D7BC95',
      right: '#BD9F77',
    }, ART.outlineW, 0);

    // Gạch sân ấm xen kẽ 2 sắc độ
    const cols = 6;
    const rows = 4;
    const tw = b.w / cols;
    const td = b.d / rows;
    for (let ix = 0; ix < cols; ix++) {
      for (let iy = 0; iy < rows; iy++) {
        if ((ix + iy) % 2 === 0) {
          drawIsoQuad(
            ctx,
            b.gx + ix * tw + 0.025,
            b.gy + iy * td + 0.025,
            tw - 0.05,
            td - 0.05,
            'rgba(214, 179, 134, 0.36)',
            0,
            baseElev
          );
        }
      }
    }

    // 8.2 Khối Quán Ăn chính (Mặt cắt / Kính trong suốt nhìn xuyên bếp mở)
    const bx = b.gx + 0.08;
    const by = b.gy + 0.06;
    const bw = b.w - 0.16;
    const bd = 1.18;
    const wallH = 44;

    // Thân quán 3 sắc độ kem ấm
    drawIsoBox(ctx, bx, by, bw, bd, wallH, {
      top: ART.creamLit,
      left: ART.creamMid,
      right: ART.creamDark,
    }, ART.outlineW, baseElev);

    // Ốp chân tường gỗ nâu mật ong 2 sắc độ
    drawSouthPanel(ctx, bx, by + bd, bw, baseElev, baseElev + 11.5, ART.woodMid, ART.detailW);
    drawEastPanel(ctx, bx + bw, by, bd, baseElev, baseElev + 11.5, ART.woodDark, ART.detailW);

    // Nan gỗ dọc ốp chân tường
    ctx.save();
    setOutline(ctx, ART.fineW, 'rgba(66, 46, 38, 0.32)');
    for (let i = 1; i < 10; i++) {
      const ux = bx + (bw * i) / 10;
      const pT = iso(ux, by + bd, baseElev + 11.5);
      const pB = iso(ux, by + bd, baseElev);
      ctx.beginPath();
      ctx.moveTo(pT.x, pT.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }
    ctx.restore();

    // ===== KHU BẾP MỞ NHÌN XUYÊN QUA QUẦY GỖ (CUTAWAY INTERIOR) =====
    const winX = bx + 0.14;
    const winW = 1.76;
    const winZBot = baseElev + 12.0;
    const winZTop = baseElev + 33.5;

    // Khung gỗ dày bao quanh ô mặt cắt bếp mở
    drawSouthPanel(ctx, winX - 0.05, by + bd + 0.008, winW + 0.10, winZBot - 1.2, winZTop + 1.4, ART.woodDeep, ART.outlineW);

    // Nền tường bếp bên trong màu kem vàng ấm (tạo chiều sâu không gian bếp)
    const winPts = drawSouthPanel(ctx, winX, by + bd + 0.015, winW, winZBot, winZTop, '#F6E4C5', ART.detailW);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(winPts[0].x, winPts[0].y);
    ctx.lineTo(winPts[1].x, winPts[1].y);
    ctx.lineTo(winPts[2].x, winPts[2].y);
    ctx.lineTo(winPts[3].x, winPts[3].y);
    ctx.closePath();
    ctx.clip();

    // Mảng gạch ốp tường bếp màu vàng kem-đất nung nhạt ở nửa dưới
    drawSouthPanel(ctx, winX, by + bd + 0.018, winW, winZBot, winZBot + 11.0, '#E9CEAA', 0);
    // Đường ron gạch ngang mảnh bên trong bếp
    setOutline(ctx, 0.75, 'rgba(66, 46, 38, 0.16)');
    for (const hz of [winZBot + 5.5, winZBot + 11.0]) {
      const a = iso(winX, by + bd + 0.02, hz);
      const c = iso(winX + winW, by + bd + 0.02, hz);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }

    // 1) KỆ GIA VỊ GỖ TREO TƯỜNG TRONG BẾP MỞ (bên trái phía trên)
    const rackX = winX + 0.12;
    const rackW = 0.72;
    const rackZ = winZBot + 14.2;
    drawSouthPanel(ctx, rackX, by + bd + 0.022, rackW, rackZ - 1.5, rackZ, ART.woodDark, ART.fineW);
    const spiceColors = ['#D2523E', '#EAB54E', '#6A4735', '#7EA966', '#FAF2E4'];
    for (let s = 0; s < spiceColors.length; s++) {
      const sp = iso(rackX + 0.08 + s * 0.135, by + bd + 0.024, rackZ + 0.2);
      ctx.fillStyle = spiceColors[s];
      setOutline(ctx, 0.9);
      roundRectPath(ctx, sp.x - 2.3, sp.y - 5.2, 4.6, 5.2, 1.3);
      ctx.fill();
      ctx.stroke();
      // Nắp lọ gia vị gỗ
      ctx.fillStyle = '#9C6842';
      ctx.fillRect(sp.x - 1.8, sp.y - 6.4, 3.6, 1.4);
    }

    // 2) BẾP & NỒI NƯỚC DÙNG LỚN (đặt bên trái quầy bếp mở)
    const potBasePt = iso(winX + 0.44, by + bd + 0.026, winZBot + 4.8);
    // Mặt bếp ga/đá sẫm màu
    drawSouthPanel(ctx, winX + 0.16, by + bd + 0.022, 0.56, winZBot + 1.2, winZBot + 4.6, '#5D4C45', ART.fineW);
    // Thân nồi inox / đồng ấm 2 sắc độ
    ctx.fillStyle = '#D7C4AE';
    setOutline(ctx, 1.25);
    roundRectPath(ctx, potBasePt.x - 8.5, potBasePt.y - 9.5, 17, 9.5, 2.2);
    ctx.fill();
    ctx.stroke();
    // Mảng bóng cạnh phải nồi
    ctx.fillStyle = '#B59E86';
    ctx.fillRect(potBasePt.x + 2.5, potBasePt.y - 8.8, 5.2, 8.2);
    // Quai nồi 2 bên
    setOutline(ctx, 1.2);
    ctx.beginPath();
    ctx.moveTo(potBasePt.x - 8.5, potBasePt.y - 6.5);
    ctx.lineTo(potBasePt.x - 10.6, potBasePt.y - 6.5);
    ctx.moveTo(potBasePt.x + 8.5, potBasePt.y - 6.5);
    ctx.lineTo(potBasePt.x + 10.6, potBasePt.y - 6.5);
    ctx.stroke();
    // Miệng nồi & nước dùng vàng óng thơm phức
    ctx.fillStyle = '#E6B254';
    setOutline(ctx, 1.1);
    ctx.beginPath();
    ctx.ellipse(potBasePt.x, potBasePt.y - 9.5, 8.4, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Muôi múc nước dùng gác nghiêng
    setOutline(ctx, 1.3, '#6F4E37');
    ctx.beginPath();
    ctx.moveTo(potBasePt.x + 1.5, potBasePt.y - 9.5);
    ctx.lineTo(potBasePt.x + 7.5, potBasePt.y - 15.2);
    ctx.stroke();

    // 3) TỦ KÍNH TRƯNG BÀY MÓN ĂN NHIỀU MÀU (bên phải quầy bếp mở)
    const caseX = winX + 0.92;
    const caseW = 0.74;
    const caseZBot = winZBot + 2.0;
    const caseZTop = winZBot + 13.8;
    // Khung tủ gỗ + nền khay ấm
    drawSouthPanel(ctx, caseX, by + bd + 0.023, caseW, caseZBot, caseZTop, '#F7EAD2', 1.15);
    // Kệ chia 2 tầng bên trong tủ trưng bày
    const midShelfZ = (caseZBot + caseZTop) * 0.5;
    drawSouthPanel(ctx, caseX + 0.03, by + bd + 0.025, caseW - 0.06, midShelfZ - 0.9, midShelfZ + 0.4, ART.woodMid, 0.85);

    // Các khay món ăn nhiều màu sắc (tầng trên: thịt kho nâu cánh gián, trứng vàng, rau xanh; tầng dưới: tôm đỏ cam, đậu hũ vàng, dưa chua)
    const trays = [
      { ox: 0.14, z: midShelfZ + 2.2, col: '#B95A3B', garnish: '#82B567' },
      { ox: 0.37, z: midShelfZ + 2.2, col: '#E8BC58', garnish: '#D66148' },
      { ox: 0.60, z: midShelfZ + 2.2, col: '#6EA45A', garnish: '#F7E7B7' },
      { ox: 0.14, z: caseZBot + 2.4, col: '#DE7753', garnish: '#FAF2DE' },
      { ox: 0.37, z: caseZBot + 2.4, col: '#D99E4E', garnish: '#6EA45A' },
      { ox: 0.60, z: caseZBot + 2.4, col: '#E48B96', garnish: '#F2D27A' },
    ];
    for (const tr of trays) {
      const tp = iso(caseX + tr.ox, by + bd + 0.027, tr.z);
      // Khay sứ trắng viền nâu
      ctx.fillStyle = '#FFFDF7';
      setOutline(ctx, 0.9);
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y, 4.6, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Món ăn đầy đặn nhiều màu
      ctx.fillStyle = tr.col;
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y - 0.8, 3.6, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tr.garnish;
      ctx.beginPath();
      ctx.arc(tp.x - 1.0, tp.y - 1.2, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mặt kính phủ bóng chéo cho tủ trưng bày món ăn
    drawSouthPanel(ctx, caseX, by + bd + 0.029, caseW, caseZBot, caseZTop, 'rgba(222, 244, 250, 0.28)', 1.15);

    // 4) Đèn thả trần ấm bên trong bếp mở
    for (const lx of [winX + 0.48, winX + 1.28]) {
      const topL = iso(lx, by + bd + 0.028, winZTop);
      const shadeL = iso(lx, by + bd + 0.028, winZTop - 4.8);
      setOutline(ctx, 1.05);
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(shadeL.x, shadeL.y);
      ctx.stroke();
      ctx.fillStyle = ART.terracottaLit;
      ctx.beginPath();
      ctx.moveTo(shadeL.x - 4.5, shadeL.y + 2.4);
      ctx.quadraticCurveTo(shadeL.x, shadeL.y - 2.6, shadeL.x + 4.5, shadeL.y + 2.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE799';
      ctx.beginPath();
      ctx.arc(shadeL.x, shadeL.y + 2.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5) Vệt phản chiếu kính trong suốt mặt tiền bếp mở
    const s1 = lerpPt(winPts[0], winPts[1], 0.08);
    const s2 = lerpPt(winPts[0], winPts[1], 0.19);
    const s3 = lerpPt(winPts[3], winPts[2], 0.13);
    const s4 = lerpPt(winPts[3], winPts[2], 0.02);
    fillPoly(ctx, [s1, s2, s3, s4], ART.glassHighlight, 0);

    const s5 = lerpPt(winPts[0], winPts[1], 0.68);
    const s6 = lerpPt(winPts[0], winPts[1], 0.74);
    const s7 = lerpPt(winPts[3], winPts[2], 0.67);
    const s8 = lerpPt(winPts[3], winPts[2], 0.61);
    fillPoly(ctx, [s5, s6, s7, s8], 'rgba(255, 253, 247, 0.22)', 0);
    ctx.restore();

    // Viền lại khung cửa kính bếp mở
    fillPoly(ctx, winPts, null, ART.detailW);

    // QUẦY GỖ PHỤC VỤ NHÔ RA PHÍA TRƯỚC BẾP MỞ (3 sắc độ gỗ ấm)
    drawIsoBox(ctx, winX - 0.06, by + bd, winW + 0.12, 0.24, 3.6, {
      top: ART.woodLit,
      left: ART.woodMid,
      right: ART.woodDark,
    }, ART.outlineW, baseElev + 10.6);

    // Ống đũa & lọ tương ớt đặt gọn trên quầy gỗ
    const chopHolder = iso(winX + 0.18, by + bd + 0.12, baseElev + 14.2);
    ctx.fillStyle = '#C9614B';
    setOutline(ctx, 1.0);
    roundRectPath(ctx, chopHolder.x - 2.4, chopHolder.y - 5.0, 4.8, 5.2, 1.2);
    ctx.fill();
    ctx.stroke();
    setOutline(ctx, 0.9, '#7B4F30');
    ctx.beginPath();
    ctx.moveTo(chopHolder.x - 1.0, chopHolder.y - 5.0);
    ctx.lineTo(chopHolder.x - 2.0, chopHolder.y - 8.2);
    ctx.moveTo(chopHolder.x + 1.0, chopHolder.y - 5.0);
    ctx.lineTo(chopHolder.x + 1.8, chopHolder.y - 8.0);
    ctx.stroke();

    // Cửa gỗ ấm có ô kính bên phải mặt tiền
    const doorX = bx + 2.04;
    const doorW = 0.64;
    drawSouthPanel(ctx, doorX, by + bd + 0.01, doorW, baseElev, baseElev + 32.5, ART.woodDark, ART.outlineW);
    drawSouthPanel(ctx, doorX + 0.09, by + bd + 0.018, doorW - 0.18, baseElev + 14.0, baseElev + 29.8, '#F6DFB7', ART.detailW);
    // Rèm noren nhỏ trên cửa gỗ
    drawSouthPanel(ctx, doorX + 0.10, by + bd + 0.022, doorW - 0.20, baseElev + 24.8, baseElev + 29.6, ART.terracottaMid, 1.0);
    const knob = iso(doorX + 0.14, by + bd + 0.024, baseElev + 13.0);
    ctx.fillStyle = '#F2C97D';
    setOutline(ctx, 1.05);
    ctx.beginPath();
    ctx.arc(knob.x, knob.y, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cửa sổ hông nhỏ phía Đông
    drawEastPanel(ctx, bx + bw + 0.01, by + 0.24, 0.68, baseElev + 15.0, baseElev + 30.0, ART.woodDeep, ART.detailW);
    drawEastPanel(ctx, bx + bw + 0.018, by + 0.30, 0.56, baseElev + 16.4, baseElev + 28.6, '#F4DFBC', 1.1);

    // Mái ngói đất nung 2 mái dốc ấm áp
    const roofBaseZ = baseElev + wallH;
    const ov = 0.14;
    const peakZ = roofBaseZ + 19;
    const rL = iso(bx - ov, by + bd * 0.44, peakZ);
    const rR = iso(bx + bw + ov, by + bd * 0.44, peakZ);
    const eBL = iso(bx - ov, by - ov, roofBaseZ - 1);
    const eBR = iso(bx + bw + ov, by - ov, roofBaseZ - 1);
    const eFL = iso(bx - ov, by + bd + ov, roofBaseZ - 1);
    const eFR = iso(bx + bw + ov, by + bd + ov, roofBaseZ - 1);

    fillPoly(ctx, [rL, rR, eBR, eBL], ART.terracottaDark, ART.outlineW);
    fillPoly(ctx, [rL, rR, eFR, eFL], ART.terracottaMid, ART.outlineW);
    // Mảng sáng đón nắng dọc sống mái trước
    const midFL = lerpPt(rL, eFL, 0.38);
    const midFR = lerpPt(rR, eFR, 0.38);
    fillPoly(ctx, [rL, rR, midFR, midFL], ART.terracottaLit, 0);
    // Gân ngói đều đặn
    ctx.save();
    setOutline(ctx, 1.05, 'rgba(66, 46, 38, 0.24)');
    for (let i = 1; i <= 6; i++) {
      const k = i / 7;
      const a = lerpPt(rL, rR, k);
      const c = lerpPt(eFL, eFR, k);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    ctx.restore();
    fillPoly(ctx, [rL, rR, eFR, eFL], null, ART.outlineW);
    fillPoly(ctx, [rR, eBR, eFR], ART.creamLit, ART.outlineW);

    // Ống khói bếp nhỏ trên mái
    drawIsoBox(ctx, bx + 0.30, by + 0.16, 0.32, 0.32, 12.5, {
      top: ART.creamLit,
      left: ART.creamMid,
      right: ART.creamDark,
    }, 1.35, peakZ - 7);

    // ===== MÁI HIÊN KẺ SỌC KEM – ĐỎ ĐẤT NUNG CÓ VIỀN LƯỢN SÓNG =====
    const awnDepth = 0.56;
    const awnTopZ = baseElev + 38.0;
    const awnFrontZ = baseElev + 29.2;
    const stripes = 8;
    const awnStartX = bx - 0.04;
    const awnTotalW = bw + 0.08;
    const stripeW = awnTotalW / stripes;

    // Bóng đổ mái hiên bán trong suốt lên mặt tường
    drawSouthPanel(ctx, bx, by + bd + 0.005, bw, baseElev + 24.5, baseElev + 36.5, ART.shadowSoft, 0);

    for (let i = 0; i < stripes; i++) {
      const sx = awnStartX + i * stripeW;
      const isTerra = i % 2 === 0;
      const topCol = isTerra ? ART.terracottaLit : ART.creamLit;
      const flapCol = isTerra ? ART.terracottaDark : ART.creamDark;

      const pTL = iso(sx, by + bd, awnTopZ);
      const pTR = iso(sx + stripeW, by + bd, awnTopZ);
      const pFR = iso(sx + stripeW, by + bd + awnDepth, awnFrontZ);
      const pFL = iso(sx, by + bd + awnDepth, awnFrontZ);

      fillPoly(ctx, [pTL, pTR, pFR, pFL], topCol, 1.25);

      // Diềm viền lượn sóng mềm mại phía trước mái hiên
      const pMid = lerpPt(pFL, pFR, 0.5);
      ctx.beginPath();
      ctx.moveTo(pFL.x, pFL.y);
      ctx.lineTo(pFR.x, pFR.y);
      ctx.lineTo(pFR.x, pFR.y + 4.4);
      ctx.quadraticCurveTo(pMid.x, pMid.y + 9.4, pFL.x, pFL.y + 4.4);
      ctx.closePath();
      ctx.fillStyle = flapCol;
      ctx.fill();
      setOutline(ctx, 1.35);
      ctx.stroke();
    }

    // Viền bao ngoài sắc nét 1.6px cho mái hiên & mặt hông tam giác
    fillPoly(
      ctx,
      [
        iso(awnStartX, by + bd, awnTopZ),
        iso(awnStartX + awnTotalW, by + bd, awnTopZ),
        iso(awnStartX + awnTotalW, by + bd + awnDepth, awnFrontZ),
        iso(awnStartX, by + bd + awnDepth, awnFrontZ),
      ],
      null,
      ART.outlineW
    );
    fillPoly(
      ctx,
      [
        iso(awnStartX + awnTotalW, by + bd, awnTopZ),
        iso(awnStartX + awnTotalW, by + bd + awnDepth, awnFrontZ),
        iso(awnStartX + awnTotalW, by + bd, awnFrontZ),
      ],
      ART.terracottaDark,
      1.4
    );

    // ===== DÂY TREO ĐÈN LỒNG GIẤY TRÒN NHỎ DỌC MÉP MÁI HIÊN (PHẦN TĨNH) =====
    const lanternCount = 5;
    for (let i = 0; i < lanternCount; i++) {
      const frac = (i + 0.5) / lanternCount;
      const lx = awnStartX + 0.14 + (awnTotalW - 0.28) * frac;
      const lp = iso(lx, by + bd + awnDepth - 0.02, awnFrontZ - 1.2);

      // Dây treo mảnh
      setOutline(ctx, 1.1);
      ctx.beginPath();
      ctx.moveTo(lp.x, lp.y);
      ctx.lineTo(lp.x, lp.y + 4.2);
      ctx.stroke();

      // Thân đèn lồng giấy tròn 2 sắc độ (xen kẽ vàng kem ấm & đỏ đất nung dịu)
      const isWarmRed = i % 2 === 0;
      ctx.fillStyle = isWarmRed ? '#DE6F56' : '#F8DF9D';
      setOutline(ctx, 1.35);
      ctx.beginPath();
      ctx.ellipse(lp.x, lp.y + 9.0, 4.6, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nếp gấp ngang nhẹ của đèn lồng giấy
      setOutline(ctx, 0.8, 'rgba(66, 46, 38, 0.32)');
      ctx.beginPath();
      ctx.moveTo(lp.x - 4.0, lp.y + 7.4);
      ctx.lineTo(lp.x + 4.0, lp.y + 7.4);
      ctx.moveTo(lp.x - 4.0, lp.y + 10.6);
      ctx.lineTo(lp.x + 4.0, lp.y + 10.6);
      ctx.stroke();

      // Mũ & đế đèn gỗ nâu cacao
      ctx.fillStyle = ART.outline;
      ctx.fillRect(lp.x - 2.3, lp.y + 3.4, 4.6, 1.6);
      ctx.fillRect(lp.x - 2.0, lp.y + 13.7, 4.0, 1.6);
    }

    // Biển gỗ Quán Ăn ấm cúng gắn trên mái
    const signPt = iso(bx + bw * 0.48, by + bd + 0.04, roofBaseZ + 12);
    setOutline(ctx, 1.8);
    ctx.beginPath();
    ctx.moveTo(signPt.x - 14, signPt.y + 10);
    ctx.lineTo(signPt.x - 14, signPt.y + 17);
    ctx.moveTo(signPt.x + 14, signPt.y + 10);
    ctx.lineTo(signPt.x + 14, signPt.y + 17);
    ctx.stroke();

    ctx.fillStyle = ART.woodMid;
    roundRectPath(ctx, signPt.x - 26, signPt.y - 12, 52, 24, 9);
    ctx.fill();
    setOutline(ctx, ART.outlineW);
    ctx.stroke();

    ctx.fillStyle = ART.creamLit;
    roundRectPath(ctx, signPt.x - 23.5, signPt.y - 9.5, 47, 19, 7);
    ctx.fill();
    setOutline(ctx, 1.15);
    ctx.stroke();

    // Icon bát mì mini + chữ "QUÁN ĂN"
    ctx.fillStyle = ART.terracottaMid;
    ctx.beginPath();
    ctx.arc(signPt.x - 13.5, signPt.y + 0.5, 5.2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F2C96B';
    ctx.beginPath();
    ctx.ellipse(signPt.x - 13.5, signPt.y + 0.2, 5.0, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.outline;
    ctx.font = '800 7.6px "Nunito", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('QUÁN ĂN', signPt.x - 5.5, signPt.y + 0.5);

    // 2 ghế đẩu gỗ đặt sát quầy bếp mở
    for (const cs of RESTAURANT_LAYOUT.counterStools) {
      drawWoodenStoolStatic(ctx, cs.gx, cs.gy, baseElev);
    }
  }

  function drawWoodenStoolStatic(ctx, gx, gy, elev) {
    const pt = iso(gx, gy, elev);
    drawOvalShadow(ctx, pt.x + 1.0, pt.y + 1.8, 6.4, 3.2, ART.shadowFill);

    // 3 chân ghế gỗ chắc chắn
    setOutline(ctx, 2.0, ART.woodDeep);
    ctx.beginPath();
    ctx.moveTo(pt.x - 3.4, pt.y - 5.4);
    ctx.lineTo(pt.x - 4.2, pt.y + 0.6);
    ctx.moveTo(pt.x + 3.4, pt.y - 5.4);
    ctx.lineTo(pt.x + 4.2, pt.y + 0.6);
    ctx.moveTo(pt.x, pt.y - 4.8);
    ctx.lineTo(pt.x, pt.y + 1.2);
    ctx.stroke();

    // Mặt ghế đẩu tròn 2 sắc độ + viền 1.6px
    setOutline(ctx, 1.45);
    ctx.fillStyle = ART.woodMid;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 6.0, 6.0, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.woodLit;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 7.3, 5.8, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function paintRestaurantTableSetStatic(ctx, tbl, baseElev) {
    // Ghế đẩu 2 bên bàn
    for (const seat of tbl.seats) {
      drawWoodenStoolStatic(ctx, seat.gx, seat.gy, baseElev);
    }

    const pt = iso(tbl.gx, tbl.gy, baseElev);
    drawOvalShadow(ctx, pt.x + 1.5, pt.y + 2.4, 15.5, 7.6, ART.shadowFill);

    // Khung chân bàn gỗ 4 chân
    setOutline(ctx, 2.2, ART.woodDeep);
    ctx.beginPath();
    ctx.moveTo(pt.x - 9.0, pt.y - 9.5);
    ctx.lineTo(pt.x - 9.0, pt.y + 0.6);
    ctx.moveTo(pt.x + 9.0, pt.y - 9.5);
    ctx.lineTo(pt.x + 9.0, pt.y + 0.6);
    ctx.moveTo(pt.x - 2.0, pt.y - 7.5);
    ctx.lineTo(pt.x - 2.0, pt.y + 3.0);
    ctx.moveTo(pt.x + 2.0, pt.y - 7.5);
    ctx.lineTo(pt.x + 2.0, pt.y + 3.0);
    ctx.stroke();

    // Mặt bàn gỗ chữ nhật isometric gọn gàng (3 sắc độ)
    const tw = 0.56;
    const td = 0.36;
    drawIsoBox(ctx, tbl.gx - tw * 0.5, tbl.gy - td * 0.5, tw, td, 3.0, {
      top: ART.woodLit,
      left: ART.woodMid,
      right: ART.woodDark,
    }, ART.outlineW, baseElev + 9.2);

    // ===== MÓN ĂN TRÊN MẶT BÀN: BÁT MÌ NÓNG HOẶC ĐĨA CƠM NÓNG + ĐÔI ĐŨA =====
    const dishPt = iso(tbl.gx, tbl.gy, baseElev + 12.6);

    if (tbl.dish === 'noodle') {
      // Bát mì nóng (bát sứ đất nung, sợi mì vàng, lát trứng & hành lá)
      setOutline(ctx, 1.15);
      ctx.fillStyle = ART.terracottaMid;
      ctx.beginPath();
      ctx.arc(dishPt.x - 3.5, dishPt.y - 0.5, 5.2, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F2CA6B';
      ctx.beginPath();
      ctx.ellipse(dishPt.x - 3.5, dishPt.y - 0.8, 5.1, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nửa quả trứng lòng đào + chấm hành lá xanh
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(dishPt.x - 5.2, dishPt.y - 1.1, 1.9, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E8923E';
      ctx.beginPath();
      ctx.arc(dishPt.x - 5.2, dishPt.y - 1.1, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6FA658';
      ctx.beginPath();
      ctx.arc(dishPt.x - 1.6, dishPt.y - 1.0, 0.9, 0, Math.PI * 2);
      ctx.arc(dishPt.x - 2.8, dishPt.y + 0.1, 0.8, 0, Math.PI * 2);
      ctx.fill();

      // Đôi đũa gỗ đặt rõ nét bên cạnh bát mì
      setOutline(ctx, 1.2, '#5E3820');
      ctx.beginPath();
      ctx.moveTo(dishPt.x + 1.5, dishPt.y - 3.8);
      ctx.lineTo(dishPt.x + 10.5, dishPt.y + 0.6);
      ctx.moveTo(dishPt.x + 0.6, dishPt.y - 2.3);
      ctx.lineTo(dishPt.x + 9.6, dishPt.y + 2.0);
      ctx.stroke();
    } else {
      // Đĩa cơm nóng (đĩa sứ kem, cơm trắng, thịt nướng bóng, trứng ốp la & rau xanh)
      setOutline(ctx, 1.15);
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.ellipse(dishPt.x - 2.8, dishPt.y - 0.2, 6.2, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Phần cơm trắng tròn đầy
      ctx.fillStyle = '#FAF5EA';
      ctx.beginPath();
      ctx.ellipse(dishPt.x - 4.4, dishPt.y - 0.8, 2.8, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Miếng thịt sườn nâu cánh gián
      ctx.fillStyle = '#A85538';
      ctx.beginPath();
      ctx.ellipse(dishPt.x - 0.8, dishPt.y - 0.4, 2.4, 1.4, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Lòng đỏ trứng & lát dưa leo xanh
      ctx.fillStyle = '#F2B441';
      ctx.beginPath();
      ctx.arc(dishPt.x - 2.4, dishPt.y + 0.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#73AD5C';
      ctx.beginPath();
      ctx.arc(dishPt.x - 5.2, dishPt.y + 0.8, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Đôi đũa gỗ gọn gàng bên cạnh đĩa cơm
      setOutline(ctx, 1.2, '#5E3820');
      ctx.beginPath();
      ctx.moveTo(dishPt.x + 2.8, dishPt.y - 3.6);
      ctx.lineTo(dishPt.x + 11.2, dishPt.y + 0.8);
      ctx.moveTo(dishPt.x + 1.9, dishPt.y - 2.1);
      ctx.lineTo(dishPt.x + 10.3, dishPt.y + 2.2);
      ctx.stroke();
    }

    // Chén trà ấm nhỏ trên góc bàn
    ctx.fillStyle = '#E8D9BF';
    setOutline(ctx, 0.95);
    ctx.beginPath();
    ctx.ellipse(dishPt.x + 6.4, dishPt.y - 2.4, 2.0, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function collectRestaurantDrawables(b, drawables, lightPhase, t) {
    const baseElev = b.baseElev;
    const glowK = getNightGlowStrength(lightPhase);

    // 1) Khối kiến trúc & bếp mở tĩnh (Offscreen Canvas Cache 2x)
    const baseBounds = computeIsoBounds(b.gx, b.gy, b.w, b.d, 82, 42, 44, 24);
    const baseCache = getOrBuildStaticCache2x('food_restaurant_base_2x', baseBounds, (cctx) => {
      paintRestaurantBaseStatic(cctx, b);
    });

    drawables.push({
      sortKey: b.gx + b.w * 0.52 + b.gy + 1.24 * 0.72,
      draw: (ctx) => {
        blitStaticCache(ctx, baseCache);

        // Hoạt ảnh nhẹ mỗi frame: làn khói trắng mỏng từ nồi nước dùng & ống khói
        const bx = b.gx + 0.08;
        const by = b.gy + 0.06;
        const bd = 1.18;
        const potSteamPt = iso(bx + 0.58, by + bd + 0.03, baseElev + 26.8);
        drawSteamWisp(ctx, potSteamPt.x - 2.5, potSteamPt.y, t, 0.0, 14, 2.0, 0.62);
        drawSteamWisp(ctx, potSteamPt.x + 1.8, potSteamPt.y, t, 0.35, 16, 2.2, 0.56);
        drawSteamWisp(ctx, potSteamPt.x - 0.3, potSteamPt.y, t, 0.70, 13, 1.8, 0.50);

        const chimPt = iso(bx + 0.46, by + 0.32, baseElev + 70.0);
        drawSteamWisp(ctx, chimPt.x, chimPt.y, t, 0.15, 22, 3.8, 0.45);
        drawSteamWisp(ctx, chimPt.x + 1.5, chimPt.y, t, 0.62, 20, 3.2, 0.38);

        // Hiệu ứng ánh sáng dịu trong bếp & đèn lồng khi trời tối (screen/lighter nhẹ)
        if (glowK > 0.05) {
          const kitchenGlow = iso(bx + 1.02, by + bd + 0.02, baseElev + 23.0);
          drawWarmLightHalo(ctx, kitchenGlow.x, kitchenGlow.y, 44, glowK * 0.45, 0.75, 'screen');
        }
      },
    });

    // 2) Từng bộ bàn gỗ & ghế đẩu (Offscreen Canvas Cache 2x + khói mỏng mỗi frame)
    for (let idx = 0; idx < RESTAURANT_LAYOUT.tables.length; idx++) {
      const tbl = RESTAURANT_LAYOUT.tables[idx];
      const tblBounds = computeIsoBounds(tbl.gx - 0.55, tbl.gy - 0.35, 1.10, 0.70, 26, 26, 24, 18);
      const tblCache = getOrBuildStaticCache2x(`food_restaurant_tbl_${tbl.id}_2x`, tblBounds, (cctx) => {
        paintRestaurantTableSetStatic(cctx, tbl, baseElev);
      });

      drawables.push({
        sortKey: tbl.gx + tbl.gy + 0.12,
        draw: (ctx) => {
          blitStaticCache(ctx, tblCache);
          const dishSteamPt = iso(tbl.gx, tbl.gy, baseElev + 15.2);
          drawSteamWisp(ctx, dishSteamPt.x - 3.2, dishSteamPt.y, t, idx * 0.41, 11, 1.5, 0.52);
          drawSteamWisp(ctx, dishSteamPt.x - 1.2, dishSteamPt.y, t, idx * 0.41 + 0.5, 9.5, 1.3, 0.44);
        },
      });
    }
  }

  // ==========================================================================
  // 9. TIỆN ÍCH 2: QUÁN CÀ PHÊ SÂN VƯỜN (KÍNH TRONG SUỐT + SÂN ĐÁ + DÙ SỌC)
  // ==========================================================================
  function paintCafeBaseStatic(ctx, b) {
    const baseElev = b.baseElev;

    // 9.1 Lối nối vỉa hè + bóng đổ mềm + sân vườn lát đá tự nhiên
    drawConnectingWalkway(ctx, b.walkwayConnect);
    drawSoftGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.22);

    // Khung thềm đá vườn 3 sắc độ
    drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
      top: '#C7B89F',
      left: '#B6A58A',
      right: '#9E8D74',
    }, ART.outlineW, 0);

    // Nền khe cỏ rêu xanh dịu dưới các phiến đá lát sân vườn
    drawIsoQuad(ctx, b.gx + 0.06, b.gy + 0.06, b.w - 0.12, b.d - 0.12, '#A7BE8B', 0, baseElev + 0.05);

    // Các phiến đá lát sân vườn ngoài trời (tông kem-cát-be ấm xen kẽ tự nhiên)
    const stoneCols = 6;
    const stoneRows = 4;
    const sw = (b.w - 0.16) / stoneCols;
    const sd = (b.d - 0.16) / stoneRows;
    const stonePalette = [ART.stoneLit, ART.stoneMid, '#EFE4D0', '#DFCEB4'];
    for (let ix = 0; ix < stoneCols; ix++) {
      for (let iy = 0; iy < stoneRows; iy++) {
        const col = stonePalette[(ix * 3 + iy * 5) % stonePalette.length];
        const jitterX = ((ix + iy) % 2 === 0 ? 0.012 : -0.010);
        drawIsoQuad(
          ctx,
          b.gx + 0.08 + ix * sw + 0.03 + jitterX,
          b.gy + 0.08 + iy * sd + 0.03,
          sw - 0.06,
          sd - 0.06,
          col,
          0.9,
          baseElev + 0.12,
          'rgba(66, 46, 38, 0.30)'
        );
      }
    }

    // 9.2 Khối Quán Cà Phê ấm cúng mặt tiền kính trong suốt
    const bx = b.gx + 0.08;
    const by = b.gy + 0.06;
    const bw = b.w - 0.16;
    const bd = 1.16;
    const wallH = 43;

    // Thân quán màu kem latte 3 sắc độ
    drawIsoBox(ctx, bx, by, bw, bd, wallH, {
      top: ART.latteLit,
      left: ART.latteMid,
      right: ART.latteDark,
    }, ART.outlineW, baseElev);

    // Chân tường ốp gỗ cà phê sữa 2 sắc độ
    drawSouthPanel(ctx, bx, by + bd, bw, baseElev, baseElev + 10.5, ART.mochaLit, ART.detailW);
    drawEastPanel(ctx, bx + bw, by, bd, baseElev, baseElev + 10.5, ART.mochaMid, ART.detailW);

    // ===== QUẦY PHA CHẾ BÊN TRONG KÍNH (ESPRESSO + TỦ BÁNH NGỌT MINI) =====
    const winX = bx + 0.14;
    const winW = 1.72;
    const winZBot = baseElev + 10.8;
    const winZTop = baseElev + 34.0;

    // Khung gỗ cửa kính mặt tiền
    drawSouthPanel(ctx, winX - 0.05, by + bd + 0.008, winW + 0.10, winZBot - 1.2, winZTop + 1.4, ART.mochaDark, ART.outlineW);

    // Nền nội thất quầy pha chế màu kem ấm nhìn xuyên qua kính
    const winPts = drawSouthPanel(ctx, winX, by + bd + 0.015, winW, winZBot, winZTop, '#F6E9D4', ART.detailW);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(winPts[0].x, winPts[0].y);
    ctx.lineTo(winPts[1].x, winPts[1].y);
    ctx.lineTo(winPts[2].x, winPts[2].y);
    ctx.lineTo(winPts[3].x, winPts[3].y);
    ctx.closePath();
    ctx.clip();

    // Tường hậu bên trong ốp gỗ ấm nửa dưới + kệ lọ hạt cà phê phía trên
    drawSouthPanel(ctx, winX, by + bd + 0.018, winW, winZBot, winZBot + 8.5, '#C89B73', 0);
    // Kệ gỗ hậu treo tường + 4 hũ hạt cà phê & ly sứ
    const backShelfZ = winZBot + 15.2;
    drawSouthPanel(ctx, winX + 0.10, by + bd + 0.02, winW - 0.20, backShelfZ - 1.4, backShelfZ, ART.mochaMid, 0.85);
    for (let j = 0; j < 4; j++) {
      const jp = iso(winX + 0.24 + j * 0.36, by + bd + 0.022, backShelfZ + 0.3);
      ctx.fillStyle = j % 2 === 0 ? '#784E36' : '#EEDAC0';
      setOutline(ctx, 0.85);
      roundRectPath(ctx, jp.x - 2.6, jp.y - 4.8, 5.2, 4.8, 1.4);
      ctx.fill();
      ctx.stroke();
    }

    // Mặt quầy pha chế gỗ tối đặt bên trong kính
    drawSouthPanel(ctx, winX + 0.04, by + bd + 0.022, winW - 0.08, winZBot, winZBot + 4.8, ART.mochaLit, 1.0);
    drawSouthPanel(ctx, winX + 0.04, by + bd + 0.023, winW - 0.08, winZBot + 4.0, winZBot + 5.2, '#E4C49B', 0.85);

    // 1) MÁY PHA ESPRESSO BÓNG SÁNG (bên trái quầy pha chế)
    const espPt = iso(winX + 0.44, by + bd + 0.026, winZBot + 5.2);
    // Thân máy thép không gỉ sáng bóng (2 sắc độ bạc + vệt phản quang trắng)
    ctx.fillStyle = '#D8DFE5';
    setOutline(ctx, 1.25);
    roundRectPath(ctx, espPt.x - 9.0, espPt.y - 11.2, 18.0, 11.2, 2.2);
    ctx.fill();
    ctx.stroke();
    // Mảng bóng kim loại bên phải
    ctx.fillStyle = '#B2BEC8';
    ctx.fillRect(espPt.x + 2.5, espPt.y - 10.4, 5.8, 9.8);
    // Vệt bóng sáng chrome dọc phía trái
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(espPt.x - 7.2, espPt.y - 10.0, 2.4, 8.8);
    // Khoang pha & tay cầm portafilter
    ctx.fillStyle = '#534744';
    ctx.fillRect(espPt.x - 6.0, espPt.y - 5.6, 10.2, 4.6);
    // Tách espresso nhỏ đặt dưới vòi
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(espPt.x - 2.6, espPt.y - 3.0, 3.4, 2.2);
    // Đồng hồ áp suất tròn nhỏ & khay tách xếp trên nóc máy
    ctx.fillStyle = '#FFFDF8';
    setOutline(ctx, 0.8);
    ctx.beginPath();
    ctx.arc(espPt.x + 5.2, espPt.y - 8.2, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const cx of [-4.5, 0.2]) {
      ctx.fillStyle = '#F7EFE2';
      ctx.fillRect(espPt.x + cx, espPt.y - 13.4, 3.6, 2.3);
      ctx.strokeRect(espPt.x + cx, espPt.y - 13.4, 3.6, 2.3);
    }

    // 2) TỦ KÍNH BÁNH NGỌT MINI (BÁNH CROISSANT, BÁNH KEM PASTEL) — bên phải quầy
    const pCaseX = winX + 0.92;
    const pCaseW = 0.72;
    const pZBot = winZBot + 5.0;
    const pZTop = winZBot + 15.2;
    drawSouthPanel(ctx, pCaseX, by + bd + 0.024, pCaseW, pZBot, pZTop, '#FCF5E8', 1.15);
    const pMidZ = (pZBot + pZTop) * 0.5;
    drawSouthPanel(ctx, pCaseX + 0.03, by + bd + 0.025, pCaseW - 0.06, pMidZ - 0.7, pMidZ + 0.4, '#DCC7AE', 0.8);

    // Tầng trên: 2 chiếc bánh croissant vàng ươm hình trăng khuyết
    for (const ox of [0.20, 0.50]) {
      const cp = iso(pCaseX + ox, by + bd + 0.027, pMidZ + 2.2);
      ctx.fillStyle = '#DC964A';
      setOutline(ctx, 0.95);
      ctx.beginPath();
      ctx.ellipse(cp.x, cp.y, 4.2, 2.2, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F1BA6D';
      ctx.beginPath();
      ctx.ellipse(cp.x - 0.6, cp.y - 0.6, 2.2, 1.0, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tầng dưới: 3 chiếc bánh kem pastel (hồng dâu, xanh mint, vàng kem chanh)
    const cakes = [
      { ox: 0.16, body: '#F4A9BC', top: '#FFFDF8', berry: '#D64C5E' },
      { ox: 0.37, body: '#A2D6C1', top: '#FAF4E6', berry: '#E8B84B' },
      { ox: 0.58, body: '#F6DC8C', top: '#FFFDF8', berry: '#E68398' },
    ];
    for (const ck of cakes) {
      const kp = iso(pCaseX + ck.ox, by + bd + 0.027, pZBot + 2.1);
      ctx.fillStyle = ck.body;
      setOutline(ctx, 0.85);
      roundRectPath(ctx, kp.x - 2.8, kp.y - 3.6, 5.6, 3.6, 1.0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ck.top;
      ctx.fillRect(kp.x - 2.6, kp.y - 4.0, 5.2, 1.2);
      ctx.fillStyle = ck.berry;
      ctx.beginPath();
      ctx.arc(kp.x, kp.y - 4.4, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mặt kính phủ bóng cho tủ bánh ngọt mini
    drawSouthPanel(ctx, pCaseX, by + bd + 0.029, pCaseW, pZBot, pZTop, 'rgba(225, 245, 250, 0.28)', 1.1);

    // 3) 2 bóng đèn thả trần kiểu vintage bên trong quán cà phê
    for (const lx of [winX + 0.46, winX + 1.26]) {
      const topL = iso(lx, by + bd + 0.028, winZTop);
      const bulbL = iso(lx, by + bd + 0.028, winZTop - 5.2);
      setOutline(ctx, 1.0);
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(bulbL.x, bulbL.y);
      ctx.stroke();
      ctx.fillStyle = '#F7DF9A';
      ctx.beginPath();
      ctx.arc(bulbL.x, bulbL.y + 1.8, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 4) Lớp phản chiếu kính trong suốt mặt tiền quán cà phê
    const g1 = lerpPt(winPts[0], winPts[1], 0.10);
    const g2 = lerpPt(winPts[0], winPts[1], 0.22);
    const g3 = lerpPt(winPts[3], winPts[2], 0.15);
    const g4 = lerpPt(winPts[3], winPts[2], 0.03);
    fillPoly(ctx, [g1, g2, g3, g4], ART.glassHighlight, 0);

    const g5 = lerpPt(winPts[0], winPts[1], 0.64);
    const g6 = lerpPt(winPts[0], winPts[1], 0.70);
    const g7 = lerpPt(winPts[3], winPts[2], 0.63);
    const g8 = lerpPt(winPts[3], winPts[2], 0.57);
    fillPoly(ctx, [g5, g6, g7, g8], 'rgba(255, 253, 247, 0.20)', 0);
    ctx.restore();

    fillPoly(ctx, winPts, null, ART.detailW);

    // Cửa ra vào gỗ ấm có ô kính lớn bên phải mặt tiền
    const doorX = bx + 2.00;
    const doorW = 0.66;
    drawSouthPanel(ctx, doorX, by + bd + 0.01, doorW, baseElev, baseElev + 33.0, ART.mochaMid, ART.outlineW);
    drawSouthPanel(ctx, doorX + 0.09, by + bd + 0.018, doorW - 0.18, baseElev + 12.5, baseElev + 30.2, '#F5E4C8', ART.detailW);
    const doorKnob = iso(doorX + 0.14, by + bd + 0.024, baseElev + 11.8);
    ctx.fillStyle = '#F2C97D';
    setOutline(ctx, 1.05);
    ctx.beginPath();
    ctx.arc(doorKnob.x, doorKnob.y, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cửa sổ hông phía Đông
    drawEastPanel(ctx, bx + bw + 0.01, by + 0.24, 0.68, baseElev + 14.0, baseElev + 29.5, ART.mochaDark, ART.detailW);
    drawEastPanel(ctx, bx + bw + 0.018, by + 0.30, 0.56, baseElev + 15.4, baseElev + 28.0, '#F5E4C6', 1.1);

    // Mái vòm ấm cúng màu nâu-hồng đất dịu mắt (3 sắc độ)
    const roofBaseZ = baseElev + wallH;
    const ov = 0.14;
    const archH = 20;
    const segs = 12;
    const xL = bx - ov;
    const xR = bx + bw + ov;
    const y0 = by - ov;
    const y1 = by + bd + ov;

    for (let i = 0; i < segs; i++) {
      const u0 = i / segs;
      const u1 = (i + 1) / segs;
      const gy0 = lerp(y0, y1, u0);
      const gy1 = lerp(y0, y1, u1);
      const z0 = roofBaseZ + Math.sin(u0 * Math.PI) * archH;
      const z1 = roofBaseZ + Math.sin(u1 * Math.PI) * archH;

      let col = '#C98A7A';
      if (u0 < 0.30) col = '#A66A5D';
      else if (u0 < 0.62) col = '#DCA191';
      else col = '#C48172';

      fillPoly(
        ctx,
        [iso(xL, gy0, z0), iso(xR, gy0, z0), iso(xR, gy1, z1), iso(xL, gy1, z1)],
        col,
        0
      );
    }

    // Gân cong nhẹ dọc mái vòm
    ctx.save();
    setOutline(ctx, 1.1, 'rgba(66, 46, 38, 0.25)');
    for (let r = 1; r <= 5; r++) {
      const rx = lerp(xL, xR, r / 6);
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const p = iso(rx, lerp(y0, y1, u), roofBaseZ + Math.sin(u * Math.PI) * archH);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    ctx.restore();

    const leftArch = [];
    const rightArch = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const gy = lerp(y0, y1, u);
      const z = roofBaseZ + Math.sin(u * Math.PI) * archH;
      leftArch.push(iso(xL, gy, z));
      rightArch.push(iso(xR, gy, z));
    }
    fillPoly(ctx, [...rightArch, iso(xR, y1, roofBaseZ), iso(xR, y0, roofBaseZ)], ART.latteLit, ART.outlineW);

    setOutline(ctx, ART.outlineW);
    ctx.beginPath();
    ctx.moveTo(leftArch[0].x, leftArch[0].y);
    for (const p of leftArch) ctx.lineTo(p.x, p.y);
    ctx.lineTo(rightArch[segs].x, rightArch[segs].y);
    ctx.stroke();

    // Diềm mái lượn sóng nhỏ màu kem - hồng phấn dọc mép trước quán
    const scallops = 7;
    for (let i = 0; i < scallops; i++) {
      const pA = iso(lerp(xL, xR, i / scallops), y1, roofBaseZ);
      const pB = iso(lerp(xL, xR, (i + 1) / scallops), y1, roofBaseZ);
      const pM = lerpPt(pA, pB, 0.5);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(pB.x, pB.y + 3.0);
      ctx.quadraticCurveTo(pM.x, pM.y + 7.2, pA.x, pA.y + 3.0);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? ART.creamLit : ART.roseLit;
      ctx.fill();
      setOutline(ctx, 1.25);
      ctx.stroke();
    }

    // Biển hiệu tròn Quán Cà Phê trên mái vòm
    const signPt = iso(bx + bw * 0.48, by + bd + 0.04, roofBaseZ + archH + 9);
    setOutline(ctx, 1.8);
    ctx.beginPath();
    ctx.moveTo(signPt.x - 9, signPt.y + 11);
    ctx.lineTo(signPt.x - 9, signPt.y + 18);
    ctx.moveTo(signPt.x + 9, signPt.y + 11);
    ctx.lineTo(signPt.x + 9, signPt.y + 18);
    ctx.stroke();

    ctx.fillStyle = ART.mochaLit;
    ctx.beginPath();
    ctx.arc(signPt.x, signPt.y, 17.5, 0, Math.PI * 2);
    ctx.fill();
    setOutline(ctx, ART.outlineW);
    ctx.stroke();

    ctx.fillStyle = ART.creamLit;
    ctx.beginPath();
    ctx.arc(signPt.x, signPt.y, 14.5, 0, Math.PI * 2);
    ctx.fill();
    setOutline(ctx, 1.15);
    ctx.stroke();

    // Tách cà phê mini trên biển hiệu
    ctx.fillStyle = ART.roseLit;
    ctx.beginPath();
    ctx.moveTo(signPt.x - 6.5, signPt.y - 2.5);
    ctx.lineTo(signPt.x + 6.5, signPt.y - 2.5);
    ctx.quadraticCurveTo(signPt.x + 5.8, signPt.y + 5.8, signPt.x, signPt.y + 5.8);
    ctx.quadraticCurveTo(signPt.x - 5.8, signPt.y + 5.8, signPt.x - 6.5, signPt.y - 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ART.mochaDark;
    ctx.beginPath();
    ctx.ellipse(signPt.x, signPt.y - 2.5, 6.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ===== BỒN HOA NHỎ DỌC THỀM QUÁN CÀ PHÊ =====
    drawCafePorchFlowerBox(ctx, bx + 0.14, by + bd + 0.04, 0.78, 0.24, baseElev);
    drawCafePorchFlowerBox(ctx, bx + 1.04, by + bd + 0.04, 0.76, 0.24, baseElev);

    // ===== BẢNG MENU CHỮ A BẰNG GỖ VẼ CHỮ MỜ TRƯỚC CỬA =====
    drawWoodenAFrameMenu(ctx, bx + 2.48, by + bd + 0.34, baseElev);
  }

  function drawCafePorchFlowerBox(ctx, gx, gy, w, d, baseElev) {
    drawIsoQuad(ctx, gx + 0.05, gy + 0.06, w, d, ART.shadowSoft, 0, baseElev);
    drawIsoBox(ctx, gx, gy, w, d, 6.8, {
      top: ART.woodLit,
      left: ART.woodMid,
      right: ART.woodDark,
    }, 1.35, baseElev);

    // Lớp đất & lá xanh bồn hoa
    const flowers = [
      { frac: 0.16, col: '#F2A2B4' },
      { frac: 0.36, col: '#F5D57D' },
      { frac: 0.56, col: '#FFF9EC' },
      { frac: 0.78, col: '#EFA3B6' },
    ];
    for (let i = 0; i < flowers.length; i++) {
      const f = flowers[i];
      const lp = iso(gx + w * f.frac, gy + d * 0.5, baseElev + 8.5);
      // Tán lá xanh dịu 2 sắc độ
      ctx.fillStyle = i % 2 === 0 ? ART.sageMid : ART.sageLit;
      setOutline(ctx, 1.05);
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bông hoa pastel nhỏ
      ctx.fillStyle = f.col;
      setOutline(ctx, 0.85);
      ctx.beginPath();
      ctx.arc(lp.x + (i % 2 === 0 ? -1.0 : 1.0), lp.y - 2.0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawWoodenAFrameMenu(ctx, gx, gy, baseElev) {
    const pt = iso(gx, gy, baseElev);
    drawOvalShadow(ctx, pt.x + 1.5, pt.y + 2.2, 8.8, 4.2, ART.shadowFill);

    // Chân chống chữ A phía sau bằng gỗ
    setOutline(ctx, 1.8, ART.woodDeep);
    ctx.beginPath();
    ctx.moveTo(pt.x + 1.0, pt.y - 16.5);
    ctx.lineTo(pt.x + 7.2, pt.y - 0.5);
    ctx.stroke();

    // Khung gỗ mặt trước nghiêng nhẹ
    const boardPts = [
      { x: pt.x - 6.8, y: pt.y - 16.5 },
      { x: pt.x + 2.4, y: pt.y - 13.8 },
      { x: pt.x + 4.4, y: pt.y + 1.2 },
      { x: pt.x - 5.2, y: pt.y - 1.5 },
    ];
    fillPoly(ctx, boardPts, ART.woodMid, ART.outlineW);

    // Mặt bảng đen phấn bên trong
    const slatePts = [
      { x: pt.x - 5.5, y: pt.y - 14.8 },
      { x: pt.x + 1.4, y: pt.y - 12.6 },
      { x: pt.x + 2.8, y: pt.y - 1.4 },
      { x: pt.x - 4.2, y: pt.y - 3.6 },
    ];
    fillPoly(ctx, slatePts, '#3E423F', 1.05);

    // Nét phấn chữ mờ mềm mại trên bảng menu ("MENU" + 3 dòng giá mờ)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.72)';
    ctx.lineWidth = 1.0;
    ctx.lineCap = 'round';
    const lines = [
      [0.20, 0.25, 0.75],
      [0.44, 0.16, 0.84],
      [0.62, 0.16, 0.72],
      [0.80, 0.16, 0.66],
    ];
    for (const [v, u0, u1] of lines) {
      const leftEdge = lerpPt(slatePts[0], slatePts[3], v);
      const rightEdge = lerpPt(slatePts[1], slatePts[2], v);
      const a = lerpPt(leftEdge, rightEdge, u0);
      const c = lerpPt(leftEdge, rightEdge, u1);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawGardenChairStatic(ctx, gx, gy, elev, facing, cushionCol) {
    const pt = iso(gx, gy, elev);
    drawOvalShadow(ctx, pt.x + 1.0, pt.y + 1.8, 6.8, 3.4, ART.shadowFill);

    // Chân ghế sắt rèn nâu đậm
    setOutline(ctx, 1.6, ART.woodDeep);
    ctx.beginPath();
    ctx.moveTo(pt.x - 3.6, pt.y - 5.5);
    ctx.lineTo(pt.x - 4.2, pt.y + 0.8);
    ctx.moveTo(pt.x + 3.6, pt.y - 5.5);
    ctx.lineTo(pt.x + 4.2, pt.y + 0.8);
    ctx.stroke();

    // Mặt đệm ghế tròn pastel
    setOutline(ctx, 1.35);
    ctx.fillStyle = cushionCol;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 6.4, 5.6, 3.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tựa lưng cong kiểu bistro sân vườn quay đúng hướng ngồi
    const backSide = facing === 'E' ? -4.2 : 4.2;
    setOutline(ctx, 1.45, ART.outline);
    ctx.beginPath();
    ctx.moveTo(pt.x + backSide * 0.75, pt.y - 6.5);
    ctx.quadraticCurveTo(pt.x + backSide * 1.25, pt.y - 12.2, pt.x + backSide * 0.45, pt.y - 14.5);
    ctx.stroke();
  }

  function paintCafeGardenSetStatic(ctx, tbl, baseElev) {
    const isRose = tbl.umbrellaTheme === 'rose';
    const cushionCol = isRose ? ART.roseLit : ART.mintLit;
    const stripeLit = isRose ? ART.roseLit : ART.mintLit;
    const stripeDark = isRose ? ART.roseMid : ART.mintMid;

    // 2 ghế sân vườn hai bên bàn
    for (const s of tbl.seats) {
      drawGardenChairStatic(ctx, s.gx, s.gy, baseElev, s.facing, cushionCol);
    }

    const pt = iso(tbl.gx, tbl.gy, baseElev);
    // Bóng đổ rộng của dù & bàn tròn xuống sân lát đá
    drawOvalShadow(ctx, pt.x + 4.0, pt.y + 3.2, 22.0, 10.6, ART.shadowFill);

    // Chân trụ bàn tròn bistro
    setOutline(ctx, 2.1, ART.woodDeep);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - 10.8);
    ctx.lineTo(pt.x, pt.y + 1.8);
    ctx.moveTo(pt.x - 5.6, pt.y + 1.8);
    ctx.lineTo(pt.x + 5.6, pt.y + 1.8);
    ctx.stroke();

    // Mặt bàn tròn kem ấm 2 sắc độ + viền 1.6px
    setOutline(ctx, ART.outlineW);
    ctx.fillStyle = ART.creamDark;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 10.0, 11.2, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.creamLit;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 11.6, 10.9, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 2 tách cà phê sứ + đĩa lót nhỏ trên mặt bàn tròn
    for (const [cx, cy] of [[-4.4, -12.0], [4.2, -11.2]]) {
      // Đĩa lót
      ctx.fillStyle = '#EBD9C1';
      setOutline(ctx, 0.85);
      ctx.beginPath();
      ctx.ellipse(pt.x + cx, pt.y + cy + 0.8, 3.0, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tách cà phê
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.ellipse(pt.x + cx, pt.y + cy - 0.2, 2.2, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Cà phê nâu ấm
      ctx.fillStyle = '#7D4E32';
      ctx.beginPath();
      ctx.ellipse(pt.x + cx, pt.y + cy - 0.6, 1.5, 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Trụ dù gỗ vươn lên từ tâm bàn tròn
    setOutline(ctx, 1.4);
    ctx.fillStyle = ART.woodMid;
    ctx.fillRect(pt.x - 1.5, pt.y - 34.5, 3.0, 23.2);
    ctx.strokeRect(pt.x - 1.5, pt.y - 34.5, 3.0, 23.2);

    // ===== DÙ CHE NẮNG KẺ SỌC PASTEL (8 MÚI XEN KẼ + VIỀN SÓNG) =====
    const ux = pt.x;
    const uy = pt.y - 33.2;
    const rx = 21.5;
    const ry = 10.6;
    const apexY = uy - 10.2;

    // Bóng nhẹ dưới lòng tán dù
    drawOvalShadow(ctx, ux, uy + 1.0, rx * 0.90, ry * 0.82, 'rgba(66, 46, 38, 0.20)');

    const panels = 8;
    for (let i = 0; i < panels; i++) {
      const a0 = (i / panels) * Math.PI * 2;
      const a1 = ((i + 1) / panels) * Math.PI * 2;
      const aMid = (a0 + a1) * 0.5;

      const x0 = ux + Math.cos(a0) * rx;
      const y0 = uy + Math.sin(a0) * ry;
      const x1 = ux + Math.cos(a1) * rx;
      const y1 = uy + Math.sin(a1) * ry;
      const xM = ux + Math.cos(aMid) * (rx * 1.04);
      const yM = uy + Math.sin(aMid) * (ry * 1.06);

      const isPastel = i % 2 === 0;
      const isShaded = Math.cos(aMid) > 0.2 && Math.sin(aMid) > -0.2;
      const fill = isPastel
        ? (isShaded ? stripeDark : stripeLit)
        : (isShaded ? ART.creamDark : ART.creamLit);

      ctx.beginPath();
      ctx.moveTo(ux, apexY);
      ctx.lineTo(x0, y0);
      ctx.quadraticCurveTo(xM, yM + 2.2, x1, y1);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      setOutline(ctx, 1.35);
      ctx.stroke();
    }

    // Chóp gỗ tròn trên đỉnh dù
    ctx.fillStyle = ART.woodLit;
    setOutline(ctx, ART.outlineW);
    ctx.beginPath();
    ctx.arc(ux, apexY - 1.2, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function collectCafeDrawables(b, drawables, lightPhase, t) {
    const baseElev = b.baseElev;
    const glowK = getNightGlowStrength(lightPhase);

    // 1) Khối Quán Cà Phê & nội thất kính tĩnh (Offscreen Canvas Cache 2x)
    const baseBounds = computeIsoBounds(b.gx, b.gy, b.w, b.d, 80, 42, 44, 24);
    const baseCache = getOrBuildStaticCache2x('food_cafe_base_2x', baseBounds, (cctx) => {
      paintCafeBaseStatic(cctx, b);
    });

    drawables.push({
      sortKey: b.gx + b.w * 0.52 + b.gy + 1.16 * 0.72,
      draw: (ctx) => {
        blitStaticCache(ctx, baseCache);

        // Hoạt ảnh nhẹ: làn hơi nước mảnh từ máy espresso bên trong kính
        const bx = b.gx + 0.08;
        const by = b.gy + 0.06;
        const bd = 1.16;
        const espSteamPt = iso(bx + 0.58, by + bd + 0.03, baseElev + 28.0);
        drawSteamWisp(ctx, espSteamPt.x, espSteamPt.y, t, 0.22, 10, 1.4, 0.45);

        // Quầng đèn ấm nhẹ trong quầy pha chế khi trời tối
        if (glowK > 0.05) {
          const barGlow = iso(bx + 1.00, by + bd + 0.02, baseElev + 23.0);
          drawWarmLightHalo(ctx, barGlow.x, barGlow.y, 44, glowK * 0.42, 0.75, 'screen');
        }
      },
    });

    // 2) Các bộ bàn tròn + dù sọc pastel + ghế sân vườn (Offscreen Canvas Cache 2x + khói tách cà phê)
    for (let idx = 0; idx < CAFE_LAYOUT.tables.length; idx++) {
      const tbl = CAFE_LAYOUT.tables[idx];
      const tblBounds = computeIsoBounds(tbl.gx - 0.62, tbl.gy - 0.40, 1.24, 0.80, 52, 28, 30, 18);
      const tblCache = getOrBuildStaticCache2x(`food_cafe_tbl_${tbl.id}_2x`, tblBounds, (cctx) => {
        paintCafeGardenSetStatic(cctx, tbl, baseElev);
      });

      drawables.push({
        sortKey: tbl.gx + tbl.gy + 0.16,
        draw: (ctx) => {
          blitStaticCache(ctx, tblCache);
          // Khói cà phê bốc nhẹ từ 2 tách trên bàn tròn
          const pt = iso(tbl.gx, tbl.gy, baseElev);
          drawSteamWisp(ctx, pt.x - 4.4, pt.y - 13.8, t, idx * 0.37, 9.5, 1.2, 0.48);
          drawSteamWisp(ctx, pt.x + 4.2, pt.y - 13.0, t, idx * 0.37 + 0.48, 8.8, 1.2, 0.42);
        },
      });
    }
  }

  // ==========================================================================
  // 10. LỚP ÁNH ĐÈN ĐÊM (screen / lighter ALPHA NHẸ — KHÔNG bóng làm mờ (blur))
  // ==========================================================================
  function renderFoodNightLights(ctx, lightPhase) {
    const glowK = getNightGlowStrength(lightPhase);
    if (glowK <= 0.02) return;

    const t = getTimeSec();
    const flicker = 0.94 + Math.sin(t * 3.1) * 0.06;

    for (const f of FOOD_FACILITIES) {
      if (!isFacilityUnlocked(f)) continue;

      if (f.id === 'restaurant') {
        const bx = f.gx + 0.08;
        const by = f.gy + 0.06;
        const bw = f.w - 0.16;
        const bd = 1.18;
        const awnStartX = bx - 0.04;
        const awnTotalW = bw + 0.08;

        // Dãy 5 đèn lồng giấy phát sáng vàng ấm ban đêm
        const lanternCount = 5;
        for (let i = 0; i < lanternCount; i++) {
          const frac = (i + 0.5) / lanternCount;
          const lx = awnStartX + 0.14 + (awnTotalW - 0.28) * frac;
          const lp = iso(lx, by + bd + 0.54, f.baseElev + 28.0);
          drawWarmLightHalo(ctx, lp.x, lp.y + 9.0, 26, glowK * 0.72 * flicker, 1, 'screen');
          drawWarmLightHalo(ctx, lp.x, lp.y + 9.0, 10, glowK * 0.38 * flicker, 1, 'lighter');
        }

        // Ánh sáng ấm hắt ra từ khu bếp mở & xuống dãy bàn ăn ngoài trời
        const winGlow = iso(bx + 1.02, by + bd + 0.04, f.baseElev + 23.0);
        drawWarmLightHalo(ctx, winGlow.x, winGlow.y, 58, glowK * 0.65, 0.85, 'screen');

        const patioGlow = iso(f.gx + f.w * 0.5, f.gy + 1.72, f.baseElev);
        drawWarmLightHalo(ctx, patioGlow.x, patioGlow.y, 68, glowK * 0.34, 0.52, 'screen');
      } else if (f.id === 'cafe') {
        const bx = f.gx + 0.08;
        const by = f.gy + 0.06;
        const bw = f.w - 0.16;
        const bd = 1.16;

        // Ánh đèn ấm từ quầy pha chế kính & cửa gỗ
        const winGlow = iso(bx + 1.00, by + bd + 0.04, f.baseElev + 23.0);
        drawWarmLightHalo(ctx, winGlow.x, winGlow.y, 56, glowK * 0.64, 0.85, 'screen');
        drawWarmLightHalo(ctx, winGlow.x, winGlow.y, 24, glowK * 0.26, 0.85, 'lighter');

        const doorGlow = iso(bx + 2.33, by + bd + 0.04, f.baseElev + 21.0);
        drawWarmLightHalo(ctx, doorGlow.x, doorGlow.y, 38, glowK * 0.52, 0.9, 'screen');

        // Ánh sáng dịu tỏa dưới 2 dù sân vườn & biển hiệu
        for (const tbl of CAFE_LAYOUT.tables) {
          const uPt = iso(tbl.gx, tbl.gy, f.baseElev + 20.0);
          drawWarmLightHalo(ctx, uPt.x, uPt.y, 38, glowK * 0.36 * flicker, 0.72, 'screen');
        }

        const signGlow = iso(bx + bw * 0.48, by + bd + 0.04, f.baseElev + 72.0);
        drawWarmLightHalo(ctx, signGlow.x, signGlow.y, 44, glowK * 0.58, 1, 'screen');
      }
    }
  }

  // ==========================================================================
  // 11. PIPELINE ĐĂNG KÝ VÀO window.TownEngine & TƯƠNG TÁC THỤ ĐỘNG
  // ==========================================================================
  function collectFoodDrawables(drawables, lightPhase) {
    const t = getTimeSec();
    for (const f of FOOD_FACILITIES) {
      if (!isFacilityUnlocked(f)) continue;
      if (f.id === 'restaurant') {
        collectRestaurantDrawables(f, drawables, lightPhase, t);
      } else if (f.id === 'cafe') {
        collectCafeDrawables(f, drawables, lightPhase, t);
      }
    }
  }

  function findFacilityAtIso(gx, gy, pad = 0.06) {
    for (const f of FOOD_FACILITIES) {
      if (gx >= f.gx - pad && gx <= f.gx + f.w + pad && gy >= f.gy - pad && gy <= f.gy + f.d + pad) {
        return f;
      }
    }
    return null;
  }

  function bindPassiveCanvasInteraction() {
    if (typeof document === 'undefined') return;
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._artFacilitiesFoodBound) return;
    canvas._artFacilitiesFoodBound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener(
      'pointermove',
      (e) => {
        const eng = global.TownEngine;
        if (!eng || typeof eng.screenToWorld !== 'function' || typeof eng.worldToIso !== 'function') return;
        const w = eng.screenToWorld(e.clientX, e.clientY);
        const p0 = eng.worldToIso(w.x, w.y);
        const pUp = eng.worldToIso(w.x, w.y + 30);
        const hit = findFacilityAtIso(p0.gx, p0.gy) || findFacilityAtIso(pUp.gx, pUp.gy);
        hoveredFacilityId = hit ? hit.id : null;
      },
      { passive: true }
    );

    canvas.addEventListener(
      'pointerdown',
      (e) => {
        downX = e.clientX;
        downY = e.clientY;
      },
      { passive: true }
    );

    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
        if (global.CozyBridge?.isAnyModalOpen?.()) return;
        const eng = global.TownEngine;
        if (!eng || eng.getFocusedHouseId?.()) return;

        const w = eng.screenToWorld(e.clientX, e.clientY);
        const p0 = eng.worldToIso(w.x, w.y);
        const pUp = eng.worldToIso(w.x, w.y + 30);
        const hit = findFacilityAtIso(p0.gx, p0.gy) || findFacilityAtIso(pUp.gx, pUp.gy);
        if (!hit || !isFacilityUnlocked(hit)) return;

        global.CozyBridge?.toast(`${hit.icon} ${hit.name} · ${hit.subtitle} đang phục vụ ấm cúng!`, 'sage');
      },
      { passive: true }
    );
  }

  let registered = false;

  function registerWithTownEngine() {
    if (registered) return true;
    const eng = global.TownEngine;
    if (!eng || typeof eng.registerDrawables !== 'function') return false;

    // Làm mới cache & tọa độ hotspot khớp chính xác hàm isoToWorld của TownEngine
    offscreenCache.clear();
    registerFacilityHotspots();

    eng.registerDrawables(collectFoodDrawables);
    if (typeof eng.registerPostAtmosphere === 'function') {
      eng.registerPostAtmosphere(renderFoodNightLights);
    }
    bindPassiveCanvasInteraction();
    registered = true;
    return true;
  }

  function boot() {
    if (registerWithTownEngine()) return;
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      if (registerWithTownEngine() || tries > 60) {
        clearInterval(timer);
      }
    }, 100);
  }

  // API công khai
  global.ArtFacilitiesFood = {
    facilities: FOOD_FACILITIES,
    hotspots: global.FacilityHotspots,
    refreshHotspots: registerFacilityHotspots,
    clearCache: () => offscreenCache.clear(),
    getCacheStats: () => ({
      count: offscreenCache.size,
      scale: ART.cacheScale,
      keys: Array.from(offscreenCache.keys()),
    }),
    isUnlocked: (id) => {
      const f = FOOD_FACILITIES.find((item) => item.id === id || item.aliasIds.includes(id));
      return isFacilityUnlocked(f);
    },
    setUnlocked: (id, unlocked) => {
      const f = FOOD_FACILITIES.find((item) => item.id === id || item.aliasIds.includes(id));
      if (!f) return;
      if (unlocked === null || typeof unlocked === 'undefined') {
        manualUnlockOverrides.delete(f.id);
      } else {
        manualUnlockOverrides.set(f.id, Boolean(unlocked));
      }
    },
    unlockAll: () => {
      for (const f of FOOD_FACILITIES) manualUnlockOverrides.set(f.id, true);
    },
    getHoveredId: () => hoveredFacilityId,
    register: registerWithTownEngine,
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);