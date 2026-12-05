/**
 * ============================================================================
 * COZY APARTMENT — 2.5D COZY CEL-SHADED DECORATION & 4 FACILITIES (town-map.js)
 * ============================================================================
 * Phiên bản đồng bộ hoàn toàn với building.js mới (Cozy Cel-Shaded 2.5D):
 *  1. Tuyệt đối không ghi đè hay cản trở camera.zoom, wheel và điều khiển
 *     phím mũi tên (↑ ↓ ← →) / WASD / D-pad của building.js.
 *  2. Mỹ thuật Cozy Cel-Shaded 2.5D đồng bộ 100% cho 4 Khu Tiện Ích & 4 loại Cây:
 *     - Viền nâu sô-cô-la ấm #523B31 mảnh mượt (không dùng viền đen hay màu neon).
 *     - Mọi công trình & cây trang trí đều có bóng đổ mềm dưới đất rgba(62, 54, 72, 0.16)
 *       và tô 2–3 sắc độ sáng–tối rõ khối.
 *     - 4 Khu Tiện Ích: Quầy Lễ Tân & Giao Hàng (Lv.1), Tiệm Giặt Sấy (Lv.2),
 *       Quán Cà Phê & Ăn Uống (Lv.3), Phòng Gym & Yoga (Lv.5).
 *     - Khi trời chuyển Chiều / Tối, bảng hiệu, đèn dây & cửa sổ của 4 khu tiện ích
 *       tự động phát quầng ánh sáng vàng ấm (radialGradient) lung linh, ấm cúng.
 *  3. Bảo toàn tuyệt đối localStorage cũ (lưu tách biệt tại cozy_apt_town_map_v1).
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH TRANG TRÍ CÂY CẢNH & 4 KHU TIỆN ÍCH 2.5D (TOWN_MAP_CONFIG)
  // ==========================================================================
  const TOWN_MAP_CONFIG = {
    storageKey: 'cozy_apt_town_map_v1',

    palette: {
      outline: '#523B31',               // Viền nâu sô-cô-la ấm mảnh mượt
      shadow: 'rgba(62, 54, 72, 0.16)', // Bóng đổ mềm bán trong suốt đồng bộ building.js
      plazaFill: '#F4E9CC',             // Nền lát kem cát ấm đồng bộ lối đi building.js
      plazaBorder: '#DFCFA8',
      plazaLocked: '#DCE1C6',
      milk: '#FFFDF9',
      cream: '#FAF6F0',
      sage: '#9DC095',
      sageSoft: '#EBF4E8',
      peach: '#F3C6C6',
      peachSoft: '#FBEFEF',
      butter: '#F6DF9B',
      woodTop: '#CFA67C',
      woodShade: '#B68A61',
      woodPost: '#7D5C43',
    },

    // 4 mẫu cây trang trí dọc vỉa hè cho thanh chọn "Trang trí phố"
    treeStyles: [
      {
        id: 'pine',
        name: 'Cây thông xanh',
        shortName: 'Thông xanh',
        icon: '🌲',
        swatch: '#79BC6E',
        desc: 'Tán thông 3 tầng 2 sắc độ sáng–tối xanh mát dọc vỉa hè.',
      },
      {
        id: 'sakura',
        name: 'Cây hoa anh đào hồng',
        shortName: 'Anh đào hồng',
        icon: '🌸',
        swatch: '#F2A8B8',
        desc: 'Hoa anh đào hồng phấn bồng bềnh kèm cánh hoa rơi dịu.',
      },
      {
        id: 'pastelCream',
        name: 'Cây kem pastel',
        shortName: 'Kem pastel',
        icon: '🍦',
        swatch: '#F6DFB4',
        desc: 'Tán tròn 2 tầng sắc kem bơ, dâu & bạc hà dịu mắt.',
      },
      {
        id: 'flowerBush',
        name: 'Bụi hoa nhỏ',
        shortName: 'Bụi hoa nhỏ',
        icon: '🌼',
        swatch: '#A7D392',
        desc: 'Bụi lá cắt tỉa tròn xinh xắn điểm hoa pastel quanh lối đi.',
      },
    ],

    // 25 vị trí cây cảnh dọc vỉa hè & công viên — đã căn né trọn nhà, bồn hoa, đèn, ghế & 4 tiện ích
    sidewalkTreeSpots: [
      // Dọc vỉa hè phía Bắc đại lộ trung tâm (gy = 6.06..6.08)
      { gx: 1.10, gy: 6.08, size: 0.94, tone: 0 },
      { gx: 4.85, gy: 6.06, size: 0.92, tone: 1 },
      { gx: 8.65, gy: 6.06, size: 0.94, tone: 2 },
      { gx: 12.26, gy: 6.06, size: 0.92, tone: 0 },
      { gx: 16.45, gy: 6.08, size: 0.94, tone: 1 },
      { gx: 19.45, gy: 6.08, size: 0.90, tone: 2 },
      { gx: 21.05, gy: 6.08, size: 0.98, tone: 0 },

      // Dọc vỉa hè phía Nam đại lộ trung tâm (gy = 10.12)
      { gx: 0.85, gy: 10.12, size: 0.95, tone: 1 },
      { gx: 4.18, gy: 10.12, size: 0.89, tone: 2 },
      { gx: 5.52, gy: 10.12, size: 0.93, tone: 0 },
      { gx: 7.98, gy: 10.12, size: 0.90, tone: 1 },
      { gx: 9.32, gy: 10.12, size: 0.96, tone: 2 },
      { gx: 11.98, gy: 10.12, size: 0.91, tone: 0 },
      { gx: 16.35, gy: 10.12, size: 0.95, tone: 1 },
      { gx: 19.55, gy: 10.12, size: 0.92, tone: 2 },
      { gx: 21.05, gy: 10.12, size: 0.98, tone: 0 },

      // Hàng cây viền công viên quanh thị trấn (cân đối, không chạm scenicTrees của building.js)
      { gx: 0.55, gy: 1.25, size: 1.04, tone: 0 },
      { gx: 2.95, gy: 1.20, size: 0.96, tone: 1 },
      { gx: 4.85, gy: 1.15, size: 0.92, tone: 2 },
      { gx: 20.65, gy: 5.15, size: 0.94, tone: 1 },
      { gx: 0.55, gy: 14.75, size: 1.02, tone: 0 },
      { gx: 2.95, gy: 14.85, size: 0.95, tone: 2 },
      { gx: 4.85, gy: 14.85, size: 0.96, tone: 1 },
      { gx: 8.55, gy: 14.85, size: 0.94, tone: 0 },
      { gx: 20.55, gy: 14.25, size: 1.04, tone: 2 },
    ],

    // 4 Khu Tiện Ích 2.5D quanh ngã tư khu phố
    facilities: [
      {
        id: 'reception',
        name: 'Quầy Lễ Tân & Trạm Giao Hàng',
        shortName: 'Lễ Tân & Giao Hàng',
        icon: '🛎️',
        unlockLevel: 1,
        gx: 9.75,
        gy: 0.35,
        w: 2.45,
        d: 1.75,
        walkwaySide: 'east',
        maxLevel: 3,
        upgradeCosts: [0, 90, 210],
        rentBoostPct: [4, 10, 18],
        heartBonus: [0, 5, 10],
        passiveCoinsPerMin: [2, 5, 9],
        desc: 'Đón tiếp khách thuê, giữ chìa khóa và nhận bưu kiện giao nhanh cho cả khu phố.',
        levelNotes: ['Quầy gỗ ấm áp cơ bản', 'Mở rộng kệ bưu kiện & đèn lồng', 'Sảnh boutique sáng đèn lung linh'],
      },
      {
        id: 'laundry',
        name: 'Tiệm Giặt Sấy Tự Động',
        shortName: 'Giặt Sấy',
        icon: '🫧',
        unlockLevel: 2,
        gx: 9.75,
        gy: 14.35,
        w: 2.45,
        d: 1.75,
        walkwaySide: 'east',
        maxLevel: 3,
        upgradeCosts: [0, 110, 250],
        rentBoostPct: [5, 12, 20],
        heartBonus: [0, 6, 12],
        passiveCoinsPerMin: [2, 6, 10],
        desc: 'Hệ thống máy giặt sấy cửa trước êm ái, quần áo thơm mùi nắng sớm 24/7.',
        levelNotes: ['Máy giặt lồng xoay tự động', 'Thêm máy sấy & đèn bảng hiệu', 'Tiệm giặt ủi cao cấp thơm dịu'],
      },
      {
        id: 'cafe',
        name: 'Quán Cà Phê & Ăn Uống',
        shortName: 'Cà Phê & Ăn Uống',
        icon: '☕',
        unlockLevel: 3,
        gx: 16.35,
        gy: 0.35,
        w: 2.75,
        d: 1.75,
        walkwaySide: 'west',
        maxLevel: 3,
        upgradeCosts: [0, 130, 290],
        rentBoostPct: [6, 14, 24],
        heartBonus: [0, 7, 14],
        passiveCoinsPerMin: [3, 7, 13],
        desc: 'Mái hiên sọc pastel, bánh croissant nóng hổi và góc bàn cà phê ngoài trời siêu chill.',
        levelNotes: ['Quán nhỏ có mái hiên & bàn sân', 'Mở rộng hiên bánh & đèn dây ấm', 'Tiệm cà phê sân vườn nổi tiếng phố trọ'],
      },
      {
        id: 'gym',
        name: 'Phòng Gym & Yoga',
        shortName: 'Gym & Yoga',
        icon: '🏋️',
        unlockLevel: 5,
        gx: 16.35,
        gy: 14.35,
        w: 2.75,
        d: 1.75,
        walkwaySide: 'west',
        maxLevel: 3,
        upgradeCosts: [0, 160, 340],
        rentBoostPct: [8, 16, 28],
        heartBonus: [0, 8, 16],
        passiveCoinsPerMin: [4, 8, 15],
        desc: 'Phòng kính tràn ánh nắng với biển hiệu quả tạ, thảm yoga và góc tập nâng cao sức khỏe.',
        levelNotes: ['Phòng kính tập cơ bản & tạ tay', 'Bổ sung góc Yoga pastel & đèn rọi', 'Trung tâm Gym & Wellness chuẩn 5 sao'],
      },
    ],
  };

  // ==========================================================================
  // 2. TRẠNG THÁI LƯU TRỮ RIÊNG (cozy_apt_town_map_v1)
  // ==========================================================================
  function createDefaultMapState() {
    const facilities = {};
    for (const f of TOWN_MAP_CONFIG.facilities) {
      facilities[f.id] = { level: 1 };
    }
    return {
      treeStyle: 'pine',
      facilities,
    };
  }

  function loadMapState() {
    const fallback = createDefaultMapState();
    try {
      const raw = localStorage.getItem(TOWN_MAP_CONFIG.storageKey);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const validStyles = new Set(TOWN_MAP_CONFIG.treeStyles.map((t) => t.id));
      const treeStyle = validStyles.has(parsed.treeStyle) ? parsed.treeStyle : fallback.treeStyle;
      const facilities = { ...fallback.facilities };
      if (parsed.facilities && typeof parsed.facilities === 'object') {
        for (const f of TOWN_MAP_CONFIG.facilities) {
          const lv = Number(parsed.facilities[f.id]?.level);
          facilities[f.id] = { level: Number.isFinite(lv) ? Math.max(1, Math.min(f.maxLevel, lv)) : 1 };
        }
      }
      return { treeStyle, facilities };
    } catch {
      return fallback;
    }
  }

  const mapState = loadMapState();

  function saveMapState() {
    try {
      localStorage.setItem(TOWN_MAP_CONFIG.storageKey, JSON.stringify(mapState));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. TRẠNG THÁI MỞ KHÓA, % TĂNG GIÁ THUÊ & ĐỒNG BỘ ÁNH SÁNG NGÀY/CHIỀU/TỐI
  // ==========================================================================
  function getTownLevel() {
    return global.TOWN_STATE?.level || global.BuildingEngine?.getTownState?.()?.level || 1;
  }

  function isFacilityUnlocked(fac) {
    return getTownLevel() >= fac.unlockLevel;
  }

  function getFacilityLevel(facId) {
    return mapState.facilities[facId]?.level || 1;
  }

  function getTotalRentBoostPct() {
    let pct = 0;
    for (const f of TOWN_MAP_CONFIG.facilities) {
      if (!isFacilityUnlocked(f)) continue;
      const lv = Math.min(f.maxLevel, Math.max(1, getFacilityLevel(f.id)));
      pct += f.rentBoostPct[lv - 1] || 0;
    }
    return pct;
  }

  let mirroredTimeOverride = null;

  function syncTimePreviewFromBuilding() {
    // 1. Bắt đồng bộ khi gọi BuildingEngine.setTimePreview(mode)
    if (
      global.BuildingEngine &&
      typeof global.BuildingEngine.setTimePreview === 'function' &&
      !global.BuildingEngine._tmTimeHooked
    ) {
      const origSetTime = global.BuildingEngine.setTimePreview.bind(global.BuildingEngine);
      global.BuildingEngine._tmTimeHooked = true;
      global.BuildingEngine.setTimePreview = function (mode) {
        mirroredTimeOverride = mode ?? null;
        return origSetTime(mode);
      };
    }
  }

  function getLightingPhase() {
    // Đọc đồng bộ trạng thái nút ☀ / 🌇 / 🌙 của building.js nếu người chơi bấm xem thử
    const toggleBtn = document.getElementById('townTimeToggle');
    if (toggleBtn) {
      const ttl = toggleBtn.title || '';
      if (toggleBtn.classList.contains('is-night') || ttl.includes('Ban đêm')) {
        return { mode: 'night', nightAlpha: 1, duskAlpha: 0 };
      }
      if (ttl.includes('Hoàng hôn')) {
        return { mode: 'dusk', nightAlpha: 0, duskAlpha: 1 };
      }
      if (ttl.includes('Ban ngày')) {
        return { mode: 'day', nightAlpha: 0, duskAlpha: 0 };
      }
    }

    if (mirroredTimeOverride === 'night') return { mode: 'night', nightAlpha: 1, duskAlpha: 0 };
    if (mirroredTimeOverride === 'dusk') return { mode: 'dusk', nightAlpha: 0, duskAlpha: 1 };
    if (mirroredTimeOverride === 'day') return { mode: 'day', nightAlpha: 0, duskAlpha: 0 };

    // Tự động đồng bộ khung giờ với residents.js (khớp chính xác đường cong ánh sáng của building.js)
    const tInfo = global.ResidentsEngine?.getTimeInfo?.();
    if (!tInfo) return { mode: 'day', nightAlpha: 0, duskAlpha: 0 };

    const h = tInfo.hour + (tInfo.minute || 0) / 60;
    if (h >= 19.5 || h < 5.0) return { mode: 'night', nightAlpha: 1, duskAlpha: 0 };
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

  function syncRentBoostToSystems() {
    if (
      global.BuildingEngine &&
      typeof global.BuildingEngine.getRoomRentPerCycle === 'function' &&
      !global.BuildingEngine._townMapRentHooked
    ) {
      const origRent = global.BuildingEngine.getRoomRentPerCycle.bind(global.BuildingEngine);
      global.BuildingEngine._townMapRentHooked = true;
      global.BuildingEngine.getRoomRentPerCycle = function (room) {
        const base = origRent(room);
        const boost = 1 + getTotalRentBoostPct() / 100;
        return Math.round(base * boost);
      };
    }

    if (global.CozyBridge && typeof global.CozyBridge.setCoinsPerMinute === 'function') {
      let perMin = 4;
      for (const f of TOWN_MAP_CONFIG.facilities) {
        if (!isFacilityUnlocked(f)) continue;
        const lv = Math.min(f.maxLevel, Math.max(1, getFacilityLevel(f.id)));
        perMin += f.passiveCoinsPerMin[lv - 1] || 0;
      }
      const openHouses = global.TOWN_STATE?.unlockedLots?.length || 3;
      perMin += Math.round(openHouses * 3 * (1 + getTotalRentBoostPct() / 100));
      global.CozyBridge.setCoinsPerMinute(perMin);
    }

    updateRentBoostChip();
  }

  // ==========================================================================
  // 4. TIỆN ÍCH VẼ COZY CEL-SHADED 2.5D (VIỀN #523B31, BÓNG MỀM & 2–3 SẮC ĐỘ)
  // ==========================================================================
  let rawSaveFn = null;
  let rawRestoreFn = null;

  function safeSave(ctx) {
    if (rawSaveFn) rawSaveFn();
    else ctx.save();
  }

  function safeRestore(ctx) {
    if (rawRestoreFn) rawRestoreFn();
    else ctx.restore();
  }

  function isoToWorld(gx, gy) {
    if (global.BuildingEngine && typeof global.BuildingEngine.isoToWorld === 'function') {
      return global.BuildingEngine.isoToWorld(gx, gy);
    }
    return { x: (gx - gy) * 46, y: (gx + gy) * 23 };
  }

  function worldToIso(wx, wy) {
    if (global.BuildingEngine && typeof global.BuildingEngine.worldToIso === 'function') {
      return global.BuildingEngine.worldToIso(wx, wy);
    }
    const a = wx / 46;
    const b = wy / 23;
    return { gx: (a + b) / 2, gy: (b - a) / 2 };
  }

  function setOutline(ctx, w = 1.45) {
    ctx.strokeStyle = TOWN_MAP_CONFIG.palette.outline;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function drawSoftShadowEllipse(ctx, x, y, rx, ry) {
    ctx.fillStyle = TOWN_MAP_CONFIG.palette.shadow;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function fillPoly(ctx, pts, fill, strokeW = 0) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setOutline(ctx, strokeW);
      ctx.stroke();
    }
  }

  function drawIsoQuad(ctx, gx, gy, w, d, fill, strokeW = 0, elev = 0) {
    const p0 = isoToWorld(gx, gy);
    const p1 = isoToWorld(gx + w, gy);
    const p2 = isoToWorld(gx + w, gy + d);
    const p3 = isoToWorld(gx, gy + d);
    if (elev !== 0) {
      p0.y -= elev; p1.y -= elev; p2.y -= elev; p3.y -= elev;
    }
    fillPoly(ctx, [p0, p1, p2, p3], fill, strokeW);
  }

  function drawIsoBox(ctx, gx, gy, w, d, h, colors, strokeW = 1.4, baseElev = 0) {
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

    fillPoly(ctx, leftFace, colors.left, strokeW);
    fillPoly(ctx, rightFace, colors.right, strokeW);
    fillPoly(ctx, top, colors.top, strokeW);
  }

  function drawIsoFace(ctx, gx1, gy1, gx2, gy2, h, fill, strokeW = 1.35, baseElev = 0) {
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    fillPoly(
      ctx,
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

  // ==========================================================================
  // 5. VẼ 4 LOẠI CÂY TRANG TRÍ COZY CEL-SHADED (BÓNG MỀM + 2 SẮC ĐỘ + VIỀN #523B31)
  // ==========================================================================
  let animTime = 0;

  function drawDecorTree(ctx, spot) {
    const pt = isoToWorld(spot.gx, spot.gy);
    const s = spot.size || 1;
    const sway = Math.sin(animTime * 1.55 + spot.gx * 0.9 + spot.gy * 0.4) * 1.35;
    const style = mapState.treeStyle;

    safeSave(ctx);

    // Bóng đổ mềm bán trong suốt dưới gốc cây (đồng bộ building.js)
    drawSoftShadowEllipse(
      ctx,
      pt.x + 2.6 * s,
      pt.y + 2.8 * s,
      (style === 'flowerBush' ? 16.5 : 19.5) * s,
      (style === 'flowerBush' ? 7.8 : 9.4) * s
    );

    if (style === 'pine') {
      // --- (1) CÂY THÔNG XANH 3 TẦNG — TÔ 2 SẮC ĐỘ SÁNG (TRÁI) & BÓNG (PHẢI) ---
      // Thân gỗ 2 sắc độ
      ctx.fillStyle = '#8F6A52';
      setOutline(ctx, 1.45);
      ctx.beginPath();
      ctx.roundRect(pt.x - 3.6 * s, pt.y - 16 * s, 7.2 * s, 17 * s, 2.5);
      ctx.fill();
      ctx.fillStyle = '#A88166';
      ctx.fillRect(pt.x - 3.0 * s, pt.y - 15 * s, 3.0 * s, 15 * s);
      ctx.beginPath();
      ctx.roundRect(pt.x - 3.6 * s, pt.y - 16 * s, 7.2 * s, 17 * s, 2.5);
      ctx.stroke();

      const tiers = [
        { y: -12, w: 19.5, h: 17, light: '#74B568', dark: '#558E4C' },
        { y: -23, w: 15.5, h: 16, light: '#83C476', dark: '#619D57' },
        { y: -33, w: 11.2, h: 15, light: '#95D486', dark: '#6FA964' },
      ];
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        const sw = sway * (0.4 + i * 0.35);
        const apex = { x: pt.x + sw, y: pt.y + (t.y - t.h) * s };
        const leftPt = { x: pt.x - t.w * s + sw * 0.4, y: pt.y + t.y * s };
        const rightPt = { x: pt.x + t.w * s + sw * 0.4, y: pt.y + t.y * s };
        const midBot = { x: pt.x + 1.2 * s + sw * 0.4, y: pt.y + (t.y + 1.4) * s };

        // Nền tối mặt bóng bên phải
        fillPoly(ctx, [apex, leftPt, midBot, rightPt], t.dark, 0);
        // Nửa mặt hứng nắng bên trái sáng hơn
        fillPoly(ctx, [apex, leftPt, midBot], t.light, 0);
        // Viền nâu ấm mượt #523B31
        fillPoly(ctx, [apex, leftPt, midBot, rightPt], null, 1.45);
      }
    } else if (style === 'sakura') {
      // --- (2) CÂY HOA ANH ĐÀO HỒNG PHẤN (#F2A8B8 / #DF8EA1 / #FAD0D9) ---
      ctx.fillStyle = '#87614C';
      setOutline(ctx, 1.45);
      ctx.beginPath();
      ctx.roundRect(pt.x - 4 * s, pt.y - 25 * s, 8 * s, 26 * s, 3);
      ctx.fill();
      ctx.fillStyle = '#A17962';
      ctx.fillRect(pt.x - 3.3 * s, pt.y - 24 * s, 3.2 * s, 24 * s);
      ctx.beginPath();
      ctx.roundRect(pt.x - 4 * s, pt.y - 25 * s, 8 * s, 26 * s, 3);
      ctx.stroke();

      // Lớp tán bóng bên dưới/phải
      ctx.fillStyle = '#DF8EA1';
      ctx.beginPath();
      ctx.arc(pt.x - 11.5 * s + sway * 0.65, pt.y - 28 * s, 12 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 11.5 * s + sway * 0.65, pt.y - 27 * s, 11.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tán chính hồng phấn
      ctx.fillStyle = '#F2A8B8';
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 38 * s, 16 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Chùm sáng hứng nắng pastel trên đỉnh trái
      ctx.fillStyle = '#FAD0D9';
      ctx.beginPath();
      ctx.arc(pt.x - 4.8 * s + sway, pt.y - 43 * s, 9.2 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 5.8 * s + sway, pt.y - 36.5 * s, 5.8 * s, 0, Math.PI * 2);
      ctx.fill();

      // Điểm hoa trắng kem dịu
      for (const [ox, oy] of [[-7, -41], [4, -39], [-9, -30], [9, -28]]) {
        ctx.fillStyle = '#FFF6F8';
        ctx.beginPath();
        ctx.arc(pt.x + ox * s + sway * 0.8, pt.y + oy * s, 2.0 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2 cánh hoa rơi chậm mềm mại
      for (let p = 0; p < 2; p++) {
        const cycle = (animTime * 0.42 + spot.gx * 0.37 + p * 0.5) % 1;
        const px = pt.x + (p === 0 ? -9 : 8) * s + Math.sin(cycle * 6 + p) * 5;
        const py = pt.y - 26 * s + cycle * 26 * s;
        ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.82;
        ctx.fillStyle = '#FAD0D9';
        ctx.beginPath();
        ctx.ellipse(px, py, 2.3, 1.4, cycle * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'pastelCream') {
      // --- (3) CÂY KEM PASTEL NGỌT NGÀO (2 TẦNG TRÒN CEL-SHADED 2 SẮC ĐỘ) ---
      ctx.fillStyle = '#B8906C';
      setOutline(ctx, 1.45);
      ctx.beginPath();
      ctx.roundRect(pt.x - 3.8 * s, pt.y - 22 * s, 7.6 * s, 23 * s, 3);
      ctx.fill();
      ctx.fillStyle = '#CFA883';
      ctx.fillRect(pt.x - 3.1 * s, pt.y - 21 * s, 3.0 * s, 21 * s);
      ctx.beginPath();
      ctx.roundRect(pt.x - 3.8 * s, pt.y - 22 * s, 7.6 * s, 23 * s, 3);
      ctx.stroke();

      // [màu sáng tầng dưới, màu bóng tầng dưới, màu sáng tầng trên, màu bóng tầng trên]
      const schemes = [
        ['#FAE7C2', '#E5CCA0', '#F7C9D4', '#E2AEBC'], // Kem bơ - dâu sữa
        ['#D2ECDB', '#B5D6C1', '#FBE6BC', '#E5CB9A'], // Bạc hà - vani
        ['#E5D7F6', '#CCB9E3', '#F8CDD9', '#E2B1C0'], // Lavender - hồng sữa
      ];
      const [bLight, bDark, tLight, tDark] = schemes[spot.tone % schemes.length];

      // Tầng kem dưới (nền bóng + mảng sáng bên trái trên)
      ctx.fillStyle = bDark;
      ctx.beginPath();
      ctx.ellipse(pt.x + sway * 0.5, pt.y - 25 * s, 16 * s, 12.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bLight;
      ctx.beginPath();
      ctx.ellipse(pt.x - 2.4 * s + sway * 0.5, pt.y - 26.8 * s, 12.5 * s, 9.2 * s, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(pt.x + sway * 0.5, pt.y - 25 * s, 16 * s, 12.2 * s, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Tầng kem trên (2 sắc độ sáng tối)
      ctx.fillStyle = tDark;
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 38 * s, 11.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tLight;
      ctx.beginPath();
      ctx.arc(pt.x - 1.8 * s + sway, pt.y - 39.6 * s, 8.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 38 * s, 11.2 * s, 0, Math.PI * 2);
      ctx.stroke();

      // Bông kem vani nhỏ trên đỉnh
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 49 * s, 3.1 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // --- (4) BỤI HOA NHỎ XINH (ĐỒNG BỘ SẮC RÀO CÂY #558E4C / #74B568) ---
      setOutline(ctx, 1.4);
      // Phần thân bụi cây xanh đậm
      ctx.fillStyle = '#558E4C';
      ctx.beginPath();
      ctx.arc(pt.x - 9 * s, pt.y - 6.2 * s, 8.6 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 9 * s, pt.y - 6.2 * s, 8.3 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Phần đỉnh bụi hứng nắng xanh tươi
      ctx.fillStyle = '#74B568';
      ctx.beginPath();
      ctx.arc(pt.x + sway * 0.35, pt.y - 10.8 * s, 10.6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Chùm sáng nhỏ trên đỉnh trái
      ctx.fillStyle = '#92CE82';
      ctx.beginPath();
      ctx.arc(pt.x - 3 * s + sway * 0.35, pt.y - 13.5 * s, 5.2 * s, 0, Math.PI * 2);
      ctx.fill();

      // Các bông hoa nhỏ pastel dịu
      const blooms = [
        [-8, -7.2, '#F6B4C4'],
        [-1.8, -13.8, '#F9E48E'],
        [6, -11.5, '#FFFDF9'],
        [9.2, -5.4, '#F6B4C4'],
        [1.2, -6.4, '#F9E48E'],
      ];
      for (const [ox, oy, col] of blooms) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(pt.x + ox * s + sway * 0.25, pt.y + oy * s, 2.7 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    safeRestore(ctx);
  }

  // ==========================================================================
  // 6. VẼ 4 CÔNG TRÌNH TIỆN ÍCH 2.5D COZY CEL-SHADED + QUẦNG SÁNG VÀNG ĐÊM
  // ==========================================================================
  let hoveredFacilityId = null;

  // Thanh chắn gỗ nhỏ gọn đồng bộ phong cách building.js cho tiện ích đang chờ mở khóa
  function drawWoodenMiniFence(ctx, gx1, gy1, gx2, gy2) {
    const P = TOWN_MAP_CONFIG.palette;
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);

    drawSoftShadowEllipse(ctx, (a.x + b.x) * 0.5 + 2, (a.y + b.y) * 0.5 + 2, 20, 5.5);

    ctx.strokeStyle = P.woodPost;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - 14.5);
    ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - 14.5);
    ctx.stroke();

    for (const [topOff, botOff, fill] of [[13, 9.2, P.woodTop], [7.5, 4.0, P.woodShade]]) {
      fillPoly(
        ctx,
        [
          { x: a.x, y: a.y - topOff },
          { x: b.x, y: b.y - topOff },
          { x: b.x, y: b.y - botOff },
          { x: a.x, y: a.y - botOff },
        ],
        fill,
        1.15
      );
    }
  }

  function drawFacilityBadge(ctx, cx, cy, text, unlocked, isHovered, isLitNight) {
    safeSave(ctx);
    ctx.font = '800 11px "Nunito", sans-serif';
    const w = Math.max(78, ctx.measureText(text).width + 18);
    const h = 22;

    if (unlocked) {
      ctx.fillStyle = isHovered ? '#FFF3CB' : isLitNight ? '#FFF8DE' : '#FFFDF9';
      setOutline(ctx, isHovered ? 1.85 : 1.4);
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = TOWN_MAP_CONFIG.palette.outline;
    } else {
      // Nhãn tối dịu có viền nâu ấm giống nhãn "⭐ Lv.X Mở" trong building.js
      ctx.fillStyle = isHovered ? '#FFF5D4' : 'rgba(54, 62, 78, 0.88)';
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isHovered ? TOWN_MAP_CONFIG.palette.outline : '#FFFDF9';
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    safeRestore(ctx);
  }

  function drawFacilityBuilding(ctx, fac, lightPhase) {
    const P = TOWN_MAP_CONFIG.palette;
    const unlocked = isFacilityUnlocked(fac);
    const lv = getFacilityLevel(fac.id);
    const isHovered = hoveredFacilityId === fac.id;
    const isLit = unlocked && (lightPhase.nightAlpha > 0.12 || lightPhase.duskAlpha > 0.45);
    const { gx, gy, w, d } = fac;

    safeSave(ctx);

    // 1. Nền sân kem cát ấm có viền bo mềm & lối đi nối ra vỉa hè ngã tư
    drawIsoQuad(ctx, gx - 0.16, gy - 0.16, w + 0.32, d + 0.32, unlocked ? P.plazaBorder : '#CDD4B7', 0);
    drawIsoQuad(ctx, gx - 0.08, gy - 0.08, w + 0.16, d + 0.16, unlocked ? P.plazaFill : P.plazaLocked, 0);

    if (fac.walkwaySide === 'east') {
      drawIsoQuad(ctx, gx + w + 0.08, gy + d * 0.28, 0.56, d * 0.44, P.plazaBorder, 0);
      drawIsoQuad(ctx, gx + w + 0.08, gy + d * 0.34, 0.56, d * 0.32, P.plazaFill, 0);
    } else {
      drawIsoQuad(ctx, gx - 0.64, gy + d * 0.28, 0.56, d * 0.44, P.plazaBorder, 0);
      drawIsoQuad(ctx, gx - 0.64, gy + d * 0.34, 0.56, d * 0.32, P.plazaFill, 0);
    }

    // Bóng đổ mềm bán trong suốt dưới toàn bộ thân công trình
    drawIsoQuad(ctx, gx + 0.14, gy + 0.16, w + 0.12, d + 0.12, P.shadow, 0);

    if (!unlocked) {
      ctx.globalAlpha = 0.80;
    }

    // 2. Vẽ kiến trúc Cozy Cel-Shaded (3 sắc độ sáng–tối rõ khối, viền #523B31)
    const h = 44 + (unlocked ? (lv - 1) * 4 : 0);

    if (fac.id === 'reception') {
      // --- (1) QUẦY LỄ TÂN & TRẠM GIAO HÀNG ---
      drawIsoBox(ctx, gx, gy, w, d, h, {
        top: '#95C5A7',
        left: '#FCF6EC', // mặt sáng
        right: '#E5D7C4', // mặt bóng tối hơn ~15%
      }, 1.5);

      // Mái bo viền xanh xô thơm 3 sắc độ
      drawIsoBox(ctx, gx - 0.09, gy - 0.09, w + 0.18, d + 0.18, 8.5, {
        top: '#90C3A4',
        left: '#77AA8C',
        right: '#619376',
      }, 1.45, h);

      // Cửa kính quầy đón khách (chuyển vàng ấm rực rỡ khi trời tối)
      const winCol = !unlocked ? '#C8D3D8' : isLit ? '#FFE48C' : '#E7F4F6';
      drawIsoFace(ctx, gx + 0.24, gy + d + 0.01, gx + 1.38, gy + d + 0.01, 22, winCol, 1.35, 8);
      // Thanh quầy gỗ bên trong cửa sổ
      drawIsoFace(ctx, gx + 0.26, gy + d + 0.015, gx + 1.36, gy + d + 0.015, 5, '#D4B089', 0, 8);
      // Cửa gỗ giao nhận bưu kiện
      drawIsoFace(ctx, gx + 1.54, gy + d + 0.01, gx + 2.22, gy + d + 0.01, 26, '#DFB990', 1.35, 2);
      // Ô cửa kính nhỏ bên hông phải (mặt bóng)
      drawIsoFace(ctx, gx + w + 0.01, gy + 0.45, gx + w + 0.01, gy + 1.25, 16, winCol, 1.25, 14);

      // Kiện hàng bưu kiện cel-shaded xếp bên hông
      drawIsoBox(ctx, gx + w - 0.65, gy + d - 0.55, 0.46, 0.42, 11, {
        top: '#ECC58D', left: '#DBA96E', right: '#C29158',
      }, 1.2, 0);
      if (unlocked && lv >= 2) {
        drawIsoBox(ctx, gx + w - 0.55, gy + d - 0.48, 0.32, 0.3, 9, {
          top: '#F6DF9B', left: '#E3C77A', right: '#C9AE63',
        }, 1.1, 11);
      }

      // Bảng hiệu & chuông lễ tân tròn nổi trên mái
      const roofPt = isoToWorld(gx + w * 0.5, gy + d * 0.5);
      const sy = roofPt.y - h - 18;
      ctx.fillStyle = isLit ? '#FFF4C7' : '#FFFDF9';
      setOutline(ctx, 1.4);
      ctx.beginPath();
      ctx.roundRect(roofPt.x - 16, sy - 9, 32, 18, 8);
      ctx.fill();
      ctx.stroke();

      // Chuông vàng 2 sắc độ trên bảng hiệu
      ctx.fillStyle = '#E6B954';
      ctx.beginPath();
      ctx.arc(roofPt.x, sy + 4, 7.2, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F8DC84';
      ctx.beginPath();
      ctx.arc(roofPt.x - 1.4, sy + 3.2, 4.6, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(roofPt.x, sy + 4, 7.2, Math.PI, 0);
      ctx.closePath();
      ctx.stroke();
    } else if (fac.id === 'laundry') {
      // --- (2) TIỆM GIẶT SẤY TỰ ĐỘNG (MÁY GIẶT XOAY + BẢNG HIỆU TRÒN) ---
      drawIsoBox(ctx, gx, gy, w, d, h, {
        top: '#A4CBE0',
        left: '#F3F8FA',
        right: '#D8E6EC',
      }, 1.5);

      drawIsoBox(ctx, gx - 0.09, gy - 0.09, w + 0.18, d + 0.18, 7.5, {
        top: '#9BC4DC',
        left: '#80ADC7',
        right: '#6997B2',
      }, 1.45, h);

      // Cửa kính rộng nhìn vào các máy giặt (ấm dịu khi trời tối)
      const glassCol = !unlocked ? '#C6D1D6' : isLit ? '#FCECC0' : '#E6F5FA';
      drawIsoFace(ctx, gx + 0.22, gy + d + 0.01, gx + w - 0.22, gy + d + 0.01, 25, glassCol, 1.35, 5);
      drawIsoFace(ctx, gx + w + 0.01, gy + 0.35, gx + w + 0.01, gy + d - 0.35, 19, glassCol, 1.25, 10);

      const wmCount = unlocked && lv >= 2 ? 2 : 1;
      for (let i = 0; i < wmCount; i++) {
        const wPt = isoToWorld(gx + (wmCount === 1 ? w * 0.5 : 0.72 + i * 0.95), gy + d + 0.02);
        const cx = wPt.x;
        const cy = wPt.y - 15;
        ctx.fillStyle = '#FFFDF9';
        setOutline(ctx, 1.25);
        ctx.beginPath();
        ctx.roundRect(cx - 8, cy - 9, 16, 18, 3);
        ctx.fill();
        ctx.stroke();

        safeSave(ctx);
        ctx.beginPath();
        ctx.arc(cx, cy + 1.5, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = unlocked ? '#B9DFEF' : '#B9C4CA';
        ctx.fill();
        if (unlocked) {
          ctx.clip();
          ctx.translate(cx, cy + 1.5);
          ctx.rotate(animTime * (2.8 + lv * 0.6) + i);
          ctx.fillStyle = '#F2A8B8';
          ctx.beginPath(); ctx.arc(2.4, 1, 2.9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#8CC287';
          ctx.beginPath(); ctx.arc(-2, -1.8, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        safeRestore(ctx);
        setOutline(ctx, 1.2);
        ctx.beginPath();
        ctx.arc(cx, cy + 1.5, 5.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Biểu tượng máy giặt nổi 2 sắc độ trên mái
      const signPt = isoToWorld(gx + w * 0.5, gy + d * 0.5);
      ctx.fillStyle = isLit ? '#FFF4C7' : '#FFFDF9';
      setOutline(ctx, 1.45);
      ctx.beginPath();
      ctx.arc(signPt.x, signPt.y - h - 18, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = unlocked ? '#8BBAD4' : '#B9C4CA';
      ctx.beginPath();
      ctx.arc(signPt.x, signPt.y - h - 18, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 253, 249, 0.55)';
      ctx.beginPath();
      ctx.arc(signPt.x - 1.8, signPt.y - h - 19.8, 2.0, 0, Math.PI * 2);
      ctx.fill();
    } else if (fac.id === 'cafe') {
      // --- (3) QUÁN CÀ PHÊ & ĂN UỐNG (MÁI HIÊN SỌC PASTEL + BÀN NGOÀI TRỜI) ---
      const shopW = 1.85;
      drawIsoBox(ctx, gx + 0.85, gy, shopW, d, h, {
        top: '#E89D8B',
        left: '#FCF4EA',
        right: '#E5D5C4',
      }, 1.5);

      // Viền mái đất nung pastel 3 sắc độ
      drawIsoBox(ctx, gx + 0.78, gy - 0.07, shopW + 0.14, d + 0.14, 6.5, {
        top: '#E89D8B',
        left: '#D48573',
        right: '#BE705F',
      }, 1.4, h);

      // Mái hiên sọc hồng san hô - trắng kem nhô ra phía trước
      const stripes = 6;
      for (let i = 0; i < stripes; i++) {
        const sx1 = gx + 0.85 + (shopW * i) / stripes;
        const sx2 = gx + 0.85 + (shopW * (i + 1)) / stripes;
        const aTop = isoToWorld(sx1, gy + d);
        const bTop = isoToWorld(sx2, gy + d);
        const aBot = isoToWorld(sx1, gy + d + 0.44);
        const bBot = isoToWorld(sx2, gy + d + 0.44);
        fillPoly(
          ctx,
          [
            { x: aTop.x, y: aTop.y - h + 6 },
            { x: bTop.x, y: bTop.y - h + 6 },
            { x: bBot.x, y: bBot.y - h + 17 },
            { x: aBot.x, y: aBot.y - h + 17 },
          ],
          i % 2 === 0 ? '#EA8F8F' : '#FFFDF9',
          1.1
        );
      }

      // Đèn dây vàng nhỏ treo dưới mép mái hiên sáng lên vào buổi tối
      if (isLit) {
        const lA = isoToWorld(gx + 0.9, gy + d + 0.42);
        const lB = isoToWorld(gx + 2.65, gy + d + 0.42);
        for (let i = 0; i < 5; i++) {
          const t = i / 4;
          const bx = lA.x + (lB.x - lA.x) * t;
          const by = lA.y + (lB.y - lA.y) * t - h + 18.5;
          ctx.fillStyle = '#FFE488';
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const winCol = !unlocked ? '#CFD6DA' : isLit ? '#FFE285' : '#FDF1CE';
      drawIsoFace(ctx, gx + 1.04, gy + d + 0.01, gx + 2.48, gy + d + 0.01, 20, winCol, 1.35, 4);
      drawIsoFace(ctx, gx + 0.85 + shopW + 0.01, gy + 0.4, gx + 0.85 + shopW + 0.01, gy + d - 0.4, 16, winCol, 1.25, 10);

      // Bàn cà phê ngoài trời + bóng đổ mềm + 2 ghế + ô che cel-shaded
      const tablePt = isoToWorld(gx + 0.42, gy + d * 0.56);
      drawSoftShadowEllipse(ctx, tablePt.x + 2, tablePt.y + 2, 16, 7.5);
      setOutline(ctx, 1.45);
      ctx.beginPath();
      ctx.moveTo(tablePt.x, tablePt.y);
      ctx.lineTo(tablePt.x, tablePt.y - 12);
      ctx.stroke();
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(tablePt.x, tablePt.y - 13, 12, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (const [ox, oy] of [[-13, 3], [13, -1]]) {
        ctx.fillStyle = '#F2B4BC';
        ctx.beginPath();
        ctx.ellipse(tablePt.x + ox, tablePt.y - 6 + oy, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (unlocked) {
        setOutline(ctx, 1.45);
        ctx.beginPath();
        ctx.moveTo(tablePt.x, tablePt.y - 13);
        ctx.lineTo(tablePt.x, tablePt.y - 35);
        ctx.stroke();
        // Ô che 2 sắc độ sáng tối
        ctx.fillStyle = lv >= 2 ? '#5E9E59' : '#DFC16E';
        ctx.beginPath();
        ctx.arc(tablePt.x, tablePt.y - 31, 16, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = lv >= 2 ? '#79BC6E' : '#F6DF9B';
        ctx.beginPath();
        ctx.arc(tablePt.x, tablePt.y - 31, 16, Math.PI, Math.PI * 1.56);
        ctx.lineTo(tablePt.x, tablePt.y - 31);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tablePt.x, tablePt.y - 31, 16, Math.PI, 0);
        ctx.closePath();
        ctx.stroke();

        // Làn khói cà phê ấm bay nhẹ
        const cupPt = isoToWorld(gx + 1.75, gy + d * 0.5);
        safeSave(ctx);
        ctx.strokeStyle = 'rgba(182, 156, 140, 0.70)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 2; i++) {
          const sx = cupPt.x - 4 + i * 8;
          const rise = (animTime * 12 + i * 6) % 14;
          const wave = Math.sin(animTime * 2.6 + i) * 3;
          ctx.beginPath();
          ctx.moveTo(sx, cupPt.y - h - 8 - rise * 0.4);
          ctx.quadraticCurveTo(sx + wave, cupPt.y - h - 16 - rise * 0.4, sx - wave * 0.5, cupPt.y - h - 24 - rise * 0.4);
          ctx.stroke();
        }
        safeRestore(ctx);
      }
    } else if (fac.id === 'gym') {
      // --- (4) PHÒNG TẬP GYM & YOGA (CỬA KÍNH LỚN & BIỂN HIỆU QUẢ TẠ) ---
      drawIsoBox(ctx, gx, gy, w, d, h + 4, {
        top: '#96C0A8',
        left: '#F3F7F3',
        right: '#D9E4DC',
      }, 1.5);

      drawIsoBox(ctx, gx - 0.09, gy - 0.09, w + 0.18, d + 0.18, 6.5, {
        top: '#82B497',
        left: '#699B7E',
        right: '#56856A',
      }, 1.45, h + 4);

      const glassC = !unlocked ? '#C6D1D4' : isLit ? '#FBE9B2' : '#E2F5F0';
      drawIsoFace(ctx, gx + 0.2, gy + d + 0.01, gx + w - 0.2, gy + d + 0.01, 29, glassC, 1.4, 4);
      drawIsoFace(ctx, gx + w + 0.01, gy + 0.3, gx + w + 0.01, gy + d - 0.3, 24, glassC, 1.3, 6);

      const gMid = isoToWorld(gx + w * 0.5, gy + d + 0.02);
      setOutline(ctx, 1.25);
      ctx.beginPath();
      ctx.moveTo(gMid.x, gMid.y - 33);
      ctx.lineTo(gMid.x, gMid.y - 4);
      ctx.stroke();

      if (unlocked) {
        // Thảm Yoga hồng phấn nhìn xuyên qua kính
        drawIsoFace(ctx, gx + 0.4, gy + d + 0.02, gx + 1.15, gy + d + 0.02, 5, 'rgba(242, 168, 184, 0.85)', 0, 5);
        // Dải đèn trần ấm hắt sau kính
        drawIsoFace(ctx, gx + 0.25, gy + d + 0.02, gx + w - 0.25, gy + d + 0.02, 7, 'rgba(255, 242, 188, 0.6)', 0, 26);
      }

      // Biển hiệu quả tạ cel-shaded trên mái
      const signPt = isoToWorld(gx + w * 0.5, gy + d * 0.5);
      const sy = signPt.y - h - 22;
      ctx.fillStyle = isLit ? '#FFF4C7' : '#FFFDF9';
      setOutline(ctx, 1.45);
      ctx.beginPath();
      ctx.roundRect(signPt.x - 19, sy - 9, 38, 18, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = unlocked ? '#5E9272' : '#9AA4A8';
      ctx.fillRect(signPt.x - 9, sy - 1.5, 18, 3);
      ctx.beginPath();
      ctx.roundRect(signPt.x - 13, sy - 5.5, 4.5, 11, 1.5);
      ctx.roundRect(signPt.x + 8.5, sy - 5.5, 4.5, 11, 1.5);
      ctx.fill();
      ctx.stroke();
    }

    ctx.globalAlpha = 1;

    // 3. Nếu chưa mở khóa: đặt 2 thanh chắn gỗ nhỏ gọn phía trước (không sọc vàng-đen gắt)
    if (!unlocked) {
      drawWoodenMiniFence(ctx, gx + 0.14, gy + d + 0.14, gx + w * 0.46, gy + d + 0.14);
      drawWoodenMiniFence(ctx, gx + w * 0.54, gy + d + 0.14, gx + w - 0.14, gy + d + 0.14);
    }

    // 4. Biển tên gọn gàng phía trên mái
    const topCenter = isoToWorld(gx + w * 0.5, gy + d * 0.5);
    const badgeLabel = unlocked
      ? `${fac.icon} ${fac.shortName} · Lv.${lv}`
      : `⭐ Lv.${fac.unlockLevel} · ${fac.shortName}`;
    drawFacilityBadge(ctx, topCenter.x, topCenter.y - h - 38, badgeLabel, unlocked, isHovered, isLit);

    safeRestore(ctx);
  }

  /**
   * Quầng sáng vàng ấm (radialGradient) phát ra từ cửa sổ & bảng hiệu của 4 khu tiện ích khi trời chuyển Chiều / Tối
   */
  function drawFacilityNightGlows(ctx, lightPhase) {
    const glowStrength = Math.max(lightPhase.nightAlpha, lightPhase.duskAlpha * 0.38);
    if (glowStrength <= 0.02) return;

    safeSave(ctx);
    ctx.globalCompositeOperation = 'screen';

    for (const fac of TOWN_MAP_CONFIG.facilities) {
      if (!isFacilityUnlocked(fac)) continue;
      const lv = getFacilityLevel(fac.id);
      const h = 44 + (lv - 1) * 4;

      // 1. Quầng sáng vàng ấm tỏa ra từ mặt kính / cửa sổ trước công trình
      const winX = fac.id === 'cafe' ? fac.gx + 1.75 : fac.gx + fac.w * 0.5;
      const winPt = isoToWorld(winX, fac.gy + fac.d);
      const winR = (68 + lv * 12);
      const winGrad = ctx.createRadialGradient(winPt.x, winPt.y - 16, 6, winPt.x, winPt.y - 16, winR);
      winGrad.addColorStop(0, `rgba(255, 228, 146, ${(0.58 * glowStrength).toFixed(3)})`);
      winGrad.addColorStop(0.45, `rgba(255, 208, 118, ${(0.24 * glowStrength).toFixed(3)})`);
      winGrad.addColorStop(1, 'rgba(255, 208, 118, 0)');
      ctx.fillStyle = winGrad;
      ctx.beginPath();
      ctx.arc(winPt.x, winPt.y - 16, winR, 0, Math.PI * 2);
      ctx.fill();

      // 2. Quầng sáng ấm hắt từ bảng hiệu trên mái
      const signPt = isoToWorld(fac.gx + fac.w * 0.5, fac.gy + fac.d * 0.5);
      const signY = signPt.y - h - 20;
      const signR = 46 + lv * 8;
      const signGrad = ctx.createRadialGradient(signPt.x, signY, 4, signPt.x, signY, signR);
      signGrad.addColorStop(0, `rgba(255, 236, 162, ${(0.62 * glowStrength).toFixed(3)})`);
      signGrad.addColorStop(0.5, `rgba(255, 214, 128, ${(0.22 * glowStrength).toFixed(3)})`);
      signGrad.addColorStop(1, 'rgba(255, 214, 128, 0)');
      ctx.fillStyle = signGrad;
      ctx.beginPath();
      ctx.arc(signPt.x, signY, signR, 0, Math.PI * 2);
      ctx.fill();

      // 3. Riêng Quán Cà Phê: thêm quầng sáng ấm từ sân bàn ngoài trời
      if (fac.id === 'cafe') {
        const patioPt = isoToWorld(fac.gx + 0.42, fac.gy + fac.d * 0.56);
        const pGrad = ctx.createRadialGradient(patioPt.x, patioPt.y - 20, 4, patioPt.x, patioPt.y - 20, 44);
        pGrad.addColorStop(0, `rgba(255, 224, 142, ${(0.44 * glowStrength).toFixed(3)})`);
        pGrad.addColorStop(1, 'rgba(255, 224, 142, 0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(patioPt.x, patioPt.y - 20, 44, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    safeRestore(ctx);
  }

  // ==========================================================================
  // 7. HIỆU ỨNG HẠT LẤP LÁNH & CHỮ NỔI KHI NÂNG CẤP / ĐỔI CÂY
  // ==========================================================================
  const sparkles = [];
  const floatTexts = [];

  function spawnSparklesAtIso(gx, gy, count = 20) {
    const pt = isoToWorld(gx, gy);
    const cols = ['#F6DF9B', '#9DC095', '#F3C6C6', '#FFFDF9'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 24 + Math.random() * 58;
      sparkles.push({
        x: pt.x + (Math.random() - 0.5) * 26,
        y: pt.y - 24 + (Math.random() - 0.5) * 20,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 22,
        size: 3.5 + Math.random() * 4,
        life: 0.75 + Math.random() * 0.45,
        maxLife: 1.2,
        color: cols[i % cols.length],
        rot: Math.random() * Math.PI,
      });
    }
  }

  function spawnFloatTextAtIso(gx, gy, text, bg = '#EBF4E8') {
    const pt = isoToWorld(gx, gy);
    floatTexts.push({
      x: pt.x,
      y: pt.y - 68,
      text,
      bg,
      life: 1.5,
      maxLife: 1.5,
    });
  }

  function drawEffects(ctx) {
    for (const s of sparkles) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      safeSave(ctx);
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? s.size : s.size * 0.36;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      safeRestore(ctx);
    }

    for (const ft of floatTexts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      safeSave(ctx);
      ctx.globalAlpha = alpha;
      ctx.font = '800 12.5px "Nunito", sans-serif';
      const w = ctx.measureText(ft.text).width + 20;
      ctx.fillStyle = ft.bg;
      setOutline(ctx, 1.4);
      ctx.beginPath();
      ctx.roundRect(ft.x - w / 2, ft.y - 12, w, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = TOWN_MAP_CONFIG.palette.outline;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ft.text, ft.x, ft.y + 0.5);
      safeRestore(ctx);
    }
  }

  // ==========================================================================
  // 8. ĐĂNG KÝ LỚP VẼ TRỰC TIẾP QUA window.TownEngine (KHÔNG GHI ĐÈ CTX / ZOOM / PHÍM)
  // ==========================================================================
  let lastKnownTownLevel = 1;
  let townEngineRegistered = false;

  function installCanvasHook() {
    if (townEngineRegistered) return true;
    const canvas = document.getElementById('gameCanvas');
    const engine = global.TownEngine;
    if (!canvas || !engine || typeof engine.registerDrawables !== 'function') return false;

    const ctx = canvas.getContext('2d');
    if (ctx) ctx._townMapHooked = true;
    townEngineRegistered = true;

    // Xóa mảng cây dự phòng của building.js để town-map.js quản lý trọn 25 cây vỉa hè (giữ nguyên scenicTrees của building.js)
    if (global.BUILDING_CONFIG && Array.isArray(global.BUILDING_CONFIG.trees)) {
      global.BUILDING_CONFIG.trees.length = 0;
    }

    // 1. Góp 25 cây vỉa hè & 4 khu tiện ích trực tiếp vào bộ sắp xếp chiều sâu 2.5D của TownEngine
    engine.registerDrawables((drawables, lightPhase) => {
      const lp = lightPhase || engine.getLightingPhase?.() || getLightingPhase();
      for (const spot of TOWN_MAP_CONFIG.sidewalkTreeSpots) {
        drawables.push({
          sortKey: spot.gx + spot.gy,
          draw: (c) => drawDecorTree(c, spot),
        });
      }
      for (const fac of TOWN_MAP_CONFIG.facilities) {
        drawables.push({
          sortKey: fac.gx + fac.w * 0.5 + fac.gy + fac.d * 0.5,
          draw: (c) => drawFacilityBuilding(c, fac, lp),
        });
      }
    });

    // 2. Vẽ quầng ánh sáng vàng ấm ban đêm & hạt lấp lánh ở lớp trên màn đêm của TownEngine
    engine.registerPostAtmosphere((c, lightPhase) => {
      const lp = lightPhase || engine.getLightingPhase?.() || getLightingPhase();
      drawFacilityNightGlows(c, lp);
      drawEffects(c);
    });

    return true;
  }

  // ==========================================================================
  // 9. HIT-TEST CLICK & HOVER TRÊN 4 TIỆN ÍCH (DÙNG CHUNG TownEngine.screenToWorld)
  // ==========================================================================
  function hitTestFacility(clientX, clientY) {
    if (!global.TownEngine || typeof global.TownEngine.screenToWorld !== 'function') return null;
    const worldPt = global.TownEngine.screenToWorld(clientX, clientY);
    if (!worldPt) return null;

    const testPoints = [
      worldToIso(worldPt.x, worldPt.y),
      worldToIso(worldPt.x, worldPt.y + 34),
      worldToIso(worldPt.x, worldPt.y + 62),
    ];

    for (const fac of TOWN_MAP_CONFIG.facilities) {
      for (const iso of testPoints) {
        if (
          iso.gx >= fac.gx - 0.15 &&
          iso.gx <= fac.gx + fac.w + 0.15 &&
          iso.gy >= fac.gy - 0.15 &&
          iso.gy <= fac.gy + fac.d + 0.2
        ) {
          return fac;
        }
      }
    }
    return null;
  }

  function bindFacilityPointerEvents() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._townMapPointerBound) return;
    canvas._townMapPointerBound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    canvas.addEventListener('pointermove', (e) => {
      if (global.CozyBridge?.isAnyModalOpen?.()) {
        hoveredFacilityId = null;
        return;
      }
      const fac = hitTestFacility(e.clientX, e.clientY);
      hoveredFacilityId = fac ? fac.id : null;
      if (fac) canvas.style.cursor = 'pointer';
    });

    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;

      const fac = hitTestFacility(e.clientX, e.clientY);
      if (!fac) return;

      const approachGx = fac.walkwaySide === 'east' ? fac.gx + fac.w + 0.72 : fac.gx - 0.72;
      const approachGy = fac.gy + fac.d * 0.55;
      global.BuildingEngine?.sendLandlordToIso?.(approachGx, approachGy);

      openFacilityCard(fac.id);
    });
  }

  // ==========================================================================
  // 10. GIAO DIỆN "TRANG TRÍ PHỐ" (ĐÁY MÀN HÌNH) & THẺ NÂNG CẤP TIỆN ÍCH
  // ==========================================================================
  let selectedFacilityId = null;

  function injectStylesAndUI() {
    if (document.getElementById('townMapDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'townMapDynamicStyles';
    style.textContent = `
      .tm-hud {
        position: fixed;
        z-index: 24;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .tm-hud {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(12px);
      }

      .tm-top-strip {
        top: 58px;
        right: 18px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }
      .tm-decor-toggle {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 13px;
        border-radius: 999px;
        border: 1.5px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        font: 800 12.5px/1 'Nunito', sans-serif;
        box-shadow: 0 4px 12px rgba(82, 59, 49, 0.08);
        cursor: pointer;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .tm-decor-toggle:hover,
      .tm-decor-toggle.active {
        background: #EBF4E8;
        transform: translateY(-1px);
      }
      .tm-boost-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 11px;
        border-radius: 999px;
        border: 1.5px solid rgba(82, 59, 49, 0.32);
        background: rgba(255, 253, 249, 0.92);
        color: #523B31;
        font: 700 12px/1 'Nunito', sans-serif;
      }
      .tm-boost-chip strong {
        color: #4D7A47;
        font-weight: 800;
      }

      .tm-decor-bar {
        left: 50%;
        bottom: 84px;
        transform: translateX(-50%);
        width: min(560px, calc(100vw - 24px));
        background: rgba(255, 253, 249, 0.96);
        backdrop-filter: blur(10px);
        border: 1.5px solid #523B31;
        border-radius: 20px;
        padding: 12px 14px;
        box-shadow: 0 12px 30px rgba(82, 59, 49, 0.14);
        color: #523B31;
      }
      .tm-decor-bar[hidden] { display: none; }
      .tm-decor-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
      }
      .tm-decor-title { margin: 0; font-size: 13.5px; font-weight: 800; }
      .tm-decor-sub { font-size: 11.5px; color: #8B776D; font-weight: 600; }
      .tm-close-mini {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        border: 1.5px solid #523B31;
        background: #FAF6F0;
        color: #523B31;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .tm-close-mini:hover { background: #F3C6C6; }
      .tm-tree-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      .tm-tree-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        padding: 9px 7px;
        border-radius: 14px;
        border: 1.5px solid rgba(82, 59, 49, 0.22);
        background: #FAF6F0;
        color: #523B31;
        font: 700 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        text-align: center;
        transition: all 0.14s ease;
      }
      .tm-tree-card:hover {
        border-color: #523B31;
        background: #F3ECE2;
        transform: translateY(-2px);
      }
      .tm-tree-card.active {
        border-color: #523B31;
        background: #EBF4E8;
        box-shadow: inset 0 0 0 1px #9DC095;
      }
      .tm-tree-ico {
        width: 36px;
        height: 36px;
        border-radius: 12px;
        border: 1.5px solid rgba(82, 59, 49, 0.25);
        display: grid;
        place-items: center;
        font-size: 19px;
      }
      .tm-tree-state { font-size: 10.5px; font-weight: 800; color: #8B776D; }
      .tm-tree-card.active .tm-tree-state { color: #4A7444; }

      .tm-fac-card {
        right: 16px;
        top: 98px;
        width: min(336px, calc(100vw - 32px));
        background: rgba(255, 253, 249, 0.97);
        backdrop-filter: blur(10px);
        border: 1.5px solid #523B31;
        border-radius: 20px;
        padding: 16px 18px;
        box-shadow: 0 12px 30px rgba(82, 59, 49, 0.14);
        color: #523B31;
        user-select: text;
      }
      .tm-fac-card[hidden] { display: none; }
      .tm-fac-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 8px;
      }
      .tm-fac-title { margin: 0; font-size: 16px; font-weight: 800; line-height: 1.3; }
      .tm-fac-sub { margin: 3px 0 0; font-size: 12px; color: #8B776D; }
      .tm-fac-desc { margin: 0 0 11px; font-size: 12.5px; line-height: 1.5; color: #6E5D54; }
      .tm-fac-pills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
      .tm-pill {
        font-size: 11.5px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1px solid rgba(82, 59, 49, 0.24);
      }
      .tm-pill.sage { background: #EBF4E8; color: #4A7444; }
      .tm-pill.butter { background: #FAF0CE; }
      .tm-pill.peach { background: #FBEFEF; color: #9C5A5A; }

      .tm-req-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 13px; }
      .tm-req-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 7px 11px;
        border-radius: 12px;
        background: #FAF6F0;
        border: 1px solid rgba(82, 59, 49, 0.2);
        font-size: 12.5px;
        font-weight: 700;
      }
      .tm-req-row.ok { background: #EBF4E8; border-color: #9DC095; }
      .tm-up-btn {
        width: 100%;
        padding: 10px 14px;
        border-radius: 13px;
        border: 1.5px solid #523B31;
        background: #9DC095;
        color: #523B31;
        font: 800 13px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .tm-up-btn:hover:not(:disabled) { background: #7FA777; color: #FFFDF9; transform: translateY(-1px); }
      .tm-up-btn:disabled {
        background: #EAE2D7;
        color: #8B776D;
        border-color: rgba(82, 59, 49, 0.28);
        cursor: not-allowed;
      }
      .tm-up-btn.is-max { background: #EBF4E8; color: #4A7444; }

      @media (max-width: 640px) {
        .tm-top-strip { top: 52px; right: 10px; }
        .tm-decor-bar { bottom: 118px; padding: 10px; }
        .tm-tree-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .tm-fac-card { right: 10px; top: 96px; }
      }
    `;
    document.head.appendChild(style);

    const topStrip = document.createElement('div');
    topStrip.className = 'tm-hud tm-top-strip';
    topStrip.id = 'tmTopStrip';
    topStrip.innerHTML = `
      <div class="tm-boost-chip" id="tmRentBoostChip" title="Tổng thưởng % giá thuê từ 4 khu tiện ích">
        Thuê nhà <strong>+0%</strong>
      </div>
      <button class="tm-decor-toggle" id="btnToggleStreetDecor" type="button" title="Đổi loại cây trang trí dọc vỉa hè">
        <span>🌿 Trang trí phố</span>
      </button>
    `;
    document.body.appendChild(topStrip);

    const decorBar = document.createElement('section');
    decorBar.className = 'tm-hud tm-decor-bar';
    decorBar.id = 'tmDecorBar';
    decorBar.hidden = true;
    decorBar.setAttribute('aria-label', 'Chọn cây trang trí vỉa hè');
    document.body.appendChild(decorBar);

    const facCard = document.createElement('aside');
    facCard.className = 'tm-hud tm-fac-card';
    facCard.id = 'tmFacilityCard';
    facCard.hidden = true;
    document.body.appendChild(facCard);

    document.getElementById('btnToggleStreetDecor')?.addEventListener('click', () => toggleDecorBar());

    // Chỉ lắng nghe Esc để đóng thẻ phụ — tuyệt đối không chặn mũi tên, WASD hay phím thu phóng
    global.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!facCard.hidden) closeFacilityCard();
      else if (!decorBar.hidden) toggleDecorBar(false);
    });

    renderDecorBar();
    updateRentBoostChip();
  }

  function updateRentBoostChip() {
    const el = document.getElementById('tmRentBoostChip');
    if (!el) return;
    el.innerHTML = `Thuê nhà <strong>+${getTotalRentBoostPct()}%</strong>`;
  }

  function toggleDecorBar(force) {
    const bar = document.getElementById('tmDecorBar');
    const btn = document.getElementById('btnToggleStreetDecor');
    if (!bar) return;
    const nextOpen = typeof force === 'boolean' ? force : bar.hidden;
    bar.hidden = !nextOpen;
    btn?.classList.toggle('active', nextOpen);
    if (nextOpen) renderDecorBar();
  }

  function selectTreeStyle(styleId) {
    const chosen = TOWN_MAP_CONFIG.treeStyles.find((t) => t.id === styleId);
    if (!chosen) return;
    mapState.treeStyle = chosen.id;
    saveMapState();
    renderDecorBar();

    for (const sample of TOWN_MAP_CONFIG.sidewalkTreeSpots.slice(0, 6)) {
      spawnSparklesAtIso(sample.gx, sample.gy, 6);
    }
    global.CozyBridge?.toast(`Đã đổi vỉa hè sang ${chosen.name} ${chosen.icon}`, 'sage');
  }

  function renderDecorBar() {
    const bar = document.getElementById('tmDecorBar');
    if (!bar) return;

    const cardsHtml = TOWN_MAP_CONFIG.treeStyles
      .map((t) => {
        const isActive = mapState.treeStyle === t.id;
        return `
          <button class="tm-tree-card ${isActive ? 'active' : ''}" data-tree-style="${t.id}" type="button" title="${t.desc}">
            <span class="tm-tree-ico" style="background:${t.swatch};">${t.icon}</span>
            <span>${t.shortName}</span>
            <span class="tm-tree-state">${isActive ? '✓ Đang dùng' : 'Chọn'}</span>
          </button>
        `;
      })
      .join('');

    bar.innerHTML = `
      <div class="tm-decor-head">
        <div>
          <h3 class="tm-decor-title">🌿 Trang trí cây cảnh dọc vỉa hè</h3>
          <span class="tm-decor-sub">Chọn mẫu yêu thích — bản đồ thị trấn đổi ngay lập tức</span>
        </div>
        <button class="tm-close-mini" id="tmCloseDecorBar" type="button" aria-label="Đóng">✕</button>
      </div>
      <div class="tm-tree-grid">${cardsHtml}</div>
    `;

    bar.querySelector('#tmCloseDecorBar')?.addEventListener('click', () => toggleDecorBar(false));
    bar.querySelectorAll('[data-tree-style]').forEach((btn) => {
      btn.addEventListener('click', () => selectTreeStyle(btn.dataset.treeStyle));
    });
  }

  function openFacilityCard(facId) {
    selectedFacilityId = facId;
    renderFacilityCard();
  }

  function closeFacilityCard() {
    selectedFacilityId = null;
    const card = document.getElementById('tmFacilityCard');
    if (card) card.hidden = true;
  }

  function renderFacilityCard() {
    const card = document.getElementById('tmFacilityCard');
    if (!card || !selectedFacilityId) return;

    const fac = TOWN_MAP_CONFIG.facilities.find((f) => f.id === selectedFacilityId);
    if (!fac) {
      closeFacilityCard();
      return;
    }

    const unlocked = isFacilityUnlocked(fac);
    const lv = getFacilityLevel(fac.id);
    const isMax = lv >= fac.maxLevel;
    const bridge = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
    const dueCount = global.SRS?.getDueWords?.()?.length || 0;
    const totalBoost = getTotalRentBoostPct();

    if (!unlocked) {
      card.innerHTML = `
        <div class="tm-fac-head">
          <div>
            <h3 class="tm-fac-title">${fac.icon} ${fac.name}</h3>
            <p class="tm-fac-sub">Tiện ích khu phố · Đang chờ mở khóa</p>
          </div>
          <button class="tm-close-mini" id="tmCloseFacCard" type="button" aria-label="Đóng">✕</button>
        </div>
        <p class="tm-fac-desc">${fac.desc}</p>
        <div class="tm-fac-pills">
          <span class="tm-pill peach">⭐ Mở khóa tự động ở Thị trấn Lv.${fac.unlockLevel}</span>
          <span class="tm-pill sage">Cộng +${fac.rentBoostPct[0]}% → +${fac.rentBoostPct[2]}% giá thuê</span>
        </div>
        <div class="tm-req-list">
          <div class="tm-req-row">
            <span>Cấp Thị trấn hiện tại</span>
            <span>Lv.${getTownLevel()} / Lv.${fac.unlockLevel}</span>
          </div>
        </div>
        <button class="tm-up-btn" type="button" disabled>Đạt Thị trấn Lv.${fac.unlockLevel} để sáng đèn mở cửa</button>
      `;
      card.hidden = false;
      card.querySelector('#tmCloseFacCard')?.addEventListener('click', closeFacilityCard);
      return;
    }

    const cost = isMax ? 0 : fac.upgradeCosts[lv];
    const canAfford = bridge.coins >= cost;
    const curBoost = fac.rentBoostPct[lv - 1];
    const nextBoost = isMax ? curBoost : fac.rentBoostPct[lv];
    const nextHeart = isMax ? 0 : fac.heartBonus[lv];

    card.innerHTML = `
      <div class="tm-fac-head">
        <div>
          <h3 class="tm-fac-title">${fac.icon} ${fac.name}</h3>
          <p class="tm-fac-sub">Cấp ${lv}/${fac.maxLevel} · ${fac.levelNotes[lv - 1]}</p>
        </div>
        <button class="tm-close-mini" id="tmCloseFacCard" type="button" aria-label="Đóng">✕</button>
      </div>
      <p class="tm-fac-desc">${fac.desc}</p>
      <div class="tm-fac-pills">
        <span class="tm-pill sage">Đang cộng: +${curBoost}% giá thuê</span>
        <span class="tm-pill butter">Toàn khu: +${totalBoost}% thuê</span>
      </div>
      ${
        isMax
          ? `<button class="tm-up-btn is-max" type="button" disabled>✨ Đã nâng cấp tối đa (+${curBoost}% giá thuê)</button>`
          : `
            <div class="tm-req-list">
              <div class="tm-req-row ${canAfford ? 'ok' : ''}">
                <span>Chi phí nâng Lv.${lv + 1}</span>
                <span>${Math.floor(bridge.coins)} / ${cost} xu</span>
              </div>
              <div class="tm-req-row ok">
                <span>Ôn từ vựng SRS</span>
                <span>1 từ ${dueCount > 0 ? `đến hạn (${dueCount})` : 'ôn tập'}</span>
              </div>
              <div class="tm-req-row">
                <span>Lợi ích cấp ${lv + 1}</span>
                <span>+${nextBoost}% thuê toàn khu · +${nextHeart}♥</span>
              </div>
            </div>
            <button class="tm-up-btn" id="tmUpgradeFacBtn" type="button" ${canAfford ? '' : 'disabled'}>
              Nâng cấp Lv.${lv + 1} (${cost} xu + 1 từ vựng)
            </button>
          `
      }
    `;

    card.hidden = false;
    card.querySelector('#tmCloseFacCard')?.addEventListener('click', closeFacilityCard);
    card.querySelector('#tmUpgradeFacBtn')?.addEventListener('click', () => upgradeFacility(fac));
  }

  function upgradeFacility(fac) {
    if (!isFacilityUnlocked(fac)) return;
    const curLv = getFacilityLevel(fac.id);
    if (curLv >= fac.maxLevel) return;

    const cost = fac.upgradeCosts[curLv];
    const st = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
    if (st.coins < cost) {
      global.CozyBridge?.toast(`Cần ${cost} xu để nâng cấp ${fac.shortName}.`, 'peach');
      return;
    }

    const applyUpgrade = () => {
      const latest = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
      if (latest.coins < cost) return;
      const nextLv = curLv + 1;
      const heartGain = fac.heartBonus[nextLv - 1] || 6;

      mapState.facilities[fac.id] = { level: nextLv };
      saveMapState();

      if (global.CozyBridge) {
        global.CozyBridge.updateState({
          coins: latest.coins - cost,
          hearts: latest.hearts + heartGain,
        });
      }
      syncRentBoostToSystems();

      const cx = fac.gx + fac.w * 0.5;
      const cy = fac.gy + fac.d * 0.5;
      spawnSparklesAtIso(cx, cy, 26);
      spawnFloatTextAtIso(cx, cy, `✨ ${fac.shortName} Lv.${nextLv} (+${fac.rentBoostPct[nextLv - 1]}% thuê!)`, '#EBF4E8');
      global.CozyBridge?.toast(
        `Đã nâng ${fac.name} lên Lv.${nextLv} — giá thuê toàn khu +${getTotalRentBoostPct()}%!`,
        'sage'
      );
      renderFacilityCard();
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Giải 1 từ vựng đến hạn nâng ${fac.shortName} lên Lv.${curLv + 1}`,
        count: 1,
        onSuccess: applyUpgrade,
      });
    } else {
      applyUpgrade();
    }
  }

  // ==========================================================================
  // 11. VÒNG LẶP CẬP NHẬT HẠT LẤP LÁNH & TỰ ĐỘNG SÁNG ĐÈN KHI LÊN CẤP THỊ TRẤN
  // ==========================================================================
  let lastTs = 0;

  function mapLoop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animTime += dt;

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life -= dt;
      if (s.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 42 * dt;
      s.rot += 2.5 * dt;
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        floatTexts.splice(i, 1);
        continue;
      }
      ft.y -= 24 * dt;
    }

    const curTownLv = getTownLevel();
    if (curTownLv !== lastKnownTownLevel) {
      const prevLv = lastKnownTownLevel;
      lastKnownTownLevel = curTownLv;
      for (const fac of TOWN_MAP_CONFIG.facilities) {
        if (fac.unlockLevel > prevLv && fac.unlockLevel <= curTownLv) {
          spawnSparklesAtIso(fac.gx + fac.w * 0.5, fac.gy + fac.d * 0.5, 28);
          spawnFloatTextAtIso(fac.gx + fac.w * 0.5, fac.gy + fac.d * 0.5, `💡 Đã mở ${fac.shortName}!`, '#FAF0CE');
          global.CozyBridge?.toast(`${fac.icon} ${fac.name} đã sáng đèn mở cửa (+${fac.rentBoostPct[0]}% thuê)!`, 'sage');
        }
      }
      syncRentBoostToSystems();
      if (selectedFacilityId) renderFacilityCard();
    }

    requestAnimationFrame(mapLoop);
  }

  function initTownMap() {
    injectStylesAndUI();
    lastKnownTownLevel = getTownLevel();

    const waitReady = (tries = 0) => {
      const hooked = installCanvasHook();
      if (hooked && global.BuildingEngine) {
        syncTimePreviewFromBuilding();
        bindFacilityPointerEvents();
        syncRentBoostToSystems();
        if (global.CozyBridge) {
          global.CozyBridge.on('stateChange', () => {
            if (selectedFacilityId) renderFacilityCard();
          });
        }
      } else if (tries < 60) {
        setTimeout(() => waitReady(tries + 1), 50);
      }
    };
    waitReady();

    requestAnimationFrame(mapLoop);
  }

  // Xuất API sạch ra global
  global.TOWN_MAP_CONFIG = TOWN_MAP_CONFIG;
  global.TownMapEngine = {
    CONFIG: TOWN_MAP_CONFIG,
    getState: () => mapState,
    getTreeStyle: () => mapState.treeStyle,
    setTreeStyle: selectTreeStyle,
    getTotalRentBoostPct,
    isFacilityUnlocked,
    openFacilityCard,
    closeFacilityCard,
    toggleDecorBar,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTownMap);
  } else {
    initTownMap();
  }
})(window);
