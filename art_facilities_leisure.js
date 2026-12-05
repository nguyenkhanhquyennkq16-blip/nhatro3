/**
 * ============================================================================
 * COZY APARTMENT — ART FACILITIES: LEISURE & WELLNESS (art-facilities-leisure.js)
 * ============================================================================
 * Module độc lập vẽ siêu chi tiết chuẩn Cozy 2.5D Cel-Shaded khớp góc Isometric
 * của `window.TownEngine` cho 2 tiện ích Vận động & Thư giãn:
 *   1. Phòng Gym & Yoga    (gym)  — Kiến trúc hiện đại mái bằng gọn gàng, biển hiệu
 *                                   hình quả tạ nổi 3D, vách kính lớn trong suốt có
 *                                   vệt phản chiếu chéo nhẹ nhìn xuyên vào sàn gỗ ấm:
 *                                   2 máy chạy bộ (băng chuyền di chuyển mỗi frame),
 *                                   giá tạ đơn nhiều màu pastel, gương soi lớn trên
 *                                   tường sau, thảm yoga cuộn tròn & trải sẵn, cây
 *                                   xanh lọc không khí ở góc phòng; đèn trần trắng
 *                                   ấm dịu ban đêm.
 *   2. Công Viên Trung Tâm (park) — Thảm cỏ xanh matcha đậm ấm thoáng mắt, lối đi
 *                                   lát đá cuội cong mềm uốn quanh, viền bồn hoa gạch
 *                                   thấp trồng hoa nhiều màu, đài phun nước 2 tầng
 *                                   bằng đá ở trung tâm với tia nước lấp lánh bắn lên
 *                                   hạ xuống mượt mà mỗi frame, 2 ghế gỗ dài có tay vịn
 *                                   dưới tán cây hoa anh đào, 1 xích đu gỗ nhỏ & cột
 *                                   đèn công viên tỏa sáng vàng dịu lúc tối.
 *
 * Kỹ thuật & Mỹ thuật:
 *   - Bảng màu đậm ấm dịu mắt, viền nâu cacao `#422E26` sắc nét (`1.6px`), tô bóng 2–3 sắc độ.
 *   - Tuyệt đối KHÔNG dùng hiệu ứng làm mờ bóng (chỉ dùng bóng oval / polygon bán trong suốt).
 *   - Bắt buộc dùng Offscreen Canvas Cache 2x cho toàn bộ kiến trúc & cảnh quan tĩnh (60fps);
 *     mỗi frame chỉ vẽ hoạt ảnh nhẹ (vạch băng chuyền máy chạy bộ, tia nước đài phun nước,
 *     xích đu đung đưa, cánh hoa anh đào rơi & ánh đèn đêm `screen`/`lighter`).
 *   - Đăng ký sẵn tọa độ tương tác vào `window.FacilityHotspots.gym` và
 *     `window.FacilityHotspots.park`.
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ MỸ THUẬT & BẢNG MÀU COZY 2.5D ĐẬM ẤM DỊU MẮT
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

    // Tông gỗ ấm (sàn phòng gym, ghế công viên, xích đu)
    woodLit: '#DDA673',
    woodMid: '#C08654',
    woodDark: '#925F38',
    woodDeep: '#6D4428',

    // Tông kiến trúc Phòng Gym & Yoga hiện đại ấm cúng
    gymWallLit: '#F7EFE2',
    gymWallMid: '#EBE0CE',
    gymWallDark: '#D2C3AC',
    gymTrimLit: '#E8A28E',
    gymTrimDark: '#CC8370',
    gymFrame: '#57463E',
    gymRoofDeck: '#7B949F',
    gymRoofDeckLit: '#90A9B4',
    glassHighlight: 'rgba(255, 253, 247, 0.34)',
    glassHighlightSoft: 'rgba(255, 253, 247, 0.18)',

    // Tông pastel dụng cụ tập & thảm yoga
    pastelCoral: '#EEA095',
    pastelCoralDark: '#D27D73',
    pastelMint: '#99D2BE',
    pastelMintDark: '#73B29C',
    pastelButter: '#F3D582',
    pastelLavender: '#C9B4E0',
    pastelSky: '#A3CEE0',
    pastelRose: '#EAA4B4',

    // Tông Công Viên Trung Tâm (cỏ matcha đậm ấm, đá cuội, gạch hoa, anh đào)
    matchaDeep: '#5C8444',
    matchaMid: '#709B54',
    matchaLit: '#84AE64',
    matchaSoft: '#96BD74',
    stoneLit: '#EFE6D6',
    stoneMid: '#DCD0BC',
    stoneDark: '#C2B39C',
    stoneGrout: '#9C8D77',
    brickLit: '#CE765A',
    brickMid: '#B55E44',
    brickDark: '#924631',
    waterDeep: '#6BB8CA',
    waterMid: '#8FD1DF',
    waterLit: '#BCEAF2',
    sakuraDark: '#D98198',
    sakuraMid: '#F0A4B8',
    sakuraLit: '#FCE0E8',
    barkMid: '#8F6047',
    barkDark: '#6F4733',
    ironDark: '#4D423E',
    ironMid: '#685B56',
  };

  // ==========================================================================
  // 2. CẤU HÌNH 2 TIỆN ÍCH VẬN ĐỘNG & THƯ GIÃN KHỚP BẢN ĐỒ window.TownEngine
  // ==========================================================================
  const LEISURE_FACILITIES = [
    {
      id: 'gym',
      aliasIds: ['gym', 'gym_yoga', 'fitness'],
      name: 'Phòng Gym & Yoga',
      subtitle: 'Máy Chạy Bộ & Thảm Yoga',
      icon: '🏋️',
      gx: 16.35,
      gy: 14.48,
      w: 3.05,
      d: 2.08,
      baseElev: 5.5,
      reqStars: 3,
      reqSrsLv2: 15,
      walkwayConnect: { gx: 15.86, gy: 14.12, w: 3.58, d: 0.40 },
    },
    {
      id: 'park',
      aliasIds: ['park', 'central_park'],
      name: 'Công Viên Trung Tâm',
      subtitle: 'Đài Phun Nước & Anh Đào',
      icon: '🌸',
      gx: 5.20,
      gy: 14.42,
      w: 3.10,
      d: 2.18,
      baseElev: 5.0,
      reqStars: 1,
      reqSrsLv2: 3,
      walkwayConnect: { gx: 5.15, gy: 14.12, w: 4.10, d: 0.36 },
    },
  ];

  // Nguồn tọa độ thống nhất cho cả đồ họa lẫn window.FacilityHotspots
  const GYM_LAYOUT = {
    // Khối nhà chính của phòng gym (gx: 16.45..19.30, gy: 14.60..16.08)
    building: { ox: 0.10, oy: 0.12, w: 2.85, d: 1.48, wallH: 50 },
    treadmills: [
      {
        id: 'gym_treadmill_1',
        gx: 16.92,
        gy: 15.66,
        facing: 'E',
        spotType: 'treadmill',
        activity: 'running',
        winOffsetFrac: 0.11,
      },
      {
        id: 'gym_treadmill_2',
        gx: 17.52,
        gy: 15.66,
        facing: 'E',
        spotType: 'treadmill',
        activity: 'running',
        winOffsetFrac: 0.33,
      },
    ],
    yogaMats: [
      {
        id: 'gym_yoga_mat_1',
        gx: 18.42,
        gy: 15.72,
        facing: 'S',
        spotType: 'yoga_mat',
        activity: 'yoga',
      },
      {
        id: 'gym_yoga_mat_2',
        gx: 18.88,
        gy: 15.72,
        facing: 'S',
        spotType: 'yoga_mat',
        activity: 'stretching',
      },
    ],
  };

  const PARK_LAYOUT = {
    fountain: { ox: 1.56, oy: 1.12 },
    benches: [
      {
        id: 'park_bench_1',
        ox: 0.78,
        oy: 1.24,
        dir: 'v',
        facing: 'E',
      },
      {
        id: 'park_bench_2',
        ox: 2.34,
        oy: 0.96,
        dir: 'v',
        facing: 'W',
      },
    ],
    sakuraTrees: [
      { id: 'sakura_west', ox: 0.54, oy: 0.86, scale: 1.02 },
      { id: 'sakura_east', ox: 2.58, oy: 0.62, scale: 0.92 },
    ],
    swing: { id: 'park_swing_1', ox: 2.38, oy: 1.72, facing: 'N' },
    lamp: { id: 'park_lamp_1', ox: 1.12, oy: 0.56 },
    flowerBeds: [
      { id: 'bed_sw', ox: 0.58, oy: 1.84, w: 0.56, d: 0.24 },
      { id: 'bed_ne', ox: 1.98, oy: 0.32, w: 0.56, d: 0.22 },
      { id: 'bed_se', ox: 1.38, oy: 1.88, w: 0.58, d: 0.22 },
    ],
    fountainSpots: [
      { id: 'park_fountain_north', ox: 1.56, oy: 0.74, facing: 'S' },
      { id: 'park_fountain_south', ox: 1.56, oy: 1.52, facing: 'N' },
    ],
    walkwayPoints: [
      { id: 'park_walkway_1', ox: 1.52, oy: 0.36, facing: 'S' },
      { id: 'park_walkway_2', ox: 1.14, oy: 1.12, facing: 'E' },
      { id: 'park_walkway_3', ox: 1.96, oy: 1.26, facing: 'W' },
      { id: 'park_walkway_4', ox: 1.74, oy: 1.66, facing: 'N' },
    ],
  };

  const manualUnlockOverrides = new Map();
  let hoveredFacilityId = null;

  // ==========================================================================
  // 3. HÌNH HỌC ISOMETRIC 2.5D & CÔNG CỤ VẼ CEL-SHADED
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

  function drawOvalShadow(ctx, x, y, rx, ry, fill = ART.shadowFill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSoftGroundShadow(ctx, gx, gy, w, d, padX = 0.22, padY = 0.22) {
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

    const entry = { canvas, minX, minY, width, height, scale };
    offscreenCache.set(cacheKey, entry);
    return entry;
  }

  function blitStaticCache(ctx, entry) {
    if (!entry || !entry.canvas) return;
    ctx.drawImage(entry.canvas, entry.minX, entry.minY, entry.width, entry.height);
  }

  function computeIsoBounds(gx, gy, w, d, maxElev, extraPadX = 38, extraPadTop = 48, extraPadBot = 28) {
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
  // 5. ĐĂNG KÝ TỌA ĐỘ TƯƠNG TÁC VÀO window.FacilityHotspots.gym & .park
  // ==========================================================================
  function registerFacilityHotspots() {
    global.FacilityHotspots = global.FacilityHotspots || {};

    const gymFac = LEISURE_FACILITIES[0];
    const parkFac = LEISURE_FACILITIES[1];

    // 5.1 Hotspots Phòng Gym & Yoga (máy chạy bộ & thảm tập yoga)
    const gymSpots = [];
    for (const tm of GYM_LAYOUT.treadmills) {
      const worldPt = iso(tm.gx, tm.gy, gymFac.baseElev);
      gymSpots.push({
        id: tm.id,
        facility: 'gym',
        zone: 'treadmill',
        spotType: tm.spotType,
        activity: tm.activity,
        facing: tm.facing,
        gx: tm.gx,
        gy: tm.gy,
        elev: gymFac.baseElev,
        x: Math.round(worldPt.x * 100) / 100,
        y: Math.round(worldPt.y * 100) / 100,
        occupied: false,
      });
    }
    for (const ym of GYM_LAYOUT.yogaMats) {
      const worldPt = iso(ym.gx, ym.gy, gymFac.baseElev);
      gymSpots.push({
        id: ym.id,
        facility: 'gym',
        zone: 'yoga_mat',
        spotType: ym.spotType,
        activity: ym.activity,
        facing: ym.facing,
        gx: ym.gx,
        gy: ym.gy,
        elev: gymFac.baseElev,
        x: Math.round(worldPt.x * 100) / 100,
        y: Math.round(worldPt.y * 100) / 100,
        occupied: false,
      });
    }

    // 5.2 Hotspots Công Viên Trung Tâm (ghế gỗ, khu đài phun nước, đường dạo & xích đu)
    const parkSpots = [];
    for (const b of PARK_LAYOUT.benches) {
      const gx = parkFac.gx + b.ox;
      const gy = parkFac.gy + b.oy;
      const worldPt = iso(gx, gy, parkFac.baseElev);
      parkSpots.push({
        id: b.id,
        facility: 'park',
        zone: 'bench',
        spotType: 'wooden_bench',
        activity: 'resting',
        facing: b.facing,
        gx: Math.round(gx * 100) / 100,
        gy: Math.round(gy * 100) / 100,
        elev: parkFac.baseElev,
        x: Math.round(worldPt.x * 100) / 100,
        y: Math.round(worldPt.y * 100) / 100,
        occupied: false,
      });
    }
    for (const fs of PARK_LAYOUT.fountainSpots) {
      const gx = parkFac.gx + fs.ox;
      const gy = parkFac.gy + fs.oy;
      const worldPt = iso(gx, gy, parkFac.baseElev);
      parkSpots.push({
        id: fs.id,
        facility: 'park',
        zone: 'fountain',
        spotType: 'fountain_area',
        activity: 'admiring_fountain',
        facing: fs.facing,
        gx: Math.round(gx * 100) / 100,
        gy: Math.round(gy * 100) / 100,
        elev: parkFac.baseElev,
        x: Math.round(worldPt.x * 100) / 100,
        y: Math.round(worldPt.y * 100) / 100,
        occupied: false,
      });
    }
    for (const wp of PARK_LAYOUT.walkwayPoints) {
      const gx = parkFac.gx + wp.ox;
      const gy = parkFac.gy + wp.oy;
      const worldPt = iso(gx, gy, parkFac.baseElev);
      parkSpots.push({
        id: wp.id,
        facility: 'park',
        zone: 'walkway',
        spotType: 'pebble_walkway',
        activity: 'strolling',
        facing: wp.facing,
        gx: Math.round(gx * 100) / 100,
        gy: Math.round(gy * 100) / 100,
        elev: parkFac.baseElev,
        x: Math.round(worldPt.x * 100) / 100,
        y: Math.round(worldPt.y * 100) / 100,
        occupied: false,
      });
    }
    {
      const sw = PARK_LAYOUT.swing;
      const gx = parkFac.gx + sw.ox;
      const gy = parkFac.gy + sw.oy;
      const worldPt = iso(gx, gy, parkFac.baseElev);
      parkSpots.push({
        id: sw.id,
        facility: 'park',
        zone: 'swing',
        spotType: 'wooden_swing',
        activity: 'swinging',
        facing: sw.facing,
        gx: Math.round(gx * 100) / 100,
        gy: Math.round(gy * 100) / 100,
        elev: parkFac.baseElev,
        x: Math.round(worldPt.x * 100) / 100,
        y: Math.round(worldPt.y * 100) / 100,
        occupied: false,
      });
    }

    global.FacilityHotspots.gym = gymSpots;
    global.FacilityHotspots.park = parkSpots;
    return global.FacilityHotspots;
  }

  registerFacilityHotspots();

  // ==========================================================================
  // 6. KIỂM TRA TRẠNG THÁI MỞ KHÓA & PHA ÁNH SÁNG NGÀY/ĐÊM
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

  function drawLightHalo(ctx, x, y, radius, alpha, colorType = 'gold', ryRatio = 1, composite = 'screen') {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = composite;
    ctx.translate(x, y);
    if (ryRatio !== 1) ctx.scale(1, ryRatio);

    const g = ctx.createRadialGradient(0, 0, Math.max(1.5, radius * 0.08), 0, 0, radius);
    if (colorType === 'warmWhite') {
      // Đèn trần trắng ấm dịu cho Phòng Gym & Yoga
      g.addColorStop(0, `rgba(255, 250, 232, ${(0.70 * alpha).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(255, 238, 198, ${(0.34 * alpha).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 226, 170, 0)');
    } else {
      // Ánh đèn vàng dịu cho cột đèn Công Viên Trung Tâm
      g.addColorStop(0, `rgba(255, 240, 174, ${(0.72 * alpha).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(255, 208, 118, ${(0.34 * alpha).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 188, 86, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 7. TIỆN ÍCH 1: PHÒNG GYM & YOGA (MÁI BẰNG, QUẢ TẠ 3D, VÁCH KÍNH LỚN)
  // ==========================================================================
  function getGymGlassRect(b) {
    const cfg = GYM_LAYOUT.building;
    const bx = b.gx + cfg.ox;
    const by = b.gy + cfg.oy;
    const bw = cfg.w;
    const bd = cfg.d;
    return {
      bx,
      by,
      bw,
      bd,
      wallH: cfg.wallH,
      glassX: bx + 0.12,
      glassW: bw - 0.24,
      gZBot: b.baseElev + 2.2,
      gZTop: b.baseElev + 38.0,
    };
  }

  function drawGym3DDumbbellSign(ctx, signPt) {
    ctx.save();
    // Chân trụ gắn chắc chắn lên mái bằng
    setOutline(ctx, 2.0);
    ctx.beginPath();
    ctx.moveTo(signPt.x - 16, signPt.y + 7);
    ctx.lineTo(signPt.x - 16, signPt.y + 15.5);
    ctx.moveTo(signPt.x + 16, signPt.y + 7);
    ctx.lineTo(signPt.x + 16, signPt.y + 15.5);
    ctx.stroke();

    // Lớp khối nổi 3D phía sau (extrusion offset +3.2px, +2.4px)
    const ex = 3.2;
    const ey = 2.4;
    setOutline(ctx, ART.outlineW);

    // Thanh ngang phía sau
    ctx.fillStyle = '#B89E82';
    roundRectPath(ctx, signPt.x - 25 + ex, signPt.y - 5.2 + ey, 50, 10.4, 4.8);
    ctx.fill();
    ctx.stroke();

    // Đĩa tạ trái lớp nổi 3D sau (đỏ đất san hô sẫm)
    ctx.fillStyle = '#B8635A';
    roundRectPath(ctx, signPt.x - 37.5 + ex, signPt.y - 10.2 + ey, 8.2, 20.4, 4.0);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, signPt.x - 30.5 + ex, signPt.y - 14.2 + ey, 9.6, 28.4, 4.5);
    ctx.fill();
    ctx.stroke();

    // Đĩa tạ phải lớp nổi 3D sau (xanh mint sẫm)
    ctx.fillStyle = '#5C9682';
    roundRectPath(ctx, signPt.x + 29.2 + ex, signPt.y - 10.2 + ey, 8.2, 20.4, 4.0);
    ctx.fill();
    ctx.stroke();
    roundRectPath(ctx, signPt.x + 20.8 + ex, signPt.y - 14.2 + ey, 9.6, 28.4, 4.5);
    ctx.fill();
    ctx.stroke();

    // Lớp mặt trước quả tạ 3D
    ctx.fillStyle = '#F5E7CE';
    roundRectPath(ctx, signPt.x - 25, signPt.y - 5.2, 50, 10.4, 4.8);
    ctx.fill();
    ctx.stroke();

    // Bánh tạ bên trái (2 lớp pastel san hô ấm + highlight)
    ctx.fillStyle = ART.pastelCoralDark;
    roundRectPath(ctx, signPt.x - 37.5, signPt.y - 10.2, 8.2, 20.4, 4.0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.pastelCoral;
    roundRectPath(ctx, signPt.x - 30.5, signPt.y - 14.2, 9.6, 28.4, 4.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FAD0C7';
    roundRectPath(ctx, signPt.x - 28.8, signPt.y - 11.6, 3.0, 18.0, 1.5);
    ctx.fill();

    // Bánh tạ bên phải (2 lớp pastel mint dịu + highlight)
    ctx.fillStyle = ART.pastelMintDark;
    roundRectPath(ctx, signPt.x + 29.2, signPt.y - 10.2, 8.2, 20.4, 4.0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.pastelMint;
    roundRectPath(ctx, signPt.x + 20.8, signPt.y - 14.2, 9.6, 28.4, 4.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#C9EDE0';
    roundRectPath(ctx, signPt.x + 22.4, signPt.y - 11.6, 3.0, 18.0, 1.5);
    ctx.fill();

    // Tấm nhãn nổi giữa thanh quả tạ
    ctx.fillStyle = '#DFCBB2';
    roundRectPath(ctx, signPt.x - 19.5 + 1.8, signPt.y - 8.6 + 1.6, 39, 17.2, 7.5);
    ctx.fill();
    setOutline(ctx, 1.35);
    ctx.stroke();

    ctx.fillStyle = '#FFFDF7';
    roundRectPath(ctx, signPt.x - 19.5, signPt.y - 8.6, 39, 17.2, 7.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.outline;
    ctx.font = '900 7.6px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GYM & YOGA', signPt.x, signPt.y + 0.4);
    ctx.restore();
  }

  function paintGymBaseStatic(ctx, b) {
    const baseElev = b.baseElev;
    const g = getGymGlassRect(b);

    // 7.1 Lối nối vỉa hè + bóng đổ mềm + nền thềm đá ấm gọn gàng
    drawConnectingWalkway(ctx, b.walkwayConnect);
    drawSoftGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.22);

    drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
      top: '#EAE1D3',
      left: '#D3C7B5',
      right: '#BCB09D',
    }, ART.outlineW, 0);

    // Đường ron đá thềm trước cửa kính
    ctx.save();
    setOutline(ctx, 0.85, 'rgba(66, 46, 38, 0.20)');
    for (let i = 1; i < 6; i++) {
      const lx = b.gx + (b.w * i) / 6;
      const a = iso(lx, g.by + g.bd, baseElev);
      const c = iso(lx, b.gy + b.d, baseElev);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    ctx.restore();

    // 7.2 Khối Phòng Gym hiện đại mái bằng gọn gàng (3 sắc độ kem đá ấm)
    drawIsoBox(ctx, g.bx, g.by, g.bw, g.bd, g.wallH, {
      top: ART.gymWallLit,
      left: ART.gymWallMid,
      right: ART.gymWallDark,
    }, ART.outlineW, baseElev);

    // Dải nhấn pastel đất nung dịu trên đỉnh mặt tường
    drawSouthPanel(ctx, g.bx, g.by + g.bd, g.bw, baseElev + g.wallH - 8.2, baseElev + g.wallH - 1.8, ART.gymTrimLit, 1.25);
    drawEastPanel(ctx, g.bx + g.bw, g.by, g.bd, baseElev + g.wallH - 8.2, baseElev + g.wallH - 1.8, ART.gymTrimDark, 1.25);

    // Mái bằng giật cấp gọn gàng + sân mái màu xanh đá dịu + giếng trời kính
    drawIsoBox(ctx, g.bx - 0.08, g.by - 0.08, g.bw + 0.16, g.bd + 0.16, 5.8, {
      top: '#FAF5EC',
      left: '#E4DACB',
      right: '#CBBFA9',
    }, ART.outlineW, baseElev + g.wallH);

    drawIsoQuad(ctx, g.bx + 0.08, g.by + 0.08, g.bw - 0.16, g.bd - 0.16, ART.gymRoofDeck, 1.2, baseElev + g.wallH + 5.8);
    drawIsoQuad(ctx, g.bx + 0.14, g.by + 0.14, g.bw - 0.28, g.bd - 0.28, ART.gymRoofDeckLit, 0, baseElev + g.wallH + 5.8);

    // Giếng trời kính (skylight) hiện đại trên mái bằng
    drawIsoBox(ctx, g.bx + 0.36, g.by + 0.32, 1.28, 0.72, 2.8, {
      top: '#D4EAF2',
      left: '#E6DDD0',
      right: '#CBBFA9',
    }, 1.3, baseElev + g.wallH + 5.8);
    const skA = iso(g.bx + 1.00, g.by + 0.32, baseElev + g.wallH + 8.6);
    const skB = iso(g.bx + 1.00, g.by + 1.04, baseElev + g.wallH + 8.6);
    setOutline(ctx, 1.15);
    ctx.beginPath();
    ctx.moveTo(skA.x, skA.y);
    ctx.lineTo(skB.x, skB.y);
    ctx.stroke();

    // Cục nóng điều hòa nhỏ gọn góc phải mái bằng
    drawIsoBox(ctx, g.bx + g.bw - 0.64, g.by + 0.24, 0.42, 0.38, 8.0, {
      top: '#F4EEE4',
      left: '#DFD6C8',
      right: '#C6BBA9',
    }, 1.25, baseElev + g.wallH + 5.8);
    const acFan = iso(g.bx + g.bw - 0.43, g.by + 0.63, baseElev + g.wallH + 9.8);
    ctx.fillStyle = '#736C68';
    ctx.beginPath();
    ctx.ellipse(acFan.x, acFan.y, 4.0, 3.1, 0.28, 0, Math.PI * 2);
    ctx.fill();

    // ===== 7.3 VÁCH KÍNH LỚN TRONG SUỐT NHÌN XUYÊN NỘI THẤT SÀN GỖ ẤM =====
    // Khung nhôm tối hiện đại bao quanh vách kính
    drawSouthPanel(
      ctx,
      g.glassX - 0.05,
      g.by + g.bd + 0.005,
      g.glassW + 0.10,
      g.gZBot - 1.4,
      g.gZTop + 1.4,
      ART.gymFrame,
      ART.outlineW
    );

    // Nền tường bên trong phòng Gym & Yoga màu kem sáng ấm áp
    const glassPts = drawSouthPanel(
      ctx,
      g.glassX,
      g.by + g.bd + 0.015,
      g.glassW,
      g.gZBot,
      g.gZTop,
      '#F5EBD8',
      ART.detailW
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(glassPts[0].x, glassPts[0].y);
    ctx.lineTo(glassPts[1].x, glassPts[1].y);
    ctx.lineTo(glassPts[2].x, glassPts[2].y);
    ctx.lineTo(glassPts[3].x, glassPts[3].y);
    ctx.closePath();
    ctx.clip();

    // 1) SÀN GỖ ẤM BÊN TRONG PHÒNG GYM (nhìn xuyên rõ qua vách kính lớn)
    const floorTopZ = g.gZBot + 8.6;
    drawSouthPanel(ctx, g.glassX, g.by + g.bd + 0.018, g.glassW, g.gZBot, floorTopZ, ART.woodLit, 0);
    // Dải bóng gỗ ấm dọc chân tường sau
    drawSouthPanel(ctx, g.glassX, g.by + g.bd + 0.019, g.glassW, floorTopZ - 2.6, floorTopZ, ART.woodMid, 0);
    // Các đường vân ván sàn gỗ chạy song song
    setOutline(ctx, 0.75, 'rgba(109, 68, 40, 0.28)');
    for (const fz of [g.gZBot + 2.8, g.gZBot + 5.6, floorTopZ]) {
      const a = iso(g.glassX, g.by + g.bd + 0.02, fz);
      const c = iso(g.glassX + g.glassW, g.by + g.bd + 0.02, fz);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    // Khớp nối ván gỗ dọc nhẹ
    for (let p = 1; p <= 7; p++) {
      const px = g.glassX + (g.glassW * p) / 8;
      const a = iso(px, g.by + g.bd + 0.02, g.gZBot + (p % 2 === 0 ? 0 : 2.8));
      const c = iso(px, g.by + g.bd + 0.02, g.gZBot + (p % 2 === 0 ? 5.6 : 8.6));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }

    // Len chân tường gỗ nâu trên tường sau
    drawSouthPanel(ctx, g.glassX, g.by + g.bd + 0.02, g.glassW, floorTopZ, floorTopZ + 1.8, ART.woodDark, 0);

    // 2) GƯƠNG SOI LỚN TRÊN TƯỜNG SAU (phản chiếu ánh sáng dịu, khung gỗ mảnh)
    const mirX = g.glassX + 0.24;
    const mirW = 1.66;
    const mirZBot = floorTopZ + 4.0;
    const mirZTop = g.gZTop - 6.8;
    // Khung gỗ gương soi
    drawSouthPanel(ctx, mirX - 0.03, g.by + g.bd + 0.021, mirW + 0.06, mirZBot - 1.0, mirZTop + 1.0, ART.woodDark, 1.1);
    const mirPts = drawSouthPanel(ctx, mirX, g.by + g.bd + 0.022, mirW, mirZBot, mirZTop, '#DDEBF0', 1.0);
    // Vệt phản chiếu sáng chéo trên mặt gương soi lớn
    fillPoly(
      ctx,
      [
        lerpPt(mirPts[0], mirPts[1], 0.14),
        lerpPt(mirPts[0], mirPts[1], 0.24),
        lerpPt(mirPts[3], mirPts[2], 0.16),
        lerpPt(mirPts[3], mirPts[2], 0.06),
      ],
      'rgba(255, 255, 255, 0.45)',
      0
    );
    fillPoly(
      ctx,
      [
        lerpPt(mirPts[0], mirPts[1], 0.62),
        lerpPt(mirPts[0], mirPts[1], 0.68),
        lerpPt(mirPts[3], mirPts[2], 0.60),
        lerpPt(mirPts[3], mirPts[2], 0.54),
      ],
      'rgba(255, 255, 255, 0.30)',
      0
    );
    // Đường ghép 2 tấm gương đứng mảnh
    const mirMidT = iso(mirX + mirW * 0.5, g.by + g.bd + 0.023, mirZTop);
    const mirMidB = iso(mirX + mirW * 0.5, g.by + g.bd + 0.023, mirZBot);
    setOutline(ctx, 0.85, 'rgba(66, 46, 38, 0.24)');
    ctx.beginPath();
    ctx.moveTo(mirMidT.x, mirMidT.y);
    ctx.lineTo(mirMidB.x, mirMidB.y);
    ctx.stroke();

    // 3) 2 MÁY CHẠY BỘ TĨNH (khung thân, tay vịn, màn hình LED — vạch băng chuyền động vẽ mỗi frame)
    for (let i = 0; i < GYM_LAYOUT.treadmills.length; i++) {
      const tm = GYM_LAYOUT.treadmills[i];
      const tx = g.glassX + g.glassW * tm.winOffsetFrac;
      const deckW = 0.46;
      const baseZ = g.gZBot + 3.6;

      // Bóng mềm dưới máy chạy bộ trên sàn gỗ
      const shPt = iso(tx + deckW * 0.5, g.by + g.bd + 0.023, baseZ - 1.2);
      drawOvalShadow(ctx, shPt.x, shPt.y + 1.5, 13.5, 4.2, ART.shadowSoft);

      // Thân đế máy chạy bộ + mặt băng chuyền đen xám
      drawSouthPanel(ctx, tx, g.by + g.bd + 0.024, deckW, baseZ, baseZ + 2.8, '#534A48', 1.15);
      // Viền cam pastel hông máy
      drawSouthPanel(ctx, tx + 0.03, g.by + g.bd + 0.025, deckW - 0.06, baseZ + 0.5, baseZ + 1.5, ART.pastelCoral, 0);

      // Đầu motor phía trước máy
      drawSouthPanel(ctx, tx + deckW - 0.11, g.by + g.bd + 0.025, 0.11, baseZ, baseZ + 4.4, '#6A615E', 1.1);

      // Trụ nghiêng + tay vịn + bảng điều khiển LED
      const postBot = iso(tx + deckW - 0.06, g.by + g.bd + 0.026, baseZ + 4.2);
      const postTop = iso(tx + deckW - 0.11, g.by + g.bd + 0.026, baseZ + 16.5);
      const railEnd = iso(tx + deckW - 0.25, g.by + g.bd + 0.026, baseZ + 13.2);

      setOutline(ctx, 2.3, ART.outline);
      ctx.beginPath();
      ctx.moveTo(postBot.x, postBot.y);
      ctx.lineTo(postTop.x, postTop.y);
      ctx.lineTo(railEnd.x, railEnd.y);
      ctx.stroke();

      setOutline(ctx, 1.3, '#88807C');
      ctx.beginPath();
      ctx.moveTo(postBot.x, postBot.y);
      ctx.lineTo(postTop.x, postTop.y);
      ctx.stroke();

      // Màn hình LED máy chạy bộ
      ctx.fillStyle = '#4B4442';
      setOutline(ctx, 1.0);
      roundRectPath(ctx, postTop.x - 4.4, postTop.y - 3.6, 8.8, 5.2, 1.4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ART.pastelMint;
      ctx.fillRect(postTop.x - 3.0, postTop.y - 2.3, 6.0, 2.6);
    }

    // 4) GIÁ TẠ ĐƠN NHIỀU MÀU PASTEL (ở giữa phòng gym)
    const rackX = g.glassX + g.glassW * 0.56;
    const rackW = 0.50;
    const rackZ = g.gZBot + 4.2;
    const rackCenter = iso(rackX + rackW * 0.5, g.by + g.bd + 0.023, rackZ - 0.6);
    drawOvalShadow(ctx, rackCenter.x, rackCenter.y + 1.2, 12.5, 3.8, ART.shadowSoft);

    // Khung chữ A giá tạ
    const rLeftB = iso(rackX + 0.04, g.by + g.bd + 0.024, rackZ);
    const rLeftT = iso(rackX + 0.08, g.by + g.bd + 0.024, rackZ + 11.2);
    const rRightB = iso(rackX + rackW - 0.04, g.by + g.bd + 0.024, rackZ);
    const rRightT = iso(rackX + rackW - 0.08, g.by + g.bd + 0.024, rackZ + 11.2);
    setOutline(ctx, 1.9, ART.gymFrame);
    ctx.beginPath();
    ctx.moveTo(rLeftB.x, rLeftB.y);
    ctx.lineTo(rLeftT.x, rLeftT.y);
    ctx.moveTo(rRightB.x, rRightB.y);
    ctx.lineTo(rRightT.x, rRightT.y);
    ctx.stroke();
    // 2 thanh kệ đỡ tạ
    drawSouthPanel(ctx, rackX + 0.04, g.by + g.bd + 0.025, rackW - 0.08, rackZ + 4.4, rackZ + 5.7, '#6D5E57', 0.9);
    drawSouthPanel(ctx, rackX + 0.06, g.by + g.bd + 0.025, rackW - 0.12, rackZ + 9.4, rackZ + 10.6, '#6D5E57', 0.9);

    // Các cặp tạ đơn nhiều màu pastel xếp gọn trên 2 tầng giá
    const topDumbbells = [ART.pastelCoral, ART.pastelButter, ART.pastelMint];
    const botDumbbells = [ART.pastelLavender, ART.pastelSky, ART.pastelRose];
    for (let k = 0; k < 3; k++) {
      const fx = rackX + 0.12 + k * 0.13;
      const pTop = iso(fx, g.by + g.bd + 0.027, rackZ + 11.3);
      const pBot = iso(fx, g.by + g.bd + 0.027, rackZ + 6.4);

      for (const [pt, col] of [[pTop, topDumbbells[k]], [pBot, botDumbbells[k]]]) {
        setOutline(ctx, 0.9);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(pt.x - 1.8, pt.y, 1.9, 0, Math.PI * 2);
        ctx.arc(pt.x + 1.8, pt.y + 0.7, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 5) THẢM TẬP YOGA TRẢI SẴN + GIỎ THẢM YOGA CUỘN TRÒN (bên phải)
    // Thảm yoga trải phẳng trên sàn gỗ ấm (hồng đất pastel)
    const matX = g.glassX + g.glassW * 0.76;
    const matPts = [
      iso(matX, g.by + g.bd + 0.024, g.gZBot + 4.4),
      iso(matX + 0.36, g.by + g.bd + 0.024, g.gZBot + 4.4),
      iso(matX + 0.30, g.by + g.bd + 0.024, g.gZBot + 1.5),
      iso(matX - 0.06, g.by + g.bd + 0.024, g.gZBot + 1.5),
    ];
    fillPoly(ctx, matPts, ART.pastelRose, 1.05);

    // Giỏ gỗ nhỏ đựng 3 cuộn thảm tập yoga cuộn tròn (xanh mint, tím lavender, san hô)
    const rollBase = iso(g.glassX + g.glassW * 0.79, g.by + g.bd + 0.025, floorTopZ + 0.6);
    const rolledMats = [
      { dx: -4.2, h: 11.5, col: ART.pastelMint, spiral: '#5D9B86' },
      { dx: 0.0, h: 13.0, col: ART.pastelLavender, spiral: '#8B75A8' },
      { dx: 4.2, h: 10.8, col: ART.pastelCoral, spiral: '#B5635A' },
    ];
    for (const rm of rolledMats) {
      ctx.fillStyle = rm.col;
      setOutline(ctx, 1.0);
      roundRectPath(ctx, rollBase.x + rm.dx - 2.1, rollBase.y - rm.h, 4.2, rm.h, 1.4);
      ctx.fill();
      ctx.stroke();
      // Đầu cuộn xoắn ốc phía trên thảm yoga
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(rollBase.x + rm.dx, rollBase.y - rm.h + 0.6, 2.0, 1.0, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rm.spiral;
      ctx.beginPath();
      ctx.arc(rollBase.x + rm.dx, rollBase.y - rm.h + 0.6, 0.75, 0, Math.PI * 2);
      ctx.fill();
    }
    // Hộp gỗ thấp giữ các cuộn thảm yoga
    ctx.fillStyle = ART.woodMid;
    setOutline(ctx, 1.1);
    roundRectPath(ctx, rollBase.x - 7.0, rollBase.y - 5.2, 14.0, 5.6, 1.5);
    ctx.fill();
    ctx.stroke();

    // 6) CÂY XANH LỌC KHÔNG KHÍ Ở GÓC PHÒNG (cây trầu bà lá xẻ / lưỡi hổ trong chậu gốm kem)
    const plantPt = iso(g.glassX + g.glassW * 0.93, g.by + g.bd + 0.026, g.gZBot + 3.4);
    drawOvalShadow(ctx, plantPt.x, plantPt.y + 1.4, 6.2, 2.6, ART.shadowSoft);
    // Chậu gốm trắng kem 2 sắc độ
    ctx.fillStyle = '#F5EFE2';
    setOutline(ctx, 1.15);
    ctx.beginPath();
    ctx.moveTo(plantPt.x - 4.8, plantPt.y - 7.2);
    ctx.lineTo(plantPt.x + 4.8, plantPt.y - 7.2);
    ctx.lineTo(plantPt.x + 3.6, plantPt.y + 0.4);
    ctx.lineTo(plantPt.x - 3.6, plantPt.y + 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lá xanh lọc không khí vươn cao 3 sắc độ matcha
    const leaves = [
      [-4.2, -16.5, -1.2, -7.2, ART.matchaDeep],
      [4.4, -15.5, 1.4, -7.2, ART.matchaDeep],
      [-2.0, -21.0, 0.2, -7.2, ART.matchaMid],
      [2.2, -19.2, 0.8, -7.2, ART.matchaLit],
    ];
    for (const [tipX, tipY, baseX, baseY, col] of leaves) {
      ctx.fillStyle = col;
      setOutline(ctx, 1.0);
      ctx.beginPath();
      ctx.moveTo(plantPt.x + baseX - 1.4, plantPt.y + baseY);
      ctx.quadraticCurveTo(plantPt.x + tipX * 1.15, plantPt.y + (tipY + baseY) * 0.5, plantPt.x + tipX, plantPt.y + tipY);
      ctx.quadraticCurveTo(plantPt.x + baseX + 2.2, plantPt.y + (tipY + baseY) * 0.55, plantPt.x + baseX + 1.4, plantPt.y + baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 7) Dãy 3 đèn trần trắng ấm dịu treo thanh mảnh bên trong phòng gym
    for (const frac of [0.22, 0.52, 0.82]) {
      const topL = iso(g.glassX + g.glassW * frac, g.by + g.bd + 0.026, g.gZTop);
      const lampL = iso(g.glassX + g.glassW * frac, g.by + g.bd + 0.026, g.gZTop - 4.4);
      setOutline(ctx, 1.0);
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(lampL.x, lampL.y);
      ctx.stroke();
      ctx.fillStyle = '#FFF9E8';
      roundRectPath(ctx, lampL.x - 5.2, lampL.y - 1.2, 10.4, 3.0, 1.4);
      ctx.fill();
      ctx.stroke();
    }

    // 8) LỚP KÍNH TRONG SUỐT & VỆT PHẢN CHIẾU CHÉO NHẸ
    drawSouthPanel(ctx, g.glassX, g.by + g.bd + 0.027, g.glassW, g.gZBot, g.gZTop, 'rgba(218, 240, 246, 0.20)', 0);

    const r1 = [
      lerpPt(glassPts[0], glassPts[1], 0.07),
      lerpPt(glassPts[0], glassPts[1], 0.17),
      lerpPt(glassPts[3], glassPts[2], 0.11),
      lerpPt(glassPts[3], glassPts[2], 0.01),
    ];
    fillPoly(ctx, r1, ART.glassHighlight, 0);

    const r2 = [
      lerpPt(glassPts[0], glassPts[1], 0.21),
      lerpPt(glassPts[0], glassPts[1], 0.24),
      lerpPt(glassPts[3], glassPts[2], 0.18),
      lerpPt(glassPts[3], glassPts[2], 0.15),
    ];
    fillPoly(ctx, r2, ART.glassHighlightSoft, 0);

    const r3 = [
      lerpPt(glassPts[0], glassPts[1], 0.60),
      lerpPt(glassPts[0], glassPts[1], 0.68),
      lerpPt(glassPts[3], glassPts[2], 0.61),
      lerpPt(glassPts[3], glassPts[2], 0.53),
    ];
    fillPoly(ctx, r3, ART.glassHighlightSoft, 0);
    ctx.restore();

    // Khung chia vách kính hiện đại (3 khoang kính lớn + tay nắm cửa kính ở giữa)
    fillPoly(ctx, glassPts, null, ART.detailW);
    setOutline(ctx, 1.45, ART.gymFrame);
    for (const frac of [0.35, 0.67]) {
      const pT = iso(g.glassX + g.glassW * frac, g.by + g.bd + 0.028, g.gZTop);
      const pB = iso(g.glassX + g.glassW * frac, g.by + g.bd + 0.028, g.gZBot);
      ctx.beginPath();
      ctx.moveTo(pT.x, pT.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }
    // Tay nắm cửa kính đôi bằng gỗ ấm ở giữa
    for (const dx of [-0.035, 0.035]) {
      const hA = iso(g.glassX + g.glassW * 0.51 + dx, g.by + g.bd + 0.03, g.gZBot + 16.5);
      const hB = iso(g.glassX + g.glassW * 0.51 + dx, g.by + g.bd + 0.03, g.gZBot + 10.5);
      setOutline(ctx, 1.8, ART.woodDark);
      ctx.beginPath();
      ctx.moveTo(hA.x, hA.y);
      ctx.lineTo(hB.x, hB.y);
      ctx.stroke();
    }

    // Cửa kính lớn mặt hông phía Đông
    drawEastPanel(ctx, g.bx + g.bw + 0.01, g.by + 0.24, g.bd - 0.48, baseElev + 8.5, baseElev + 36.0, ART.gymFrame, 1.5);
    const eastGlass = drawEastPanel(ctx, g.bx + g.bw + 0.018, g.by + 0.30, g.bd - 0.60, baseElev + 10.0, baseElev + 34.5, '#C9E4EC', 1.2);
    fillPoly(
      ctx,
      [
        lerpPt(eastGlass[0], eastGlass[1], 0.20),
        lerpPt(eastGlass[0], eastGlass[1], 0.38),
        lerpPt(eastGlass[3], eastGlass[2], 0.28),
        lerpPt(eastGlass[3], eastGlass[2], 0.10),
      ],
      'rgba(255, 253, 247, 0.32)',
      0
    );

    // 7.4 Biển hiệu hình quả tạ nổi 3D trên mái bằng
    const signPt = iso(g.bx + g.bw * 0.50, g.by + g.bd + 0.04, baseElev + g.wallH + 16.5);
    drawGym3DDumbbellSign(ctx, signPt);

    // 7.5 Hai chậu cây trang trí đối xứng hai bên thềm Phòng Gym
    for (const px of [b.gx + 0.32, b.gx + b.w - 0.32]) {
      const pt = iso(px, b.gy + 1.84, baseElev);
      drawOvalShadow(ctx, pt.x + 1.0, pt.y + 1.8, 7.2, 3.4, ART.shadowFill);
      ctx.fillStyle = '#E4DBCD';
      setOutline(ctx, 1.35);
      roundRectPath(ctx, pt.x - 5.2, pt.y - 8.2, 10.4, 8.6, 2.2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ART.matchaMid;
      ctx.beginPath();
      ctx.moveTo(pt.x - 3.2, pt.y - 8.0);
      ctx.lineTo(pt.x - 4.4, pt.y - 17.5);
      ctx.lineTo(pt.x - 0.8, pt.y - 8.0);
      ctx.moveTo(pt.x + 0.8, pt.y - 8.0);
      ctx.lineTo(pt.x + 4.4, pt.y - 16.8);
      ctx.lineTo(pt.x + 3.2, pt.y - 8.0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ART.matchaSoft;
      ctx.beginPath();
      ctx.moveTo(pt.x - 2.0, pt.y - 8.0);
      ctx.lineTo(pt.x, pt.y - 20.0);
      ctx.lineTo(pt.x + 2.0, pt.y - 8.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Hoạt ảnh nhẹ mỗi frame cho Phòng Gym: vạch băng chuyền di chuyển trên 2 máy chạy bộ
  function drawGymAnimatedBelts(ctx, b, t) {
    const g = getGymGlassRect(b);
    const baseZ = g.gZBot + 3.6;
    const deckW = 0.46;

    ctx.save();
    for (let i = 0; i < GYM_LAYOUT.treadmills.length; i++) {
      const tm = GYM_LAYOUT.treadmills[i];
      const tx = g.glassX + g.glassW * tm.winOffsetFrac;
      const speed = i === 0 ? 0.55 : 0.44;
      const beltLeft = tx + 0.03;
      const beltRight = tx + deckW - 0.13;
      const beltSpan = beltRight - beltLeft;

      // Vẽ 4 vạch băng chuyền trôi ngược mượt mà mỗi frame
      setOutline(ctx, 1.25, 'rgba(245, 236, 222, 0.82)');
      for (let s = 0; s < 4; s++) {
        // Di chuyển từ phải sang trái (người chạy hướng về màn hình)
        const frac = 1 - ((t * speed + s * 0.25 + i * 0.12) % 1);
        const sx = beltLeft + frac * beltSpan;
        const pTop = iso(sx, g.by + g.bd + 0.026, baseZ + 2.55);
        const pBot = iso(sx, g.by + g.bd + 0.026, baseZ + 1.55);
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.stroke();
      }

      // Chấm tín hiệu LED nhịp chạy nhẹ trên màn hình
      const ledPt = iso(tx + deckW - 0.11, g.by + g.bd + 0.027, baseZ + 16.5);
      const pulse = 0.55 + Math.sin(t * 4.5 + i * 2.1) * 0.45;
      ctx.fillStyle = `rgba(255, 250, 224, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ledPt.x + 1.6, ledPt.y - 1.0, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function collectGymDrawables(b, drawables, lightPhase, t) {
    const glowK = getNightGlowStrength(lightPhase);
    const g = getGymGlassRect(b);

    const baseBounds = computeIsoBounds(b.gx, b.gy, b.w, b.d, 90, 48, 52, 24);
    const baseCache = getOrBuildStaticCache2x('leisure_gym_base_2x', baseBounds, (cctx) => {
      paintGymBaseStatic(cctx, b);
    });

    drawables.push({
      sortKey: g.bx + g.bw * 0.52 + g.by + g.bd * 0.72,
      draw: (ctx) => {
        blitStaticCache(ctx, baseCache);
        drawGymAnimatedBelts(ctx, b, t);

        // Ánh đèn trần trắng ấm dịu tỏa ra bên trong kính lúc tối
        if (glowK > 0.04) {
          for (const frac of [0.24, 0.52, 0.80]) {
            const lp = iso(g.glassX + g.glassW * frac, g.by + g.bd + 0.02, g.gZTop - 10.0);
            drawLightHalo(ctx, lp.x, lp.y, 40, glowK * 0.46, 'warmWhite', 0.82, 'screen');
          }
        }
      },
    });
  }

  // ==========================================================================
  // 8. TIỆN ÍCH 2: CÔNG VIÊN TRUNG TÂM (CỎ MATCHA, ĐÁ CUỘI, ĐÀI PHUN NƯỚC 2 TẦNG)
  // ==========================================================================
  function paintParkGroundStatic(ctx, b) {
    const baseElev = b.baseElev;

    // 8.1 Lối nối vỉa hè + bóng đổ mềm + viền đá bo công viên 3 sắc độ
    drawConnectingWalkway(ctx, b.walkwayConnect);
    drawSoftGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.22, 0.22);

    drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
      top: ART.stoneLit,
      left: ART.stoneMid,
      right: ART.stoneDark,
    }, ART.outlineW, 0);

    // Khe chia khối đá bo viền mềm
    ctx.save();
    setOutline(ctx, 0.9, 'rgba(66, 46, 38, 0.26)');
    for (let i = 1; i <= 7; i++) {
      const ux = b.gx + (b.w * i) / 8;
      const a1 = iso(ux, b.gy, baseElev);
      const a2 = iso(ux, b.gy + 0.14, baseElev);
      const b1 = iso(ux, b.gy + b.d - 0.14, baseElev);
      const b2 = iso(ux, b.gy + b.d, baseElev);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
    }
    ctx.restore();

    // 8.2 Thảm cỏ xanh matcha đậm ấm (thoáng mắt, 3 sắc độ nhẹ nhàng)
    const pad = 0.14;
    drawIsoQuad(ctx, b.gx + pad, b.gy + pad, b.w - pad * 2, b.d - pad * 2, ART.matchaDeep, 1.3, baseElev + 0.1);
    drawIsoQuad(ctx, b.gx + pad + 0.05, b.gy + pad + 0.05, b.w - (pad + 0.05) * 2, b.d - (pad + 0.05) * 2, ART.matchaMid, 0, baseElev + 0.12);

    // Mảng sáng cỏ matcha ấm tự nhiên ở giữa
    const centerPt = iso(b.gx + PARK_LAYOUT.fountain.ox, b.gy + PARK_LAYOUT.fountain.oy, baseElev + 0.18);
    ctx.fillStyle = ART.matchaLit;
    ctx.beginPath();
    ctx.ellipse(centerPt.x, centerPt.y, 76, 36, 0, 0, Math.PI * 2);
    ctx.fill();

    // 8.3 Lối đi lát đá cuội cong mềm uốn quanh đài phun nước trung tâm
    const pathNodes = [
      [1.52, 0.18],
      [1.46, 0.44],
      [1.22, 0.72],
      [1.08, 1.06],
      [1.22, 1.44],
      [1.58, 1.62],
      [1.96, 1.46],
      [2.06, 1.12],
      [1.88, 0.76],
      [1.56, 0.64],
    ];

    // Lớp nền đất cát ấm mềm tạo đường uốn lượn liên tục dưới các viên đá cuội
    ctx.save();
    ctx.strokeStyle = ART.stoneGrout;
    ctx.lineWidth = 15.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < pathNodes.length; i++) {
      const p = iso(b.gx + pathNodes[i][0], b.gy + pathNodes[i][1], baseElev + 0.22);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    ctx.strokeStyle = '#D9CCB5';
    ctx.lineWidth = 12.2;
    ctx.stroke();
    ctx.restore();

    // Các viên đá cuội bo tròn 3 sắc độ trải mềm dọc theo đường cong
    const pebblePalette = [ART.stoneLit, ART.stoneMid, '#E6D9C3', '#CFC1A9'];
    for (let i = 0; i < pathNodes.length - 1; i++) {
      const [x0, y0] = pathNodes[i];
      const [x1, y1] = pathNodes[i + 1];
      const subSteps = 3;
      for (let s = 0; s < subSteps; s++) {
        const u = s / subSteps;
        const gx = lerp(x0, x1, u);
        const gy = lerp(y0, y1, u);
        const pt = iso(b.gx + gx, b.gy + gy, baseElev + 0.26);
        const idx = i * subSteps + s;
        const offX = (idx % 2 === 0 ? -2.2 : 2.2);
        const offY = (idx % 3 === 0 ? -1.0 : 1.0);
        ctx.fillStyle = pebblePalette[idx % pebblePalette.length];
        setOutline(ctx, 0.85, 'rgba(66, 46, 38, 0.42)');
        ctx.beginPath();
        ctx.ellipse(pt.x + offX, pt.y + offY, 4.8 + (idx % 2), 2.5 + (idx % 2) * 0.4, (idx % 3 - 1) * 0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Sân tròn lát đá trung tâm đặt đài phun nước 2 tầng
    ctx.fillStyle = ART.stoneMid;
    setOutline(ctx, 1.35);
    ctx.beginPath();
    ctx.ellipse(centerPt.x, centerPt.y + 0.8, 35, 17.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ART.stoneLit;
    ctx.beginPath();
    ctx.ellipse(centerPt.x, centerPt.y, 28, 13.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 8.4 Viền bồn hoa gạch thấp trồng hoa nhiều màu (bố trí gọn ở rìa, giữ khoảng cỏ thoáng mắt)
    for (let i = 0; i < PARK_LAYOUT.flowerBeds.length; i++) {
      const bed = PARK_LAYOUT.flowerBeds[i];
      drawLowBrickFlowerBedStatic(ctx, b.gx + bed.ox - bed.w * 0.5, b.gy + bed.oy - bed.d * 0.5, bed.w, bed.d, baseElev + 0.2, i);
    }

    // Vài cụm ngọn cỏ matcha thưa thoáng mắt (không rối)
    ctx.save();
    setOutline(ctx, 1.15, ART.matchaDeep);
    const tufts = [
      [0.44, 0.44],
      [0.42, 1.44],
      [2.64, 1.24],
      [1.10, 1.84],
    ];
    for (const [ox, oy] of tufts) {
      const tp = iso(b.gx + ox, b.gy + oy, baseElev + 0.2);
      ctx.beginPath();
      ctx.moveTo(tp.x - 2.8, tp.y);
      ctx.lineTo(tp.x - 4.0, tp.y - 3.4);
      ctx.moveTo(tp.x, tp.y);
      ctx.lineTo(tp.x, tp.y - 4.2);
      ctx.moveTo(tp.x + 2.8, tp.y);
      ctx.lineTo(tp.x + 4.0, tp.y - 3.0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLowBrickFlowerBedStatic(ctx, gx, gy, w, d, elev, seed) {
    // Bóng đổ mềm dưới bồn gạch
    drawIsoQuad(ctx, gx + 0.05, gy + 0.05, w, d, ART.shadowSoft, 0, elev);

    // Thành bồn gạch thấp 3 sắc độ đất nung
    drawIsoBox(ctx, gx, gy, w, d, 5.2, {
      top: ART.brickLit,
      left: ART.brickMid,
      right: ART.brickDark,
    }, 1.35, elev);

    // Nét chia viên gạch trên mặt trước thành bồn
    ctx.save();
    setOutline(ctx, 0.85, 'rgba(66, 46, 38, 0.36)');
    for (let k = 1; k <= 3; k++) {
      const ux = gx + (w * k) / 4;
      const pT = iso(ux, gy + d, elev + 5.2);
      const pB = iso(ux, gy + d, elev);
      ctx.beginPath();
      ctx.moveTo(pT.x, pT.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }
    ctx.restore();

    // Lớp đất ẩm bên trong bồn gạch
    drawIsoQuad(ctx, gx + 0.05, gy + 0.05, w - 0.10, d - 0.10, '#6B4E3B', 0.9, elev + 5.2);

    // Cụm lá xanh & hoa nhiều màu tươi tắn (hồng, vàng bơ, kem, tím lavender, cam đào)
    const flowerPalettes = [
      ['#F2A2B4', '#F6D87E', '#FFFBF0', '#C9B2E0'],
      ['#F4B882', '#F2A2B4', '#FFFBF0', '#F6D87E'],
      ['#C9B2E0', '#FFFBF0', '#F2A2B4', '#F6D87E'],
    ];
    const pal = flowerPalettes[seed % flowerPalettes.length];
    for (let i = 0; i < 4; i++) {
      const frac = 0.16 + i * 0.22;
      const lp = iso(gx + w * frac, gy + d * 0.5, elev + 6.8);
      ctx.fillStyle = i % 2 === 0 ? ART.matchaMid : ART.matchaSoft;
      setOutline(ctx, 0.95);
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal[i];
      setOutline(ctx, 0.8);
      ctx.beginPath();
      ctx.arc(lp.x + (i % 2 === 0 ? -1.0 : 1.0), lp.y - 2.0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Đài phun nước 2 tầng bằng đá (phần tĩnh cache 2x)
  function paintParkFountainStatic(ctx, gx, gy, elev) {
    const pt = iso(gx, gy, elev);

    drawOvalShadow(ctx, pt.x + 2.5, pt.y + 3.2, 24.5, 12.2, ART.shadowFill);

    // Bể đá tầng dưới 3 sắc độ
    setOutline(ctx, ART.outlineW);
    ctx.fillStyle = ART.stoneDark;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 1.2, 21.5, 10.8, 0, 0, Math.PI);
    ctx.lineTo(pt.x - 21.5, pt.y - 8.2);
    ctx.lineTo(pt.x + 21.5, pt.y - 8.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Miệng vành đá tầng dưới
    ctx.fillStyle = ART.stoneLit;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 8.2, 21.5, 10.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mặt nước xanh ngọc trong bể dưới
    ctx.fillStyle = ART.waterMid;
    setOutline(ctx, 1.2);
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 8.0, 17.2, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Trụ đá trung tâm nâng tầng 1
    setOutline(ctx, 1.45);
    ctx.fillStyle = ART.stoneMid;
    roundRectPath(ctx, pt.x - 4.4, pt.y - 21.5, 8.8, 13.5, 2.5);
    ctx.fill();
    ctx.stroke();

    // Bát đá Tầng 1 (rộng)
    ctx.fillStyle = ART.stoneDark;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 19.2, 12.4, 5.8, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ART.stoneLit;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 21.2, 12.6, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ART.waterLit;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 21.4, 9.6, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trụ đá nhỏ nâng tầng 2
    setOutline(ctx, 1.35);
    ctx.fillStyle = ART.stoneMid;
    roundRectPath(ctx, pt.x - 2.8, pt.y - 31.0, 5.6, 9.6, 1.8);
    ctx.fill();
    ctx.stroke();

    // Bát đá Tầng 2 (nhỏ gọn phía trên)
    ctx.fillStyle = ART.stoneLit;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 31.2, 7.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ART.waterLit;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 31.4, 5.6, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chóp vòi phun đá tròn đỉnh đài
    ctx.fillStyle = ART.stoneLit;
    setOutline(ctx, 1.3);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 34.4, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Hoạt ảnh mượt mỗi frame: các tia nước nhỏ lấp lánh bắn lên hạ xuống từ đài phun nước 2 tầng
  function drawParkFountainAnimatedWater(ctx, gx, gy, elev, t) {
    const pt = iso(gx, gy, elev);

    ctx.save();
    // 1) Gợn sóng đồng tâm dịu trên mặt bể tầng dưới
    for (let r = 0; r < 2; r++) {
      const prog = (t * 0.72 + r * 0.5) % 1;
      ctx.strokeStyle = `rgba(255, 255, 255, ${((1 - prog) * 0.72).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y - 8.0, 4.5 + prog * 11.5, 2.0 + prog * 5.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2) 4 tia nước mảnh bắn lên từ đỉnh chóp rơi vào bát tầng 2 & tầng 1
    const upperJets = [
      { dx: -6.2, endY: -21.8, peakY: -45.5 },
      { dx: 6.2, endY: -21.8, peakY: -45.5 },
      { dx: -3.4, endY: -31.0, peakY: -43.0 },
      { dx: 3.4, endY: -31.0, peakY: -43.0 },
    ];
    for (let i = 0; i < upperJets.length; i++) {
      const j = upperJets[i];
      const pulse = Math.sin(t * 5.2 + i * 1.55) * 1.3;
      ctx.strokeStyle = 'rgba(220, 248, 255, 0.88)';
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - 36.2);
      ctx.quadraticCurveTo(pt.x + j.dx * 0.52, pt.y + j.peakY + pulse, pt.x + j.dx, pt.y + j.endY);
      ctx.stroke();

      // Hạt nước lấp lánh bay theo đường parabol mượt mà
      const u = (t * 1.25 + i * 0.27) % 1;
      const inv = 1 - u;
      const sx = inv * inv * pt.x + 2 * inv * u * (pt.x + j.dx * 0.52) + u * u * (pt.x + j.dx);
      const sy = inv * inv * (pt.y - 36.2) + 2 * inv * u * (pt.y + j.peakY + pulse) + u * u * (pt.y + j.endY);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) 4 tia nước tràn xuống từ tầng 1 vào bể dưới kèm bọt trắng lấp lánh
    const lowerJets = [
      { startX: -10.2, endX: -13.6, endY: -8.6 },
      { startX: 10.2, endX: 13.6, endY: -8.6 },
      { startX: -5.4, endX: -7.4, endY: -5.4 },
      { startX: 5.4, endX: 7.4, endY: -5.4 },
    ];
    for (let i = 0; i < lowerJets.length; i++) {
      const lj = lowerJets[i];
      ctx.strokeStyle = 'rgba(205, 243, 252, 0.82)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pt.x + lj.startX, pt.y - 20.4);
      ctx.quadraticCurveTo(pt.x + (lj.startX + lj.endX) * 0.55, pt.y - 16.2, pt.x + lj.endX, pt.y + lj.endY);
      ctx.stroke();

      // Giọt nước lấp lánh nảy nhẹ tại mặt bể
      const hop = Math.abs(Math.sin(t * 6.0 + i * 1.7));
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 + hop * 0.45).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pt.x + lj.endX, pt.y + lj.endY - hop * 2.2, 1.2 + hop * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chấm sáng lấp lánh ở đỉnh tia nước trung tâm
    const topSparkle = Math.sin(t * 6.8) * 1.6;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 42.2 + topSparkle, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Ghế gỗ dài có tay vịn (cache 2x)
  function paintParkBenchWithArmrestsStatic(ctx, gx, gy, elev, dir) {
    const isH = dir === 'h';
    const w = isH ? 0.88 : 0.40;
    const d = isH ? 0.40 : 0.88;
    const x0 = gx - w * 0.5;
    const y0 = gy - d * 0.5;

    // Bóng đổ mềm dưới ghế gỗ dài
    drawIsoQuad(ctx, x0 + 0.08, y0 + 0.08, w, d, ART.shadowFill, 0, elev);

    // Khung chân sắt uốn nâu cacao 2 đầu ghế
    const legCols = { top: ART.ironMid, left: ART.ironDark, right: '#3B322F' };
    drawIsoBox(ctx, x0 + 0.05, y0 + 0.05, isH ? 0.10 : w - 0.10, isH ? d - 0.10 : 0.10, 6.0, legCols, 1.2, elev);
    drawIsoBox(
      ctx,
      isH ? x0 + w - 0.15 : x0 + 0.05,
      isH ? y0 + 0.05 : y0 + d - 0.15,
      isH ? 0.10 : w - 0.10,
      isH ? d - 0.10 : 0.10,
      6.0,
      legCols,
      1.2,
      elev
    );

    // Mặt ghế nan gỗ ấm 3 sắc độ
    drawIsoBox(ctx, x0, y0, w, d, 3.4, {
      top: ART.woodLit,
      left: ART.woodMid,
      right: ART.woodDark,
    }, ART.outlineW, elev + 5.8);

    // Tựa lưng nan gỗ
    if (isH) {
      drawIsoBox(ctx, x0, y0 + d - 0.10, w, 0.10, 9.2, {
        top: ART.woodLit,
        left: ART.woodMid,
        right: ART.woodDark,
      }, 1.45, elev + 9.0);
    } else {
      drawIsoBox(ctx, x0, y0, 0.10, d, 9.2, {
        top: ART.woodLit,
        left: ART.woodMid,
        right: ART.woodDark,
      }, 1.45, elev + 9.0);
    }

    // Hai tay vịn gỗ + sắt ở 2 đầu ghế (nổi rõ chuẩn Cel-Shaded)
    const armCols = { top: ART.woodLit, left: ART.ironMid, right: ART.ironDark };
    if (isH) {
      drawIsoBox(ctx, x0 + 0.02, y0 + 0.04, 0.09, d - 0.08, 4.4, armCols, 1.2, elev + 9.0);
      drawIsoBox(ctx, x0 + w - 0.11, y0 + 0.04, 0.09, d - 0.08, 4.4, armCols, 1.2, elev + 9.0);
    } else {
      drawIsoBox(ctx, x0 + 0.04, y0 + 0.02, w - 0.08, 0.09, 4.4, armCols, 1.2, elev + 9.0);
      drawIsoBox(ctx, x0 + 0.04, y0 + d - 0.11, w - 0.08, 0.09, 4.4, armCols, 1.2, elev + 9.0);
    }
  }

  // Cây hoa anh đào 3 sắc độ hồng phấn (phần tĩnh cache 2x)
  function paintParkSakuraTreeStatic(ctx, gx, gy, elev, s = 1.0) {
    const pt = iso(gx, gy, elev);
    drawOvalShadow(ctx, pt.x + 5 * s, pt.y + 3 * s, 27 * s, 13 * s, ART.shadowFill);

    // Thân cây & nhánh chữ Y
    setOutline(ctx, ART.outlineW);
    ctx.fillStyle = ART.barkMid;
    ctx.beginPath();
    ctx.moveTo(pt.x - 5.2 * s, pt.y + 1);
    ctx.quadraticCurveTo(pt.x - 4.0 * s, pt.y - 16 * s, pt.x - 8.2 * s, pt.y - 29 * s);
    ctx.lineTo(pt.x - 3.4 * s, pt.y - 31 * s);
    ctx.quadraticCurveTo(pt.x, pt.y - 22 * s, pt.x + 4.4 * s, pt.y - 30.5 * s);
    ctx.lineTo(pt.x + 8.8 * s, pt.y - 28 * s);
    ctx.quadraticCurveTo(pt.x + 4.2 * s, pt.y - 16 * s, pt.x + 5.4 * s, pt.y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bóng thân phải
    ctx.fillStyle = ART.barkDark;
    ctx.beginPath();
    ctx.moveTo(pt.x + 1.0 * s, pt.y - 20 * s);
    ctx.quadraticCurveTo(pt.x + 3.4 * s, pt.y - 10 * s, pt.x + 4.4 * s, pt.y);
    ctx.lineTo(pt.x + 1.2 * s, pt.y);
    ctx.closePath();
    ctx.fill();

    const cx = pt.x;
    const cy = pt.y - 40 * s;

    // Lớp bóng tán dưới
    ctx.fillStyle = ART.sakuraDark;
    for (const [ox, oy, r] of [[-16, 7, 13.0], [16, 8, 12.8], [0, 11, 13.5]]) {
      ctx.beginPath();
      ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Lớp tán chính hồng anh đào
    ctx.fillStyle = ART.sakuraMid;
    for (const [ox, oy, r] of [[-12, -1, 14.0], [12, 0, 13.4], [0, -8, 16.0]]) {
      ctx.beginPath();
      ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Lớp sáng highlight hồng kem
    ctx.fillStyle = ART.sakuraLit;
    ctx.beginPath();
    ctx.arc(cx - 5.2 * s, cy - 12.0 * s, 9.2 * s, 0, Math.PI * 2);
    ctx.arc(cx + 8.0 * s, cy - 5.8 * s, 6.4 * s, 0, Math.PI * 2);
    ctx.arc(cx - 13.5 * s, cy - 3.2 * s, 5.6 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSakuraDriftingPetals(ctx, gx, gy, elev, s, t, seed) {
    const pt = iso(gx, gy, elev);
    const cx = pt.x;
    const cy = pt.y - 34 * s;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const cyc = (t * 0.24 + i * 0.25 + seed * 0.17) % 1;
      const px = cx - 18 * s + ((i * 11 + seed * 7) % 36) * s + Math.sin(cyc * 6.5 + i) * 6;
      const py = cy + cyc * 36 * s;
      ctx.save();
      ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.88;
      ctx.translate(px, py);
      ctx.rotate(cyc * 4.8 + i);
      ctx.fillStyle = i % 2 === 0 ? ART.sakuraLit : ART.sakuraMid;
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.4, 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Xích đu gỗ nhỏ (khung chữ A tĩnh cache 2x + dây & ghế gỗ đung đưa nhẹ mỗi frame)
  function paintParkSwingFrameStatic(ctx, gx, gy, elev) {
    const pt = iso(gx, gy, elev);
    drawOvalShadow(ctx, pt.x + 1.5, pt.y + 2.4, 16.5, 7.6, ART.shadowFill);

    // 2 khung chữ A bằng gỗ nâu ấm hai bên
    const topL = { x: pt.x - 11.5, y: pt.y - 25.5 };
    const topR = { x: pt.x + 11.5, y: pt.y - 22.0 };

    setOutline(ctx, 3.0, ART.outline);
    ctx.beginPath();
    // Khung A trái
    ctx.moveTo(pt.x - 15.5, pt.y - 1.5);
    ctx.lineTo(topL.x, topL.y);
    ctx.lineTo(pt.x - 7.0, pt.y + 2.4);
    // Khung A phải
    ctx.moveTo(pt.x + 7.5, pt.y + 1.2);
    ctx.lineTo(topR.x, topR.y);
    ctx.lineTo(pt.x + 15.8, pt.y + 5.0);
    // Xà ngang trên
    ctx.moveTo(topL.x - 2.2, topL.y - 0.4);
    ctx.lineTo(topR.x + 2.2, topR.y + 0.4);
    ctx.stroke();

    // Tô lõi gỗ sáng bên trong nét viền
    setOutline(ctx, 1.7, ART.woodLit);
    ctx.beginPath();
    ctx.moveTo(pt.x - 15.5, pt.y - 1.5);
    ctx.lineTo(topL.x, topL.y);
    ctx.lineTo(pt.x - 7.0, pt.y + 2.4);
    ctx.moveTo(pt.x + 7.5, pt.y + 1.2);
    ctx.lineTo(topR.x, topR.y);
    ctx.lineTo(pt.x + 15.8, pt.y + 5.0);
    ctx.moveTo(topL.x - 2.0, topL.y - 0.3);
    ctx.lineTo(topR.x + 2.0, topR.y + 0.3);
    ctx.stroke();
  }

  function drawParkSwingSeatAnimated(ctx, gx, gy, elev, t) {
    const pt = iso(gx, gy, elev);
    const sway = Math.sin(t * 1.95) * 2.4;
    const lift = Math.abs(Math.sin(t * 1.95)) * 0.9;

    const hookL = { x: pt.x - 5.2, y: pt.y - 24.4 };
    const hookR = { x: pt.x + 5.2, y: pt.y - 22.8 };
    const seatL = { x: pt.x - 5.4 + sway, y: pt.y - 7.4 - lift };
    const seatR = { x: pt.x + 5.4 + sway, y: pt.y - 5.8 - lift };

    ctx.save();
    // 2 dây thừng mảnh
    setOutline(ctx, 1.2, '#8F6A4A');
    ctx.beginPath();
    ctx.moveTo(hookL.x, hookL.y);
    ctx.lineTo(seatL.x, seatL.y);
    ctx.moveTo(hookR.x, hookR.y);
    ctx.lineTo(seatR.x, seatR.y);
    ctx.stroke();

    // Tấm ván ghế gỗ nhỏ
    const plank = [
      { x: seatL.x - 1.5, y: seatL.y - 1.4 },
      { x: seatR.x + 1.5, y: seatR.y - 1.4 },
      { x: seatR.x + 2.2, y: seatR.y + 1.6 },
      { x: seatL.x - 0.8, y: seatL.y + 1.6 },
    ];
    fillPoly(ctx, plank, ART.woodLit, 1.3);
    ctx.restore();
  }

  // Cột đèn công viên cổ điển (cache 2x)
  function paintParkLampPostStatic(ctx, gx, gy, elev) {
    const pt = iso(gx, gy, elev);
    drawOvalShadow(ctx, pt.x + 1.5, pt.y + 1.8, 6.2, 3.0, ART.shadowFill);

    // Đế trụ sắt đúc
    setOutline(ctx, 1.45);
    ctx.fillStyle = ART.ironDark;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y, 4.4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thân cột đèn thanh mảnh
    ctx.fillStyle = ART.ironMid;
    roundRectPath(ctx, pt.x - 1.7, pt.y - 28.0, 3.4, 28.0, 1.2);
    ctx.fill();
    ctx.stroke();

    // Đầu đèn kính ấm kiểu công viên
    ctx.fillStyle = '#FAF2D8';
    ctx.beginPath();
    ctx.moveTo(pt.x - 4.4, pt.y - 28.0);
    ctx.lineTo(pt.x - 5.4, pt.y - 35.5);
    ctx.lineTo(pt.x + 5.4, pt.y - 35.5);
    ctx.lineTo(pt.x + 4.4, pt.y - 28.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mũ đèn chóp nhọn
    ctx.fillStyle = ART.ironDark;
    ctx.beginPath();
    ctx.moveTo(pt.x - 6.8, pt.y - 35.2);
    ctx.lineTo(pt.x, pt.y - 40.5);
    ctx.lineTo(pt.x + 6.8, pt.y - 35.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function collectParkDrawables(b, drawables, lightPhase, t) {
    const baseElev = b.baseElev;
    const glowK = getNightGlowStrength(lightPhase);

    // 1) Thảm cỏ matcha, lối đi đá cuội cong mềm & bồn hoa gạch thấp (Cache 2x)
    const groundBounds = computeIsoBounds(b.gx, b.gy, b.w, b.d, 22, 34, 28, 22);
    const groundCache = getOrBuildStaticCache2x('leisure_park_ground_2x', groundBounds, (cctx) => {
      paintParkGroundStatic(cctx, b);
    });
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        blitStaticCache(ctx, groundCache);
      },
    });

    // 2) Đài phun nước 2 tầng bằng đá ở trung tâm (Cache 2x + tia nước động mỗi frame)
    const fGx = b.gx + PARK_LAYOUT.fountain.ox;
    const fGy = b.gy + PARK_LAYOUT.fountain.oy;
    const fBounds = computeIsoBounds(fGx - 0.60, fGy - 0.60, 1.20, 1.20, 48, 26, 30, 18);
    const fCache = getOrBuildStaticCache2x('leisure_park_fountain_2x', fBounds, (cctx) => {
      paintParkFountainStatic(cctx, fGx, fGy, baseElev + 0.25);
    });
    drawables.push({
      sortKey: fGx + fGy + 0.08,
      draw: (ctx) => {
        blitStaticCache(ctx, fCache);
        drawParkFountainAnimatedWater(ctx, fGx, fGy, baseElev + 0.25, t);
      },
    });

    // 3) 2 ghế gỗ dài có tay vịn dưới tán cây hoa anh đào (mỗi ghế Cache 2x)
    for (const bench of PARK_LAYOUT.benches) {
      const bgx = b.gx + bench.ox;
      const bgy = b.gy + bench.oy;
      const bBounds = computeIsoBounds(bgx - 0.52, bgy - 0.52, 1.04, 1.04, 28, 22, 22, 16);
      const bCache = getOrBuildStaticCache2x(`leisure_park_${bench.id}_2x`, bBounds, (cctx) => {
        paintParkBenchWithArmrestsStatic(cctx, bgx, bgy, baseElev + 0.2, bench.dir);
      });
      drawables.push({
        sortKey: bgx + bgy + 0.12,
        draw: (ctx) => {
          blitStaticCache(ctx, bCache);
        },
      });
    }

    // 4) 2 cây hoa anh đào che bóng mát trên 2 ghế gỗ dài (Cache 2x + cánh hoa bay nhẹ)
    for (let i = 0; i < PARK_LAYOUT.sakuraTrees.length; i++) {
      const tr = PARK_LAYOUT.sakuraTrees[i];
      const tgx = b.gx + tr.ox;
      const tgy = b.gy + tr.oy;
      const tBounds = computeIsoBounds(tgx - 0.65, tgy - 0.65, 1.30, 1.30, 74, 34, 42, 18);
      const tCache = getOrBuildStaticCache2x(`leisure_park_${tr.id}_2x`, tBounds, (cctx) => {
        paintParkSakuraTreeStatic(cctx, tgx, tgy, baseElev + 0.2, tr.scale);
      });
      drawables.push({
        sortKey: tgx + tgy + 0.16,
        draw: (ctx) => {
          blitStaticCache(ctx, tCache);
          drawSakuraDriftingPetals(ctx, tgx, tgy, baseElev + 0.2, tr.scale, t, i + 1);
        },
      });
    }

    // 5) 1 chiếc xích đu gỗ nhỏ (khung A Cache 2x + ghế gỗ đung đưa nhẹ)
    {
      const sw = PARK_LAYOUT.swing;
      const sgx = b.gx + sw.ox;
      const sgy = b.gy + sw.oy;
      const swBounds = computeIsoBounds(sgx - 0.45, sgy - 0.45, 0.90, 0.90, 36, 26, 26, 16);
      const swCache = getOrBuildStaticCache2x('leisure_park_swing_frame_2x', swBounds, (cctx) => {
        paintParkSwingFrameStatic(cctx, sgx, sgy, baseElev + 0.2);
      });
      drawables.push({
        sortKey: sgx + sgy + 0.14,
        draw: (ctx) => {
          blitStaticCache(ctx, swCache);
          drawParkSwingSeatAnimated(ctx, sgx, sgy, baseElev + 0.2, t);
        },
      });
    }

    // 6) Cột đèn công viên (Cache 2x + lõi sáng vàng dịu khi tối)
    {
      const lp = PARK_LAYOUT.lamp;
      const lgx = b.gx + lp.ox;
      const lgy = b.gy + lp.oy;
      const lBounds = computeIsoBounds(lgx - 0.30, lgy - 0.30, 0.60, 0.60, 48, 22, 26, 16);
      const lCache = getOrBuildStaticCache2x('leisure_park_lamp_2x', lBounds, (cctx) => {
        paintParkLampPostStatic(cctx, lgx, lgy, baseElev + 0.2);
      });
      drawables.push({
        sortKey: lgx + lgy + 0.14,
        draw: (ctx) => {
          blitStaticCache(ctx, lCache);
          if (glowK > 0.05) {
            const p = iso(lgx, lgy, baseElev + 32.0);
            ctx.fillStyle = `rgba(255, 240, 170, ${(0.88 * glowK).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      });
    }
  }

  // ==========================================================================
  // 9. LỚP ÁNH ĐÈN ĐÊM (screen / lighter — KHÔNG DÙNG LÀM MỜ BÓNG)
  // ==========================================================================
  function renderLeisureNightLights(ctx, lightPhase) {
    const glowK = getNightGlowStrength(lightPhase);
    if (glowK <= 0.02) return;

    const t = getTimeSec();
    const flicker = 0.95 + Math.sin(t * 2.8) * 0.05;

    for (const f of LEISURE_FACILITIES) {
      if (!isFacilityUnlocked(f)) continue;

      if (f.id === 'gym') {
        const g = getGymGlassRect(f);

        // Đèn trần trắng ấm dịu tỏa qua vách kính lớn mặt tiền
        const leftG = iso(g.glassX + g.glassW * 0.28, g.by + g.bd + 0.04, f.baseElev + 24.0);
        const rightG = iso(g.glassX + g.glassW * 0.72, g.by + g.bd + 0.04, f.baseElev + 24.0);
        drawLightHalo(ctx, leftG.x, leftG.y, 62, glowK * 0.68, 'warmWhite', 0.85, 'screen');
        drawLightHalo(ctx, rightG.x, rightG.y, 62, glowK * 0.68, 'warmWhite', 0.85, 'screen');
        drawLightHalo(ctx, leftG.x, leftG.y, 26, glowK * 0.24, 'warmWhite', 0.85, 'lighter');
        drawLightHalo(ctx, rightG.x, rightG.y, 26, glowK * 0.24, 'warmWhite', 0.85, 'lighter');

        // Ánh sáng trắng ấm dịu hắt qua cửa kính hông, giếng trời & biển quả tạ 3D
        const eastG = iso(g.bx + g.bw + 0.04, g.by + g.bd * 0.50, f.baseElev + 24.0);
        drawLightHalo(ctx, eastG.x, eastG.y, 44, glowK * 0.52, 'warmWhite', 0.88, 'screen');

        const skyG = iso(g.bx + 1.00, g.by + 0.68, f.baseElev + g.wallH + 9.0);
        drawLightHalo(ctx, skyG.x, skyG.y, 46, glowK * 0.45, 'warmWhite', 0.60, 'screen');

        const signG = iso(g.bx + g.bw * 0.50, g.by + g.bd + 0.04, f.baseElev + g.wallH + 17.0);
        drawLightHalo(ctx, signG.x, signG.y, 52, glowK * 0.58, 'warmWhite', 0.90, 'screen');

        // Vệt sáng trắng ấm trải mềm xuống thềm trước vách kính
        const spill = iso(g.bx + g.bw * 0.50, g.by + g.bd + 0.36, f.baseElev);
        drawLightHalo(ctx, spill.x, spill.y, 72, glowK * 0.38, 'warmWhite', 0.50, 'screen');
      } else if (f.id === 'park') {
        const lp = PARK_LAYOUT.lamp;
        const lgx = f.gx + lp.ox;
        const lgy = f.gy + lp.oy;

        // Quầng sáng vàng dịu từ cột đèn công viên lúc tối
        const lampHead = iso(lgx, lgy, f.baseElev + 32.0);
        drawLightHalo(ctx, lampHead.x, lampHead.y, 58, glowK * 0.78 * flicker, 'gold', 1.0, 'screen');
        drawLightHalo(ctx, lampHead.x, lampHead.y, 18, glowK * 0.36 * flicker, 'gold', 1.0, 'lighter');

        // Ánh sáng vàng dịu trải xuống lối đá cuội & cỏ quanh chân cột đèn
        const lampGround = iso(lgx, lgy, f.baseElev + 0.4);
        drawLightHalo(ctx, lampGround.x, lampGround.y, 64, glowK * 0.40 * flicker, 'gold', 0.52, 'screen');

        // Ánh phản chiếu dịu nhẹ trên mặt nước đài phun nước trung tâm
        const fPt = iso(f.gx + PARK_LAYOUT.fountain.ox, f.gy + PARK_LAYOUT.fountain.oy, f.baseElev + 12.0);
        drawLightHalo(ctx, fPt.x, fPt.y, 44, glowK * 0.34, 'gold', 0.60, 'screen');
      }
    }
  }

  // ==========================================================================
  // 10. PIPELINE ĐĂNG KÝ VÀO window.TownEngine & TƯƠNG TÁC THỤ ĐỘNG
  // ==========================================================================
  function collectLeisureDrawables(drawables, lightPhase) {
    const t = getTimeSec();
    for (const f of LEISURE_FACILITIES) {
      if (!isFacilityUnlocked(f)) continue;
      if (f.id === 'gym') {
        collectGymDrawables(f, drawables, lightPhase, t);
      } else if (f.id === 'park') {
        collectParkDrawables(f, drawables, lightPhase, t);
      }
    }
  }

  function findFacilityAtIso(gx, gy, pad = 0.06) {
    for (const f of LEISURE_FACILITIES) {
      if (gx >= f.gx - pad && gx <= f.gx + f.w + pad && gy >= f.gy - pad && gy <= f.gy + f.d + pad) {
        return f;
      }
    }
    return null;
  }

  function bindPassiveCanvasInteraction() {
    if (typeof document === 'undefined') return;
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._artFacilitiesLeisureBound) return;
    canvas._artFacilitiesLeisureBound = true;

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

        global.CozyBridge?.toast(`${hit.icon} ${hit.name} · ${hit.subtitle} đang mở cửa thư giãn!`, 'sage');
      },
      { passive: true }
    );
  }

  let registered = false;

  function registerWithTownEngine() {
    if (registered) return true;
    const eng = global.TownEngine;
    if (!eng || typeof eng.registerDrawables !== 'function') return false;

    offscreenCache.clear();
    registerFacilityHotspots();

    eng.registerDrawables(collectLeisureDrawables);
    if (typeof eng.registerPostAtmosphere === 'function') {
      eng.registerPostAtmosphere(renderLeisureNightLights);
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

  // API công khai đồng bộ chuẩn art-facilities-food.js
  global.ArtFacilitiesLeisure = {
    facilities: LEISURE_FACILITIES,
    hotspots: global.FacilityHotspots,
    refreshHotspots: registerFacilityHotspots,
    clearCache: () => offscreenCache.clear(),
    getCacheStats: () => ({
      count: offscreenCache.size,
      scale: ART.cacheScale,
      keys: Array.from(offscreenCache.keys()),
    }),
    isUnlocked: (id) => {
      const f = LEISURE_FACILITIES.find((item) => item.id === id || item.aliasIds.includes(id));
      return isFacilityUnlocked(f);
    },
    setUnlocked: (id, unlocked) => {
      const f = LEISURE_FACILITIES.find((item) => item.id === id || item.aliasIds.includes(id));
      if (!f) return;
      if (unlocked === null || typeof unlocked === 'undefined') {
        manualUnlockOverrides.delete(f.id);
      } else {
        manualUnlockOverrides.set(f.id, Boolean(unlocked));
      }
    },
    unlockAll: () => {
      for (const f of LEISURE_FACILITIES) manualUnlockOverrides.set(f.id, true);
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