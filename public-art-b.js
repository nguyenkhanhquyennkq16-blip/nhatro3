/**
 * ============================================================================
 * COZY APARTMENT — PUBLIC ART PACK B (public-art-b.js)
 * ============================================================================
 * Module mở rộng độc lập đăng ký & vẽ chi tiết 4 Công Trình Công Cộng Tiếp Theo
 * lên bản đồ 2.5D isometric của `window.TownEngine`, giữ đúng chuẩn mỹ thuật
 * Cozy 2.5D Cel-Shaded của `public-art-a.js`:
 *   1. Tòa Nhà Văn Phòng (office)        — Cao 4 tầng be-xanh nhạt thanh lịch, dãy cửa sổ kính rực sáng ban đêm
 *   2. Quán Cà Phê       (cafe)          — Mái vòm ấm cúng, dù che nắng tròn kem-hồng pastel, biển ly cà phê bốc khói
 *   3. Bến Xe Buýt       (bus_stop)      — Nhà chờ mái vòm xanh ngọc, ghế chờ, cột biển báo đặt sát mép đường nhựa
 *   4. Ga Tàu            (train_station) — Mái ngói xanh dương/cam đất, đồng hồ tròn lớn trên mặt tiền,
 *                                          đường ray ven rìa bản đồ & đoàn tàu pastel mini chạy qua lại định kỳ
 *
 * Bảo toàn 100% `camera.zoom`, thao tác kéo bản đồ và phím điều khiển ↑ ↓ ← → của building.js.
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ MỸ THUẬT COZY CEL-SHADED 2.5D (ĐỒNG BỘ 100% VỚI public-art-a.js)
  // ==========================================================================
  const ART = {
    shadow: 'rgba(62, 54, 72, 0.16)',
    outline: '#523B31',
    outlineWidth: 1.8,
    detailOutlineWidth: 1.35,
    walkwayFill: '#F4E9CC',
    walkwayBorder: '#DFCFA8',
    nightWindowFill: '#FFE699',
    nightWindowHot: '#FFF4C8',
  };

  // Thông số tuyến đường ray chạy ven rìa phía Nam bản đồ
  const RAILWAY = {
    gyCenter: 21.86,
    gxMin: -2.2,
    gxMax: 25.4,
    stationStopGx: 6.45,
    roadCrossMin: 12.70,
    roadCrossMax: 15.90,
    cycleSec: 40.0,
  };

  // ==========================================================================
  // 2. CẤU HÌNH 4 CÔNG TRÌNH CÔNG CỘNG TIẾP THEO (KHÔNG TRÙNG LẶP PACK A)
  //    Pack A chiếm: laundry(1.45..4.40), park(5.20..8.30), eatery(9.20..12.15),
  //    gym(16.35..19.40) trên dải gy: 14.42..16.60.
  //    Pack B bố trí thoáng rộng ở đại lộ Đông, mép đường nhựa & tuyến rìa Nam:
  // ==========================================================================
  const PUBLIC_BUILDINGS_B = [
    {
      id: 'bus_stop',
      name: 'Bến Xe Buýt',
      subtitle: 'Nhà Chờ Xanh Ngọc',
      icon: '🚌',
      gx: 15.96,
      gy: 17.25,
      w: 1.48,
      d: 2.15,
      reqStars: 2,
      reqSrsLv2: 10,
      walkwayConnect: { gx: 15.86, gy: 16.56, w: 1.62, d: 0.72 },
    },
    {
      id: 'cafe',
      name: 'Quán Cà Phê',
      subtitle: 'Cà Phê Mái Vòm',
      icon: '☕',
      gx: 20.15,
      gy: 14.48,
      w: 2.95,
      d: 2.08,
      reqStars: 3,
      reqSrsLv2: 18,
      walkwayConnect: { gx: 19.38, gy: 14.12, w: 3.78, d: 0.40 },
    },
    {
      id: 'office',
      name: 'Tòa Nhà Văn Phòng',
      subtitle: 'Cao Ốc Be - Xanh',
      icon: '🏢',
      gx: 18.90,
      gy: 18.85,
      w: 3.15,
      d: 2.15,
      reqStars: 4,
      reqSrsLv2: 26,
      walkwayConnect: { gx: 15.86, gy: 19.62, w: 3.08, d: 0.50 },
    },
    {
      id: 'train_station',
      name: 'Ga Tàu',
      subtitle: 'Ga Đồng Hồ Pastel',
      icon: '🚆',
      gx: 4.35,
      gy: 18.85,
      w: 4.20,
      d: 2.25,
      reqStars: 5,
      reqSrsLv2: 35,
      walkwayConnect: { gx: 6.08, gy: 16.58, w: 0.86, d: 2.32 },
    },
  ];

  // Cho phép module ngoài hoặc console bật/tắt trạng thái mở khóa mà không sửa code
  const manualUnlockOverrides = new Map();
  let hoveredBuildingId = null;

  // ==========================================================================
  // 3. KIỂM TRA ĐIỀU KIỆN MỞ KHÓA (CẤP SAO THÀNH PHỐ + SRS CẤP 2+)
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

  function isBuildingUnlocked(building) {
    if (!building) return false;
    if (manualUnlockOverrides.has(building.id)) {
      return Boolean(manualUnlockOverrides.get(building.id));
    }
    if (typeof global.PublicBuildingsEngine?.isUnlocked === 'function') {
      const ext = global.PublicBuildingsEngine.isUnlocked(building.id);
      if (typeof ext === 'boolean') return ext;
    }
    const townPub = global.TOWN_STATE?.publicBuildings?.[building.id];
    if (townPub && typeof townPub.unlocked === 'boolean') {
      return townPub.unlocked;
    }
    if (Array.isArray(global.TOWN_STATE?.unlockedPublicBuildings)) {
      if (global.TOWN_STATE.unlockedPublicBuildings.includes(building.id)) return true;
    }
    return getCityStars() >= building.reqStars && getSrsLv2Count() >= building.reqSrsLv2;
  }

  // ==========================================================================
  // 4. TIỆN ÍCH HÌNH HỌC 2.5D ISOMETRIC & NÉT VẼ COZY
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

  function easeInOutCubic(t) {
    const k = Math.max(0, Math.min(1, t));
    return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  }

  function easeOutCubic(t) {
    const k = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - k, 3);
  }

  function easeInCubic(t) {
    const k = Math.max(0, Math.min(1, t));
    return k * k * k;
  }

  function setOutline(ctx, width = ART.outlineWidth, color = ART.outline) {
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

  function drawIsoQuad(ctx, gx, gy, w, d, fill, strokeW = 0, elev = 0) {
    const p0 = iso(gx, gy, elev);
    const p1 = iso(gx + w, gy, elev);
    const p2 = iso(gx + w, gy + d, elev);
    const p3 = iso(gx, gy + d, elev);
    fillPoly(ctx, [p0, p1, p2, p3], fill, strokeW);
  }

  function drawIsoBox(ctx, gx, gy, w, d, h, colors, strokeW = ART.outlineWidth, baseElev = 0) {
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

    fillPoly(ctx, leftFace, colors.left, strokeW);
    fillPoly(ctx, rightFace, colors.right, strokeW);
    fillPoly(ctx, top, colors.top, strokeW);
  }

  // Mặt phẳng đứng song song mặt tiền phía Nam (dọc trục +gx tại gyFace)
  function drawSouthFacePanel(ctx, gx, gyFace, w, zBot, zTop, fill, strokeW = ART.detailOutlineWidth) {
    const pts = [
      iso(gx, gyFace, zTop),
      iso(gx + w, gyFace, zTop),
      iso(gx + w, gyFace, zBot),
      iso(gx, gyFace, zBot),
    ];
    fillPoly(ctx, pts, fill, strokeW);
    return pts;
  }

  // Mặt phẳng đứng song song mặt hông phía Đông (dọc trục +gy tại gxFace)
  function drawEastFacePanel(ctx, gxFace, gy, d, zBot, zTop, fill, strokeW = ART.detailOutlineWidth) {
    const pts = [
      iso(gxFace, gy + d, zTop),
      iso(gxFace, gy, zTop),
      iso(gxFace, gy, zBot),
      iso(gxFace, gy + d, zBot),
    ];
    fillPoly(ctx, pts, fill, strokeW);
    return pts;
  }

  function drawSoftShadowEllipse(ctx, x, y, rx, ry) {
    ctx.fillStyle = ART.shadow;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSoftIsoGroundShadow(ctx, gx, gy, w, d, padX = 0.22, padY = 0.22) {
    drawIsoQuad(ctx, gx + 0.14, gy + 0.14, w + padX, d + padY, ART.shadow, 0, 0);
    const c = iso(gx + w * 0.5 + 0.12, gy + d * 0.5 + 0.14, 0);
    ctx.save();
    ctx.fillStyle = 'rgba(62, 54, 72, 0.08)';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 3, (w + d) * 24, (w + d) * 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawConnectingWalkway(ctx, rect) {
    if (!rect) return;
    drawIsoQuad(ctx, rect.gx, rect.gy, rect.w, rect.d, ART.walkwayBorder, 0, 0);
    const pad = 0.07;
    if (rect.w > pad * 2 && rect.d > pad * 2) {
      drawIsoQuad(ctx, rect.gx + pad, rect.gy + pad, rect.w - pad * 2, rect.d - pad * 2, ART.walkwayFill, 0, 0);
    }
  }

  function getWarmGlowStrength(lightPhase) {
    if (!lightPhase) return 0;
    const night = Number(lightPhase.nightAlpha) || 0;
    const dusk = Number(lightPhase.duskAlpha) || 0;
    return Math.min(1, night + dusk * 0.42);
  }

  function isNightOrDuskLit(lightPhase) {
    return getWarmGlowStrength(lightPhase) > 0.22;
  }

  function drawWarmRadialGlow(ctx, x, y, radius, intensity, ryRatio = 1) {
    if (intensity <= 0.01) return;
    ctx.save();
    ctx.translate(x, y);
    if (ryRatio !== 1) ctx.scale(1, ryRatio);
    const g = ctx.createRadialGradient(0, 0, Math.max(2, radius * 0.08), 0, 0, radius);
    g.addColorStop(0, `rgba(255, 240, 174, ${(0.72 * intensity).toFixed(3)})`);
    g.addColorStop(0.42, `rgba(255, 214, 122, ${(0.34 * intensity).toFixed(3)})`);
    g.addColorStop(0.75, `rgba(255, 192, 92, ${(0.11 * intensity).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 192, 92, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Vẽ ô cửa sổ kính chia 4 ô nhỏ (2x2), phản quang ban ngày hoặc rực sáng ban đêm
  function drawMultiPaneSouthWindow(ctx, gx, gyFace, w, zBot, zTop, isLit, warmVariant = 0) {
    // Khung cửa sổ xanh-xám pastel nhẹ
    drawSouthFacePanel(ctx, gx - 0.025, gyFace, w + 0.05, zBot - 1.0, zTop + 1.0, '#7AA3BC', 1.25);

    const nightColors = ['#FFE699', '#FFF1BC', '#FFDC84'];
    const glassFill = isLit ? nightColors[warmVariant % nightColors.length] : '#C8E6F4';
    const pts = drawSouthFacePanel(ctx, gx, gyFace + 0.008, w, zBot, zTop, glassFill, 1.05);

    if (isLit) {
      // Lõi ánh sáng vàng ấm rực rỡ bên trong ô cửa
      drawSouthFacePanel(ctx, gx + w * 0.14, gyFace + 0.012, w * 0.72, zBot + (zTop - zBot) * 0.16, zTop - (zTop - zBot) * 0.16, ART.nightWindowHot, 0);
    } else {
      // Vệt phản xạ sáng chéo ban ngày
      const s1 = lerpPt(pts[0], pts[1], 0.12);
      const s2 = lerpPt(pts[0], pts[1], 0.36);
      const s3 = lerpPt(pts[3], pts[2], 0.22);
      const s4 = lerpPt(pts[3], pts[2], 0.04);
      fillPoly(ctx, [s1, s2, s3, s4], 'rgba(255, 255, 255, 0.42)', 0);
    }

    // Nan chia 4 ô kính (chữ thập mảnh)
    const midX = gx + w * 0.5;
    const midZ = (zBot + zTop) * 0.5;
    const vTop = iso(midX, gyFace + 0.015, zTop);
    const vBot = iso(midX, gyFace + 0.015, zBot);
    const hL = iso(gx, gyFace + 0.015, midZ);
    const hR = iso(gx + w, gyFace + 0.015, midZ);
    setOutline(ctx, 1.05, '#5C463C');
    ctx.beginPath();
    ctx.moveTo(vTop.x, vTop.y); ctx.lineTo(vBot.x, vBot.y);
    ctx.moveTo(hL.x, hL.y); ctx.lineTo(hR.x, hR.y);
    ctx.stroke();

    // Bậu cửa sổ trắng kem gọn bên dưới
    drawSouthFacePanel(ctx, gx - 0.035, gyFace + 0.018, w + 0.07, zBot - 2.1, zBot - 0.6, '#FFFDF8', 0.95);
  }

  function drawMultiPaneEastWindow(ctx, gxFace, gy, d, zBot, zTop, isLit, warmVariant = 0) {
    drawEastFacePanel(ctx, gxFace, gy - 0.025, d + 0.05, zBot - 1.0, zTop + 1.0, '#6B93AC', 1.2);
    const nightColors = ['#FFE28F', '#FFEEB2', '#FFD77B'];
    const glassFill = isLit ? nightColors[warmVariant % nightColors.length] : '#B4D6E8';
    const pts = drawEastFacePanel(ctx, gxFace + 0.008, gy, d, zBot, zTop, glassFill, 1.0);

    if (isLit) {
      drawEastFacePanel(ctx, gxFace + 0.012, gy + d * 0.14, d * 0.72, zBot + (zTop - zBot) * 0.18, zTop - (zTop - zBot) * 0.18, ART.nightWindowHot, 0);
    } else {
      const s1 = lerpPt(pts[0], pts[1], 0.14);
      const s2 = lerpPt(pts[0], pts[1], 0.36);
      const s3 = lerpPt(pts[3], pts[2], 0.24);
      const s4 = lerpPt(pts[3], pts[2], 0.06);
      fillPoly(ctx, [s1, s2, s3, s4], 'rgba(255, 255, 255, 0.34)', 0);
    }

    const midY = gy + d * 0.5;
    const midZ = (zBot + zTop) * 0.5;
    const vTop = iso(gxFace + 0.015, midY, zTop);
    const vBot = iso(gxFace + 0.015, midY, zBot);
    const hL = iso(gxFace + 0.015, gy + d, midZ);
    const hR = iso(gxFace + 0.015, gy, midZ);
    setOutline(ctx, 1.0, '#5C463C');
    ctx.beginPath();
    ctx.moveTo(vTop.x, vTop.y); ctx.lineTo(vBot.x, vBot.y);
    ctx.moveTo(hL.x, hL.y); ctx.lineTo(hR.x, hR.y);
    ctx.stroke();
  }

  // ==========================================================================
  // 5. CÔNG TRÌNH 1: TÒA NHÀ VĂN PHÒNG (4 TẦNG BE-XANH NHẠT, CỬA SỔ NHIỀU Ô SÁNG ĐÊM)
  // ==========================================================================
  function collectOfficeDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);
    const baseElev = 5.5;

    // 5.1 Sân đá văn phòng hiện đại + lối nối đại lộ + bóng đổ mềm dưới đất
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.30, 0.30);

        drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
          top: '#F3EFE7',
          left: '#DCD6CB',
          right: '#C5BEB2',
        }, ART.outlineWidth, 0);

        // Đường viền đá lát vuông nhẹ tạo sảnh văn phòng thanh lịch
        ctx.save();
        setOutline(ctx, 0.95, 'rgba(82, 59, 49, 0.16)');
        for (let i = 1; i <= 5; i++) {
          const ux = b.gx + (b.w * i) / 6;
          const a = iso(ux, b.gy + 0.06, baseElev);
          const c = iso(ux, b.gy + b.d - 0.06, baseElev);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
        ctx.restore();
      },
    });

    // 5.2 Thân Tòa Nhà Văn Phòng 4 tầng màu be - xanh nhạt
    const bx = b.gx + 0.14;
    const by = b.gy + 0.12;
    const bw = b.w - 0.28;
    const bd = 1.56;
    const floorH = 25;
    const numFloors = 4;
    const wallH = floorH * numFloors; // 100px

    drawables.push({
      sortKey: bx + bw * 0.56 + by + bd * 0.72,
      draw: (ctx) => {
        // Khối tháp 4 tầng màu be kem ấm 3 sắc độ sáng-trung-tối
        drawIsoBox(ctx, bx, by, bw, bd, wallH, {
          top: '#FAF5EB',
          left: '#F3EAD9',
          right: '#D9CCBA',
        }, ART.outlineWidth, baseElev);

        // Dải chân đế đá xanh xám nhạt tầng trệt
        drawSouthFacePanel(ctx, bx, by + bd, bw, baseElev, baseElev + 6.0, '#A5C7DB', 1.25);
        drawEastFacePanel(ctx, bx + bw, by, bd, baseElev, baseElev + 6.0, '#89AFC5', 1.25);

        // Các dải phào ngang xanh pastel nhạt phân tách 4 tầng thanh lịch
        for (let f = 1; f <= numFloors; f++) {
          const zBand = baseElev + f * floorH;
          const bandH = f === numFloors ? 5.0 : 4.2;
          drawSouthFacePanel(ctx, bx - 0.03, by + bd + 0.01, bw + 0.06, zBand - bandH, zBand, '#B6D8EA', 1.25);
          drawEastFacePanel(ctx, bx + bw + 0.01, by - 0.03, bd + 0.06, zBand - bandH, zBand, '#94BDD4', 1.25);
          // Viền chỉ trắng kem nổi phía trên mỗi dải xanh
          drawSouthFacePanel(ctx, bx - 0.03, by + bd + 0.015, bw + 0.06, zBand - 1.4, zBand + 0.4, '#FFFDF8', 0.9);
          drawEastFacePanel(ctx, bx + bw + 0.015, by - 0.03, bd + 0.06, zBand - 1.4, zBand + 0.4, '#ECE6DA', 0.9);
        }

        // Các cột ốp đứng xanh nhạt mảnh ở hai mép tạo nét kiến trúc cao ốc thanh lịch
        for (const px of [bx + 0.04, bx + bw - 0.16]) {
          drawSouthFacePanel(ctx, px, by + bd + 0.008, 0.12, baseElev + 6, baseElev + wallH - 4, '#C8E1EE', 0.95);
        }

        // ===== TẦNG 1 (SẢNH CHÍNH KÍNH ĐÔI + MÁI HẮT XANH PASTEL) =====
        const lobbyDoorX = bx + bw * 0.5 - 0.44;
        const lobbyDoorW = 0.88;
        // Khung sảnh kính lớn
        drawSouthFacePanel(ctx, lobbyDoorX - 0.04, by + bd + 0.012, lobbyDoorW + 0.08, baseElev, baseElev + 20.5, '#6E8EA3', 1.55);
        drawSouthFacePanel(
          ctx,
          lobbyDoorX,
          by + bd + 0.018,
          lobbyDoorW,
          baseElev + 1,
          baseElev + 19.5,
          isLit ? ART.nightWindowFill : '#CBE7F4',
          1.25
        );
        if (isLit) {
          drawSouthFacePanel(ctx, lobbyDoorX + 0.12, by + bd + 0.022, lobbyDoorW - 0.24, baseElev + 3, baseElev + 17.5, ART.nightWindowHot, 0);
        }
        // Thanh chia cửa kính đôi + tay nắm
        const midDoorTop = iso(lobbyDoorX + lobbyDoorW * 0.5, by + bd + 0.025, baseElev + 19.5);
        const midDoorBot = iso(lobbyDoorX + lobbyDoorW * 0.5, by + bd + 0.025, baseElev + 1);
        setOutline(ctx, 1.35);
        ctx.beginPath();
        ctx.moveTo(midDoorTop.x, midDoorTop.y);
        ctx.lineTo(midDoorBot.x, midDoorBot.y);
        ctx.stroke();

        // Mái che sảnh nhỏ màu xanh pastel vươn ra mặt tiền
        drawIsoBox(ctx, lobbyDoorX - 0.12, by + bd, lobbyDoorW + 0.24, 0.34, 3.6, {
          top: '#BBDCEE',
          left: '#9AC3DA',
          right: '#7FA9C2',
        }, 1.4, baseElev + 19.8);

        // 2 cửa sổ tầng trệt hai bên sảnh
        drawMultiPaneSouthWindow(ctx, bx + 0.24, by + bd + 0.01, 0.54, baseElev + 7.5, baseElev + 18.8, isLit, 0);
        drawMultiPaneSouthWindow(ctx, bx + bw - 0.78, by + bd + 0.01, 0.54, baseElev + 7.5, baseElev + 18.8, isLit, 1);

        // ===== TẦNG 2, 3, 4: DÃY CỬA SỔ KÍNH NHIỀU Ô MẶT TIỀN (3 TẦNG x 4 Ô = 12 Ô) =====
        const frontCols = 4;
        const padX = 0.24;
        const gapX = 0.14;
        const winW = (bw - padX * 2 - gapX * (frontCols - 1)) / frontCols;

        for (let f = 1; f < numFloors; f++) {
          const zBot = baseElev + f * floorH + 5.0;
          const zTop = baseElev + f * floorH + 18.6;
          for (let c = 0; c < frontCols; c++) {
            const wx = bx + padX + c * (winW + gapX);
            // Hiệu ứng cửa sổ sáng rực ban đêm với sắc độ vàng ấm tự nhiên
            const variant = (f * 3 + c) % 3;
            drawMultiPaneSouthWindow(ctx, wx, by + bd + 0.01, winW, zBot, zTop, isLit, variant);
          }
        }

        // ===== MẶT HÔNG PHÍA ĐÔNG: DÃY CỬA SỔ KÍNH 4 TẦNG x 2 Ô = 8 Ô =====
        const sideCols = 2;
        const padY = 0.24;
        const gapY = 0.18;
        const winD = (bd - padY * 2 - gapY * (sideCols - 1)) / sideCols;

        for (let f = 0; f < numFloors; f++) {
          const zBot = baseElev + f * floorH + (f === 0 ? 7.5 : 5.0);
          const zTop = baseElev + f * floorH + 18.6;
          for (let c = 0; c < sideCols; c++) {
            const wy = by + padY + c * (winD + gapY);
            drawMultiPaneEastWindow(ctx, bx + bw + 0.01, wy, winD, zBot, zTop, isLit, f + c);
          }
        }

        // ===== SÂN THƯỢNG & MÁI BẰNG GIẬT CẤP THANH LỊCH =====
        const roofZ = baseElev + wallH;
        drawIsoBox(ctx, bx - 0.08, by - 0.08, bw + 0.16, bd + 0.16, 6.0, {
          top: '#FFFDF8',
          left: '#ECE4D5',
          right: '#D4C9B8',
        }, ART.outlineWidth, roofZ);

        // Mặt sân thượng xanh đá nhạt
        drawIsoQuad(ctx, bx + 0.08, by + 0.08, bw - 0.16, bd - 0.16, '#C2D9E5', 1.2, roofZ + 6.0);

        // Khối giếng trời / phòng kỹ thuật kính trên mái (tầng áp mái mini)
        drawIsoBox(ctx, bx + 0.48, by + 0.24, 1.38, 0.86, 12.5, {
          top: '#B5D7E8',
          left: '#F2E9D8',
          right: '#D8CAB6',
        }, 1.55, roofZ + 6.0);
        drawSouthFacePanel(
          ctx,
          bx + 0.62,
          by + 1.11,
          1.10,
          roofZ + 8.5,
          roofZ + 16.0,
          isLit ? ART.nightWindowFill : '#CBE8F5',
          1.15
        );

        // Bồn cây xanh mini trang trí sân thượng
        drawIsoBox(ctx, bx + 2.02, by + 0.34, 0.56, 0.68, 4.2, {
          top: '#8DC97D',
          left: '#D6B189',
          right: '#BD966E',
        }, 1.25, roofZ + 6.0);

        // ===== BIỂN HIỆU CAO ỐC VĂN PHÒNG TRÊN ĐỈNH MÁI =====
        const signPt = iso(bx + bw * 0.50, by + bd + 0.02, roofZ + 16);
        ctx.save();
        setOutline(ctx, 1.9);
        ctx.beginPath();
        ctx.moveTo(signPt.x - 16, signPt.y + 8);
        ctx.lineTo(signPt.x - 16, signPt.y + 15);
        ctx.moveTo(signPt.x + 16, signPt.y + 8);
        ctx.lineTo(signPt.x + 16, signPt.y + 15);
        ctx.stroke();

        ctx.fillStyle = '#8DBBD6';
        roundRectPath(ctx, signPt.x - 32, signPt.y - 11.5, 64, 23, 10);
        ctx.fill();
        setOutline(ctx, ART.outlineWidth);
        ctx.stroke();

        ctx.fillStyle = isLit ? '#FFF4C8' : '#FFFDF8';
        roundRectPath(ctx, signPt.x - 29.5, signPt.y - 9, 59, 18, 7.5);
        ctx.fill();
        setOutline(ctx, 1.2);
        ctx.stroke();

        // Icon chiếc cặp tài liệu mini màu nâu caramel
        ctx.fillStyle = '#C99567';
        roundRectPath(ctx, signPt.x - 23.5, signPt.y - 4.2, 10, 8.2, 2);
        ctx.fill();
        setOutline(ctx, 1.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(signPt.x - 18.5, signPt.y - 4.5, 2.4, Math.PI, 0);
        ctx.stroke();

        ctx.fillStyle = ART.outline;
        ctx.font = '900 8.5px "Nunito", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('OFFICE', signPt.x - 10.5, signPt.y + 0.6);
        ctx.restore();

        // Hiệu ứng hover dịu
        if (hoveredBuildingId === b.id && !isLit) {
          drawIsoQuad(ctx, b.gx, b.gy, b.w, b.d, 'rgba(255, 250, 232, 0.10)', 0, baseElev);
        }
      },
    });

    // 5.3 Hai chậu cây tròn cắt tỉa gọn hai bên bậc thềm sảnh văn phòng
    for (const px of [b.gx + 0.42, b.gx + b.w - 0.42]) {
      const py = b.gy + 1.88;
      drawables.push({
        sortKey: px + py + 0.12,
        draw: (ctx) => {
          const pt = iso(px, py, baseElev);
          drawSoftShadowEllipse(ctx, pt.x + 1.2, pt.y + 2, 8.2, 3.8);
          ctx.save();
          setOutline(ctx, 1.4);
          ctx.fillStyle = '#D9D4C9';
          roundRectPath(ctx, pt.x - 6, pt.y - 8, 12, 8.5, 2.5);
          ctx.fill();
          ctx.stroke();
          // Thân gỗ nhỏ
          ctx.fillStyle = '#9C7355';
          ctx.fillRect(pt.x - 1.4, pt.y - 14, 2.8, 6.5);
          // Tán cây tròn 2 sắc độ
          ctx.fillStyle = '#6FB566';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y - 18.5, 7.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#98D489';
          ctx.beginPath();
          ctx.arc(pt.x - 2.2, pt.y - 20.5, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      });
    }
  }

  // ==========================================================================
  // 6. CÔNG TRÌNH 2: QUÁN CÀ PHÊ (MÁI VÒM ẤM CÚNG, DÙ KEM-HỒNG PASTEL, BIỂN LY CÀ PHÊ BỐC KHÓI)
  // ==========================================================================
  function collectCafeDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);
    const baseElev = 5.5;

    // 6.1 Sân lát gạch ấm áp + lối nối đại lộ Đông + bóng đổ mềm
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.24);

        drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
          top: '#F7EBDC',
          left: '#E2CEB6',
          right: '#C9B298',
        }, ART.outlineWidth, 0);

        // Hoa văn gạch caro hồng kem dịu trên sân dù cà phê
        const cols = 6;
        const rows = 4;
        const tw = b.w / cols;
        const td = b.d / rows;
        for (let ix = 0; ix < cols; ix++) {
          for (let iy = 0; iy < rows; iy++) {
            if ((ix + iy) % 2 === 0) {
              drawIsoQuad(
                ctx,
                b.gx + ix * tw + 0.03,
                b.gy + iy * td + 0.03,
                tw - 0.06,
                td - 0.06,
                'rgba(240, 207, 198, 0.36)',
                0,
                baseElev
              );
            }
          }
        }
      },
    });

    // 6.2 Khối Quán Cà Phê Mái Vòm Ấm Cúng
    const bx = b.gx + 0.10;
    const by = b.gy + 0.08;
    const bw = b.w - 0.20;
    const bd = 1.18;
    const wallH = 42;

    drawables.push({
      sortKey: bx + bw * 0.54 + by + bd * 0.72,
      draw: (ctx) => {
        // Thân quán kem latte 3 sắc độ ấm cúng
        drawIsoBox(ctx, bx, by, bw, bd, wallH, {
          top: '#FFF8EE',
          left: '#FBF1E1',
          right: '#E2D0B7',
        }, ART.outlineWidth, baseElev);

        // Chân tường ốp gỗ cà phê sữa 2 sắc độ
        drawSouthFacePanel(ctx, bx, by + bd, bw, baseElev, baseElev + 10.5, '#C89B74', 1.3);
        drawEastFacePanel(ctx, bx + bw, by, bd, baseElev, baseElev + 10.5, '#AE825D', 1.3);

        // Khung cửa kính vòm lớn nhìn vào quầy pha chế espresso
        const winX = bx + 0.18;
        const winW = 1.48;
        drawSouthFacePanel(ctx, winX - 0.04, by + bd + 0.01, winW + 0.08, baseElev + 11, baseElev + 33.5, '#8F6449', 1.55);
        const glassPts = drawSouthFacePanel(
          ctx,
          winX,
          by + bd + 0.018,
          winW,
          baseElev + 12.2,
          baseElev + 32.2,
          isLit ? ART.nightWindowFill : '#D6ECF5',
          1.25
        );

        // Chi tiết quầy bánh & máy pha cà phê bên trong cửa sổ
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(glassPts[0].x, glassPts[0].y);
        ctx.lineTo(glassPts[1].x, glassPts[1].y);
        ctx.lineTo(glassPts[2].x, glassPts[2].y);
        ctx.lineTo(glassPts[3].x, glassPts[3].y);
        ctx.closePath();
        ctx.clip();

        if (isLit) {
          drawSouthFacePanel(ctx, winX + 0.14, by + bd + 0.022, winW - 0.28, baseElev + 14.5, baseElev + 30.0, ART.nightWindowHot, 0);
        }
        // Quầy gỗ nhỏ + máy pha espresso bạc + 2 đèn thả trần ấm áp
        drawSouthFacePanel(ctx, winX + 0.04, by + bd + 0.024, winW - 0.08, baseElev + 12.2, baseElev + 17.5, isLit ? '#CFA06F' : '#B58962', 0.9);
        const espPt = iso(winX + 0.42, by + bd + 0.028, baseElev + 20.5);
        ctx.fillStyle = '#D9DEE4';
        setOutline(ctx, 1.0);
        roundRectPath(ctx, espPt.x - 5, espPt.y - 4.5, 10, 8, 2);
        ctx.fill();
        ctx.stroke();

        // Tủ bánh ngọt pastel nhỏ bên phải quầy
        const cakePt = iso(winX + 1.05, by + bd + 0.028, baseElev + 20.0);
        ctx.fillStyle = '#F7B8C8';
        ctx.beginPath();
        ctx.arc(cakePt.x - 3, cakePt.y + 1, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F7DC91';
        ctx.beginPath();
        ctx.arc(cakePt.x + 2.5, cakePt.y + 1.5, 2.4, 0, Math.PI * 2);
        ctx.fill();

        // 2 bóng đèn thả vàng ấm bên trong quán
        for (const lx of [winX + 0.44, winX + 1.04]) {
          const topL = iso(lx, by + bd + 0.025, baseElev + 32.2);
          const bulbL = iso(lx, by + bd + 0.025, baseElev + 26.5);
          setOutline(ctx, 1.05);
          ctx.beginPath();
          ctx.moveTo(topL.x, topL.y);
          ctx.lineTo(bulbL.x, bulbL.y);
          ctx.stroke();
          ctx.fillStyle = isLit ? '#FFF8D4' : '#F6E7C8';
          ctx.beginPath();
          ctx.arc(bulbL.x, bulbL.y + 1.4, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        if (!isLit) {
          const s1 = lerpPt(glassPts[0], glassPts[1], 0.14);
          const s2 = lerpPt(glassPts[0], glassPts[1], 0.30);
          const s3 = lerpPt(glassPts[3], glassPts[2], 0.18);
          const s4 = lerpPt(glassPts[3], glassPts[2], 0.04);
          fillPoly(ctx, [s1, s2, s3, s4], 'rgba(255, 255, 255, 0.38)', 0);
        }
        ctx.restore();
        fillPoly(ctx, glassPts, null, 1.35);

        // Bệ cửa sổ gỗ + chậu hoa hồng pastel nhỏ
        drawIsoBox(ctx, winX - 0.05, by + bd, winW + 0.10, 0.14, 2.8, {
          top: '#E8C194',
          left: '#CE9F71',
          right: '#B3855A',
        }, 1.2, baseElev + 9.5);

        // Cửa gỗ kính vòm bên phải mặt tiền
        const doorX = bx + 1.88;
        const doorW = 0.68;
        drawSouthFacePanel(ctx, doorX, by + bd + 0.01, doorW, baseElev, baseElev + 32.5, '#9F7150', 1.55);
        drawSouthFacePanel(
          ctx,
          doorX + 0.09,
          by + bd + 0.02,
          doorW - 0.18,
          baseElev + 13.5,
          baseElev + 30.0,
          isLit ? ART.nightWindowFill : '#CDE7F2',
          1.2
        );
        const knobPt = iso(doorX + 0.14, by + bd + 0.025, baseElev + 12.5);
        ctx.fillStyle = '#F7DA8C';
        setOutline(ctx, 1.05);
        ctx.beginPath();
        ctx.arc(knobPt.x, knobPt.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cửa sổ hông phía Đông hình ô vuông ấm áp
        drawEastFacePanel(ctx, bx + bw + 0.01, by + 0.24, 0.68, baseElev + 14.5, baseElev + 29.5, '#8F6449', 1.4);
        drawEastFacePanel(
          ctx,
          bx + bw + 0.02,
          by + 0.30,
          0.56,
          baseElev + 16,
          baseElev + 28,
          isLit ? ART.nightWindowFill : '#C8E3EE',
          1.15
        );

        // ===== MÁI VÒM ẤM CÚNG (COZY ARCHED / BARREL-DOME ROOF) =====
        const roofBaseZ = baseElev + wallH;
        const ov = 0.14;
        const archH = 22;
        const segs = 12;

        // 1) Dải mái vòm cong 3 sắc độ (vẽ từng dải mượt từ sau ra trước)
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

          // 3 sắc độ pastel hồng đất - caramel mềm theo độ cong ánh sáng mái vòm
          let stripCol = '#E8A59C';
          if (u0 < 0.30) stripCol = '#C97B74';       // mặt sau bóng râm
          else if (u0 < 0.62) stripCol = '#F2BCB2';  // đỉnh vòm đón nắng
          else stripCol = '#E3978E';                 // mặt trước ấm áp

          const p0 = iso(xL, gy0, z0);
          const p1 = iso(xR, gy0, z0);
          const p2 = iso(xR, gy1, z1);
          const p3 = iso(xL, gy1, z1);
          fillPoly(ctx, [p0, p1, p2, p3], stripCol, 0);
        }

        // Gân nổi mảnh dọc theo mái vòm (5 đường cong tạo chất cel-shaded tinh tế)
        ctx.save();
        ctx.strokeStyle = 'rgba(138, 69, 64, 0.32)';
        ctx.lineWidth = 1.25;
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

        // Đường viền sống mái vòm ngoài cùng (#523B31 dày 1.8px)
        const leftArchPts = [];
        const rightArchPts = [];
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const gy = lerp(y0, y1, u);
          const z = roofBaseZ + Math.sin(u * Math.PI) * archH;
          leftArchPts.push(iso(xL, gy, z));
          rightArchPts.push(iso(xR, gy, z));
        }
        // Đầu hồi vòm bên phải (mặt Đông kem sáng)
        const eastArchBase = [iso(xR, y1, roofBaseZ), iso(xR, y0, roofBaseZ)];
        fillPoly(ctx, [...rightArchPts, ...eastArchBase], '#FAF1E2', ART.outlineWidth);
        // Ô cửa sổ bán nguyệt xinh xắn trên đầu hồi mái vòm
        const semiC = iso(xR + 0.01, (y0 + y1) * 0.5, roofBaseZ + 5.5);
        ctx.save();
        ctx.translate(semiC.x, semiC.y);
        ctx.transform(1, -0.45, 0, 1, 0, 0);
        ctx.fillStyle = isLit ? ART.nightWindowFill : '#C8E6F2';
        setOutline(ctx, 1.3);
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Nét viền ngoài bao mái vòm trước & đỉnh
        ctx.save();
        setOutline(ctx, ART.outlineWidth);
        ctx.beginPath();
        ctx.moveTo(leftArchPts[0].x, leftArchPts[0].y);
        for (const p of leftArchPts) ctx.lineTo(p.x, p.y);
        ctx.lineTo(rightArchPts[segs].x, rightArchPts[segs].y);
        ctx.stroke();
        // Đỉnh vòm sáng nét nhẹ
        const ridgeL = iso(xL, (y0 + y1) * 0.5, roofBaseZ + archH);
        const ridgeR = iso(xR, (y0 + y1) * 0.5, roofBaseZ + archH);
        setOutline(ctx, 1.2, 'rgba(255, 248, 240, 0.55)');
        ctx.beginPath();
        ctx.moveTo(ridgeL.x, ridgeL.y + 1.2);
        ctx.lineTo(ridgeR.x, ridgeR.y + 1.2);
        ctx.stroke();
        ctx.restore();

        // Diềm mái lượn sóng pastel kem phía trước quán + dây đèn vàng ấm nhỏ
        const eavePts = [];
        const scallops = 7;
        for (let i = 0; i < scallops; i++) {
          const pA = iso(lerp(xL, xR, i / scallops), y1, roofBaseZ);
          const pB = iso(lerp(xL, xR, (i + 1) / scallops), y1, roofBaseZ);
          const pMid = lerpPt(pA, pB, 0.5);
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.lineTo(pB.x, pB.y + 3.2);
          ctx.quadraticCurveTo(pMid.x, pMid.y + 7.5, pA.x, pA.y + 3.2);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? '#FFF9EE' : '#F7C2CC';
          ctx.fill();
          setOutline(ctx, 1.3);
          ctx.stroke();
          eavePts.push(pMid);
        }
        // Dây đèn hạt đậu nhỏ dọc diềm mái
        if (isLit) {
          for (const ep of eavePts) {
            ctx.fillStyle = '#FFF3B5';
            ctx.beginPath();
            ctx.arc(ep.x, ep.y + 6.5, 2.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // ===== BIỂN HIỆU LY CÀ PHÊ BỐC KHÓI NHẸ TRÊN ĐỈNH MÁI VÒM =====
        const signPt = iso(bx + bw * 0.48, by + bd + 0.04, roofBaseZ + archH + 10);
        ctx.save();
        // Hai chân đỡ gỗ gắn mái vòm
        setOutline(ctx, 2.0);
        ctx.beginPath();
        ctx.moveTo(signPt.x - 10, signPt.y + 12);
        ctx.lineTo(signPt.x - 10, signPt.y + 20);
        ctx.moveTo(signPt.x + 10, signPt.y + 12);
        ctx.lineTo(signPt.x + 10, signPt.y + 20);
        ctx.stroke();

        // Viền gỗ tròn + mặt biển kem sáng (sáng vàng ban đêm)
        ctx.fillStyle = '#C7926A';
        ctx.beginPath();
        ctx.arc(signPt.x, signPt.y, 19.5, 0, Math.PI * 2);
        ctx.fill();
        setOutline(ctx, ART.outlineWidth);
        ctx.stroke();

        ctx.fillStyle = isLit ? '#FFF2BE' : '#FFFDF8';
        ctx.beginPath();
        ctx.arc(signPt.x, signPt.y, 16.5, 0, Math.PI * 2);
        ctx.fill();
        setOutline(ctx, 1.25);
        ctx.stroke();

        // Vẽ chiếc ly cà phê pastel & đĩa lót bên trong biển hiệu
        const cx = signPt.x;
        const cy = signPt.y + 3.5;

        // Đĩa lót sứ
        ctx.fillStyle = '#F6C6D0';
        setOutline(ctx, 1.2);
        ctx.beginPath();
        ctx.ellipse(cx, cy + 5.6, 10.5, 3.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Quai ly bên phải
        ctx.strokeStyle = '#E89AAB';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(cx + 7.2, cy + 0.2, 3.6, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();
        setOutline(ctx, 1.2);
        ctx.beginPath();
        ctx.arc(cx + 7.2, cy + 0.2, 4.4, -Math.PI * 0.48, Math.PI * 0.48);
        ctx.stroke();

        // Thân ly cà phê pastel hồng-kem 2 sắc độ
        ctx.beginPath();
        ctx.moveTo(cx - 7.8, cy - 4.2);
        ctx.lineTo(cx + 7.8, cy - 4.2);
        ctx.quadraticCurveTo(cx + 7.2, cy + 5.6, cx, cy + 5.6);
        ctx.quadraticCurveTo(cx - 7.2, cy + 5.6, cx - 7.8, cy - 4.2);
        ctx.closePath();
        ctx.fillStyle = '#F5B5C4';
        ctx.fill();
        // Bóng đậm phía phải ly
        ctx.fillStyle = '#DF93A6';
        ctx.beginPath();
        ctx.moveTo(cx + 1.5, cy - 4.0);
        ctx.lineTo(cx + 7.6, cy - 4.0);
        ctx.quadraticCurveTo(cx + 7.0, cy + 5.2, cx + 1.0, cy + 5.4);
        ctx.closePath();
        ctx.fill();
        // Viền lại thân ly
        ctx.beginPath();
        ctx.moveTo(cx - 7.8, cy - 4.2);
        ctx.lineTo(cx + 7.8, cy - 4.2);
        ctx.quadraticCurveTo(cx + 7.2, cy + 5.6, cx, cy + 5.6);
        ctx.quadraticCurveTo(cx - 7.2, cy + 5.6, cx - 7.8, cy - 4.2);
        ctx.closePath();
        setOutline(ctx, 1.3);
        ctx.stroke();

        // Mặt cà phê nâu ấm bên trong miệng ly
        ctx.fillStyle = '#8C5B3E';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 4.2, 7.6, 2.3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Bọt latte hình trái tim kem nhỏ
        ctx.fillStyle = '#FFF6E5';
        ctx.beginPath();
        ctx.ellipse(cx - 0.8, cy - 4.2, 3.2, 1.1, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3 làn khói cà phê ấm bốc lên nhẹ nhàng & động
        ctx.strokeStyle = isLit ? '#FFFDF8' : 'rgba(176, 122, 96, 0.78)';
        ctx.lineWidth = 1.35;
        ctx.lineCap = 'round';
        for (let s = -1; s <= 1; s++) {
          const sx = cx + s * 4.2;
          const wave = Math.sin(t * 2.9 + s * 1.3) * 1.7;
          ctx.beginPath();
          ctx.moveTo(sx, cy - 7.8);
          ctx.quadraticCurveTo(sx + wave, cy - 11.8, sx - wave * 0.7, cy - 15.8);
          ctx.stroke();
        }
        ctx.restore();
      },
    });

    // 6.3 Hai bộ Bàn Cà Phê + Dù Che Nắng Tròn Màu Kem - Hồng Pastel trước sân quán
    const umbrellaSets = [
      { gx: b.gx + 0.82, gy: b.gy + 1.66, phase: 0 },
      { gx: b.gx + 2.08, gy: b.gy + 1.66, phase: 1.4 },
    ];
    for (const u of umbrellaSets) {
      drawables.push({
        sortKey: u.gx + u.gy + 0.16,
        draw: (ctx) => drawPastelCafeUmbrellaSet(ctx, u.gx, u.gy, baseElev, t + u.phase, isLit),
      });
    }
  }

  function drawPastelCafeUmbrellaSet(ctx, gx, gy, elev, t, isLit) {
    const pt = iso(gx, gy, elev);

    // Bóng đổ mềm rộng của dù che nắng & bàn ghế
    drawSoftShadowEllipse(ctx, pt.x + 4, pt.y + 3, 22, 10.5);

    ctx.save();
    // 2 ghế bistro nhỏ hai bên bàn
    for (const dx of [-13.5, 13.5]) {
      setOutline(ctx, 1.25);
      ctx.strokeStyle = '#7D5A44';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pt.x + dx - 2.5, pt.y - 5.5);
      ctx.lineTo(pt.x + dx - 3.0, pt.y + 1);
      ctx.moveTo(pt.x + dx + 2.5, pt.y - 5.5);
      ctx.lineTo(pt.x + dx + 3.0, pt.y + 1);
      ctx.stroke();

      setOutline(ctx, 1.3);
      ctx.fillStyle = '#F6C2CE';
      ctx.beginPath();
      ctx.ellipse(pt.x + dx, pt.y - 6.2, 5.2, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tựa lưng cong mảnh
      ctx.beginPath();
      ctx.arc(pt.x + dx + (dx < 0 ? -3.6 : 3.6), pt.y - 10.5, 4.2, 0.2 * Math.PI, 0.8 * Math.PI, dx > 0);
      ctx.stroke();
    }

    // Chân bàn tròn bistro + mặt bàn kem trắng
    setOutline(ctx, 1.45);
    ctx.strokeStyle = '#7A5B47';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y - 11);
    ctx.lineTo(pt.x, pt.y + 2);
    ctx.moveTo(pt.x - 5.5, pt.y + 2);
    ctx.lineTo(pt.x + 5.5, pt.y + 2);
    ctx.stroke();

    setOutline(ctx, 1.45);
    ctx.fillStyle = '#EADAC2';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 10.2, 10.8, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFBF2';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 11.8, 10.5, 5.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 2 tách cà phê mini trên mặt bàn
    for (const [cx, cy] of [[-4.2, -12.4], [4.0, -11.6]]) {
      ctx.fillStyle = '#FFFDF8';
      setOutline(ctx, 0.95);
      ctx.beginPath();
      ctx.ellipse(pt.x + cx, pt.y + cy, 2.3, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8A5B3E';
      ctx.beginPath();
      ctx.ellipse(pt.x + cx, pt.y + cy - 0.5, 1.5, 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Trụ dù gỗ vươn lên từ tâm bàn
    const sway = Math.sin(t * 1.4) * 0.65;
    setOutline(ctx, 1.4);
    ctx.fillStyle = '#B88961';
    ctx.fillRect(pt.x - 1.5, pt.y - 35, 3.0, 24);
    ctx.strokeRect(pt.x - 1.5, pt.y - 35, 3.0, 24);

    // ===== TÁN DÙ CHE NẮNG TRÒN MÀU KEM - HỒNG PASTEL (8 MÚI XEN KẼ) =====
    const ux = pt.x + sway;
    const uy = pt.y - 33;
    const rx = 21.5;
    const ry = 10.6;
    const apexY = uy - 10.5;

    // Bóng hắt nhẹ dưới gầm tán dù (ấm vàng nếu trời tối)
    ctx.fillStyle = isLit ? 'rgba(255, 224, 146, 0.55)' : 'rgba(130, 88, 96, 0.28)';
    ctx.beginPath();
    ctx.ellipse(ux, uy + 1.2, rx * 0.92, ry * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vẽ 8 múi dù xen kẽ Kem (#FFF8EC / #F1E5D2) và Hồng Pastel (#F7B5C6 / #E294A8)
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

      const isPink = i % 2 === 0;
      const isShaded = Math.cos(aMid) > 0.25 && Math.sin(aMid) > -0.2;
      const col = isPink
        ? (isShaded ? '#E294A8' : '#F7B5C6')
        : (isShaded ? '#EFE3CE' : '#FFF9EE');

      ctx.beginPath();
      ctx.moveTo(ux, apexY);
      ctx.lineTo(x0, y0);
      ctx.quadraticCurveTo(xM, yM + 2.2, x1, y1);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      setOutline(ctx, 1.3);
      ctx.stroke();
    }

    // Chóp tròn gỗ kem trên đỉnh dù
    ctx.fillStyle = '#E8BE92';
    setOutline(ctx, 1.45);
    ctx.beginPath();
    ctx.arc(ux, apexY - 1.2, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ==========================================================================
  // 7. CÔNG TRÌNH 3: BẾN XE BUÝT (NHÀ CHỜ MÁI VÒM XANH NGỌC, GHẾ CHỜ, CỘT BIỂN BÁO SÁT MÉP ĐƯỜNG NHỰA)
  // ==========================================================================
  function collectBusStopDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);
    const baseElev = 4.2;

    // 7.1 Vịnh đỗ xe buýt sát mép đường nhựa + vạch kẻ trắng "BUS" + nền vỉa hè nhà chờ
    drawables.push({
      sortKey: b.gx + b.gy - 0.42,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);

        // Dải mép đường nhựa vịnh dừng xe buýt ôm sát cạnh Tây (gx: 15.22..15.96)
        const roadX = b.gx - 0.74;
        const roadW = 0.74;
        drawIsoQuad(ctx, roadX, b.gy - 0.14, roadW, b.d + 0.28, '#8E929B', 0, 0);
        drawIsoQuad(ctx, roadX + 0.04, b.gy - 0.10, roadW - 0.06, b.d + 0.20, '#9A9EA7', 0, 0);

        // Vạch kẻ vịnh dừng xe buýt màu vàng-kem nét đứt trên mặt đường nhựa
        ctx.save();
        const kA = iso(roadX + 0.08, b.gy + 0.08, 0.2);
        const kB = iso(roadX + 0.08, b.gy + b.d - 0.08, 0.2);
        ctx.strokeStyle = '#FCE6A4';
        ctx.lineWidth = 2.0;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(kA.x, kA.y);
        ctx.lineTo(kB.x, kB.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Chữ "BUS" sơn mờ gọn trên mặt đường nhựa sát lề
        const busMark = iso(roadX + 0.40, b.gy + b.d * 0.50, 0.2);
        ctx.translate(busMark.x, busMark.y);
        ctx.transform(0.86, 0.44, -0.86, 0.44, 0, 0);
        ctx.fillStyle = 'rgba(255, 251, 240, 0.78)';
        ctx.font = '900 10px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BUS', 0, 0);
        ctx.restore();

        // Bóng đổ mềm dưới thềm nhà chờ
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.18, 0.18);

        // Nền vỉa hè lát đá sáng bo vát mép đường nhựa (3 sắc độ)
        drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
          top: '#F2EEE5',
          left: '#D9D2C6',
          right: '#C4BCB0',
        }, ART.outlineWidth, 0);

        // Dải gạch nổi dẫn hướng vàng pastel sát mép vỉa hè đón khách
        drawIsoQuad(ctx, b.gx + 0.06, b.gy + 0.14, 0.16, b.d - 0.28, '#F4DC8E', 0.9, baseElev + 0.1);
      },
    });

    // 7.2 Nhà chờ mái vòm màu xanh ngọc + kính chắn gió + ghế chờ bên trong
    const sx = b.gx + 0.36;
    const sy = b.gy + 0.26;
    const sw = 0.92;
    const sd = 1.48;
    const postH = 34;

    drawables.push({
      sortKey: sx + sw * 0.55 + sy + sd * 0.65,
      draw: (ctx) => {
        // Vách kính hậu phía Đông (giúp nhà chờ có chiều sâu, có tấm bản đồ tuyến xe buýt)
        drawEastFacePanel(ctx, sx + sw, sy + 0.06, sd - 0.12, baseElev + 3, baseElev + postH - 2, '#62B3A9', 1.5);
        const glassPts = drawEastFacePanel(
          ctx,
          sx + sw - 0.01,
          sy + 0.12,
          sd - 0.24,
          baseElev + 4.5,
          baseElev + postH - 3.5,
          isLit ? 'rgba(255, 238, 176, 0.85)' : 'rgba(216, 245, 242, 0.82)',
          1.2
        );

        // Tấm bản đồ tuyến xe buýt pastel dán trên vách kính
        drawEastFacePanel(ctx, sx + sw - 0.02, sy + 0.38, 0.58, baseElev + 13, baseElev + 26, '#FFFDF8', 1.15);
        const mapTop = iso(sx + sw - 0.025, sy + 0.44, baseElev + 23.5);
        const mapMid = iso(sx + sw - 0.025, sy + 0.68, baseElev + 19.5);
        const mapBot = iso(sx + sw - 0.025, sy + 0.90, baseElev + 16.0);
        ctx.save();
        ctx.strokeStyle = '#56B8AD';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(mapTop.x, mapTop.y);
        ctx.lineTo(mapMid.x, mapMid.y);
        ctx.lineTo(mapBot.x, mapBot.y);
        ctx.stroke();
        for (const mp of [mapTop, mapMid, mapBot]) {
          ctx.fillStyle = '#F28F9C';
          ctx.beginPath();
          ctx.arc(mp.x, mp.y, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Ghế chờ gỗ-xanh ngọc bên trong nhà chờ (đặt sát vách kính, hướng mặt ra đường)
        const benchX = sx + 0.42;
        const benchY = sy + 0.24;
        const benchW = 0.36;
        const benchD = 1.00;
        drawIsoQuad(ctx, benchX + 0.05, benchY + 0.06, benchW, benchD, ART.shadow, 0, baseElev);
        // Chân ghế xanh ngọc đậm
        const legC = { top: '#5AAFA5', left: '#4B9990', right: '#3E827B' };
        drawIsoBox(ctx, benchX + 0.04, benchY + 0.06, benchW - 0.08, 0.12, 6.2, legC, 1.2, baseElev);
        drawIsoBox(ctx, benchX + 0.04, benchY + benchD - 0.18, benchW - 0.08, 0.12, 6.2, legC, 1.2, baseElev);
        // Mặt ghế nan gỗ sáng 3 sắc độ
        drawIsoBox(ctx, benchX, benchY, benchW, benchD, 3.6, {
          top: '#EBC498',
          left: '#D2A476',
          right: '#B5885E',
        }, 1.5, baseElev + 6.0);
        // Tựa lưng ghế chờ
        drawIsoBox(ctx, benchX + benchW - 0.10, benchY, 0.10, benchD, 8.2, {
          top: '#F2CFA4',
          left: '#D9AC7E',
          right: '#BC8F64',
        }, 1.35, baseElev + 9.4);

        // 4 trụ đỡ mái nhà chờ màu trắng kem viền nâu
        const posts = [
          [sx, sy],
          [sx + sw, sy],
          [sx, sy + sd],
          [sx + sw, sy + sd],
        ];
        for (const [px, py] of posts) {
          const pBot = iso(px, py, baseElev);
          const pTop = iso(px, py, baseElev + postH);
          ctx.save();
          ctx.strokeStyle = ART.outline;
          ctx.lineWidth = 5.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pBot.x, pBot.y);
          ctx.lineTo(pTop.x, pTop.y);
          ctx.stroke();

          ctx.strokeStyle = '#E8F7F4';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(pBot.x, pBot.y);
          ctx.lineTo(pTop.x, pTop.y);
          ctx.stroke();
          ctx.restore();
        }

        // Vách kính chắn gió bên hông phía Nam (trong suốt nhẹ)
        drawSouthFacePanel(
          ctx,
          sx + 0.06,
          sy + sd,
          sw - 0.12,
          baseElev + 5.5,
          baseElev + postH - 4,
          isLit ? 'rgba(255, 236, 175, 0.42)' : 'rgba(202, 238, 240, 0.45)',
          1.25
        );

        // ===== MÁI VÒM NHÀ CHỜ MÀU XANH NGỌC (TURQUOISE ARCHED CANOPY) =====
        const archZ = baseElev + postH;
        const archH = 12.5;
        const x0 = sx - 0.16;
        const x1 = sx + sw + 0.12;
        const y0 = sy - 0.12;
        const y1 = sy + sd + 0.12;
        const segs = 10;

        // Vẽ các dải mái cong vòm dọc trục X (vòm ôm từ mép đường sang vách hậu)
        for (let i = 0; i < segs; i++) {
          const u0 = i / segs;
          const u1 = (i + 1) / segs;
          const gx0 = lerp(x0, x1, u0);
          const gx1 = lerp(x0, x1, u1);
          const z0 = archZ + Math.sin(u0 * Math.PI) * archH;
          const z1 = archZ + Math.sin(u1 * Math.PI) * archH;

          // 3 sắc độ xanh ngọc tươi mát cel-shaded
          let col = '#6DC9BE';
          if (u0 < 0.35) col = '#95E3D8';      // sườn đón sáng phía đường
          else if (u0 < 0.68) col = '#71CFC4'; // giữa vòm xanh ngọc chuẩn
          else col = '#53B0A5';                // sườn bóng râm phía sau

          const p0 = iso(gx0, y0, z0);
          const p1 = iso(gx1, y0, z1);
          const p2 = iso(gx1, y1, z1);
          const p3 = iso(gx0, y1, z0);
          fillPoly(ctx, [p0, p1, p2, p3], col, 0);
        }

        // 3 sườn cung vòm nổi phía trên mái xanh ngọc
        ctx.save();
        setOutline(ctx, 1.3, 'rgba(62, 118, 112, 0.55)');
        for (const frac of [0.28, 0.50, 0.72]) {
          const gyRib = lerp(y0, y1, frac);
          ctx.beginPath();
          for (let i = 0; i <= segs; i++) {
            const u = i / segs;
            const p = iso(lerp(x0, x1, u), gyRib, archZ + Math.sin(u * Math.PI) * archH);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Mặt cung vòm phía Nam (có dải viền kem & chữ BUS STOP gọn)
        const southArch = [];
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          southArch.push(iso(lerp(x0, x1, u), y1, archZ + Math.sin(u * Math.PI) * archH));
        }
        const northArch = [];
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          northArch.push(iso(lerp(x0, x1, u), y0, archZ + Math.sin(u * Math.PI) * archH));
        }

        // Viền bao ngoài sắc nét 1.8px cho mái vòm xanh ngọc
        ctx.save();
        setOutline(ctx, ART.outlineWidth);
        ctx.beginPath();
        ctx.moveTo(southArch[0].x, southArch[0].y);
        for (const p of southArch) ctx.lineTo(p.x, p.y);
        ctx.lineTo(northArch[segs].x, northArch[segs].y);
        for (let i = segs; i >= 0; i--) ctx.lineTo(northArch[i].x, northArch[i].y);
        ctx.closePath();
        ctx.stroke();

        // Thanh đèn LED hắt sáng gắn dưới gầm mái vòm
        if (isLit) {
          const lampA = iso((x0 + x1) * 0.5, y0 + 0.25, archZ + archH - 2.5);
          const lampB = iso((x0 + x1) * 0.5, y1 - 0.25, archZ + archH - 2.5);
          ctx.strokeStyle = '#FFF5C2';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(lampA.x, lampA.y);
          ctx.lineTo(lampB.x, lampB.y);
          ctx.stroke();
        }
        ctx.restore();
      },
    });

    // 7.3 Cột Biển Báo Xe Buýt đặt sát mép đường nhựa (góc Tây-Nam)
    const poleGx = b.gx + 0.16;
    const poleGy = b.gy + 1.92;
    drawables.push({
      sortKey: poleGx + poleGy + 0.25,
      draw: (ctx) => drawBusStopSignPole(ctx, poleGx, poleGy, baseElev, isLit, t),
    });
  }

  function drawBusStopSignPole(ctx, gx, gy, elev, isLit, t) {
    const pt = iso(gx, gy, elev);
    drawSoftShadowEllipse(ctx, pt.x + 1.5, pt.y + 2, 7.5, 3.6);

    ctx.save();
    // Chân đế kim loại xanh ngọc
    setOutline(ctx, 1.45);
    ctx.fillStyle = '#5EB9AF';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 0.5, 5.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Thân cột thẳng mảnh
    ctx.fillStyle = '#F7F3EA';
    ctx.fillRect(pt.x - 1.8, pt.y - 44, 3.6, 43);
    ctx.strokeRect(pt.x - 1.8, pt.y - 44, 3.6, 43);

    // Hộp lịch trình xe buýt mini gắn giữa cột
    ctx.fillStyle = isLit ? '#FFF2BE' : '#FFFDF8';
    roundRectPath(ctx, pt.x - 5.2, pt.y - 25, 10.4, 11, 2.5);
    ctx.fill();
    setOutline(ctx, 1.25);
    ctx.stroke();
    ctx.fillStyle = '#6DC7BC';
    ctx.fillRect(pt.x - 3.6, pt.y - 23.2, 7.2, 2.2);
    ctx.fillStyle = '#9E8C82';
    ctx.fillRect(pt.x - 3.4, pt.y - 19.5, 6.8, 1.2);
    ctx.fillRect(pt.x - 3.4, pt.y - 17.2, 5.0, 1.2);

    // Biển tròn xe buýt trên đỉnh cột (màu xanh ngọc - kem, vẽ icon chiếc xe buýt mini)
    const sy = pt.y - 47;
    ctx.fillStyle = '#5BB8AD';
    setOutline(ctx, ART.outlineWidth);
    ctx.beginPath();
    ctx.arc(pt.x, sy, 11.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isLit ? '#FFF4C8' : '#FFFDF8';
    setOutline(ctx, 1.2);
    ctx.beginPath();
    ctx.arc(pt.x, sy, 8.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Icon xe buýt nhỏ bên trong biển tròn
    ctx.fillStyle = '#4AA399';
    roundRectPath(ctx, pt.x - 5.2, sy - 4.4, 10.4, 7.6, 2.2);
    ctx.fill();
    ctx.fillStyle = '#D7F3F7';
    ctx.fillRect(pt.x - 4.0, sy - 3.2, 8.0, 3.2);
    // 2 đèn xe buýt & 2 bánh xe nhỏ
    ctx.fillStyle = '#FCE186';
    ctx.fillRect(pt.x - 4.0, sy + 1.0, 1.8, 1.3);
    ctx.fillRect(pt.x + 2.2, sy + 1.0, 1.8, 1.3);
    ctx.fillStyle = ART.outline;
    ctx.fillRect(pt.x - 4.2, sy + 3.0, 2.2, 1.6);
    ctx.fillRect(pt.x + 2.0, sy + 3.0, 2.2, 1.6);

    // Chóp đèn báo tín hiệu nhỏ trên đỉnh biển (nhấp nháy ấm ban đêm)
    const pulse = 0.7 + Math.sin(t * 3.0) * 0.3;
    ctx.fillStyle = isLit ? `rgba(255, 232, 138, ${pulse.toFixed(2)})` : '#F7C97E';
    setOutline(ctx, 1.15);
    ctx.beginPath();
    ctx.arc(pt.x, sy - 13.0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ==========================================================================
  // 8. CÔNG TRÌNH 4: GA TÀU + ĐƯỜNG RAY VEN RÌA BẢN ĐỒ + ĐOÀN TÀU PASTEL MINI
  // ==========================================================================

  // Tính vị trí, hướng di chuyển & trạng thái dừng của đoàn tàu pastel mini theo chu kỳ
  function computeTrainState(t) {
    const cycle = RAILWAY.cycleSec;
    const phase = ((t % cycle) + cycle) % cycle;
    const minGx = RAILWAY.gxMin - 1.4;
    const maxGx = RAILWAY.gxMax + 1.4;
    const stopGx = RAILWAY.stationStopGx;

    let gx = minGx;
    let dir = 1; // +1: Tây -> Đông, -1: Đông -> Tây
    let speed = 0;
    let atStation = false;

    if (phase < 9.0) {
      // Vào ga từ phía Tây, giảm tốc êm ái
      const u = phase / 9.0;
      gx = lerp(minGx, stopGx, easeOutCubic(u));
      dir = 1;
      speed = 1 - u;
    } else if (phase < 12.2) {
      // Dừng đón khách tại sân ga
      gx = stopGx;
      dir = 1;
      speed = 0;
      atStation = true;
    } else if (phase < 19.8) {
      // Rời ga tăng tốc êm ái về rìa Đông
      const u = (phase - 12.2) / 7.6;
      gx = lerp(stopGx, maxGx, easeInCubic(u));
      dir = 1;
      speed = u;
    } else if (phase < 21.0) {
      // Nghỉ chuyển hướng ngoài rìa Đông
      gx = maxGx;
      dir = -1;
      speed = 0;
    } else if (phase < 29.0) {
      // Quay đầu chạy từ rìa Đông vào ga
      const u = (phase - 21.0) / 8.0;
      gx = lerp(maxGx, stopGx, easeOutCubic(u));
      dir = -1;
      speed = 1 - u;
    } else if (phase < 32.2) {
      // Dừng đón khách chiều về tại sân ga
      gx = stopGx;
      dir = -1;
      speed = 0;
      atStation = true;
    } else if (phase < 39.0) {
      // Rời ga chạy êm ra rìa Tây
      const u = (phase - 32.2) / 6.8;
      gx = lerp(stopGx, minGx, easeInCubic(u));
      dir = -1;
      speed = u;
    } else {
      // Nghỉ chuyển hướng ngoài rìa Tây
      gx = minGx;
      dir = 1;
      speed = 0;
    }

    // Mờ dần mượt mà khi tàu tiến ra/vào hai đầu mép bản đồ
    let alpha = 1;
    if (gx < RAILWAY.gxMin + 1.0) {
      alpha = Math.max(0, (gx - (RAILWAY.gxMin - 0.8)) / 1.8);
    } else if (gx > RAILWAY.gxMax - 1.0) {
      alpha = Math.max(0, ((RAILWAY.gxMax + 0.8) - gx) / 1.8);
    }

    const nearCrossing = Math.abs(gx - (RAILWAY.roadCrossMin + RAILWAY.roadCrossMax) * 0.5) < 4.4;
    return { gx, dir, speed, atStation, alpha, nearCrossing };
  }

  function collectTrainStationDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);
    const baseElev = 6.0;
    const trainState = computeTrainState(t);

    // 8.1 Đường ray ven rìa bản đồ (đá dăm + tà vẹt gỗ + 2 ray thép + điểm giao cắt đường bộ)
    drawables.push({
      sortKey: RAILWAY.gxMin + RAILWAY.gyCenter - 2.0,
      draw: (ctx) => drawEdgeRailwayTracks(ctx, isLit, t, trainState),
    });

    // 8.2 Sân ga lát đá + vạch vàng an toàn + lối đi nối công viên/đại lộ
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx - 0.20, b.gy, b.w + 0.40, b.d + 0.25, 0.22, 0.20);

        // Sân ga chính nâng cao 6px đón tàu (3 sắc độ đá sáng)
        drawIsoBox(ctx, b.gx - 0.24, b.gy, b.w + 0.48, b.d + 0.28, baseElev, {
          top: '#EFEAE0',
          left: '#D6CFC3',
          right: '#BFB8AC',
        }, ART.outlineWidth, 0);

        // Vạch an toàn màu vàng kem dọc mép sân ga sát đường ray
        drawIsoQuad(ctx, b.gx - 0.16, b.gy + b.d + 0.06, b.w + 0.32, 0.15, '#F5D87B', 0.9, baseElev + 0.15);

        // Đường kẻ phiến đá sân ga
        ctx.save();
        setOutline(ctx, 0.9, 'rgba(82, 59, 49, 0.18)');
        for (let i = 1; i <= 7; i++) {
          const ux = b.gx - 0.24 + ((b.w + 0.48) * i) / 8;
          const a = iso(ux, b.gy + 0.05, baseElev);
          const c = iso(ux, b.gy + b.d + 0.22, baseElev);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
        ctx.restore();
      },
    });

    // 8.3 Khối Nhà Ga Mái Ngói Xanh Dương / Cam Đất + Đồng Hồ Tròn Lớn Mặt Tiền
    const bx = b.gx + 0.18;
    const by = b.gy + 0.12;
    const bw = b.w - 0.36; // 3.84
    const bd = 1.48;
    const wallH = 46;

    drawables.push({
      sortKey: bx + bw * 0.52 + by + bd * 0.72,
      draw: (ctx) => {
        // Thân nhà ga tường kem đá ấm 3 sắc độ
        drawIsoBox(ctx, bx, by, bw, bd, wallH, {
          top: '#FAF4E7',
          left: '#F4EBDA',
          right: '#DCD0BC',
        }, ART.outlineWidth, baseElev);

        // Chân tường ốp gạch cam đất ấm áp
        drawSouthFacePanel(ctx, bx, by + bd, bw, baseElev, baseElev + 9.5, '#D89674', 1.3);
        drawEastFacePanel(ctx, bx + bw, by, bd, baseElev, baseElev + 9.5, '#BE7E5E', 1.3);

        // Viền gạch góc cam đất trang trí 2 bên mặt tiền
        for (const qx of [bx + 0.02, bx + bw - 0.18]) {
          for (let q = 0; q < 4; q++) {
            drawSouthFacePanel(
              ctx,
              qx,
              by + bd + 0.01,
              0.16,
              baseElev + 11 + q * 8.2,
              baseElev + 16.5 + q * 8.2,
              '#E5A888',
              0.95
            );
          }
        }

        // ===== CỔNG VÒM LỚN CHÍNH GIỮA + 2 DÃY CỬA SỔ VÉ HAI BÊN =====
        const archX = bx + bw * 0.5 - 0.56;
        const archW = 1.12;
        // Khung cổng đá kem nổi
        drawSouthFacePanel(ctx, archX - 0.08, by + bd + 0.01, archW + 0.16, baseElev, baseElev + 32, '#FFFDF7', 1.5);
        // Khoang cửa chính sáng ấm
        drawSouthFacePanel(
          ctx,
          archX,
          by + bd + 0.018,
          archW,
          baseElev,
          baseElev + 29,
          isLit ? ART.nightWindowFill : '#8A6751',
          1.35
        );
        // Cửa kính đôi bên trong sảnh ga
        drawSouthFacePanel(
          ctx,
          archX + 0.12,
          by + bd + 0.024,
          archW - 0.24,
          baseElev + 3,
          baseElev + 26.5,
          isLit ? ART.nightWindowHot : '#C9E5F2',
          1.2
        );
        const midA = iso(archX + archW * 0.5, by + bd + 0.03, baseElev + 26.5);
        const midB = iso(archX + archW * 0.5, by + bd + 0.03, baseElev + 3);
        setOutline(ctx, 1.25);
        ctx.beginPath();
        ctx.moveTo(midA.x, midA.y);
        ctx.lineTo(midB.x, midB.y);
        ctx.stroke();

        // 4 cửa sổ bán vé hai bên cổng chính (2 trái, 2 phải)
        const sideWins = [bx + 0.26, bx + 0.78, bx + bw - 1.22, bx + bw - 0.70];
        for (let i = 0; i < sideWins.length; i++) {
          drawMultiPaneSouthWindow(ctx, sideWins[i], by + bd + 0.012, 0.40, baseElev + 12.5, baseElev + 28.5, isLit, i);
        }

        // Cửa sổ hông phía Đông nhà ga
        drawMultiPaneEastWindow(ctx, bx + bw + 0.012, by + 0.34, 0.78, baseElev + 13.5, baseElev + 29.5, isLit, 1);

        // Mái hiên chờ tàu màu cam đất vươn nhẹ ra sân ga phía trước hai bên cổng
        const canZTop = baseElev + 34;
        const canZFront = baseElev + 28;
        const canD = 0.44;
        for (const [cx0, cw] of [[bx + 0.04, 1.28], [bx + bw - 1.32, 1.28]]) {
          const pTL = iso(cx0, by + bd, canZTop);
          const pTR = iso(cx0 + cw, by + bd, canZTop);
          const pFR = iso(cx0 + cw, by + bd + canD, canZFront);
          const pFL = iso(cx0, by + bd + canD, canZFront);
          fillPoly(ctx, [pTL, pTR, pFR, pFL], '#E39069', 1.45);
          // Dải gạch ngói cam đất đậm phía mép mái hiên
          const edgeL = lerpPt(pTL, pFL, 0.72);
          const edgeR = lerpPt(pTR, pFR, 0.72);
          fillPoly(ctx, [edgeL, edgeR, pFR, pFL], '#CC7750', 1.15);
          // 2 trụ chống mái hiên mảnh
          for (const px of [cx0 + 0.14, cx0 + cw - 0.14]) {
            const topP = iso(px, by + bd + canD - 0.04, canZFront);
            const botP = iso(px, by + bd + canD - 0.04, baseElev);
            setOutline(ctx, 2.2);
            ctx.beginPath();
            ctx.moveTo(topP.x, topP.y);
            ctx.lineTo(botP.x, botP.y);
            ctx.stroke();
          }
        }

        // ===== MÁI NGÓI XANH DƯƠNG & CAM ĐẤT (DUAL-TONE COZY TILED ROOF) =====
        const roofZ = baseElev + wallH;
        const ov = 0.16;
        const peakZ = roofZ + 25;
        const ridgeY = by + bd * 0.48;

        const rL = iso(bx - ov, ridgeY, peakZ);
        const rR = iso(bx + bw + ov, ridgeY, peakZ);
        const eBL = iso(bx - ov, by - ov, roofZ - 1);
        const eBR = iso(bx + bw + ov, by - ov, roofZ - 1);
        const eFL = iso(bx - ov, by + bd + ov, roofZ - 1);
        const eFR = iso(bx + bw + ov, by + bd + ov, roofZ - 1);

        // Mặt mái sau ngói xanh dương đậm (bóng)
        fillPoly(ctx, [rL, rR, eBR, eBL], '#5480AA', ART.outlineWidth);
        // Mặt mái trước ngói xanh dương pastel tươi sáng
        fillPoly(ctx, [rL, rR, eFR, eFL], '#74A4CE', ART.outlineWidth);

        // Dải ngói cam đất ấm áp chạy viền dọc sống mái & chân mái tạo phối màu xanh dương / cam đất nổi bật
        const bandTopFL = lerpPt(rL, eFL, 0.78);
        const bandTopFR = lerpPt(rR, eFR, 0.78);
        fillPoly(ctx, [bandTopFL, bandTopFR, eFR, eFL], '#E18D65', 1.35);

        const capFL = lerpPt(rL, eFL, 0.16);
        const capFR = lerpPt(rR, eFR, 0.16);
        fillPoly(ctx, [rL, rR, capFR, capFL], '#E69A74', 1.25);

        // Đường gân hàng ngói đều đặn trên mặt mái trước
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 86, 118, 0.28)';
        ctx.lineWidth = 1.2;
        for (let i = 1; i <= 7; i++) {
          const k = i / 8;
          const a = lerpPt(rL, rR, k);
          const c = lerpPt(eFL, eFR, k);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
        for (const rowK of [0.36, 0.56]) {
          const a = lerpPt(rL, eFL, rowK);
          const c = lerpPt(rR, eFR, rowK);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
        ctx.restore();

        // Đầu hồi tam giác phía Đông màu kem ấm viền cam đất
        fillPoly(ctx, [rR, eBR, eFR], '#FAF2E3', ART.outlineWidth);
        // Chóp sống nóc ngói cam đất dày dặn
        setOutline(ctx, 2.4, '#C8724B');
        ctx.beginPath();
        ctx.moveTo(rL.x, rL.y);
        ctx.lineTo(rR.x, rR.y);
        ctx.stroke();
        setOutline(ctx, ART.outlineWidth);
        ctx.beginPath();
        ctx.moveTo(rL.x, rL.y);
        ctx.lineTo(rR.x, rR.y);
        ctx.stroke();

        // ===== THÁP GABLE & ĐỒNG HỒ TRÒN LỚN TRÊN MẶT TIỀN NHÀ GA =====
        const midGx = bx + bw * 0.5;
        const gHalfW = 0.72;
        const gableY = by + bd + 0.08;
        const gableBaseZ = roofZ - 6;
        const gablePeakZ = peakZ + 12;

        // Mặt tam giác gable mặt tiền (kem sáng + viền mái cam đất nổi bật)
        const gBL = iso(midGx - gHalfW, gableY, gableBaseZ);
        const gBR = iso(midGx + gHalfW, gableY, gableBaseZ);
        const gTop = iso(midGx, gableY, gablePeakZ);
        const gBackTop = iso(midGx, ridgeY, gablePeakZ - 4);
        const gBackR = iso(midGx + gHalfW, ridgeY + 0.12, gableBaseZ + 4);

        // Mái phụ của tháp đồng hồ màu cam đất
        fillPoly(ctx, [gTop, gBackTop, gBackR, gBR], '#D98058', ART.outlineWidth);
        // Mặt tiền tháp đồng hồ màu kem ấm
        fillPoly(ctx, [gBL, gBR, gTop], '#FFFBF0', ART.outlineWidth);

        // Viền mái chữ A dày màu cam đất ôm lấy mặt đồng hồ
        ctx.save();
        ctx.strokeStyle = '#E49068';
        ctx.lineWidth = 4.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(gBL.x - 4, gBL.y + 1);
        ctx.lineTo(gTop.x, gTop.y - 2);
        ctx.lineTo(gBR.x + 4, gBR.y + 1);
        ctx.stroke();
        setOutline(ctx, ART.outlineWidth);
        ctx.beginPath();
        ctx.moveTo(gBL.x - 4, gBL.y + 1);
        ctx.lineTo(gTop.x, gTop.y - 2);
        ctx.lineTo(gBR.x + 4, gBR.y + 1);
        ctx.stroke();
        ctx.restore();

        // ĐỒNG HỒ TRÒN LỚN TRÊN MẶT TIỀN (r = 16.5px, kim đồng hồ chạy thực)
        const clockPt = iso(midGx, gableY + 0.03, gableBaseZ + 18.5);
        const clockR = 16.5;

        ctx.save();
        // Bóng viền nhẹ dưới đồng hồ
        drawSoftShadowEllipse(ctx, clockPt.x + 1.5, clockPt.y + 2.5, clockR + 1, clockR);

        // Vành ngoài màu cam đất / đồng ấm 2 sắc độ
        ctx.fillStyle = '#DE8A62';
        setOutline(ctx, ART.outlineWidth);
        ctx.beginPath();
        ctx.arc(clockPt.x, clockPt.y, clockR + 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Mặt đồng hồ sáng (vàng kem ấm áp khi trời tối)
        ctx.fillStyle = isLit ? '#FFF4C4' : '#FFFDF8';
        setOutline(ctx, 1.35);
        ctx.beginPath();
        ctx.arc(clockPt.x, clockPt.y, clockR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 12 vạch giờ sắc nét (vạch 12, 3, 6, 9 đậm hơn)
        for (let h = 0; h < 12; h++) {
          const ang = (h / 12) * Math.PI * 2 - Math.PI * 0.5;
          const isMajor = h % 3 === 0;
          const rIn = clockR - (isMajor ? 4.8 : 3.0);
          const rOut = clockR - 1.5;
          ctx.strokeStyle = isMajor ? ART.outline : 'rgba(82, 59, 49, 0.58)';
          ctx.lineWidth = isMajor ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.moveTo(clockPt.x + Math.cos(ang) * rIn, clockPt.y + Math.sin(ang) * rIn);
          ctx.lineTo(clockPt.x + Math.cos(ang) * rOut, clockPt.y + Math.sin(ang) * rOut);
          ctx.stroke();
        }

        // Kim giờ & kim phút chạy theo giờ thực tế
        const now = new Date();
        const mins = now.getMinutes() + now.getSeconds() / 60;
        const hrs = (now.getHours() % 12) + mins / 60;
        const minAng = (mins / 60) * Math.PI * 2 - Math.PI * 0.5;
        const hrAng = (hrs / 12) * Math.PI * 2 - Math.PI * 0.5;

        // Kim giờ
        setOutline(ctx, 2.3);
        ctx.beginPath();
        ctx.moveTo(clockPt.x, clockPt.y);
        ctx.lineTo(clockPt.x + Math.cos(hrAng) * (clockR * 0.50), clockPt.y + Math.sin(hrAng) * (clockR * 0.50));
        ctx.stroke();

        // Kim phút
        setOutline(ctx, 1.6);
        ctx.beginPath();
        ctx.moveTo(clockPt.x, clockPt.y);
        ctx.lineTo(clockPt.x + Math.cos(minAng) * (clockR * 0.72), clockPt.y + Math.sin(minAng) * (clockR * 0.72));
        ctx.stroke();

        // Chốt tâm đồng hồ vàng đồng
        ctx.fillStyle = '#E4986A';
        setOutline(ctx, 1.1);
        ctx.beginPath();
        ctx.arc(clockPt.x, clockPt.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Biển tên "GA TÀU" bo tròn treo ngay dưới mặt đồng hồ phía trên cổng vòm
        const namePt = iso(midGx, gableY + 0.03, baseElev + 33.5);
        ctx.save();
        ctx.fillStyle = '#6A9AC4';
        roundRectPath(ctx, namePt.x - 25, namePt.y - 7.5, 50, 15, 7);
        ctx.fill();
        setOutline(ctx, 1.5);
        ctx.stroke();
        ctx.fillStyle = '#FFFDF8';
        ctx.font = '900 8.5px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GA TÀU', namePt.x, namePt.y + 0.5);
        ctx.restore();
      },
    });

    // 8.4 Hai cột đèn sân ga cổ điển phát sáng ấm áp ban đêm
    for (const lx of [b.gx + 0.22, b.gx + b.w - 0.22]) {
      const ly = b.gy + b.d + 0.02;
      drawables.push({
        sortKey: lx + ly + 0.14,
        draw: (ctx) => drawStationLampPost(ctx, lx, ly, baseElev, isLit),
      });
    }

    // 8.5 Hai cột chắn / đèn tín hiệu giao cắt đường ray & đại lộ dọc
    for (const [cx, cy] of [
      [RAILWAY.roadCrossMin - 0.18, RAILWAY.gyCenter - 0.58],
      [RAILWAY.roadCrossMax + 0.18, RAILWAY.gyCenter + 0.58],
    ]) {
      drawables.push({
        sortKey: cx + cy + 0.18,
        draw: (ctx) => drawRailCrossingSignal(ctx, cx, cy, t, trainState.nearCrossing, isLit),
      });
    }

    // 8.6 ĐOÀN TÀU PASTEL MINI TỰ ĐỘNG CHẠY QUA LẠI ĐỊNH KỲ TRÊN ĐƯỜNG RAY
    if (trainState.alpha > 0.01) {
      drawables.push({
        sortKey: trainState.gx + RAILWAY.gyCenter + 0.45,
        draw: (ctx) => drawPastelMiniTrain(ctx, trainState, t, isLit),
      });
    }
  }

  function drawEdgeRailwayTracks(ctx, isLit, t, trainState) {
    const gyC = RAILWAY.gyCenter;
    const gxStart = RAILWAY.gxMin;
    const gxEnd = RAILWAY.gxMax;
    const span = gxEnd - gxStart;

    // 1) Nền đá dăm (ballast) chạy dọc rìa Nam bản đồ (2 sắc độ mềm)
    drawIsoQuad(ctx, gxStart, gyC - 0.54, span, 1.08, 'rgba(62, 54, 72, 0.12)', 0, 0);
    drawIsoQuad(ctx, gxStart, gyC - 0.48, span, 0.96, '#D4CCC0', 1.15, 0.5);
    drawIsoQuad(ctx, gxStart, gyC - 0.38, span, 0.76, '#E2DBD0', 0, 0.6);

    // 2) Tà vẹt gỗ xếp đều tăm tắp dọc theo đường ray
    const sleeperStep = 0.46;
    for (let gx = gxStart + 0.20; gx <= gxEnd - 0.20; gx += sleeperStep) {
      drawIsoQuad(ctx, gx - 0.08, gyC - 0.34, 0.16, 0.68, '#A98362', 0.9, 1.0);
    }

    // 3) Sàn gỗ giao cắt đường bộ (tại trục đường dọc gx: 12.70..15.90)
    drawIsoQuad(
      ctx,
      RAILWAY.roadCrossMin,
      gyC - 0.44,
      RAILWAY.roadCrossMax - RAILWAY.roadCrossMin,
      0.88,
      '#C8BAAB',
      1.2,
      1.2
    );

    // 4) Hai thanh ray thép song song với ánh kim sáng phía trên
    for (const dy of [-0.21, 0.21]) {
      const pA = iso(gxStart, gyC + dy, 2.2);
      const pB = iso(gxEnd, gyC + dy, 2.2);
      ctx.save();
      ctx.strokeStyle = ART.outline;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();

      ctx.strokeStyle = '#C7D3DE';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y - 0.4);
      ctx.lineTo(pB.x, pB.y - 0.4);
      ctx.stroke();
      ctx.restore();
    }

    // 5) Hai cột mốc / đèn báo đầu ray ở hai mép bản đồ
    for (const ex of [gxStart + 0.35, gxEnd - 0.35]) {
      const ep = iso(ex, gyC - 0.46, 1.0);
      ctx.save();
      setOutline(ctx, 1.3);
      ctx.fillStyle = '#D98664';
      ctx.fillRect(ep.x - 2, ep.y - 12, 4, 12);
      ctx.strokeRect(ep.x - 2, ep.y - 12, 4, 12);
      ctx.fillStyle = isLit ? '#FFE699' : '#FFFDF8';
      ctx.beginPath();
      ctx.arc(ep.x, ep.y - 13.5, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawStationLampPost(ctx, gx, gy, elev, isLit) {
    const pt = iso(gx, gy, elev);
    drawSoftShadowEllipse(ctx, pt.x + 1.5, pt.y + 1.8, 6.5, 3.2);

    ctx.save();
    setOutline(ctx, 1.45);
    ctx.fillStyle = '#5C748C';
    ctx.fillRect(pt.x - 1.8, pt.y - 26, 3.6, 26);
    ctx.strokeRect(pt.x - 1.8, pt.y - 26, 3.6, 26);

    // Chụp đèn cầu cổ điển phát sáng vàng ấm ban đêm
    ctx.fillStyle = isLit ? '#FFE796' : '#FAF6EB';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 29.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mũ chụp đèn xanh dương đậm
    ctx.fillStyle = '#537BA3';
    ctx.beginPath();
    ctx.moveTo(pt.x - 6.8, pt.y - 32.5);
    ctx.lineTo(pt.x, pt.y - 37.5);
    ctx.lineTo(pt.x + 6.8, pt.y - 32.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawRailCrossingSignal(ctx, gx, gy, t, isWarning, isLit) {
    const pt = iso(gx, gy, 0.8);
    drawSoftShadowEllipse(ctx, pt.x + 1, pt.y + 1.8, 6, 3);

    ctx.save();
    setOutline(ctx, 1.35);
    // Cột sọc kem - cam đất
    ctx.fillStyle = '#FFF9EE';
    ctx.fillRect(pt.x - 2.0, pt.y - 26, 4.0, 26);
    ctx.strokeRect(pt.x - 2.0, pt.y - 26, 4.0, 26);
    ctx.fillStyle = '#E48966';
    ctx.fillRect(pt.x - 1.8, pt.y - 22, 3.6, 4.5);
    ctx.fillRect(pt.x - 1.8, pt.y - 12, 3.6, 4.5);

    // Biển chữ X giao cắt nhỏ
    setOutline(ctx, 2.2, '#FFFDF8');
    ctx.beginPath();
    ctx.moveTo(pt.x - 6, pt.y - 31); ctx.lineTo(pt.x + 6, pt.y - 23);
    ctx.moveTo(pt.x + 6, pt.y - 31); ctx.lineTo(pt.x - 6, pt.y - 23);
    ctx.stroke();
    setOutline(ctx, 1.15);
    ctx.beginPath();
    ctx.moveTo(pt.x - 6, pt.y - 31); ctx.lineTo(pt.x + 6, pt.y - 23);
    ctx.moveTo(pt.x + 6, pt.y - 31); ctx.lineTo(pt.x - 6, pt.y - 23);
    ctx.stroke();

    // 2 đèn tín hiệu nhấp nháy luân phiên khi đoàn tàu tiến lại gần
    const blink = Math.floor(t * 4.5) % 2 === 0;
    const leftOn = isWarning ? blink : isLit;
    const rightOn = isWarning ? !blink : isLit;
    for (const [dx, on] of [[-4.2, leftOn], [4.2, rightOn]]) {
      ctx.fillStyle = on ? (isWarning ? '#FF8787' : '#FFE394') : '#8C7A72';
      setOutline(ctx, 1.1);
      ctx.beginPath();
      ctx.arc(pt.x + dx, pt.y - 34.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Vẽ 1 toa tàu pastel 2.5D isometric với bánh xe, cửa sổ sáng đêm, sọc pastel & đầu máy
  function drawTrainCarriage(ctx, carGx, gyC, carLen, carW, palette, isFrontHead, isRearHead, isLit, t, speed) {
    const x0 = carGx - carLen * 0.5;
    const y0 = gyC - carW * 0.5;
    const railZ = 2.6;
    const bob = speed > 0.03 ? Math.sin(t * 16 + carGx * 2) * 0.55 : 0;
    const bodyBaseZ = railZ + 4.0 + bob;
    const bodyH = 19.5;

    // 1) Bóng đổ mềm dưới gầm toa tàu
    drawIsoQuad(ctx, x0 + 0.08, y0 + 0.14, carLen, carW + 0.14, ART.shadow, 0, 1.0);

    // 2) Khung gầm & 2 cặp bánh xe sắt
    drawIsoBox(ctx, x0 + 0.12, y0 + 0.05, carLen - 0.24, carW - 0.10, 3.6, {
      top: '#6B7280',
      left: '#5B6270',
      right: '#4A505C',
    }, 1.35, railZ + 0.6);

    for (const wxFrac of [0.22, 0.78]) {
      const wp = iso(x0 + carLen * wxFrac, y0 + carW + 0.02, railZ + 2.4);
      ctx.fillStyle = '#523B31';
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D7C6B3';
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3) Thân toa tàu pastel 3 sắc độ + viền nâu 1.8px
    drawIsoBox(ctx, x0, y0, carLen, carW, bodyH, {
      top: palette.roof,
      left: palette.bodyLeft,
      right: palette.bodyRight,
    }, ART.outlineWidth, bodyBaseZ);

    // Phần thân trên màu kem sáng tạo kiểu tàu điện pastel hai tông màu
    drawSouthFacePanel(ctx, x0, y0 + carW + 0.006, carLen, bodyBaseZ + 8.5, bodyBaseZ + bodyH - 1.5, '#FFFDF8', 1.15);
    drawEastFacePanel(ctx, x0 + carLen + 0.006, y0, carW, bodyBaseZ + 8.5, bodyBaseZ + bodyH - 1.5, '#EFE7D8', 1.15);

    // Dải sọc ngang màu nhấn chạy dọc hông toa
    drawSouthFacePanel(ctx, x0, y0 + carW + 0.01, carLen, bodyBaseZ + 6.4, bodyBaseZ + 9.2, palette.stripe, 1.05);
    drawEastFacePanel(ctx, x0 + carLen + 0.01, y0, carW, bodyBaseZ + 6.4, bodyBaseZ + 9.2, palette.stripeDark, 1.05);

    // Nóc mái cong mềm nổi nhẹ phía trên toa tàu
    drawIsoBox(ctx, x0 + 0.08, y0 + 0.06, carLen - 0.16, carW - 0.12, 3.8, {
      top: palette.roofTop,
      left: palette.roof,
      right: palette.roofDark,
    }, 1.45, bodyBaseZ + bodyH);

    // 4) Dãy 3 cửa sổ tròn góc nhìn dọc hông toa tàu (sáng vàng ấm ban đêm)
    const winCount = 3;
    const pad = 0.16;
    const gap = 0.10;
    const ww = (carLen - pad * 2 - gap * (winCount - 1)) / winCount;
    for (let i = 0; i < winCount; i++) {
      const wx = x0 + pad + i * (ww + gap);
      drawSouthFacePanel(
        ctx,
        wx,
        y0 + carW + 0.016,
        ww,
        bodyBaseZ + 10.6,
        bodyBaseZ + 17.2,
        isLit ? ART.nightWindowFill : '#BFE2F0',
        1.15
      );
      if (isLit) {
        drawSouthFacePanel(ctx, wx + 0.05, y0 + carW + 0.02, ww - 0.10, bodyBaseZ + 11.8, bodyBaseZ + 16.0, ART.nightWindowHot, 0);
      }
    }

    // 5) Cửa kính buồng lái mặt trước phía Đông + đèn pha sáng vàng
    if (isFrontHead) {
      drawEastFacePanel(
        ctx,
        x0 + carLen + 0.016,
        y0 + 0.10,
        carW - 0.20,
        bodyBaseZ + 10.4,
        bodyBaseZ + 17.2,
        isLit ? ART.nightWindowFill : '#B8DEF0',
        1.25
      );
      // Đèn pha tròn vàng ấm ở mũi toa
      const headPt = iso(x0 + carLen + 0.03, gyC, bodyBaseZ + 5.2);
      ctx.fillStyle = isLit ? '#FFF5B8' : '#FCE59A';
      setOutline(ctx, 1.15);
      ctx.beginPath();
      ctx.arc(headPt.x, headPt.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 6) Ống khói mini dễ thương trên đầu tàu & làn khói bông trắng bay nhẹ
    if (isFrontHead || isRearHead) {
      const chimGx = isFrontHead ? x0 + carLen - 0.34 : x0 + 0.34;
      drawIsoBox(ctx, chimGx - 0.11, gyC - 0.11, 0.22, 0.22, 6.2, {
        top: '#523B31',
        left: '#E48E6A',
        right: '#C97553',
      }, 1.25, bodyBaseZ + bodyH + 3.6);

      const puffPt = iso(chimGx, gyC, bodyBaseZ + bodyH + 11);
      for (let p = 0; p < 3; p++) {
        const cyc = (t * 0.9 + p * 0.33) % 1;
        const driftX = (isFrontHead ? -1 : 1) * cyc * 14;
        ctx.save();
        ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.65;
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.arc(puffPt.x + driftX, puffPt.y - cyc * 16, 2.6 + cyc * 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawPastelMiniTrain(ctx, trainState, t, isLit) {
    const gyC = RAILWAY.gyCenter;
    const carLen = 1.62;
    const carW = 0.68;
    const spacing = 1.82;

    // 3 toa pastel hài hòa (Tây -> Giữa -> Đông) — luôn vẽ theo thứ tự gx tăng dần để chuẩn painter's algorithm 2.5D
    const cars = [
      {
        gx: trainState.gx - spacing,
        isFrontHead: false,
        isRearHead: trainState.dir < 0,
        palette: {
          bodyLeft: '#B5DAF0',
          bodyRight: '#96C2DD',
          roofTop: '#9EC8E4',
          roof: '#81B1D1',
          roofDark: '#6A98B8',
          stripe: '#F29A9A',
          stripeDark: '#D87E7E',
        },
      },
      {
        gx: trainState.gx,
        isFrontHead: false,
        isRearHead: false,
        palette: {
          bodyLeft: '#FCE7A2',
          bodyRight: '#E5CD84',
          roofTop: '#F7D782',
          roof: '#E8C268',
          roofDark: '#CFA850',
          stripe: '#F2A7B8',
          stripeDark: '#D98D9F',
        },
      },
      {
        gx: trainState.gx + spacing,
        isFrontHead: true,
        isRearHead: false,
        palette: {
          bodyLeft: '#B7E6D5',
          bodyRight: '#96CCB9',
          roofTop: '#98D4BF',
          roof: '#7BBCA6',
          roofDark: '#63A38E',
          stripe: '#F29A9A',
          stripeDark: '#D87E7E',
        },
      },
    ];

    ctx.save();
    ctx.globalAlpha = trainState.alpha;

    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      // Khớp nối giữa các toa tàu
      if (i > 0) {
        const prev = cars[i - 1];
        const cA = iso(prev.gx + carLen * 0.5, gyC, 8.5);
        const cB = iso(car.gx - carLen * 0.5, gyC, 8.5);
        setOutline(ctx, 3.0);
        ctx.beginPath();
        ctx.moveTo(cA.x, cA.y);
        ctx.lineTo(cB.x, cB.y);
        ctx.stroke();
      }
      drawTrainCarriage(
        ctx,
        car.gx,
        gyC,
        carLen,
        carW,
        car.palette,
        car.isFrontHead,
        car.isRearHead,
        isLit,
        t,
        trainState.speed
      );
    }

    ctx.restore();
  }

  // ==========================================================================
  // 9. CÔNG TRÌNH CHƯA MỞ KHÓA (BÃI ĐẤT RÀO GỖ THẤP + HUY HIỆU ĐIỀU KIỆN MỞ)
  // ==========================================================================
  function drawLowWoodenFenceSegment(ctx, gx1, gy1, gx2, gy2) {
    const a = iso(gx1, gy1, 0);
    const b = iso(gx2, gy2, 0);
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    const len = Math.hypot(b.x - a.x, b.y - a.y);

    drawSoftShadowEllipse(ctx, midX + 2, midY + 2.6, Math.max(10, len * 0.48), 5.2);

    ctx.save();
    for (const [topOff, botOff, fill] of [
      [14.5, 10.2, '#DFB68A'],
      [8.2, 4.2, '#C79B6E'],
    ]) {
      fillPoly(
        ctx,
        [
          { x: a.x, y: a.y - topOff },
          { x: b.x, y: b.y - topOff },
          { x: b.x, y: b.y - botOff },
          { x: a.x, y: a.y - botOff },
        ],
        fill,
        1.45
      );
    }

    const posts = Math.max(2, Math.round(Math.hypot(gx2 - gx1, gy2 - gy1) * 1.45) + 1);
    for (let i = 0; i < posts; i++) {
      const k = i / (posts - 1);
      const px = a.x + (b.x - a.x) * k;
      const py = a.y + (b.y - a.y) * k;
      ctx.fillStyle = '#B88C61';
      roundRectPath(ctx, px - 2.6, py - 18, 5.2, 18.5, 2);
      ctx.fill();
      setOutline(ctx, ART.outlineWidth);
      ctx.stroke();
      ctx.fillStyle = '#EAC69B';
      ctx.beginPath();
      ctx.ellipse(px, py - 17.5, 2.5, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function collectLockedPublicDrawables(b, drawables, t) {
    // 9.1 Bãi đất cỏ gọn + bóng đổ mềm + lối nối vỉa hè
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.16, 0.16);

        drawIsoQuad(ctx, b.gx, b.gy, b.w, b.d, '#B6D58D', 1.4, 0);
        drawIsoQuad(ctx, b.gx + 0.10, b.gy + 0.10, b.w - 0.20, b.d - 0.20, '#CBE4A4', 0, 0);
        if (b.w > 0.8 && b.d > 0.8) {
          drawIsoQuad(ctx, b.gx + 0.28, b.gy + 0.26, b.w - 0.56, b.d - 0.52, '#D7ECB5', 0, 0);
        }

        // Cụm cỏ mềm trang trí bãi đất
        ctx.save();
        ctx.strokeStyle = '#89B467';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        const tufts = [
          [b.w * 0.24, b.d * 0.26],
          [b.w * 0.76, b.d * 0.28],
          [b.w * 0.28, b.d * 0.76],
          [b.w * 0.74, b.d * 0.74],
        ];
        for (const [ox, oy] of tufts) {
          const tp = iso(b.gx + ox, b.gy + oy, 0);
          ctx.beginPath();
          ctx.moveTo(tp.x - 3, tp.y); ctx.lineTo(tp.x - 4.5, tp.y - 3.6);
          ctx.moveTo(tp.x, tp.y); ctx.lineTo(tp.x, tp.y - 4.5);
          ctx.moveTo(tp.x + 3, tp.y); ctx.lineTo(tp.x + 4.2, tp.y - 3.4);
          ctx.stroke();
        }
        ctx.restore();
      },
    });

    // 9.2 Hàng rào gỗ thấp quây gọn 4 cạnh
    const pad = 0.10;
    const x1 = b.gx + pad;
    const x2 = b.gx + b.w - pad;
    const y1 = b.gy + pad;
    const y2 = b.gy + b.d - pad;
    const midX = (x1 + x2) * 0.5;
    const gateHalf = Math.min(0.42, (x2 - x1) * 0.24);

    drawables.push({
      sortKey: x1 + y1 + 0.1,
      draw: (ctx) => {
        drawLowWoodenFenceSegment(ctx, x1, y1, midX - gateHalf, y1);
        drawLowWoodenFenceSegment(ctx, midX + gateHalf, y1, x2, y1);
      },
    });
    drawables.push({
      sortKey: x1 + (y1 + y2) * 0.5,
      draw: (ctx) => drawLowWoodenFenceSegment(ctx, x1, y1, x1, y2),
    });
    drawables.push({
      sortKey: x2 + (y1 + y2) * 0.5,
      draw: (ctx) => drawLowWoodenFenceSegment(ctx, x2, y1, x2, y2),
    });
    drawables.push({
      sortKey: midX + y2 + 0.15,
      draw: (ctx) => drawLowWoodenFenceSegment(ctx, x1, y2, x2, y2),
    });

    // 9.3 Huy hiệu tròn ghi điều kiện mở (Sao thành phố + Số từ SRS Cấp 2+)
    drawables.push({
      sortKey: b.gx + b.w * 0.5 + b.gy + b.d * 0.5 + 0.35,
      draw: (ctx) => drawLockedCircularBadge(ctx, b, t),
    });
  }

  function drawLockedCircularBadge(ctx, b, t) {
    const center = iso(b.gx + b.w * 0.5, b.gy + b.d * 0.5, 0);
    const bob = Math.sin(t * 2.3 + b.gx) * 2.2;
    const cy = center.y - 24 + bob;
    const isHover = hoveredBuildingId === b.id;
    const r = isHover ? 41 : 39;

    const curStars = getCityStars();
    const curSrs = getSrsLv2Count();
    const starMet = curStars >= b.reqStars;
    const srsMet = curSrs >= b.reqSrsLv2;

    drawSoftShadowEllipse(ctx, center.x, center.y + 4, 29, 12.5);

    ctx.save();
    // Vòng ngoài vàng pastel + viền nâu 1.8px
    ctx.fillStyle = isHover ? '#FCE79E' : '#F4D889';
    setOutline(ctx, ART.outlineWidth);
    ctx.beginPath();
    ctx.arc(center.x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nền tròn kem bên trong
    ctx.fillStyle = '#FFFDF7';
    setOutline(ctx, 1.35);
    ctx.beginPath();
    ctx.arc(center.x, cy, r - 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vệt sáng vòng cung trên vành huy hiệu
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(center.x, cy, r - 2.3, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();

    // Biểu tượng & tên công trình (tự co cỡ chữ nếu tên dài)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '13.5px sans-serif';
    ctx.fillText(b.icon, center.x, cy - 20.5);

    ctx.fillStyle = ART.outline;
    const titleFont = b.name.length > 13 ? '800 8.2px "Nunito", sans-serif' : '800 9.4px "Nunito", sans-serif';
    ctx.font = titleFont;
    ctx.fillText(b.name, center.x, cy - 7.5);

    // Đường kẻ chia mảnh
    ctx.strokeStyle = 'rgba(82, 59, 49, 0.18)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(center.x - 22, cy + 0.5);
    ctx.lineTo(center.x + 22, cy + 0.5);
    ctx.stroke();

    // Điều kiện 1: Sao thành phố
    ctx.fillStyle = starMet ? '#4D8E49' : '#B86A2E';
    ctx.font = '800 9.2px "Nunito", sans-serif';
    ctx.fillText(`★ Cấp ${b.reqStars}${starMet ? ' ✓' : ''}`, center.x, cy + 9.5);

    // Điều kiện 2: Số từ đạt SRS Cấp 2+
    ctx.fillStyle = srsMet ? '#4D8E49' : '#6A5349';
    ctx.font = '800 8.4px "Nunito", sans-serif';
    const shownSrs = Math.min(curSrs, b.reqSrsLv2);
    ctx.fillText(`SRS 2+: ${shownSrs}/${b.reqSrsLv2}`, center.x, cy + 20.5);

    // Huy hiệu ổ khóa mini ở góc phải trên vành tròn
    ctx.fillStyle = '#523B31';
    ctx.beginPath();
    ctx.arc(center.x + r * 0.68, cy - r * 0.68, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#FFE48C';
    ctx.font = '9px sans-serif';
    ctx.fillText('🔒', center.x + r * 0.68, cy - r * 0.68 + 0.5);

    ctx.restore();
  }

  // ==========================================================================
  // 10. LỚP QUẦNG ÁNH SÁNG VÀNG ẤM BAN ĐÊM (radialGradient KHI TRỜI TỐI)
  // ==========================================================================
  function renderPublicNightGlows(ctx, lightPhase) {
    const intensity = getWarmGlowStrength(lightPhase);
    if (intensity <= 0.02) return;

    const t = getTimeSec();
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (const b of PUBLIC_BUILDINGS_B) {
      if (!isBuildingUnlocked(b)) continue;

      if (b.id === 'office') {
        const bx = b.gx + 0.14;
        const by = b.gy + 0.12;
        const bw = b.w - 0.28;
        const bd = 1.56;

        // Ánh đèn vàng ấm rực rỡ tỏa từ 4 tầng cửa sổ mặt tiền & mặt hông
        for (let f = 0; f < 4; f++) {
          const zMid = 18 + f * 25;
          const pL = iso(bx + bw * 0.30, by + bd + 0.05, zMid);
          const pR = iso(bx + bw * 0.72, by + bd + 0.05, zMid);
          drawWarmRadialGlow(ctx, pL.x, pL.y, 52, intensity * 0.85);
          drawWarmRadialGlow(ctx, pR.x, pR.y, 52, intensity * 0.85);

          const pSide = iso(bx + bw + 0.05, by + bd * 0.50, zMid);
          drawWarmRadialGlow(ctx, pSide.x, pSide.y, 44, intensity * 0.68);
        }

        // Quầng sáng biển hiệu OFFICE trên mái & phản chiếu sảnh trước
        const signGlow = iso(bx + bw * 0.50, by + bd + 0.04, 121);
        drawWarmRadialGlow(ctx, signGlow.x, signGlow.y, 58, intensity * 0.95);
        const plazaSpill = iso(bx + bw * 0.50, by + bd + 0.42, 6);
        drawWarmRadialGlow(ctx, plazaSpill.x, plazaSpill.y, 76, intensity * 0.48, 0.5);
      } else if (b.id === 'cafe') {
        const bx = b.gx + 0.10;
        const by = b.gy + 0.08;
        const bw = b.w - 0.20;
        const bd = 1.18;

        // Quầng sáng ấm áp từ cửa kính quầy cà phê & cửa gỗ
        const winGlow = iso(bx + 0.92, by + bd + 0.04, 27);
        drawWarmRadialGlow(ctx, winGlow.x, winGlow.y, 58, intensity * 0.94);
        const doorGlow = iso(bx + 2.22, by + bd + 0.04, 24);
        drawWarmRadialGlow(ctx, doorGlow.x, doorGlow.y, 40, intensity * 0.82);

        // Quầng sáng biển ly cà phê bốc khói trên mái vòm
        const signGlow = iso(bx + bw * 0.48, by + bd + 0.04, 79);
        drawWarmRadialGlow(ctx, signGlow.x, signGlow.y, 50, intensity * 0.95);

        // Quầng sáng dịu tỏa dưới 2 dù che nắng kem-hồng trên sân cà phê
        for (const ux of [b.gx + 0.82, b.gx + 2.08]) {
          const uPt = iso(ux, b.gy + 1.66, 22);
          drawWarmRadialGlow(ctx, uPt.x, uPt.y, 42, intensity * 0.56);
        }
        const patioGlow = iso(b.gx + b.w * 0.5, b.gy + 1.66, 6);
        drawWarmRadialGlow(ctx, patioGlow.x, patioGlow.y, 70, intensity * 0.44, 0.52);
      } else if (b.id === 'bus_stop') {
        // Quầng sáng ấm từ mái vòm nhà chờ xanh ngọc hắt xuống ghế chờ & mép đường
        const shelterGlow = iso(b.gx + 0.82, b.gy + 1.00, 32);
        drawWarmRadialGlow(ctx, shelterGlow.x, shelterGlow.y, 56, intensity * 0.92);
        const curbGlow = iso(b.gx + 0.55, b.gy + 1.05, 5);
        drawWarmRadialGlow(ctx, curbGlow.x, curbGlow.y, 54, intensity * 0.45, 0.52);

        // Quầng sáng biển báo xe buýt trên đỉnh cột
        const poleGlow = iso(b.gx + 0.16, b.gy + 1.92, 52);
        drawWarmRadialGlow(ctx, poleGlow.x, poleGlow.y, 38, intensity * 0.88);
      } else if (b.id === 'train_station') {
        const bx = b.gx + 0.18;
        const by = b.gy + 0.12;
        const bw = b.w - 0.36;
        const bd = 1.48;

        // Quầng sáng rực rỡ từ mặt đồng hồ tròn lớn trên mặt tiền nhà ga
        const clockGlow = iso(bx + bw * 0.5, by + bd + 0.12, 65);
        drawWarmRadialGlow(ctx, clockGlow.x, clockGlow.y, 64, intensity * 0.98);

        // Quầng sáng cổng vòm & dãy cửa sổ vé nhà ga
        const doorGlow = iso(bx + bw * 0.5, by + bd + 0.04, 24);
        drawWarmRadialGlow(ctx, doorGlow.x, doorGlow.y, 58, intensity * 0.9);
        const leftWinGlow = iso(bx + 0.72, by + bd + 0.04, 24);
        const rightWinGlow = iso(bx + bw - 0.72, by + bd + 0.04, 24);
        drawWarmRadialGlow(ctx, leftWinGlow.x, leftWinGlow.y, 44, intensity * 0.8);
        drawWarmRadialGlow(ctx, rightWinGlow.x, rightWinGlow.y, 44, intensity * 0.8);

        // Quầng sáng 2 trụ đèn sân ga
        for (const lx of [b.gx + 0.22, b.gx + b.w - 0.22]) {
          const lp = iso(lx, b.gy + b.d + 0.02, 35);
          const lg = iso(lx, b.gy + b.d + 0.02, 6);
          drawWarmRadialGlow(ctx, lp.x, lp.y, 44, intensity * 0.92);
          drawWarmRadialGlow(ctx, lg.x, lg.y, 46, intensity * 0.42, 0.52);
        }

        // Quầng sáng cửa sổ & đèn pha của đoàn tàu pastel mini đang chạy trên ray
        const trainState = computeTrainState(t);
        if (trainState.alpha > 0.05) {
          const a = intensity * trainState.alpha;
          for (const offset of [-1.82, 0, 1.82]) {
            const carGlow = iso(trainState.gx + offset, RAILWAY.gyCenter + 0.36, 18);
            drawWarmRadialGlow(ctx, carGlow.x, carGlow.y, 42, a * 0.82);
          }
          // Chùm sáng đèn pha hướng theo chiều tàu chạy
          const headGx = trainState.gx + (trainState.dir > 0 ? 2.85 : -2.85);
          const headGlow = iso(headGx, RAILWAY.gyCenter, 10);
          drawWarmRadialGlow(ctx, headGlow.x, headGlow.y, 56, a * 0.78, 0.56);
        }
      }
    }

    ctx.restore();
  }

  // ==========================================================================
  // 11. PIPELINE THU THẬP DRAWABLES & TƯƠNG TÁC NHẸ KHÔNG XUNG ĐỘT CAMERA/PHÍM
  // ==========================================================================
  function collectPublicDrawables(drawables, lightPhase) {
    const t = getTimeSec();
    for (const b of PUBLIC_BUILDINGS_B) {
      if (!isBuildingUnlocked(b)) {
        collectLockedPublicDrawables(b, drawables, t);
        continue;
      }
      if (b.id === 'office') collectOfficeDrawables(b, drawables, lightPhase, t);
      else if (b.id === 'cafe') collectCafeDrawables(b, drawables, lightPhase, t);
      else if (b.id === 'bus_stop') collectBusStopDrawables(b, drawables, lightPhase, t);
      else if (b.id === 'train_station') collectTrainStationDrawables(b, drawables, lightPhase, t);
    }
  }

  function findBuildingAtIso(gx, gy, pad = 0.06) {
    for (const b of PUBLIC_BUILDINGS_B) {
      if (
        gx >= b.gx - pad &&
        gx <= b.gx + b.w + pad &&
        gy >= b.gy - pad &&
        gy <= b.gy + b.d + pad
      ) {
        return b;
      }
    }
    return null;
  }

  // Lắng nghe thụ động trên canvas (tuyệt đối KHÔNG preventDefault / stopPropagation / sửa camera.zoom / chặn phím mũi tên)
  function bindPassiveCanvasHoverAndToast() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._publicArtBBound) return;
    canvas._publicArtBBound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener(
      'pointermove',
      (e) => {
        const eng = global.TownEngine;
        if (!eng || typeof eng.screenToWorld !== 'function' || typeof eng.worldToIso !== 'function') return;
        const w = eng.screenToWorld(e.clientX, e.clientY);
        const isoPt = eng.worldToIso(w.x, w.y);
        const isoUp = eng.worldToIso(w.x, w.y + 38);
        const hit = findBuildingAtIso(isoPt.gx, isoPt.gy) || findBuildingAtIso(isoUp.gx, isoUp.gy);
        hoveredBuildingId = hit ? hit.id : null;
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
        const isoPt = eng.worldToIso(w.x, w.y);
        const isoUp = eng.worldToIso(w.x, w.y + 38);
        const hit = findBuildingAtIso(isoPt.gx, isoPt.gy) || findBuildingAtIso(isoUp.gx, isoUp.gy);
        if (!hit) return;

        if (isBuildingUnlocked(hit)) {
          global.CozyBridge?.toast(`${hit.icon} ${hit.name} · ${hit.subtitle} đang hoạt động sôi nổi!`, 'sage');
        } else {
          const curStars = getCityStars();
          const curSrs = getSrsLv2Count();
          global.CozyBridge?.toast(
            `🔒 ${hit.name} mở khi đạt ★${hit.reqStars} thành phố (hiện ★${curStars}) & ${hit.reqSrsLv2} từ SRS Cấp 2+ (hiện ${curSrs}).`,
            'peach'
          );
        }
      },
      { passive: true }
    );
  }

  // ==========================================================================
  // 12. ĐĂNG KÝ VÀO window.TownEngine & XUẤT API CÔNG KHAI
  // ==========================================================================
  let registered = false;

  function registerWithTownEngine() {
    if (registered) return true;
    const eng = global.TownEngine;
    if (!eng || typeof eng.registerDrawables !== 'function') return false;

    eng.registerDrawables(collectPublicDrawables);
    if (typeof eng.registerPostAtmosphere === 'function') {
      eng.registerPostAtmosphere(renderPublicNightGlows);
    }
    bindPassiveCanvasHoverAndToast();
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

  global.PublicArtB = {
    buildings: PUBLIC_BUILDINGS_B,
    railway: RAILWAY,
    isUnlocked: (id) => {
      const b = PUBLIC_BUILDINGS_B.find((item) => item.id === id);
      return isBuildingUnlocked(b);
    },
    setUnlocked: (id, unlocked) => {
      if (unlocked === null || typeof unlocked === 'undefined') {
        manualUnlockOverrides.delete(id);
      } else {
        manualUnlockOverrides.set(id, Boolean(unlocked));
      }
    },
    unlockAll: () => {
      for (const b of PUBLIC_BUILDINGS_B) manualUnlockOverrides.set(b.id, true);
    },
    resetOverrides: () => {
      manualUnlockOverrides.clear();
    },
    setRequirement: (id, req) => {
      const b = PUBLIC_BUILDINGS_B.find((item) => item.id === id);
      if (!b || !req) return;
      if (Number.isFinite(req.stars)) b.reqStars = Math.max(1, Math.floor(req.stars));
      if (Number.isFinite(req.srsLv2)) b.reqSrsLv2 = Math.max(0, Math.floor(req.srsLv2));
    },
    getTrainState: () => computeTrainState(getTimeSec()),
    getBuildingAt: findBuildingAtIso,
    register: registerWithTownEngine,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
