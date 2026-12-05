/**
 * ============================================================================
 * COZY APARTMENT — HD SCENERY & STREET DETAILS ENGINE (art-scenery-hd.js)
 * ============================================================================
 * File độc lập — gắn SAU `building.js` và `perf_boost.js` trong `index.html`:
 *   <script src="building.js"></script>
 *   <script src="perf_boost.js"></script>
 *   <script src="art-scenery-hd.js"></script>
 *
 * Đặc tả nghệ thuật & hiệu năng:
 *  - Tông màu đậm ấm, dịu mắt (Warm Cozy Storybook Palette), viền nâu cacao
 *    `#422E26`, bóng đổ mềm đa lớp bán trong suốt, TUYỆT ĐỐI KHÔNG dùng `shadowBlur`.
 *  - Kỹ thuật Offscreen Canvas Cache 2x: mọi loại cây, bụi cỏ, cụm hoa, hàng rào,
 *    đèn đường cổ điển, ghế gỗ, thùng rác phân loại, bảng chỉ đường, bốt điện
 *    thoại, máy bán nước mini, xe hơi & xe tay ga pastel đều được vẽ sẵn 1 lần
 *    duy nhất ra Offscreen Canvas tỷ lệ 2x; mỗi frame chỉ blit bằng `drawImage`
 *    kết hợp Viewport Culling để giữ mượt 60fps.
 *  - Tự động tiếp quản mảng cảnh quan cơ bản trong `BUILDING_CONFIG` mà không
 *    sửa đổi `building.js` hay `perf_boost.js`, đồng thời xuất API `window.ArtSceneryHD`.
 */
