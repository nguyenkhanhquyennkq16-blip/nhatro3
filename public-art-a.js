/**
 * ============================================================================
 * COZY APARTMENT — PUBLIC ART PACK A (public-art-a.js)
 * ============================================================================
 * Module mở rộng độc lập đăng ký & vẽ chi tiết 4 Công Trình Công Cộng Đầu Tiên
 * lên bản đồ 2.5D isometric của `window.TownEngine`:
 *   1. Quán Ăn       (eatery)  — Mái hiên kẻ sọc pastel đỏ-kem, biển bát mì nóng, bàn gỗ & ghế đẩu ngoài trời
 *   2. Công Viên     (park)    — Thảm cỏ xanh non bo đá mềm, ghế gỗ dài, bồn hoa, đài phun nước mini & cây anh đào
 *   3. Tiệm Giặt Sấy (laundry) — Mặt tiền xanh mint nhạt, cửa kính lớn nhìn rõ dãy máy giặt lồng tròn xoay nhẹ
 *   4. Phòng Gym     (gym)     — Cửa kính lớn hiện đại, biển hiệu hình quả tạ pastel, mái bằng gọn gàng
 *
 * Bảo toàn 100% `camera.zoom`, thao tác kéo bản đồ và phím điều khiển ↑ ↓ ← → của building.js.
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. HẰNG SỐ MỸ THUẬT COZY CEL-SHADED 2.5D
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

  // ==========================================================================
  // 2. CẤU HÌNH 4 CÔNG TRÌNH CÔNG CỘNG ĐẦU TIÊN (BỐ TRÍ GỌN QUANH ĐƯỜNG KHU PHỐ)
  //    Nằm gọn dọc đại lộ phía Nam (gy: 14.4..16.6), kết nối trực tiếp vào
  //    vỉa hè trục đường dọc (gx: 12.68..15.92), không chồng lấn nhà trọ/cây cối.
  // ==========================================================================
  const PUBLIC_BUILDINGS_A = [
    {
      id: 'eatery',
      name: 'Quán Ăn',
      subtitle: 'Mì Nóng Pastel',
      icon: '🍜',
      gx: 9.20,
      gy: 14.48,
      w: 2.95,
      d: 2.08,
      reqStars: 1,
      reqSrsLv2: 0,
      walkwayConnect: { gx: 9.15, gy: 14.12, w: 3.58, d: 0.40 },
    },
    {
      id: 'park',
      name: 'Công Viên',
      subtitle: 'Vườn Anh Đào',
      icon: '🌸',
      gx: 5.20,
      gy: 14.42,
      w: 3.10,
      d: 2.18,
      reqStars: 1,
      reqSrsLv2: 3,
      walkwayConnect: { gx: 5.15, gy: 14.12, w: 4.10, d: 0.36 },
    },
    {
      id: 'laundry',
      name: 'Tiệm Giặt Sấy',
      subtitle: 'Giặt Sấy Bạc Hà',
      icon: '🫧',
      gx: 1.45,
      gy: 14.48,
      w: 2.95,
      d: 2.08,
      reqStars: 2,
      reqSrsLv2: 8,
      walkwayConnect: { gx: 1.40, gy: 14.12, w: 3.85, d: 0.40 },
    },
    {
      id: 'gym',
      name: 'Phòng Gym',
      subtitle: 'Thể Hình Pastel',
      icon: '🏋️',
      gx: 16.35,
      gy: 14.48,
      w: 3.05,
      d: 2.08,
      reqStars: 3,
      reqSrsLv2: 15,
      walkwayConnect: { gx: 15.86, gy: 14.12, w: 3.58, d: 0.40 },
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

  function lerpPt(a, b, t) {
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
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

  // Vẽ mặt phẳng đứng song song mặt tiền phía Nam (dọc trục +gx tại gyFace)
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

  // Vẽ mặt phẳng đứng song song mặt hông phía Đông (dọc trục +gy tại gxFace)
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
    // Hai lớp bóng đổ mềm lồng nhau tạo rìa mượt đúng tông rgba(62, 54, 72, 0.16)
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

  // ==========================================================================
  // 5. CÔNG TRÌNH 1: QUÁN ĂN (MÁI HIÊN KẺ SỌC ĐỎ-KEM, BIỂN BÁT MÌ, BÀN GHẾ GỖ)
  // ==========================================================================
  function collectEateryDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);
    const glowK = getWarmGlowStrength(lightPhase);

    // 5.1 Nền sân gạch ấm + lối nối vỉa hè + bóng đổ mềm dưới đất
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.24);

        // Nền sân lát gạch kem ấm 3 sắc độ
        drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, 5.5, {
          top: '#F5E7CF',
          left: '#DEC7A4',
          right: '#C5AC87',
        }, ART.outlineWidth, 0);

        // Ô gạch caro pastel nhẹ trên sân trước quán
        const tileCols = 5;
        const tileRows = 4;
        const tw = b.w / tileCols;
        const td = b.d / tileRows;
        for (let ix = 0; ix < tileCols; ix++) {
          for (let iy = 0; iy < tileRows; iy++) {
            if ((ix + iy) % 2 === 0) {
              drawIsoQuad(ctx, b.gx + ix * tw + 0.03, b.gy + iy * td + 0.03, tw - 0.06, td - 0.06, 'rgba(229, 204, 170, 0.42)', 0, 5.5);
            }
          }
        }
      },
    });

    // 5.2 Khối Quán Ăn chính (Mái hiên kẻ sọc pastel đỏ-kem + cửa kính + biển bát mì nóng)
    const bx = b.gx + 0.08;
    const by = b.gy + 0.08;
    const bw = b.w - 0.16;
    const bd = 1.24;
    const baseElev = 5.5;
    const wallH = 44;

    drawables.push({
      sortKey: bx + bw * 0.52 + by + bd * 0.72,
      draw: (ctx) => {
        // Thân quán 2.5D tô 3 sắc độ kem ấm
        drawIsoBox(ctx, bx, by, bw, bd, wallH, {
          top: '#FFF7E8',
          left: '#FAF0DD',
          right: '#E4D1B4',
        }, ART.outlineWidth, baseElev);

        // Ốp chân tường gỗ nâu mật ong 2 sắc độ
        drawSouthFacePanel(ctx, bx, by + bd, bw, baseElev, baseElev + 11.5, '#D2A579', 1.3);
        drawEastFacePanel(ctx, bx + bw, by, bd, baseElev, baseElev + 11.5, '#BA8E64', 1.3);

        // Thanh dọc ốp gỗ trên chân tường mặt tiền
        ctx.save();
        setOutline(ctx, 0.95, 'rgba(82, 59, 49, 0.35)');
        for (let i = 1; i < 9; i++) {
          const ux = bx + (bw * i) / 9;
          const pTop = iso(ux, by + bd, baseElev + 11.5);
          const pBot = iso(ux, by + bd, baseElev);
          ctx.beginPath();
          ctx.moveTo(pTop.x, pTop.y);
          ctx.lineTo(pBot.x, pBot.y);
          ctx.stroke();
        }
        ctx.restore();

        // Cửa kính phục vụ lớn bên trái mặt tiền
        const winGx = bx + 0.18;
        const winW = 1.48;
        drawSouthFacePanel(ctx, winGx, by + bd + 0.01, winW, baseElev + 12.5, baseElev + 32, '#8F6449', 1.5);
        const glassFill = isLit ? ART.nightWindowFill : '#D6ECF4';
        const winPts = drawSouthFacePanel(ctx, winGx + 0.06, by + bd + 0.02, winW - 0.12, baseElev + 14, baseElev + 30.5, glassFill, 1.25);

        // Phản chiếu kính & nội thất quầy mì bên trong cửa kính
        if (isLit) {
          // Lớp ánh vàng lõi sáng dịu bên trong quán
          drawSouthFacePanel(ctx, winGx + 0.16, by + bd + 0.025, winW - 0.32, baseElev + 16, baseElev + 28, ART.nightWindowHot, 0);
        } else {
          // Vệt bóng sáng kính chéo
          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          const s1 = lerpPt(winPts[0], winPts[1], 0.16);
          const s2 = lerpPt(winPts[0], winPts[1], 0.34);
          const s3 = lerpPt(winPts[3], winPts[2], 0.18);
          const s4 = lerpPt(winPts[3], winPts[2], 0.04);
          fillPoly(ctx, [s1, s2, s3, s4], 'rgba(255, 255, 255, 0.42)', 0);
          ctx.restore();
        }

        // Bệ gỗ phục vụ trước cửa sổ + 2 bát gia vị nhỏ
        drawIsoBox(ctx, winGx - 0.04, by + bd, winW + 0.08, 0.16, 3.2, {
          top: '#E7BE91',
          left: '#CD9F71',
          right: '#B2845A',
        }, 1.2, baseElev + 11);

        // Rèm Noren đỏ pastel ngắn treo mép trên cửa sổ (3 dải)
        for (let i = 0; i < 3; i++) {
          const segW = (winW - 0.22) / 3;
          const sx = winGx + 0.09 + i * (segW + 0.03);
          drawSouthFacePanel(
            ctx,
            sx,
            by + bd + 0.03,
            segW,
            baseElev + 24.5,
            baseElev + 30.2,
            i % 2 === 0 ? '#E87676' : '#F49A9A',
            1.15
          );
        }

        // Cửa ra vào gỗ + ô kính ấm bên phải mặt tiền
        const doorGx = bx + 1.88;
        const doorW = 0.72;
        drawSouthFacePanel(ctx, doorGx, by + bd + 0.01, doorW, baseElev, baseElev + 31.5, '#A97955', 1.6);
        drawSouthFacePanel(
          ctx,
          doorGx + 0.10,
          by + bd + 0.02,
          doorW - 0.20,
          baseElev + 14.5,
          baseElev + 29,
          isLit ? ART.nightWindowFill : '#CDE6F0',
          1.25
        );
        // Tay nắm cửa tròn vàng kem
        const knobPt = iso(doorGx + 0.14, by + bd + 0.02, baseElev + 13.5);
        ctx.fillStyle = '#F7DA8C';
        setOutline(ctx, 1.1);
        ctx.beginPath();
        ctx.arc(knobPt.x, knobPt.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Cửa sổ hông nhỏ phía Đông
        drawEastFacePanel(ctx, bx + bw + 0.01, by + 0.26, 0.70, baseElev + 15, baseElev + 30, '#8F6449', 1.45);
        drawEastFacePanel(
          ctx,
          bx + bw + 0.02,
          by + 0.32,
          0.58,
          baseElev + 16.5,
          baseElev + 28.5,
          isLit ? ART.nightWindowFill : '#CBE4EE',
          1.15
        );

        // Mái nhà chính 2 mái dốc pastel đỏ san hô (3 sắc độ)
        const roofBaseZ = baseElev + wallH;
        const ov = 0.14;
        const peakZ = roofBaseZ + 20;
        const rL = iso(bx - ov, by + bd * 0.42, peakZ);
        const rR = iso(bx + bw + ov, by + bd * 0.42, peakZ);
        const eBL = iso(bx - ov, by - ov, roofBaseZ - 1);
        const eBR = iso(bx + bw + ov, by - ov, roofBaseZ - 1);
        const eFL = iso(bx - ov, by + bd + ov, roofBaseZ - 1);
        const eFR = iso(bx + bw + ov, by + bd + ov, roofBaseZ - 1);

        // Mặt mái sau (tối)
        fillPoly(ctx, [rL, rR, eBR, eBL], '#BD4E52', ART.outlineWidth);
        // Mặt mái trước (sáng san hô)
        fillPoly(ctx, [rL, rR, eFR, eFL], '#E46D6D', ART.outlineWidth);
        // Gân ngói nhẹ trên mặt mái
        ctx.save();
        ctx.strokeStyle = 'rgba(130, 44, 48, 0.24)';
        ctx.lineWidth = 1.2;
        for (let i = 1; i <= 5; i++) {
          const k = i / 6;
          const a = lerpPt(rL, rR, k);
          const c = lerpPt(eFL, eFR, k);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c.x, c.y);
          ctx.stroke();
        }
        ctx.restore();
        // Đầu hồi phải kem sáng
        fillPoly(ctx, [rR, eBR, eFR], '#FBF3E4', ART.outlineWidth);
        // Ống khói nhỏ bếp mì + làn khói trắng mềm bay nhẹ
        drawIsoBox(ctx, bx + 0.34, by + 0.18, 0.34, 0.34, 14, {
          top: '#FFFDF8',
          left: '#EFE5D6',
          right: '#D9CCBA',
        }, 1.4, peakZ - 8);
        const chimPt = iso(bx + 0.51, by + 0.35, peakZ + 7);
        for (let i = 0; i < 3; i++) {
          const cyc = (t * 0.45 + i * 0.33) % 1;
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.55;
          ctx.fillStyle = '#FFFDF9';
          ctx.beginPath();
          ctx.arc(chimPt.x + Math.sin(cyc * 5 + i) * 4.5, chimPt.y - cyc * 19, 3.2 + cyc * 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // ===== MÁI HIÊN KẺ SỌC PASTEL ĐỎ - KEM =====
        const awnDepth = 0.54;
        const awnTopZ = baseElev + 36.5;
        const awnFrontZ = baseElev + 27.5;
        const stripes = 8;
        const stripeW = (bw + 0.08) / stripes;
        const awnStartX = bx - 0.04;

        // Bóng đổ mái hiên lên tường quán
        drawSouthFacePanel(ctx, bx, by + bd + 0.005, bw, baseElev + 23, baseElev + 35, 'rgba(62, 54, 72, 0.13)', 0);

        for (let i = 0; i < stripes; i++) {
          const sx = awnStartX + i * stripeW;
          const isRed = i % 2 === 0;
          const topFill = isRed ? '#EC7A7A' : '#FFF9EE';
          const flapFill = isRed ? '#D45F62' : '#ECE0CC';

          const pTL = iso(sx, by + bd, awnTopZ);
          const pTR = iso(sx + stripeW, by + bd, awnTopZ);
          const pFR = iso(sx + stripeW, by + bd + awnDepth, awnFrontZ);
          const pFL = iso(sx, by + bd + awnDepth, awnFrontZ);

          // Dải mái nghiêng
          fillPoly(ctx, [pTL, pTR, pFR, pFL], topFill, 1.35);

          // Diềm lượn sóng mềm phía trước mái hiên
          const midBot = lerpPt(pFL, pFR, 0.5);
          ctx.beginPath();
          ctx.moveTo(pFL.x, pFL.y);
          ctx.lineTo(pFR.x, pFR.y);
          ctx.lineTo(pFR.x, pFR.y + 4.8);
          ctx.quadraticCurveTo(midBot.x, midBot.y + 9.2, pFL.x, pFL.y + 4.8);
          ctx.closePath();
          ctx.fillStyle = flapFill;
          ctx.fill();
          setOutline(ctx, 1.35);
          ctx.stroke();
        }
        // Viền bao ngoài sắc nét 1.8px cho toàn bộ mái hiên
        const awnOut = [
          iso(awnStartX, by + bd, awnTopZ),
          iso(awnStartX + bw + 0.08, by + bd, awnTopZ),
          iso(awnStartX + bw + 0.08, by + bd + awnDepth, awnFrontZ),
          iso(awnStartX, by + bd + awnDepth, awnFrontZ),
        ];
        fillPoly(ctx, awnOut, null, ART.outlineWidth);
        // Mặt hông tam giác mái hiên bên phải
        const awnSide = [
          iso(awnStartX + bw + 0.08, by + bd, awnTopZ),
          iso(awnStartX + bw + 0.08, by + bd + awnDepth, awnFrontZ),
          iso(awnStartX + bw + 0.08, by + bd, awnFrontZ),
        ];
        fillPoly(ctx, awnSide, '#CE5C5F', 1.45);

        // 2 đèn lồng giấy đỏ-kem treo dưới góc mái hiên
        for (const lx of [bx + 0.22, bx + bw - 0.22]) {
          const lp = iso(lx, by + bd + awnDepth - 0.04, awnFrontZ - 1);
          const swing = Math.sin(t * 2.2 + lx) * 1.1;
          ctx.save();
          setOutline(ctx, 1.35);
          ctx.beginPath();
          ctx.moveTo(lp.x, lp.y);
          ctx.lineTo(lp.x + swing * 0.4, lp.y + 4);
          ctx.stroke();
          ctx.fillStyle = isLit ? '#FFE493' : '#F28A8A';
          ctx.beginPath();
          ctx.ellipse(lp.x + swing, lp.y + 9.5, 5.2, 6.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Nắp đèn gỗ trên-dưới
          ctx.fillStyle = '#523B31';
          ctx.fillRect(lp.x + swing - 2.6, lp.y + 3.2, 5.2, 1.8);
          ctx.fillRect(lp.x + swing - 2.2, lp.y + 15.0, 4.4, 1.8);
          ctx.restore();
        }

        // ===== BIỂN HIỆU BÁT MÌ / MÓN NÓNG TRÊN MÁI =====
        const signPt = iso(bx + bw * 0.46, by + bd + 0.06, roofBaseZ + 12);
        ctx.save();
        // Chân đỡ gỗ của biển hiệu
        setOutline(ctx, 2.2);
        ctx.beginPath();
        ctx.moveTo(signPt.x - 10, signPt.y + 11);
        ctx.lineTo(signPt.x - 10, signPt.y + 18);
        ctx.moveTo(signPt.x + 10, signPt.y + 11);
        ctx.lineTo(signPt.x + 10, signPt.y + 18);
        ctx.stroke();

        // Thân biển hiệu bo tròn 3D (viền gỗ dày + nền kem ấm / sáng vàng đêm)
        ctx.fillStyle = '#C99567';
        roundRectPath(ctx, signPt.x - 24, signPt.y - 16, 48, 30, 12);
        ctx.fill();
        setOutline(ctx, ART.outlineWidth);
        ctx.stroke();

        ctx.fillStyle = isLit ? '#FFF2BE' : '#FFF9EC';
        roundRectPath(ctx, signPt.x - 21.5, signPt.y - 13.5, 43, 25, 9.5);
        ctx.fill();
        setOutline(ctx, 1.25);
        ctx.stroke();

        // Vẽ bát mì nóng chi tiết bên trong biển hiệu
        const mx = signPt.x;
        const my = signPt.y + 3.5;
        // Sợi mì vàng & lát trứng/naruto nhỏ
        ctx.fillStyle = '#F7D275';
        ctx.beginPath();
        ctx.ellipse(mx, my - 4.2, 10.5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.arc(mx - 4.2, my - 5.0, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F28C9A';
        ctx.beginPath();
        ctx.arc(mx - 4.2, my - 5.0, 1.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78B86B';
        ctx.beginPath();
        ctx.arc(mx + 3.8, my - 4.8, 1.5, 0, Math.PI * 2);
        ctx.arc(mx + 6.4, my - 3.6, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Đôi đũa gỗ gác nghiêng
        ctx.strokeStyle = '#7F5438';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(mx - 1, my - 6.5);
        ctx.lineTo(mx + 14.5, my - 11.2);
        ctx.moveTo(mx + 1, my - 4.5);
        ctx.lineTo(mx + 15.2, my - 8.2);
        ctx.stroke();

        // Thân bát sứ đỏ pastel 2 sắc độ
        ctx.beginPath();
        ctx.arc(mx, my - 3.5, 11.2, 0, Math.PI);
        ctx.closePath();
        ctx.fillStyle = '#E66D6D';
        ctx.fill();
        // Bóng tô phía dưới bát
        ctx.beginPath();
        ctx.arc(mx, my - 3.5, 11.2, 0.18 * Math.PI, 0.85 * Math.PI);
        ctx.fillStyle = '#C85255';
        ctx.fill();
        // Viền miệng bát & chân đế
        ctx.beginPath();
        ctx.arc(mx, my - 3.5, 11.2, 0, Math.PI);
        ctx.closePath();
        setOutline(ctx, 1.35);
        ctx.stroke();
        ctx.fillStyle = '#FFF8EB';
        ctx.fillRect(mx - 5, my + 6.5, 10, 2.2);

        // 3 làn khói nóng bốc lên mềm mại từ bát mì
        ctx.strokeStyle = isLit ? '#FFFDF8' : 'rgba(232, 128, 114, 0.78)';
        ctx.lineWidth = 1.35;
        for (let s = -1; s <= 1; s++) {
          const sx = mx + s * 4.5;
          const wave = Math.sin(t * 3.4 + s * 1.4) * 1.6;
          ctx.beginPath();
          ctx.moveTo(sx, my - 8.5);
          ctx.quadraticCurveTo(sx + wave, my - 12.2, sx - wave * 0.7, my - 15.2);
          ctx.stroke();
        }
        ctx.restore();

        // Chậu cây cảnh nhỏ trang trí góc phải cửa quán
        const potPt = iso(bx + bw - 0.12, by + bd + 0.18, baseElev);
        drawSoftShadowEllipse(ctx, potPt.x + 1, potPt.y + 2, 7.5, 3.6);
        ctx.save();
        setOutline(ctx, 1.35);
        ctx.fillStyle = '#D58669';
        ctx.beginPath();
        ctx.moveTo(potPt.x - 5.5, potPt.y - 8);
        ctx.lineTo(potPt.x + 5.5, potPt.y - 8);
        ctx.lineTo(potPt.x + 4, potPt.y);
        ctx.lineTo(potPt.x - 4, potPt.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6DB264';
        ctx.beginPath();
        ctx.arc(potPt.x, potPt.y - 12, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#92CF83';
        ctx.beginPath();
        ctx.arc(potPt.x - 1.8, potPt.y - 14, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Hiệu ứng hắt sáng dịu khi hover
        if (hoveredBuildingId === b.id && glowK < 0.2) {
          drawIsoQuad(ctx, b.gx, b.gy, b.w, b.d, 'rgba(255, 250, 232, 0.12)', 0, baseElev);
        }
      },
    });

    // 5.3 Hai bộ Bàn gỗ nhỏ & Ghế đẩu ngoài trời đặt trước quán
    const outdoorSets = [
      { gx: b.gx + 0.78, gy: b.gy + 1.68 },
      { gx: b.gx + 2.02, gy: b.gy + 1.68 },
    ];
    outdoorSets.forEach((set, idx) => {
      drawables.push({
        sortKey: set.gx + set.gy + 0.12,
        draw: (ctx) => {
          drawOutdoorDiningSet(ctx, set.gx, set.gy, baseElev, t + idx * 1.3);
        },
      });
    });
  }

  function drawWoodenStool(ctx, gx, gy, elev) {
    const pt = iso(gx, gy, elev);
    drawSoftShadowEllipse(ctx, pt.x + 1, pt.y + 1.8, 6.8, 3.4);
    ctx.save();
    setOutline(ctx, 1.3);
    // Chân ghế đẩu gỗ
    ctx.strokeStyle = '#8F6344';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(pt.x - 3.6, pt.y - 5.5);
    ctx.lineTo(pt.x - 4.4, pt.y + 0.5);
    ctx.moveTo(pt.x + 3.6, pt.y - 5.5);
    ctx.lineTo(pt.x + 4.4, pt.y + 0.5);
    ctx.moveTo(pt.x, pt.y - 5);
    ctx.lineTo(pt.x, pt.y + 1.2);
    ctx.stroke();

    // Mặt ghế đẩu tròn 2 sắc độ
    setOutline(ctx, 1.35);
    ctx.fillStyle = '#C99B6D';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 6.2, 6.4, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8C397';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 7.6, 6.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawOutdoorDiningSet(ctx, gx, gy, elev, t) {
    // 2 ghế đẩu 2 bên bàn
    drawWoodenStool(ctx, gx - 0.34, gy - 0.04, elev);
    drawWoodenStool(ctx, gx + 0.34, gy + 0.04, elev);

    const pt = iso(gx, gy, elev);
    drawSoftShadowEllipse(ctx, pt.x + 1.5, pt.y + 2.5, 13.5, 6.5);

    ctx.save();
    // 4 chân bàn gỗ nâu ấm
    ctx.strokeStyle = '#8C6244';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x - 7.5, pt.y - 10);
    ctx.lineTo(pt.x - 7.5, pt.y + 0.5);
    ctx.moveTo(pt.x + 7.5, pt.y - 10);
    ctx.lineTo(pt.x + 7.5, pt.y + 0.5);
    ctx.moveTo(pt.x, pt.y - 7.5);
    ctx.lineTo(pt.x, pt.y + 3);
    ctx.stroke();

    // Mặt bàn gỗ tròn 3 sắc độ + viền 1.6px
    setOutline(ctx, 1.55);
    ctx.fillStyle = '#C7996B';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 10.2, 12.2, 6.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E8C294';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 12.4, 12.0, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Highlight nhẹ mặt gỗ
    ctx.fillStyle = '#F3D6B0';
    ctx.beginPath();
    ctx.ellipse(pt.x - 2.4, pt.y - 13.4, 6.2, 2.7, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Bát mì mini bốc khói + tách trà trên mặt bàn
    setOutline(ctx, 1.1);
    ctx.fillStyle = '#E87373';
    ctx.beginPath();
    ctx.arc(pt.x - 3.2, pt.y - 13.5, 3.6, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F9DE8D';
    ctx.beginPath();
    ctx.ellipse(pt.x - 3.2, pt.y - 13.8, 3.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tách trà kem nhỏ
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.ellipse(pt.x + 4.4, pt.y - 12.2, 2.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Khói nóng mỏng bay lên từ bát mì
    const sw = Math.sin(t * 3.8) * 1.2;
    ctx.strokeStyle = 'rgba(255, 253, 249, 0.85)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(pt.x - 3.2, pt.y - 16);
    ctx.quadraticCurveTo(pt.x - 3.2 + sw, pt.y - 19.5, pt.x - 3.2 - sw * 0.6, pt.y - 22.5);
    ctx.stroke();
    ctx.restore();
  }

  // ==========================================================================
  // 6. CÔNG TRÌNH 2: CÔNG VIÊN (CỎ XANH NON BO ĐÁ, GHẾ GỖ, BỒN HOA, ĐÀI PHUN NƯỚC & ANH ĐÀO)
  // ==========================================================================
  function collectParkDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);

    // 6.1 Thảm cỏ xanh non bo viền đá mềm + lối đá bước chân
    drawables.push({
      sortKey: b.gx + b.gy - 0.38,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.22, 0.22);

        // Viền đá mềm nâng nhẹ 3 sắc độ bo quanh toàn bộ công viên
        drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, 5.0, {
          top: '#ECE6DC',
          left: '#D5CEC2',
          right: '#BEB6A8',
        }, ART.outlineWidth, 0);

        // Đường rãnh chia phiến đá bo viền mềm dọc 4 cạnh
        ctx.save();
        setOutline(ctx, 1.0, 'rgba(82, 59, 49, 0.32)');
        for (let i = 1; i <= 7; i++) {
          const ux = b.gx + (b.w * i) / 8;
          const a = iso(ux, b.gy, 5.0);
          const c = iso(ux, b.gy + 0.16, 5.0);
          const d1 = iso(ux, b.gy + b.d - 0.16, 5.0);
          const d2 = iso(ux, b.gy + b.d, 5.0);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y);
          ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y);
          ctx.stroke();
        }
        for (let j = 1; j <= 5; j++) {
          const uy = b.gy + (b.d * j) / 6;
          const a = iso(b.gx, uy, 5.0);
          const c = iso(b.gx + 0.16, uy, 5.0);
          const d1 = iso(b.gx + b.w - 0.16, uy, 5.0);
          const d2 = iso(b.gx + b.w, uy, 5.0);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y);
          ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y);
          ctx.stroke();
        }
        ctx.restore();

        // Thảm cỏ xanh non 3 sắc độ nằm gọn trong khung đá mềm
        const pad = 0.16;
        drawIsoQuad(ctx, b.gx + pad, b.gy + pad, b.w - pad * 2, b.d - pad * 2, '#99C978', 1.35, 5.2);
        drawIsoQuad(ctx, b.gx + pad + 0.06, b.gy + pad + 0.06, b.w - (pad + 0.06) * 2, b.d - (pad + 0.06) * 2, '#B1DE8F', 0, 5.2);

        // Vùng cỏ sáng non trung tâm hình elip mềm
        const centerPt = iso(b.gx + b.w * 0.52, b.gy + b.d * 0.52, 5.3);
        ctx.save();
        ctx.fillStyle = '#C4EB9F';
        ctx.beginPath();
        ctx.ellipse(centerPt.x, centerPt.y, 72, 34, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sân tròn lát đá trung tâm dưới đài phun nước mini
        ctx.fillStyle = '#EFE9DD';
        setOutline(ctx, 1.3);
        ctx.beginPath();
        ctx.ellipse(centerPt.x, centerPt.y + 1, 36, 17.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F7F3EA';
        ctx.beginPath();
        ctx.ellipse(centerPt.x, centerPt.y, 28, 13.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Lối đá bước chân tròn mềm từ cổng Bắc vào sân đài phun nước
        const steps = [
          { gx: b.gx + b.w * 0.52, gy: b.gy + 0.28 },
          { gx: b.gx + b.w * 0.52, gy: b.gy + 0.54 },
          { gx: b.gx + b.w * 0.52, gy: b.gy + 0.78 },
        ];
        for (const st of steps) {
          const sp = iso(st.gx, st.gy, 5.4);
          ctx.fillStyle = '#EAE4D8';
          setOutline(ctx, 1.1);
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, 9.5, 4.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Vài cụm ngọn cỏ xanh non chấm phá
        ctx.strokeStyle = '#7FB25E';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        const tufts = [
          [0.45, 0.45], [2.45, 0.52], [0.55, 1.75], [2.52, 1.70], [1.95, 1.85],
        ];
        for (const [ox, oy] of tufts) {
          const tp = iso(b.gx + ox, b.gy + oy, 5.4);
          ctx.beginPath();
          ctx.moveTo(tp.x - 3, tp.y); ctx.lineTo(tp.x - 4.5, tp.y - 3.6);
          ctx.moveTo(tp.x, tp.y); ctx.lineTo(tp.x, tp.y - 4.4);
          ctx.moveTo(tp.x + 3, tp.y); ctx.lineTo(tp.x + 4.5, tp.y - 3.2);
          ctx.stroke();
        }
        ctx.restore();
      },
    });

    // 6.2 Cây Hoa Anh Đào Hồng Phấn (góc Tây-Bắc công viên) + cánh hoa rơi bay nhẹ
    const sakuraGx = b.gx + 0.76;
    const sakuraGy = b.gy + 0.86;
    drawables.push({
      sortKey: sakuraGx + sakuraGy + 0.14,
      draw: (ctx) => {
        drawParkSakuraTree(ctx, sakuraGx, sakuraGy, 5.4, t);
      },
    });

    // 6.3 Đài Phun Nước Mini (trung tâm công viên)
    const fGx = b.gx + b.w * 0.52;
    const fGy = b.gy + b.d * 0.52;
    drawables.push({
      sortKey: fGx + fGy + 0.08,
      draw: (ctx) => {
        drawMiniFountain(ctx, fGx, fGy, 5.4, t, isLit);
      },
    });

    // 6.4 Hai Ghế Gỗ Dài công viên (có tựa lưng, 3 sắc độ gỗ, bóng đổ mềm)
    const bench1 = { gx: b.gx + 2.38, gy: b.gy + 0.86, dir: 'v' };
    const bench2 = { gx: b.gx + 1.56, gy: b.gy + 1.78, dir: 'h' };
    for (const bench of [bench1, bench2]) {
      drawables.push({
        sortKey: bench.gx + bench.gy + 0.1,
        draw: (ctx) => drawParkWoodenBench(ctx, bench.gx, bench.gy, 5.4, bench.dir),
      });
    }

    // 6.5 Ba Bồn Hoa Nhỏ xinh xắn
    const beds = [
      { gx: b.gx + 0.62, gy: b.gy + 1.76, c1: '#F7B4C6', c2: '#FAE28C', c3: '#FFFDF8' },
      { gx: b.gx + 2.52, gy: b.gy + 1.72, c1: '#D8C3F0', c2: '#F7B4C6', c3: '#FFFDF8' },
      { gx: b.gx + 2.28, gy: b.gy + 0.42, c1: '#FAE28C', c2: '#FFFDF8', c3: '#F7B4C6' },
    ];
    beds.forEach((bed, idx) => {
      drawables.push({
        sortKey: bed.gx + bed.gy + 0.05,
        draw: (ctx) => drawParkFlowerPlanter(ctx, bed.gx, bed.gy, 5.4, bed, t + idx),
      });
    });

    // 6.6 Biển gỗ Công Viên + 2 trụ đèn đá thấp phát sáng ban đêm
    const signGx = b.gx + 1.15;
    const signGy = b.gy + 0.30;
    drawables.push({
      sortKey: signGx + signGy + 0.12,
      draw: (ctx) => drawParkSignboard(ctx, signGx, signGy, 5.4, isLit),
    });

    const parkLamps = [
      { gx: b.gx + 0.44, gy: b.gy + 0.34 },
      { gx: b.gx + 2.66, gy: b.gy + 1.24 },
    ];
    for (const lp of parkLamps) {
      drawables.push({
        sortKey: lp.gx + lp.gy + 0.12,
        draw: (ctx) => drawParkGardenLamp(ctx, lp.gx, lp.gy, 5.4, isLit),
      });
    }
  }

  function drawParkSakuraTree(ctx, gx, gy, elev, t) {
    const pt = iso(gx, gy, elev);
    const sway = Math.sin(t * 1.45 + gx) * 1.6;

    // Bóng đổ tán cây mềm dưới thảm cỏ
    drawSoftShadowEllipse(ctx, pt.x + 5, pt.y + 3, 28, 13.5);

    ctx.save();
    setOutline(ctx, ART.outlineWidth);

    // Thân cây & nhánh chữ Y (2 sắc độ gỗ ấm)
    ctx.fillStyle = '#9C725A';
    ctx.beginPath();
    ctx.moveTo(pt.x - 5.5, pt.y + 1);
    ctx.quadraticCurveTo(pt.x - 4.2, pt.y - 16, pt.x - 8.5, pt.y - 29);
    ctx.lineTo(pt.x - 3.5, pt.y - 31);
    ctx.quadraticCurveTo(pt.x, pt.y - 22, pt.x + 4.5, pt.y - 31);
    ctx.lineTo(pt.x + 9.2, pt.y - 28.5);
    ctx.quadraticCurveTo(pt.x + 4.5, pt.y - 16, pt.x + 5.8, pt.y + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mảng bóng thân phải
    ctx.fillStyle = '#7E5A46';
    ctx.beginPath();
    ctx.moveTo(pt.x + 1, pt.y - 20);
    ctx.quadraticCurveTo(pt.x + 3.5, pt.y - 10, pt.x + 4.8, pt.y);
    ctx.lineTo(pt.x + 1.2, pt.y);
    ctx.closePath();
    ctx.fill();

    // Tán hoa anh đào 3 sắc độ hồng phấn bồng bềnh
    const cx = pt.x + sway;
    const cy = pt.y - 41;

    // Lớp bóng dưới (#DF8DA2)
    ctx.fillStyle = '#DF8DA2';
    for (const [ox, oy, r] of [[-17, 7, 13.5], [16, 8, 13.2], [0, 12, 13.8]]) {
      ctx.beginPath();
      ctx.arc(cx + ox * 0.92, cy + oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Lớp tán chính hồng phấn (#F4AEBF)
    ctx.fillStyle = '#F4AEBF';
    for (const [ox, oy, r] of [[-12, -1, 14.2], [13, 0, 13.8], [0, -8, 16.5]]) {
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Lớp sáng highlight hồng kem (#FDE1E9)
    ctx.fillStyle = '#FDE1E9';
    ctx.beginPath();
    ctx.arc(cx - 5.5, cy - 12.5, 9.8, 0, Math.PI * 2);
    ctx.arc(cx + 8.5, cy - 6.2, 6.8, 0, Math.PI * 2);
    ctx.arc(cx - 14, cy - 3.5, 6.0, 0, Math.PI * 2);
    ctx.fill();

    // Cánh hoa anh đào hồng phấn rơi bay chậm rãi
    for (let i = 0; i < 5; i++) {
      const cyc = (t * 0.28 + i * 0.21) % 1;
      const px = cx - 22 + ((i * 13) % 44) + Math.sin(cyc * 7 + i) * 7;
      const py = cy + 6 + cyc * 42;
      ctx.save();
      ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.92;
      ctx.translate(px, py);
      ctx.rotate(cyc * 5 + i);
      ctx.fillStyle = i % 2 === 0 ? '#FAD2DC' : '#F49FB5';
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.7, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawMiniFountain(ctx, gx, gy, elev, t, isLit) {
    const pt = iso(gx, gy, elev);

    // Bóng đổ mềm dưới bể đá
    drawSoftShadowEllipse(ctx, pt.x + 2.5, pt.y + 3.5, 25, 12.5);

    ctx.save();
    setOutline(ctx, ART.outlineWidth);

    // Thành bể ngoài 3 sắc độ đá xám kem
    ctx.fillStyle = '#CFC7BA';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 1.5, 22, 11.2, 0, 0, Math.PI);
    ctx.lineTo(pt.x - 22, pt.y - 8);
    ctx.lineTo(pt.x + 22, pt.y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Miệng vành đá sáng phía trên
    ctx.fillStyle = '#F2EDE4';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 8.2, 22, 11.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mặt nước xanh ngọc pastel bên trong bể
    ctx.fillStyle = isLit ? '#B7E7E2' : '#96DAEB';
    setOutline(ctx, 1.25);
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 8.0, 17.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gợn sóng đồng tâm động trên mặt nước
    const rProg = (t * 0.85) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rProg) * 0.78})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 8.0, 4 + rProg * 12, 2 + rProg * 5.6, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Trụ giữa đài phun nước 2 tầng đá
    setOutline(ctx, 1.5);
    ctx.fillStyle = '#DED7CA';
    ctx.beginPath();
    roundRectPath(ctx, pt.x - 4.2, pt.y - 24, 8.4, 16, 3);
    ctx.fill();
    ctx.stroke();

    // Bát đá tầng trên
    ctx.fillStyle = '#F2EDE4';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 23.5, 9.8, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A8E5F2';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 23.8, 7.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Chóp vòi phun nhỏ
    ctx.fillStyle = '#E6DFD3';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - 27.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4 tia nước cong mềm động bắn từ chóp xuống mặt bể
    const arcs = [
      { dx: -11.5, dy: -8.5, peak: -38 },
      { dx: 11.5,  dy: -8.5, peak: -38 },
      { dx: -6.5,  dy: -5.5, peak: -36 },
      { dx: 6.5,   dy: -5.5, peak: -36 },
    ];
    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i];
      const wobble = Math.sin(t * 5.5 + i * 1.4) * 1.1;
      ctx.strokeStyle = 'rgba(214, 246, 255, 0.92)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - 28.5);
      ctx.quadraticCurveTo(pt.x + a.dx * 0.55, pt.y + a.peak + wobble, pt.x + a.dx, pt.y + a.dy);
      ctx.stroke();

      // Bọt nước trắng bắn nhẹ tại điểm rơi
      const dropR = 1.6 + Math.sin(t * 7 + i * 2) * 0.7;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x + a.dx, pt.y + a.dy, Math.max(1, dropR), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParkWoodenBench(ctx, gx, gy, elev, dir) {
    const isH = dir === 'h';
    const w = isH ? 0.94 : 0.42;
    const d = isH ? 0.42 : 0.94;
    const x0 = gx - w * 0.5;
    const y0 = gy - d * 0.5;

    // Bóng đổ mềm dưới ghế gỗ dài
    drawIsoQuad(ctx, x0 + 0.08, y0 + 0.09, w, d, ART.shadow, 0, elev);

    // Khung chân sắt gọn
    const legCols = { top: '#7F8694', left: '#6B7280', right: '#5B6270' };
    drawIsoBox(ctx, x0 + 0.06, y0 + 0.06, isH ? 0.12 : w - 0.12, isH ? d - 0.12 : 0.12, 6.2, legCols, 1.25, elev);
    drawIsoBox(
      ctx,
      isH ? x0 + w - 0.18 : x0 + 0.06,
      isH ? y0 + 0.06 : y0 + d - 0.18,
      isH ? 0.12 : w - 0.12,
      isH ? d - 0.12 : 0.12,
      6.2,
      legCols,
      1.25,
      elev
    );

    // Mặt ghế gỗ dài 3 sắc độ
    drawIsoBox(ctx, x0, y0, w, d, 3.8, {
      top: '#E7BE90',
      left: '#CE9F70',
      right: '#B08156',
    }, ART.outlineWidth, elev + 6.0);

    // Tựa lưng nan gỗ cao ấm áp
    if (isH) {
      drawIsoBox(ctx, x0, y0 + d - 0.11, w, 0.11, 9.5, {
        top: '#EFC99C',
        left: '#D6A87A',
        right: '#B8895E',
      }, 1.5, elev + 9.5);
    } else {
      drawIsoBox(ctx, x0 + w - 0.11, y0, 0.11, d, 9.5, {
        top: '#EFC99C',
        left: '#D6A87A',
        right: '#B8895E',
      }, 1.5, elev + 9.5);
    }
  }

  function drawParkFlowerPlanter(ctx, gx, gy, elev, bed, t) {
    const pt = iso(gx, gy, elev);
    drawSoftShadowEllipse(ctx, pt.x + 2, pt.y + 2.5, 17, 8.2);

    ctx.save();
    setOutline(ctx, 1.55);
    // Viền bồn hoa bằng đá/gỗ thấp 2 sắc độ
    ctx.fillStyle = '#D7CFC2';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 0.8, 15.5, 7.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#EFE9DE';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 3.2, 15.0, 7.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tán lá xanh 2 sắc độ bên trong bồn
    ctx.fillStyle = '#6FB464';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 4.2, 12.2, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#92CF81';
    ctx.beginPath();
    ctx.ellipse(pt.x - 2, pt.y - 5.4, 8.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Các bông hoa nhỏ pastel rung rinh
    const sway = Math.sin(t * 2.2) * 0.8;
    const blossoms = [
      [-6.5, -5.0, bed.c1],
      [-1.0, -7.8, bed.c2],
      [5.5, -5.6, bed.c3],
      [-3.5, -3.2, bed.c3],
      [2.8, -3.4, bed.c1],
    ];
    for (const [ox, oy, col] of blossoms) {
      ctx.fillStyle = col;
      setOutline(ctx, 0.95);
      ctx.beginPath();
      ctx.arc(pt.x + ox + sway, pt.y + oy, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParkSignboard(ctx, gx, gy, elev, isLit) {
    const pt = iso(gx, gy, elev);
    drawSoftShadowEllipse(ctx, pt.x + 1, pt.y + 2, 10, 4.5);

    ctx.save();
    setOutline(ctx, 1.5);
    // 2 trụ gỗ nhỏ
    ctx.fillStyle = '#9C7152';
    ctx.fillRect(pt.x - 8, pt.y - 16, 3, 16);
    ctx.fillRect(pt.x + 5, pt.y - 16, 3, 16);
    ctx.strokeRect(pt.x - 8, pt.y - 16, 3, 16);
    ctx.strokeRect(pt.x + 5, pt.y - 16, 3, 16);

    // Bảng tên công viên bo góc
    ctx.fillStyle = isLit ? '#FFF0BC' : '#FFF8EB';
    roundRectPath(ctx, pt.x - 16, pt.y - 26, 32, 14, 5);
    ctx.fill();
    setOutline(ctx, ART.outlineWidth);
    ctx.stroke();

    ctx.fillStyle = '#F29EB3';
    ctx.beginPath();
    ctx.arc(pt.x - 9.5, pt.y - 19, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ART.outline;
    ctx.font = '800 7.5px "Nunito", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PARK', pt.x - 4.5, pt.y - 18.8);
    ctx.restore();
  }

  function drawParkGardenLamp(ctx, gx, gy, elev, isLit) {
    const pt = iso(gx, gy, elev);
    drawSoftShadowEllipse(ctx, pt.x + 1.5, pt.y + 1.8, 6.5, 3.2);

    ctx.save();
    setOutline(ctx, 1.45);
    // Trụ đèn đá thấp ấm cúng
    ctx.fillStyle = '#CFC8BC';
    roundRectPath(ctx, pt.x - 3.2, pt.y - 16, 6.4, 16, 2);
    ctx.fill();
    ctx.stroke();

    // Lồng đèn phát sáng vàng ấm về đêm
    ctx.fillStyle = isLit ? '#FFE790' : '#F4F2EA';
    roundRectPath(ctx, pt.x - 4.4, pt.y - 23.5, 8.8, 8, 2.5);
    ctx.fill();
    ctx.stroke();

    // Mái chóp đèn cong nhẹ
    ctx.fillStyle = '#7E8694';
    ctx.beginPath();
    ctx.moveTo(pt.x - 6.8, pt.y - 23);
    ctx.lineTo(pt.x, pt.y - 28.5);
    ctx.lineTo(pt.x + 6.8, pt.y - 23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ==========================================================================
  // 7. CÔNG TRÌNH 3: TIỆM GIẶT SẤY (MẶT TIỀN XANH MINT NHẠT, CỬA KÍNH & MÁY GIẶT LỒNG TRÒN XOAY)
  // ==========================================================================
  function collectLaundryDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);
    const baseElev = 5.5;

    // 7.1 Thềm đá & lối nối vỉa hè + bóng đổ mềm
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.24);
        drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
          top: '#EFF7F4',
          left: '#D2E4DD',
          right: '#B9CFC6',
        }, ART.outlineWidth, 0);
      },
    });

    // 7.2 Khối Tiệm Giặt Sấy chính
    const bx = b.gx + 0.10;
    const by = b.gy + 0.12;
    const bw = b.w - 0.20;
    const bd = 1.48;
    const wallH = 49;

    drawables.push({
      sortKey: bx + bw * 0.55 + by + bd * 0.72,
      draw: (ctx) => {
        // Thân tiệm mặt tiền xanh mint nhạt (3 sắc độ sáng-trung-tối)
        drawIsoBox(ctx, bx, by, bw, bd, wallH, {
          top: '#E6F7F1',
          left: '#C7ECE0',
          right: '#98CEBC',
        }, ART.outlineWidth, baseElev);

        // Dải nhấn mint đậm hơn ở chân tường & viền trên mặt tiền
        drawSouthFacePanel(ctx, bx, by + bd, bw, baseElev, baseElev + 8.5, '#A5DCC9', 1.3);
        drawEastFacePanel(ctx, bx + bw, by, bd, baseElev, baseElev + 8.5, '#85BEA9', 1.3);
        drawSouthFacePanel(ctx, bx, by + bd, bw, baseElev + wallH - 7, baseElev + wallH, '#FFFDF8', 1.35);
        drawEastFacePanel(ctx, bx + bw, by, bd, baseElev + wallH - 7, baseElev + wallH, '#E6ECE9', 1.35);

        // Gờ mái bo trắng kem + mái bằng viền sạch
        drawIsoBox(ctx, bx - 0.08, by - 0.08, bw + 0.16, bd + 0.16, 6.2, {
          top: '#FFFDF8',
          left: '#E8F4EF',
          right: '#C9DED6',
        }, ART.outlineWidth, baseElev + wallH);
        drawIsoQuad(ctx, bx + 0.08, by + 0.08, bw - 0.16, bd - 0.16, '#B8E2D4', 1.1, baseElev + wallH + 6.2);

        // Ống thông gió tròn trên mái + bong bóng xà phòng pastel bay lên nhẹ nhàng
        drawIsoBox(ctx, bx + bw - 0.62, by + 0.24, 0.38, 0.38, 9, {
          top: '#E5EEF2',
          left: '#CBD8DE',
          right: '#B0C0C7',
        }, 1.35, baseElev + wallH + 6.2);
        const ventPt = iso(bx + bw - 0.43, by + 0.43, baseElev + wallH + 17);
        for (let i = 0; i < 4; i++) {
          const cyc = (t * 0.42 + i * 0.25) % 1;
          const bpx = ventPt.x + Math.sin(cyc * 6 + i * 2) * 6;
          const bpy = ventPt.y - cyc * 24;
          ctx.save();
          ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.85;
          ctx.fillStyle = 'rgba(220, 248, 255, 0.85)';
          ctx.strokeStyle = '#7FBCC9';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(bpx, bpy, 2.4 + (i % 2) * 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(bpx - 0.9, bpy - 0.9, 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // ===== KHUNG CỬA KÍNH LỚN NHÌN THẤY DÃY MÁY GIẶT LỒNG TRÒN XOAY NHẸ =====
        const winX = bx + 0.14;
        const winW = 1.78;
        const winZBot = baseElev + 8.5;
        const winZTop = baseElev + 36.5;

        // Khung viền cửa kính trắng kem sắc nét
        drawSouthFacePanel(ctx, winX - 0.05, by + bd + 0.005, winW + 0.10, winZBot - 1.5, winZTop + 1.8, '#FFFDF8', 1.65);

        // Nền nội thất bên trong tiệm nhìn xuyên qua cửa kính
        const innerPts = drawSouthFacePanel(
          ctx,
          winX,
          by + bd + 0.015,
          winW,
          winZBot,
          winZTop,
          isLit ? '#FFE79E' : '#F3FBF8',
          1.35
        );

        // Gạch nền bên trong tiệm (tạo chiều sâu không gian sau lớp kính)
        drawSouthFacePanel(
          ctx,
          winX + 0.02,
          by + bd + 0.018,
          winW - 0.04,
          winZBot,
          winZBot + 4.5,
          isLit ? '#F3D287' : '#D5ECE4',
          0
        );

        // Clip chính xác trong khung cửa kính để vẽ 3 máy giặt lồng tròn đang xoay nhẹ
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(innerPts[0].x, innerPts[0].y);
        ctx.lineTo(innerPts[1].x, innerPts[1].y);
        ctx.lineTo(innerPts[2].x, innerPts[2].y);
        ctx.lineTo(innerPts[3].x, innerPts[3].y);
        ctx.closePath();
        ctx.clip();

        const drumColors = [
          ['#F5A9BA', '#FCE394'],
          ['#9BD3EE', '#F7B5C6'],
          ['#B6E3B0', '#FAD69B'],
        ];
        const drumSpeeds = [2.35, -2.75, 2.05];

        for (let m = 0; m < 3; m++) {
          const mw = (winW - 0.18) / 3;
          const mx = winX + 0.06 + m * (mw + 0.03);
          const mzBot = winZBot + 1.2;
          const mzTop = winZBot + 21.5;

          // Thân vỏ máy giặt trắng kem 2 sắc độ
          drawSouthFacePanel(ctx, mx, by + bd + 0.02, mw, mzBot, mzTop, '#FFFDF9', 1.25);
          // Bảng điều khiển xanh mint phía trên máy giặt
          drawSouthFacePanel(ctx, mx + 0.02, by + bd + 0.022, mw - 0.04, mzTop - 4.4, mzTop - 0.6, '#B8E5D7', 0.95);

          // Đèn LED nhỏ nhấp nháy trên bảng điều khiển
          const ledPt = iso(mx + mw * 0.78, by + bd + 0.025, mzTop - 2.5);
          ctx.fillStyle = Math.sin(t * 4 + m * 2) > 0 ? '#6ED08A' : '#FAD675';
          ctx.beginPath();
          ctx.arc(ledPt.x, ledPt.y, 1.35, 0, Math.PI * 2);
          ctx.fill();

          // Tâm lồng giặt tròn chiếu theo mặt kính isometric
          const drumC = iso(mx + mw * 0.5, by + bd + 0.026, mzBot + 8.6);
          const rx = 7.4;
          const ry = 7.8;

          // Vành kim loại ngoài của cửa lồng tròn
          ctx.save();
          ctx.translate(drumC.x, drumC.y);
          // Nghiêng nhẹ theo góc mặt tiền isometric (~ +26.5° shear Y)
          ctx.transform(1, 0.34, 0, 1, 0, 0);

          setOutline(ctx, 1.3);
          ctx.fillStyle = '#D5E3E8';
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Lồng kính nước xanh pastel bên trong
          ctx.fillStyle = isLit ? '#CBEFF5' : '#9FD8EA';
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.74, ry * 0.74, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Quần áo pastel + bọt xà phòng đang XOAY NHẸ liên tục
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
          ctx.clip();

          const angle = t * drumSpeeds[m] + m * 1.7;
          ctx.rotate(angle);

          // 2 mảng quần áo màu pastel cuộn tròn
          ctx.fillStyle = drumColors[m][0];
          ctx.beginPath();
          ctx.arc(2.2, 0.8, 3.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = drumColors[m][1];
          ctx.beginPath();
          ctx.arc(-2.1, -1.3, 2.7, 0, Math.PI * 2);
          ctx.fill();

          // Dải bọt xà phòng trắng xoay theo lồng
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          ctx.arc(0, 0, rx * 0.44, 0.2, Math.PI * 1.15);
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(-1.8, 2.4, 1.5, 0, Math.PI * 2);
          ctx.arc(2.6, -2.0, 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Đốm phản quang kính trên cửa lồng tròn
          ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
          ctx.beginPath();
          ctx.ellipse(-2.0, -2.4, 2.0, 1.1, -0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Phủ lớp phản chiếu kính trong suốt chéo trên toàn bộ khung kính lớn
        const sh1 = lerpPt(innerPts[0], innerPts[1], 0.08);
        const sh2 = lerpPt(innerPts[0], innerPts[1], 0.22);
        const sh3 = lerpPt(innerPts[3], innerPts[2], 0.14);
        const sh4 = lerpPt(innerPts[3], innerPts[2], 0.0);
        fillPoly(ctx, [sh1, sh2, sh3, sh4], 'rgba(255, 255, 255, 0.26)', 0);

        const sh5 = lerpPt(innerPts[0], innerPts[1], 0.56);
        const sh6 = lerpPt(innerPts[0], innerPts[1], 0.64);
        const sh7 = lerpPt(innerPts[3], innerPts[2], 0.56);
        const sh8 = lerpPt(innerPts[3], innerPts[2], 0.48);
        fillPoly(ctx, [sh5, sh6, sh7, sh8], 'rgba(255, 255, 255, 0.18)', 0);
        ctx.restore();

        // Viền lại khung cửa kính lớn cho thật sắc nét
        fillPoly(ctx, innerPts, null, 1.5);

        // Cửa kính ra vào bên phải mặt tiền
        const doorX = bx + 2.04;
        const doorW = 0.58;
        drawSouthFacePanel(ctx, doorX, by + bd + 0.01, doorW, baseElev, baseElev + 35, '#FFFDF8', 1.6);
        drawSouthFacePanel(
          ctx,
          doorX + 0.08,
          by + bd + 0.02,
          doorW - 0.16,
          baseElev + 10,
          baseElev + 32.5,
          isLit ? ART.nightWindowFill : '#D5EFF7',
          1.25
        );
        // Biển nhỏ treo cửa kính
        const tagPt = iso(doorX + doorW * 0.5, by + bd + 0.03, baseElev + 23);
        ctx.fillStyle = '#97D4C0';
        setOutline(ctx, 1.0);
        ctx.fillRect(tagPt.x - 5.5, tagPt.y - 3, 11, 6);
        ctx.strokeRect(tagPt.x - 5.5, tagPt.y - 3, 11, 6);

        // Cửa sổ tròn kiểu lồng giặt trên tường hông phía Đông
        const sideC = iso(bx + bw + 0.02, by + bd * 0.52, baseElev + 26);
        ctx.save();
        ctx.translate(sideC.x, sideC.y);
        ctx.transform(1, -0.36, 0, 1, 0, 0);
        setOutline(ctx, 1.55);
        ctx.fillStyle = '#FFFDF8';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isLit ? ART.nightWindowFill : '#CBEAF3';
        ctx.beginPath();
        ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // ===== BIỂN HIỆU TIỆM GIẶT SẤY TRÊN MÁI =====
        const signPt = iso(bx + bw * 0.48, by + bd + 0.02, baseElev + wallH + 15);
        ctx.save();
        // Trụ đỡ biển
        setOutline(ctx, 2.0);
        ctx.beginPath();
        ctx.moveTo(signPt.x - 16, signPt.y + 8);
        ctx.lineTo(signPt.x - 16, signPt.y + 15);
        ctx.moveTo(signPt.x + 16, signPt.y + 8);
        ctx.lineTo(signPt.x + 16, signPt.y + 15);
        ctx.stroke();

        // Nền biển bo tròn pastel mint - kem
        ctx.fillStyle = '#8BCAB4';
        roundRectPath(ctx, signPt.x - 32, signPt.y - 12, 64, 24, 12);
        ctx.fill();
        setOutline(ctx, ART.outlineWidth);
        ctx.stroke();

        ctx.fillStyle = isLit ? '#FFF2BE' : '#FFFDF8';
        roundRectPath(ctx, signPt.x - 29.5, signPt.y - 9.5, 59, 19, 9.5);
        ctx.fill();
        setOutline(ctx, 1.2);
        ctx.stroke();

        // Biểu tượng lồng giặt mini bên trái biển
        const iconX = signPt.x - 18.5;
        const iconY = signPt.y;
        ctx.fillStyle = '#9AD9EA';
        setOutline(ctx, 1.25);
        ctx.beginPath();
        ctx.arc(iconX, iconY, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(iconX, iconY, 3.4, t * 2.5, t * 2.5 + Math.PI * 1.2);
        ctx.stroke();

        // Chữ LAUNDRY rõ nét
        ctx.fillStyle = ART.outline;
        ctx.font = '900 8.5px "Nunito", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('GIẶT SẤY', signPt.x - 9.5, signPt.y + 0.5);
        ctx.restore();
      },
    });

    // 7.3 Giỏ mây đựng khăn gấp pastel + ghế chờ nhỏ trước cửa tiệm
    drawables.push({
      sortKey: b.gx + 0.52 + b.gy + 1.84,
      draw: (ctx) => {
        const pt = iso(b.gx + 0.52, b.gy + 1.84, baseElev);
        drawSoftShadowEllipse(ctx, pt.x + 1.2, pt.y + 2, 10, 4.8);
        ctx.save();
        setOutline(ctx, 1.4);
        // Giỏ mây 2 sắc độ
        ctx.fillStyle = '#D9AE7E';
        ctx.beginPath();
        ctx.moveTo(pt.x - 7.5, pt.y - 9);
        ctx.lineTo(pt.x + 7.5, pt.y - 9);
        ctx.lineTo(pt.x + 6, pt.y + 0.5);
        ctx.lineTo(pt.x - 6, pt.y + 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Khăn gấp pastel hồng - kem - mint nhô lên trên giỏ
        for (const [ox, oy, col] of [[-3, -11, '#F6B8C6'], [2.8, -10.5, '#B2E4D3'], [0, -13, '#FFF8E8']]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(pt.x + ox, pt.y + oy, 4.8, 2.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      },
    });
  }

  // ==========================================================================
  // 8. CÔNG TRÌNH 4: PHÒNG GYM (CỬA KÍNH LỚN HIỆN ĐẠI, BIỂN QUẢ TẠ PASTEL, MÁI BẰNG GỌN)
  // ==========================================================================
  function collectGymDrawables(b, drawables, lightPhase, t) {
    const isLit = isNightOrDuskLit(lightPhase);
    const baseElev = 5.5;

    // 8.1 Nền thềm hiện đại & lối nối vỉa hè + bóng đổ mềm
    drawables.push({
      sortKey: b.gx + b.gy - 0.35,
      draw: (ctx) => {
        drawConnectingWalkway(ctx, b.walkwayConnect);
        drawSoftIsoGroundShadow(ctx, b.gx, b.gy, b.w, b.d, 0.24, 0.24);
        drawIsoBox(ctx, b.gx, b.gy, b.w, b.d, baseElev, {
          top: '#EDEAE4',
          left: '#D4CFC7',
          right: '#BDB7AD',
        }, ART.outlineWidth, 0);
      },
    });

    // 8.2 Khối Phòng Gym hiện đại mái bằng gọn gàng
    const bx = b.gx + 0.10;
    const by = b.gy + 0.12;
    const bw = b.w - 0.20;
    const bd = 1.48;
    const wallH = 50;

    drawables.push({
      sortKey: bx + bw * 0.55 + by + bd * 0.72,
      draw: (ctx) => {
        // Khối kiến trúc hiện đại 3 sắc độ đá kem sáng - ấm - bóng
        drawIsoBox(ctx, bx, by, bw, bd, wallH, {
          top: '#F7F3EC',
          left: '#EFEAE1',
          right: '#D4CCC0',
        }, ART.outlineWidth, baseElev);

        // Dải nhấn pastel san hô đào gọn gàng dọc viền trên tường
        drawSouthFacePanel(ctx, bx, by + bd, bw, baseElev + wallH - 8.5, baseElev + wallH - 2, '#F0B4A4', 1.3);
        drawEastFacePanel(ctx, bx + bw, by, bd, baseElev + wallH - 8.5, baseElev + wallH - 2, '#D99989', 1.3);

        // ===== MÁI BẰNG GỌN GÀNG (GIẬT CẤP HIỆN ĐẠI + GIẾNG TRỜI KÍNH) =====
        drawIsoBox(ctx, bx - 0.08, by - 0.08, bw + 0.16, bd + 0.16, 6.0, {
          top: '#FAF7F2',
          left: '#E4DFD6',
          right: '#C9C2B7',
        }, ART.outlineWidth, baseElev + wallH);

        // Sân mái bằng âm nhẹ màu xanh đá pastel 2 sắc độ
        drawIsoQuad(ctx, bx + 0.08, by + 0.08, bw - 0.16, bd - 0.16, '#8CA5B5', 1.25, baseElev + wallH + 6.0);
        drawIsoQuad(ctx, bx + 0.14, by + 0.14, bw - 0.28, bd - 0.28, '#9FB7C6', 0, baseElev + wallH + 6.0);

        // Ô cửa kính lấy sáng trần (skylight) gọn gàng trên mái bằng
        drawIsoBox(ctx, bx + 0.42, by + 0.34, 1.25, 0.72, 3.0, {
          top: isLit ? '#FFE79A' : '#CFE9F4',
          left: '#E8E3DA',
          right: '#CEC7BC',
        }, 1.35, baseElev + wallH + 6.0);
        // Thanh chia kính skylight
        const skA = iso(bx + 1.04, by + 0.34, baseElev + wallH + 9.0);
        const skB = iso(bx + 1.04, by + 1.06, baseElev + wallH + 9.0);
        setOutline(ctx, 1.2);
        ctx.beginPath();
        ctx.moveTo(skA.x, skA.y);
        ctx.lineTo(skB.x, skB.y);
        ctx.stroke();

        // Cục điều hòa mini gọn gàng ở góc phải mái bằng
        drawIsoBox(ctx, bx + bw - 0.66, by + 0.24, 0.44, 0.40, 8.5, {
          top: '#F5F2EC',
          left: '#DFDAD1',
          right: '#C6C0B6',
        }, 1.3, baseElev + wallH + 6.0);
        const fanPt = iso(bx + bw - 0.44, by + 0.65, baseElev + wallH + 10.2);
        ctx.fillStyle = '#7F8A96';
        ctx.beginPath();
        ctx.ellipse(fanPt.x, fanPt.y, 4.2, 3.4, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // ===== CỬA KÍNH LỚN HIỆN ĐẠI MẶT TIỀN =====
        const glassX = bx + 0.14;
        const glassW = bw - 0.28;
        const gZBot = baseElev + 2.0;
        const gZTop = baseElev + 37.5;

        // Khung nhôm tối hiện đại
        drawSouthFacePanel(ctx, glassX - 0.05, by + bd + 0.005, glassW + 0.10, gZBot - 1.5, gZTop + 1.5, '#665A54', 1.7);

        // Tấm kính lớn kịch sàn (ban ngày xanh trong hiện đại, ban đêm rực vàng ấm)
        const glassPts = drawSouthFacePanel(
          ctx,
          glassX,
          by + bd + 0.015,
          glassW,
          gZBot,
          gZTop,
          isLit ? ART.nightWindowFill : '#C8E6F2',
          1.35
        );

        // Vẽ nội thất máy tập gọn nhìn xuyên qua cửa kính lớn (clip bên trong kính)
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(glassPts[0].x, glassPts[0].y);
        ctx.lineTo(glassPts[1].x, glassPts[1].y);
        ctx.lineTo(glassPts[2].x, glassPts[2].y);
        ctx.lineTo(glassPts[3].x, glassPts[3].y);
        ctx.closePath();
        ctx.clip();

        // Dải sàn tập thể thao bên trong
        drawSouthFacePanel(ctx, glassX, by + bd + 0.018, glassW, gZBot, gZBot + 5.5, isLit ? '#EBC97F' : '#9EB8C4', 0);

        // 2 máy chạy bộ hiện đại bên trái phòng gym (có thanh chạy nhẹ)
        for (let i = 0; i < 2; i++) {
          const tx = glassX + 0.22 + i * 0.56;
          const baseA = iso(tx, by + bd + 0.022, gZBot + 3.5);
          const baseB = iso(tx + 0.38, by + bd + 0.022, gZBot + 3.5);
          const handleTop = iso(tx + 0.34, by + bd + 0.022, gZBot + 17.5);
          const handleMid = iso(tx + 0.24, by + bd + 0.022, gZBot + 15.0);

          ctx.strokeStyle = isLit ? '#855C3F' : '#586978';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(baseA.x, baseA.y);
          ctx.lineTo(baseB.x, baseB.y);
          ctx.lineTo(handleTop.x, handleTop.y);
          ctx.lineTo(handleMid.x, handleMid.y);
          ctx.stroke();

          // Màn hình LED máy chạy bộ
          ctx.fillStyle = '#9EDBC8';
          ctx.beginPath();
          ctx.arc(handleTop.x, handleTop.y, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Giá tạ pastel + bóng tập Yoga bên phải phòng gym
        const rackX = glassX + 1.56;
        drawSouthFacePanel(ctx, rackX, by + bd + 0.022, 0.52, gZBot + 4, gZBot + 12.5, isLit ? '#B88159' : '#738594', 1.1);
        for (let k = 0; k < 3; k++) {
          const dp = iso(rackX + 0.10 + k * 0.16, by + bd + 0.025, gZBot + 11.5);
          ctx.fillStyle = k % 2 === 0 ? '#F2A39A' : '#9AD6C3';
          ctx.beginPath();
          ctx.arc(dp.x, dp.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Bóng tập yoga hồng phấn nhún nhẹ
        const ballPt = iso(glassX + 2.26, by + bd + 0.024, gZBot + 7 + Math.abs(Math.sin(t * 2.1)) * 1.4);
        ctx.fillStyle = '#F4B1C0';
        setOutline(ctx, 1.1);
        ctx.beginPath();
        ctx.arc(ballPt.x, ballPt.y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Đèn thả trần bên trong phòng gym
        for (const lx of [glassX + 0.55, glassX + 1.32, glassX + 2.05]) {
          const topL = iso(lx, by + bd + 0.022, gZTop);
          const bulbL = iso(lx, by + bd + 0.022, gZTop - 6.5);
          setOutline(ctx, 1.1);
          ctx.beginPath();
          ctx.moveTo(topL.x, topL.y);
          ctx.lineTo(bulbL.x, bulbL.y);
          ctx.stroke();
          ctx.fillStyle = isLit ? '#FFF6CC' : '#F4EFE7';
          ctx.beginPath();
          ctx.arc(bulbL.x, bulbL.y + 1.5, 3.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Vệt phản xạ kính lớn hiện đại (ban ngày rõ hơn, ban đêm dịu lại)
        const sheenAlpha = isLit ? 0.14 : 0.34;
        const g1 = lerpPt(glassPts[0], glassPts[1], 0.10);
        const g2 = lerpPt(glassPts[0], glassPts[1], 0.24);
        const g3 = lerpPt(glassPts[3], glassPts[2], 0.16);
        const g4 = lerpPt(glassPts[3], glassPts[2], 0.02);
        fillPoly(ctx, [g1, g2, g3, g4], `rgba(255, 255, 255, ${sheenAlpha})`, 0);

        const g5 = lerpPt(glassPts[0], glassPts[1], 0.62);
        const g6 = lerpPt(glassPts[0], glassPts[1], 0.72);
        const g7 = lerpPt(glassPts[3], glassPts[2], 0.64);
        const g8 = lerpPt(glassPts[3], glassPts[2], 0.54);
        fillPoly(ctx, [g5, g6, g7, g8], `rgba(255, 255, 255, ${(sheenAlpha * 0.75).toFixed(2)})`, 0);
        ctx.restore();

        // Khung chia ô kính dọc thanh mảnh (3 khoang kính hiện đại + cửa đẩy ở giữa)
        setOutline(ctx, 1.55);
        for (const frac of [0.34, 0.66]) {
          const topM = iso(glassX + glassW * frac, by + bd + 0.02, gZTop);
          const botM = iso(glassX + glassW * frac, by + bd + 0.02, gZBot);
          ctx.beginPath();
          ctx.moveTo(topM.x, topM.y);
          ctx.lineTo(botM.x, botM.y);
          ctx.stroke();
        }
        // Tay nắm cửa kính đôi ở giữa
        for (const dx of [-0.04, 0.04]) {
          const hA = iso(glassX + glassW * 0.5 + dx, by + bd + 0.03, gZBot + 17);
          const hB = iso(glassX + glassW * 0.5 + dx, by + bd + 0.03, gZBot + 11);
          setOutline(ctx, 1.8);
          ctx.beginPath();
          ctx.moveTo(hA.x, hA.y);
          ctx.lineTo(hB.x, hB.y);
          ctx.stroke();
        }

        // Cửa kính lớn hông phía Đông
        drawEastFacePanel(ctx, bx + bw + 0.01, by + 0.24, bd - 0.48, baseElev + 9, baseElev + 36, '#665A54', 1.55);
        drawEastFacePanel(
          ctx,
          bx + bw + 0.02,
          by + 0.30,
          bd - 0.60,
          baseElev + 10.5,
          baseElev + 34.5,
          isLit ? ART.nightWindowFill : '#BEE0EE',
          1.25
        );

        // ===== BIỂN HIỆU HÌNH QUẢ TẠ PASTEL TRÊN MÁI BẰNG =====
        const signPt = iso(bx + bw * 0.50, by + bd + 0.04, baseElev + wallH + 16);
        ctx.save();
        // Chân trụ gắn mái bằng
        setOutline(ctx, 2.1);
        ctx.beginPath();
        ctx.moveTo(signPt.x - 15, signPt.y + 7);
        ctx.lineTo(signPt.x - 15, signPt.y + 15);
        ctx.moveTo(signPt.x + 15, signPt.y + 7);
        ctx.lineTo(signPt.x + 15, signPt.y + 15);
        ctx.stroke();

        // Thanh cầm ngang ở giữa quả tạ
        ctx.fillStyle = isLit ? '#FFF2BE' : '#F6E7C8';
        roundRectPath(ctx, signPt.x - 24, signPt.y - 5.5, 48, 11, 5);
        ctx.fill();
        setOutline(ctx, ART.outlineWidth);
        ctx.stroke();

        // Đĩa tạ bên TRÁI (2 bánh tạ pastel san hô & mint, tô 2 sắc độ)
        ctx.fillStyle = '#E69187';
        roundRectPath(ctx, signPt.x - 36, signPt.y - 10, 8, 20, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F3ACA2';
        roundRectPath(ctx, signPt.x - 29.5, signPt.y - 14, 9.5, 28, 4.5);
        ctx.fill();
        ctx.stroke();
        // Mảng sáng highlight đĩa trái
        ctx.fillStyle = '#FAC7BF';
        roundRectPath(ctx, signPt.x - 28, signPt.y - 11.5, 3.2, 18, 1.6);
        ctx.fill();

        // Đĩa tạ bên PHẢI (2 bánh tạ pastel mint & san hô, tô 2 sắc độ)
        ctx.fillStyle = '#7DBCA8';
        roundRectPath(ctx, signPt.x + 28, signPt.y - 10, 8, 20, 4);
        ctx.fill();
        setOutline(ctx, ART.outlineWidth);
        ctx.stroke();

        ctx.fillStyle = '#9ED8C5';
        roundRectPath(ctx, signPt.x + 20, signPt.y - 14, 9.5, 28, 4.5);
        ctx.fill();
        ctx.stroke();
        // Mảng sáng highlight đĩa phải
        ctx.fillStyle = '#C2EBDD';
        roundRectPath(ctx, signPt.x + 21.5, signPt.y - 11.5, 3.2, 18, 1.6);
        ctx.fill();

        // Nhãn chữ GYM ở giữa thanh quả tạ
        ctx.fillStyle = isLit ? '#FFF4C8' : '#FFFDF8';
        roundRectPath(ctx, signPt.x - 16.5, signPt.y - 8.5, 33, 17, 7.5);
        ctx.fill();
        setOutline(ctx, 1.45);
        ctx.stroke();

        ctx.fillStyle = ART.outline;
        ctx.font = '900 9.5px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GYM', signPt.x, signPt.y + 0.5);
        ctx.restore();
      },
    });

    // 8.3 Hai chậu cây hiện đại hai bên bậc thềm Phòng Gym
    for (const px of [b.gx + 0.34, b.gx + b.w - 0.34]) {
      const py = b.gy + 1.84;
      drawables.push({
        sortKey: px + py + 0.1,
        draw: (ctx) => {
          const pt = iso(px, py, baseElev);
          drawSoftShadowEllipse(ctx, pt.x + 1, pt.y + 1.8, 7.5, 3.6);
          ctx.save();
          setOutline(ctx, 1.4);
          // Chậu vuông xám kem hiện đại
          ctx.fillStyle = '#DED9D0';
          roundRectPath(ctx, pt.x - 5.5, pt.y - 8.5, 11, 9, 2.5);
          ctx.fill();
          ctx.stroke();
          // Lá cây lưỡi hổ xanh tươi 2 sắc độ
          ctx.fillStyle = '#5CA15C';
          ctx.beginPath();
          ctx.moveTo(pt.x - 3.5, pt.y - 8);
          ctx.lineTo(pt.x - 4.8, pt.y - 18);
          ctx.lineTo(pt.x - 1, pt.y - 8);
          ctx.moveTo(pt.x + 1, pt.y - 8);
          ctx.lineTo(pt.x + 4.8, pt.y - 17.5);
          ctx.lineTo(pt.x + 3.5, pt.y - 8);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#82C679';
          ctx.beginPath();
          ctx.moveTo(pt.x - 2, pt.y - 8);
          ctx.lineTo(pt.x, pt.y - 21);
          ctx.lineTo(pt.x + 2.2, pt.y - 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        },
      });
    }
  }

  // ==========================================================================
  // 9. CÔNG TRÌNH CHƯA MỞ KHÓA (BÃI ĐẤT CỎ GỌN + HÀNG RÀO GỖ THẤP + HUY HIỆU TRÒN)
  // ==========================================================================
  function drawLowWoodenFenceSegment(ctx, gx1, gy1, gx2, gy2) {
    const a = iso(gx1, gy1, 0);
    const b = iso(gx2, gy2, 0);
    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    const len = Math.hypot(b.x - a.x, b.y - a.y);

    // Bóng đổ mềm dưới hàng rào gỗ
    drawSoftShadowEllipse(ctx, midX + 2, midY + 2.6, Math.max(10, len * 0.48), 5.2);

    ctx.save();
    // 2 thanh ngang gỗ 2 sắc độ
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

    // Các trụ cọc gỗ thấp dọc đoạn rào (có bóng đậm phía cạnh)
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
      // Mũ trụ sáng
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

        // Nền cỏ 3 sắc độ gọn gàng
        drawIsoQuad(ctx, b.gx, b.gy, b.w, b.d, '#B6D58D', 1.4, 0);
        drawIsoQuad(ctx, b.gx + 0.12, b.gy + 0.12, b.w - 0.24, b.d - 0.24, '#CBE4A4', 0, 0);
        drawIsoQuad(ctx, b.gx + 0.34, b.gy + 0.30, b.w - 0.68, b.d - 0.60, '#D7ECB5', 0, 0);

        // Vài cụm cỏ nhỏ mềm trên bãi đất
        ctx.save();
        ctx.strokeStyle = '#89B467';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        const tufts = [
          [0.48, 0.52], [b.w - 0.52, 0.48], [0.56, b.d - 0.46], [b.w - 0.58, b.d - 0.50],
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

    // 9.2 Hàng rào gỗ thấp quây gọn 4 cạnh (chừa cổng nhỏ phía Bắc ra lối đi)
    const pad = 0.10;
    const x1 = b.gx + pad;
    const x2 = b.gx + b.w - pad;
    const y1 = b.gy + pad;
    const y2 = b.gy + b.d - pad;
    const midX = (x1 + x2) * 0.5;

    // Hàng rào sau (phía Bắc, chia 2 bên cổng vào)
    drawables.push({
      sortKey: x1 + y1 + 0.1,
      draw: (ctx) => {
        drawLowWoodenFenceSegment(ctx, x1, y1, midX - 0.42, y1);
        drawLowWoodenFenceSegment(ctx, midX + 0.42, y1, x2, y1);
      },
    });
    // Hàng rào hông Tây
    drawables.push({
      sortKey: x1 + (y1 + y2) * 0.5,
      draw: (ctx) => drawLowWoodenFenceSegment(ctx, x1, y1, x1, y2),
    });
    // Hàng rào hông Đông
    drawables.push({
      sortKey: x2 + (y1 + y2) * 0.5,
      draw: (ctx) => drawLowWoodenFenceSegment(ctx, x2, y1, x2, y2),
    });
    // Hàng rào trước (phía Nam)
    drawables.push({
      sortKey: midX + y2 + 0.15,
      draw: (ctx) => drawLowWoodenFenceSegment(ctx, x1, y2, x2, y2),
    });

    // 9.3 Huy hiệu tròn ghi điều kiện mở (Cấp sao thành phố + Số từ SRS Cấp 2+)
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
    const r = isHover ? 40 : 38;

    const curStars = getCityStars();
    const curSrs = getSrsLv2Count();
    const starMet = curStars >= b.reqStars;
    const srsMet = curSrs >= b.reqSrsLv2;

    // Bóng đổ mềm dưới huy hiệu tròn
    drawSoftShadowEllipse(ctx, center.x, center.y + 4, 29, 12.5);

    ctx.save();
    // Vòng ngoài huy hiệu tròn (viền nâu sô-cô-la 1.8px + vành vàng pastel)
    ctx.fillStyle = isHover ? '#FCE79E' : '#F4D889';
    setOutline(ctx, ART.outlineWidth);
    ctx.beginPath();
    ctx.arc(center.x, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Nền tròn bên trong kem ấm 2 sắc độ
    ctx.fillStyle = '#FFFDF7';
    setOutline(ctx, 1.35);
    ctx.beginPath();
    ctx.arc(center.x, cy, r - 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vệt sáng vòng cung phía trên huy hiệu
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(center.x, cy, r - 2.3, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();

    // Biểu tượng & tên công trình
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '13.5px sans-serif';
    ctx.fillText(b.icon, center.x, cy - 20);

    ctx.fillStyle = ART.outline;
    ctx.font = '800 9.5px "Nunito", sans-serif';
    ctx.fillText(b.name, center.x, cy - 7.5);

    // Đường kẻ chia mảnh
    ctx.strokeStyle = 'rgba(82, 59, 49, 0.18)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(center.x - 22, cy + 0.5);
    ctx.lineTo(center.x + 22, cy + 0.5);
    ctx.stroke();

    // Điều kiện 1: Cấp sao thành phố
    ctx.fillStyle = starMet ? '#4D8E49' : '#B86A2E';
    ctx.font = '800 9.2px "Nunito", sans-serif';
    ctx.fillText(`★ Cấp ${b.reqStars}${starMet ? ' ✓' : ''}`, center.x, cy + 9.5);

    // Điều kiện 2: Số từ đạt SRS Cấp 2+
    ctx.fillStyle = srsMet ? '#4D8E49' : '#6A5349';
    ctx.font = '800 8.5px "Nunito", sans-serif';
    const shownSrs = Math.min(curSrs, b.reqSrsLv2);
    ctx.fillText(`SRS 2+: ${shownSrs}/${b.reqSrsLv2}`, center.x, cy + 20.5);

    // Huy hiệu ổ khóa mini nằm gọn ở đỉnh vành tròn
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
  // 10. LỚP QUẦNG ÁNH SÁNG VÀNG ẤM BAN ĐÊM (radialGradient TỰ ĐỘNG KHI TRỜI TỐI)
  // ==========================================================================
  function renderPublicNightGlows(ctx, lightPhase) {
    const intensity = getWarmGlowStrength(lightPhase);
    if (intensity <= 0.02) return;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    for (const b of PUBLIC_BUILDINGS_A) {
      if (!isBuildingUnlocked(b)) continue;

      if (b.id === 'eatery') {
        const bx = b.gx + 0.08;
        const by = b.gy + 0.08;
        const bw = b.w - 0.16;
        const bd = 1.24;

        // Quầng sáng cửa sổ quầy mì
        const winGlow = iso(bx + 0.92, by + bd + 0.04, 27);
        drawWarmRadialGlow(ctx, winGlow.x, winGlow.y, 58, intensity);

        // Quầng sáng cửa ra vào
        const doorGlow = iso(bx + 2.24, by + bd + 0.04, 25);
        drawWarmRadialGlow(ctx, doorGlow.x, doorGlow.y, 40, intensity * 0.85);

        // Quầng sáng biển hiệu bát mì nóng
        const signGlow = iso(bx + bw * 0.46, by + bd + 0.06, 62);
        drawWarmRadialGlow(ctx, signGlow.x, signGlow.y, 50, intensity * 0.95);

        // Quầng sáng 2 đèn lồng dưới mái hiên + phản chiếu xuống sân bàn ghế
        for (const lx of [bx + 0.22, bx + bw - 0.22]) {
          const lp = iso(lx, by + bd + 0.50, 23);
          drawWarmRadialGlow(ctx, lp.x, lp.y, 34, intensity * 0.8);
        }
        const patioGlow = iso(b.gx + b.w * 0.5, b.gy + 1.68, 6);
        drawWarmRadialGlow(ctx, patioGlow.x, patioGlow.y, 68, intensity * 0.45, 0.52);
      } else if (b.id === 'park') {
        // Quầng sáng biển gỗ Công Viên
        const signGlow = iso(b.gx + 1.15, b.gy + 0.30, 24);
        drawWarmRadialGlow(ctx, signGlow.x, signGlow.y, 38, intensity * 0.82);

        // Quầng sáng 2 trụ đèn vườn hắt lên thảm cỏ & đài phun nước
        for (const lp of [
          { gx: b.gx + 0.44, gy: b.gy + 0.34 },
          { gx: b.gx + 2.66, gy: b.gy + 1.24 },
        ]) {
          const pTop = iso(lp.gx, lp.gy, 24);
          const pGnd = iso(lp.gx, lp.gy, 5.4);
          drawWarmRadialGlow(ctx, pTop.x, pTop.y, 44, intensity * 0.92);
          drawWarmRadialGlow(ctx, pGnd.x, pGnd.y, 42, intensity * 0.4, 0.52);
        }

        // Ánh sáng dịu phản chiếu mặt nước đài phun nước mini
        const fPt = iso(b.gx + b.w * 0.52, b.gy + b.d * 0.52, 13);
        drawWarmRadialGlow(ctx, fPt.x, fPt.y, 42, intensity * 0.38, 0.6);
      } else if (b.id === 'laundry') {
        const bx = b.gx + 0.10;
        const by = b.gy + 0.12;
        const bw = b.w - 0.20;
        const bd = 1.48;

        // Quầng sáng rực rỡ từ khung cửa kính lớn dãy máy giặt
        const winL = iso(bx + 0.65, by + bd + 0.04, 28);
        const winR = iso(bx + 1.55, by + bd + 0.04, 28);
        drawWarmRadialGlow(ctx, winL.x, winL.y, 58, intensity * 0.95);
        drawWarmRadialGlow(ctx, winR.x, winR.y, 54, intensity * 0.9);

        // Quầng sáng cửa kính ra vào & cửa sổ tròn hông Đông
        const doorPt = iso(bx + 2.33, by + bd + 0.04, 24);
        drawWarmRadialGlow(ctx, doorPt.x, doorPt.y, 38, intensity * 0.8);
        const sidePt = iso(bx + bw + 0.04, by + bd * 0.52, 31);
        drawWarmRadialGlow(ctx, sidePt.x, sidePt.y, 34, intensity * 0.72);

        // Quầng sáng biển hiệu Tiệm Giặt Sấy trên mái
        const signPt = iso(bx + bw * 0.48, by + bd + 0.02, 69);
        drawWarmRadialGlow(ctx, signPt.x, signPt.y, 56, intensity * 0.95);

        // Ánh sáng vàng ấm trải xuống vỉa hè trước cửa kính
        const spill = iso(bx + 1.15, by + bd + 0.36, 5.5);
        drawWarmRadialGlow(ctx, spill.x, spill.y, 64, intensity * 0.42, 0.5);
      } else if (b.id === 'gym') {
        const bx = b.gx + 0.10;
        const by = b.gy + 0.12;
        const bw = b.w - 0.20;
        const bd = 1.48;

        // Quầng sáng tỏa từ mặt tiền cửa kính lớn hiện đại
        const gL = iso(bx + 0.78, by + bd + 0.04, 26);
        const gR = iso(bx + bw - 0.78, by + bd + 0.04, 26);
        drawWarmRadialGlow(ctx, gL.x, gL.y, 60, intensity * 0.95);
        drawWarmRadialGlow(ctx, gR.x, gR.y, 60, intensity * 0.95);

        // Quầng sáng cửa kính hông Đông & giếng trời mái bằng
        const sidePt = iso(bx + bw + 0.04, by + bd * 0.50, 27);
        drawWarmRadialGlow(ctx, sidePt.x, sidePt.y, 44, intensity * 0.78);
        const skyPt = iso(bx + 1.04, by + 0.70, 64);
        drawWarmRadialGlow(ctx, skyPt.x, skyPt.y, 46, intensity * 0.58, 0.62);

        // Quầng sáng biển hiệu hình quả tạ pastel trên mái
        const signPt = iso(bx + bw * 0.50, by + bd + 0.04, 71);
        drawWarmRadialGlow(ctx, signPt.x, signPt.y, 60, intensity * 0.98);

        // Ánh sáng hắt xuống bậc thềm trước phòng gym
        const spill = iso(bx + bw * 0.5, by + bd + 0.38, 5.5);
        drawWarmRadialGlow(ctx, spill.x, spill.y, 70, intensity * 0.44, 0.5);
      }
    }

    ctx.restore();
  }

  // ==========================================================================
  // 11. PIPELINE THU THẬP DRAWABLES & TƯƠNG TÁC NHẸ KHÔNG XUNG ĐỘT CAMERA/PHÍM
  // ==========================================================================
  function collectPublicDrawables(drawables, lightPhase) {
    const t = getTimeSec();
    for (const b of PUBLIC_BUILDINGS_A) {
      if (!isBuildingUnlocked(b)) {
        collectLockedPublicDrawables(b, drawables, t);
        continue;
      }
      if (b.id === 'eatery') collectEateryDrawables(b, drawables, lightPhase, t);
      else if (b.id === 'park') collectParkDrawables(b, drawables, lightPhase, t);
      else if (b.id === 'laundry') collectLaundryDrawables(b, drawables, lightPhase, t);
      else if (b.id === 'gym') collectGymDrawables(b, drawables, lightPhase, t);
    }
  }

  function findBuildingAtIso(gx, gy, pad = 0.06) {
    for (const b of PUBLIC_BUILDINGS_A) {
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
    if (!canvas || canvas._publicArtABound) return;
    canvas._publicArtABound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener(
      'pointermove',
      (e) => {
        const eng = global.TownEngine;
        if (!eng || typeof eng.screenToWorld !== 'function' || typeof eng.worldToIso !== 'function') return;
        const w = eng.screenToWorld(e.clientX, e.clientY);
        const isoPt = eng.worldToIso(w.x, w.y);
        const isoUp = eng.worldToIso(w.x, w.y + 30);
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
        const isoUp = eng.worldToIso(w.x, w.y + 30);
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

  global.PublicArtA = {
    buildings: PUBLIC_BUILDINGS_A,
    isUnlocked: (id) => {
      const b = PUBLIC_BUILDINGS_A.find((item) => item.id === id);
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
      for (const b of PUBLIC_BUILDINGS_A) manualUnlockOverrides.set(b.id, true);
    },
    resetOverrides: () => {
      manualUnlockOverrides.clear();
    },
    setRequirement: (id, req) => {
      const b = PUBLIC_BUILDINGS_A.find((item) => item.id === id);
      if (!b || !req) return;
      if (Number.isFinite(req.stars)) b.reqStars = Math.max(1, Math.floor(req.stars));
      if (Number.isFinite(req.srsLv2)) b.reqSrsLv2 = Math.max(0, Math.floor(req.srsLv2));
    },
    getBuildingAt: findBuildingAtIso,
    register: registerWithTownEngine,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
