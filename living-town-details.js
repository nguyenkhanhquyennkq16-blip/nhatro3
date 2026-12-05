/**
 * ============================================================================
 * COZY APARTMENT — LIVING TOWN DETAILS & OBSERVABLE LIFE (living-town-details.js)
 * ============================================================================
 * Module mở rộng độc lập, tương thích 100% với building.js, highrise-render.js
 * và resident-life.js (KHÔNG chỉnh sửa file gốc, KHÔNG ghi đè localStorage cũ).
 *
 * Kỹ thuật tối ưu FPS (60fps mượt mà):
 *  1. Offscreen Canvas Prop Cache (2x HiDPI): vẽ sẵn toàn bộ vật thể tĩnh
 *     (cây nhiều chùm có nắng, bụi hoa, cột đèn cổ điển, ghế gỗ có tay vịn,
 *     thùng rác, trụ chắn vạch sang đường, xe hơi/xe tay ga pastel, bàn dù,
 *     bệ đài phun nước, khung xích đu, thân máy giặt, máy chạy bộ & giá tạ).
 *  2. Viewport Culling & Zoom LOD: chỉ vẽ các vật thể nằm trong khung camera,
 *     tự động giản lược vi hạt khi thu nhỏ xa (< 0.72x).
 *  3. Observable AI đúng làn vỉa hè: cư dân tự đi bộ dọc vỉa hè/vạch sang đường,
 *     rẽ vào từng tiện ích đã mở và thực hiện hoạt ảnh tương ứng (Gym, Công Viên,
 *     Quán Cà Phê, Quán Ăn, Tiệm Giặt Sấy).
 *  4. Sinh hoạt nội thất khi zoom vào Biệt Thự & Chung Cư Cao Tầng:
 *     tương tác thật với đồ đã nâng cấp Lv.1+ (ngủ đắp chăn zZ, gõ laptop có
 *     đèn bàn, ngồi sofa xem TV nhấp nháy, nấu bếp khói trắng, tưới hoa ban công).
 *
 * Xuất global: window.LivingTownDetails
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. BẢNG MÀU COZY CEL-SHADED & CẤU HÌNH HIỆU NĂNG
  // ==========================================================================
  const STYLE = {
    outline: '#4A352C',
    lineW: 1.4,
    shadow: 'rgba(54, 46, 66, 0.16)',
    shadowSoft: 'rgba(54, 46, 66, 0.10)',
    cream: '#FFFDF9',
    woodTop: '#E5BE93',
    woodMid: '#CFA174',
    woodDark: '#AD7F54',
    leafDark: '#538E4C',
    leafMid: '#72B366',
    leafLight: '#97D088',
    sunHighlight: '#E6F5B0',
    waterBase: '#9EDAF0',
    waterBright: '#DFF6FF',
    lampGlow: 'rgba(255, 228, 146, 0.65)',
  };

  const CACHE_SCALE = 2; // Render offscreen 2x để sắc nét khi zoom cận cảnh

  // Trục vỉa hè đồng bộ 100% với building.js & resident-life.js
  const LANE = {
    northY: 6.76,
    southY: 9.44,
    westX: 13.08,
    eastX: 15.52,
    boulevardCrosswalks: [22.5, 27.1, 35.3, 44.5],
  };

  // Vùng Công Viên Cozy sạch sẽ nằm giữa Khu Biệt Thự và Đại Lộ Cao Tầng
  const PARK_ZONE = {
    gx: 20.8,
    gy: 10.5,
    w: 2.35,
    d: 2.45,
    fountain: { gx: 21.95, gy: 11.72 },
    swing: { gx: 22.72, gy: 10.88 },
    benchA: { gx: 21.18, gy: 10.82 },
    benchB: { gx: 21.95, gy: 12.68 },
    entry: { gx: 21.95, gy: 9.44 },
  };

  // ==========================================================================
  // 2. TIỆN ÍCH TỌA ĐỘ ISOMETRIC & VIEWPORT CULLING
  // ==========================================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function isoToWorld(gx, gy) {
    if (global.TownEngine && typeof global.TownEngine.isoToWorld === 'function') {
      return global.TownEngine.isoToWorld(gx, gy);
    }
    const iso = global.BUILDING_CONFIG?.iso;
    const hw = (Number(iso?.tileW) || 92) * 0.5;
    const hh = (Number(iso?.tileH) || 46) * 0.5;
    return { x: (gx - gy) * hw, y: (gx + gy) * hh };
  }

  function getCameraBounds() {
    const cam = global.TownEngine?.camera;
    const vw = global.innerWidth || 1280;
    const vh = global.innerHeight || 720;
    if (!cam) {
      return { minX: -2500, maxX: 4500, minY: -1500, maxY: 2500, zoom: 1 };
    }
    const z = Math.max(0.4, cam.zoom || 1);
    const padX = 210 / z;
    const padY = 210 / z;
    return {
      minX: cam.x - vw / (2 * z) - padX,
      maxX: cam.x + vw / (2 * z) + padX,
      minY: cam.y - vh / (2 * z) - padY,
      maxY: cam.y + vh / (2 * z) + padY,
      zoom: z,
    };
  }

  function inView(wx, wy, bounds) {
    return wx >= bounds.minX && wx <= bounds.maxX && wy >= bounds.minY && wy <= bounds.maxY;
  }

  function setLine(ctx, w = STYLE.lineW, color = STYLE.outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function drawPoly(ctx, pts, fill, strokeW = STYLE.lineW) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setLine(ctx, strokeW);
      ctx.stroke();
    }
  }

  // ==========================================================================
  // 3. BỘ CACHE SPRITE OFFSCREEN SIÊU NHẸ (ZERO-FPS-DROP)
  // ==========================================================================
  const propCache = new Map();

  function getCachedProp(key, w, h, anchorX, anchorY, paintFn) {
    let entry = propCache.get(key);
    if (entry) return entry;

    const c = document.createElement('canvas');
    c.width = Math.ceil(w * CACHE_SCALE);
    c.height = Math.ceil(h * CACHE_SCALE);
    const g = c.getContext('2d');
    g.scale(CACHE_SCALE, CACHE_SCALE);
    g.translate(anchorX, anchorY);
    paintFn(g);

    entry = { canvas: c, w, h, anchorX, anchorY };
    propCache.set(key, entry);
    return entry;
  }

  function stampCachedProp(ctx, entry, wx, wy, scale = 1) {
    if (!entry) return;
    ctx.drawImage(
      entry.canvas,
      wx - entry.anchorX * scale,
      wy - entry.anchorY * scale,
      entry.w * scale,
      entry.h * scale
    );
  }

  // --- 3.1 Cây tán nhiều chùm có điểm sáng nắng trên ngọn ---
  function getSunlitTreeSprite(variant = 0) {
    return getCachedProp(`sunTree_${variant}`, 76, 92, 38, 76, (g) => {
      const palettes = [
        { dark: '#4D8948', mid: '#6DB163', light: '#94CE84', sun: '#E5F5AD' },
        { dark: '#548E57', mid: '#78BC74', light: '#A0D796', sun: '#EDF8BE' },
        { dark: '#D9859A', mid: '#F2A9BA', light: '#FACAD5', sun: '#FFF0F3' },
      ];
      const pal = palettes[variant % palettes.length];

      // Bóng mềm
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(2, 3, 21, 9.5, 0, 0, Math.PI * 2);
      g.fill();

      // Thân cây có nhánh nhỏ
      setLine(g, STYLE.lineW);
      g.fillStyle = '#9C7358';
      g.beginPath();
      g.roundRect(-4.5, -28, 9, 30, 3.5);
      g.fill();
      g.stroke();
      // Vệt sáng thân cây
      g.fillStyle = '#B5896B';
      g.fillRect(-2.5, -25, 2.5, 24);

      // Tầng chùm tán tối phía dưới
      const backClusters = [
        [-14, -31, 12],
        [14, -30, 11.5],
        [-6, -24, 11],
        [7, -24, 10.5],
      ];
      g.fillStyle = pal.dark;
      for (const [cx, cy, r] of backClusters) {
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }

      // Tầng chùm tán chính giữa
      const midClusters = [
        [-11, -40, 12.5],
        [11, -39, 12],
        [0, -34, 13.5],
        [0, -48, 13],
      ];
      g.fillStyle = pal.mid;
      for (const [cx, cy, r] of midClusters) {
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }

      // Lớp lá sáng mềm (không vẽ viền để tán bồng bềnh)
      g.fillStyle = pal.light;
      for (const [cx, cy, r] of [
        [-8, -44, 8.5],
        [8, -42, 7.5],
        [-1, -51, 9.5],
      ]) {
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
      }

      // Điểm sáng nắng lung linh trên ngọn tán
      g.fillStyle = pal.sun;
      for (const [cx, cy, rx, ry] of [
        [-4, -55, 6.2, 3.6],
        [5.5, -49, 4.2, 2.6],
        [-12, -45, 3.8, 2.4],
      ]) {
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, -0.25, 0, Math.PI * 2);
        g.fill();
      }
    });
  }

  // --- 3.2 Bụi hoa nhỏ li ti dọc hàng rào ---
  function getFenceFlowerBushSprite(variant = 0) {
    return getCachedProp(`flowerBush_${variant}`, 36, 26, 18, 18, (g) => {
      const flowerSets = [
        ['#FFFDF9', '#F6B4C4', '#FFE58F'],
        ['#FFE58F', '#FFFDF9', '#B9DEF2'],
        ['#F6B4C4', '#D7C4F0', '#FFFDF9'],
      ];
      const cols = flowerSets[variant % flowerSets.length];

      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(1, 2, 13, 5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, 1.3);
      g.fillStyle = STYLE.leafDark;
      g.beginPath();
      g.arc(-6, -3, 6.5, 0, Math.PI * 2);
      g.arc(6, -2.5, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = STYLE.leafMid;
      g.beginPath();
      g.arc(0, -5.5, 7.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Hoa nhỏ li ti sắc nét
      const blooms = [
        [-7, -4.5, 0],
        [-2.5, -8.5, 1],
        [3.5, -7.2, 2],
        [7.2, -3.5, 0],
        [0.5, -3.2, 1],
      ];
      for (const [bx, by, ci] of blooms) {
        g.fillStyle = cols[ci];
        g.beginPath();
        g.arc(bx, by, 2.1, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#F2B84B';
        g.beginPath();
        g.arc(bx, by, 0.7, 0, Math.PI * 2);
        g.fill();
      }
    });
  }

  // --- 3.3 Cột đèn cổ điển ---
  function getClassicLampSprite(lit = false) {
    return getCachedProp(`classicLamp_${lit ? 1 : 0}`, 40, 74, 20, 64, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(1.5, 2, 8.5, 4, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // Đế gang cổ điển
      g.fillStyle = '#6B7280';
      g.beginPath();
      g.roundRect(-5, -8, 10, 8, 2.5);
      g.fill();
      g.stroke();

      // Thân cột mảnh
      g.fillStyle = '#5C6473';
      g.beginPath();
      g.roundRect(-2.1, -47, 4.2, 40, 2);
      g.fill();
      g.stroke();

      // Hoa văn cổ cột
      g.fillStyle = '#8992A3';
      g.beginPath();
      g.ellipse(0, -45, 4.5, 2, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Lồng đèn lục giác ấm
      drawPoly(
        g,
        [
          [-5.5, -54],
          [5.5, -54],
          [4.2, -46],
          [-4.2, -46],
        ],
        lit ? '#FFE68C' : '#F4F2E9',
        1.3
      );

      // Chóp nón cổ điển
      drawPoly(
        g,
        [
          [0, -61],
          [7, -54],
          [-7, -54],
        ],
        '#5C6473',
        1.35
      );
      g.fillStyle = '#D9B97A';
      g.beginPath();
      g.arc(0, -61.5, 1.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.4 Ghế gỗ có tay vịn chuẩn Isometric ---
  function getArmrestBenchSprite(dir = 'h') {
    return getCachedProp(`armBench_${dir}`, 58, 42, 29, 28, (g) => {
      const flip = dir === 'v' ? -1 : 1;
      g.scale(flip, 1);

      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(1, 3, 21, 8.5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // Chân sắt rèn mảnh
      g.strokeStyle = '#5E6470';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(-14, -4);
      g.lineTo(-14, 3);
      g.moveTo(12, 4);
      g.lineTo(12, 10);
      g.moveTo(-8, -11);
      g.lineTo(-8, -3);
      g.moveTo(16, -2);
      g.lineTo(16, 4);
      g.stroke();

      // Tựa lưng gỗ 2 nan
      drawPoly(
        g,
        [
          [-16, -18],
          [12, -4],
          [12, -9],
          [-16, -23],
        ],
        STYLE.woodTop,
        STYLE.lineW
      );
      drawPoly(
        g,
        [
          [-16, -12],
          [12, 2],
          [12, -2],
          [-16, -16],
        ],
        STYLE.woodMid,
        STYLE.lineW
      );

      // Mặt ngồi gỗ
      drawPoly(
        g,
        [
          [-18, -9],
          [10, 5],
          [17, 1.5],
          [-11, -12.5],
        ],
        STYLE.woodTop,
        STYLE.lineW
      );
      // Cạnh trước mặt ngồi
      drawPoly(
        g,
        [
          [-18, -9],
          [10, 5],
          [10, 8],
          [-18, -6],
        ],
        STYLE.woodDark,
        1.2
      );

      // Tay vịn hai bên uốn cong
      setLine(g, 1.7, '#585F6B');
      g.beginPath();
      g.moveTo(-16, -18);
      g.quadraticCurveTo(-21, -14, -18, -7);
      g.moveTo(12, -4);
      g.quadraticCurveTo(18, -1, 16, 5);
      g.stroke();
    });
  }

  // --- 3.5 Thùng rác nhỏ pastel ---
  function getTrashBinSprite() {
    return getCachedProp('trashBin', 28, 32, 14, 24, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(1, 2, 7.5, 3.6, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // Thân thùng màu xanh xô thơm pastel
      g.fillStyle = '#9BC29A';
      g.beginPath();
      g.roundRect(-6, -15, 12, 16, [2, 2, 4, 4]);
      g.fill();
      g.stroke();

      // Nắp mái vòm kem
      g.fillStyle = '#FFF7EA';
      g.beginPath();
      g.arc(0, -15, 6.2, Math.PI, 0);
      g.closePath();
      g.fill();
      g.stroke();

      // Khe bỏ rác nhỏ
      g.fillStyle = '#5A4A42';
      g.beginPath();
      g.roundRect(-3.2, -13, 6.4, 2.6, 1.2);
      g.fill();
    });
  }

  // --- 3.6 Trụ chắn mini đầu vạch sang đường ---
  function getBollardSprite() {
    return getCachedProp('miniBollard', 18, 24, 9, 18, (g) => {
      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(0.8, 1.5, 4.5, 2.2, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, 1.3);
      g.fillStyle = '#FFFDF9';
      g.beginPath();
      g.roundRect(-2.6, -12, 5.2, 13, [2.6, 2.6, 1.5, 1.5]);
      g.fill();
      g.stroke();

      // Dải phản quang san hô pastel
      g.fillStyle = '#E88A7E';
      g.fillRect(-2.1, -9.2, 4.2, 2.6);
    });
  }

  // --- 3.7 Xe hơi pastel mini đỗ gọn bên lề đường (khớp trục Isometric) ---
  function getPastelCarSprite(colorKey = 'mint') {
    return getCachedProp(`pastelCar_${colorKey}`, 92, 64, 46, 40, (g) => {
      const schemes = {
        mint:   { top: '#CBEBD4', left: '#A4D8B6', right: '#85BC98' },
        sky:    { top: '#CCE5F6', left: '#A4CDE8', right: '#83B0CF' },
        butter: { top: '#FBF0BC', left: '#F1DC8B', right: '#D9C068' },
        peach:  { top: '#FBD9CE', left: '#F1B9A8', right: '#D99B89' },
      };
      const sc = schemes[colorKey] || schemes.mint;

      // Bóng xe nghiêng theo trục gx (+2, +1)
      g.save();
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.moveTo(-28, -2);
      g.lineTo(6, -19);
      g.lineTo(31, -6);
      g.lineTo(-3, 11);
      g.closePath();
      g.fill();
      g.restore();

      // Bánh xe trước/sau
      setLine(g, 1.3);
      for (const [wx, wy] of [[-14, 2], [9, 13.5], [22, 2]]) {
        g.fillStyle = '#534946';
        g.beginPath();
        g.ellipse(wx, wy - 4, 5.2, 6.2, 0.25, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#EFECE6';
        g.beginPath();
        g.arc(wx, wy - 4, 2.2, 0, Math.PI * 2);
        g.fill();
      }

      // Thân xe dưới (hình hộp Isometric song song đường chính)
      // Mặt hông trái-trước
      drawPoly(g, [[-26, -6], [10, 12], [10, 2], [-26, -16]], sc.left, STYLE.lineW);
      // Mặt đầu xe phải-trước
      drawPoly(g, [[10, 12], [26, 4], [26, -6], [10, 2]], sc.right, STYLE.lineW);
      // Nắp capo & cốp trên
      drawPoly(g, [[-26, -16], [-10, -24], [26, -6], [10, 2]], sc.top, STYLE.lineW);

      // Cabin bo tròn phía trên
      drawPoly(g, [[-16, -15], [4, -5], [14, -10], [-6, -20]], sc.top, STYLE.lineW);
      drawPoly(g, [[-16, -15], [4, -5], [4, -14], [-13, -22]], sc.left, STYLE.lineW);
      drawPoly(g, [[4, -5], [14, -10], [11, -18], [4, -14]], sc.right, STYLE.lineW);
      drawPoly(g, [[-13, -22], [-3, -27], [11, -18], [4, -14]], '#FFFDF9', STYLE.lineW);

      // Kính lái & kính bên xanh pastel
      drawPoly(g, [[-12, -14.5], [2, -7.5], [2, -13], [-10, -19.5]], '#D6EFFA', 1.1);
      drawPoly(g, [[5.5, -7], [12, -10.5], [10, -16], [5.5, -13.5]], '#BCE0F2', 1.1);

      // Đèn pha nhỏ tròn
      g.fillStyle = '#FFF5C2';
      setLine(g, 1.1);
      g.beginPath();
      g.arc(15, 3, 2.4, 0, Math.PI * 2);
      g.arc(22.5, -0.8, 2.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.8 Xe tay ga pastel đỗ gọn bên lề ---
  function getPastelScooterSprite(colorKey = 'peach') {
    return getCachedProp(`scooter_${colorKey}`, 44, 38, 22, 26, (g) => {
      const col = colorKey === 'lavender' ? '#D6C6EE' : (colorKey === 'mint' ? '#B4DFC1' : '#F6C2B3');
      const shade = colorKey === 'lavender' ? '#B9A5D9' : (colorKey === 'mint' ? '#8EC19E' : '#DD9E8C');

      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(0, 2, 13, 5, 0.35, 0, Math.PI * 2);
      g.fill();

      setLine(g, 1.3);
      // 2 bánh nhỏ
      g.fillStyle = '#534946';
      g.beginPath();
      g.arc(-8, -2, 4, 0, Math.PI * 2);
      g.arc(9, 4, 4, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Thân xe vespa tròn xinh
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(-6, -8, 7.5, 5, 0.35, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Sàn để chân & yếm trước
      drawPoly(g, [[-3, -5], [8, 0.5], [11, -12], [5, -14], [3, -4]], shade, 1.3);

      // Yên nâu da
      g.fillStyle = '#A67A5B';
      g.beginPath();
      g.ellipse(-6, -12.5, 5.8, 2.5, 0.35, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Tay lái & đèn tròn
      g.fillStyle = col;
      g.beginPath();
      g.arc(9, -15, 3.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#FFF5C2';
      g.beginPath();
      g.arc(11.5, -14, 1.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.9 Bàn tròn + Dù sọc Quán Cà Phê ---
  function getCafeTableUmbrellaSprite(stripeCol = '#E88A7E') {
    return getCachedProp(`cafeUmb_${stripeCol}`, 76, 84, 38, 66, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(2, 3, 21, 9.5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // 2 ghế tròn nhỏ hai bên
      for (const [gx, gy] of [[-16, -2], [16, -2]]) {
        g.fillStyle = '#9C7A60';
        g.fillRect(gx - 1.5, gy - 6, 3, 7);
        g.fillStyle = '#E5BE93';
        g.beginPath();
        g.ellipse(gx, gy - 7, 6.2, 3.2, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }

      // Chân bàn & mặt bàn tròn trắng kem
      g.fillStyle = '#7E746D';
      g.fillRect(-1.8, -15, 3.6, 16);
      g.fillStyle = '#FFFDF9';
      g.beginPath();
      g.ellipse(0, -16, 13.5, 6.8, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // 2 ly cà phê nhỏ trên bàn
      for (const [cx, cy] of [[-5, -17.5], [5.5, -16.2]]) {
        g.fillStyle = '#FFFDF9';
        g.beginPath();
        g.roundRect(cx - 2.3, cy - 4, 4.6, 4.5, 1.2);
        g.fill();
        g.stroke();
        g.fillStyle = '#7A4E34';
        g.beginPath();
        g.ellipse(cx, cy - 3.8, 2, 1, 0, 0, Math.PI * 2);
        g.fill();
      }

      // Trụ dù gỗ
      g.fillStyle = '#A67A5B';
      g.fillRect(-1.5, -45, 3, 28);

      // Tán dù sọc pastel
      const uY = -44;
      const uR = 25;
      g.fillStyle = '#FFFDF9';
      g.beginPath();
      g.ellipse(0, uY, uR, 12, 0, Math.PI, 0);
      g.lineTo(uR, uY + 3);
      g.ellipse(0, uY + 3, uR, 8, 0, 0, Math.PI, true);
      g.closePath();
      g.fill();

      // Các múi sọc màu
      const slices = [
        [-uR, -14],
        [-5, 6],
        [15, uR],
      ];
      g.fillStyle = stripeCol;
      for (const [x1, x2] of slices) {
        g.beginPath();
        g.moveTo(0, uY - 12);
        g.lineTo(x1, uY + 1);
        g.lineTo(x2, uY + 1);
        g.closePath();
        g.fill();
      }

      // Viền tán dù sạch sẽ
      g.beginPath();
      g.moveTo(-uR, uY + 1);
      g.quadraticCurveTo(0, uY - 24, uR, uY + 1);
      g.quadraticCurveTo(0, uY + 8, -uR, uY + 1);
      g.stroke();

      // Núm đỉnh dù
      g.fillStyle = '#E5BE93';
      g.beginPath();
      g.arc(0, uY - 12.5, 2.3, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.10 Bàn Quán Ăn có nồi lẩu / bát mì + giá đèn lồng nhỏ ---
  function getRestaurantHotpotTableSprite() {
    return getCachedProp('restHotpot', 72, 64, 36, 48, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(1, 3, 22, 9.5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // 2 ghế đẩu gỗ
      for (const [sx, sy] of [[-18, -1], [18, -1]]) {
        g.fillStyle = '#B8895E';
        g.fillRect(sx - 2.5, sy - 6, 5, 7);
        g.fillStyle = '#E5BE93';
        g.beginPath();
        g.ellipse(sx, sy - 6.5, 6, 3, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }

      // Bàn gỗ ấm
      drawPoly(g, [[-14, -14], [14, -14], [18, -8], [-18, -8]], '#E5BE93', STYLE.lineW);
      drawPoly(g, [[-18, -8], [18, -8], [18, -4.5], [-18, -4.5]], '#BC8F64', 1.2);
      g.fillStyle = '#9E724A';
      g.fillRect(-13, -4.5, 3, 7);
      g.fillRect(10, -4.5, 3, 7);

      // Nồi lẩu giữa bàn (đỏ cam ấm + nước dùng + rau)
      g.fillStyle = '#D96B5E';
      g.beginPath();
      g.ellipse(0, -13.5, 7.5, 4.2, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#F7C97E';
      g.beginPath();
      g.ellipse(0, -14.2, 5.6, 2.8, 0, 0, Math.PI * 2);
      g.fill();
      // Topping nhỏ xinh
      g.fillStyle = '#79BC6E';
      g.beginPath();
      g.arc(-2, -14.5, 1.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FFFDF9';
      g.beginPath();
      g.arc(2.2, -14, 1.3, 0, Math.PI * 2);
      g.fill();

      // 2 bát mì nhỏ hai bên
      for (const bx of [-10, 10]) {
        g.fillStyle = '#FFFDF9';
        g.beginPath();
        g.ellipse(bx, -11.5, 3.6, 2.2, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#F2CE85';
        g.beginPath();
        g.ellipse(bx, -11.9, 2.4, 1.2, 0, 0, Math.PI * 2);
        g.fill();
      }

      // Cọc tre & đèn lồng giấy nhỏ treo cạnh bàn
      g.strokeStyle = '#8C6244';
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(-22, 1);
      g.lineTo(-22, -38);
      g.lineTo(-10, -38);
      g.stroke();
      setLine(g, 1.2);
      g.fillStyle = '#F28576';
      g.beginPath();
      g.ellipse(-12, -31, 4.8, 6.2, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#FFE48E';
      g.beginPath();
      g.ellipse(-12, -31, 2.2, 4.2, 0, 0, Math.PI * 2);
      g.fill();
    });
  }

  // --- 3.11 Bệ Đài Phun Nước Công Viên ---
  function getParkFountainSprite() {
    return getCachedProp('parkFountain', 94, 68, 47, 46, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(2, 4, 38, 17, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // Thành đá ngoài hình elip
      g.fillStyle = '#DFDCD4';
      g.beginPath();
      g.ellipse(0, 0, 35, 16, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#F5F2EB';
      g.beginPath();
      g.ellipse(0, -5, 35, 15.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Mặt nước xanh pastel
      g.fillStyle = STYLE.waterBase;
      g.beginPath();
      g.ellipse(0, -5, 29, 12.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Trụ đá trung tâm & tầng đĩa trên
      g.fillStyle = '#EAE6DC';
      g.beginPath();
      g.roundRect(-5, -24, 10, 19, 3);
      g.fill();
      g.stroke();

      g.fillStyle = '#F5F2EB';
      g.beginPath();
      g.ellipse(0, -24, 14, 6.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = STYLE.waterBright;
      g.beginPath();
      g.ellipse(0, -24.5, 10.5, 4.5, 0, 0, Math.PI * 2);
      g.fill();

      // Đầu vòi phun
      g.fillStyle = '#EAE6DC';
      g.beginPath();
      g.roundRect(-3, -33, 6, 9, 2.5);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.12 Khung Xích Đu Gỗ Công Viên ---
  function getParkSwingFrameSprite() {
    return getCachedProp('parkSwingFrame', 68, 66, 34, 54, (g) => {
      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(0, 3, 24, 8, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, 2.8, '#8E6444');
      // Chân chữ A trái & phải
      g.beginPath();
      g.moveTo(-22, 2);
      g.lineTo(-14, -40);
      g.lineTo(-7, -2);
      g.moveTo(10, 4);
      g.lineTo(16, -38);
      g.lineTo(23, 0);
      g.stroke();

      // Xà ngang đỉnh
      setLine(g, 3.4, '#A87B55');
      g.beginPath();
      g.moveTo(-16, -40);
      g.lineTo(18, -38);
      g.stroke();

      // Viền nâu nhấn nhẹ
      setLine(g, 1.2, STYLE.outline);
      g.beginPath();
      g.moveTo(-16, -41.5);
      g.lineTo(18, -39.5);
      g.stroke();
    });
  }

  // --- 3.13 Tiệm Giặt Sấy: Thân máy giặt + Giỏ quần áo ---
  function getLaundrySetSprite() {
    return getCachedProp('laundrySet', 72, 54, 36, 40, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(0, 3, 26, 9, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // 2 máy giặt đặt cạnh nhau
      for (const ox of [-14, 8]) {
        g.fillStyle = '#FFFDF9';
        g.beginPath();
        g.roundRect(ox - 9, -25, 18, 25, 3.5);
        g.fill();
        g.stroke();
        // Dải bảng điều khiển xanh pastel
        g.fillStyle = '#CBE7F2';
        g.fillRect(ox - 7.5, -23.5, 15, 4.5);
        // Nút vặn nhỏ
        g.fillStyle = '#E88A7E';
        g.beginPath();
        g.arc(ox + 4.5, -21.2, 1.4, 0, Math.PI * 2);
        g.fill();
      }

      // Giỏ quần áo đan mây bên cạnh
      g.fillStyle = '#DFB68A';
      g.beginPath();
      g.roundRect(21, -12, 13, 12, [2, 2, 4, 4]);
      g.fill();
      g.stroke();
      // Đống quần áo pastel nhô lên trong giỏ
      g.fillStyle = '#F4C6CF';
      g.beginPath();
      g.arc(25, -13, 4.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#B8DDF0';
      g.beginPath();
      g.arc(30, -12.5, 3.8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.14 Khu trưng bày Gym nhìn qua kính (Máy chạy bộ & Giá tạ đơn) ---
  function getGymShowcaseSprite() {
    return getCachedProp('gymShowcase', 78, 52, 39, 38, (g) => {
      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(0, 3, 28, 9.5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // Thảm tập pastel dưới máy
      drawPoly(g, [[-28, -2], [26, -2], [30, 5], [-24, 5]], '#D6E8F2', 1.1);

      // Máy chạy bộ (treadmill)
      drawPoly(g, [[-22, -4], [-2, -4], [2, 2], [-18, 2]], '#5C6473', STYLE.lineW);
      drawPoly(g, [[-19, -3], [-4, -3], [-1, 1], [-16, 1]], '#7B8494', 0);
      // Tay cầm & màn hình máy chạy
      setLine(g, 2.2, '#6A7385');
      g.beginPath();
      g.moveTo(-2, -3);
      g.lineTo(1, -22);
      g.moveTo(-10, -3);
      g.lineTo(-7, -21);
      g.stroke();
      drawPoly(g, [[-9, -24], [3, -24], [4, -18], [-8, -18]], '#A5C7E0', 1.2);

      // Giá tạ đơn (dumbbell rack) bên phải
      drawPoly(g, [[10, -14], [26, -14], [27, -2], [9, -2]], '#E5E8EE', 1.2);
      for (const dy of [-11, -6]) {
        for (const dx of [14, 21]) {
          g.fillStyle = '#534946';
          g.fillRect(dx - 3, dy - 1, 6, 2);
          g.beginPath();
          g.arc(dx - 3, dy, 2.1, 0, Math.PI * 2);
          g.arc(dx + 3, dy, 2.1, 0, Math.PI * 2);
          g.fill();
        }
      }
    });
  }

  // ==========================================================================
  // 4. DANH SÁCH BỐ TRÍ CẢNH QUAN SẠCH SẼ (GIỮ KHOẢNG THỞ, KHÔNG RỐI MẮT)
  // ==========================================================================
  const STREET_PROPS = {
    sunlitTrees: [
      { gx: 2.8, gy: 1.25, v: 0 },
      { gx: 10.6, gy: 1.25, v: 1 },
      { gx: 18.2, gy: 1.30, v: 2 },
      { gx: 2.8, gy: 14.85, v: 1 },
      { gx: 10.8, gy: 14.85, v: 0 },
      { gx: 20.5, gy: 14.35, v: 2 },
      { gx: 29.8, gy: 13.85, v: 0 },
      { gx: 38.6, gy: 13.85, v: 1 },
    ],
    fenceFlowerBushes: [
      { gx: 1.25, gy: 5.75, v: 0 },
      { gx: 4.65, gy: 5.75, v: 1 },
      { gx: 8.85, gy: 5.75, v: 2 },
      { gx: 12.25, gy: 5.75, v: 0 },
      { gx: 1.25, gy: 10.35, v: 1 },
      { gx: 5.05, gy: 10.35, v: 2 },
      { gx: 8.85, gy: 10.35, v: 0 },
      { gx: 16.25, gy: 10.35, v: 1 },
      { gx: 20.85, gy: 10.42, v: 2 },
      { gx: 23.05, gy: 12.82, v: 0 },
    ],
    classicLamps: [
      { gx: 20.72, gy: 10.32 },
      { gx: 23.18, gy: 12.85 },
      { gx: 26.05, gy: 9.52 },
      { gx: 34.25, gy: 9.52 },
    ],
    armrestBenches: [
      { gx: 10.45, gy: 6.46, dir: 'h' },
      { gx: 17.65, gy: 6.46, dir: 'h' },
      { gx: PARK_ZONE.benchA.gx, gy: PARK_ZONE.benchA.gy, dir: 'h' },
      { gx: PARK_ZONE.benchB.gx, gy: PARK_ZONE.benchB.gy, dir: 'h' },
    ],
    trashBins: [
      { gx: 4.22, gy: 9.54 },
      { gx: 12.45, gy: 6.50 },
      { gx: 16.12, gy: 9.54 },
      { gx: 20.68, gy: 10.85 },
      { gx: 32.35, gy: 9.56 },
      { gx: 41.05, gy: 9.56 },
    ],
    bollards: [
      { gx: 12.92, gy: 7.12 }, { gx: 12.92, gy: 9.08 },
      { gx: 15.68, gy: 7.12 }, { gx: 15.68, gy: 9.08 },
      { gx: 22.42, gy: 7.12 }, { gx: 22.42, gy: 9.08 },
      { gx: 27.02, gy: 7.12 }, { gx: 27.02, gy: 9.08 },
      { gx: 35.22, gy: 7.12 }, { gx: 35.22, gy: 9.08 },
      { gx: 44.42, gy: 7.12 }, { gx: 44.42, gy: 9.08 },
    ],
    parkedCars: [
      { gx: 3.15, gy: 7.46, color: 'mint' },
      { gx: 18.25, gy: 7.46, color: 'sky' },
      { gx: 38.65, gy: 7.46, color: 'butter' },
    ],
    parkedScooters: [
      { gx: 7.35, gy: 8.74, color: 'peach' },
      { gx: 29.85, gy: 8.74, color: 'lavender' },
      { gx: 19.35, gy: 8.74, color: 'mint' },
    ],
  };

  // ==========================================================================
  // 5. KIỂM TRA TIỆN ÍCH ĐÃ MỞ & TỌA ĐỘ CÁC KHU TIỆN ÍCH
  // ==========================================================================
  function getTownLevel() {
    return global.TOWN_STATE?.level || global.BuildingEngine?.getTownState?.()?.level || 1;
  }

  function isFacilityUnlocked(facId) {
    if (facId === 'park') return true;
    if (facId === 'restaurant' || facId === 'boulevard_gym') {
      return Boolean(global.HighriseRender);
    }
    if (global.TOWN_MAP_CONFIG?.facilities && global.TownMapEngine?.isFacilityUnlocked) {
      const f = global.TOWN_MAP_CONFIG.facilities.find((item) => item.id === facId);
      if (f) return Boolean(global.TownMapEngine.isFacilityUnlocked(f));
    }
    const defaults = { reception: 1, laundry: 2, cafe: 3, gym: 5 };
    return getTownLevel() >= (defaults[facId] || 1);
  }

  function getFacilityCoords(facId) {
    const facs = global.TOWN_MAP_CONFIG?.facilities || [];
    const found = facs.find((f) => f.id === facId);
    if (found) {
      const sideX = found.walkwaySide === 'east' ? found.gx + found.w + 0.42 : found.gx - 0.42;
      return { gx: sideX, gy: found.gy + found.d * 0.52 };
    }
    if (facId === 'cafe') return { gx: 15.85, gy: 1.85 };
    if (facId === 'laundry') return { gx: 12.62, gy: 14.15 };
    if (facId === 'gym') return { gx: 15.85, gy: 14.15 };
    if (facId === 'restaurant') return { gx: 27.38, gy: 12.18 };
    if (facId === 'boulevard_gym') return { gx: 44.78, gy: 12.18 };
    return { gx: PARK_ZONE.fountain.gx, gy: PARK_ZONE.fountain.gy };
  }

  // ==========================================================================
  // 6. VẼ HIỆU ỨNG ĐỘNG NHẸ CHO TỪNG KHU TIỆN ÍCH
  // ==========================================================================
  let clock = 0;

  function drawSteamWisps(ctx, x, y, count = 2, height = 16, phase = 0) {
    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const t = (clock * 0.65 + phase + i * 0.48) % 1;
      const sx = x + (i - (count - 1) * 0.5) * 5 + Math.sin(t * Math.PI * 2 + i) * 2.5;
      const sy = y - t * height;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.72;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy + 4);
      ctx.quadraticCurveTo(sx + 2.2, sy, sx - 1.2, sy - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParkGroundAndDetails(ctx, bounds) {
    const center = isoToWorld(PARK_ZONE.fountain.gx, PARK_ZONE.fountain.gy);
    if (!inView(center.x, center.y, bounds)) return;

    // Đường dạo đá sáng nhẹ quanh đài phun nước (giữ khoảng thở xanh)
    ctx.save();
    ctx.fillStyle = 'rgba(244, 233, 204, 0.78)';
    ctx.strokeStyle = 'rgba(205, 190, 156, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y + 1, 56, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawAnimatedParkFountain(ctx, bounds) {
    const pt = isoToWorld(PARK_ZONE.fountain.gx, PARK_ZONE.fountain.gy);
    if (!inView(pt.x, pt.y, bounds)) return;

    stampCachedProp(ctx, getParkFountainSprite(), pt.x, pt.y);

    if (bounds.zoom < 0.65) return;

    // Tia nước phun cong & lấp lánh nước bắn nhẹ
    ctx.save();
    const topY = pt.y - 34;
    ctx.strokeStyle = '#DFF6FF';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i += 1) {
      const ang = (i - 1.5) * 0.55;
      const spread = 13 + Math.sin(clock * 4.5 + i) * 2.2;
      ctx.beginPath();
      ctx.moveTo(pt.x, topY);
      ctx.quadraticCurveTo(pt.x + Math.sin(ang) * spread * 0.8, topY - 12, pt.x + Math.sin(ang) * spread * 1.45, pt.y - 6);
      ctx.stroke();
    }

    // Hạt nước bắn lấp lánh
    for (let i = 0; i < 6; i += 1) {
      const t = (clock * 1.4 + i * 0.17) % 1;
      const dir = (i % 2 === 0 ? 1 : -1) * (6 + (i % 3) * 6);
      const wx = pt.x + dir * t;
      const wy = topY - Math.sin(t * Math.PI) * 14 + t * 24;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(wx, wy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gợn sóng tròn trên mặt hồ
    const rProg = (clock * 0.8) % 1;
    ctx.globalAlpha = (1 - rProg) * 0.65;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 5, 8 + rProg * 18, 3.5 + rProg * 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawAnimatedParkSwing(ctx, bounds) {
    const pt = isoToWorld(PARK_ZONE.swing.gx, PARK_ZONE.swing.gy);
    if (!inView(pt.x, pt.y, bounds)) return;

    stampCachedProp(ctx, getParkSwingFrameSprite(), pt.x, pt.y);

    // Dây xích đu & ván ghế gỗ đung đưa nhẹ
    const sway = Math.sin(clock * 2.1) * 5.5;
    ctx.save();
    setLine(ctx, 1.3, '#6F584A');
    ctx.beginPath();
    ctx.moveTo(pt.x - 5, pt.y - 39);
    ctx.lineTo(pt.x - 5 + sway, pt.y - 12);
    ctx.moveTo(pt.x + 7, pt.y - 38.5);
    ctx.lineTo(pt.x + 7 + sway, pt.y - 11.5);
    ctx.stroke();

    drawPoly(
      ctx,
      [
        [pt.x - 8 + sway, pt.y - 13],
        [pt.x + 10 + sway, pt.y - 12],
        [pt.x + 9 + sway, pt.y - 8.5],
        [pt.x - 9 + sway, pt.y - 9.5],
      ],
      STYLE.woodTop,
      1.3
    );
    ctx.restore();
  }

  function drawAnimatedLaundryStation(ctx, gx, gy, bounds) {
    const pt = isoToWorld(gx, gy);
    if (!inView(pt.x, pt.y, bounds)) return;

    stampCachedProp(ctx, getLaundrySetSprite(), pt.x, pt.y);

    // 2 lồng giặt xoay đều thấy rõ quần áo pastel bên trong
    ctx.save();
    for (let idx = 0; idx < 2; idx += 1) {
      const cx = pt.x + (idx === 0 ? -14 : 8);
      const cy = pt.y - 10;
      const rot = clock * (idx === 0 ? 4.8 : -4.2) + idx;

      // Vòng kính lồng giặt
      setLine(ctx, 1.3);
      ctx.fillStyle = '#D9F1FA';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vệt quần áo xoay bên trong
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = idx === 0 ? '#F4A9B8' : '#9DC8E8';
      ctx.beginPath();
      ctx.arc(2, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(-2, 1.2, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawAnimatedGymStation(ctx, gx, gy, bounds) {
    const pt = isoToWorld(gx, gy);
    if (!inView(pt.x, pt.y, bounds)) return;

    stampCachedProp(ctx, getGymShowcaseSprite(), pt.x, pt.y);

    // Băng chuyền máy chạy bộ trượt nhịp nhàng
    if (bounds.zoom >= 0.72) {
      ctx.save();
      ctx.strokeStyle = '#B8C2D1';
      ctx.lineWidth = 1.2;
      const offset = (clock * 14) % 5;
      for (let i = 0; i < 3; i += 1) {
        const x = pt.x - 16 + ((i * 5 + offset) % 15);
        ctx.beginPath();
        ctx.moveTo(x, pt.y - 3);
        ctx.lineTo(x + 2, pt.y + 0.5);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawAnimatedCafeStation(ctx, gx, gy, stripeCol, bounds, phase = 0) {
    const pt = isoToWorld(gx, gy);
    if (!inView(pt.x, pt.y, bounds)) return;
    stampCachedProp(ctx, getCafeTableUmbrellaSprite(stripeCol), pt.x, pt.y);
    if (bounds.zoom >= 0.75) {
      drawSteamWisps(ctx, pt.x - 5, pt.y - 22, 1, 10, phase);
      drawSteamWisps(ctx, pt.x + 5.5, pt.y - 21, 1, 10, phase + 0.45);
    }
  }

  function drawAnimatedRestaurantStation(ctx, gx, gy, bounds, phase = 0) {
    const pt = isoToWorld(gx, gy);
    if (!inView(pt.x, pt.y, bounds)) return;
    stampCachedProp(ctx, getRestaurantHotpotTableSprite(), pt.x, pt.y);
    if (bounds.zoom >= 0.72) {
      drawSteamWisps(ctx, pt.x, pt.y - 17, 2, 14, phase);
    }
  }

  // ==========================================================================
  // 7. OBSERVABLE AI — CƯ DÂN TỰ ĐI VỈA HÈ & SỬ DỤNG MỌI TIỆN ÍCH
  // ==========================================================================
  const SERVICE_VISITORS_POOL = [
    { spriteId: 'gymCoach',    role: 'gym',        hasPet: false },
    { spriteId: 'developer',   role: 'gym',        hasPet: false },
    { spriteId: 'milkTeaLady', role: 'cafe',       hasPet: false },
    { spriteId: 'baker',       role: 'cafe',       hasPet: false },
    { spriteId: 'foodCritic',  role: 'restaurant', hasPet: false },
    { spriteId: 'cozyguy',     role: 'restaurant', hasPet: false },
    { spriteId: 'grandma',     role: 'park',       hasPet: true  },
    { spriteId: 'artist',      role: 'park',       hasPet: false },
    { spriteId: 'officeLady',  role: 'laundry',    hasPet: false },
  ];

  const observableActors = [];
  let aiInitialized = false;

  // Xây lộ trình chỉ đi trên làn vỉa hè + băng qua vạch sang đường (không đi xuyên tường)
  function buildCleanSidewalkPath(fromGx, fromGy, toGx, toGy) {
    const pts = [];
    const push = (gx, gy) => {
      const prev = pts.length ? pts[pts.length - 1] : { gx: fromGx, gy: fromGy };
      if (Math.hypot(gx - prev.gx, gy - prev.gy) > 0.14) pts.push({ gx, gy });
    };

    const startLaneY = fromGy < 8.1 ? LANE.northY : LANE.southY;
    const endLaneY = toGy < 8.1 ? LANE.northY : LANE.southY;

    // 1. Ra làn vỉa hè gần nhất
    push(fromGx, startLaneY);

    // 2. Nếu cần sang bên kia đại lộ, chọn vạch sang đường gần nhất
    if (startLaneY !== endLaneY) {
      const allCrossings = [LANE.westX, LANE.eastX, ...LANE.boulevardCrosswalks];
      let bestX = allCrossings[0];
      let bestCost = Infinity;
      for (const cx of allCrossings) {
        const c = Math.abs(fromGx - cx) + Math.abs(toGx - cx);
        if (c < bestCost) {
          bestCost = c;
          bestX = cx;
        }
      }
      push(bestX, startLaneY);
      push(bestX, endLaneY);
    }

    // 3. Đi dọc vỉa hè tới ngang cửa tiện ích rồi rẽ vuông góc vào
    push(toGx, endLaneY);
    push(toGx, toGy);
    return pts;
  }

  function pickActivitySlotForVisitor(actor, idx) {
    const slots = [];

    // 1. Phòng Gym (khu cũ hoặc đại lộ cao tầng)
    if (isFacilityUnlocked('gym')) {
      const g = getFacilityCoords('gym');
      slots.push({
        kind: idx % 2 === 0 ? 'gym_run' : 'gym_lift',
        gx: g.gx + (idx % 2 === 0 ? -0.18 : 0.24),
        gy: g.gy + 0.08,
        stay: 10 + Math.random() * 6,
      });
    }
    if (isFacilityUnlocked('boulevard_gym')) {
      const bg = getFacilityCoords('boulevard_gym');
      slots.push({
        kind: idx % 2 === 0 ? 'gym_run' : 'gym_lift',
        gx: bg.gx + (idx % 2 === 0 ? -0.18 : 0.24),
        gy: bg.gy + 0.05,
        stay: 10 + Math.random() * 6,
      });
    }

    // 2. Công Viên (ngồi ghế uống trà / đi dạo quanh đài phun / dắt thú cưng)
    slots.push(
      {
        kind: 'park_tea',
        gx: PARK_ZONE.benchA.gx,
        gy: PARK_ZONE.benchA.gy + 0.06,
        stay: 9 + Math.random() * 6,
      },
      {
        kind: actor.hasPet ? 'park_pet' : 'park_stroll',
        gx: PARK_ZONE.fountain.gx + (Math.random() < 0.5 ? -0.78 : 0.78),
        gy: PARK_ZONE.fountain.gy + (Math.random() < 0.5 ? -0.45 : 0.52),
        stay: 6 + Math.random() * 4,
      }
    );

    // 3. Quán Cà Phê
    if (isFacilityUnlocked('cafe')) {
      const cf = getFacilityCoords('cafe');
      slots.push({
        kind: 'cafe_chat',
        gx: cf.gx + (idx % 2 === 0 ? -0.28 : 0.28),
        gy: cf.gy + 0.12,
        facingLeft: idx % 2 === 1,
        stay: 10 + Math.random() * 6,
      });
    }

    // 4. Quán Ăn (Đại lộ)
    if (isFacilityUnlocked('restaurant')) {
      const rs = getFacilityCoords('restaurant');
      slots.push({
        kind: 'eat_noodle',
        gx: rs.gx + (idx % 2 === 0 ? -0.26 : 0.26),
        gy: rs.gy + 0.08,
        facingLeft: idx % 2 === 1,
        stay: 10 + Math.random() * 6,
      });
    }

    // 5. Tiệm Giặt Sấy
    if (isFacilityUnlocked('laundry')) {
      const ld = getFacilityCoords('laundry');
      slots.push({
        kind: 'laundry_wait',
        gx: ld.gx + 0.12,
        gy: ld.gy + 0.28,
        stay: 9 + Math.random() * 5,
      });
    }

    // Ưu tiên nhóm tiện ích khớp vai trò của cư dân để mọi khu luôn có người hoạt động
    const preferred = slots.filter((s) => {
      if (actor.role === 'gym') return s.kind.startsWith('gym');
      if (actor.role === 'cafe') return s.kind === 'cafe_chat';
      if (actor.role === 'restaurant') return s.kind === 'eat_noodle';
      if (actor.role === 'park') return s.kind.startsWith('park');
      if (actor.role === 'laundry') return s.kind === 'laundry_wait';
      return true;
    });

    const pool = preferred.length && Math.random() < 0.78 ? preferred : slots;
    return pool[Math.floor(Math.random() * pool.length)] || slots[0];
  }

  function initObservableAI() {
    if (aiInitialized) return;
    aiInitialized = true;

    SERVICE_VISITORS_POOL.forEach((cfg, idx) => {
      const actor = {
        id: `obs_${idx}_${cfg.spriteId}`,
        spriteId: cfg.spriteId,
        role: cfg.role,
        hasPet: cfg.hasPet,
        gx: 14.2 + (idx % 5) * 2.2,
        gy: idx % 2 === 0 ? LANE.northY : LANE.southY,
        facingLeft: idx % 2 === 1,
        state: 'walk',
        activity: 'walk',
        waypoints: [],
        goal: null,
        stayTimer: 2 + idx * 0.8,
        phase: idx * 1.15,
        petGx: 14.0 + (idx % 5) * 2.2,
        petGy: idx % 2 === 0 ? LANE.northY : LANE.southY,
      };
      const firstGoal = pickActivitySlotForVisitor(actor, idx);
      actor.goal = firstGoal;
      // Một nửa bắt đầu ngay tại tiện ích để người chơi thấy hoạt động ngay lập tức, một nửa đang đi bộ trên vỉa hè
      if (idx % 2 === 0 && firstGoal) {
        actor.gx = firstGoal.gx;
        actor.gy = firstGoal.gy;
        actor.petGx = firstGoal.gx - 0.35;
        actor.petGy = firstGoal.gy + 0.1;
        actor.state = 'act';
        actor.activity = firstGoal.kind;
        actor.stayTimer = firstGoal.stay;
        if (typeof firstGoal.facingLeft === 'boolean') actor.facingLeft = firstGoal.facingLeft;
      } else if (firstGoal) {
        actor.waypoints = buildCleanSidewalkPath(actor.gx, actor.gy, firstGoal.gx, firstGoal.gy);
      }
      observableActors.push(actor);
    });
  }

  function updateObservableAI(dt) {
    if (!aiInitialized) initObservableAI();

    for (let i = 0; i < observableActors.length; i += 1) {
      const a = observableActors[i];
      if (a.state === 'walk' && a.waypoints.length > 0) {
        const wp = a.waypoints[0];
        const dx = wp.gx - a.gx;
        const dy = wp.gy - a.gy;
        const dist = Math.hypot(dx, dy);
        const speed = a.role === 'gym' ? 1.85 : 1.42;

        if (dist <= speed * dt + 0.05) {
          a.gx = wp.gx;
          a.gy = wp.gy;
          a.waypoints.shift();
          if (a.waypoints.length === 0 && a.goal) {
            a.state = 'act';
            a.activity = a.goal.kind;
            a.stayTimer = a.goal.stay || 9;
            if (typeof a.goal.facingLeft === 'boolean') a.facingLeft = a.goal.facingLeft;
          }
        } else {
          const prevW = isoToWorld(a.gx, a.gy);
          a.gx += (dx / dist) * speed * dt;
          a.gy += (dy / dist) * speed * dt;
          const nextW = isoToWorld(a.gx, a.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.05) a.facingLeft = nextW.x < prevW.x;
        }
      } else {
        a.stayTimer -= dt;
        // Nếu đang dạo quanh đài phun nước công viên, đi nhẹ vòng cung
        if ((a.activity === 'park_stroll' || a.activity === 'park_pet') && a.stayTimer > 0) {
          const ang = clock * 0.45 + a.phase;
          const prevW = isoToWorld(a.gx, a.gy);
          a.gx = PARK_ZONE.fountain.gx + Math.cos(ang) * 0.82;
          a.gy = PARK_ZONE.fountain.gy + Math.sin(ang) * 0.65;
          const nextW = isoToWorld(a.gx, a.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.02) a.facingLeft = nextW.x < prevW.x;
        }

        if (a.stayTimer <= 0) {
          const nextGoal = pickActivitySlotForVisitor(a, i);
          a.goal = nextGoal;
          a.state = 'walk';
          a.activity = 'walk';
          a.waypoints = buildCleanSidewalkPath(a.gx, a.gy, nextGoal.gx, nextGoal.gy);
        }
      }

      // Thú cưng nhỏ bám theo êm ái
      if (a.hasPet) {
        const pdx = a.gx - 0.34 - a.petGx;
        const pdy = a.gy + 0.14 - a.petGy;
        a.petGx += pdx * Math.min(1, dt * 4.2);
        a.petGy += pdy * Math.min(1, dt * 4.2);
      }
    }
  }

  function drawChibiSpriteSafe(ctx, charId, frame, wx, wy, scale = 0.78, flipX = false) {
    if (!global.ChibiSprites || typeof global.ChibiSprites.getSprite !== 'function') return false;
    let sp = null;
    try {
      sp = global.ChibiSprites.getSprite(charId, frame);
    } catch {
      return false;
    }
    if (!sp) return false;

    const dw = (global.ChibiSprites.DISPLAY_WIDTH || 64) * scale;
    const dh = (global.ChibiSprites.DISPLAY_HEIGHT || 80) * scale;
    if (flipX) {
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(-1, 1);
      ctx.drawImage(sp, -dw / 2, -dh, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(sp, wx - dw / 2, wy - dh, dw, dh);
    }
    return true;
  }

  function drawTinyIconTag(ctx, x, y, icon, phase = 0) {
    const bob = Math.sin(clock * 3.2 + phase) * 2.0;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
    setLine(ctx, 1.25);
    ctx.beginPath();
    ctx.arc(x, y + bob, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '10.5px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, x, y + bob + 0.6);
    ctx.restore();
  }

  function drawTinyPastelPet(ctx, gx, gy, ownerPt, phase) {
    const pt = isoToWorld(gx, gy);
    const hop = Math.abs(Math.sin(clock * 7.5 + phase)) * 2.6;
    ctx.save();
    // Dây dắt mảnh nối với chủ
    ctx.strokeStyle = '#C98A74';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(ownerPt.x - 4, ownerPt.y - 22);
    ctx.quadraticCurveTo((ownerPt.x + pt.x) * 0.5, pt.y - 6, pt.x + 2, pt.y - 7 - hop);
    ctx.stroke();

    // Bóng thú cưng
    ctx.fillStyle = STYLE.shadowSoft;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y + 1, 6, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cún con corgi pastel
    setLine(gSafe(ctx), 1.2);
    ctx.fillStyle = '#F2C692';
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y - 5 - hop, 5.6, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pt.x + 4.5, pt.y - 8 - hop, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Tai nhỏ
    ctx.fillStyle = '#D99E66';
    ctx.beginPath();
    ctx.arc(pt.x + 3.2, pt.y - 11.2 - hop, 1.4, 0, Math.PI * 2);
    ctx.arc(pt.x + 6, pt.y - 11 - hop, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function gSafe(ctx) {
    return ctx;
  }

  function drawObservableActor(ctx, a, bounds) {
    const pt = isoToWorld(a.gx, a.gy);
    if (!inView(pt.x, pt.y, bounds)) return;

    // Vẽ thú cưng nếu cư dân đang dắt đi chơi ở Công Viên
    if (a.hasPet) {
      drawTinyPastelPet(ctx, a.petGx, a.petGy, pt, a.phase);
    }

    // Bóng dưới chân
    ctx.fillStyle = STYLE.shadow;
    ctx.beginPath();
    ctx.ellipse(pt.x, pt.y + 2, 11.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    let frame = 'idle';
    let offsetY = 4;
    let icon = null;

    if (a.state === 'walk' || a.activity === 'park_stroll' || a.activity === 'park_pet') {
      frame = Math.floor(clock * 6 + a.phase) % 2 === 0 ? 'walk1' : 'walk2';
      if (a.activity === 'park_pet') icon = '🐾';
    } else if (a.activity === 'gym_run') {
      frame = Math.floor(clock * 11 + a.phase) % 2 === 0 ? 'walk1' : 'walk2';
      offsetY = 1 - Math.abs(Math.sin(clock * 11 + a.phase)) * 2.5;
      icon = Math.sin(clock * 2 + a.phase) > 0 ? '💧' : '💪';
    } else if (a.activity === 'gym_lift') {
      frame = 'idle';
      offsetY = 3 - Math.abs(Math.sin(clock * 4.5 + a.phase)) * 1.5;
      icon = '💪';
    } else if (a.activity === 'park_tea') {
      frame = 'sit';
      offsetY = -4;
      icon = '🍵';
    } else if (a.activity === 'cafe_chat') {
      frame = 'sit';
      offsetY = -2;
      icon = Math.sin(clock * 1.6 + a.phase) > 0 ? '🎵' : '💖';
    } else if (a.activity === 'eat_noodle') {
      frame = 'sit';
      offsetY = -2 + Math.sin(clock * 7.5 + a.phase) * 0.8;
      icon = Math.sin(clock * 1.5 + a.phase) > 0 ? '💖' : '🍜';
    } else if (a.activity === 'laundry_wait') {
      frame = Math.floor(clock * 2.2 + a.phase) % 2 === 0 ? 'idle' : 'idle2';
      icon = '🫧';
    }

    drawChibiSpriteSafe(ctx, a.spriteId, frame, pt.x, pt.y + offsetY, 0.76, a.facingLeft);

    // Đạo cụ tương tác cầm tay sắc nét khi zoom đủ gần
    if (bounds.zoom >= 0.78) {
      if (a.activity === 'gym_lift') {
        const lift = Math.sin(clock * 4.5 + a.phase) * 5.5;
        ctx.save();
        setLine(ctx, 1.3);
        ctx.fillStyle = '#534946';
        for (const side of [-11, 11]) {
          const dx = pt.x + side;
          const dy = pt.y - 26 - lift;
          ctx.fillRect(dx - 3.5, dy - 1, 7, 2);
          ctx.beginPath();
          ctx.arc(dx - 3.5, dy, 2.2, 0, Math.PI * 2);
          ctx.arc(dx + 3.5, dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (a.activity === 'park_tea') {
        const tx = pt.x + (a.facingLeft ? -9 : 9);
        const ty = pt.y - 22;
        ctx.save();
        setLine(ctx, 1.1);
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.roundRect(tx - 2.5, ty - 3, 5, 5, 1.2);
        ctx.fill();
        ctx.stroke();
        drawSteamWisps(ctx, tx, ty - 4, 1, 8, a.phase);
        ctx.restore();
      }
    }

    if (icon && bounds.zoom >= 0.72) {
      drawTinyIconTag(ctx, pt.x, pt.y - 62 + offsetY, icon, a.phase);
    }
  }

  // ==========================================================================
  // 8. SINH HOẠT ĐỜI THƯỜNG BÊN TRONG CĂN HỘ (BIỆT THỰ + CHUNG CƯ CAO TẦNG)
  //    Tương tác thật với nội thất Lv.1+: ngủ zZ, laptop+đèn bàn, sofa+TV,
  //    bếp khói trắng mỏng, ban công tưới chậu hoa.
  // ==========================================================================
  function getVillaFurnLevel(lotId, furnId) {
    if (global.UpgradesEngine?.getFurnitureLevel) {
      return Number(global.UpgradesEngine.getFurnitureLevel(lotId, furnId)) || 0;
    }
    const st = global.UpgradesEngine?.getState?.()?.houses?.[lotId]?.furniture;
    if (st && typeof st[furnId] === 'number') return st[furnId];
    return 1; // Mặc định Lv.1 nếu chưa có upgrades.js
  }

  // Vẽ đạo cụ nội thất tương tác sống động bên trong Biệt Thự khi zoom vào
  function drawVillaLivingDetails(ctx, lot, lightPhase, bounds) {
    if (bounds.zoom < 0.88 && global.TownEngine?.getFocusedHouseId?.() !== lot.id) return;
    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    if (!inView(center.x, center.y, bounds)) return;

    const deckH = global.TownEngine?.DECK_H || 10;
    const isDark = lightPhase.nightAlpha > 0.15 || lightPhase.duskAlpha > 0.35;

    // 1. Góc bàn học / Laptop có ánh đèn bàn (nếu desk/table Lv.1+)
    if (getVillaFurnLevel(lot.id, 'table') >= 1 || getVillaFurnLevel(lot.id, 'lamp') >= 1) {
      const p = isoToWorld(lot.gx + 2.48, lot.gy + 1.48);
      const y = p.y - deckH;
      ctx.save();
      // Ánh nón đèn bàn ấm dịu
      const cone = ctx.createRadialGradient(p.x + 5, y - 15, 1, p.x + 2, y - 10, isDark ? 24 : 15);
      cone.addColorStop(0, isDark ? 'rgba(255, 232, 150, 0.65)' : 'rgba(255, 236, 175, 0.34)');
      cone.addColorStop(1, 'rgba(255, 232, 150, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(p.x + 2, y - 10, isDark ? 24 : 15, 0, Math.PI * 2);
      ctx.fill();

      // Laptop mini mở sáng nhẹ
      setLine(ctx, 1.15);
      drawPoly(ctx, [[p.x - 6, y - 9], [p.x + 2, y - 9], [p.x + 4, y - 6], [p.x - 4, y - 6]], '#E6E9EF', 1.1);
      drawPoly(ctx, [[p.x - 6, y - 9], [p.x + 2, y - 9], [p.x + 1, y - 16], [p.x - 7, y - 16]], '#CFEFFF', 1.1);
      ctx.restore();
    }

    // 2. Góc bếp nấu ăn có làn khói trắng mỏng (nếu kitchen/stove Lv.1+)
    if (getVillaFurnLevel(lot.id, 'kitchen') >= 1 || getVillaFurnLevel(lot.id, 'stove') >= 1) {
      const p = isoToWorld(lot.gx + 0.56, lot.gy + 0.68);
      const y = p.y - deckH - 18;
      ctx.save();
      setLine(ctx, 1.15);
      ctx.fillStyle = '#E88A7E';
      ctx.beginPath();
      ctx.ellipse(p.x, y, 5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawSteamWisps(ctx, p.x, y - 3, 2, 15, lot.gx);
      ctx.restore();
    }

    // 3. Góc ban công / hiên có chậu hoa tươi + cư dân ra tưới theo chu kỳ
    const plantLv = getVillaFurnLevel(lot.id, 'plant');
    if (plantLv >= 1) {
      const p = isoToWorld(lot.gx + 2.74, lot.gy + 2.74);
      const y = p.y - deckH;
      ctx.save();
      setLine(ctx, 1.2);
      ctx.fillStyle = '#D48C6A';
      ctx.beginPath();
      ctx.roundRect(p.x - 4.5, y - 8, 9, 8, [1, 1, 3, 3]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = STYLE.leafMid;
      ctx.beginPath();
      ctx.arc(p.x, y - 11, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F6B4C4';
      ctx.beginPath();
      ctx.arc(p.x - 2, y - 12, 1.8, 0, Math.PI * 2);
      ctx.arc(p.x + 2.2, y - 10.5, 1.7, 0, Math.PI * 2);
      ctx.fill();

      // Tia nước tưới hoa lấp lánh theo nhịp
      if (Math.sin(clock * 0.7 + lot.gx) > 0.35) {
        for (let i = 0; i < 3; i += 1) {
          const t = (clock * 2.2 + i * 0.33) % 1;
          ctx.fillStyle = '#A6E1FA';
          ctx.globalAlpha = 1 - t;
          ctx.beginPath();
          ctx.arc(p.x - 4 + i * 3, y - 22 + t * 12, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 4. TV nhỏ nhấp nháy nhẹ ở góc giải trí (nếu rug/tv Lv.1+)
    if (getVillaFurnLevel(lot.id, 'rug') >= 1) {
      const p = isoToWorld(lot.gx + 2.68, lot.gy + 0.65);
      const y = p.y - deckH - 14;
      const flicker = 0.72 + Math.sin(clock * 9.5 + lot.gy) * 0.16;
      ctx.save();
      setLine(ctx, 1.2);
      drawPoly(ctx, [[p.x - 7, y - 10], [p.x + 7, y - 5], [p.x + 7, y + 4], [p.x - 7, y - 1]], '#534946', 1.2);
      ctx.globalAlpha = flicker;
      drawPoly(ctx, [[p.x - 5.5, y - 8], [p.x + 5.5, y - 4], [p.x + 5.5, y + 2.5], [p.x - 5.5, y - 1.5]], '#CBEFFF', 0);
      ctx.restore();
    }
  }

  // --- Cài đặt sinh hoạt đời thường bên trong Chung Cư Cao Tầng (HighriseInteriorArt) ---
  const HIGHRISE_ACTIVITIES = ['sleep', 'laptop', 'tv', 'cook', 'balcony'];
  const HIGHRISE_SPRITES = ['artist', 'student', 'developer', 'officeLady', 'milkTeaLady', 'musician', 'idol', 'lady'];

  function drawHighriseUnitLiving(ctx, floorCorners, floorData, lightInfo) {
    const camZoom = global.TownEngine?.camera?.zoom || 1;
    if (floorData.isLobby) return;
    const units = floorData.units || [];
    if (!units.length) return;

    const ptAt = floorCorners.isoToFloorWorld;
    if (typeof ptAt !== 'function') return;

    units.slice(0, 2).forEach((u, idx) => {
      // Kiểm tra xem căn hộ có món đồ nâng cấp Lv.1+ không (mặc định luôn có ít nhất Lv.1 để sinh động)
      const furnObj = u.furniture || {};
      const hasAnyUpgrade =
        Object.keys(furnObj).length === 0 ||
        Object.values(furnObj).some((lv) => Number(lv) >= 1);
      if (!hasAnyUpgrade) return;

      const uOffset = units.length === 1 ? 0.52 : idx === 0 ? 0.34 : 0.74;
      const vOffset = units.length === 1 ? 0.56 : idx === 0 ? 0.64 : 0.48;

      // Luân phiên hành động đời thường chậm rãi (~12s đổi 1 lần) theo mã phòng
      const seed = (floorData.floor * 7 + idx * 3 + (floorData.building?.tier || 1) * 5);
      const actIdx = Math.floor(clock / 12 + seed) % HIGHRISE_ACTIVITIES.length;
      const act = HIGHRISE_ACTIVITIES[actIdx];
      const spriteId = u.tenantId || HIGHRISE_SPRITES[seed % HIGHRISE_SPRITES.length];

      const base = ptAt(uOffset, vOffset, 2);

      // Vẽ món đồ & cư dân tương tác thật bên trong căn hộ
      if (act === 'sleep') {
        // Giường + đắp chăn pastel + chữ zZ bay lên
        const bPt = ptAt(uOffset, vOffset - 0.08, 2);
        ctx.save();
        setLine(ctx, 1.2);
        drawPoly(
          ctx,
          [
            [bPt.x - 14, bPt.y - 2],
            [bPt.x + 2, bPt.y - 10],
            [bPt.x + 16, bPt.y - 3],
            [bPt.x, bPt.y + 5],
          ],
          '#F5E5C8',
          1.2
        );
        drawChibiSpriteSafe(ctx, spriteId, 'sit', bPt.x + 1, bPt.y + 4, 0.52, false);
        // Chăn đắp pastel
        ctx.fillStyle = '#F6C6D0';
        ctx.beginPath();
        ctx.ellipse(bPt.x + 2, bPt.y - 3, 10.5, 5.2, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (camZoom >= 0.82) {
          ctx.font = '900 9px "Nunito", sans-serif';
          ctx.textAlign = 'center';
          for (let k = 0; k < 2; k += 1) {
            const cyc = (clock * 0.7 + k * 0.5 + seed) % 1;
            ctx.globalAlpha = Math.sin(cyc * Math.PI);
            ctx.fillStyle = STYLE.outline;
            ctx.fillText(k === 1 ? 'zZ' : 'z', bPt.x + 4 + k * 5, bPt.y - 16 - cyc * 16);
          }
        }
        ctx.restore();
      } else if (act === 'laptop') {
        // Bàn học + Laptop + Ánh đèn bàn ấm
        const dPt = ptAt(uOffset, vOffset, 2);
        ctx.save();
        drawChibiSpriteSafe(ctx, spriteId, 'sit', dPt.x - 3, dPt.y + 5, 0.55, false);

        // Ánh đèn bàn
        const glow = ctx.createRadialGradient(dPt.x + 8, dPt.y - 14, 1, dPt.x + 7, dPt.y - 10, 18);
        glow.addColorStop(0, lightInfo.isLit ? 'rgba(255, 232, 148, 0.75)' : 'rgba(255, 236, 175, 0.42)');
        glow.addColorStop(1, 'rgba(255, 232, 148, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(dPt.x + 7, dPt.y - 10, 18, 0, Math.PI * 2);
        ctx.fill();

        // Mặt bàn & Laptop
        setLine(ctx, 1.15);
        drawPoly(ctx, [[dPt.x - 1, dPt.y - 6], [dPt.x + 14, dPt.y - 6], [dPt.x + 11, dPt.y - 1], [dPt.x - 4, dPt.y - 1]], STYLE.woodTop, 1.15);
        drawPoly(ctx, [[dPt.x + 3, dPt.y - 7], [dPt.x + 9, dPt.y - 7], [dPt.x + 10, dPt.y - 12], [dPt.x + 4, dPt.y - 12]], '#D4F1FF', 1.0);
        ctx.restore();
      } else if (act === 'tv') {
        // Sofa + Cư dân ngồi xem TV nhấp nháy nhẹ
        const sPt = ptAt(uOffset, vOffset, 2);
        ctx.save();
        setLine(ctx, 1.15);
        ctx.fillStyle = '#C6DEC2';
        ctx.beginPath();
        ctx.roundRect(sPt.x - 13, sPt.y - 11, 20, 9, 4);
        ctx.fill();
        ctx.stroke();

        drawChibiSpriteSafe(ctx, spriteId, 'sit', sPt.x - 3, sPt.y + 5, 0.55, false);

        // Màn hình TV nhấp nháy nhẹ đối diện
        const flick = 0.72 + Math.sin(clock * 8.5 + seed) * 0.18;
        drawPoly(ctx, [[sPt.x + 10, sPt.y - 15], [sPt.x + 19, sPt.y - 11], [sPt.x + 19, sPt.y - 3], [sPt.x + 10, sPt.y - 7]], '#534946', 1.1);
        ctx.globalAlpha = flick;
        drawPoly(ctx, [[sPt.x + 11, sPt.y - 13.5], [sPt.x + 18, sPt.y - 10.5], [sPt.x + 18, sPt.y - 4.5], [sPt.x + 11, sPt.y - 7.5]], '#BCE9FF', 0);
        ctx.restore();
      } else if (act === 'cook') {
        // Bếp nấu + Nồi có làn khói trắng mỏng
        const kPt = ptAt(uOffset, vOffset - 0.06, 2);
        ctx.save();
        drawChibiSpriteSafe(ctx, spriteId, Math.floor(clock * 3 + seed) % 2 === 0 ? 'idle' : 'idle2', kPt.x + 5, kPt.y + 6, 0.56, true);
        setLine(ctx, 1.15);
        drawPoly(ctx, [[kPt.x - 14, kPt.y - 10], [kPt.x - 1, kPt.y - 10], [kPt.x - 1, kPt.y], [kPt.x - 14, kPt.y]], '#F4EFE6', 1.15);
        ctx.fillStyle = '#E88A7E';
        ctx.beginPath();
        ctx.ellipse(kPt.x - 7.5, kPt.y - 11, 4.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (camZoom >= 0.78) {
          drawSteamWisps(ctx, kPt.x - 7.5, kPt.y - 14, 2, 13, seed);
        }
        ctx.restore();
      } else {
        // Ra ban công mặt trước tưới chậu hoa
        const balPt = ptAt(uOffset, 0.86, 2);
        ctx.save();
        drawChibiSpriteSafe(ctx, spriteId, 'idle', balPt.x - 5, balPt.y + 4, 0.55, false);
        setLine(ctx, 1.1);
        // Chậu hoa ban công
        ctx.fillStyle = '#D48C6A';
        ctx.fillRect(balPt.x + 4, balPt.y - 7, 8, 6);
        ctx.strokeRect(balPt.x + 4, balPt.y - 7, 8, 6);
        ctx.fillStyle = STYLE.leafMid;
        ctx.beginPath();
        ctx.arc(balPt.x + 8, balPt.y - 9.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F6B4C4';
        ctx.beginPath();
        ctx.arc(balPt.x + 7, balPt.y - 10.5, 1.5, 0, Math.PI * 2);
        ctx.arc(balPt.x + 9.5, balPt.y - 9.2, 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Bình tưới & giọt nước rơi
        if (camZoom >= 0.8) {
          for (let d = 0; d < 2; d += 1) {
            const t = (clock * 2.4 + d * 0.5) % 1;
            ctx.fillStyle = '#9EDAF0';
            ctx.globalAlpha = 1 - t;
            ctx.beginPath();
            ctx.arc(balPt.x + 6 + d * 3, balPt.y - 18 + t * 9, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    });
  }

  function hookHighriseInteriorArt() {
    const prev = global.HighriseInteriorArt;
    if (prev && prev._livingDetailsWrapped) return;

    const origDrawFloor = typeof prev?.drawFloor === 'function' ? prev.drawFloor.bind(prev) : null;
    global.HighriseInteriorArt = {
      ...(prev || {}),
      _livingDetailsWrapped: true,
      drawFloor: function (ctx, floorCorners, floorData, lightInfo) {
        if (origDrawFloor) {
          origDrawFloor(ctx, floorCorners, floorData, lightInfo);
        } else {
          // Vẽ nền sàn gỗ / gạch sảnh sạch nhẹ khi không có file HighriseInteriorArt riêng
          const c = floorCorners;
          drawPoly(
            ctx,
            [
              [c.top.x, c.top.y],
              [c.right.x, c.right.y],
              [c.bottom.x, c.bottom.y],
              [c.left.x, c.left.y],
            ],
            floorData.isLobby ? '#F5ECDC' : '#E8CAA1',
            0
          );
        }
        drawHighriseUnitLiving(ctx, floorCorners, floorData, lightInfo);
      },
    };
  }

  // ==========================================================================
  // 9. LỚP ÁNH SÁNG ĐÈN CỔ ĐIỂN BAN ĐÊM (POST-ATMOSPHERE)
  // ==========================================================================
  function drawClassicLampGlows(ctx, lightPhase) {
    const strength = Math.max(lightPhase.nightAlpha || 0, (lightPhase.duskAlpha || 0) * 0.5);
    if (strength <= 0.04) return;
    const bounds = getCameraBounds();

    ctx.save();
    ctx.globalAlpha = clamp(strength, 0, 1);
    ctx.globalCompositeOperation = 'screen';

    for (const lamp of STREET_PROPS.classicLamps) {
      const pt = isoToWorld(lamp.gx, lamp.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      const ly = pt.y - 50;
      const g = ctx.createRadialGradient(pt.x, ly, 3, pt.x, ly, 40);
      g.addColorStop(0, 'rgba(255, 232, 152, 0.72)');
      g.addColorStop(0.5, 'rgba(255, 214, 128, 0.24)');
      g.addColorStop(1, 'rgba(255, 214, 128, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pt.x, ly, 40, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 10. ĐĂNG KÝ VÀO TOWNENGINE RENDER PIPELINE
  // ==========================================================================
  let lastTs = 0;
  let registered = false;

  function stepClock() {
    const now = performance.now();
    if (!lastTs) lastTs = now;
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    clock += dt;
    updateObservableAI(dt);
  }

  function collectLivingDetailsDrawables(drawables, lightPhase) {
    stepClock();
    const bounds = getCameraBounds();
    const isLit = (lightPhase.nightAlpha || 0) > 0.15 || (lightPhase.duskAlpha || 0) > 0.4;

    // 1. Nền đường dạo Công Viên
    drawables.push({
      sortKey: -20,
      draw: (c) => drawParkGroundAndDetails(c, bounds),
    });

    // 2. Cây cối tán nhiều chùm có ánh nắng trên ngọn
    for (const t of STREET_PROPS.sunlitTrees) {
      const pt = isoToWorld(t.gx, t.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      const sp = getSunlitTreeSprite(t.v);
      drawables.push({
        sortKey: t.gx + t.gy,
        draw: (c) => stampCachedProp(c, sp, pt.x, pt.y),
      });
    }

    // 3. Bụi hoa nhỏ li ti dọc hàng rào
    for (const b of STREET_PROPS.fenceFlowerBushes) {
      const pt = isoToWorld(b.gx, b.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      const sp = getFenceFlowerBushSprite(b.v);
      drawables.push({
        sortKey: b.gx + b.gy,
        draw: (c) => stampCachedProp(c, sp, pt.x, pt.y),
      });
    }

    // 4. Cột đèn cổ điển
    const lampSp = getClassicLampSprite(isLit);
    for (const l of STREET_PROPS.classicLamps) {
      const pt = isoToWorld(l.gx, l.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      drawables.push({
        sortKey: l.gx + l.gy,
        draw: (c) => stampCachedProp(c, lampSp, pt.x, pt.y),
      });
    }

    // 5. Ghế gỗ có tay vịn & Thùng rác nhỏ
    for (const bn of STREET_PROPS.armrestBenches) {
      const pt = isoToWorld(bn.gx, bn.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      const sp = getArmrestBenchSprite(bn.dir);
      drawables.push({
        sortKey: bn.gx + bn.gy,
        draw: (c) => stampCachedProp(c, sp, pt.x, pt.y),
      });
    }
    const binSp = getTrashBinSprite();
    for (const tb of STREET_PROPS.trashBins) {
      const pt = isoToWorld(tb.gx, tb.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      drawables.push({
        sortKey: tb.gx + tb.gy,
        draw: (c) => stampCachedProp(c, binSp, pt.x, pt.y),
      });
    }

    // 6. Trụ chắn mini đầu vạch sang đường
    const bollardSp = getBollardSprite();
    for (const bl of STREET_PROPS.bollards) {
      const pt = isoToWorld(bl.gx, bl.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      drawables.push({
        sortKey: bl.gx + bl.gy,
        draw: (c) => stampCachedProp(c, bollardSp, pt.x, pt.y),
      });
    }

    // 7. Xe hơi & xe tay ga pastel đỗ gọn bên lề đường
    for (const car of STREET_PROPS.parkedCars) {
      const pt = isoToWorld(car.gx, car.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      const sp = getPastelCarSprite(car.color);
      drawables.push({
        sortKey: car.gx + car.gy + 0.15,
        draw: (c) => stampCachedProp(c, sp, pt.x, pt.y),
      });
    }
    for (const sc of STREET_PROPS.parkedScooters) {
      const pt = isoToWorld(sc.gx, sc.gy);
      if (!inView(pt.x, pt.y, bounds)) continue;
      const sp = getPastelScooterSprite(sc.color);
      drawables.push({
        sortKey: sc.gx + sc.gy + 0.1,
        draw: (c) => stampCachedProp(c, sp, pt.x, pt.y),
      });
    }

    // 8. Chi tiết từng Khu Tiện Ích
    // - Công Viên: Đài phun nước & Xích đu gỗ
    drawables.push({
      sortKey: PARK_ZONE.fountain.gx + PARK_ZONE.fountain.gy,
      draw: (c) => drawAnimatedParkFountain(c, bounds),
    });
    drawables.push({
      sortKey: PARK_ZONE.swing.gx + PARK_ZONE.swing.gy,
      draw: (c) => drawAnimatedParkSwing(c, bounds),
    });

    // - Quán Cà Phê: Bàn tròn + dù sọc + ly cà phê bốc khói
    if (isFacilityUnlocked('cafe')) {
      const cf = getFacilityCoords('cafe');
      drawables.push({
        sortKey: cf.gx + cf.gy,
        draw: (c) => drawAnimatedCafeStation(c, cf.gx, cf.gy, '#E88A7E', bounds, 0.1),
      });
      drawables.push({
        sortKey: cf.gx + 0.72 + cf.gy + 0.25,
        draw: (c) => drawAnimatedCafeStation(c, cf.gx + 0.72, cf.gy + 0.25, '#86B89A', bounds, 0.6),
      });
    }

    // - Quán Ăn: Nồi lẩu / bát mì bốc khói + đèn lồng nhỏ
    if (isFacilityUnlocked('restaurant')) {
      const rs = getFacilityCoords('restaurant');
      drawables.push({
        sortKey: rs.gx + rs.gy,
        draw: (c) => drawAnimatedRestaurantStation(c, rs.gx, rs.gy, bounds, 0.2),
      });
    }

    // - Phòng Gym: Máy chạy bộ & tạ đơn nhìn qua kính
    if (isFacilityUnlocked('gym')) {
      const gm = getFacilityCoords('gym');
      drawables.push({
        sortKey: gm.gx + gm.gy,
        draw: (c) => drawAnimatedGymStation(c, gm.gx, gm.gy, bounds),
      });
    }
    if (isFacilityUnlocked('boulevard_gym')) {
      const bgm = getFacilityCoords('boulevard_gym');
      drawables.push({
        sortKey: bgm.gx + bgm.gy,
        draw: (c) => drawAnimatedGymStation(c, bgm.gx, bgm.gy, bounds),
      });
    }

    // - Tiệm Giặt Sấy: Giỏ quần áo + lồng giặt xoay đều
    if (isFacilityUnlocked('laundry')) {
      const ld = getFacilityCoords('laundry');
      drawables.push({
        sortKey: ld.gx + ld.gy,
        draw: (c) => drawAnimatedLaundryStation(c, ld.gx, ld.gy, bounds),
      });
    }

    // 9. Cư dân Observable AI lui tới sử dụng mọi tiện ích
    for (const actor of observableActors) {
      drawables.push({
        sortKey: actor.gx + actor.gy + 0.12,
        draw: (c) => drawObservableActor(c, actor, bounds),
      });
    }

    // 10. Chi tiết sinh hoạt nội thất bên trong Biệt Thự khi zoom cận cảnh
    const lots = global.BUILDING_CONFIG?.lotTemplates || [];
    for (const lot of lots) {
      if (!global.TownEngine?.isLotBuilt?.(lot)) continue;
      drawables.push({
        sortKey: lot.gx + lot.w * 0.5 + lot.gy + lot.d * 0.5 + 0.25,
        draw: (c) => drawVillaLivingDetails(c, lot, lightPhase, bounds),
      });
    }
  }

  function register() {
    if (registered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerDrawables !== 'function') return false;

    hookHighriseInteriorArt();
    initObservableAI();
    engine.registerDrawables(collectLivingDetailsDrawables);
    if (typeof engine.registerPostAtmosphere === 'function') {
      engine.registerPostAtmosphere(drawClassicLampGlows);
    }
    registered = true;
    return true;
  }

  function bootstrap() {
    if (register()) return;
    let tries = 0;
    const timer = global.setInterval(() => {
      tries += 1;
      if (register() || tries >= 80) {
        global.clearInterval(timer);
      }
    }, 100);
  }

  global.LivingTownDetails = {
    STYLE,
    PARK_ZONE,
    getObservableActors: () => observableActors,
    getCacheSize: () => propCache.size,
    clearCache: () => propCache.clear(),
    isRegistered: () => registered,
    refresh: register,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);
