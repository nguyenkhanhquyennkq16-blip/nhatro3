/**
 * ============================================================================
 * COZY APARTMENT — 2.5D TOWN DECORATION & 4 FACILITIES MODULE (town-map.js)
 * ============================================================================
 * Module độc lập mở rộng cho building.js (Bản Đồ Thị Trấn 2.5D Isometric):
 *  1. Chế độ "Trang trí phố" (giống thanh chọn dưới đáy Happy Citizens):
 *     Đổi ngay loại cây dọc vỉa hè: Cây thông xanh, Cây hoa anh đào hồng,
 *     Cây kem pastel, Bụi hoa nhỏ — tự động lưu vào localStorage.
 *  2. 4 Khu Tiện Ích 2.5D quanh ngã tư đường phố (tự mở khóa & sáng đèn theo cấp):
 *     - Quầy Lễ Tân & Trạm Giao Hàng (Lv.1)
 *     - Tiệm Giặt Sấy Tự Động (Lv.2)
 *     - Khu Ăn Uống & Cà Phê (Lv.3)
 *     - Phòng Tập Gym & Yoga (Lv.5)
 *     Click vào tiện ích để mở thẻ nâng cấp (Lv.1 -> Lv.3) bằng Xu + 1 từ vựng đến hạn
 *     trong srs.js, cộng % tăng giá thuê cho toàn bộ nhà trọ.
 *
 * Bảo toàn 100% các file & khóa localStorage cũ. Lưu riêng tại: cozy_apt_town_map_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH TRANG TRÍ CÂY CẢNH & 4 KHU TIỆN ÍCH 2.5D (TOWN_MAP_CONFIG)
  // ==========================================================================
  const TOWN_MAP_CONFIG = {
    storageKey: 'cozy_apt_town_map_v1',

    palette: {
      outline: '#5C4B43',
      milk: '#FFFDF9',
      cream: '#FAF6F0',
      sage: '#9DC095',
      sageSoft: '#EBF4E8',
      peach: '#F3C6C6',
      peachSoft: '#FBEFEF',
      butter: '#F6DF9B',
      barrierYellow: '#F4CE5C',
      barrierDark: '#47413D',
    },

    // 4 mẫu cây trang trí vỉa hè cho thanh chọn "Trang trí phố"
    treeStyles: [
      {
        id: 'pine',
        name: 'Cây thông xanh',
        shortName: 'Thông xanh',
        icon: '🌲',
        swatch: '#7FAE7C',
        desc: 'Tán thông 3 tầng xanh mát dọc vỉa hè.',
      },
      {
        id: 'sakura',
        name: 'Cây hoa anh đào hồng',
        shortName: 'Anh đào hồng',
        icon: '🌸',
        swatch: '#F6B8C9',
        desc: 'Hoa anh đào pastel nở rộ kèm cánh hoa rơi nhẹ.',
      },
      {
        id: 'pastelCream',
        name: 'Cây kem pastel',
        shortName: 'Kem pastel',
        icon: '🍦',
        swatch: '#F7DCAD',
        desc: 'Tán tròn bồng bềnh sắc kem bơ, dâu & bạc hà dịu mắt.',
      },
      {
        id: 'flowerBush',
        name: 'Bụi hoa nhỏ',
        shortName: 'Bụi hoa nhỏ',
        icon: '🌼',
        swatch: '#B9DC9E',
        desc: 'Bụi lá thấp xinh xắn điểm hoa pastel quanh lối đi.',
      },
    ],

    // Danh sách tọa độ trồng cây dọc vỉa hè & viền công viên (tránh toàn bộ nhà, đèn, ghế đá, ngã tư & 4 tiện ích)
    sidewalkTreeSpots: [
      // Dọc vỉa hè phía Bắc đại lộ trung tâm (gy = 6.08)
      { gx: 1.25, gy: 6.08, size: 0.94, tone: 0 },
      { gx: 4.18, gy: 6.08, size: 0.90, tone: 1 },
      { gx: 5.52, gy: 6.08, size: 0.95, tone: 2 },
      { gx: 7.98, gy: 6.08, size: 0.88, tone: 0 },
      { gx: 9.32, gy: 6.08, size: 0.96, tone: 1 },
      { gx: 11.88, gy: 6.08, size: 0.92, tone: 2 },
      { gx: 16.45, gy: 6.08, size: 0.94, tone: 0 },
      { gx: 19.45, gy: 6.08, size: 0.90, tone: 1 },
      { gx: 21.05, gy: 6.08, size: 0.98, tone: 2 },

      // Dọc vỉa hè phía Nam đại lộ trung tâm (gy = 10.12)
      { gx: 0.85, gy: 10.12, size: 0.95, tone: 1 },
      { gx: 4.18, gy: 10.12, size: 0.89, tone: 2 },
      { gx: 5.52, gy: 10.12, size: 0.93, tone: 0 },
      { gx: 7.98, gy: 10.12, size: 0.90, tone: 1 },
      { gx: 9.32, gy: 10.12, size: 0.96, tone: 2 },
      { gx: 11.88, gy: 10.12, size: 0.91, tone: 0 },
      { gx: 16.35, gy: 10.12, size: 0.95, tone: 1 },
      { gx: 19.55, gy: 10.12, size: 0.92, tone: 2 },
      { gx: 21.05, gy: 10.12, size: 0.98, tone: 0 },

      // Hàng cây công viên viền ngoài khu trọ (không đè lên 4 công trình tiện ích)
      { gx: 0.55, gy: 1.45, size: 1.06, tone: 0 },
      { gx: 2.95, gy: 1.20, size: 0.96, tone: 1 },
      { gx: 4.85, gy: 1.25, size: 0.92, tone: 2 },
      { gx: 8.65, gy: 1.25, size: 0.94, tone: 0 },
      { gx: 20.45, gy: 2.35, size: 1.06, tone: 1 },
      { gx: 20.45, gy: 5.10, size: 0.92, tone: 2 },
      { gx: 0.55, gy: 14.70, size: 1.04, tone: 1 },
      { gx: 4.85, gy: 14.85, size: 0.96, tone: 0 },
      { gx: 8.55, gy: 14.85, size: 0.94, tone: 2 },
      { gx: 20.45, gy: 13.75, size: 1.05, tone: 0 },
    ],

    // 4 Khu Tiện Ích Xung Quanh Ngã Tư Khu Trọ trên bản đồ 2.5D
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
        walkwaySide: 'east', // Nối thẳng ra vỉa hè phố nhánh gx = 12.7
        maxLevel: 3,
        upgradeCosts: [0, 90, 210],
        rentBoostPct: [4, 10, 18],      // % tăng giá thuê toàn bộ nhà trọ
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
        levelNotes: ['2 máy giặt lồng xoay tự động', 'Thêm máy sấy & đèn bảng hiệu', 'Tiệm giặt ủi cao cấp thơm dịu'],
      },
      {
        id: 'cafe',
        name: 'Khu Ăn Uống & Cà Phê',
        shortName: 'Ăn Uống & Cà Phê',
        icon: '☕',
        unlockLevel: 3,
        gx: 16.35,
        gy: 0.35,
        w: 2.75,
        d: 1.75,
        walkwaySide: 'west', // Nối thẳng ra vỉa hè phố nhánh gx = 15.9
        maxLevel: 3,
        upgradeCosts: [0, 130, 290],
        rentBoostPct: [6, 14, 24],
        heartBonus: [0, 7, 14],
        passiveCoinsPerMin: [3, 7, 13],
        desc: 'Mái hiên sọc pastel, bánh croissant nóng hổi và góc bàn cà phê ngoài trời siêu chill.',
        levelNotes: ['Quán nhỏ có mái hiên & 1 bàn sân', 'Mở rộng hiên bánh & đèn dây ấm', 'Tiệm cà phê sân vườn nổi tiếng phố trọ'],
      },
      {
        id: 'gym',
        name: 'Phòng Tập Gym & Yoga',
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
      treeStyle: 'pine', // Mặc định: Cây thông xanh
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
  // 3. TRẠNG THÁI MỞ KHÓA & % TĂNG GIÁ THUÊ TOÀN KHU TRỌ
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

  function syncRentBoostToSystems() {
    // 1. Nối % tăng giá thuê vào BuildingEngine.getRoomRentPerCycle (nếu chưa wrap)
    if (global.BuildingEngine && typeof global.BuildingEngine.getRoomRentPerCycle === 'function' && !global.BuildingEngine._townMapRentHooked) {
      const origRent = global.BuildingEngine.getRoomRentPerCycle.bind(global.BuildingEngine);
      global.BuildingEngine._townMapRentHooked = true;
      global.BuildingEngine.getRoomRentPerCycle = function (room) {
        const base = origRent(room);
        const boost = 1 + getTotalRentBoostPct() / 100;
        return Math.round(base * boost);
      };
    }

    // 2. Đồng bộ thu nhập thụ động ngoại tuyến (IdleEarnings trong srs.js)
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
  // 4. TIỆN ÍCH VẼ 2.5D ISOMETRIC ĐỒNG BỘ 100% VỚI BUILDING.JS
  // ==========================================================================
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

  function setOutline(ctx, w = 1.6) {
    ctx.strokeStyle = TOWN_MAP_CONFIG.palette.outline;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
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

  function drawIsoBox(ctx, gx, gy, w, d, h, colors, strokeW = 1.5, baseElev = 0) {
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

  function drawIsoFace(ctx, gx1, gy1, gx2, gy2, h, fill, strokeW = 1.4, baseElev = 0) {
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
  // 5. VẼ 4 LOẠI CÂY TRANG TRÍ VỈA HÈ (THÔNG XANH, ANH ĐÀO, KEM PASTEL, BỤI HOA)
  // ==========================================================================
  let animTime = 0;

  function drawDecorTree(ctx, spot) {
    const pt = isoToWorld(spot.gx, spot.gy);
    const s = spot.size || 1;
    const sway = Math.sin(animTime * 1.6 + spot.gx * 0.9 + spot.gy * 0.4) * 1.4;
    const style = mapState.treeStyle;

    ctx.save();

    // Bóng tròn mềm dưới gốc cây
    ctx.fillStyle = 'rgba(72, 90, 62, 0.17)';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y + 2.5, (style === 'flowerBush' ? 16 : 19) * s, (style === 'flowerBush' ? 7.5 : 9.5) * s, 0, 0, Math.PI * 2);
    ctx.fill();

    if (style === 'pine') {
      // --- (1) CÂY THÔNG XANH 3 TẦNG ---
      ctx.fillStyle = '#9D7356';
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.roundRect(pt.x - 3.6 * s, pt.y - 16 * s, 7.2 * s, 17 * s, 2.5);
      ctx.fill();
      ctx.stroke();

      const tiers = [
        { y: -12, w: 20, h: 17, col: '#6F9F72' },
        { y: -23, w: 16, h: 16, col: '#82B382' },
        { y: -33, w: 11.5, h: 15, col: '#98C794' },
      ];
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        const sw = sway * (0.4 + i * 0.35);
        fillPoly(
          ctx,
          [
            { x: pt.x + sw, y: pt.y + (t.y - t.h) * s },
            { x: pt.x - t.w * s + sw * 0.4, y: pt.y + t.y * s },
            { x: pt.x + t.w * s + sw * 0.4, y: pt.y + t.y * s },
          ],
          t.col,
          1.55
        );
      }
      // Điểm nhấn sáng nhẹ trên đỉnh thông
      ctx.fillStyle = 'rgba(255, 253, 245, 0.45)';
      ctx.beginPath();
      ctx.arc(pt.x - 1.5 * s + sway, pt.y - 42 * s, 2.3 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'sakura') {
      // --- (2) CÂY HOA ANH ĐÀO HỒNG + CÁNH HOA RƠI NHẸ ---
      ctx.fillStyle = '#8F6A58';
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.roundRect(pt.x - 4 * s, pt.y - 25 * s, 8 * s, 26 * s, 3);
      ctx.fill();
      ctx.stroke();

      // Tán hoa anh đào 4 cụm bồng bềnh hồng phấn
      ctx.fillStyle = '#EFA8BC';
      ctx.beginPath();
      ctx.arc(pt.x - 12 * s + sway * 0.7, pt.y - 29 * s, 12.5 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 12 * s + sway * 0.7, pt.y - 28 * s, 12 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FAD0DD';
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 39 * s, 16 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Đốm hoa trắng hồng rực rỡ
      const petals = [[-7, -41], [6, -37], [-3, -31], [11, -27], [-12, -28]];
      for (const [ox, oy] of petals) {
        ctx.fillStyle = '#FFF5F8';
        ctx.beginPath();
        ctx.arc(pt.x + ox * s + sway * 0.8, pt.y + oy * s, 2.3 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2 cánh hoa rơi chậm êm dịu
      for (let p = 0; p < 2; p++) {
        const cycle = (animTime * 0.45 + spot.gx * 0.37 + p * 0.5) % 1;
        const px = pt.x + (p === 0 ? -9 : 8) * s + Math.sin(cycle * 6 + p) * 5;
        const py = pt.y - 26 * s + cycle * 26 * s;
        ctx.globalAlpha = Math.sin(cycle * Math.PI) * 0.85;
        ctx.fillStyle = '#F9BDD0';
        ctx.beginPath();
        ctx.ellipse(px, py, 2.4, 1.5, cycle * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === 'pastelCream') {
      // --- (3) CÂY KEM PASTEL NGỌT NGÀO (2 TẦNG TRÒN MỀM) ---
      ctx.fillStyle = '#C9A27E';
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.roundRect(pt.x - 3.8 * s, pt.y - 22 * s, 7.6 * s, 23 * s, 3);
      ctx.fill();
      ctx.stroke();

      const schemes = [
        ['#FBE8C2', '#F7C9D4', '#FFFDF9'], // Kem bơ - dâu
        ['#D2ECDB', '#FBE7BE', '#FFFDF9'], // Bạc hà - vani
        ['#E6D8F7', '#F9CEDB', '#FFFDF9'], // Lavender - hồng sữa
      ];
      const [baseCol, topCol, dotCol] = schemes[spot.tone % schemes.length];

      // Tầng kem dưới
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.ellipse(pt.x + sway * 0.5, pt.y - 25 * s, 16 * s, 12.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tầng kem trên
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 38 * s, 11.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hạt cốm / bông kem nhỏ trên đỉnh
      ctx.fillStyle = dotCol;
      ctx.beginPath();
      ctx.arc(pt.x + sway, pt.y - 49 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // --- (4) BỤI HOA NHỎ XINH DỌC VỈA HÈ ---
      setOutline(ctx, 1.5);
      ctx.fillStyle = '#92BE83';
      ctx.beginPath();
      ctx.arc(pt.x - 9 * s, pt.y - 6 * s, 8.5 * s, 0, Math.PI * 2);
      ctx.arc(pt.x + 9 * s, pt.y - 6 * s, 8.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#A9D297';
      ctx.beginPath();
      ctx.arc(pt.x + sway * 0.35, pt.y - 11 * s, 10.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Các bông hoa pastel 5 điểm
      const blooms = [
        [-8, -7, '#F5B5C8'],
        [-2, -14, '#F8DF8C'],
        [6, -12, '#FFFDF9'],
        [9, -5, '#F5B5C8'],
        [1, -6, '#F8DF8C'],
      ];
      for (const [ox, oy, col] of blooms) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(pt.x + ox * s + sway * 0.25, pt.y + oy * s, 2.9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // ==========================================================================
  // 6. VẼ 4 CÔNG TRÌNH TIỆN ÍCH 2.5D QUANH NGÃ TƯ (SÁNG ĐÈN KHI MỞ KHÓA)
  // ==========================================================================
  let hoveredFacilityId = null;

  function drawMiniBarrier(ctx, gx1, gy1, gx2, gy2) {
    const P = TOWN_MAP_CONFIG.palette;
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    setOutline(ctx, 1.8);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - 15);
    ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y - 15);
    ctx.stroke();

    const stripes = 5;
    for (let i = 0; i < stripes; i++) {
      const t0 = i / stripes;
      const t1 = (i + 1) / stripes;
      const x0 = a.x + (b.x - a.x) * t0;
      const y0 = a.y + (b.y - a.y) * t0;
      const x1 = a.x + (b.x - a.x) * t1;
      const y1 = a.y + (b.y - a.y) * t1;
      fillPoly(
        ctx,
        [
          { x: x0, y: y0 - 14 },
          { x: x1, y: y1 - 14 },
          { x: x1, y: y1 - 7 },
          { x: x0, y: y0 - 7 },
        ],
        i % 2 === 0 ? P.barrierYellow : P.barrierDark,
        0
      );
    }
    fillPoly(
      ctx,
      [
        { x: a.x, y: a.y - 14 },
        { x: b.x, y: b.y - 14 },
        { x: b.x, y: b.y - 7 },
        { x: a.x, y: a.y - 7 },
      ],
      null,
      1.3
    );
  }

  function drawFacilityBadge(ctx, cx, cy, text, unlocked, isHovered) {
    ctx.save();
    ctx.font = '800 11px "Nunito", sans-serif';
    const w = Math.max(76, ctx.measureText(text).width + 18);
    const h = 22;
    ctx.fillStyle = isHovered ? '#FFF3CB' : unlocked ? '#FFFDF9' : '#F3ECE2';
    setOutline(ctx, isHovered ? 2.0 : 1.5);
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = TOWN_MAP_CONFIG.palette.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  function drawFacilityBuilding(ctx, fac) {
    const unlocked = isFacilityUnlocked(fac);
    const lv = getFacilityLevel(fac.id);
    const isHovered = hoveredFacilityId === fac.id;
    const { gx, gy, w, d } = fac;

    ctx.save();

    // 1. Nền lát gạch & lối đi nối ra vỉa hè ngã tư
    drawIsoQuad(ctx, gx - 0.12, gy - 0.12, w + 0.24, d + 0.24, unlocked ? '#EFE5D6' : '#DDD2C2', 1.4);
    if (fac.walkwaySide === 'east') {
      drawIsoQuad(ctx, gx + w + 0.1, gy + d * 0.3, 0.52, d * 0.42, '#EFE5D6', 1.0);
    } else {
      drawIsoQuad(ctx, gx - 0.62, gy + d * 0.3, 0.52, d * 0.42, '#EFE5D6', 1.0);
    }

    // Hiệu ứng ánh đèn nền ấm tỏa nhẹ khi đã mở khóa
    const center = isoToWorld(gx + w * 0.5, gy + d * 0.5);
    if (unlocked) {
      const glowRadius = 56 + lv * 14;
      const g = ctx.createRadialGradient(center.x, center.y - 10, 6, center.x, center.y - 10, glowRadius);
      g.addColorStop(0, lv >= 3 ? 'rgba(255, 240, 178, 0.42)' : 'rgba(255, 244, 198, 0.28)');
      g.addColorStop(1, 'rgba(255, 244, 198, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(center.x, center.y - 10, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Làm dịu nhẹ màu công trình nếu chưa mở khóa
    if (!unlocked) {
      ctx.globalAlpha = 0.78;
    }

    // 2. Vẽ kiến trúc đặc trưng của từng khu tiện ích
    const h = 44 + (unlocked ? (lv - 1) * 4 : 0);

    if (fac.id === 'reception') {
      // --- QUẦY LỄ TÂN & TRẠM GIAO HÀNG ---
      drawIsoBox(ctx, gx, gy, w, d, h, {
        top: '#A5CEB6',
        left: '#FBF4E9',
        right: '#EDE0CE',
      }, 1.7);

      // Mái bo viền xanh xô thơm ấm cúng
      drawIsoBox(ctx, gx - 0.08, gy - 0.08, w + 0.16, d + 0.16, 8, {
        top: '#9BC8AE',
        left: '#85B59A',
        right: '#73A489',
      }, 1.5, h);

      // Cửa kính quầy đón khách sáng đèn vàng ấm
      const winCol = unlocked ? '#FFF2BE' : '#CBD6DC';
      drawIsoFace(ctx, gx + 0.25, gy + d + 0.01, gx + 1.35, gy + d + 0.01, 22, winCol, 1.4, 8);
      // Cửa giao nhận bưu kiện
      drawIsoFace(ctx, gx + 1.55, gy + d + 0.01, gx + 2.2, gy + d + 0.01, 26, '#DFB990', 1.4, 2);

      // Kiện hàng bưu kiện xếp bên hông phải
      drawIsoBox(ctx, gx + w - 0.65, gy + d - 0.55, 0.45, 0.42, 11, {
        top: '#ECC58D', left: '#DFB377', right: '#C99B60',
      }, 1.2, 0);
      if (unlocked && lv >= 2) {
        drawIsoBox(ctx, gx + w - 0.56, gy + d - 0.48, 0.32, 0.3, 9, {
          top: '#F6DF9B', left: '#E6CB7C', right: '#D2B565',
        }, 1.1, 11);
      }

      // Chuông lễ tân & biểu tượng gói hàng trên mái
      const roofPt = isoToWorld(gx + w * 0.5, gy + d * 0.5);
      ctx.fillStyle = '#F6DF9B';
      setOutline(ctx, 1.4);
      ctx.beginPath();
      ctx.arc(roofPt.x, roofPt.y - h - 10, 8, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (fac.id === 'laundry') {
      // --- TIỆM GIẶT SẤY TỰ ĐỘNG (BIỂU TƯỢNG MÁY GIẶT XOAY) ---
      drawIsoBox(ctx, gx, gy, w, d, h, {
        top: '#B4D4E6',
        left: '#F2F8FA',
        right: '#DFEDF2',
      }, 1.7);

      // Viền mái pastel xanh trời
      drawIsoBox(ctx, gx - 0.08, gy - 0.08, w + 0.16, d + 0.16, 7, {
        top: '#9BC4DC',
        left: '#85B1CB',
        right: '#729EB9',
      }, 1.5, h);

      // Mặt kính rộng nhìn thấy 2 máy giặt + lồng giặt xoay khi đã mở khóa
      const glassCol = unlocked ? '#E8F7FC' : '#C8D3D9';
      drawIsoFace(ctx, gx + 0.22, gy + d + 0.01, gx + w - 0.22, gy + d + 0.01, 25, glassCol, 1.4, 5);

      const wmCount = unlocked && lv >= 2 ? 2 : 1;
      for (let i = 0; i < wmCount; i++) {
        const wPt = isoToWorld(gx + (wmCount === 1 ? w * 0.5 : 0.72 + i * 0.95), gy + d + 0.02);
        const cx = wPt.x;
        const cy = wPt.y - 15;
        ctx.fillStyle = '#FFFDF9';
        setOutline(ctx, 1.3);
        ctx.beginPath();
        ctx.roundRect(cx - 8, cy - 9, 16, 18, 3);
        ctx.fill();
        ctx.stroke();

        // Lồng kính máy giặt xoay tròn
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy + 1.5, 5.2, 0, Math.PI * 2);
        ctx.fillStyle = unlocked ? '#BCE2F2' : '#B9C4CA';
        ctx.fill();
        if (unlocked) {
          ctx.clip();
          ctx.translate(cx, cy + 1.5);
          ctx.rotate(animTime * (2.8 + lv * 0.6) + i);
          ctx.fillStyle = '#F3C6C6';
          ctx.beginPath(); ctx.arc(2.5, 1, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#9DC095';
          ctx.beginPath(); ctx.arc(-2, -1.8, 2.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        setOutline(ctx, 1.2);
        ctx.beginPath();
        ctx.arc(cx, cy + 1.5, 5.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Biểu tượng máy giặt tròn nổi trên biển nóc
      const signPt = isoToWorld(gx + w * 0.5, gy + d * 0.5);
      ctx.fillStyle = '#FFFDF9';
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.arc(signPt.x, signPt.y - h - 17, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = unlocked ? '#A5C7DC' : '#B9C4CA';
      ctx.beginPath();
      ctx.arc(signPt.x, signPt.y - h - 17, 5.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (fac.id === 'cafe') {
      // --- KHU ĂN UỐNG & CÀ PHÊ (MÁI HIÊN PASTEL & BÀN NGOÀI TRỜI) ---
      const shopW = 1.85;
      drawIsoBox(ctx, gx + 0.85, gy, shopW, d, h, {
        top: '#F0B6A2',
        left: '#FCF3EA',
        right: '#EDE0D2',
      }, 1.7);

      // Mái hiên sọc hồng đào - trắng kem nhô ra phía trước quán
      const stripes = 6;
      for (let i = 0; i < stripes; i++) {
        const sx1 = gx + 0.85 + (shopW * i) / stripes;
        const sx2 = gx + 0.85 + (shopW * (i + 1)) / stripes;
        const aTop = isoToWorld(sx1, gy + d);
        const bTop = isoToWorld(sx2, gy + d);
        const aBot = isoToWorld(sx1, gy + d + 0.42);
        const bBot = isoToWorld(sx2, gy + d + 0.42);
        fillPoly(
          ctx,
          [
            { x: aTop.x, y: aTop.y - h + 6 },
            { x: bTop.x, y: bTop.y - h + 6 },
            { x: bBot.x, y: bBot.y - h + 17 },
            { x: aBot.x, y: aBot.y - h + 17 },
          ],
          i % 2 === 0 ? '#F3B7B7' : '#FFFDF9',
          1.1
        );
      }

      // Cửa kính ấm áp & bảng thực đơn
      drawIsoFace(ctx, gx + 1.05, gy + d + 0.01, gx + 2.45, gy + d + 0.01, 20, unlocked ? '#FFF0C0' : '#CFD6DA', 1.4, 4);

      // Góc bàn cà phê ngoài trời + ô che pastel phía sân tây của quán
      const tablePt = isoToWorld(gx + 0.42, gy + d * 0.56);
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.moveTo(tablePt.x, tablePt.y);
      ctx.lineTo(tablePt.x, tablePt.y - 12);
      ctx.stroke();
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(tablePt.x, tablePt.y - 13, 12, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 2 ghế tròn nhỏ cạnh bàn
      for (const [ox, oy] of [[-13, 3], [13, -1]]) {
        ctx.fillStyle = '#F3C6C6';
        ctx.beginPath();
        ctx.ellipse(tablePt.x + ox, tablePt.y - 6 + oy, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Ô che nắng pastel khi đạt Lv.2+ hoặc đã mở khóa
      if (unlocked) {
        setOutline(ctx, 1.5);
        ctx.beginPath();
        ctx.moveTo(tablePt.x, tablePt.y - 13);
        ctx.lineTo(tablePt.x, tablePt.y - 35);
        ctx.stroke();
        ctx.fillStyle = lv >= 2 ? '#9DC095' : '#F6DF9B';
        ctx.beginPath();
        ctx.arc(tablePt.x, tablePt.y - 31, 16, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Làn khói cà phê ấm bay nhẹ trên mái khi đã mở khóa
      if (unlocked) {
        const cupPt = isoToWorld(gx + 1.75, gy + d * 0.5);
        ctx.save();
        ctx.strokeStyle = 'rgba(182, 156, 140, 0.72)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 2; i++) {
          const sx = cupPt.x - 4 + i * 8;
          const rise = (animTime * 12 + i * 6) % 14;
          const wave = Math.sin(animTime * 2.6 + i) * 3;
          ctx.beginPath();
          ctx.moveTo(sx, cupPt.y - h - 6 - rise * 0.4);
          ctx.quadraticCurveTo(sx + wave, cupPt.y - h - 14 - rise * 0.4, sx - wave * 0.5, cupPt.y - h - 22 - rise * 0.4);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else if (fac.id === 'gym') {
      // --- PHÒNG TẬP GYM & YOGA (CỬA KÍNH LỚN & BIỂN HIỆU QUẢ TẠ) ---
      drawIsoBox(ctx, gx, gy, w, d, h + 4, {
        top: '#A4C5B4',
        left: '#F3F7F4',
        right: '#DFEAE3',
      }, 1.7);

      // Mái hiện đại bo viền pastel
      drawIsoBox(ctx, gx - 0.08, gy - 0.08, w + 0.16, d + 0.16, 6, {
        top: '#8BB89F',
        left: '#77A48B',
        right: '#659279',
      }, 1.5, h + 4);

      // Hệ cửa kính lớn toàn mặt tiền (sáng đèn ấm khi mở khóa, lộ thảm yoga pastel mờ bên trong)
      const glassC = unlocked ? '#E3F6F1' : '#C6D1D4';
      drawIsoFace(ctx, gx + 0.2, gy + d + 0.01, gx + w - 0.2, gy + d + 0.01, 29, glassC, 1.5, 4);
      // Vạch chia khung kính & ánh chéo phản chiếu
      const gMid = isoToWorld(gx + w * 0.5, gy + d + 0.02);
      setOutline(ctx, 1.3);
      ctx.beginPath();
      ctx.moveTo(gMid.x, gMid.y - 33);
      ctx.lineTo(gMid.x, gMid.y - 4);
      ctx.stroke();
      if (unlocked) {
        // Thảm Yoga hồng đào nhìn xuyên qua kính
        drawIsoFace(ctx, gx + 0.4, gy + d + 0.02, gx + 1.15, gy + d + 0.02, 5, 'rgba(243, 198, 198, 0.85)', 0, 5);
        // Ánh đèn trần ấm hắt sau kính
        drawIsoFace(ctx, gx + 0.25, gy + d + 0.02, gx + w - 0.25, gy + d + 0.02, 7, 'rgba(255, 245, 198, 0.55)', 0, 26);
      }

      // Biển hiệu quả tạ sắc nét dựng trên mái
      const signPt = isoToWorld(gx + w * 0.5, gy + d * 0.5);
      const sy = signPt.y - h - 22;
      ctx.fillStyle = '#FFFDF9';
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.roundRect(signPt.x - 19, sy - 9, 38, 18, 8);
      ctx.fill();
      ctx.stroke();

      // Vẽ icon quả tạ màu xanh xô thơm đậm
      ctx.fillStyle = unlocked ? '#6B997C' : '#9AA4A8';
      ctx.fillRect(signPt.x - 9, sy - 1.5, 18, 3);
      ctx.beginPath();
      ctx.roundRect(signPt.x - 13, sy - 5.5, 4.5, 11, 1.5);
      ctx.roundRect(signPt.x + 8.5, sy - 5.5, 4.5, 11, 1.5);
      ctx.fill();
      ctx.stroke();
    }

    ctx.globalAlpha = 1;

    // 3. Nếu chưa mở khóa: đặt rào chắn sọc vàng-đen phía trước & biển khóa Lv.X
    if (!unlocked) {
      drawMiniBarrier(ctx, gx + 0.15, gy + d + 0.16, gx + w - 0.15, gy + d + 0.16);
    }

    // 4. Biển tên tiện ích lơ lửng gọn gàng phía trên mái
    const topCenter = isoToWorld(gx + w * 0.5, gy + d * 0.5);
    const badgeLabel = unlocked
      ? `${fac.icon} ${fac.shortName} · Lv.${lv}`
      : `🔒 ${fac.shortName} (Lv.${fac.unlockLevel})`;
    drawFacilityBadge(ctx, topCenter.x, topCenter.y - h - 38, badgeLabel, unlocked, isHovered);

    ctx.restore();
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
      ctx.save();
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
      ctx.restore();
    }

    for (const ft of floatTexts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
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
      ctx.restore();
    }
  }

  // ==========================================================================
  // 8. HOOK RENDER 60FPS VÀO CANVAS CỦA BUILDING.JS (KHÔNG SỬA BUILDING.JS)
  // ==========================================================================
  let lastWorldTransform = null;
  let inBuildingRender = false;
  let saveDepth = 0;
  let backPassDrawn = false;
  let lastKnownTownLevel = 1;

  function collectTownDrawables() {
    const items = [];
    for (const spot of TOWN_MAP_CONFIG.sidewalkTreeSpots) {
      items.push({
        sortKey: spot.gx + spot.gy,
        draw: (ctx) => drawDecorTree(ctx, spot),
      });
    }
    for (const fac of TOWN_MAP_CONFIG.facilities) {
      items.push({
        sortKey: fac.gx + fac.w * 0.5 + fac.gy + fac.d * 0.5,
        draw: (ctx) => drawFacilityBuilding(ctx, fac),
      });
    }
    items.sort((a, b) => a.sortKey - b.sortKey);
    return items;
  }

  function installCanvasHook() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx || ctx._townMapHooked) return Boolean(ctx?._townMapHooked);

    ctx._townMapHooked = true;

    // Xóa mảng cây mặc định của building.js để town-map.js vẽ toàn bộ cây theo mẫu người chơi chọn
    if (global.BUILDING_CONFIG && Array.isArray(global.BUILDING_CONFIG.trees)) {
      global.BUILDING_CONFIG.trees.length = 0;
    }

    const origSetTransform = ctx.setTransform.bind(ctx);
    const origSave = ctx.save.bind(ctx);
    const origRestore = ctx.restore.bind(ctx);

    let frameDrawables = [];
    let landlordSplitKey = Infinity;

    ctx.setTransform = function (...args) {
      inBuildingRender = true;
      saveDepth = 0;
      backPassDrawn = false;
      frameDrawables = collectTownDrawables();
      const ll = global.BuildingEngine?.getLandlord?.();
      landlordSplitKey = ll ? (ll.gx + ll.gy + 0.12) : Infinity;
      return origSetTransform(...args);
    };

    ctx.save = function () {
      if (inBuildingRender) saveDepth += 1;
      return origSave();
    };

    ctx.restore = function () {
      if (inBuildingRender && saveDepth === 1) {
        // Lưu ma trận camera hiện tại để hit-test click chuẩn xác ở mọi mức Zoom/Pan
        try {
          lastWorldTransform = ctx.getTransform();
        } catch {
          /* ignore */
        }

        // Vẽ các vật thể chưa vẽ (nằm trước Chủ nhà) + hiệu ứng hạt lấp lánh
        for (const item of frameDrawables) {
          if (!backPassDrawn || item.sortKey > landlordSplitKey) {
            item.draw(ctx);
          }
        }
        drawEffects(ctx);

        saveDepth = 0;
        inBuildingRender = false;
        return origRestore();
      }
      if (inBuildingRender && saveDepth > 0) saveDepth -= 1;
      return origRestore();
    };

    // Hook nhẹ ChibiSprites.getSprite để vẽ lớp cây & tiện ích phía SAU Chủ nhà đúng chuẩn độ sâu 2.5D
    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function' && !global.ChibiSprites._townMapDepthHooked) {
      const origGetSprite = global.ChibiSprites.getSprite.bind(global.ChibiSprites);
      global.ChibiSprites._townMapDepthHooked = true;
      global.ChibiSprites.getSprite = function (charId, frame) {
        if (inBuildingRender && saveDepth === 1 && !backPassDrawn && charId === 'landlord') {
          backPassDrawn = true;
          for (const item of frameDrawables) {
            if (item.sortKey <= landlordSplitKey) {
              item.draw(ctx);
            }
          }
        }
        return origGetSprite(charId, frame);
      };
    }

    return true;
  }

  // ==========================================================================
  // 9. HIT-TEST CLICK & HOVER TRÊN 4 CÔNG TRÌNH TIỆN ÍCH 2.5D
  // ==========================================================================
  function hitTestFacility(clientX, clientY) {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || !lastWorldTransform) return null;

    const rect = canvas.getBoundingClientRect();
    const px = (clientX - rect.left) * (canvas.width / rect.width);
    const py = (clientY - rect.top) * (canvas.height / rect.height);

    let worldPt;
    try {
      worldPt = lastWorldTransform.inverse().transformPoint(new DOMPoint(px, py));
    } catch {
      return null;
    }

    // Kiểm tra cả nền đất (worldPt) lẫn phần thân/mái nổi 2.5D (worldPt.y + 34)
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
    }, true);

    canvas.addEventListener('pointermove', (e) => {
      if (global.CozyBridge?.isAnyModalOpen?.()) {
        hoveredFacilityId = null;
        return;
      }
      const fac = hitTestFacility(e.clientX, e.clientY);
      hoveredFacilityId = fac ? fac.id : null;
      if (fac) canvas.style.cursor = 'pointer';
    }, true);

    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;

      const fac = hitTestFacility(e.clientX, e.clientY);
      if (!fac) return;

      e.stopImmediatePropagation();
      e.preventDefault();

      // Điều Chủ nhà dạo tới ngay vỉa hè cạnh công trình tiện ích đó
      const approachGx = fac.walkwaySide === 'east' ? fac.gx + fac.w + 0.72 : fac.gx - 0.72;
      const approachGy = fac.gy + fac.d * 0.55;
      global.BuildingEngine?.sendLandlordToIso?.(approachGx, approachGy);

      openFacilityCard(fac.id);
    }, true);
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

      /* Nút nhỏ "Trang trí phố" + chip tổng % giá thuê đặt gọn góc trái trên */
      .tm-top-strip {
        top: 58px;
        left: 18px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .tm-decor-toggle {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 13px;
        border-radius: 999px;
        border: 1.5px solid #5C4B43;
        background: #FFFDF9;
        color: #5C4B43;
        font: 800 12.5px/1 'Nunito', sans-serif;
        box-shadow: 0 4px 12px rgba(92, 75, 67, 0.07);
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
        border: 1.5px solid rgba(92, 75, 67, 0.32);
        background: rgba(255, 253, 249, 0.92);
        color: #5C4B43;
        font: 700 12px/1 'Nunito', sans-serif;
      }
      .tm-boost-chip strong {
        color: #4D7A47;
        font-weight: 800;
      }

      /* Thanh chọn cây cảnh dưới đáy màn hình kiểu Happy Citizens (nổi ngay trên control-dock) */
      .tm-decor-bar {
        left: 50%;
        bottom: 84px;
        transform: translateX(-50%);
        width: min(560px, calc(100vw - 24px));
        background: rgba(255, 253, 249, 0.96);
        backdrop-filter: blur(10px);
        border: 1.5px solid #5C4B43;
        border-radius: 20px;
        padding: 12px 14px;
        box-shadow: 0 12px 30px rgba(92, 75, 67, 0.14);
        color: #5C4B43;
      }
      .tm-decor-bar[hidden] {
        display: none;
      }
      .tm-decor-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 10px;
      }
      .tm-decor-title {
        margin: 0;
        font-size: 13.5px;
        font-weight: 800;
      }
      .tm-decor-sub {
        font-size: 11.5px;
        color: #8B776D;
        font-weight: 600;
      }
      .tm-close-mini {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        border: 1.5px solid #5C4B43;
        background: #FAF6F0;
        color: #5C4B43;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .tm-close-mini:hover {
        background: #F3C6C6;
      }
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
        border: 1.5px solid rgba(92, 75, 67, 0.22);
        background: #FAF6F0;
        color: #5C4B43;
        font: 700 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        text-align: center;
        transition: all 0.14s ease;
      }
      .tm-tree-card:hover {
        border-color: #5C4B43;
        background: #F3ECE2;
        transform: translateY(-2px);
      }
      .tm-tree-card.active {
        border-color: #5C4B43;
        background: #EBF4E8;
        box-shadow: inset 0 0 0 1px #9DC095;
      }
      .tm-tree-ico {
        width: 36px;
        height: 36px;
        border-radius: 12px;
        border: 1.5px solid rgba(92, 75, 67, 0.25);
        display: grid;
        place-items: center;
        font-size: 19px;
      }
      .tm-tree-state {
        font-size: 10.5px;
        font-weight: 800;
        color: #8B776D;
      }
      .tm-tree-card.active .tm-tree-state {
        color: #4A7444;
      }

      /* Thẻ thông tin & nâng cấp 4 Khu Tiện Ích */
      .tm-fac-card {
        right: 16px;
        top: 68px;
        width: min(336px, calc(100vw - 32px));
        background: rgba(255, 253, 249, 0.97);
        backdrop-filter: blur(10px);
        border: 1.5px solid #5C4B43;
        border-radius: 20px;
        padding: 16px 18px;
        box-shadow: 0 12px 30px rgba(92, 75, 67, 0.14);
        color: #5C4B43;
        user-select: text;
      }
      .tm-fac-card[hidden] {
        display: none;
      }
      .tm-fac-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 8px;
      }
      .tm-fac-title {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
        line-height: 1.3;
      }
      .tm-fac-sub {
        margin: 3px 0 0;
        font-size: 12px;
        color: #8B776D;
      }
      .tm-fac-desc {
        margin: 0 0 11px;
        font-size: 12.5px;
        line-height: 1.5;
        color: #6E5D54;
      }
      .tm-fac-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 12px;
      }
      .tm-pill {
        font-size: 11.5px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1px solid rgba(92, 75, 67, 0.24);
      }
      .tm-pill.sage { background: #EBF4E8; color: #4A7444; }
      .tm-pill.butter { background: #FAF0CE; }
      .tm-pill.peach { background: #FBEFEF; color: #9C5A5A; }

      .tm-req-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 13px;
      }
      .tm-req-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 7px 11px;
        border-radius: 12px;
        background: #FAF6F0;
        border: 1px solid rgba(92, 75, 67, 0.2);
        font-size: 12.5px;
        font-weight: 700;
      }
      .tm-req-row.ok {
        background: #EBF4E8;
        border-color: #9DC095;
      }
      .tm-up-btn {
        width: 100%;
        padding: 10px 14px;
        border-radius: 13px;
        border: 1.5px solid #5C4B43;
        background: #9DC095;
        color: #5C4B43;
        font: 800 13px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .tm-up-btn:hover:not(:disabled) {
        background: #7FA777;
        color: #FFFDF9;
        transform: translateY(-1px);
      }
      .tm-up-btn:disabled {
        background: #EAE2D7;
        color: #8B776D;
        border-color: rgba(92, 75, 67, 0.28);
        cursor: not-allowed;
      }
      .tm-up-btn.is-max {
        background: #EBF4E8;
        color: #4A7444;
      }

      @media (max-width: 640px) {
        .tm-top-strip { top: 52px; left: 10px; }
        .tm-decor-bar { bottom: 118px; padding: 10px; }
        .tm-tree-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .tm-fac-card { right: 10px; top: 96px; }
      }
    `;
    document.head.appendChild(style);

    // 1. Nút nhỏ "Trang trí phố" + tổng % thưởng giá thuê
    const topStrip = document.createElement('div');
    topStrip.className = 'tm-hud tm-top-strip';
    topStrip.id = 'tmTopStrip';
    topStrip.innerHTML = `
      <button class="tm-decor-toggle" id="btnToggleStreetDecor" type="button" title="Đổi loại cây trang trí dọc vỉa hè">
        <span>🌿 Trang trí phố</span>
      </button>
      <div class="tm-boost-chip" id="tmRentBoostChip" title="Tổng thưởng % giá thuê từ 4 khu tiện ích">
        Thuê nhà <strong>+0%</strong>
      </div>
    `;
    document.body.appendChild(topStrip);

    // 2. Thanh chọn cây cảnh ở đáy màn hình
    const decorBar = document.createElement('section');
    decorBar.className = 'tm-hud tm-decor-bar';
    decorBar.id = 'tmDecorBar';
    decorBar.hidden = true;
    decorBar.setAttribute('aria-label', 'Chọn cây trang trí vỉa hè');
    document.body.appendChild(decorBar);

    // 3. Thẻ thông tin & nâng cấp tiện ích bên phải
    const facCard = document.createElement('aside');
    facCard.className = 'tm-hud tm-fac-card';
    facCard.id = 'tmFacilityCard';
    facCard.hidden = true;
    document.body.appendChild(facCard);

    // Gắn sự kiện mở/đóng thanh Trang trí phố
    document.getElementById('btnToggleStreetDecor')?.addEventListener('click', () => toggleDecorBar());

    // Phím Esc để đóng thẻ tiện ích hoặc thanh chọn cây
    global.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!facCard.hidden) {
        closeFacilityCard();
      } else if (!decorBar.hidden) {
        toggleDecorBar(false);
      }
    });

    renderDecorBar();
    updateRentBoostChip();
  }

  function updateRentBoostChip() {
    const el = document.getElementById('tmRentBoostChip');
    if (!el) return;
    const pct = getTotalRentBoostPct();
    el.innerHTML = `Thuê nhà <strong>+${pct}%</strong>`;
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

    // Nổ vài hạt lấp lánh nhẹ dọc vỉa hè trung tâm để báo đổi cây tức thì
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
          <span class="tm-pill peach">🔒 Mở khóa tự động ở Thị trấn Lv.${fac.unlockLevel}</span>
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
  // 11. VÒNG LẶP CẬP NHẬT HẠT LẤP LÁNH & THEO DÕI TỰ MỞ KHÓA THEO CẤP THỊ TRẤN
  // ==========================================================================
  let lastTs = 0;

  function mapLoop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animTime += dt;

    // Cập nhật hạt lấp lánh & chữ nổi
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

    // Tự động phát hiện khi cấp độ thị trấn tăng -> sáng đèn & thông báo mở khóa tiện ích mới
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