(function (global) {
  'use strict';

  if (global.__COZY_ART_SCENERY_HD_INSTALLED__) return;
  global.__COZY_ART_SCENERY_HD_INSTALLED__ = true;

  // ==========================================================================
  // 1. BẢNG MÀU ĐẬM ẤM DỊU MẮT & CẤU HÌNH CACHE 2X
  // ==========================================================================
  const CACHE_SCALE = 2;
  const MAX_GROUND_CACHE_DIM = 6144;

  const PALETTE = {
    outline: '#422E26',
    outlineSoft: 'rgba(66, 46, 38, 0.58)',
    shadowDeep: 'rgba(66, 46, 38, 0.17)',
    shadowSoft: 'rgba(66, 46, 38, 0.09)',

    // Thân gỗ ấm có vân vỏ
    barkDark: '#6A493A',
    barkMid: '#8A604B',
    barkLight: '#A87B61',
    barkStreak: '#573B2E',

    // Cây hoa anh đào (5-6 cụm chuyển sắc từ hồng trầm -> hồng phấn sáng)
    sakuraDeep: '#C4687F',
    sakuraShade: '#D77E94',
    sakuraMid: '#EA9BAE',
    sakuraLight: '#F5BECA',
    sakuraTop: '#FCE0E7',
    sakuraPetal: '#FFEBF0',

    // Tán lá 3 sắc độ xanh lá ấm (bóng đậm - xanh giữa - sáng nắng)
    leafDark: '#426B44',
    leafMid: '#639158',
    leafLight: '#92BC6F',
    leafSun: '#B3D387',

    // Cây thông / bách 3 sắc độ xanh thông ấm
    pineDark: '#365B3F',
    pineMid: '#4F7C53',
    pineLight: '#76A468',
    pineSun: '#9AC07C',

    // Quả chín & hoa li ti
    berryRed: '#D4624E',
    berryAmber: '#E5A354',
    tinyFlower: '#FFF8EB',
    tinyFlowerCore: '#F2C96B',

    // Hoa cúc pastel (trắng - vàng kem - tím pastel)
    daisyWhite: '#FFF9EE',
    daisyYellow: '#F3D276',
    daisyLavender: '#C6B0E0',
    daisyCore: '#DF9B47',

    // Vỉa hè gạch vuông, vạch sang đường trắng ngà, nắp cống
    paverLight: 'rgba(255, 250, 238, 0.24)',
    paverWarm: 'rgba(214, 191, 155, 0.20)',
    groutLine: 'rgba(138, 112, 86, 0.34)',
    crosswalkIvory: '#F4EDE0',
    crosswalkHighlight: '#FFFBF2',
    crosswalkEdge: 'rgba(66, 46, 38, 0.24)',
    drainFrame: '#616873',
    drainInner: '#3E444D',
    drainBar: '#858E9A',

    // Vật dụng đường phố
    ironDark: '#4B505B',
    ironMid: '#686F7D',
    ironHighlight: '#8D95A4',
    woodLight: '#DFB384',
    woodMid: '#C69567',
    woodDark: '#A6784E',
    lanternDayGlass: '#FBF3DF',
    lanternNightGlass: '#FFE58A',

    // Bốt điện thoại & máy bán nước
    boothRed: '#C85A53',
    boothRedDark: '#A4443E',
    boothRedLight: '#DC756D',
    vendingCream: '#F4E8D4',
    vendingMint: '#7FA98B',
    vendingMintDark: '#61896D',

    // Xe hơi & xe tay ga pastel
    carMintTop: '#A8CCB1',
    carMintBody: '#8BB597',
    carMintDark: '#6E9679',
    carPeachTop: '#F1C6A3',
    carPeachBody: '#DFAB83',
    carPeachDark: '#BF8A63',
    scooterCoral: '#DF8B7D',
    scooterCoralDark: '#BE6B5E',
    scooterCream: '#F7EFE1',
    glassBase: '#7FA3B5',
    glassDark: '#5E8092',
    glassGlint: 'rgba(255, 251, 242, 0.72)',
  };

  // ==========================================================================
  // 2. TRẠNG THÁI & BỘ QUẢN LÝ CACHE 2X
  // ==========================================================================
  const state = {
    enabled: true,
    initialized: false,
    spriteCache: new Map(), // key -> { canvas, w, h, ax, ay }
    groundCache: null,      // { canvas, minX, minY, width, height, scale, sig }
    animTime: 0,
    lastTs: 0,

    // Danh sách cảnh quan sau khi tiếp quản từ BUILDING_CONFIG
    scenicTrees: [],
    extraTrees: [],
    streetLamps: [],
    benches: [],
    flowerBeds: [],
    wildflowers: [],

    // Chi tiết đường phố & thực vật mới bổ sung
    shrubClusters: [],
    sidewalkDaisies: [],
    parkFences: [],
    trashBins: [],
    signposts: [],
    streetBooths: [],
    parkedVehicles: [],
    stormDrains: [],

    // Hạt cánh hoa anh đào rơi lất phất cực nhẹ
    sakuraPetals: [],

    // Sao lưu mảng gốc nếu cần khôi phục
    originals: null,
  };

  function createOffscreen2x(logicalW, logicalH, anchorX, anchorY, drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.ceil(logicalW * CACHE_SCALE));
    canvas.height = Math.max(2, Math.ceil(logicalH * CACHE_SCALE));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    try {
      ctx.imageSmoothingQuality = 'high';
    } catch {
      /* ignore */
    }

    ctx.save();
    ctx.scale(CACHE_SCALE, CACHE_SCALE);
    ctx.translate(anchorX, anchorY);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    ctx.restore();

    return {
      canvas,
      w: logicalW,
      h: logicalH,
      ax: anchorX,
      ay: anchorY,
    };
  }

  function getCachedSprite(key, logicalW, logicalH, anchorX, anchorY, drawFn) {
    if (state.spriteCache.has(key)) return state.spriteCache.get(key);
    const sprite = createOffscreen2x(logicalW, logicalH, anchorX, anchorY, drawFn);
    if (sprite) state.spriteCache.set(key, sprite);
    return sprite;
  }

  // ==========================================================================
  // 3. TIỆN ÍCH VẼ VECTOR MINH HỌA COZY (VIỀN #422E26, BÓNG MỀM, KHÔNG shadowBlur)
  // ==========================================================================
  function setOutline(ctx, w = 1.5, color = PALETTE.outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function drawSoftShadow(ctx, x, y, rx, ry) {
    ctx.fillStyle = PALETTE.shadowSoft;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.shadowDeep;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.88, ry * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawIsoLocalQuad(ctx, pts, fill, strokeW = 0) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i += 1) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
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

  // Vẽ khối hộp isometric cục bộ theo hệ tọa độ (dx, dy) tile nhỏ
  function drawLocalIsoBox(ctx, ox, oy, tw, td, h, colors, strokeW = 1.35) {
    const hw = 46;
    const hh = 23;
    const p = (gx, gy, elev = 0) => [
      ox + (gx - gy) * hw,
      oy + (gx + gy) * hh - elev,
    ];

    const t0 = p(0, 0, h);
    const t1 = p(tw, 0, h);
    const t2 = p(tw, td, h);
    const t3 = p(0, td, h);
    const b1 = p(tw, 0, 0);
    const b2 = p(tw, td, 0);
    const b3 = p(0, td, 0);

    drawIsoLocalQuad(ctx, [t3, t2, b2, b3], colors.left, strokeW);
    drawIsoLocalQuad(ctx, [t2, t1, b1, b2], colors.right, strokeW);
    drawIsoLocalQuad(ctx, [t0, t1, t2, t3], colors.top, strokeW);
  }

  // Vẽ cụm lá / hoa nhiều thùy hữu cơ
  function drawOrganicCluster(ctx, cx, cy, lobes, fill, strokeW = 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < lobes.length; i += 1) {
      const [ox, oy, r] = lobes[i];
      ctx.moveTo(cx + ox + r, cy + oy);
      ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
    }
    ctx.fill();

    if (strokeW > 0) {
      setOutline(ctx, strokeW);
      for (let i = 0; i < lobes.length; i += 1) {
        const [ox, oy, r] = lobes[i];
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Tô đè lõi bên trong để chỉ giữ nét viền ngoài mềm mại kiểu tranh minh họa
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < lobes.length; i += 1) {
        const [ox, oy, r] = lobes[i];
        ctx.moveTo(cx + ox + Math.max(1, r - strokeW * 0.55), cy + oy);
        ctx.arc(cx + ox, cy + oy, Math.max(1, r - strokeW * 0.55), 0, Math.PI * 2);
      }
      ctx.fill();
    }
  }

  // Vẽ bông hoa cúc nhỏ xinh (5 cánh + nhụy ấm)
  function drawMiniDaisy(ctx, x, y, petalColor, r = 2.4) {
    ctx.fillStyle = petalColor;
    for (let i = 0; i < 5; i += 1) {
      const a = (Math.PI * 2 * i) / 5 - 0.3;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.55, r * 0.58, r * 0.44, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.daisyCore;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
  }

  // ==========================================================================
  // 4. BỘ VẼ SPRITE 2X OFFSCREEN CACHE — HỆ THỰC VẬT ĐA LỚP SÁNG–TỐI
  // ==========================================================================

  // 4.1 CÂY HOA ANH ĐÀO: Thân uốn nhẹ có vân vỏ + 6 cụm hoa chồng lớp từ hồng trầm đến hồng phấn sáng
  function buildSakuraTreeSprite(variant = 0) {
    return getCachedSprite(`tree_sakura_${variant}`, 128, 134, 64, 114, (ctx) => {
      const flip = variant % 2 === 1 ? -1 : 1;
      drawSoftShadow(ctx, 4 * flip, 3, 28, 12.5);

      // Rễ nổi và thân gỗ uốn cong mềm mại
      ctx.save();
      ctx.scale(flip, 1);

      // Thân chính uốn chữ S nhẹ
      ctx.fillStyle = PALETTE.barkMid;
      setOutline(ctx, 1.6);
      ctx.beginPath();
      ctx.moveTo(-7.5, 3);
      ctx.quadraticCurveTo(-5.5, -10, -4.2, -24);
      ctx.quadraticCurveTo(-3.2, -34, -8.5, -42);
      ctx.lineTo(-4.0, -44);
      ctx.quadraticCurveTo(0.2, -37, 2.2, -35);
      ctx.quadraticCurveTo(6.5, -39, 11.5, -44);
      ctx.lineTo(13.8, -40.5);
      ctx.quadraticCurveTo(7.5, -34, 4.8, -26);
      ctx.quadraticCurveTo(4.6, -12, 8.2, 2.5);
      ctx.quadraticCurveTo(1.5, 5.2, -7.5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mảng tối thân bên phải & sáng thân bên trái
      ctx.fillStyle = PALETTE.barkDark;
      ctx.beginPath();
      ctx.moveTo(1.2, 3.2);
      ctx.quadraticCurveTo(1.8, -14, 2.2, -28);
      ctx.lineTo(4.8, -26);
      ctx.quadraticCurveTo(4.6, -12, 7.6, 2.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = PALETTE.barkLight;
      ctx.beginPath();
      ctx.moveTo(-5.8, 1.8);
      ctx.quadraticCurveTo(-4.0, -13, -3.0, -25);
      ctx.lineTo(-1.2, -25);
      ctx.quadraticCurveTo(-2.2, -13, -3.5, 2.0);
      ctx.closePath();
      ctx.fill();

      // Đường vân vỏ cây mảnh ấm
      setOutline(ctx, 0.95, PALETTE.barkStreak);
      ctx.beginPath();
      ctx.moveTo(-1.8, -3); ctx.quadraticCurveTo(-1.0, -10, -1.6, -17);
      ctx.moveTo(2.0, -8);  ctx.quadraticCurveTo(2.8, -15, 1.8, -22);
      ctx.moveTo(-4.2, -28); ctx.quadraticCurveTo(-5.8, -33, -7.0, -38);
      ctx.stroke();

      // 6 cụm tán hoa anh đào chồng lớp (từ hồng trầm dưới tán -> hồng phấn sáng trên ngọn)
      // Lớp 1 (dưới cùng - bóng sâu dưới tán)
      drawOrganicCluster(ctx, 0, -45, [
        [-21, 5, 12.5], [0, 8, 13.5], [21, 4, 12.5],
        [-13, -4, 13], [13, -5, 12.5],
      ], PALETTE.sakuraDeep, 1.65);

      // Lớp 2 (cụm trái-dưới & phải-dưới hồng trầm ấm)
      drawOrganicCluster(ctx, -18, -48, [
        [-7, 3, 10.5], [4, 5, 10.5], [-1, -4, 10.5],
      ], PALETTE.sakuraShade, 1.4);
      drawOrganicCluster(ctx, 19, -49, [
        [6, 3, 10.5], [-5, 5, 10], [1, -4, 10.5],
      ], PALETTE.sakuraShade, 1.4);

      // Lớp 3 (cụm thân tán chính hồng đào giữa)
      drawOrganicCluster(ctx, 0, -56, [
        [-17, 2, 12.5], [16, 1, 12.2], [-6, -7, 14], [7, -6, 13.5], [0, 4, 13],
      ], PALETTE.sakuraMid, 1.55);

      // Lớp 4 (cụm trên giữa hồng phấn dịu)
      drawOrganicCluster(ctx, -3, -64, [
        [-13, 4, 10.5], [11, 3, 10.2], [-3, -5, 11.5], [5, -3, 10.2],
      ], PALETTE.sakuraLight, 1.3);

      // Lớp 5 (cụm ngọn đón nắng hồng phấn sáng)
      drawOrganicCluster(ctx, -5, -70, [
        [-9, 3, 7.2], [5, 2, 7.0], [-2, -3, 8.2], [11, 6, 5.8],
      ], PALETTE.sakuraTop, 0);

      // Lớp 6 (chấm cánh hoa sáng nắng & chùm hoa li ti)
      const blossoms = [
        [-24, -46, 2.3, PALETTE.sakuraTop],
        [-16, -57, 2.5, PALETTE.sakuraPetal],
        [-9, -71, 2.6, PALETTE.sakuraPetal],
        [-1, -76, 2.4, PALETTE.sakuraPetal],
        [7, -69, 2.2, PALETTE.sakuraPetal],
        [17, -58, 2.4, PALETTE.sakuraTop],
        [25, -48, 2.1, PALETTE.sakuraLight],
        [4, -53, 2.3, PALETTE.sakuraTop],
        [-11, -44, 2.0, PALETTE.sakuraLight],
        [13, -43, 2.0, PALETTE.sakuraLight],
      ];
      for (const [bx, by, br, bc] of blossoms) {
        ctx.fillStyle = bc;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2-3 cánh hoa nhỏ rơi trên cỏ sát gốc
      ctx.fillStyle = PALETTE.sakuraLight;
      ctx.beginPath();
      ctx.ellipse(-15, 5.5, 2.4, 1.2, 0.3, 0, Math.PI * 2);
      ctx.ellipse(14, 4.2, 2.1, 1.1, -0.4, 0, Math.PI * 2);
      ctx.ellipse(4, 7.5, 1.9, 1.0, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    });
  }

  // 4.2 CÂY TÁN TRÒN: 3 sắc độ xanh lá ấm + quả chín nhỏ hoặc hoa trắng li ti
  function buildRoundTreeSprite(variant = 0) {
    return getCachedSprite(`tree_round_${variant}`, 118, 126, 59, 108, (ctx) => {
      const hasBerries = variant % 2 === 0;
      drawSoftShadow(ctx, 3.5, 3, 25, 11.5);

      // Thân cây gỗ chắc khỏe có vân vỏ
      ctx.fillStyle = PALETTE.barkMid;
      setOutline(ctx, 1.55);
      ctx.beginPath();
      ctx.moveTo(-6.2, 2.5);
      ctx.quadraticCurveTo(-4.8, -12, -4.4, -29);
      ctx.lineTo(4.4, -29);
      ctx.quadraticCurveTo(4.8, -12, 6.8, 2.5);
      ctx.quadraticCurveTo(0, 4.8, -6.2, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.barkDark;
      ctx.beginPath();
      ctx.moveTo(0.8, 3.0);
      ctx.lineTo(1.2, -28);
      ctx.lineTo(4.2, -28);
      ctx.quadraticCurveTo(4.5, -12, 6.2, 2.2);
      ctx.closePath();
      ctx.fill();

      setOutline(ctx, 0.9, PALETTE.barkStreak);
      ctx.beginPath();
      ctx.moveTo(-1.8, -3); ctx.lineTo(-1.5, -18);
      ctx.moveTo(1.8, -9); ctx.lineTo(1.6, -24);
      ctx.stroke();

      // Sắc độ 1: Bóng đậm dưới tán
      drawOrganicCluster(ctx, 0, -43, [
        [-19, 4, 12], [0, 7, 13.5], [19, 3, 12],
        [-11, -5, 13], [12, -5, 12.5],
      ], PALETTE.leafDark, 1.65);

      // Sắc độ 2: Xanh giữa ấm áp
      drawOrganicCluster(ctx, -1, -52, [
        [-16, 4, 11.8], [15, 3, 11.5], [-6, -6, 13.5], [7, -5, 13], [0, 3, 12.5],
      ], PALETTE.leafMid, 1.5);

      // Sắc độ 3: Chấm lá sáng nắng phía trên-trái
      drawOrganicCluster(ctx, -5, -61, [
        [-11, 3, 8.2], [5, 2, 8.0], [-3, -4, 9.5], [12, 6, 6.2],
      ], PALETTE.leafLight, 0);

      // Điểm lá nắng nhỏ lấp lánh
      ctx.fillStyle = PALETTE.leafSun;
      for (const [lx, ly, lr] of [[-12, -64, 3.2], [-5, -69, 3.8], [3, -65, 3.0], [-17, -54, 2.8], [11, -57, 2.6]]) {
        ctx.beginPath();
        ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Điểm thêm quả chín nhỏ HOẶC hoa trắng li ti
      if (hasBerries) {
        const berries = [
          [-16, -44, PALETTE.berryRed],
          [-8, -56, PALETTE.berryAmber],
          [3, -48, PALETTE.berryRed],
          [14, -52, PALETTE.berryRed],
          [9, -62, PALETTE.berryAmber],
          [-2, -39, PALETTE.berryAmber],
          [18, -42, PALETTE.berryRed],
        ];
        setOutline(ctx, 0.85);
        for (const [bx, by, col] of berries) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,250,235,0.75)';
          ctx.beginPath();
          ctx.arc(bx - 0.8, by - 0.8, 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        const blooms = [
          [-15, -47], [-7, -60], [5, -53], [15, -48],
          [8, -64], [-11, -39], [1, -43], [-1, -67],
        ];
        for (const [fx, fy] of blooms) {
          drawMiniDaisy(ctx, fx, fy, PALETTE.tinyFlower, 2.3);
        }
      }
    });
  }

  // 4.3 CÂY THÔNG / BÁCH: 3 tầng tán xếp lớp 3 sắc độ xanh ấm + chấm lá sáng nắng & hoa/quả nhỏ
  function buildPineTreeSprite(variant = 0) {
    return getCachedSprite(`tree_pine_${variant}`, 96, 134, 48, 116, (ctx) => {
      drawSoftShadow(ctx, 3, 3, 20, 9.5);

      // Thân gỗ ngắn gọn chắc chắn
      ctx.fillStyle = PALETTE.barkDark;
      setOutline(ctx, 1.5);
      ctx.beginPath();
      ctx.roundRect(-4.2, -22, 8.4, 24.5, 2.8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.barkMid;
      ctx.fillRect(-2.6, -20, 3.2, 21);

      // Vẽ 3 tầng tán thông bo mềm kiểu minh họa
      const tiers = [
        { yBase: -18, yTop: -50, halfW: 23.5 },
        { yBase: -38, yTop: -70, halfW: 19.0 },
        { yBase: -56, yTop: -88, halfW: 14.0 },
      ];

      for (let i = 0; i < tiers.length; i += 1) {
        const t = tiers[i];
        // Lớp bóng đậm toàn tầng
        ctx.fillStyle = PALETTE.pineDark;
        setOutline(ctx, 1.6);
        ctx.beginPath();
        ctx.moveTo(0, t.yTop);
        ctx.quadraticCurveTo(t.halfW * 0.65, (t.yTop + t.yBase) * 0.55, t.halfW, t.yBase);
        ctx.quadraticCurveTo(t.halfW * 0.45, t.yBase + 6.5, 0, t.yBase + 4.5);
        ctx.quadraticCurveTo(-t.halfW * 0.45, t.yBase + 6.5, -t.halfW, t.yBase);
        ctx.quadraticCurveTo(-t.halfW * 0.65, (t.yTop + t.yBase) * 0.55, 0, t.yTop);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lớp xanh giữa ấm lệch trái-trên
        ctx.fillStyle = PALETTE.pineMid;
        ctx.beginPath();
        ctx.moveTo(0, t.yTop + 2);
        ctx.quadraticCurveTo(t.halfW * 0.42, (t.yTop + t.yBase) * 0.55, t.halfW * 0.62, t.yBase - 1.5);
        ctx.quadraticCurveTo(0, t.yBase + 3.2, -t.halfW * 0.86, t.yBase - 1.0);
        ctx.quadraticCurveTo(-t.halfW * 0.55, (t.yTop + t.yBase) * 0.52, 0, t.yTop + 2);
        ctx.closePath();
        ctx.fill();

        // Chấm lá sáng nắng bên trái đón sáng
        ctx.fillStyle = PALETTE.pineLight;
        ctx.beginPath();
        ctx.moveTo(-0.5, t.yTop + 4);
        ctx.quadraticCurveTo(-t.halfW * 0.12, (t.yTop + t.yBase) * 0.52, -t.halfW * 0.2, t.yBase - 3.5);
        ctx.quadraticCurveTo(-t.halfW * 0.55, t.yBase - 2.5, -t.halfW * 0.72, t.yBase - 3.2);
        ctx.quadraticCurveTo(-t.halfW * 0.45, (t.yTop + t.yBase) * 0.52, -0.5, t.yTop + 4);
        ctx.closePath();
        ctx.fill();

        // Đốm lá nắng nhỏ
        ctx.fillStyle = PALETTE.pineSun;
        ctx.beginPath();
        ctx.arc(-t.halfW * 0.32, (t.yTop + t.yBase) * 0.56, 2.5 - i * 0.3, 0, Math.PI * 2);
        ctx.arc(-t.halfW * 0.14, t.yTop + 10, 2.0 - i * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Điểm nhẹ vài nón thông nhỏ / hoa trắng li ti
      if (variant % 2 === 0) {
        ctx.fillStyle = PALETTE.berryAmber;
        for (const [cx, cy] of [[-9, -24], [8, -28], [-5, -46], [5, -62]]) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, 2.0, 2.5, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (const [fx, fy] of [[-10, -25], [9, -29], [-6, -47], [4, -63]]) {
          drawMiniDaisy(ctx, fx, fy, PALETTE.tinyFlower, 1.9);
        }
      }
    });
  }

  // 4.4 BỤI CÂY TRÒN CÓ CHÙM LÁ NHỎ & BỒN HOA CÚC PASTEL
  function buildShrubSprite(variant = 0) {
    return getCachedSprite(`shrub_${variant}`, 70, 48, 35, 36, (ctx) => {
      drawSoftShadow(ctx, 2, 2.5, 20, 8.5);

      // Thân bụi 3 sắc độ xanh lá ấm
      drawOrganicCluster(ctx, 0, -8, [
        [-12, 2, 9.5], [0, 3.5, 10.5], [12, 2, 9.5],
        [-6, -4, 9.2], [6, -3.5, 9.0],
      ], PALETTE.leafDark, 1.45);

      drawOrganicCluster(ctx, -1, -11, [
        [-10, 2, 8.0], [0, 2.5, 8.8], [10, 1.5, 7.8], [-4, -3.5, 7.8], [5, -3, 7.4],
      ], PALETTE.leafMid, 0);

      drawOrganicCluster(ctx, -4, -15, [
        [-6, 1.5, 4.8], [2, 1.0, 5.2], [8, 3.0, 4.0],
      ], PALETTE.leafLight, 0);

      // Chùm lá nhỏ nhô nhẹ trên viền bụi cây
      const tufts = [[-17, -9, -0.5], [-8, -19, -0.2], [4, -20, 0.2], [16, -10, 0.5]];
      setOutline(ctx, 1.1);
      for (const [tx, ty, rot] of tufts) {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(rot);
        ctx.fillStyle = PALETTE.leafLight;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.0, 2.0, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Điểm vài bông hoa cúc pastel dịu mắt tùy biến thể
      const paletteChoice = [
        [PALETTE.daisyWhite, PALETTE.daisyYellow],
        [PALETTE.daisyLavender, PALETTE.daisyWhite],
        [PALETTE.daisyYellow, PALETTE.daisyLavender],
      ][variant % 3];

      drawMiniDaisy(ctx, -9, -8, paletteChoice[0], 2.2);
      drawMiniDaisy(ctx, 2, -13, paletteChoice[1], 2.3);
      drawMiniDaisy(ctx, 11, -7, paletteChoice[0], 2.1);
    });
  }

  // Cụm hoa cúc trắng / vàng / tím pastel rải tinh tế góc vỉa hè
  function buildDaisyClusterSprite(variant = 0) {
    return getCachedSprite(`daisy_cluster_${variant}`, 54, 34, 27, 23, (ctx) => {
      // Thảm lá cỏ nhỏ thoáng mắt
      ctx.fillStyle = 'rgba(116, 164, 92, 0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 1, 16, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vài ngọn lá cỏ mềm
      setOutline(ctx, 1.2, PALETTE.leafDark);
      const blades = [[-11, 2, -14, -5], [-4, 3, -6, -6], [3, 2, 5, -6], [10, 1, 13, -5], [0, 4, 1, -4]];
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of blades) {
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo((x1 + x2) * 0.5, y1 - 4, x2, y2);
      }
      ctx.stroke();

      const sets = [
        [PALETTE.daisyWhite, PALETTE.daisyYellow, PALETTE.daisyLavender],
        [PALETTE.daisyYellow, PALETTE.daisyWhite, PALETTE.daisyWhite],
        [PALETTE.daisyLavender, PALETTE.daisyWhite, PALETTE.daisyYellow],
      ][variant % 3];

      drawMiniDaisy(ctx, -8.5, -2.5, sets[0], 2.6);
      drawMiniDaisy(ctx, 1.5, -5.5, sets[1], 2.8);
      drawMiniDaisy(ctx, 9.5, -1.5, sets[2], 2.5);
      drawMiniDaisy(ctx, -2.0, 1.5, sets[0], 2.2);
    });
  }

  // Hàng rào gỗ trắng kem / nâu ấm thấp kèm bụi lá nhỏ
  function buildParkFenceSprite(dir = 'h') {
    return getCachedSprite(`park_fence_${dir}`, 96, 56, 48, 40, (ctx) => {
      const isH = dir === 'h';
      const dx = isH ? 34 : -34;
      const dy = 17;
      const x0 = -dx * 0.5;
      const y0 = -dy * 0.5;
      const x1 = dx * 0.5;
      const y1 = dy * 0.5;

      drawSoftShadow(ctx, 2, 3, 24, 9);

      // 3 cọc gỗ dọc
      for (let i = 0; i <= 2; i += 1) {
        const t = i / 2;
        const px = x0 + (x1 - x0) * t;
        const py = y0 + (y1 - y0) * t;
        ctx.fillStyle = PALETTE.woodMid;
        setOutline(ctx, 1.35);
        ctx.beginPath();
        ctx.roundRect(px - 2.6, py - 19, 5.2, 20, 1.8);
        ctx.fill();
        ctx.stroke();
        // Chóp cọc sáng
        ctx.fillStyle = PALETTE.woodLight;
        ctx.beginPath();
        ctx.arc(px, py - 19, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 2 thanh ngang gỗ ấm
      for (const [topOff, botOff, col] of [[15, 11.2, PALETTE.woodLight], [8.5, 4.8, PALETTE.woodMid]]) {
        drawIsoLocalQuad(ctx, [
          [x0, y0 - topOff],
          [x1, y1 - topOff],
          [x1, y1 - botOff],
          [x0, y0 - botOff],
        ], col, 1.2);
      }

      // Chùm lá nhỏ xinh ở chân hàng rào
      drawOrganicCluster(ctx, x0 + (isH ? 5 : -5), y0 - 2, [
        [-4, 0, 4.5], [3, -1, 4.2], [0, -3.5, 4.0],
      ], PALETTE.leafMid, 1.1);
      drawMiniDaisy(ctx, x0 + (isH ? 6 : -6), y0 - 4, PALETTE.daisyWhite, 1.9);
    });
  }

  // ==========================================================================
  // 5. BỘ VẼ SPRITE 2X OFFSCREEN CACHE — CHI TIẾT ĐƯỜNG PHỐ SỐNG ĐỘNG
  // ==========================================================================

  // 5.1 CỘT ĐÈN CỔ ĐIỂN CÓ KHUNG LỒNG ĐÈN (2 trạng thái: ngày & đêm)
  function buildVintageLampSprite(isNight = false, flip = false) {
    const key = `lamp_${isNight ? 'night' : 'day'}_${flip ? 'L' : 'R'}`;
    return getCachedSprite(key, 66, 100, 33, 86, (ctx) => {
      const dir = flip ? -1 : 1;
      drawSoftShadow(ctx, 2, 2.5, 11.5, 5.5);

      // Chân đế gang cổ điển 2 bậc
      drawLocalIsoBox(ctx, 0, -4, 0.22, 0.22, 5.5, {
        top: PALETTE.ironHighlight,
        left: PALETTE.ironMid,
        right: PALETTE.ironDark,
      }, 1.2);

      // Trụ đèn thuôn nhẹ
      ctx.fillStyle = PALETTE.ironDark;
      setOutline(ctx, 1.35);
      ctx.beginPath();
      ctx.moveTo(-3.2, -5);
      ctx.lineTo(-2.0, -52);
      ctx.lineTo(2.0, -52);
      ctx.lineTo(3.2, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vòng cổ trang trí
      ctx.fillStyle = PALETTE.ironHighlight;
      ctx.beginPath();
      ctx.ellipse(0, -18, 3.8, 2.0, 0, 0, Math.PI * 2);
      ctx.ellipse(0, -46, 3.0, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cần đèn uốn cong + hoa văn xoắn ốc cổ điển
      setOutline(ctx, 3.2, PALETTE.ironDark);
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.quadraticCurveTo(0, -67, dir * 13.5, -65);
      ctx.stroke();

      setOutline(ctx, 1.3, PALETTE.outline);
      ctx.beginPath();
      ctx.moveTo(0, -47);
      ctx.quadraticCurveTo(dir * 6, -54, dir * 10, -61);
      ctx.stroke();

      // Chóp nhỏ trên đỉnh cột
      ctx.fillStyle = PALETTE.ironHighlight;
      ctx.beginPath();
      ctx.arc(0, -58, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Khung lồng đèn lục giác cổ điển
      const lx = dir * 13.5;
      const ly = -57;

      // Bóng kính lồng đèn
      ctx.fillStyle = isNight ? PALETTE.lanternNightGlass : PALETTE.lanternDayGlass;
      setOutline(ctx, 1.3);
      ctx.beginPath();
      ctx.moveTo(lx - 5.5, ly - 5);
      ctx.lineTo(lx + 5.5, ly - 5);
      ctx.lineTo(lx + 4.0, ly + 5.5);
      ctx.lineTo(lx - 4.0, ly + 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Ánh sáng lõi ấm trong lồng đèn khi tối
      if (isNight) {
        ctx.fillStyle = '#FFF9D6';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nan khung sắt dọc của lồng đèn
      setOutline(ctx, 1.0, PALETTE.outline);
      ctx.beginPath();
      ctx.moveTo(lx, ly - 5); ctx.lineTo(lx, ly + 5.5);
      ctx.stroke();

      // Mũ chụp lồng đèn + chóp nhọn
      ctx.fillStyle = PALETTE.ironDark;
      setOutline(ctx, 1.25);
      ctx.beginPath();
      ctx.moveTo(lx - 7.5, ly - 5);
      ctx.quadraticCurveTo(lx, ly - 11.5, lx + 7.5, ly - 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Đế dưới lồng đèn
      ctx.fillStyle = PALETTE.ironMid;
      ctx.beginPath();
      ctx.moveTo(lx - 4.4, ly + 5.5);
      ctx.lineTo(lx + 4.4, ly + 5.5);
      ctx.lineTo(lx, ly + 8.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  // 5.2 GHẾ GỖ CÓ THANH TỰA LƯNG & TAY VỊN SẮT (2 hướng h / v)
  function buildWoodenBenchSprite(dir = 'h') {
    return getCachedSprite(`bench_${dir}`, 92, 62, 46, 44, (ctx) => {
      const isH = dir === 'h';
      const w = isH ? 0.94 : 0.42;
      const d = isH ? 0.42 : 0.94;
      const hw = 46;
      const hh = 23;
      const toP = (gx, gy, elev = 0) => [
        ((gx - w * 0.5) - (gy - d * 0.5)) * hw,
        ((gx - w * 0.5) + (gy - d * 0.5)) * hh - elev,
      ];

      drawSoftShadow(ctx, 2, 4, isH ? 25 : 22, 10.5);

      // Chân gang 2 đầu ghế
      const legCols = { top: PALETTE.ironHighlight, left: PALETTE.ironMid, right: PALETTE.ironDark };
      if (isH) {
        drawLocalIsoBox(ctx, -w * 0.5 * hw + d * 0.5 * hw, -w * 0.5 * hh - d * 0.5 * hh, 0.12, d, 7.5, legCols, 1.1);
        drawLocalIsoBox(ctx, (w * 0.5 - 0.12) * hw + d * 0.5 * hw, (w * 0.5 - 0.12) * hh - d * 0.5 * hh, 0.12, d, 7.5, legCols, 1.1);
      } else {
        drawLocalIsoBox(ctx, -w * 0.5 * hw + d * 0.5 * hw, -w * 0.5 * hh - d * 0.5 * hh, w, 0.12, 7.5, legCols, 1.1);
        drawLocalIsoBox(ctx, -w * 0.5 * hw - (d * 0.5 - 0.12) * hw, -w * 0.5 * hh + (d * 0.5 - 0.12) * hh, w, 0.12, 7.5, legCols, 1.1);
      }

      // Mặt ghế 2 thanh gỗ song song có khe hở tinh tế
      const seatCols = { top: PALETTE.woodLight, left: PALETTE.woodMid, right: PALETTE.woodDark };
      if (isH) {
        // Mặt ghế chính
        const s0 = toP(0, 0.04, 11);
        const s1 = toP(w, 0.04, 11);
        const s2 = toP(w, d, 11);
        const s3 = toP(0, d, 11);
        const b1 = toP(w, 0.04, 7.5);
        const b2 = toP(w, d, 7.5);
        const b3 = toP(0, d, 7.5);
        drawIsoLocalQuad(ctx, [s3, s2, b2, b3], seatCols.left, 1.25);
        drawIsoLocalQuad(ctx, [s2, s1, b1, b2], seatCols.right, 1.25);
        drawIsoLocalQuad(ctx, [s0, s1, s2, s3], seatCols.top, 1.25);
        // Đường chia 2 nan gỗ mặt ngồi
        const m0 = toP(0.03, d * 0.52, 11);
        const m1 = toP(w - 0.03, d * 0.52, 11);
        setOutline(ctx, 0.9, PALETTE.outlineSoft);
        ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke();

        // 2 thanh tựa lưng gỗ ấm phía sau (gy = 0.04)
        for (const [eBot, eTop, col] of [[13.5, 17.8, PALETTE.woodMid], [19.2, 23.8, PALETTE.woodLight]]) {
          const r0 = toP(0.02, 0.02, eTop);
          const r1 = toP(w - 0.02, 0.02, eTop);
          const r2 = toP(w - 0.02, 0.02, eBot);
          const r3 = toP(0.02, 0.02, eBot);
          drawIsoLocalQuad(ctx, [r0, r1, r2, r3], col, 1.25);
        }

        // Khung đỡ tựa lưng & tay vịn sắt 2 bên
        setOutline(ctx, 1.8, PALETTE.ironDark);
        for (const gxPost of [0.08, w - 0.08]) {
          const pBot = toP(gxPost, 0.04, 8);
          const pTop = toP(gxPost, 0.02, 24.5);
          const pArmF = toP(gxPost, d - 0.04, 15.5);
          const pArmB = toP(gxPost, 0.04, 15.5);
          const pArmLeg = toP(gxPost, d - 0.04, 10.5);
          ctx.beginPath();
          ctx.moveTo(pBot[0], pBot[1]); ctx.lineTo(pTop[0], pTop[1]);
          ctx.moveTo(pArmB[0], pArmB[1]); ctx.lineTo(pArmF[0], pArmF[1]); ctx.lineTo(pArmLeg[0], pArmLeg[1]);
          ctx.stroke();
        }
      } else {
        const s0 = toP(0.04, 0, 11);
        const s1 = toP(w, 0, 11);
        const s2 = toP(w, d, 11);
        const s3 = toP(0.04, d, 11);
        const b1 = toP(w, 0, 7.5);
        const b2 = toP(w, d, 7.5);
        const b3 = toP(0.04, d, 7.5);
        drawIsoLocalQuad(ctx, [s3, s2, b2, b3], seatCols.left, 1.25);
        drawIsoLocalQuad(ctx, [s2, s1, b1, b2], seatCols.right, 1.25);
        drawIsoLocalQuad(ctx, [s0, s1, s2, s3], seatCols.top, 1.25);
        const m0 = toP(w * 0.52, 0.03, 11);
        const m1 = toP(w * 0.52, d - 0.03, 11);
        setOutline(ctx, 0.9, PALETTE.outlineSoft);
        ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.lineTo(m1[0], m1[1]); ctx.stroke();

        // 2 thanh tựa lưng dọc phía sau (gx = 0.02)
        for (const [eBot, eTop, col] of [[13.5, 17.8, PALETTE.woodMid], [19.2, 23.8, PALETTE.woodLight]]) {
          const r0 = toP(0.02, 0.02, eTop);
          const r1 = toP(0.02, d - 0.02, eTop);
          const r2 = toP(0.02, d - 0.02, eBot);
          const r3 = toP(0.02, 0.02, eBot);
          drawIsoLocalQuad(ctx, [r0, r1, r2, r3], col, 1.25);
        }

        setOutline(ctx, 1.8, PALETTE.ironDark);
        for (const gyPost of [0.08, d - 0.08]) {
          const pBot = toP(0.04, gyPost, 8);
          const pTop = toP(0.02, gyPost, 24.5);
          const pArmF = toP(w - 0.04, gyPost, 15.5);
          const pArmB = toP(0.04, gyPost, 15.5);
          const pArmLeg = toP(w - 0.04, gyPost, 10.5);
          ctx.beginPath();
          ctx.moveTo(pBot[0], pBot[1]); ctx.lineTo(pTop[0], pTop[1]);
          ctx.moveTo(pArmB[0], pArmB[1]); ctx.lineTo(pArmF[0], pArmF[1]); ctx.lineTo(pArmLeg[0], pArmLeg[1]);
          ctx.stroke();
        }
      }
    });
  }

  // 5.3 THÙNG RÁC PHÂN LOẠI NHỎ 2 NGĂN (Xanh lá tái chế & Vàng đất hữu cơ)
  function buildTrashBinSprite() {
    return getCachedSprite('trash_bin_dual', 44, 44, 22, 34, (ctx) => {
      drawSoftShadow(ctx, 1.5, 2.5, 11.5, 5.2);

      // Ngăn trái (xanh sage tái chế)
      drawLocalIsoBox(ctx, -6, -3, 0.22, 0.22, 16, {
        top: '#8AB484',
        left: '#739D6E',
        right: '#5C8258',
      }, 1.2);
      // Khe bỏ rác
      ctx.fillStyle = PALETTE.outline;
      ctx.beginPath();
      ctx.ellipse(-6, -15.5, 3.2, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ngăn phải (vàng đất / kem ấm)
      drawLocalIsoBox(ctx, 4.5, 2.2, 0.22, 0.22, 16, {
        top: '#E5BE7C',
        left: '#CFA463',
        right: '#B48B4E',
      }, 1.2);
      ctx.fillStyle = PALETTE.outline;
      ctx.beginPath();
      ctx.ellipse(4.5, -10.3, 3.2, 1.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Nhãn biểu tượng nhỏ phía trước
      ctx.fillStyle = '#FFF8EB';
      ctx.fillRect(-10.5, -6, 3.2, 3.2);
      ctx.fillRect(0.2, -0.8, 3.2, 3.2);
    });
  }

  // 5.4 BẢNG CHỈ ĐƯỜNG CỔ ĐIỂN (2 biển mũi tên gỗ)
  function buildSignpostSprite(flip = false) {
    return getCachedSprite(`signpost_${flip ? 'L' : 'R'}`, 64, 78, 32, 66, (ctx) => {
      const dir = flip ? -1 : 1;
      drawSoftShadow(ctx, 1.5, 2.5, 10, 4.5);

      // Chân đế đá nhỏ
      drawLocalIsoBox(ctx, 0, -2, 0.16, 0.16, 4.5, {
        top: '#D8D1C5',
        left: '#BEB6A8',
        right: '#A49C8E',
      }, 1.1);

      // Cột gỗ thẳng
      ctx.fillStyle = PALETTE.barkMid;
      setOutline(ctx, 1.35);
      ctx.beginPath();
      ctx.roundRect(-2.4, -46, 4.8, 44, 1.6);
      ctx.fill();
      ctx.stroke();

      // Chóp nón nhỏ trên đỉnh cột
      ctx.fillStyle = PALETTE.woodLight;
      ctx.beginPath();
      ctx.arc(0, -47, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Biển mũi tên trên (hướng theo dir)
      ctx.fillStyle = '#F7EEDB';
      setOutline(ctx, 1.35);
      ctx.beginPath();
      ctx.moveTo(-dir * 4, -42);
      ctx.lineTo(dir * 16, -42);
      ctx.lineTo(dir * 22, -37.5);
      ctx.lineTo(dir * 16, -33);
      ctx.lineTo(-dir * 4, -33);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Vạch chữ nhỏ trang trí
      setOutline(ctx, 1.1, PALETTE.barkDark);
      ctx.beginPath();
      ctx.moveTo(dir * 1, -38.8); ctx.lineTo(dir * 13, -38.8);
      ctx.moveTo(dir * 1, -36.0); ctx.lineTo(dir * 9.5, -36.0);
      ctx.stroke();

      // Biển mũi tên dưới (hướng ngược lại)
      ctx.fillStyle = '#EAD8B8';
      setOutline(ctx, 1.35);
      ctx.beginPath();
      ctx.moveTo(dir * 4, -30.5);
      ctx.lineTo(-dir * 14, -30.5);
      ctx.lineTo(-dir * 20, -26.2);
      ctx.lineTo(-dir * 14, -22);
      ctx.lineTo(dir * 4, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      setOutline(ctx, 1.05, PALETTE.barkDark);
      ctx.beginPath();
      ctx.moveTo(-dir * 1, -27.2); ctx.lineTo(-dir * 11, -27.2);
      ctx.moveTo(-dir * 1, -24.8); ctx.lineTo(-dir * 8, -24.8);
      ctx.stroke();
    });
  }

  // 5.5 BỐT ĐIỆN THOẠI CỔ ĐIỂN (Đỏ đất ấm có ô kính chia lưới)
  function buildPhoneBoothSprite(isNight = false) {
    return getCachedSprite(`phone_booth_${isNight ? 'night' : 'day'}`, 62, 84, 31, 68, (ctx) => {
      drawSoftShadow(ctx, 2, 4, 17, 8);

      // Thân bốt isometric
      drawLocalIsoBox(ctx, 0, -10, 0.44, 0.44, 36, {
        top: PALETTE.boothRedLight,
        left: PALETTE.boothRed,
        right: PALETTE.boothRedDark,
      }, 1.45);

      // Mái vòm cổ điển
      drawLocalIsoBox(ctx, 0, -46.5, 0.48, 0.48, 4.2, {
        top: PALETTE.boothRedLight,
        left: PALETTE.boothRed,
        right: PALETTE.boothRedDark,
      }, 1.25);
      // Đỉnh vòm tròn
      ctx.fillStyle = PALETTE.boothRedLight;
      setOutline(ctx, 1.3);
      ctx.beginPath();
      ctx.ellipse(0, -40, 12.5, 6.2, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bảng kính cửa trước (mặt trái) & mặt bên (mặt phải)
      const glassFill = isNight ? '#FFE7A3' : '#CBE0E6';
      drawIsoLocalQuad(ctx, [[-16, -34], [-3, -27.5], [-3, -6], [-16, -12.5]], glassFill, 1.15);
      drawIsoLocalQuad(ctx, [[3, -27.5], [16, -34], [16, -12.5], [3, -6]], isNight ? '#F2D07E' : '#B2CBD3', 1.15);

      // Nan chia ô kính cổ điển
      setOutline(ctx, 1.0, PALETTE.boothRedDark);
      for (const yOff of [-26.5, -19.5]) {
        ctx.beginPath();
        ctx.moveTo(-16, yOff); ctx.lineTo(-3, yOff + 6.5);
        ctx.moveTo(3, yOff + 6.5); ctx.lineTo(16, yOff);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-9.5, -30.7); ctx.lineTo(-9.5, -9.2);
      ctx.moveTo(9.5, -30.7); ctx.lineTo(9.5, -9.2);
      ctx.stroke();

      // Phản sáng chéo trên kính
      if (!isNight) {
        ctx.strokeStyle = PALETTE.glassGlint;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-13.5, -28); ctx.lineTo(-6.5, -21);
        ctx.moveTo(6.5, -23); ctx.lineTo(12.5, -28);
        ctx.stroke();
      }
    });
  }

  // 5.6 MÁY BÁN NƯỚC TỰ ĐỘNG MINI PASTEL (Kem & xanh sage)
  function buildVendingMachineSprite(isNight = false) {
    return getCachedSprite(`vending_${isNight ? 'night' : 'day'}`, 64, 78, 32, 62, (ctx) => {
      drawSoftShadow(ctx, 2, 4, 18, 8.5);

      // Thân máy chính
      drawLocalIsoBox(ctx, 0, -10, 0.52, 0.36, 32, {
        top: PALETTE.vendingCream,
        left: PALETTE.vendingMint,
        right: PALETTE.vendingMintDark,
      }, 1.45);

      // Dải viền mái kem trên đầu máy
      drawLocalIsoBox(ctx, 0, -42, 0.54, 0.38, 3.2, {
        top: '#FFF8EB',
        left: PALETTE.vendingCream,
        right: '#DFD2BD',
      }, 1.1);

      // Mặt trước hiển thị nước uống (mặt trái)
      const dispFill = isNight ? '#FFF3C4' : '#EBF4F6';
      drawIsoLocalQuad(ctx, [[-14.5, -33], [-1.5, -26.5], [-1.5, -13.5], [-14.5, -20]], dispFill, 1.15);

      // 3 hàng lon nước mini pastel rực rỡ nhẹ nhàng
      const drinkColors = ['#E5867B', '#F2CB6E', '#83B4C2', '#95BE7E'];
      for (let row = 0; row < 3; row += 1) {
        const ry = -29 + row * 4.2;
        for (let col = 0; col < 4; col += 1) {
          const t = (col + 0.5) / 4;
          const cx = -13.8 + t * 11.4;
          const cy = ry + t * 5.7;
          ctx.fillStyle = drinkColors[(row + col) % drinkColors.length];
          ctx.fillRect(cx - 1.1, cy - 1.5, 2.2, 2.8);
        }
      }

      // Khay lấy lon nước phía dưới
      drawIsoLocalQuad(ctx, [[-13.5, -15.5], [-2.5, -10.0], [-2.5, -5.8], [-13.5, -11.3]], '#48505B', 1.1);

      // Nút chọn & khe xu bên cạnh
      ctx.fillStyle = '#F2C96B';
      ctx.beginPath();
      ctx.arc(0.5, -19, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Vệt phản sáng kính nhẹ
      ctx.strokeStyle = PALETTE.glassGlint;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12.5, -29); ctx.lineTo(-6.5, -22);
      ctx.stroke();
    });
  }

  // 5.7 XE HƠI RETRO PASTEL ĐỖ VEN ĐƯỜNG (Kính phản sáng + đèn tròn + bánh xe)
  function buildPastelCarSprite(theme = 'mint', facingEast = true) {
    return getCachedSprite(`car_${theme}_${facingEast ? 'E' : 'W'}`, 112, 74, 56, 52, (ctx) => {
      const topC = theme === 'mint' ? PALETTE.carMintTop : PALETTE.carPeachTop;
      const bodyC = theme === 'mint' ? PALETTE.carMintBody : PALETTE.carPeachBody;
      const darkC = theme === 'mint' ? PALETTE.carMintDark : PALETTE.carPeachDark;

      const hw = 46;
      const hh = 23;
      const len = 1.18;
      const wid = 0.62;
      const toP = (gx, gy, elev = 0) => [
        ((gx - len * 0.5) - (gy - wid * 0.5)) * hw,
        ((gx - len * 0.5) + (gy - wid * 0.5)) * hh - elev,
      ];

      // Bóng mềm dưới gầm xe
      drawSoftShadow(ctx, 1, 5, 34, 15.5);

      ctx.save();
      if (!facingEast) ctx.scale(-1, 1);

      // Bánh xe phía trước & sau (mặt hướng về người xem: gy = wid)
      const drawWheel = (gxPos) => {
        const wPos = toP(gxPos, wid, 3.2);
        ctx.fillStyle = '#3B3635';
        setOutline(ctx, 1.3);
        ctx.beginPath();
        ctx.ellipse(wPos[0], wPos[1], 7.0, 5.2, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Mâm xe kem sáng
        ctx.fillStyle = '#EFE6D5';
        ctx.beginPath();
        ctx.ellipse(wPos[0], wPos[1], 3.2, 2.3, 0.35, 0, Math.PI * 2);
        ctx.fill();
      };

      // Thân dưới xe (khối hộp bo isometric)
      const hLow = 12.5;
      const lift = 3.5;
      const t0 = toP(0, 0, lift + hLow);
      const t1 = toP(len, 0, lift + hLow);
      const t2 = toP(len, wid, lift + hLow);
      const t3 = toP(0, wid, lift + hLow);
      const b1 = toP(len, 0, lift);
      const b2 = toP(len, wid, lift);
      const b3 = toP(0, wid, lift);

      drawIsoLocalQuad(ctx, [t3, t2, b2, b3], bodyC, 1.5);
      drawIsoLocalQuad(ctx, [t2, t1, b1, b2], darkC, 1.5);
      drawIsoLocalQuad(ctx, [t0, t1, t2, t3], topC, 1.5);

      // Cabin nóc xe thu gọn tinh tế
      const cX0 = 0.22;
      const cX1 = 0.88;
      const cY0 = 0.06;
      const cY1 = wid - 0.06;
      const cH = lift + hLow + 11.5;
      const baseH = lift + hLow;

      const ct0 = toP(cX0 + 0.07, cY0 + 0.03, cH);
      const ct1 = toP(cX1 - 0.07, cY0 + 0.03, cH);
      const ct2 = toP(cX1 - 0.07, cY1 - 0.03, cH);
      const ct3 = toP(cX0 + 0.07, cY1 - 0.03, cH);

      const cb0 = toP(cX0, cY0, baseH);
      const cb1 = toP(cX1, cY0, baseH);
      const cb2 = toP(cX1, cY1, baseH);
      const cb3 = toP(cX0, cY1, baseH);

      // Kính bên & kính chắn gió có phản sáng
      drawIsoLocalQuad(ctx, [ct3, ct2, cb2, cb3], PALETTE.glassBase, 1.4);
      drawIsoLocalQuad(ctx, [ct2, ct1, cb1, cb2], PALETTE.glassDark, 1.4);
      // Nóc xe pastel kem sáng
      drawIsoLocalQuad(ctx, [ct0, ct1, ct2, ct3], '#FAF3E6', 1.45);

      // Cột cửa chia kính bên
      const midTop = [(ct3[0] + ct2[0]) * 0.5, (ct3[1] + ct2[1]) * 0.5];
      const midBot = [(cb3[0] + cb2[0]) * 0.5, (cb3[1] + cb2[1]) * 0.5];
      setOutline(ctx, 1.8, PALETTE.outline);
      ctx.beginPath();
      ctx.moveTo(midTop[0], midTop[1]); ctx.lineTo(midBot[0], midBot[1]);
      ctx.stroke();

      // Vệt kính phản sáng chéo nổi bật
      ctx.strokeStyle = PALETTE.glassGlint;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(ct3[0] + 4, ct3[1] + 2);
      ctx.lineTo(cb3[0] + 9, cb3[1] - 1.5);
      ctx.moveTo(ct2[0] - 5, ct2[1] + 1);
      ctx.lineTo(cb2[0] - 1, cb2[1] - 3);
      ctx.moveTo(ct1[0] - 3, ct1[1] + 3);
      ctx.lineTo(cb2[0] + 3, cb2[1] - 6);
      ctx.stroke();

      // Đèn pha tròn & cản trước mạ bạc ấm (mặt trước gx = len)
      const hl1 = toP(len + 0.01, wid * 0.25, lift + 7.2);
      const hl2 = toP(len + 0.01, wid * 0.78, lift + 7.2);
      setOutline(ctx, 1.1);
      for (const hl of [hl1, hl2]) {
        ctx.fillStyle = '#FFF5CE';
        ctx.beginPath();
        ctx.ellipse(hl[0], hl[1], 2.8, 2.3, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Thanh cản trước
      const bp0 = toP(len + 0.03, 0.05, lift + 2.2);
      const bp1 = toP(len + 0.03, wid - 0.05, lift + 2.2);
      setOutline(ctx, 2.5, '#E8E0D2');
      ctx.beginPath(); ctx.moveTo(bp0[0], bp0[1]); ctx.lineTo(bp1[0], bp1[1]); ctx.stroke();

      // Vẽ 2 bánh xe nổi phía ngoài
      drawWheel(0.24);
      drawWheel(0.92);

      // Gương chiếu hậu nhỏ xinh
      const mir = toP(cX1 - 0.05, wid + 0.03, baseH + 2);
      ctx.fillStyle = topC;
      setOutline(ctx, 1.1);
      ctx.beginPath();
      ctx.ellipse(mir[0], mir[1], 2.6, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });
  }

  // 5.8 XE TAY GA PASTEL ĐỖ GỌN VEN ĐƯỜNG (Phong cách Vespa cổ điển có kính chắn gió phản sáng)
  function buildPastelScooterSprite(facingEast = true) {
    return getCachedSprite(`scooter_${facingEast ? 'E' : 'W'}`, 64, 54, 32, 40, (ctx) => {
      drawSoftShadow(ctx, 1, 3.5, 16, 7);

      ctx.save();
      if (!facingEast) ctx.scale(-1, 1);

      // 2 bánh xe nhỏ
      setOutline(ctx, 1.3);
      for (const [wx, wy] of [[-10, -2], [11, 5.5]]) {
        ctx.fillStyle = '#3B3635';
        ctx.beginPath();
        ctx.ellipse(wx, wy, 4.8, 4.2, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PALETTE.scooterCream;
        ctx.beginPath();
        ctx.ellipse(wx, wy, 2.1, 1.8, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Thân xe bo tròn màu san hô pastel ấm
      ctx.fillStyle = PALETTE.scooterCoral;
      setOutline(ctx, 1.4);
      ctx.beginPath();
      ctx.moveTo(-14, -4);
      ctx.quadraticCurveTo(-13, -13, -4, -12);
      ctx.lineTo(5, -6);
      ctx.lineTo(9, -15);
      ctx.quadraticCurveTo(14, -14, 15, -4);
      ctx.quadraticCurveTo(12, 4, 6, 4);
      ctx.lineTo(-9, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Yên da nâu ấm
      ctx.fillStyle = PALETTE.barkMid;
      ctx.beginPath();
      ctx.ellipse(-6.5, -13, 6.2, 3.2, 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Kính chắn gió trong suốt có vệt phản sáng
      ctx.fillStyle = 'rgba(176, 210, 224, 0.72)';
      setOutline(ctx, 1.1);
      ctx.beginPath();
      ctx.roundRect(7, -26, 6.5, 9.5, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = PALETTE.glassGlint;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8.5, -24); ctx.lineTo(12, -19);
      ctx.stroke();

      // Đèn pha tròn phía trước
      ctx.fillStyle = '#FFF5CE';
      setOutline(ctx, 1.1);
      ctx.beginPath();
      ctx.arc(13.5, -14.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });
  }

  // ==========================================================================
  // 6. OFFSCREEN CACHE 2X CHO CHI TIẾT MẶT ĐẤT:
  //    Vỉa hè lát gạch vuông có ron mảnh nhẹ, vạch sang đường trắng ngà, nắp cống nhỏ
  // ==========================================================================
  function buildGroundOverlayCache() {
    const cfg = global.BUILDING_CONFIG;
    if (!cfg) return null;

    const iso = cfg.iso || { tileW: 92, tileH: 46, mapCols: 22, mapRows: 17 };
    const mapCols = iso.mapCols || 22;
    const mapRows = iso.mapRows || 17;
    const hw = (iso.tileW || 92) * 0.5;
    const hh = (iso.tileH || 46) * 0.5;
    const sig = `${mapCols}x${mapRows}`;

    if (state.groundCache && state.groundCache.sig === sig) {
      return state.groundCache;
    }

    const padX = 90;
    const padY = 80;
    const minX = -mapRows * hw - padX;
    const maxX = mapCols * hw + padX;
    const minY = -padY;
    const maxY = (mapCols + mapRows) * hh + padY;
    const worldW = maxX - minX;
    const worldH = maxY - minY;

    const scale = Math.min(CACHE_SCALE, MAX_GROUND_CACHE_DIM / worldW, MAX_GROUND_CACHE_DIM / worldH);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.ceil(worldW * scale));
    canvas.height = Math.max(2, Math.ceil(worldH * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.imageSmoothingEnabled = true;
    try { ctx.imageSmoothingQuality = 'high'; } catch { /* ignore */ }

    const toWorld = (gx, gy) => ({
      x: (gx - gy) * hw,
      y: (gx + gy) * hh,
    });

    const drawQuad = (gx, gy, w, d, fill, strokeColor = null, strokeW = 0) => {
      const p0 = toWorld(gx, gy);
      const p1 = toWorld(gx + w, gy);
      const p2 = toWorld(gx + w, gy + d);
      const p3 = toWorld(gx, gy + d);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (strokeColor && strokeW > 0) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
    };

    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-minX, -minY);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const R = cfg.roads;

    // 6.1 VỈA HÈ LÁT GẠCH VUÔNG CÓ ĐƯỜNG RON MẢNH NHẸ
    const tileStep = 0.42;
    const drawSidewalkTiles = (x1, y1, x2, y2, skipRect = null) => {
      const cols = Math.floor((x2 - x1) / tileStep);
      const rows = Math.floor((y2 - y1) / tileStep);
      const dx = (x2 - x1) / Math.max(1, cols);
      const dy = (y2 - y1) / Math.max(1, rows);

      // Tô xen kẽ sắc độ đá lát cực nhẹ cho cảm giác thủ công
      for (let i = 0; i < cols; i += 1) {
        for (let j = 0; j < rows; j += 1) {
          const gx = x1 + i * dx;
          const gy = y1 + j * dy;
          if (skipRect && gx + dx > skipRect.x1 && gx < skipRect.x2 && gy + dy > skipRect.y1 && gy < skipRect.y2) {
            continue;
          }
          const tint = (i + j) % 2 === 0 ? PALETTE.paverLight : PALETTE.paverWarm;
          drawQuad(gx + 0.015, gy + 0.015, dx - 0.03, dy - 0.03, tint);
        }
      }

      // Đường ron gạch mảnh nhẹ
      ctx.strokeStyle = PALETTE.groutLine;
      ctx.lineWidth = 0.85;
      for (let i = 1; i < cols; i += 1) {
        const gx = x1 + i * dx;
        if (skipRect && gx > skipRect.x1 && gx < skipRect.x2) continue;
        const a = toWorld(gx, y1 + 0.05);
        const b = toWorld(gx, y2 - 0.05);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (let j = 1; j < rows; j += 1) {
        const gy = y1 + j * dy;
        if (skipRect && gy > skipRect.y1 && gy < skipRect.y2) continue;
        const a = toWorld(x1 + 0.05, gy);
        const b = toWorld(x2 - 0.05, gy);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    };

    const crossSkip = { x1: R.crossX1 - 0.04, x2: R.crossX2 + 0.04, y1: 0, y2: mapRows };
    const mainSkip = { x1: 0, x2: mapCols, y1: R.mainY1 - 0.04, y2: R.mainY2 + 0.04 };

    drawSidewalkTiles(0.1, R.sidewalkNorthY1 + 0.06, mapCols - 0.1, R.sidewalkNorthY2 - 0.16, crossSkip);
    drawSidewalkTiles(0.1, R.sidewalkSouthY1 + 0.16, mapCols - 0.1, R.sidewalkSouthY2 - 0.06, crossSkip);
    drawSidewalkTiles(R.sidewalkWestX1 + 0.06, 0.1, R.sidewalkWestX2 - 0.16, mapRows - 0.1, mainSkip);
    drawSidewalkTiles(R.sidewalkEastX1 + 0.16, 0.1, R.sidewalkEastX2 - 0.06, mapRows - 0.1, mainSkip);

    // 6.2 VẠCH SANG ĐƯỜNG TRẮNG NGÀ (Ấm dịu mắt, có viền nhẹ và điểm sáng)
    const drawIvoryStripe = (gx, gy, w, d) => {
      drawQuad(gx, gy, w, d, PALETTE.crosswalkIvory, PALETTE.crosswalkEdge, 0.85);
      drawQuad(gx + 0.03, gy + 0.025, Math.max(0.04, w - 0.06), Math.max(0.04, d * 0.42), PALETTE.crosswalkHighlight);
    };

    for (let i = 0; i < 4; i += 1) {
      const yBand = R.mainY1 + 0.22 + i * 0.42;
      drawIvoryStripe(R.crossX1 - 0.64, yBand, 0.48, 0.23);
      drawIvoryStripe(R.crossX2 + 0.16, yBand, 0.48, 0.23);
    }
    for (let i = 0; i < 3; i += 1) {
      const xBand = R.crossX1 + 0.20 + i * 0.46;
      drawIvoryStripe(xBand, R.mainY1 - 0.62, 0.25, 0.46);
      drawIvoryStripe(xBand, R.mainY2 + 0.16, 0.25, 0.46);
    }

    // 6.3 NẮP CỐNG NHỎ SÁT BÓ VỈA ĐƯỜNG NHỰA
    for (const drain of state.stormDrains) {
      const isH = drain.dir === 'h';
      const dw = isH ? 0.42 : 0.22;
      const dd = isH ? 0.22 : 0.42;
      const gx = drain.gx - dw * 0.5;
      const gy = drain.gy - dd * 0.5;

      // Khung nắp cống gang + lòng tối
      drawQuad(gx, gy, dw, dd, PALETTE.drainFrame, PALETTE.outline, 0.95);
      drawQuad(gx + 0.04, gy + 0.04, dw - 0.08, dd - 0.08, PALETTE.drainInner);

      // Các khe song thoát nước mảnh
      ctx.strokeStyle = PALETTE.drainBar;
      ctx.lineWidth = 1.05;
      for (let s = 1; s <= 4; s += 1) {
        const t = s / 5;
        if (isH) {
          const a = toWorld(gx + 0.04 + (dw - 0.08) * t, gy + 0.04);
          const b = toWorld(gx + 0.04 + (dw - 0.08) * t, gy + dd - 0.04);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        } else {
          const a = toWorld(gx + 0.04, gy + 0.04 + (dd - 0.08) * t);
          const b = toWorld(gx + dw - 0.04, gy + 0.04 + (dd - 0.08) * t);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }

    ctx.restore();

    state.groundCache = { canvas, minX, minY, width: worldW, height: worldH, scale, sig };
    return state.groundCache;
  }

  function drawGroundOverlaySlice(ctx) {
    const cache = buildGroundOverlayCache();
    if (!cache) return;

    const cam = global.TownEngine?.camera;
    const viewW = global.innerWidth || 1280;
    const viewH = global.innerHeight || 720;

    if (cam && cam.zoom > 0) {
      const halfVW = (viewW * 0.5) / cam.zoom + 40;
      const halfVH = (viewH * 0.5) / cam.zoom + 40;

      const visMinX = Math.max(cache.minX, cam.x - halfVW);
      const visMaxX = Math.min(cache.minX + cache.width, cam.x + halfVW);
      const visMinY = Math.max(cache.minY, cam.y - halfVH);
      const visMaxY = Math.min(cache.minY + cache.height, cam.y + halfVH);

      const dw = visMaxX - visMinX;
      const dh = visMaxY - visMinY;
      if (dw > 1 && dh > 1) {
        ctx.drawImage(
          cache.canvas,
          (visMinX - cache.minX) * cache.scale,
          (visMinY - cache.minY) * cache.scale,
          dw * cache.scale,
          dh * cache.scale,
          visMinX,
          visMinY,
          dw,
          dh
        );
      }
    } else {
      ctx.drawImage(cache.canvas, cache.minX, cache.minY, cache.width, cache.height);
    }
  }

  // ==========================================================================
  // 7. BỐ TRÍ CẢNH QUAN THOÁNG MẮT & CÁNH HOA ANH ĐÀO RƠI LẤT PHẤT
  // ==========================================================================
  function setupSceneryLayout() {
    const cfg = global.BUILDING_CONFIG;
    if (!cfg) return;

    // Lưu bản gốc và tiếp quản các mảng cảnh quan cơ bản từ building.js để không bị vẽ đè 2 lần
    state.originals = {
      scenicTrees: [...(cfg.scenicTrees || [])],
      trees: [...(cfg.trees || [])],
      streetLamps: [...(cfg.streetLamps || [])],
      benches: [...(cfg.benches || [])],
      flowerBeds: [...(cfg.flowerBeds || [])],
      wildflowers: [...(cfg.wildflowers || [])],
    };

    state.scenicTrees = state.originals.scenicTrees.map((t, i) => ({ ...t, variant: i % 2 }));
    state.extraTrees = state.originals.trees.map((t, i) => ({
      kind: 'round',
      gx: t.gx,
      gy: t.gy,
      size: t.size || 0.94,
      variant: (t.tone ?? i) % 2,
    }));
    state.streetLamps = state.originals.streetLamps.map((l) => ({ ...l }));
    state.benches = state.originals.benches.map((b) => ({ ...b }));
    state.flowerBeds = state.originals.flowerBeds.map((f, i) => ({ ...f, variant: i % 3 }));

    // Chỉ giữ một số ít cụm hoa góc vỉa hè & mép công viên (giữ thảm cỏ trống thoáng mắt)
    state.sidewalkDaisies = [
      { gx: 0.95, gy: 6.14, variant: 0 },
      { gx: 4.55, gy: 6.12, variant: 1 },
      { gx: 8.45, gy: 6.12, variant: 2 },
      { gx: 12.35, gy: 6.15, variant: 0 },
      { gx: 16.18, gy: 6.12, variant: 1 },
      { gx: 20.35, gy: 6.14, variant: 2 },
      { gx: 1.05, gy: 10.08, variant: 2 },
      { gx: 4.65, gy: 10.08, variant: 0 },
      { gx: 8.45, gy: 10.08, variant: 1 },
      { gx: 12.38, gy: 10.12, variant: 2 },
      { gx: 16.18, gy: 10.08, variant: 0 },
    ];

    // Bụi cây tròn có chùm lá nhỏ điểm xuyết gọn gàng ở các góc giao lộ & lối đi
    state.shrubClusters = [
      { gx: 12.42, gy: 5.72, variant: 0, scale: 0.92 },
      { gx: 16.08, gy: 5.72, variant: 1, scale: 0.90 },
      { gx: 12.42, gy: 10.35, variant: 2, scale: 0.92 },
      { gx: 16.08, gy: 10.35, variant: 0, scale: 0.90 },
      { gx: 0.65, gy: 5.82, variant: 1, scale: 0.88 },
      { gx: 20.55, gy: 10.22, variant: 2, scale: 0.90 },
    ];

    // Hàng rào gỗ thấp trang trí nhẹ ở mép công viên phía bắc & nam
    state.parkFences = [
      { gx: 2.8, gy: 1.05, dir: 'h' },
      { gx: 10.5, gy: 1.05, dir: 'h' },
      { gx: 18.0, gy: 1.05, dir: 'h' },
      { gx: 3.1, gy: 15.35, dir: 'h' },
      { gx: 10.5, gy: 15.35, dir: 'h' },
      { gx: 18.0, gy: 15.35, dir: 'h' },
    ];

    // Thùng rác phân loại nhỏ đặt cạnh ghế gỗ & góc đi bộ
    state.trashBins = [
      { gx: 5.58, gy: 9.54 },
      { gx: 9.38, gy: 9.54 },
      { gx: 15.66, gy: 5.28 },
    ];

    // Bảng chỉ đường cổ điển tại ngã tư
    state.signposts = [
      { gx: 12.92, gy: 9.56, flip: false },
      { gx: 15.60, gy: 6.46, flip: true },
    ];

    // Bốt điện thoại & máy bán nước tự động mini
    state.streetBooths = [
      { kind: 'vending', gx: 12.92, gy: 6.48 },
      { kind: 'phone', gx: 15.66, gy: 9.54 },
    ];

    // 3 chiếc xe hơi / xe tay ga pastel đỗ gọn ven lề đường
    state.parkedVehicles = [
      { kind: 'car', theme: 'mint', gx: 3.15, gy: 7.52, facingEast: true },
      { kind: 'car', theme: 'peach', gx: 10.55, gy: 8.66, facingEast: false },
      { kind: 'scooter', theme: 'coral', gx: 17.65, gy: 7.50, facingEast: true },
    ];

    // Nắp cống nhỏ sát bó vỉa hè
    state.stormDrains = [
      { gx: 4.75, gy: 7.28, dir: 'h' },
      { gx: 8.55, gy: 7.28, dir: 'h' },
      { gx: 12.10, gy: 7.28, dir: 'h' },
      { gx: 16.55, gy: 7.28, dir: 'h' },
      { gx: 2.85, gy: 8.91, dir: 'h' },
      { gx: 7.20, gy: 8.91, dir: 'h' },
      { gx: 11.75, gy: 8.91, dir: 'h' },
      { gx: 18.25, gy: 8.91, dir: 'h' },
      { gx: 13.57, gy: 4.35, dir: 'v' },
      { gx: 15.03, gy: 11.85, dir: 'v' },
    ];

    // Dọn mảng gốc để building.js không vẽ chồng cảnh quan cũ
    if (Array.isArray(cfg.scenicTrees)) cfg.scenicTrees.length = 0;
    if (Array.isArray(cfg.trees)) cfg.trees.length = 0;
    if (Array.isArray(cfg.streetLamps)) cfg.streetLamps.length = 0;
    if (Array.isArray(cfg.benches)) cfg.benches.length = 0;
    if (Array.isArray(cfg.flowerBeds)) cfg.flowerBeds.length = 0;
    if (Array.isArray(cfg.wildflowers)) cfg.wildflowers.length = 0;

    // Khởi tạo nhóm cánh hoa anh đào rơi lất phất cực nhẹ (16 cánh)
    state.sakuraPetals = [];
    const sakuras = state.scenicTrees.filter((t) => t.kind === 'sakura');
    for (let i = 0; i < sakuras.length; i += 1) {
      const tree = sakuras[i];
      for (let k = 0; k < 3; k += 1) {
        state.sakuraPetals.push({
          gx: tree.gx,
          gy: tree.gy,
          ox: (Math.random() - 0.5) * 44,
          oy: -58 - Math.random() * 18,
          phase: Math.random() * Math.PI * 2,
          speed: 0.14 + Math.random() * 0.08,
          drift: 12 + Math.random() * 10,
          size: 2.0 + Math.random() * 1.1,
        });
      }
    }
  }

  // Làm nóng toàn bộ Offscreen Canvas Cache 2x một lần duy nhất
  function warmAllCaches() {
    buildSakuraTreeSprite(0);
    buildSakuraTreeSprite(1);
    buildRoundTreeSprite(0);
    buildRoundTreeSprite(1);
    buildPineTreeSprite(0);
    buildPineTreeSprite(1);
    buildShrubSprite(0);
    buildShrubSprite(1);
    buildShrubSprite(2);
    buildDaisyClusterSprite(0);
    buildDaisyClusterSprite(1);
    buildDaisyClusterSprite(2);
    buildParkFenceSprite('h');
    buildParkFenceSprite('v');
    buildVintageLampSprite(false, false);
    buildVintageLampSprite(false, true);
    buildVintageLampSprite(true, false);
    buildVintageLampSprite(true, true);
    buildWoodenBenchSprite('h');
    buildWoodenBenchSprite('v');
    buildTrashBinSprite();
    buildSignpostSprite(false);
    buildSignpostSprite(true);
    buildPhoneBoothSprite(false);
    buildPhoneBoothSprite(true);
    buildVendingMachineSprite(false);
    buildVendingMachineSprite(true);
    buildPastelCarSprite('mint', true);
    buildPastelCarSprite('peach', false);
    buildPastelScooterSprite(true);
    buildGroundOverlayCache();
  }

  // ==========================================================================
  // 8. RENDER SIÊU MƯỢT 60FPS BẰNG DRAWIMAGE TỪ CACHE 2X
  // ==========================================================================
  function drawCachedSprite(ctx, sprite, wx, wy, scale = 1, swayRad = 0) {
    if (!sprite) return;
    if (scale === 1 && swayRad === 0) {
      ctx.drawImage(sprite.canvas, wx - sprite.ax, wy - sprite.ay, sprite.w, sprite.h);
      return;
    }
    ctx.save();
    ctx.translate(wx, wy);
    if (swayRad !== 0) ctx.rotate(swayRad);
    if (scale !== 1) ctx.scale(scale, scale);
    ctx.drawImage(sprite.canvas, -sprite.ax, -sprite.ay, sprite.w, sprite.h);
    ctx.restore();
  }

  function isPointVisible(wx, wy, marginX = 140, marginY = 160) {
    const cam = global.TownEngine?.camera;
    if (!cam || !cam.zoom) return true;
    const halfW = ((global.innerWidth || 1280) * 0.5) / cam.zoom + marginX;
    const halfH = ((global.innerHeight || 720) * 0.5) / cam.zoom + marginY;
    return (
      wx >= cam.x - halfW &&
      wx <= cam.x + halfW &&
      wy >= cam.y - halfH &&
      wy <= cam.y + halfH
    );
  }

  function collectSceneryDrawables(drawables, lightPhase) {
    if (!state.enabled) return;
    const engine = global.TownEngine;
    if (!engine) return;

    const now = performance.now();
    if (!state.lastTs) state.lastTs = now;
    const dt = Math.min(0.05, Math.max(0, (now - state.lastTs) / 1000));
    state.lastTs = now;
    state.animTime += dt;

    const isLit = (lightPhase?.nightAlpha || 0) > 0.16 || (lightPhase?.duskAlpha || 0) > 0.45;
    const toWorld = engine.isoToWorld;

    // 1. Lớp chi tiết mặt đất 2x (vỉa hè lát gạch, nắp cống, vạch sang đường trắng ngà)
    drawables.push({
      sortKey: -500,
      draw: (ctx) => drawGroundOverlaySlice(ctx),
    });

    // 2. Cụm hoa cúc pastel rải tinh tế ở góc vỉa hè
    for (let i = 0; i < state.sidewalkDaisies.length; i += 1) {
      const d = state.sidewalkDaisies[i];
      const pt = toWorld(d.gx, d.gy);
      if (!isPointVisible(pt.x, pt.y, 70, 70)) continue;
      const sprite = buildDaisyClusterSprite(d.variant);
      drawables.push({
        sortKey: d.gx + d.gy - 0.18,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 1, 0),
      });
    }

    // 3. Bồn hoa cũ nâng cấp thành bụi cây tròn & hoa cúc pastel
    for (let i = 0; i < state.flowerBeds.length; i += 1) {
      const b = state.flowerBeds[i];
      const pt = toWorld(b.gx, b.gy);
      if (!isPointVisible(pt.x, pt.y, 80, 80)) continue;
      const sprite = buildShrubSprite(b.variant);
      drawables.push({
        sortKey: b.gx + b.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 0.86, 0),
      });
    }

    // 4. Bụi cây tròn có chùm lá nhỏ
    for (let i = 0; i < state.shrubClusters.length; i += 1) {
      const sh = state.shrubClusters[i];
      const pt = toWorld(sh.gx, sh.gy);
      if (!isPointVisible(pt.x, pt.y, 80, 80)) continue;
      const sprite = buildShrubSprite(sh.variant);
      drawables.push({
        sortKey: sh.gx + sh.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, sh.scale || 1, 0),
      });
    }

    // 5. Hàng rào gỗ trang trí công viên
    for (let i = 0; i < state.parkFences.length; i += 1) {
      const f = state.parkFences[i];
      const pt = toWorld(f.gx, f.gy);
      if (!isPointVisible(pt.x, pt.y, 100, 80)) continue;
      const sprite = buildParkFenceSprite(f.dir);
      drawables.push({
        sortKey: f.gx + f.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 1, 0),
      });
    }

    // 6. Hệ thực vật cây lớn: Cây hoa anh đào, Cây tán tròn, Cây thông
    const allTrees = state.scenicTrees.concat(state.extraTrees);
    for (let i = 0; i < allTrees.length; i += 1) {
      const t = allTrees[i];
      const pt = toWorld(t.gx, t.gy);
      if (!isPointVisible(pt.x, pt.y, 120, 150)) continue;
      const sprite =
        t.kind === 'sakura'
          ? buildSakuraTreeSprite(t.variant || 0)
          : t.kind === 'cypress'
            ? buildPineTreeSprite(t.variant || 0)
            : buildRoundTreeSprite(t.variant || 0);
      const sway = Math.sin(state.animTime * 1.25 + t.gx * 0.75 + t.gy * 0.55) * 0.017;
      drawables.push({
        sortKey: t.gx + t.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, t.size || 1, sway),
      });
    }

    // 7. Cột đèn cổ điển có khung lồng đèn
    for (let i = 0; i < state.streetLamps.length; i += 1) {
      const l = state.streetLamps[i];
      const pt = toWorld(l.gx, l.gy);
      if (!isPointVisible(pt.x, pt.y, 90, 120)) continue;
      const sprite = buildVintageLampSprite(isLit, Boolean(l.flip));
      drawables.push({
        sortKey: l.gx + l.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 1, 0),
      });
    }

    // 8. Ghế gỗ có thanh tựa lưng
    for (let i = 0; i < state.benches.length; i += 1) {
      const b = state.benches[i];
      const pt = toWorld(b.gx, b.gy);
      if (!isPointVisible(pt.x, pt.y, 90, 80)) continue;
      const sprite = buildWoodenBenchSprite(b.dir || 'h');
      drawables.push({
        sortKey: b.gx + b.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 1, 0),
      });
    }

    // 9. Thùng rác phân loại nhỏ
    const trashSprite = buildTrashBinSprite();
    for (let i = 0; i < state.trashBins.length; i += 1) {
      const tb = state.trashBins[i];
      const pt = toWorld(tb.gx, tb.gy);
      if (!isPointVisible(pt.x, pt.y, 60, 60)) continue;
      drawables.push({
        sortKey: tb.gx + tb.gy,
        draw: (ctx) => drawCachedSprite(ctx, trashSprite, pt.x, pt.y, 1, 0),
      });
    }

    // 10. Bảng chỉ đường
    for (let i = 0; i < state.signposts.length; i += 1) {
      const sp = state.signposts[i];
      const pt = toWorld(sp.gx, sp.gy);
      if (!isPointVisible(pt.x, pt.y, 80, 100)) continue;
      const sprite = buildSignpostSprite(Boolean(sp.flip));
      drawables.push({
        sortKey: sp.gx + sp.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 1, 0),
      });
    }

    // 11. Bốt điện thoại & máy bán nước tự động mini
    for (let i = 0; i < state.streetBooths.length; i += 1) {
      const sb = state.streetBooths[i];
      const pt = toWorld(sb.gx, sb.gy);
      if (!isPointVisible(pt.x, pt.y, 90, 110)) continue;
      const sprite =
        sb.kind === 'phone'
          ? buildPhoneBoothSprite(isLit)
          : buildVendingMachineSprite(isLit);
      drawables.push({
        sortKey: sb.gx + sb.gy,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 1, 0),
      });
    }

    // 12. Xe hơi & xe tay ga pastel đỗ gọn ven đường
    for (let i = 0; i < state.parkedVehicles.length; i += 1) {
      const v = state.parkedVehicles[i];
      const pt = toWorld(v.gx, v.gy);
      if (!isPointVisible(pt.x, pt.y, 120, 90)) continue;
      const sprite =
        v.kind === 'scooter'
          ? buildPastelScooterSprite(Boolean(v.facingEast))
          : buildPastelCarSprite(v.theme || 'mint', Boolean(v.facingEast));
      drawables.push({
        sortKey: v.gx + v.gy + 0.05,
        draw: (ctx) => drawCachedSprite(ctx, sprite, pt.x, pt.y, 1, 0),
      });
    }
  }

  // ==========================================================================
  // 9. LỚP HẬU CẢNH: CÁNH HOA ANH ĐÀO RƠI LẤT PHẤT & ÁNH ĐÈN LỒNG BAN ĐÊM
  // ==========================================================================
  function drawPostAtmosphereScenery(ctx, lightPhase) {
    if (!state.enabled) return;
    const engine = global.TownEngine;
    if (!engine) return;
    const toWorld = engine.isoToWorld;

    // 9.1 Cánh hoa anh đào rơi lất phất cực nhẹ (không shadowBlur)
    if (state.sakuraPetals.length > 0) {
      ctx.save();
      for (let i = 0; i < state.sakuraPetals.length; i += 1) {
        const p = state.sakuraPetals[i];
        const pt = toWorld(p.gx, p.gy);
        if (!isPointVisible(pt.x, pt.y, 110, 120)) continue;

        const cycle = (state.animTime * p.speed + p.phase) % 1;
        const px = pt.x + p.ox + Math.sin(cycle * Math.PI * 2 + p.phase) * p.drift + cycle * 12;
        const py = pt.y + p.oy + cycle * 66;
        const alpha = Math.sin(cycle * Math.PI) * 0.85;
        const rot = cycle * 3.8 + p.phase;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = i % 2 === 0 ? PALETTE.sakuraTop : PALETTE.sakuraPetal;
        ctx.beginPath();
        ctx.ellipse(px, py, p.size, p.size * 0.56, rot, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9.2 Quầng sáng ấm của lồng đèn cổ điển, máy bán nước & bốt điện thoại khi chiều/tối
    const glowStrength = Math.max(lightPhase?.nightAlpha || 0, (lightPhase?.duskAlpha || 0) * 0.45);
    if (glowStrength > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = glowStrength;

      for (let i = 0; i < state.streetLamps.length; i += 1) {
        const l = state.streetLamps[i];
        const pt = toWorld(l.gx, l.gy);
        if (!isPointVisible(pt.x, pt.y, 120, 140)) continue;

        const dir = l.flip ? -1 : 1;
        const lx = pt.x + dir * 13.5;
        const ly = pt.y - 57;

        const halo = ctx.createRadialGradient(lx, ly, 3, lx, ly, 44);
        halo.addColorStop(0, 'rgba(255, 232, 156, 0.72)');
        halo.addColorStop(0.45, 'rgba(255, 210, 122, 0.24)');
        halo.addColorStop(1, 'rgba(255, 210, 122, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(lx, ly, 44, 0, Math.PI * 2);
        ctx.fill();

        const pool = ctx.createRadialGradient(lx, pt.y + 3, 3, lx, pt.y + 3, 34);
        pool.addColorStop(0, 'rgba(255, 224, 146, 0.26)');
        pool.addColorStop(1, 'rgba(255, 224, 146, 0)');
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.ellipse(lx, pt.y + 3, 34, 16, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < state.streetBooths.length; i += 1) {
        const sb = state.streetBooths[i];
        const pt = toWorld(sb.gx, sb.gy);
        if (!isPointVisible(pt.x, pt.y, 100, 120)) continue;

        const g = ctx.createRadialGradient(pt.x - 4, pt.y - 20, 4, pt.x - 4, pt.y - 20, 38);
        g.addColorStop(0, sb.kind === 'vending' ? 'rgba(255, 240, 186, 0.48)' : 'rgba(255, 222, 144, 0.52)');
        g.addColorStop(1, 'rgba(255, 222, 144, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pt.x - 4, pt.y - 20, 38, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  // ==========================================================================
  // 10. KHỞI TẠO & XUẤT API TOÀN CỤC: window.ArtSceneryHD
  // ==========================================================================
  function init() {
    if (state.initialized) return;
    if (!global.TownEngine || !global.BUILDING_CONFIG) return;

    state.initialized = true;
    setupSceneryLayout();
    warmAllCaches();

    global.TownEngine.registerDrawables(collectSceneryDrawables);
    global.TownEngine.registerPostAtmosphere(drawPostAtmosphereScenery);

    // Đồng bộ lại staticMapCache của perf_boost.js để xóa hoa dại & bóng cây cũ
    if (global.PerfBoost && typeof global.PerfBoost.invalidateMapCache === 'function') {
      global.PerfBoost.invalidateMapCache();
    }
  }

  if (global.TownEngine && global.BUILDING_CONFIG) {
    init();
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    global.setTimeout(init, 0);
  }

  global.ArtSceneryHD = {
    version: '1.0.0',
    cacheScale: CACHE_SCALE,
    isEnabled: () => state.enabled,
    setEnabled(flag) {
      state.enabled = Boolean(flag);
    },
    rebuildCaches() {
      state.spriteCache.clear();
      state.groundCache = null;
      warmAllCaches();
    },
    getCacheSummary() {
      return {
        spriteCount: state.spriteCache.size,
        groundCacheSize: state.groundCache
          ? `${state.groundCache.canvas.width}x${state.groundCache.canvas.height}`
          : '0x0',
        trees: state.scenicTrees.length + state.extraTrees.length,
        lamps: state.streetLamps.length,
        benches: state.benches.length,
        vehicles: state.parkedVehicles.length,
        booths: state.streetBooths.length,
        stormDrains: state.stormDrains.length,
      };
    },
  };
})(window);