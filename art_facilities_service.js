/**
 * ============================================================================
 * COZY APARTMENT — ART FACILITIES: DAILY SERVICES (art-facilities-service.js)
 * ============================================================================
 * Module độc lập vẽ siêu chi tiết kiểu mặt cắt / kính trong suốt (Cutaway)
 * khớp chuẩn góc Isometric 2.5D của `window.TownEngine` cho 2 tiện ích Dịch vụ hằng ngày:
 *   1. Tiệm Giặt Sấy Tự Động (laundry)
 *      — Mặt tiền xanh mint trầm ấm, mái hiên gọn, biển hiệu bong bóng xà phòng,
 *        khung cửa kính lớn nhìn rõ toàn bộ bên trong: dãy 4 máy giặt cửa trước
 *        đều tăm tắp (lồng kính tròn có hoạt ảnh xoay nhẹ quần áo nhiều màu & vài
 *        chấm bọt trắng mỗi frame), giỏ mây đựng quần áo, bàn gấp đồ & kệ xếp
 *        chai nước xả vải pastel.
 *   2. Siêu Thị Mini & Quầy Lễ Tân Giao Hàng (market_reception)
 *      — Siêu Thị Mini: cửa kính trượt trong suốt nhìn thấy 2 dãy kệ hàng đầy ắp
 *        hộp đồ ăn, nước uống, rổ trái cây sắc màu, tủ mát nước ngọt sáng đèn &
 *        quầy thu ngân có máy tính tiền nhỏ.
 *      — Quầy Lễ Tân & Giao Hàng: quầy gỗ ấm có chuông bấm nhỏ, bảng treo chìa khóa
 *        sau lưng & kệ gỗ xếp gọn các thùng bưu kiện giấy kraft dán băng keo cho cư dân.
 *
 * Kỹ thuật & Mỹ thuật:
 *   - Chuẩn Cozy 2.5D Cel-Shaded, viền nâu cacao `#422E26` (`1.6px`), đổ bóng 2–3 sắc độ.
 *   - Tuyệt đối KHÔNG dùng bóng làm mờ (chỉ dùng bóng oval / polygon bán trong suốt).
 *   - Bắt buộc dùng Offscreen Canvas Cache 2x cho toàn bộ kiến trúc & nội thất tĩnh (60fps);
 *     mỗi frame chỉ vẽ hoạt ảnh lồng máy giặt xoay, chấm bọt trắng, đèn tủ mát & ánh đèn đêm.
 *   - Đăng ký sẵn tọa độ tương tác chính xác vào:
 *       `window.FacilityHotspots.laundry`
 *       `window.FacilityHotspots.market`
 *       `window.FacilityHotspots.reception`
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ MỸ THUẬT & BẢNG MÀU COZY 2.5D CEL-SHADED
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

    // Tông Xanh Mint Trầm Ấm cho Tiệm Giặt Sấy Tự Động
    mintWallLit: '#A6CBBF',
    mintWallMid: '#86B3A5',
    mintWallDark: '#689688',
    mintTrimLit: '#79A89A',
    mintTrimDark: '#59877A',
    washerLit: '#FAF5EC',
    washerMid: '#EAE1D2',
    washerDark: '#CFC3B2',
    drumRim: '#7D8E91',
    wickerLit: '#D9A871',
    wickerMid: '#BD8953',
    wickerDark: '#956539',

    // Tông Kem Ấm, Gỗ Mật Ong & Đất Nung cho Siêu Thị Mini & Quầy Lễ Tân
    creamLit: '#FBF1DF',
    creamMid: '#EFE0C6',
    creamDark: '#D8C2A0',
    woodLit: '#DAA16D',
    woodMid: '#BC8150',
    woodDark: '#8F5B35',
    woodDeep: '#6E4427',
    marketSageLit: '#8FB788',
    marketSageMid: '#719A6B',
    marketSageDark: '#567D51',
    coralLit: '#DE7F63',
    coralMid: '#C7654A',
    coralDark: '#A14C35',
    kraftLit: '#D9B182',
    kraftMid: '#C09362',
    kraftDark: '#9B7044',
    tapeCol: '#F2E5C7',
    coolerGlow: '#DFF7F9',
    coolerFrame: '#7EA8B3',
    glassHighlight: 'rgba(255, 253, 247, 0.34)',
    glassHighlightSoft: 'rgba(255, 253, 247, 0.20)',
  };

  // ==========================================================================
  // 2. CẤU HÌNH 2 TIỆN ÍCH DỊCH VỤ HẰNG NGÀY KHỚP BẢN ĐỒ window.TownEngine
  // ==========================================================================
  const SERVICE_FACILITIES = [
    {
      id: 'laundry',
      aliasIds: ['laundry', 'laundromat'],
      name: 'Tiệm Giặt Sấy Tự Động',
      subtitle: 'Giặt Sấy 24/7 & Xả Thơm',
      icon: '🧺',
      gx: 1.45,
      gy: 14.48,
      w: 2.95,
      d: 2.08,
      baseElev: 5.5,
      reqStars: 1,
      reqSrsLv2: 0,
      walkwayConnect: { gx: 1.40, gy: 14.12, w: 3.12, d: 0.40 },
    },
    {
      id: 'market_reception',
      aliasIds: ['market_reception', 'market', 'mini_mart', 'reception'],
      name: 'Siêu Thị Mini & Lễ Tân',
      subtitle: 'Tạp Hóa & Bưu Kiện Cư Dân',
      icon: '🏪',
      gx: 9.05,
      gy: 18.85,
      w: 3.30,
      d: 2.12,
      baseElev: 5.5,
      reqStars: 2,
      reqSrsLv2: 8,
      walkwayConnect: { gx: 12.30, gy: 19.55, w: 0.48, d: 0.56 },
    },
  ];

  // Định nghĩa 4 máy giặt cửa trước + tọa độ đứng chờ (dùng chung 1 nguồn tọa độ)
  const LAUNDRY_LAYOUT = {
    machines: [
      {
        index: 0,
        gxOffset: 0.34,
        spinSpeed: 1.55,
        phase: 0.2,
        ledCol: '#74C488',
        clothes: ['#E68073', '#F5D67B', '#8BBDE0'],
      },
      {
        index: 1,
        gxOffset: 0.72,
        spinSpeed: -1.35,
        phase: 1.7,
        ledCol: '#74C488',
        clothes: ['#F0A6B8', '#FAF3E3', '#8BC49E'],
      },
      {
        index: 2,
        gxOffset: 1.10,
        spinSpeed: 1.75,
        phase: 3.1,
        ledCol: '#F3C15F',
        clothes: ['#99BBE3', '#E8A56B', '#C9B0E0'],
      },
      {
        index: 3,
        gxOffset: 1.48,
        spinSpeed: -1.48,
        phase: 4.5,
        ledCol: '#74C488',
        clothes: ['#85C7B6', '#F29A8E', '#F7E19C'],
      },
    ],
    waitingSpots: [
      { id: 'laundry_wait_1', gx: 1.87, gy: 16.00, facing: 'N', spotType: 'washer_wait', machineIndex: 0 },
      { id: 'laundry_wait_2', gx: 2.25, gy: 16.00, facing: 'N', spotType: 'washer_wait', machineIndex: 1 },
      { id: 'laundry_wait_3', gx: 2.63, gy: 16.00, facing: 'N', spotType: 'washer_wait', machineIndex: 2 },
      { id: 'laundry_wait_4', gx: 3.01, gy: 16.00, facing: 'N', spotType: 'washer_wait', machineIndex: 3 },
      { id: 'laundry_folding_1', gx: 3.44, gy: 16.02, facing: 'N', spotType: 'folding_wait', machineIndex: -1 },
    ],
  };

  // Định nghĩa hotspot cho Siêu Thị Mini (kệ hàng, tủ mát, thu ngân) & Quầy Lễ Tân (quầy lễ tân, bưu kiện)
  const MARKET_RECEPTION_LAYOUT = {
    marketSpots: [
      { id: 'market_shelf_1', gx: 9.56, gy: 20.42, facing: 'N', spotType: 'shelf', activity: 'browsing_shelves' },
      { id: 'market_shelf_2', gx: 10.02, gy: 20.42, facing: 'N', spotType: 'shelf', activity: 'browsing_shelves' },
      { id: 'market_cooler_1', gx: 10.44, gy: 20.42, facing: 'N', spotType: 'cooler', activity: 'picking_drinks' },
      { id: 'market_checkout_1', gx: 10.86, gy: 20.42, facing: 'N', spotType: 'checkout', activity: 'checkout' },
    ],
    receptionSpots: [
      { id: 'reception_desk_1', gx: 11.46, gy: 20.42, facing: 'N', spotType: 'reception_desk', activity: 'checking_in' },
      { id: 'reception_parcel_1', gx: 11.96, gy: 20.42, facing: 'N', spotType: 'parcel_counter', activity: 'picking_up_parcel' },
    ],
  };

  const manualUnlockOverrides = new Map();
  let hoveredFacilityId = null;

  // ==========================================================================
  // 3. HÌNH HỌC ISOMETRIC 2.5D & CÔNG CỤ VẼ KHÔNG DÙNG BÓNG LÀM MỜ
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

  function drawSoftGroundShadow(ctx, gx, gy, w, d, padX = 0.22, padY = 0.20) {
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
  // 5. ĐĂNG KÝ TỌA ĐỘ HOTSPOT VÀO window.FacilityHotspots
  // ==========================================================================
  function registerFacilityHotspots() {
    global.FacilityHotspots = global.FacilityHotspots || {};

    const laundryBase = SERVICE_FACILITIES[0].baseElev;
    const marketBase = SERVICE_FACILITIES[1].baseElev;

    // 5.1 Tiệm Giặt Sấy Tự Động: tọa độ đứng chờ trước dãy 4 máy giặt & bàn gấp đồ
    global.FacilityHotspots.laundry = LAUNDRY_LAYOUT.waitingSpots.map((s) => {
      const pt = iso(s.gx, s.gy, laundryBase);
      return {
        id: s.id,
        facility: 'laundry',
        spotType: s.spotType,
        machineIndex: s.machineIndex,
        activity: s.spotType === 'folding_wait' ? 'folding_clothes' : 'waiting_laundry',
        facing: s.facing,
        gx: s.gx,
        gy: s.gy,
        elev: laundryBase,
        x: Math.round(pt.x * 100) / 100,
        y: Math.round(pt.y * 100) / 100,
        occupied: false,
      };
    });

    // 5.2 Siêu Thị Mini: tọa độ kệ hàng, tủ mát và quầy thu ngân
    global.FacilityHotspots.market = MARKET_RECEPTION_LAYOUT.marketSpots.map((s) => {
      const pt = iso(s.gx, s.gy, marketBase);
      return {
        id: s.id,
        facility: 'market',
        spotType: s.spotType,
        activity: s.activity,
        facing: s.facing,
        gx: s.gx,
        gy: s.gy,
        elev: marketBase,
        x: Math.round(pt.x * 100) / 100,
        y: Math.round(pt.y * 100) / 100,
        occupied: false,
      };
    });

    // 5.3 Quầy Lễ Tân & Giao Hàng: tọa độ quầy lễ tân và quầy nhận bưu kiện
    global.FacilityHotspots.reception = MARKET_RECEPTION_LAYOUT.receptionSpots.map((s) => {
      const pt = iso(s.gx, s.gy, marketBase);
      return {
        id: s.id,
        facility: 'reception',
        spotType: s.spotType,
        activity: s.activity,
        facing: s.facing,
        gx: s.gx,
        gy: s.gy,
        elev: marketBase,
        x: Math.round(pt.x * 100) / 100,
        y: Math.round(pt.y * 100) / 100,
        occupied: false,
      };
    });

    return global.FacilityHotspots;
  }

  // Khởi tạo ngay để các module khác (AI cư dân / pathfinding) đọc được liền
  registerFacilityHotspots();

  // ==========================================================================
  // 6. KIỂM TRA MỞ KHÓA & HIỆU ỨNG ÁNH SÁNG ĐÊM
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
    // Chế độ chạy độc lập / xem trước: mặc định hiển thị trọn vẹn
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

  function drawLightHalo(ctx, x, y, radius, alpha, colorRgb = '255, 232, 162', ryRatio = 1, composite = 'screen') {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = composite;
    ctx.translate(x, y);
    if (ryRatio !== 1) ctx.scale(1, ryRatio);
    const g = ctx.createRadialGradient(0, 0, Math.max(1.5, radius * 0.08), 0, 0, radius);
    g.addColorStop(0, `rgba(${colorRgb}, ${(0.72 * alpha).toFixed(3)})`);
    g.addColorStop(0.46, `rgba(${colorRgb}, ${(0.30 * alpha).toFixed(3)})`);
    g.addColorStop(1, `rgba(${colorRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 7. TIỆN ÍCH 1: TIỆM GIẶT SẤY TỰ ĐỘNG (MINT TRẦM ẤM + 4 MÁY GIẶT XOAY)
  // ==========================================================================
  function getLaundryGeometry(b) {
    const bx = b.gx + 0.08;
    const by = b.gy + 0.06;
    const bw = b.w - 0.16;
    const bd = 1.24;
    const wallH = 44;
    const winX = bx + 0.10;
    const winW = 2.04;
    const winZBot = b.baseElev + 5.2;
    const winZTop = b.baseElev + 33.8;
    return { bx, by, bw, bd, wallH, winX, winW, winZBot, winZTop };
  }

  function drawWickerLaundryBasket(ctx, x, y, scale = 1, clothesColors = ['#EFA8B8', '#9CC8DF', '#F6DF92']) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Đống quần áo mềm nhô lên khỏi miệng giỏ mây
    setOutline(ctx, 1.0);
    const puffs = [
      { ox: -3.2, oy: -6.8, rx: 3.4, ry: 2.3, col: clothesColors[0] },
      { ox: 2.8, oy: -6.6, rx: 3.2, ry: 2.2, col: clothesColors[1] },
      { ox: 0.0, oy: -7.9, rx: 3.6, ry: 2.4, col: clothesColors[2] },
    ];
    for (const pf of puffs) {
      ctx.fillStyle = pf.col;
      ctx.beginPath();
      ctx.ellipse(pf.ox, pf.oy, pf.rx, pf.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Thân giỏ mây hình thang bo mềm 2 sắc độ
    ctx.beginPath();
    ctx.moveTo(-7.2, -6.2);
    ctx.lineTo(7.2, -6.2);
    ctx.lineTo(5.6, 1.2);
    ctx.quadraticCurveTo(0, 2.8, -5.6, 1.2);
    ctx.closePath();
    ctx.fillStyle = ART.wickerLit;
    ctx.fill();

    // Mảng bóng đổ bên phải giỏ mây
    ctx.beginPath();
    ctx.moveTo(1.4, -6.0);
    ctx.lineTo(7.0, -6.0);
    ctx.lineTo(5.5, 1.0);
    ctx.lineTo(0.8, 1.9);
    ctx.closePath();
    ctx.fillStyle = ART.wickerMid;
    ctx.fill();

    // Viền ngoài thân giỏ
    ctx.beginPath();
    ctx.moveTo(-7.2, -6.2);
    ctx.lineTo(7.2, -6.2);
    ctx.lineTo(5.6, 1.2);
    ctx.quadraticCurveTo(0, 2.8, -5.6, 1.2);
    ctx.closePath();
    setOutline(ctx, 1.2);
    ctx.stroke();

    // Nan đan mây ngang + dọc tinh tế
    setOutline(ctx, 0.75, 'rgba(66, 46, 38, 0.42)');
    for (const ny of [-3.6, -1.2]) {
      ctx.beginPath();
      ctx.moveTo(-6.2, ny);
      ctx.lineTo(6.2, ny);
      ctx.stroke();
    }
    for (const nx of [-3.4, 0, 3.4]) {
      ctx.beginPath();
      ctx.moveTo(nx, -5.8);
      ctx.lineTo(nx * 0.82, 1.3);
      ctx.stroke();
    }

    // Vành miệng giỏ mây cuộn tròn
    ctx.fillStyle = ART.wickerMid;
    setOutline(ctx, 1.05);
    roundRectPath(ctx, -7.8, -7.4, 15.6, 2.2, 1.1);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawSoapBubble(ctx, x, y, r, tint = '#D7F1F7') {
    ctx.save();
    ctx.fillStyle = tint;
    setOutline(ctx, 1.2);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ánh phản quang cầu vồng pastel mỏng phía dưới
    ctx.strokeStyle = 'rgba(242, 180, 198, 0.65)';
    ctx.lineWidth = Math.max(0.9, r * 0.16);
    ctx.beginPath();
    ctx.arc(x, y, r * 0.72, 0.25 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Điểm sáng trắng cong trên đỉnh bong bóng
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.34, y - r * 0.34, Math.max(1.0, r * 0.28), Math.max(0.7, r * 0.16), -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function paintLaundryBaseStatic(ctx, b) {
    const baseElev = b.baseElev;
    const g = getLaundryGeometry(b);

    // 7.1 Lối nối vỉa hè + bóng đổ mềm + nền lát gạch kem-mint ấm
    drawConnectingWalkway(ctx, b.walkwayConnect);
    drawSoftGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.22);

    drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
      top: '#F1E6D2',
      left: '#D8C6AA',
      right: '#BFA98B',
    }, ART.outlineW, 0);

    // Lát gạch sân xen kẽ kem & xanh mint rất nhạt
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
            'rgba(166, 203, 191, 0.28)',
            0,
            baseElev
          );
        }
      }
    }

    // Thảm chùi chân vải dệt trước cửa tiệm giặt sấy
    drawIsoQuad(ctx, g.bx + 2.22, g.by + g.bd + 0.08, 0.52, 0.28, ART.mintTrimDark, 1.1, baseElev + 0.1);
    drawIsoQuad(ctx, g.bx + 2.26, g.by + g.bd + 0.12, 0.44, 0.20, ART.creamLit, 0, baseElev + 0.15);

    // 7.2 Khối Tiệm Giặt Sấy Tự Động màu xanh mint trầm ấm (3 sắc độ)
    drawIsoBox(ctx, g.bx, g.by, g.bw, g.bd, g.wallH, {
      top: ART.mintWallLit,
      left: ART.mintWallMid,
      right: ART.mintWallDark,
    }, ART.outlineW, baseElev);

    // Chân tường ốp đá kem ấm
    drawSouthPanel(ctx, g.bx, g.by + g.bd, g.bw, baseElev, baseElev + 4.8, ART.creamMid, ART.detailW);
    drawEastPanel(ctx, g.bx + g.bw, g.by, g.bd, baseElev, baseElev + 4.8, ART.creamDark, ART.detailW);

    // ===== KHUNG CỬA KÍNH LỚN NHÌN RÕ TOÀN BỘ BÊN TRONG TIỆM GIẶT SẤY =====
    drawSouthPanel(
      ctx,
      g.winX - 0.05,
      g.by + g.bd + 0.008,
      g.winW + 0.10,
      g.winZBot - 1.2,
      g.winZTop + 1.4,
      ART.woodDeep,
      ART.outlineW
    );
    const winPts = drawSouthPanel(
      ctx,
      g.winX,
      g.by + g.bd + 0.015,
      g.winW,
      g.winZBot,
      g.winZTop,
      '#F7EFE0',
      ART.detailW
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(winPts[0].x, winPts[0].y);
    ctx.lineTo(winPts[1].x, winPts[1].y);
    ctx.lineTo(winPts[2].x, winPts[2].y);
    ctx.lineTo(winPts[3].x, winPts[3].y);
    ctx.closePath();
    ctx.clip();

    // Tường gạch thẻ xanh mint rất nhạt nửa dưới bên trong tiệm
    drawSouthPanel(ctx, g.winX, g.by + g.bd + 0.017, g.winW, g.winZBot, g.winZBot + 14.5, '#DFEDE7', 0);
    // Đường ron gạch ngang thanh mảnh bên trong
    setOutline(ctx, 0.7, 'rgba(66, 46, 38, 0.13)');
    for (const hz of [g.winZBot + 5.0, g.winZBot + 10.0, g.winZBot + 14.5]) {
      const a = iso(g.winX, g.by + g.bd + 0.019, hz);
      const c = iso(g.winX + g.winW, g.by + g.bd + 0.019, hz);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }
    // Dải sàn nội thất gỗ nhạt dưới chân dãy máy giặt
    drawSouthPanel(ctx, g.winX, g.by + g.bd + 0.018, g.winW, g.winZBot, g.winZBot + 2.8, '#DCC8A9', 0);

    // 1) KỆ GỖ TREO TƯỜNG XẾP CHAI NƯỚC XẢ VẢI PASTEL (phía trên dãy 4 máy giặt)
    const shelfX = g.winX + 0.10;
    const shelfW = 1.44;
    const shelfZ = g.winZBot + 19.6;
    drawSouthPanel(ctx, shelfX, g.by + g.bd + 0.021, shelfW, shelfZ - 1.5, shelfZ, ART.woodMid, ART.fineW);

    const softenerBottles = [
      { ox: 0.12, body: '#F0A8B8', cap: '#FAF3E6', h: 6.4 },
      { ox: 0.34, body: '#9CCCE0', cap: '#E8C57B', h: 7.0 },
      { ox: 0.56, body: '#F4DA8C', cap: '#FAF3E6', h: 6.0 },
      { ox: 0.78, body: '#C7B2DE', cap: '#F0A8B8', h: 6.8 },
      { ox: 1.00, body: '#9ED4BC', cap: '#FAF3E6', h: 6.4 },
      { ox: 1.24, body: '#F3B895', cap: '#9CCCE0', h: 6.6 },
    ];
    for (const bt of softenerBottles) {
      const bp = iso(shelfX + bt.ox, g.by + g.bd + 0.023, shelfZ + 0.2);
      ctx.fillStyle = bt.body;
      setOutline(ctx, 0.9);
      roundRectPath(ctx, bp.x - 2.6, bp.y - bt.h, 5.2, bt.h, 1.5);
      ctx.fill();
      ctx.stroke();
      // Tay cầm nhỏ bên hông chai nước xả vải
      ctx.beginPath();
      ctx.arc(bp.x + 2.6, bp.y - bt.h * 0.55, 1.3, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      // Nhãn trắng nhỏ giữa thân chai
      ctx.fillStyle = 'rgba(255, 253, 247, 0.85)';
      ctx.fillRect(bp.x - 1.6, bp.y - bt.h * 0.62, 3.2, 2.2);
      // Nắp chai pastel
      ctx.fillStyle = bt.cap;
      roundRectPath(ctx, bp.x - 1.4, bp.y - bt.h - 1.9, 2.8, 2.0, 0.6);
      ctx.fill();
      ctx.stroke();
    }

    // 2) DÃY 4 MÁY GIẶT CỬA TRƯỚC ĐỀU TĂM TẮP (PHẦN TĨNH — LỒNG KÍNH XOAY VẼ MỖI FRAME)
    const machW = 0.34;
    const machZBot = g.winZBot + 2.2;
    const machZTop = g.winZBot + 15.8;

    // Mặt bàn đá kem liền khối chạy phủ gọn trên nóc 4 máy giặt
    drawSouthPanel(
      ctx,
      g.winX + 0.08,
      g.by + g.bd + 0.022,
      1.54,
      machZTop - 0.4,
      machZTop + 1.2,
      ART.woodLit,
      1.0
    );

    for (const m of LAUNDRY_LAYOUT.machines) {
      const mx = g.bx + m.gxOffset - machW * 0.5;
      // Thân máy giặt màu kem trắng 2 sắc độ
      drawSouthPanel(ctx, mx, g.by + g.bd + 0.023, machW, machZBot, machZTop, ART.washerLit, 1.1);
      // Bóng cạnh phải mỗi máy tạo chiều sâu tách biệt đều tăm tắp
      drawSouthPanel(ctx, mx + machW - 0.055, g.by + g.bd + 0.024, 0.055, machZBot, machZTop, ART.washerMid, 0);

      // Bảng điều khiển trên cùng của máy giặt (ngăn bột giặt + núm xoay + đèn LED nhỏ)
      const panelZ = machZTop - 3.2;
      drawSouthPanel(ctx, mx + 0.02, g.by + g.bd + 0.025, machW - 0.04, panelZ, machZTop - 0.6, '#DCE6E3', 0.75);

      const ctrlPt = iso(g.bx + m.gxOffset, g.by + g.bd + 0.027, machZTop - 1.9);
      // Ngăn kéo xà phòng bên trái
      ctx.fillStyle = '#FAF6EE';
      setOutline(ctx, 0.75);
      ctx.fillRect(ctrlPt.x - 5.2, ctrlPt.y - 1.1, 3.6, 2.0);
      ctx.strokeRect(ctrlPt.x - 5.2, ctrlPt.y - 1.1, 3.6, 2.0);
      // Núm vặn chương trình giặt ở giữa
      ctx.fillStyle = '#8FA3A0';
      ctx.beginPath();
      ctx.arc(ctrlPt.x + 0.5, ctrlPt.y, 1.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Đèn báo trạng thái pastel
      ctx.fillStyle = m.ledCol;
      ctx.beginPath();
      ctx.arc(ctrlPt.x + 4.0, ctrlPt.y, 1.0, 0, Math.PI * 2);
      ctx.fill();

      // Vành cửa lồng kính tròn (viền kim loại + nền lồng tối sâu bên trong)
      const drumPt = iso(g.bx + m.gxOffset, g.by + g.bd + 0.027, machZBot + 5.6);
      ctx.fillStyle = ART.drumRim;
      setOutline(ctx, 1.15);
      ctx.beginPath();
      ctx.arc(drumPt.x, drumPt.y, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#53686E';
      ctx.beginPath();
      ctx.arc(drumPt.x, drumPt.y, 3.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) BÀN GẤP ĐỒ + CHỒNG QUẦN ÁO GẤP GỌN + GIỎ MÂY ĐỰNG QUẦN ÁO (bên phải dãy 4 máy giặt)
    const foldX = g.winX + 1.62;
    const foldW = 0.36;
    const foldTopZ = g.winZBot + 11.4;
    // Chân bàn gấp đồ bằng gỗ ấm
    drawSouthPanel(ctx, foldX + 0.03, g.by + g.bd + 0.022, 0.05, g.winZBot + 1.5, foldTopZ, ART.woodDark, 0.85);
    drawSouthPanel(ctx, foldX + foldW - 0.08, g.by + g.bd + 0.022, 0.05, g.winZBot + 1.5, foldTopZ, ART.woodDark, 0.85);
    // Mặt bàn gấp đồ
    drawSouthPanel(ctx, foldX, g.by + g.bd + 0.024, foldW, foldTopZ - 1.6, foldTopZ, ART.woodLit, 1.0);

    // Chồng khăn / quần áo gấp gọn pastel đặt trên mặt bàn gấp đồ
    const stackPt = iso(foldX + foldW * 0.5, g.by + g.bd + 0.026, foldTopZ + 0.3);
    const foldedCols = ['#9AC9DB', '#F3B4C2', '#FBF2E0'];
    for (let s = 0; s < foldedCols.length; s++) {
      ctx.fillStyle = foldedCols[s];
      setOutline(ctx, 0.85);
      roundRectPath(ctx, stackPt.x - 5.2, stackPt.y - 2.6 - s * 2.5, 10.4, 2.5, 1.0);
      ctx.fill();
      ctx.stroke();
    }

    // Giỏ mây đựng quần áo đặt gọn ngay dưới gầm / cạnh bàn gấp đồ
    const inBasketPt = iso(foldX + foldW * 0.48, g.by + g.bd + 0.027, g.winZBot + 3.0);
    drawWickerLaundryBasket(ctx, inBasketPt.x, inBasketPt.y, 0.88, ['#F0A7B8', '#9CC8DF', '#F6DF8F']);

    // 4) 2 đèn thả trần ánh sáng ấm bên trong tiệm giặt sấy
    for (const lx of [g.winX + 0.58, g.winX + 1.48]) {
      const topL = iso(lx, g.by + g.bd + 0.026, g.winZTop);
      const shadeL = iso(lx, g.by + g.bd + 0.026, g.winZTop - 4.4);
      setOutline(ctx, 1.0);
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(shadeL.x, shadeL.y);
      ctx.stroke();
      ctx.fillStyle = ART.creamLit;
      ctx.beginPath();
      ctx.moveTo(shadeL.x - 4.2, shadeL.y + 2.2);
      ctx.quadraticCurveTo(shadeL.x, shadeL.y - 2.2, shadeL.x + 4.2, shadeL.y + 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFE89E';
      ctx.beginPath();
      ctx.arc(shadeL.x, shadeL.y + 2.6, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5) Vệt phản chiếu kính trong suốt mặt tiền (mảnh, không che khuất 4 máy giặt)
    const r1 = lerpPt(winPts[0], winPts[1], 0.04);
    const r2 = lerpPt(winPts[0], winPts[1], 0.11);
    const r3 = lerpPt(winPts[3], winPts[2], 0.06);
    const r4 = lerpPt(winPts[3], winPts[2], 0.0);
    fillPoly(ctx, [r1, r2, r3, r4], ART.glassHighlight, 0);

    const r5 = lerpPt(winPts[0], winPts[1], 0.78);
    const r6 = lerpPt(winPts[0], winPts[1], 0.83);
    const r7 = lerpPt(winPts[3], winPts[2], 0.77);
    const r8 = lerpPt(winPts[3], winPts[2], 0.72);
    fillPoly(ctx, [r5, r6, r7, r8], ART.glassHighlightSoft, 0);
    ctx.restore();

    // Viền lại khung kính lớn
    fillPoly(ctx, winPts, null, ART.detailW);

    // Cửa ra vào kính khung gỗ ấm bên phải mặt tiền
    const doorX = g.bx + 2.24;
    const doorW = 0.48;
    drawSouthPanel(ctx, doorX, g.by + g.bd + 0.01, doorW, baseElev, baseElev + 33.0, ART.woodMid, ART.outlineW);
    drawSouthPanel(ctx, doorX + 0.07, g.by + g.bd + 0.018, doorW - 0.14, baseElev + 10.5, baseElev + 30.2, '#E9F4F2', ART.detailW);
    // Bảng nhỏ "24H" treo trên cửa kính
    const openPt = iso(doorX + doorW * 0.5, g.by + g.bd + 0.024, baseElev + 23.0);
    ctx.fillStyle = ART.creamLit;
    setOutline(ctx, 0.9);
    roundRectPath(ctx, openPt.x - 4.5, openPt.y - 2.6, 9.0, 5.2, 1.4);
    ctx.fill();
    ctx.stroke();
    const knobPt = iso(doorX + 0.10, g.by + g.bd + 0.024, baseElev + 14.0);
    ctx.fillStyle = '#F2C97D';
    ctx.beginPath();
    ctx.arc(knobPt.x, knobPt.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cửa sổ tròn kiểu cửa máy giặt trang trí bên mặt hông phía Đông
    const sideWinPt = iso(g.bx + g.bw + 0.018, g.by + g.bd * 0.5, baseElev + 22.0);
    ctx.save();
    ctx.translate(sideWinPt.x, sideWinPt.y);
    ctx.transform(0.86, -0.44, 0, 1, 0, 0);
    ctx.fillStyle = ART.creamLit;
    setOutline(ctx, 1.35);
    ctx.beginPath();
    ctx.arc(0, 0, 9.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#CBE7EC';
    ctx.beginPath();
    ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Mái bằng bo viền kem ấm gọn gàng + cục nóng máy sấy mini trên sân thượng
    const roofZ = baseElev + g.wallH;
    drawIsoBox(ctx, g.bx - 0.08, g.by - 0.08, g.bw + 0.16, g.bd + 0.16, 5.5, {
      top: ART.creamLit,
      left: ART.creamMid,
      right: ART.creamDark,
    }, ART.outlineW, roofZ);
    drawIsoQuad(ctx, g.bx + 0.06, g.by + 0.06, g.bw - 0.12, g.bd - 0.12, '#BFD6CE', 1.1, roofZ + 5.5);
    // Cục thông gió máy sấy gọn trên mái
    drawIsoBox(ctx, g.bx + 2.02, g.by + 0.22, 0.52, 0.44, 8.2, {
      top: ART.washerLit,
      left: ART.washerMid,
      right: ART.washerDark,
    }, 1.25, roofZ + 5.5);

    // ===== MÁI HIÊN GỌN KẺ SỌC XANH MINT TRẦM – KEM =====
    const awnStartX = g.bx - 0.04;
    const awnTotalW = g.bw + 0.08;
    const awnDepth = 0.44;
    const awnTopZ = baseElev + 39.2;
    const awnFrontZ = baseElev + 33.4;
    const stripes = 7;
    const stripeW = awnTotalW / stripes;

    // Bóng đổ nhẹ của mái hiên lên tường
    drawSouthPanel(ctx, g.bx, g.by + g.bd + 0.005, g.bw, baseElev + 29.5, baseElev + 38.0, ART.shadowSoft, 0);

    for (let i = 0; i < stripes; i++) {
      const sx = awnStartX + i * stripeW;
      const isMint = i % 2 === 0;
      const topCol = isMint ? ART.mintTrimLit : ART.creamLit;
      const flapCol = isMint ? ART.mintTrimDark : ART.creamDark;

      const pTL = iso(sx, g.by + g.bd, awnTopZ);
      const pTR = iso(sx + stripeW, g.by + g.bd, awnTopZ);
      const pFR = iso(sx + stripeW, g.by + g.bd + awnDepth, awnFrontZ);
      const pFL = iso(sx, g.by + g.bd + awnDepth, awnFrontZ);

      fillPoly(ctx, [pTL, pTR, pFR, pFL], topCol, 1.15);

      // Diềm mái hiên gọn gàng thẳng bo nhẹ
      fillPoly(
        ctx,
        [
          pFL,
          pFR,
          { x: pFR.x, y: pFR.y + 4.4 },
          { x: pFL.x, y: pFL.y + 4.4 },
        ],
        flapCol,
        1.25
      );
    }
    fillPoly(
      ctx,
      [
        iso(awnStartX, g.by + g.bd, awnTopZ),
        iso(awnStartX + awnTotalW, g.by + g.bd, awnTopZ),
        iso(awnStartX + awnTotalW, g.by + g.bd + awnDepth, awnFrontZ),
        iso(awnStartX, g.by + g.bd + awnDepth, awnFrontZ),
      ],
      null,
      ART.outlineW
    );
    fillPoly(
      ctx,
      [
        iso(awnStartX + awnTotalW, g.by + g.bd, awnTopZ),
        iso(awnStartX + awnTotalW, g.by + g.bd + awnDepth, awnFrontZ),
        iso(awnStartX + awnTotalW, g.by + g.bd, awnFrontZ),
      ],
      ART.mintTrimDark,
      1.35
    );

    // ===== BIỂN HIỆU BONG BÓNG XÀ PHÒNG TRÊN MÁI =====
    const signPt = iso(g.bx + g.bw * 0.46, g.by + g.bd + 0.04, roofZ + 17.5);
    setOutline(ctx, 1.8);
    ctx.beginPath();
    ctx.moveTo(signPt.x - 16, signPt.y + 10);
    ctx.lineTo(signPt.x - 16, signPt.y + 18);
    ctx.moveTo(signPt.x + 16, signPt.y + 10);
    ctx.lineTo(signPt.x + 16, signPt.y + 18);
    ctx.stroke();

    // Khung biển bo tròn xanh mint trầm + nền kem
    ctx.fillStyle = ART.mintTrimDark;
    roundRectPath(ctx, signPt.x - 31, signPt.y - 12.5, 62, 25, 11);
    ctx.fill();
    setOutline(ctx, ART.outlineW);
    ctx.stroke();

    ctx.fillStyle = ART.creamLit;
    roundRectPath(ctx, signPt.x - 28.5, signPt.y - 10, 57, 20, 8.5);
    ctx.fill();
    setOutline(ctx, 1.15);
    ctx.stroke();

    // Cụm bong bóng xà phòng óng ánh bên trái biển hiệu
    drawSoapBubble(ctx, signPt.x - 18.5, signPt.y + 1.2, 5.4, '#CFEFF5');
    drawSoapBubble(ctx, signPt.x - 11.8, signPt.y - 4.2, 3.6, '#E4F7F0');
    drawSoapBubble(ctx, signPt.x - 12.5, signPt.y + 4.4, 2.5, '#F8E3EB');

    ctx.fillStyle = ART.outline;
    ctx.font = '800 7.6px "Nunito", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GIẶT SẤY', signPt.x - 6.8, signPt.y + 0.6);

    // Giỏ mây đựng quần áo phụ đặt gọn bên góc hiên ngoài trời
    const porchBasket = iso(g.bx + 0.24, g.by + g.bd + 0.34, baseElev);
    drawOvalShadow(ctx, porchBasket.x + 1.0, porchBasket.y + 2.0, 8.5, 4.0, ART.shadowFill);
    drawWickerLaundryBasket(ctx, porchBasket.x, porchBasket.y, 1.0, ['#F3B2C2', '#A1D3C2', '#F7DE8F']);
  }

  // Hoạt ảnh nhẹ mỗi frame: lồng kính tròn của 4 máy giặt xoay nhẹ quần áo nhiều màu + vài chấm bọt trắng
  function drawLaundryPerFrameAnimation(ctx, b, t) {
    const g = getLaundryGeometry(b);
    const machZBot = g.winZBot + 2.2;

    for (const m of LAUNDRY_LAYOUT.machines) {
      const drumPt = iso(g.bx + m.gxOffset, g.by + g.bd + 0.028, machZBot + 5.6);
      const r = 3.85;
      const angle = t * m.spinSpeed + m.phase;

      ctx.save();
      ctx.beginPath();
      ctx.arc(drumPt.x, drumPt.y, r, 0, Math.PI * 2);
      ctx.clip();

      // Nền nước xà phòng xanh dịu bên trong lồng giặt
      ctx.fillStyle = '#62838A';
      ctx.fillRect(drumPt.x - r, drumPt.y - r, r * 2, r * 2);

      // 3 mảnh quần áo nhiều màu xoay nhẹ theo chuyển động lồng giặt
      for (let c = 0; c < m.clothes.length; c++) {
        const a = angle + (c / m.clothes.length) * Math.PI * 2;
        const cx = drumPt.x + Math.cos(a) * 1.65;
        const cy = drumPt.y + Math.sin(a) * 1.45;
        ctx.fillStyle = m.clothes[c];
        ctx.beginPath();
        ctx.ellipse(cx, cy, 2.25, 1.55, a * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vài chấm bọt trắng xà phòng xoay cùng nước
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      for (let f = 0; f < 4; f++) {
        const fa = angle * 1.15 + f * 1.58;
        const dist = 1.2 + (f % 2) * 1.15;
        const fx = drumPt.x + Math.cos(fa) * dist;
        const fy = drumPt.y + Math.sin(fa) * dist;
        ctx.beginPath();
        ctx.arc(fx, fy, f % 2 === 0 ? 0.95 : 0.72, 0, Math.PI * 2);
        ctx.fill();
      }

      // Vệt sáng cong nhẹ trên mặt kính lồng tròn
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(drumPt.x, drumPt.y, r - 0.8, -Math.PI * 0.82, -Math.PI * 0.25);
      ctx.stroke();

      ctx.restore();
    }

    // Bong bóng xà phòng nhỏ bay nhẹ cạnh biển hiệu trên mái
    const roofZ = b.baseElev + g.wallH;
    const signPt = iso(g.bx + g.bw * 0.46, g.by + g.bd + 0.04, roofZ + 17.5);
    const cyc = (t * 0.42) % 1;
    const alpha = Math.sin(cyc * Math.PI) * 0.78;
    if (alpha > 0.05) {
      ctx.save();
      ctx.globalAlpha = alpha;
      const bx = signPt.x - 22 + Math.sin(t * 2.4) * 3.5;
      const by = signPt.y - 10 - cyc * 14;
      drawSoapBubble(ctx, bx, by, 2.1 + cyc * 0.9, '#DCF5FA');
      ctx.restore();
    }
  }

  function collectLaundryDrawables(b, drawables, lightPhase, t) {
    const glowK = getNightGlowStrength(lightPhase);
    const bounds = computeIsoBounds(b.gx, b.gy, b.w, b.d, 82, 42, 48, 26);
    const baseCache = getOrBuildStaticCache2x('service_laundry_base_2x', bounds, (cctx) => {
      paintLaundryBaseStatic(cctx, b);
    });

    drawables.push({
      sortKey: b.gx + b.w * 0.52 + b.gy + 1.28 * 0.72,
      draw: (ctx) => {
        blitStaticCache(ctx, baseCache);
        drawLaundryPerFrameAnimation(ctx, b, t);

        if (glowK > 0.05) {
          const g = getLaundryGeometry(b);
          const winGlow = iso(g.winX + g.winW * 0.5, g.by + g.bd + 0.02, b.baseElev + 20.0);
          drawLightHalo(ctx, winGlow.x, winGlow.y, 46, glowK * 0.42, '255, 240, 186', 0.76, 'screen');
        }
      },
    });
  }

  // ==========================================================================
  // 8. TIỆN ÍCH 2: SIÊU THỊ MINI & QUẦY LỄ TÂN GIAO HÀNG
  // ==========================================================================
  function getMarketReceptionGeometry(b) {
    const bx = b.gx + 0.08;
    const by = b.gy + 0.06;
    const bw = b.w - 0.16; // 3.14
    const bd = 1.28;
    const wallH = 45;
    // Khu Siêu Thị Mini (bên trái ~60%) & Khu Lễ Tân Giao Hàng (bên phải ~36%)
    const mWinX = bx + 0.10;
    const mWinW = 1.84;
    const rWinX = bx + 2.04;
    const rWinW = 1.00;
    const winZBot = b.baseElev + 5.2;
    const winZTop = b.baseElev + 34.0;
    return { bx, by, bw, bd, wallH, mWinX, mWinW, rWinX, rWinW, winZBot, winZTop };
  }

  function drawKraftParcelBox(ctx, x, y, w, h, tapeVert = true) {
    ctx.save();
    // Thân thùng giấy kraft 2 sắc độ
    ctx.fillStyle = ART.kraftLit;
    setOutline(ctx, 0.95);
    roundRectPath(ctx, x - w * 0.5, y - h, w, h, 1.0);
    ctx.fill();

    // Bóng cạnh phải thùng kraft
    ctx.fillStyle = ART.kraftMid;
    ctx.fillRect(x + w * 0.16, y - h + 0.6, w * 0.32, h - 1.2);

    // Dải băng keo giấy màu kem dán giữa nắp/thân thùng
    ctx.fillStyle = ART.tapeCol;
    if (tapeVert) {
      ctx.fillRect(x - 1.2, y - h + 0.5, 2.4, h * 0.58);
    } else {
      ctx.fillRect(x - w * 0.45, y - h * 0.62, w * 0.90, 1.8);
    }

    // Tem vận đơn màu trắng nhỏ ở góc thùng bưu kiện
    ctx.fillStyle = '#FFFDF7';
    ctx.fillRect(x - w * 0.36, y - h * 0.42, Math.max(2.2, w * 0.28), Math.max(1.8, h * 0.28));

    // Viền nâu cacao sắc nét
    roundRectPath(ctx, x - w * 0.5, y - h, w, h, 1.0);
    setOutline(ctx, 0.95);
    ctx.stroke();
    ctx.restore();
  }

  function paintMarketReceptionBaseStatic(ctx, b) {
    const baseElev = b.baseElev;
    const g = getMarketReceptionGeometry(b);

    // 8.1 Lối nối đường chính + bóng đổ mềm + nền thềm đá ấm
    drawConnectingWalkway(ctx, b.walkwayConnect);
    drawSoftGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.22);

    drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
      top: '#F0E3CC',
      left: '#D6C2A3',
      right: '#BCA585',
    }, ART.outlineW, 0);

    // Ô gạch sân 2 sắc độ kem - cát
    const cols = 7;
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
            'rgba(216, 188, 149, 0.32)',
            0,
            baseElev
          );
        }
      }
    }

    // 8.2 Khối công trình chính (tường kem ấm + ốp chân gỗ mật ong)
    drawIsoBox(ctx, g.bx, g.by, g.bw, g.bd, g.wallH, {
      top: ART.creamLit,
      left: ART.creamMid,
      right: ART.creamDark,
    }, ART.outlineW, baseElev);

    // Chân tường ốp gỗ mật ong 2 sắc độ
    drawSouthPanel(ctx, g.bx, g.by + g.bd, g.bw, baseElev, baseElev + 5.0, ART.woodMid, ART.detailW);
    drawEastPanel(ctx, g.bx + g.bw, g.by, g.bd, baseElev, baseElev + 5.0, ART.woodDark, ART.detailW);

    // Trụ gỗ chia ranh giới gọn gàng giữa Siêu Thị Mini (trái) và Quầy Lễ Tân (phải)
    drawSouthPanel(ctx, g.bx + 1.96, g.by + g.bd + 0.008, 0.07, baseElev, baseElev + g.wallH - 1.5, ART.woodDark, 1.1);

    // =========================================================================
    // KHU A (BÊN TRÁI): SIÊU THỊ MINI — CỬA KÍNH TRƯỢT TRONG SUỐT
    // =========================================================================
    drawSouthPanel(
      ctx,
      g.mWinX - 0.04,
      g.by + g.bd + 0.008,
      g.mWinW + 0.08,
      g.winZBot - 1.1,
      g.winZTop + 1.5,
      ART.marketSageDark,
      ART.outlineW
    );
    const mPts = drawSouthPanel(
      ctx,
      g.mWinX,
      g.by + g.bd + 0.015,
      g.mWinW,
      g.winZBot,
      g.winZTop,
      '#FAF2E2',
      ART.detailW
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(mPts[0].x, mPts[0].y);
    ctx.lineTo(mPts[1].x, mPts[1].y);
    ctx.lineTo(mPts[2].x, mPts[2].y);
    ctx.lineTo(mPts[3].x, mPts[3].y);
    ctx.closePath();
    ctx.clip();

    // Nền tường nội thất siêu thị mini kem sáng + sàn gạch ấm
    drawSouthPanel(ctx, g.mWinX, g.by + g.bd + 0.017, g.mWinW, g.winZBot, g.winZBot + 3.0, '#E3D1B4', 0);

    // 1) 2 DÃY KỆ HÀNG ĐẦY ẮP HỘP ĐỒ ĂN, NƯỚC UỐNG (bên trái siêu thị)
    const shelfBlocks = [
      { ox: 0.06, w: 0.42 },
      { ox: 0.54, w: 0.42 },
    ];
    const itemPalette = [
      '#E26E5A', '#F2C55C', '#7CB577', '#80B6D9',
      '#EAA0B4', '#E5975B', '#B89FD4', '#FAF2E1',
    ];
    for (let sIdx = 0; sIdx < shelfBlocks.length; sIdx++) {
      const sb = shelfBlocks[sIdx];
      const sx = g.mWinX + sb.ox;
      // Khung kệ gỗ hậu
      drawSouthPanel(ctx, sx, g.by + g.bd + 0.020, sb.w, g.winZBot + 2.4, g.winZBot + 22.8, '#E7D5BA', 0.95);
      // 3 tầng ván kệ ngang đầy ắp hộp đồ ăn & chai nước uống
      const tiers = [g.winZBot + 6.4, g.winZBot + 12.0, g.winZBot + 17.6];
      for (let ti = 0; ti < tiers.length; ti++) {
        const tz = tiers[ti];
        drawSouthPanel(ctx, sx + 0.015, g.by + g.bd + 0.022, sb.w - 0.03, tz - 1.1, tz, ART.woodMid, 0.75);

        // Xếp 4 hộp đồ ăn / chai nước uống mỗi tầng
        for (let k = 0; k < 4; k++) {
          const ip = iso(sx + 0.06 + k * 0.095, g.by + g.bd + 0.024, tz + 0.15);
          const col = itemPalette[(sIdx * 5 + ti * 3 + k) % itemPalette.length];
          const isBottle = (ti + k) % 2 === 1;
          ctx.fillStyle = col;
          setOutline(ctx, 0.75);
          if (isBottle) {
            roundRectPath(ctx, ip.x - 1.5, ip.y - 4.2, 3.0, 4.2, 0.9);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFFDF7';
            ctx.fillRect(ip.x - 0.9, ip.y - 5.1, 1.8, 1.0);
          } else {
            roundRectPath(ctx, ip.x - 1.9, ip.y - 3.8, 3.8, 3.8, 0.6);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
    }

    // 2) RỔ TRÁI CÂY SẮC MÀU (đặt nổi bật phía trước dãy kệ hàng)
    const fruitBaskets = [
      { ox: 0.24, fruits: ['#DF5B49', '#E96D56', '#DF5B49', '#F08852'] }, // Táo đỏ & cam
      { ox: 0.56, fruits: ['#F4CF54', '#7DB866', '#F4CF54', '#97CA6E'] }, // Chuối vàng & lê xanh
    ];
    for (const fb of fruitBaskets) {
      const fp = iso(g.mWinX + fb.ox, g.by + g.bd + 0.026, g.winZBot + 4.4);
      // Quả sắc màu đầy vun trong rổ
      for (let fi = 0; fi < fb.fruits.length; fi++) {
        const ox = -3.4 + fi * 2.2;
        const oy = fi % 2 === 0 ? -3.4 : -4.4;
        ctx.fillStyle = fb.fruits[fi];
        setOutline(ctx, 0.75);
        ctx.beginPath();
        ctx.arc(fp.x + ox, fp.y + oy, 1.95, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Rổ mây dẹt phía trước
      ctx.fillStyle = ART.wickerMid;
      setOutline(ctx, 0.9);
      roundRectPath(ctx, fp.x - 5.6, fp.y - 2.8, 11.2, 3.8, 1.3);
      ctx.fill();
      ctx.stroke();
    }

    // 3) TỦ MÁT NƯỚC NGỌT SÁNG ĐÈN (giữa-phải siêu thị mini)
    const coolX = g.mWinX + 1.02;
    const coolW = 0.36;
    const coolZBot = g.winZBot + 2.4;
    const coolZTop = g.winZBot + 23.4;
    // Khung tủ mát xanh xám dịu
    drawSouthPanel(ctx, coolX, g.by + g.bd + 0.021, coolW, coolZBot, coolZTop, ART.coolerFrame, 1.05);
    // Khoang kính tủ mát sáng đèn trắng-xanh dịu
    drawSouthPanel(ctx, coolX + 0.03, g.by + g.bd + 0.023, coolW - 0.06, coolZBot + 2.6, coolZTop - 1.6, ART.coolerGlow, 0.9);
    // Dải đèn LED sáng trên đỉnh khoang tủ mát
    drawSouthPanel(ctx, coolX + 0.04, g.by + g.bd + 0.025, coolW - 0.08, coolZTop - 3.0, coolZTop - 1.8, '#FFFFFF', 0);

    // 3 tầng nước ngọt nhiều màu xếp ngay ngắn bên trong tủ mát
    const drinkCols = ['#E56A5D', '#F2B84B', '#72C287', '#6BB6DE'];
    for (let row = 0; row < 3; row++) {
      const rz = coolZBot + 5.2 + row * 5.2;
      drawSouthPanel(ctx, coolX + 0.04, g.by + g.bd + 0.024, coolW - 0.08, rz - 0.7, rz, '#B7DCE2', 0);
      for (let d = 0; d < 3; d++) {
        const dp = iso(coolX + 0.09 + d * 0.09, g.by + g.bd + 0.026, rz + 0.15);
        ctx.fillStyle = drinkCols[(row + d) % drinkCols.length];
        setOutline(ctx, 0.65);
        roundRectPath(ctx, dp.x - 1.3, dp.y - 3.6, 2.6, 3.6, 0.7);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 4) QUẦY THU NGÂN CÓ MÁY TÍNH TIỀN NHỎ (bên phải siêu thị mini)
    const cashX = g.mWinX + 1.42;
    const cashW = 0.38;
    const cashZTop = g.winZBot + 10.6;
    drawSouthPanel(ctx, cashX, g.by + g.bd + 0.023, cashW, g.winZBot + 1.4, cashZTop, ART.marketSageMid, 1.0);
    drawSouthPanel(ctx, cashX - 0.01, g.by + g.bd + 0.025, cashW + 0.02, cashZTop - 1.6, cashZTop + 0.4, ART.woodLit, 0.9);

    // Máy tính tiền POS nhỏ đặt trên mặt quầy thu ngân
    const posPt = iso(cashX + cashW * 0.48, g.by + g.bd + 0.027, cashZTop + 0.5);
    ctx.fillStyle = '#EAE3D7';
    setOutline(ctx, 0.9);
    roundRectPath(ctx, posPt.x - 4.4, posPt.y - 3.4, 8.8, 3.4, 1.0);
    ctx.fill();
    ctx.stroke();
    // Màn hình POS nghiêng nhẹ phát sáng xanh dịu
    ctx.fillStyle = '#4B5257';
    roundRectPath(ctx, posPt.x - 3.2, posPt.y - 7.8, 6.4, 4.6, 1.0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B8ECE4';
    ctx.fillRect(posPt.x - 2.4, posPt.y - 7.0, 4.8, 3.0);
    // Cuộn giấy hóa đơn trắng nhô lên góc phải máy tính tiền
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(posPt.x + 2.6, posPt.y - 5.4, 1.8, 2.2);

    // 5) CỬA KÍNH TRƯỢT TRONG SUỐT (RAY TRƯỢT TRÊN + ĐƯỜNG GHÉP 2 CÁNH + TAY NẮM)
    // Thanh ray trượt nhôm phía trên cửa kính siêu thị
    drawSouthPanel(ctx, g.mWinX, g.by + g.bd + 0.028, g.mWinW, g.winZTop - 1.8, g.winZTop, '#7B8A8B', 0.85);
    // Đường phân chia 2 cánh cửa trượt ở giữa & 2 vạch khung bên
    for (const frac of [0.25, 0.50, 0.75]) {
      const gxLine = g.mWinX + g.mWinW * frac;
      const topL = iso(gxLine, g.by + g.bd + 0.029, g.winZTop - 1.8);
      const botL = iso(gxLine, g.by + g.bd + 0.029, g.winZBot);
      setOutline(ctx, frac === 0.50 ? 1.25 : 0.85, frac === 0.50 ? '#422E26' : 'rgba(66, 46, 38, 0.35)');
      ctx.beginPath();
      ctx.moveTo(topL.x, topL.y);
      ctx.lineTo(botL.x, botL.y);
      ctx.stroke();
    }
    // 2 tay nắm dọc mảnh của cửa kính trượt
    for (const offset of [-0.045, 0.045]) {
      const hTop = iso(g.mWinX + g.mWinW * 0.5 + offset, g.by + g.bd + 0.030, g.winZBot + 16.5);
      const hBot = iso(g.mWinX + g.mWinW * 0.5 + offset, g.by + g.bd + 0.030, g.winZBot + 10.5);
      setOutline(ctx, 1.5, '#D7E3E6');
      ctx.beginPath();
      ctx.moveTo(hTop.x, hTop.y);
      ctx.lineTo(hBot.x, hBot.y);
      ctx.stroke();
    }

    // Vệt phản quang kính trong suốt chéo nhẹ
    const ms1 = lerpPt(mPts[0], mPts[1], 0.06);
    const ms2 = lerpPt(mPts[0], mPts[1], 0.14);
    const ms3 = lerpPt(mPts[3], mPts[2], 0.08);
    const ms4 = lerpPt(mPts[3], mPts[2], 0.0);
    fillPoly(ctx, [ms1, ms2, ms3, ms4], ART.glassHighlight, 0);

    const ms5 = lerpPt(mPts[0], mPts[1], 0.54);
    const ms6 = lerpPt(mPts[0], mPts[1], 0.60);
    const ms7 = lerpPt(mPts[3], mPts[2], 0.53);
    const ms8 = lerpPt(mPts[3], mPts[2], 0.47);
    fillPoly(ctx, [ms5, ms6, ms7, ms8], ART.glassHighlightSoft, 0);
    ctx.restore();

    fillPoly(ctx, mPts, null, ART.detailW);

    // =========================================================================
    // KHU B (BÊN PHẢI): QUẦY LỄ TÂN & GIAO HÀNG (CHUÔNG + BẢNG CHÌA KHÓA + KỆ BƯU KIỆN)
    // =========================================================================
    drawSouthPanel(
      ctx,
      g.rWinX - 0.04,
      g.by + g.bd + 0.008,
      g.rWinW + 0.08,
      g.winZBot - 1.1,
      g.winZTop + 1.5,
      ART.woodDeep,
      ART.outlineW
    );
    const rPts = drawSouthPanel(
      ctx,
      g.rWinX,
      g.by + g.bd + 0.015,
      g.rWinW,
      g.winZBot,
      g.winZTop,
      '#F8EBDA',
      ART.detailW
    );

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(rPts[0].x, rPts[0].y);
    ctx.lineTo(rPts[1].x, rPts[1].y);
    ctx.lineTo(rPts[2].x, rPts[2].y);
    ctx.lineTo(rPts[3].x, rPts[3].y);
    ctx.closePath();
    ctx.clip();

    // Tường hậu ấm + sàn gỗ nâu nhạt
    drawSouthPanel(ctx, g.rWinX, g.by + g.bd + 0.017, g.rWinW, g.winZBot, g.winZBot + 3.0, '#DFC8A6', 0);

    // 1) BẢNG TREO CHÌA KHÓA SAU LƯNG QUẦY LỄ TÂN (trái-trên tường hậu)
    const kbX = g.rWinX + 0.07;
    const kbW = 0.40;
    const kbZBot = g.winZBot + 13.8;
    const kbZTop = g.winZBot + 24.0;
    drawSouthPanel(ctx, kbX, g.by + g.bd + 0.020, kbW, kbZBot, kbZTop, ART.woodDark, 1.0);
    drawSouthPanel(ctx, kbX + 0.03, g.by + g.bd + 0.022, kbW - 0.06, kbZBot + 1.0, kbZTop - 1.0, '#6B5243', 0.7);

    // 2 hàng móc treo chìa khóa gắn thẻ màu pastel
    const keyTagCols = ['#F3C969', '#E78A7A', '#8CC8B5', '#9AC5E0', '#F0A8BC', '#E8B56A'];
    for (let kr = 0; kr < 2; kr++) {
      const kz = kbZTop - 3.6 - kr * 4.2;
      for (let kc = 0; kc < 3; kc++) {
        const kp = iso(kbX + 0.09 + kc * 0.11, g.by + g.bd + 0.024, kz);
        // Móc đồng nhỏ
        ctx.fillStyle = '#F2CA74';
        ctx.beginPath();
        ctx.arc(kp.x, kp.y, 0.85, 0, Math.PI * 2);
        ctx.fill();
        // Thẻ chìa khóa treo thả xuống
        ctx.fillStyle = keyTagCols[(kr * 3 + kc) % keyTagCols.length];
        setOutline(ctx, 0.65);
        roundRectPath(ctx, kp.x - 1.1, kp.y + 0.6, 2.2, 2.8, 0.6);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 2) KỆ GỖ XẾP GỌN CÁC THÙNG BƯU KIỆN GIẤY KRAFT DÁN BĂNG KEO CHO CƯ DÂN (bên phải khu lễ tân)
    const pShelfX = g.rWinX + 0.52;
    const pShelfW = 0.43;
    const pShelfZBot = g.winZBot + 2.2;
    const pShelfZTop = g.winZBot + 24.4;
    // Khung kệ gỗ hậu
    drawSouthPanel(ctx, pShelfX, g.by + g.bd + 0.020, pShelfW, pShelfZBot, pShelfZTop, '#DFC49F', 0.95);
    // 3 tầng kệ gỗ xếp các thùng giấy kraft dán băng keo gọn gàng
    const parcelTiers = [pShelfZBot + 2.0, pShelfZBot + 9.2, pShelfZBot + 16.4];
    for (let ptIdx = 0; ptIdx < parcelTiers.length; ptIdx++) {
      const pz = parcelTiers[ptIdx];
      drawSouthPanel(ctx, pShelfX + 0.015, g.by + g.bd + 0.022, pShelfW - 0.03, pz - 1.1, pz, ART.woodMid, 0.8);

      const boxA = iso(pShelfX + 0.13, g.by + g.bd + 0.024, pz + 0.15);
      const boxB = iso(pShelfX + 0.31, g.by + g.bd + 0.024, pz + 0.15);
      drawKraftParcelBox(ctx, boxA.x, boxA.y, 6.4, ptIdx === 0 ? 5.6 : 4.8, true);
      drawKraftParcelBox(ctx, boxB.x, boxB.y, 5.4, ptIdx === 1 ? 5.4 : 4.4, ptIdx % 2 === 0);
    }

    // 3) QUẦY GỖ ẤM CÓ CHUÔNG BẤM NHỎ PHÍA TRƯỚC (trái-dưới khu lễ tân)
    const deskX = g.rWinX + 0.04;
    const deskW = 0.56;
    const deskZTop = g.winZBot + 10.4;
    // Thân quầy gỗ mật ong ấm có nan dọc
    drawSouthPanel(ctx, deskX, g.by + g.bd + 0.025, deskW, g.winZBot + 1.2, deskZTop, ART.woodMid, 1.05);
    drawSouthPanel(ctx, deskX - 0.02, g.by + g.bd + 0.027, deskW + 0.04, deskZTop - 1.6, deskZTop + 0.5, ART.woodLit, 0.95);
    // Đường nan trang trí mặt trước quầy gỗ
    setOutline(ctx, 0.75, 'rgba(66, 46, 38, 0.32)');
    for (let d = 1; d <= 3; d++) {
      const dx = deskX + (deskW * d) / 4;
      const a = iso(dx, g.by + g.bd + 0.026, deskZTop - 1.6);
      const c = iso(dx, g.by + g.bd + 0.026, g.winZBot + 1.4);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c.x, c.y);
      ctx.stroke();
    }

    // Chuông bấm lễ tân bằng đồng vàng sáng đặt trên mặt quầy gỗ
    const bellPt = iso(deskX + 0.18, g.by + g.bd + 0.029, deskZTop + 0.6);
    ctx.fillStyle = ART.woodDeep;
    ctx.fillRect(bellPt.x - 3.6, bellPt.y - 1.1, 7.2, 1.3);
    ctx.fillStyle = '#F4C866';
    setOutline(ctx, 0.9);
    ctx.beginPath();
    ctx.arc(bellPt.x, bellPt.y - 1.0, 3.1, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Nút bấm nhỏ trên đỉnh chuông & chấm sáng bóng
    ctx.fillStyle = '#FFF5D1';
    ctx.beginPath();
    ctx.arc(bellPt.x, bellPt.y - 4.4, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sổ ký nhận bưu kiện nhỏ bên cạnh chuông bấm
    const logPt = iso(deskX + 0.40, g.by + g.bd + 0.029, deskZTop + 0.6);
    ctx.fillStyle = '#FFFDF7';
    setOutline(ctx, 0.8);
    roundRectPath(ctx, logPt.x - 3.6, logPt.y - 2.2, 7.2, 2.2, 0.5);
    ctx.fill();
    ctx.stroke();

    // Vệt phản quang kính nhẹ cho ô quầy lễ tân
    const rs1 = lerpPt(rPts[0], rPts[1], 0.12);
    const rs2 = lerpPt(rPts[0], rPts[1], 0.24);
    const rs3 = lerpPt(rPts[3], rPts[2], 0.16);
    const rs4 = lerpPt(rPts[3], rPts[2], 0.04);
    fillPoly(ctx, [rs1, rs2, rs3, rs4], ART.glassHighlightSoft, 0);
    ctx.restore();

    fillPoly(ctx, rPts, null, ART.detailW);

    // Cửa sổ hông nhỏ phía Đông
    drawEastPanel(ctx, g.bx + g.bw + 0.01, g.by + 0.26, 0.72, baseElev + 14.0, baseElev + 29.5, ART.woodDeep, ART.detailW);
    drawEastPanel(ctx, g.bx + g.bw + 0.018, g.by + 0.32, 0.60, baseElev + 15.4, baseElev + 28.0, '#F5E4C8', 1.05);

    // ===== MÁI HIÊN ĐÔI (XANH LÁ DỊU CHO SIÊU THỊ MINI & GỖ-CAM ẤM CHO LỄ TÂN) =====
    const awnTopZ = baseElev + 39.6;
    const awnFrontZ = baseElev + 33.4;
    const awnDepth = 0.44;
    drawSouthPanel(ctx, g.bx, g.by + g.bd + 0.005, g.bw, baseElev + 30.0, baseElev + 38.6, ART.shadowSoft, 0);

    // Mái hiên Siêu Thị Mini (5 sọc xanh lá dịu - kem)
    const mAwnStart = g.bx - 0.03;
    const mAwnW = 1.98;
    const mStripes = 5;
    for (let i = 0; i < mStripes; i++) {
      const sx = mAwnStart + (i * mAwnW) / mStripes;
      const sw = mAwnW / mStripes;
      const isSage = i % 2 === 0;
      const pTL = iso(sx, g.by + g.bd, awnTopZ);
      const pTR = iso(sx + sw, g.by + g.bd, awnTopZ);
      const pFR = iso(sx + sw, g.by + g.bd + awnDepth, awnFrontZ);
      const pFL = iso(sx, g.by + g.bd + awnDepth, awnFrontZ);
      fillPoly(ctx, [pTL, pTR, pFR, pFL], isSage ? ART.marketSageLit : ART.creamLit, 1.15);
      fillPoly(
        ctx,
        [pFL, pFR, { x: pFR.x, y: pFR.y + 4.0 }, { x: pFL.x, y: pFL.y + 4.0 }],
        isSage ? ART.marketSageDark : ART.creamDark,
        1.2
      );
    }

    // Mái hiên Quầy Lễ Tân & Giao Hàng (3 sọc cam đất dịu - kem)
    const rAwnStart = g.bx + 1.98;
    const rAwnW = 1.19;
    const rStripes = 3;
    for (let i = 0; i < rStripes; i++) {
      const sx = rAwnStart + (i * rAwnW) / rStripes;
      const sw = rAwnW / rStripes;
      const isCoral = i % 2 === 0;
      const pTL = iso(sx, g.by + g.bd, awnTopZ);
      const pTR = iso(sx + sw, g.by + g.bd, awnTopZ);
      const pFR = iso(sx + sw, g.by + g.bd + awnDepth, awnFrontZ);
      const pFL = iso(sx, g.by + g.bd + awnDepth, awnFrontZ);
      fillPoly(ctx, [pTL, pTR, pFR, pFL], isCoral ? ART.coralLit : ART.creamLit, 1.15);
      fillPoly(
        ctx,
        [pFL, pFR, { x: pFR.x, y: pFR.y + 4.0 }, { x: pFL.x, y: pFL.y + 4.0 }],
        isCoral ? ART.coralDark : ART.creamDark,
        1.2
      );
    }

    // ===== MÁI NGÓI DỐC ẤM ÁP + 2 BIỂN HIỆU ĐÔI ("MINI MART" & "LỄ TÂN") =====
    const roofZ = baseElev + g.wallH;
    const ov = 0.14;
    const peakZ = roofZ + 18.5;
    const rL = iso(g.bx - ov, g.by + g.bd * 0.46, peakZ);
    const rR = iso(g.bx + g.bw + ov, g.by + g.bd * 0.46, peakZ);
    const eBL = iso(g.bx - ov, g.by - ov, roofZ - 1);
    const eBR = iso(g.bx + g.bw + ov, g.by - ov, roofZ - 1);
    const eFL = iso(g.bx - ov, g.by + g.bd + ov, roofZ - 1);
    const eFR = iso(g.bx + g.bw + ov, g.by + g.bd + ov, roofZ - 1);

    fillPoly(ctx, [rL, rR, eBR, eBL], ART.marketSageDark, ART.outlineW);
    fillPoly(ctx, [rL, rR, eFR, eFL], ART.marketSageMid, ART.outlineW);
    // Mảng đón nắng dọc sống mái
    fillPoly(ctx, [rL, rR, lerpPt(rR, eFR, 0.36), lerpPt(rL, eFL, 0.36)], ART.marketSageLit, 0);
    // Gân ngói mảnh
    ctx.save();
    setOutline(ctx, 1.0, 'rgba(66, 46, 38, 0.24)');
    for (let i = 1; i <= 7; i++) {
      const k = i / 8;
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

    // Biển hiệu 1: MINI MART (bên trái mái)
    const mSignPt = iso(g.bx + 1.02, g.by + g.bd + 0.04, roofZ + 12.5);
    setOutline(ctx, 1.65);
    ctx.beginPath();
    ctx.moveTo(mSignPt.x - 14, mSignPt.y + 9);
    ctx.lineTo(mSignPt.x - 14, mSignPt.y + 15);
    ctx.moveTo(mSignPt.x + 14, mSignPt.y + 9);
    ctx.lineTo(mSignPt.x + 14, mSignPt.y + 15);
    ctx.stroke();

    ctx.fillStyle = ART.marketSageDark;
    roundRectPath(ctx, mSignPt.x - 27, mSignPt.y - 10.5, 54, 21, 8.5);
    ctx.fill();
    setOutline(ctx, ART.outlineW);
    ctx.stroke();
    ctx.fillStyle = ART.creamLit;
    roundRectPath(ctx, mSignPt.x - 24.5, mSignPt.y - 8.2, 49, 16.4, 6.5);
    ctx.fill();
    setOutline(ctx, 1.1);
    ctx.stroke();

    ctx.fillStyle = ART.outline;
    ctx.font = '800 7.4px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MINI MART', mSignPt.x, mSignPt.y + 0.5);

    // Biển hiệu 2: LỄ TÂN & BƯU KIỆN (bên phải mái, có icon thùng giấy kraft mini)
    const rSignPt = iso(g.bx + 2.54, g.by + g.bd + 0.04, roofZ + 12.5);
    setOutline(ctx, 1.65);
    ctx.beginPath();
    ctx.moveTo(rSignPt.x - 11, rSignPt.y + 9);
    ctx.lineTo(rSignPt.x - 11, rSignPt.y + 15);
    ctx.moveTo(rSignPt.x + 11, rSignPt.y + 9);
    ctx.lineTo(rSignPt.x + 11, rSignPt.y + 15);
    ctx.stroke();

    ctx.fillStyle = ART.coralMid;
    roundRectPath(ctx, rSignPt.x - 23, rSignPt.y - 10.5, 46, 21, 8.5);
    ctx.fill();
    setOutline(ctx, ART.outlineW);
    ctx.stroke();
    ctx.fillStyle = ART.creamLit;
    roundRectPath(ctx, rSignPt.x - 20.5, rSignPt.y - 8.2, 41, 16.4, 6.5);
    ctx.fill();
    setOutline(ctx, 1.1);
    ctx.stroke();

    drawKraftParcelBox(ctx, rSignPt.x - 12.5, rSignPt.y + 3.6, 7.2, 6.4, true);
    ctx.fillStyle = ART.outline;
    ctx.font = '800 7.2px "Nunito", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LỄ TÂN', rSignPt.x - 6.8, rSignPt.y + 0.5);

    // Điểm nhấn ngoài hiên: 2 thùng bưu kiện vừa giao xếp gọn góc phải sát tường (không chắn lối đi)
    const porchParcel = iso(g.bx + 2.94, g.by + g.bd + 0.30, baseElev);
    drawOvalShadow(ctx, porchParcel.x + 1.0, porchParcel.y + 1.6, 8.2, 3.6, ART.shadowFill);
    drawKraftParcelBox(ctx, porchParcel.x - 1.5, porchParcel.y, 8.6, 6.8, true);
    drawKraftParcelBox(ctx, porchParcel.x + 1.2, porchParcel.y - 6.6, 6.4, 4.8, false);
  }

  // Hoạt ảnh nhẹ mỗi frame cho Siêu Thị Mini & Quầy Lễ Tân (tủ mát sáng đèn + chuông lấp lánh nhẹ)
  function drawMarketReceptionPerFrameAnimation(ctx, b, t) {
    const g = getMarketReceptionGeometry(b);

    // Ánh sáng dịu nhấp nháy rất nhẹ của đèn LED bên trong tủ mát nước ngọt
    const coolPulse = 0.22 + Math.sin(t * 2.2) * 0.06;
    const coolCenter = iso(g.mWinX + 1.20, g.by + g.bd + 0.030, g.winZBot + 13.5);
    drawLightHalo(ctx, coolCenter.x, coolCenter.y, 17, coolPulse, '210, 250, 255', 1.35, 'screen');

    // Đèn báo xanh nhỏ của cảm biến cửa kính trượt phía trên
    const sensorPt = iso(g.mWinX + g.mWinW * 0.5, g.by + g.bd + 0.031, g.winZTop - 0.9);
    ctx.fillStyle = Math.sin(t * 3.0) > -0.3 ? '#8CE8A0' : '#4E825B';
    ctx.beginPath();
    ctx.arc(sensorPt.x, sensorPt.y, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Tia sáng nhỏ lấp lánh trên chuông bấm lễ tân
    const sparkle = Math.max(0, Math.sin(t * 2.6 + 1.1));
    if (sparkle > 0.65) {
      const bellPt = iso(g.rWinX + 0.22, g.by + g.bd + 0.031, g.winZBot + 14.5);
      const sz = (sparkle - 0.65) * 6.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 252, 232, 0.9)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(bellPt.x - sz, bellPt.y);
      ctx.lineTo(bellPt.x + sz, bellPt.y);
      ctx.moveTo(bellPt.x, bellPt.y - sz);
      ctx.lineTo(bellPt.x, bellPt.y + sz);
      ctx.stroke();
      ctx.restore();
    }
  }

  function collectMarketReceptionDrawables(b, drawables, lightPhase, t) {
    const glowK = getNightGlowStrength(lightPhase);
    const bounds = computeIsoBounds(b.gx, b.gy, b.w, b.d, 84, 42, 48, 26);
    const baseCache = getOrBuildStaticCache2x('service_market_reception_base_2x', bounds, (cctx) => {
      paintMarketReceptionBaseStatic(cctx, b);
    });

    drawables.push({
      sortKey: b.gx + b.w * 0.52 + b.gy + 1.32 * 0.72,
      draw: (ctx) => {
        blitStaticCache(ctx, baseCache);
        drawMarketReceptionPerFrameAnimation(ctx, b, t);

        if (glowK > 0.05) {
          const g = getMarketReceptionGeometry(b);
          const mGlow = iso(g.mWinX + g.mWinW * 0.5, g.by + g.bd + 0.02, b.baseElev + 20.0);
          drawLightHalo(ctx, mGlow.x, mGlow.y, 48, glowK * 0.44, '255, 245, 200', 0.76, 'screen');
          const rGlow = iso(g.rWinX + g.rWinW * 0.5, g.by + g.bd + 0.02, b.baseElev + 19.0);
          drawLightHalo(ctx, rGlow.x, rGlow.y, 34, glowK * 0.42, '255, 224, 152', 0.80, 'screen');
        }
      },
    });
  }

  // ==========================================================================
  // 9. LỚP ÁNH ĐÈN ĐÊM (screen / lighter ALPHA NHẸ — KHÔNG BÓNG LÀM MỜ)
  // ==========================================================================
  function renderServiceNightLights(ctx, lightPhase) {
    const glowK = getNightGlowStrength(lightPhase);
    if (glowK <= 0.02) return;

    const t = getTimeSec();
    const gentle = 0.95 + Math.sin(t * 2.5) * 0.05;

    for (const f of SERVICE_FACILITIES) {
      if (!isFacilityUnlocked(f)) continue;

      if (f.id === 'laundry') {
        const g = getLaundryGeometry(f);
        // Ánh sáng trắng-vàng ấm tỏa ra từ khung cửa kính lớn & dãy 4 máy giặt
        const winGlow = iso(g.winX + g.winW * 0.5, g.by + g.bd + 0.04, f.baseElev + 20.5);
        drawLightHalo(ctx, winGlow.x, winGlow.y, 62, glowK * 0.64 * gentle, '255, 242, 192', 0.82, 'screen');
        drawLightHalo(ctx, winGlow.x, winGlow.y, 26, glowK * 0.25, '232, 250, 246', 0.82, 'lighter');

        // Ánh sáng hắt xuống bậc thềm đứng chờ
        const porchGlow = iso(f.gx + f.w * 0.46, f.gy + 1.72, f.baseElev);
        drawLightHalo(ctx, porchGlow.x, porchGlow.y, 64, glowK * 0.34, '255, 236, 178', 0.52, 'screen');

        // Quầng sáng biển hiệu bong bóng xà phòng trên mái
        const signGlow = iso(g.bx + g.bw * 0.46, g.by + g.bd + 0.04, f.baseElev + g.wallH + 17.5);
        drawLightHalo(ctx, signGlow.x, signGlow.y, 44, glowK * 0.56, '220, 248, 252', 0.85, 'screen');
      } else if (f.id === 'market_reception') {
        const g = getMarketReceptionGeometry(f);
        // Ánh đèn sáng rực ấm áp từ cửa kính trượt Siêu Thị Mini
        const mGlow = iso(g.mWinX + g.mWinW * 0.5, g.by + g.bd + 0.04, f.baseElev + 20.5);
        drawLightHalo(ctx, mGlow.x, mGlow.y, 64, glowK * 0.68 * gentle, '255, 244, 196', 0.82, 'screen');

        // Ánh sáng lạnh dịu đặc trưng từ tủ mát nước ngọt bên trong siêu thị
        const coolGlow = iso(g.mWinX + 1.20, g.by + g.bd + 0.04, f.baseElev + 19.0);
        drawLightHalo(ctx, coolGlow.x, coolGlow.y, 26, glowK * 0.42, '202, 246, 255', 1.15, 'lighter');

        // Ánh đèn vàng mật ong ấm cúng tại Quầy Lễ Tân & Bưu Kiện
        const rGlow = iso(g.rWinX + g.rWinW * 0.5, g.by + g.bd + 0.04, f.baseElev + 19.5);
        drawLightHalo(ctx, rGlow.x, rGlow.y, 44, glowK * 0.62, '255, 224, 148', 0.85, 'screen');

        // Ánh đèn hắt xuống thềm trước cửa siêu thị & lễ tân
        const patioGlow = iso(f.gx + f.w * 0.50, f.gy + 1.76, f.baseElev);
        drawLightHalo(ctx, patioGlow.x, patioGlow.y, 74, glowK * 0.36, '255, 236, 176', 0.50, 'screen');

        // Quầng sáng 2 biển hiệu trên mái
        const mSign = iso(g.bx + 1.02, g.by + g.bd + 0.04, f.baseElev + g.wallH + 12.5);
        const rSign = iso(g.bx + 2.54, g.by + g.bd + 0.04, f.baseElev + g.wallH + 12.5);
        drawLightHalo(ctx, mSign.x, mSign.y, 38, glowK * 0.52, '255, 242, 186', 0.85, 'screen');
        drawLightHalo(ctx, rSign.x, rSign.y, 34, glowK * 0.52, '255, 224, 162', 0.85, 'screen');
      }
    }
  }

  // ==========================================================================
  // 10. PIPELINE ĐĂNG KÝ VÀO window.TownEngine & TƯƠNG TÁC THỤ ĐỘNG
  // ==========================================================================
  function collectServiceDrawables(drawables, lightPhase) {
    const t = getTimeSec();
    for (const f of SERVICE_FACILITIES) {
      if (!isFacilityUnlocked(f)) continue;
      if (f.id === 'laundry') {
        collectLaundryDrawables(f, drawables, lightPhase, t);
      } else if (f.id === 'market_reception') {
        collectMarketReceptionDrawables(f, drawables, lightPhase, t);
      }
    }
  }

  function findFacilityAtIso(gx, gy, pad = 0.06) {
    for (const f of SERVICE_FACILITIES) {
      if (gx >= f.gx - pad && gx <= f.gx + f.w + pad && gy >= f.gy - pad && gy <= f.gy + f.d + pad) {
        return f;
      }
    }
    return null;
  }

  function bindPassiveCanvasInteraction() {
    if (typeof document === 'undefined') return;
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._artFacilitiesServiceBound) return;
    canvas._artFacilitiesServiceBound = true;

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

        global.CozyBridge?.toast(`${hit.icon} ${hit.name} · ${hit.subtitle} luôn sẵn sàng phục vụ cư dân!`, 'sage');
      },
      { passive: true }
    );
  }

  let registered = false;

  function registerWithTownEngine() {
    if (registered) return true;
    const eng = global.TownEngine;
    if (!eng || typeof eng.registerDrawables !== 'function') return false;

    // Làm mới cache & tọa độ hotspot khớp chính xác isoToWorld của TownEngine
    offscreenCache.clear();
    registerFacilityHotspots();

    eng.registerDrawables(collectServiceDrawables);
    if (typeof eng.registerPostAtmosphere === 'function') {
      eng.registerPostAtmosphere(renderServiceNightLights);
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
  global.ArtFacilitiesService = {
    facilities: SERVICE_FACILITIES,
    hotspots: global.FacilityHotspots,
    refreshHotspots: registerFacilityHotspots,
    clearCache: () => offscreenCache.clear(),
    getCacheStats: () => ({
      count: offscreenCache.size,
      scale: ART.cacheScale,
      keys: Array.from(offscreenCache.keys()),
    }),
    isUnlocked: (id) => {
      const f = SERVICE_FACILITIES.find((item) => item.id === id || item.aliasIds.includes(id));
      return isFacilityUnlocked(f);
    },
    setUnlocked: (id, unlocked) => {
      const f = SERVICE_FACILITIES.find((item) => item.id === id || item.aliasIds.includes(id));
      if (!f) return;
      if (unlocked === null || typeof unlocked === 'undefined') {
        manualUnlockOverrides.delete(f.id);
      } else {
        manualUnlockOverrides.set(f.id, Boolean(unlocked));
      }
    },
    unlockAll: () => {
      for (const f of SERVICE_FACILITIES) manualUnlockOverrides.set(f.id, true);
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