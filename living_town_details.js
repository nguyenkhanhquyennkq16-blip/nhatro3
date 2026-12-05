/**
 * ============================================================================
 * COZY APARTMENT — LIVING TOWN DETAILS & OBSERVABLE LIFE (living-town-details.js)
 * ============================================================================
 * Phiên bản nâng cấp chuyên sâu — nhẹ mượt 60fps, tương thích 100% với
 * building.js, highrise-render.js, art-facilities-hd.js (window.FacilityHotspots),
 * resident-life.js và sprites.js (window.ChibiSprites).
 *
 * Tính năng nổi bật:
 *  1. Khớp 100% vị trí từng món đồ từ window.FacilityHotspots (có fallback
 *     chuẩn tọa độ nếu chưa nạp art-facilities-hd.js):
 *     - Phòng Gym: chạy bộ nhịp nhàng trên băng chuyền (chân chạy nhanh + giọt
 *       mồ hôi lấp lánh), hoặc đứng trước gương nâng tạ tay lên xuống.
 *     - Quán Ăn & Quán Cà Phê: ngồi hẳn vào ghế trước bàn gỗ, tay nâng tách
 *       cà phê / cầm đũa gắp mì bốc khói; 2 người ngồi chung bàn thỉnh thoảng
 *       hiện bong bóng cười vui / nốt nhạc trò chuyện cùng nhau.
 *     - Công Viên: người lớn tuổi ngồi ghế gỗ uống trà đọc báo hoặc tập dưỡng
 *       sinh nhịp chậm bên đài phun nước; bạn trẻ dắt thú cưng HD đi dạo quanh
 *       bồn hoa.
 *     - Tiệm Giặt Sấy & Siêu Thị: đứng trước lồng máy giặt chờ đồ, hoặc chọn
 *       hàng trước kệ siêu thị rồi xách túi đồ đi bộ theo vỉa hè về tòa nhà.
 *  2. Sinh hoạt chi tiết bên trong Biệt Thự & Chung Cư Cao Tầng:
 *     - Chỉ tương tác với các món đồ đã được người chơi nâng cấp (Lv.1+):
 *       ngủ đắp chăn (thở đều + zZ), ngồi gõ laptop bên bàn học (ánh sáng xanh
 *       dịu lúc tối), nấu ăn trước bếp (chảo/nồi bốc khói nhẹ), ngồi xem TV
 *       trên sofa, ngâm bồn tắm gỗ có bọt xà phòng trắng, hoặc ra ban công cầm
 *       bình tưới chậu hoa.
 *  3. Chạm / bấm vào bất kỳ cư dân nào (ngoài trời hoặc trong căn hộ) để xem
 *     ngay 1 dòng suy nghĩ nhỏ xinh đúng với hoạt động họ đang làm.
 *  4. Tối ưu 60fps: Offscreen Canvas 2x Cache, Viewport Culling, Zoom LOD,
 *     không tạo rác DOM hay cấp phát nặng trong vòng lặp vẽ.
 *
 * Xuất global: window.LivingTownDetails
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. BẢNG MÀU COZY CEL-SHADED & CẤU HÌNH HỆ THỐNG
  // ==========================================================================
  const STYLE = {
    outline: '#523B31',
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
    screenBlue: 'rgba(130, 208, 255, 0.52)',
  };

  const CACHE_SCALE = 2; // Offscreen 2x HiDPI sắc nét khi zoom cận cảnh

  // Trục làn vỉa hè đồng bộ 100% với building.js & resident-life.js
  const LANE = {
    northY: 6.76,
    southY: 9.44,
    westX: 13.08,
    eastX: 15.52,
    boulevardCrosswalks: [22.5, 27.1, 35.3, 44.5],
  };

  // Khu Công Viên Cozy giữa Khu Biệt Thự & Đại Lộ Cao Tầng
  const PARK_ZONE = {
    gx: 20.8,
    gy: 10.5,
    w: 2.35,
    d: 2.45,
    fountain: { gx: 21.95, gy: 11.72 },
    swing: { gx: 22.72, gy: 10.88 },
    benchA: { gx: 21.18, gy: 10.82 },
    benchB: { gx: 21.95, gy: 12.68 },
    flowerLoopCenter: { gx: 21.95, gy: 11.72 },
    entry: { gx: 21.95, gy: 9.44 },
  };

  // Nhóm khóa nội thất tương ứng từng hành động trong căn hộ (kiểm tra Lv.1+)
  const INTERIOR_FURN_KEYS = {
    sleep: ['bed', 'bedroom', 'mattress'],
    laptop: ['desk', 'table', 'computer', 'laptop', 'study', 'workdesk', 'lamp'],
    cook: ['kitchen', 'stove', 'cooker', 'counter', 'fridge'],
    tv: ['tv', 'sofa', 'couch', 'rug', 'living', 'entertainment'],
    bath: ['bath', 'bathtub', 'tub', 'bathroom', 'spa', 'shower'],
    balcony: ['plant', 'balcony', 'flower', 'garden', 'pot', 'bonsai'],
  };

  // Câu suy nghĩ nhỏ xinh khi bấm vào từng cư dân
  const THOUGHTS = {
    walk: [
      'Vỉa hè khu mình rợp bóng cây, đi dạo thật dễ chịu!',
      'Hôm nay trời đẹp quá, ra ngoài hít thở chút khí trời~',
      'Tranh thủ đi bộ vài vòng cho khỏe khoắn nào!',
    ],
    gym_treadmill: [
      'Chạy 20 phút ở phòng Gym thấy tỉnh táo hẳn!',
      'Băng chuyền chạy êm quá, thêm 5 phút nữa nào!',
      'Chạy bộ xong lát nữa thưởng cho mình ly nước ép mát lạnh~',
    ],
    gym_weights: [
      'Nâng tạ trước gương thấy tay săn chắc hơn hẳn rồi!',
      'Một, hai, ba... giữ nhịp thở thật đều nào!',
      'Tập tạ đều đặn mỗi ngày, tinh thần phơi phới!',
    ],
    cafe_sit: [
      'Tách cà phê nóng thơm lừng, ngồi đây chill quá~',
      'Mùi cà phê rang mới thật sự làm dịu cả buổi chiều!',
      'Nhâm nhi ngụm cà phê ấm, ngắm phố phường thật yên bình.',
    ],
    cafe_chat: [
      'Ngồi nói chuyện cùng hàng xóm ở quán cà phê vui quá!',
      'Haha, câu chuyện hôm nay nghe cuốn thật sự luôn!',
      'Có bạn cùng uống cà phê thấy tách nào cũng ngon hơn~',
    ],
    restaurant_sit: [
      'Bát mì nóng dưới quán ngon quá...',
      'Nước dùng ngọt thanh, gắp đũa mì nóng hổi thật đã!',
      'Quán ăn ngay dưới khu mình tiện mà ngon số một!',
    ],
    restaurant_chat: [
      'Ăn mì nóng cùng nhau vui rộn ràng cả góc quán!',
      'Bát mì hôm nay ngon quá, bữa sau tụi mình lại ghé nhé!',
      'Vừa ăn vừa cười nói thế này thấy ấm áp ghê~',
    ],
    park_tea_news: [
      'Ngồi ghế công viên nhâm nhi trà đọc báo thật yên bình.',
      'Tin tức hôm nay toàn chuyện vui, trà lại thơm nữa!',
      'Gió công viên mát rượi, ngồi đây đọc báo cả sáng cũng thích.',
    ],
    park_taichi: [
      'Tập dưỡng sinh bên đài phun nước thấy người nhẹ hẳn~',
      'Hít vào thật sâu, thở ra thật chậm... thật thư thái!',
      'Tiếng nước phun róc rách nghe tập dưỡng sinh êm tai quá.',
    ],
    park_pet_walk: [
      'Dắt bé cưng đi dạo quanh bồn hoa là vui nhất!',
      'Nhìn bé chạy lon ton bên khóm hoa đáng yêu chưa kìa~',
      'Bé nhà mình thích ra công viên hóng gió lắm luôn!',
    ],
    laundry_wait: [
      'Đứng chờ lồng giặt xoay xong là có đồ thơm phức rồi.',
      'Tiệm giặt sấy gần nhà tiện ghê, quần áo lúc nào cũng mềm mịn!',
      'Ngắm bọt xà phòng xoay tròn trong lồng giặt mà thấy thư giãn~',
    ],
    market_shop: [
      'Rau củ trên kệ siêu thị hôm nay tươi ngon quá!',
      'Chọn thêm ít trái cây và bánh mì cho bữa tối nào~',
      'Kệ siêu thị đầy ắp đồ ngon, chọn món nào cũng thích!',
    ],
    market_carry_home: [
      'Xách túi đồ tươi ngon về nhà nấu bữa tối thịnh soạn thôi!',
      'Mua đủ nguyên liệu rồi, mau mang về cất vào bếp nào~',
      'Túi đồ nặng tay nhưng toàn món ngon, đi bộ về mà vui ghê!',
    ],
    sleep: [
      'Chiếc giường êm quá... ngủ thêm chút nữa thôi~',
      'Đắp chăn ấm ngủ một giấc thật sâu, mai lại tràn đầy năng lượng!',
      'Phòng yên tĩnh quá, giấc ngủ trưa này thật tuyệt vời...',
    ],
    laptop: [
      'Gõ nốt vài dòng trên laptop là hoàn thành xong việc rồi!',
      'Góc bàn học ấm cúng thế này làm việc tập trung hẳn lên!',
      'Ánh sáng màn hình dịu mắt quá, tranh thủ học thêm chút nữa~',
    ],
    cook: [
      'Nấu món nóng hổi cho thơm lừng cả căn hộ nào!',
      'Mùi đồ ăn trong chảo bay lên hấp dẫn quá đi mất~',
      'Tự tay vào bếp nấu bữa ăn ấm cúng là thích nhất!',
    ],
    tv: [
      'Ngồi sofa xem bộ phim yêu thích thật thư giãn!',
      'Tập phim hôm nay hay quá, không rời mắt được luôn~',
      'Tan làm về ngả lưng trên sofa xem TV là sướng nhất!',
    ],
    bath: [
      'Ngâm bồn tắm gỗ đầy bọt xà phòng, tan biến hết mệt mỏi~',
      'Nước ấm và mùi gỗ thoang thoảng dễ chịu quá đi!',
      'Tắm bọt ấm thế này tối nay chắc chắn ngủ ngon lắm đây~',
    ],
    balcony: [
      'Tưới thêm chút nước để chậu hoa ban công nở rực rỡ nào!',
      'Hôm nay hoa ban công ra thêm nụ mới xinh quá~',
      'Đứng ngoài ban công tưới cây hóng gió thật khoan khoái!',
    ],
    idle_home: [
      'Căn hộ của mình ấm cúng quá, ở nhà lúc nào cũng vui!',
      'Để xem hôm nay nên trang trí thêm góc nào trong phòng nhỉ~',
    ],
  };

  // ==========================================================================
  // 2. TIỆN ÍCH TOẠ ĐỘ ISOMETRIC, CAMERA & VẼ CƠ BẢN
  // ==========================================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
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

  function worldToIso(wx, wy) {
    if (global.TownEngine && typeof global.TownEngine.worldToIso === 'function') {
      return global.TownEngine.worldToIso(wx, wy);
    }
    const iso = global.BUILDING_CONFIG?.iso;
    const hw = (Number(iso?.tileW) || 92) * 0.5;
    const hh = (Number(iso?.tileH) || 46) * 0.5;
    const gx = (wx / hw + wy / hh) * 0.5;
    const gy = (wy / hh - wx / hw) * 0.5;
    return { gx, gy };
  }

  function getCameraBounds() {
    const cam = global.TownEngine?.camera;
    const vw = global.innerWidth || 1280;
    const vh = global.innerHeight || 720;
    if (!cam) {
      return { minX: -2500, maxX: 4500, minY: -1500, maxY: 2500, zoom: 1 };
    }
    const z = Math.max(0.4, cam.zoom || 1);
    const padX = 220 / z;
    const padY = 220 / z;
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

  function drawRoundRectPath(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rr = Array.isArray(r) ? r[0] : r;
    const rad = Math.min(rr, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // ==========================================================================
  // 3. BỘ CACHE SPRITE OFFSCREEN 2X HD (ZERO-FPS-DROP)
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

  // --- 3.1 Cây tán nhiều chùm có ánh nắng trên ngọn ---
  function getSunlitTreeSprite(variant = 0) {
    return getCachedProp(`sunTree_${variant}`, 76, 92, 38, 76, (g) => {
      const palettes = [
        { dark: '#4D8948', mid: '#6DB163', light: '#94CE84', sun: '#E5F5AD' },
        { dark: '#548E57', mid: '#78BC74', light: '#A0D796', sun: '#EDF8BE' },
        { dark: '#D9859A', mid: '#F2A9BA', light: '#FACAD5', sun: '#FFF0F3' },
      ];
      const pal = palettes[variant % palettes.length];

      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(2, 3, 21, 9.5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      g.fillStyle = '#9C7358';
      drawRoundRectPath(g, -4.5, -28, 9, 30, 3.5);
      g.fill();
      g.stroke();
      g.fillStyle = '#B5896B';
      g.fillRect(-2.5, -25, 2.5, 24);

      g.fillStyle = pal.dark;
      for (const [cx, cy, r] of [[-14, -31, 12], [14, -30, 11.5], [-6, -24, 11], [7, -24, 10.5]]) {
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = pal.mid;
      for (const [cx, cy, r] of [[-11, -40, 12.5], [11, -39, 12], [0, -34, 13.5], [0, -48, 13]]) {
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      g.fillStyle = pal.light;
      for (const [cx, cy, r] of [[-8, -44, 8.5], [8, -42, 7.5], [-1, -51, 9.5]]) {
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = pal.sun;
      for (const [cx, cy, rx, ry] of [[-4, -55, 6.2, 3.6], [5.5, -49, 4.2, 2.6], [-12, -45, 3.8, 2.4]]) {
        g.beginPath();
        g.ellipse(cx, cy, rx, ry, -0.25, 0, Math.PI * 2);
        g.fill();
      }
    });
  }

  // --- 3.2 Bụi hoa nhỏ li ti dọc hàng rào & bồn hoa ---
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

      for (const [bx, by, ci] of [[-7, -4.5, 0], [-2.5, -8.5, 1], [3.5, -7.2, 2], [7.2, -3.5, 0], [0.5, -3.2, 1]]) {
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
      g.fillStyle = '#6B7280';
      drawRoundRectPath(g, -5, -8, 10, 8, 2.5);
      g.fill();
      g.stroke();

      g.fillStyle = '#5C6473';
      drawRoundRectPath(g, -2.1, -47, 4.2, 40, 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#8992A3';
      g.beginPath();
      g.ellipse(0, -45, 4.5, 2, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      drawPoly(g, [[-5.5, -54], [5.5, -54], [4.2, -46], [-4.2, -46]], lit ? '#FFE68C' : '#F4F2E9', 1.3);
      drawPoly(g, [[0, -61], [7, -54], [-7, -54]], '#5C6473', 1.35);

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

      setLine(g, 2.2, '#5E6470');
      g.beginPath();
      g.moveTo(-14, -4); g.lineTo(-14, 3);
      g.moveTo(12, 4); g.lineTo(12, 10);
      g.moveTo(-8, -11); g.lineTo(-8, -3);
      g.moveTo(16, -2); g.lineTo(16, 4);
      g.stroke();

      drawPoly(g, [[-16, -18], [12, -4], [12, -9], [-16, -23]], STYLE.woodTop, STYLE.lineW);
      drawPoly(g, [[-16, -12], [12, 2], [12, -2], [-16, -16]], STYLE.woodMid, STYLE.lineW);
      drawPoly(g, [[-18, -9], [10, 5], [17, 1.5], [-11, -12.5]], STYLE.woodTop, STYLE.lineW);
      drawPoly(g, [[-18, -9], [10, 5], [10, 8], [-18, -6]], STYLE.woodDark, 1.2);

      setLine(g, 1.7, '#585F6B');
      g.beginPath();
      g.moveTo(-16, -18); g.quadraticCurveTo(-21, -14, -18, -7);
      g.moveTo(12, -4); g.quadraticCurveTo(18, -1, 16, 5);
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
      g.fillStyle = '#9BC29A';
      drawRoundRectPath(g, -6, -15, 12, 16, [2, 2, 4, 4]);
      g.fill();
      g.stroke();

      g.fillStyle = '#FFF7EA';
      g.beginPath();
      g.arc(0, -15, 6.2, Math.PI, 0);
      g.closePath();
      g.fill();
      g.stroke();

      g.fillStyle = '#5A4A42';
      drawRoundRectPath(g, -3.2, -13, 6.4, 2.6, 1.2);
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
      drawRoundRectPath(g, -2.6, -12, 5.2, 13, [2.6, 2.6, 1.5, 1.5]);
      g.fill();
      g.stroke();

      g.fillStyle = '#E88A7E';
      g.fillRect(-2.1, -9.2, 4.2, 2.6);
    });
  }

  // --- 3.7 Xe hơi pastel mini đỗ gọn bên lề ---
  function getPastelCarSprite(colorKey = 'mint') {
    return getCachedProp(`pastelCar_${colorKey}`, 92, 64, 46, 40, (g) => {
      const schemes = {
        mint: { top: '#CBEBD4', left: '#A4D8B6', right: '#85BC98' },
        sky: { top: '#CCE5F6', left: '#A4CDE8', right: '#83B0CF' },
        butter: { top: '#FBF0BC', left: '#F1DC8B', right: '#D9C068' },
        peach: { top: '#FBD9CE', left: '#F1B9A8', right: '#D99B89' },
      };
      const sc = schemes[colorKey] || schemes.mint;

      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.moveTo(-28, -2); g.lineTo(6, -19); g.lineTo(31, -6); g.lineTo(-3, 11);
      g.closePath();
      g.fill();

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

      drawPoly(g, [[-26, -6], [10, 12], [10, 2], [-26, -16]], sc.left, STYLE.lineW);
      drawPoly(g, [[10, 12], [26, 4], [26, -6], [10, 2]], sc.right, STYLE.lineW);
      drawPoly(g, [[-26, -16], [-10, -24], [26, -6], [10, 2]], sc.top, STYLE.lineW);

      drawPoly(g, [[-16, -15], [4, -5], [14, -10], [-6, -20]], sc.top, STYLE.lineW);
      drawPoly(g, [[-16, -15], [4, -5], [4, -14], [-13, -22]], sc.left, STYLE.lineW);
      drawPoly(g, [[4, -5], [14, -10], [11, -18], [4, -14]], sc.right, STYLE.lineW);
      drawPoly(g, [[-13, -22], [-3, -27], [11, -18], [4, -14]], '#FFFDF9', STYLE.lineW);

      drawPoly(g, [[-12, -14.5], [2, -7.5], [2, -13], [-10, -19.5]], '#D6EFFA', 1.1);
      drawPoly(g, [[5.5, -7], [12, -10.5], [10, -16], [5.5, -13.5]], '#BCE0F2', 1.1);

      g.fillStyle = '#FFF5C2';
      setLine(g, 1.1);
      g.beginPath();
      g.arc(15, 3, 2.4, 0, Math.PI * 2);
      g.arc(22.5, -0.8, 2.2, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.8 Xe tay ga pastel ---
  function getPastelScooterSprite(colorKey = 'peach') {
    return getCachedProp(`scooter_${colorKey}`, 44, 38, 22, 26, (g) => {
      const col = colorKey === 'lavender' ? '#D6C6EE' : (colorKey === 'mint' ? '#B4DFC1' : '#F6C2B3');
      const shade = colorKey === 'lavender' ? '#B9A5D9' : (colorKey === 'mint' ? '#8EC19E' : '#DD9E8C');

      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(0, 2, 13, 5, 0.35, 0, Math.PI * 2);
      g.fill();

      setLine(g, 1.3);
      g.fillStyle = '#534946';
      g.beginPath();
      g.arc(-8, -2, 4, 0, Math.PI * 2);
      g.arc(9, 4, 4, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = col;
      g.beginPath();
      g.ellipse(-6, -8, 7.5, 5, 0.35, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      drawPoly(g, [[-3, -5], [8, 0.5], [11, -12], [5, -14], [3, -4]], shade, 1.3);

      g.fillStyle = '#A67A5B';
      g.beginPath();
      g.ellipse(-6, -12.5, 5.8, 2.5, 0.35, 0, Math.PI * 2);
      g.fill();
      g.stroke();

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
      for (const [gx, gy] of [[-17, -1], [17, -1]]) {
        g.fillStyle = '#9C7A60';
        g.fillRect(gx - 1.5, gy - 6, 3, 7);
        g.fillStyle = '#E5BE93';
        g.beginPath();
        g.ellipse(gx, gy - 7, 6.2, 3.2, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }

      g.fillStyle = '#7E746D';
      g.fillRect(-1.8, -15, 3.6, 16);
      g.fillStyle = '#FFFDF9';
      g.beginPath();
      g.ellipse(0, -16, 13.5, 6.8, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      for (const [cx, cy] of [[-5, -17.5], [5.5, -16.2]]) {
        g.fillStyle = '#FFFDF9';
        drawRoundRectPath(g, cx - 2.3, cy - 4, 4.6, 4.5, 1.2);
        g.fill();
        g.stroke();
        g.fillStyle = '#7A4E34';
        g.beginPath();
        g.ellipse(cx, cy - 3.8, 2, 1, 0, 0, Math.PI * 2);
        g.fill();
      }

      g.fillStyle = '#A67A5B';
      g.fillRect(-1.5, -45, 3, 28);

      const uY = -44;
      const uR = 25;
      g.fillStyle = '#FFFDF9';
      g.beginPath();
      g.ellipse(0, uY, uR, 12, 0, Math.PI, 0);
      g.lineTo(uR, uY + 3);
      g.ellipse(0, uY + 3, uR, 8, 0, 0, Math.PI, true);
      g.closePath();
      g.fill();

      g.fillStyle = stripeCol;
      for (const [x1, x2] of [[-uR, -14], [-5, 6], [15, uR]]) {
        g.beginPath();
        g.moveTo(0, uY - 12); g.lineTo(x1, uY + 1); g.lineTo(x2, uY + 1);
        g.closePath();
        g.fill();
      }

      g.beginPath();
      g.moveTo(-uR, uY + 1);
      g.quadraticCurveTo(0, uY - 24, uR, uY + 1);
      g.quadraticCurveTo(0, uY + 8, -uR, uY + 1);
      g.stroke();

      g.fillStyle = '#E5BE93';
      g.beginPath();
      g.arc(0, uY - 12.5, 2.3, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    });
  }

  // --- 3.10 Bàn Quán Ăn có nồi lẩu / bát mì + đèn lồng ---
  function getRestaurantHotpotTableSprite() {
    return getCachedProp('restHotpot', 72, 64, 36, 48, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(1, 3, 22, 9.5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      for (const [sx, sy] of [[-19, -1], [19, -1]]) {
        g.fillStyle = '#B8895E';
        g.fillRect(sx - 2.5, sy - 6, 5, 7);
        g.fillStyle = '#E5BE93';
        g.beginPath();
        g.ellipse(sx, sy - 6.5, 6, 3, 0, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }

      drawPoly(g, [[-14, -14], [14, -14], [18, -8], [-18, -8]], '#E5BE93', STYLE.lineW);
      drawPoly(g, [[-18, -8], [18, -8], [18, -4.5], [-18, -4.5]], '#BC8F64', 1.2);
      g.fillStyle = '#9E724A';
      g.fillRect(-13, -4.5, 3, 7);
      g.fillRect(10, -4.5, 3, 7);

      g.fillStyle = '#D96B5E';
      g.beginPath();
      g.ellipse(0, -13.5, 7.5, 4.2, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#F7C97E';
      g.beginPath();
      g.ellipse(0, -14.2, 5.6, 2.8, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#79BC6E';
      g.beginPath();
      g.arc(-2, -14.5, 1.4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#FFFDF9';
      g.beginPath();
      g.arc(2.2, -14, 1.3, 0, Math.PI * 2);
      g.fill();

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

      g.strokeStyle = '#8C6244';
      g.lineWidth = 2.0;
      g.beginPath();
      g.moveTo(-22, 1); g.lineTo(-22, -38); g.lineTo(-10, -38);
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

  // --- 3.11 Đài phun nước Công Viên ---
  function getParkFountainSprite() {
    return getCachedProp('parkFountain', 94, 68, 47, 46, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(2, 4, 38, 17, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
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

      g.fillStyle = STYLE.waterBase;
      g.beginPath();
      g.ellipse(0, -5, 29, 12.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#EAE6DC';
      drawRoundRectPath(g, -5, -24, 10, 19, 3);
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

      g.fillStyle = '#EAE6DC';
      drawRoundRectPath(g, -3, -33, 6, 9, 2.5);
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
      g.beginPath();
      g.moveTo(-22, 2); g.lineTo(-14, -40); g.lineTo(-7, -2);
      g.moveTo(10, 4); g.lineTo(16, -38); g.lineTo(23, 0);
      g.stroke();

      setLine(g, 3.4, '#A87B55');
      g.beginPath();
      g.moveTo(-16, -40); g.lineTo(18, -38);
      g.stroke();

      setLine(g, 1.2, STYLE.outline);
      g.beginPath();
      g.moveTo(-16, -41.5); g.lineTo(18, -39.5);
      g.stroke();
    });
  }

  // --- 3.13 Tiệm Giặt Sấy: Máy giặt + Giỏ quần áo ---
  function getLaundrySetSprite() {
    return getCachedProp('laundrySet', 72, 54, 36, 40, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(0, 3, 26, 9, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      for (const ox of [-14, 8]) {
        g.fillStyle = '#FFFDF9';
        drawRoundRectPath(g, ox - 9, -25, 18, 25, 3.5);
        g.fill();
        g.stroke();
        g.fillStyle = '#CBE7F2';
        g.fillRect(ox - 7.5, -23.5, 15, 4.5);
        g.fillStyle = '#E88A7E';
        g.beginPath();
        g.arc(ox + 4.5, -21.2, 1.4, 0, Math.PI * 2);
        g.fill();
      }

      g.fillStyle = '#DFB68A';
      drawRoundRectPath(g, 21, -12, 13, 12, [2, 2, 4, 4]);
      g.fill();
      g.stroke();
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

  // --- 3.14 Khu Gym: Máy chạy bộ + Gương đứng + Giá tạ đơn ---
  function getGymShowcaseSprite() {
    return getCachedProp('gymShowcase', 92, 64, 46, 46, (g) => {
      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(0, 3, 34, 11, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      drawPoly(g, [[-34, -3], [32, -3], [36, 5], [-30, 5]], '#D6E8F2', 1.1);

      // Gương đứng lớn ở góc phải cho người nâng tạ
      drawPoly(g, [[8, -36], [30, -32], [30, -5], [8, -9]], '#E9F6FC', 1.4);
      g.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(13, -31); g.lineTo(19, -20);
      g.moveTo(19, -29); g.lineTo(25, -18);
      g.stroke();

      // Máy chạy bộ (treadmill) bên trái
      drawPoly(g, [[-28, -5], [-6, -5], [-2, 2], [-24, 2]], '#5C6473', STYLE.lineW);
      drawPoly(g, [[-25, -4], [-8, -4], [-5, 1], [-22, 1]], '#7B8494', 0);
      setLine(g, 2.2, '#6A7385');
      g.beginPath();
      g.moveTo(-6, -4); g.lineTo(-3, -23);
      g.moveTo(-14, -4); g.lineTo(-11, -22);
      g.stroke();
      drawPoly(g, [[-13, -25], [-1, -25], [0, -19], [-12, -19]], '#A5C7E0', 1.2);

      // Giá tạ đơn (dumbbell rack) sát gương
      drawPoly(g, [[12, -13], [28, -13], [29, -2], [11, -2]], '#E5E8EE', 1.2);
      for (const dy of [-10, -5.5]) {
        for (const dx of [16, 23]) {
          g.fillStyle = '#534946';
          g.fillRect(dx - 3, dy - 1, 6, 2);
          g.beginPath();
          g.arc(dx - 3, dy, 2.0, 0, Math.PI * 2);
          g.arc(dx + 3, dy, 2.0, 0, Math.PI * 2);
          g.fill();
        }
      }
    });
  }

  // --- 3.15 Kệ Siêu Thị Cozy (trái cây & hộp thực phẩm pastel) ---
  function getSupermarketShelfSprite() {
    return getCachedProp('marketShelf', 74, 58, 37, 44, (g) => {
      g.fillStyle = STYLE.shadow;
      g.beginPath();
      g.ellipse(0, 3, 27, 9.5, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, STYLE.lineW);
      // Khung kệ gỗ sáng
      g.fillStyle = '#EBD3B1';
      drawRoundRectPath(g, -22, -32, 44, 33, 3.5);
      g.fill();
      g.stroke();

      // Mái bạt sọc xanh mint
      drawPoly(g, [[-24, -32], [24, -32], [26, -26], [-26, -26]], '#9ED3B6', 1.3);
      g.fillStyle = '#FFFDF9';
      for (const sx of [-18, -4, 10]) {
        g.fillRect(sx, -31.5, 6, 5);
      }

      // 2 tầng trưng bày hàng hóa pastel
      g.fillStyle = '#CFA174';
      g.fillRect(-20, -17, 40, 2.5);
      g.fillRect(-20, -6, 40, 2.5);

      const items = [
        [-15, -21, '#F6A59C'], [-9, -21, '#FFE18D'], [-2, -21, '#A4D8B6'], [5, -21, '#B8DDF0'], [13, -21, '#F6B4C4'],
        [-15, -10, '#FFE18D'], [-8, -10, '#F6B4C4'], [0, -10, '#A4D8B6'], [8, -10, '#F6A59C'], [15, -10, '#D7C4F0'],
      ];
      for (const [ix, iy, col] of items) {
        g.fillStyle = col;
        drawRoundRectPath(g, ix - 2.6, iy - 3, 5.2, 5.8, 1.4);
        g.fill();
        g.stroke();
      }
    });
  }

  // --- 3.16 Bồn tắm gỗ Hinoki (nội thất căn hộ) ---
  function getWoodenBathtubSprite() {
    return getCachedProp('woodenTub', 54, 42, 27, 26, (g) => {
      g.fillStyle = STYLE.shadowSoft;
      g.beginPath();
      g.ellipse(0, 4, 21, 9, 0, 0, Math.PI * 2);
      g.fill();

      setLine(g, 1.3);
      // Thân bồn gỗ ấm
      g.fillStyle = '#D9A776';
      g.beginPath();
      g.ellipse(0, -1, 19, 10.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      // Miệng bồn & nước xanh dịu
      g.fillStyle = '#EBC49A';
      g.beginPath();
      g.ellipse(0, -6, 19, 9.5, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = '#CBEFFC';
      g.beginPath();
      g.ellipse(0, -6, 15.2, 7.2, 0, 0, Math.PI * 2);
      g.fill();

      // Vòng đai đồng tinh tế quanh bồn gỗ
      g.strokeStyle = '#9C7352';
      g.lineWidth = 1.4;
      g.beginPath();
      g.ellipse(0, 1, 18.8, 9.5, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    });
  }

  // ==========================================================================
  // 4. DANH SÁCH CẢNH QUAN PHỐ PHƯỜNG SẠCH SẼ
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
      { gx: 21.35, gy: 12.45, v: 1 },
      { gx: 22.65, gy: 11.45, v: 2 },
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
  // 5. TRÌNH ĐỌC & ĐỒNG BỘ HOTSPOT TỪ window.FacilityHotspots
  // ==========================================================================
  function getTownLevel() {
    return global.TOWN_STATE?.level || global.BuildingEngine?.getTownState?.()?.level || 1;
  }

  function isFacilityUnlocked(facId) {
    if (facId === 'park') return true;
    const normalized = facId === 'mart' || facId === 'shop' ? 'supermarket' : facId;
    if (normalized === 'restaurant' || normalized === 'boulevard_gym') {
      if (global.HighriseRender) return true;
    }
    const facs = global.TOWN_MAP_CONFIG?.facilities || [];
    const found = facs.find((item) => item.id === facId || item.id === normalized || item.type === normalized);
    if (found && global.TownMapEngine?.isFacilityUnlocked) {
      return Boolean(global.TownMapEngine.isFacilityUnlocked(found));
    }
    const defaults = { reception: 1, laundry: 2, cafe: 3, supermarket: 4, gym: 5, restaurant: 3, boulevard_gym: 5 };
    return getTownLevel() >= (defaults[normalized] || 1);
  }

  function getFacilityBaseCoords(facId) {
    const facs = global.TOWN_MAP_CONFIG?.facilities || [];
    const found = facs.find((f) => f.id === facId || f.type === facId);
    if (found) {
      const sideX = found.walkwaySide === 'east' ? found.gx + found.w + 0.42 : found.gx - 0.42;
      return {
        gx: sideX,
        gy: found.gy + found.d * 0.52,
        originGx: found.gx,
        originGy: found.gy,
        w: found.w || 2,
        d: found.d || 2,
      };
    }
    if (facId === 'cafe') return { gx: 15.85, gy: 1.85, originGx: 15.4, originGy: 1.3, w: 2, d: 2 };
    if (facId === 'laundry') return { gx: 12.62, gy: 14.15, originGx: 12.1, originGy: 13.6, w: 2, d: 2 };
    if (facId === 'supermarket') return { gx: 12.62, gy: 1.95, originGx: 12.1, originGy: 1.4, w: 2, d: 2 };
    if (facId === 'gym') return { gx: 15.85, gy: 14.15, originGx: 15.4, originGy: 13.6, w: 2, d: 2 };
    if (facId === 'restaurant') return { gx: 27.38, gy: 12.18, originGx: 26.8, originGy: 11.6, w: 2, d: 2 };
    if (facId === 'boulevard_gym') return { gx: 44.78, gy: 12.18, originGx: 44.2, originGy: 11.6, w: 2, d: 2 };
    return { gx: PARK_ZONE.fountain.gx, gy: PARK_ZONE.fountain.gy, originGx: PARK_ZONE.gx, originGy: PARK_ZONE.gy, w: PARK_ZONE.w, d: PARK_ZONE.d };
  }

  function normalizeActivityType(facId, rawType, idx) {
    const t = String(rawType || '').toLowerCase();
    if (facId === 'gym' || facId === 'boulevard_gym') {
      if (t.includes('tread') || t.includes('run') || t.includes('belt')) return 'gym_treadmill';
      if (t.includes('mirror') || t.includes('weight') || t.includes('dumb') || t.includes('lift')) return 'gym_weights';
      return idx % 2 === 0 ? 'gym_treadmill' : 'gym_weights';
    }
    if (facId === 'cafe') return 'cafe_sit';
    if (facId === 'restaurant') return 'restaurant_sit';
    if (facId === 'park') {
      if (t.includes('bench') || t.includes('tea') || t.includes('news') || t.includes('sit')) return 'park_tea_news';
      if (t.includes('tai') || t.includes('fountain') || t.includes('exercise')) return 'park_taichi';
      if (t.includes('pet') || t.includes('flower') || t.includes('walk')) return 'park_pet_walk';
      return idx === 0 ? 'park_tea_news' : idx === 1 ? 'park_taichi' : 'park_pet_walk';
    }
    if (facId === 'laundry') return 'laundry_wait';
    if (facId === 'supermarket' || facId === 'mart' || facId === 'shop') return 'market_shop';
    return 'walk';
  }

  function parseSingleExternalHotspot(facId, raw, keyHint, idx) {
    if (!raw || typeof raw !== 'object') return null;
    const base = getFacilityBaseCoords(facId);
    let gx = null;
    let gy = null;

    if (typeof raw.gx === 'number' && typeof raw.gy === 'number') {
      gx = raw.gx;
      gy = raw.gy;
    } else if (typeof raw.wx === 'number' && typeof raw.wy === 'number') {
      const iso = worldToIso(raw.wx, raw.wy);
      gx = iso.gx;
      gy = iso.gy;
    } else if (typeof raw.x === 'number' && typeof raw.y === 'number') {
      // Nếu giá trị nhỏ (< 65) coi là tọa độ lưới, ngược lại là world px
      if (Math.abs(raw.x) < 65 && Math.abs(raw.y) < 65) {
        gx = raw.x;
        gy = raw.y;
      } else {
        const iso = worldToIso(raw.x, raw.y);
        gx = iso.gx;
        gy = iso.gy;
      }
    } else if (typeof raw.u === 'number' && typeof raw.v === 'number') {
      gx = base.originGx + raw.u * base.w;
      gy = base.originGy + raw.v * base.d;
    } else if (typeof raw.dx === 'number' || typeof raw.dy === 'number') {
      gx = base.gx + (Number(raw.dx) || 0);
      gy = base.gy + (Number(raw.dy) || 0);
    }

    if (gx === null || gy === null || Number.isNaN(gx) || Number.isNaN(gy)) return null;

    const kind = normalizeActivityType(facId, raw.activity || raw.kind || raw.type || raw.role || keyHint, idx);
    const facingLeft =
      typeof raw.facingLeft === 'boolean'
        ? raw.facingLeft
        : raw.facing === 'left' || raw.dir === 'left' || raw.side === 'right';

    return {
      id: raw.id || `${facId}_ext_${idx}`,
      facId,
      kind,
      gx,
      gy,
      offsetPxX: Number(raw.offsetPxX || raw.pxX || 0),
      offsetPxY: Number(raw.offsetPxY || raw.pxY || raw.seatOffsetY || 0),
      facingLeft,
      tableId: raw.tableId || raw.group || (kind === 'cafe_sit' || kind === 'restaurant_sit' ? `${facId}_tbl_${Math.floor(idx / 2)}` : null),
      fromExternal: true,
    };
  }

  function readExternalHotspotsFor(facId) {
    const src = global.FacilityHotspots;
    if (!src) return [];

    const aliases =
      facId === 'supermarket'
        ? ['supermarket', 'mart', 'miniMart', 'grocery', 'shop']
        : facId === 'restaurant'
        ? ['restaurant', 'diner', 'noodle', 'food', 'bistro']
        : facId === 'boulevard_gym'
        ? ['boulevard_gym', 'gym2', 'gymBoulevard']
        : [facId];

    let rawEntry = null;
    if (typeof src.get === 'function') {
      for (const key of aliases) {
        const res = src.get(key);
        if (res) { rawEntry = res; break; }
      }
    } else if (typeof src.getHotspots === 'function') {
      for (const key of aliases) {
        const res = src.getHotspots(key);
        if (res) { rawEntry = res; break; }
      }
    } else if (Array.isArray(src)) {
      rawEntry = src.filter((item) => aliases.includes(item.facilityId || item.facility || item.facId));
    } else if (typeof src === 'object') {
      for (const key of aliases) {
        if (src[key]) { rawEntry = src[key]; break; }
      }
    }

    if (!rawEntry) return [];

    const list = [];
    if (Array.isArray(rawEntry)) {
      rawEntry.forEach((item, idx) => {
        const parsed = parseSingleExternalHotspot(facId, item, item?.id || item?.name, idx);
        if (parsed) list.push(parsed);
      });
    } else if (typeof rawEntry === 'object') {
      const innerArr = rawEntry.slots || rawEntry.spots || rawEntry.hotspots || rawEntry.anchors || rawEntry.items;
      if (Array.isArray(innerArr)) {
        innerArr.forEach((item, idx) => {
          const parsed = parseSingleExternalHotspot(facId, item, item?.id || item?.name, idx);
          if (parsed) list.push(parsed);
        });
      } else {
        let idx = 0;
        for (const [k, val] of Object.entries(rawEntry)) {
          if (Array.isArray(val)) {
            val.forEach((sub) => {
              const parsed = parseSingleExternalHotspot(facId, sub, k, idx);
              if (parsed) { list.push(parsed); idx += 1; }
            });
          } else if (val && typeof val === 'object') {
            const parsed = parseSingleExternalHotspot(facId, val, k, idx);
            if (parsed) { list.push(parsed); idx += 1; }
          }
        }
      }
    }
    return list;
  }

  function hasExternalHotspots(facId) {
    return readExternalHotspotsFor(facId).length > 0;
  }

  function getFallbackHotspotsFor(facId) {
    if (facId === 'gym' || facId === 'boulevard_gym') {
      const g = getFacilityBaseCoords(facId);
      return [
        // Đứng khớp ngay trên băng chuyền máy chạy bộ (bên trái prop gym)
        { id: `${facId}_treadmill`, facId, kind: 'gym_treadmill', gx: g.gx, gy: g.gy, offsetPxX: -14, offsetPxY: -4, facingLeft: false, tableId: null, fromExternal: false },
        // Đứng trước gương & giá tạ đơn (bên phải prop gym)
        { id: `${facId}_weights`, facId, kind: 'gym_weights', gx: g.gx, gy: g.gy, offsetPxX: 16, offsetPxY: 2, facingLeft: false, tableId: null, fromExternal: false },
      ];
    }
    if (facId === 'cafe') {
      const cf = getFacilityBaseCoords('cafe');
      return [
        // 2 ghế đối diện bàn cà phê 1
        { id: 'cafe_t1_l', facId, kind: 'cafe_sit', gx: cf.gx, gy: cf.gy, offsetPxX: -17, offsetPxY: -3, facingLeft: false, tableId: 'cafe_tbl_1', fromExternal: false },
        { id: 'cafe_t1_r', facId, kind: 'cafe_sit', gx: cf.gx, gy: cf.gy, offsetPxX: 17, offsetPxY: -3, facingLeft: true, tableId: 'cafe_tbl_1', fromExternal: false },
        // 2 ghế đối diện bàn cà phê 2
        { id: 'cafe_t2_l', facId, kind: 'cafe_sit', gx: cf.gx + 0.72, gy: cf.gy + 0.25, offsetPxX: -17, offsetPxY: -3, facingLeft: false, tableId: 'cafe_tbl_2', fromExternal: false },
        { id: 'cafe_t2_r', facId, kind: 'cafe_sit', gx: cf.gx + 0.72, gy: cf.gy + 0.25, offsetPxX: 17, offsetPxY: -3, facingLeft: true, tableId: 'cafe_tbl_2', fromExternal: false },
      ];
    }
    if (facId === 'restaurant') {
      const rs = getFacilityBaseCoords('restaurant');
      return [
        { id: 'rest_t1_l', facId, kind: 'restaurant_sit', gx: rs.gx, gy: rs.gy, offsetPxX: -19, offsetPxY: -3, facingLeft: false, tableId: 'rest_tbl_1', fromExternal: false },
        { id: 'rest_t1_r', facId, kind: 'restaurant_sit', gx: rs.gx, gy: rs.gy, offsetPxX: 19, offsetPxY: -3, facingLeft: true, tableId: 'rest_tbl_1', fromExternal: false },
      ];
    }
    if (facId === 'park') {
      return [
        { id: 'park_bench_a', facId, kind: 'park_tea_news', gx: PARK_ZONE.benchA.gx, gy: PARK_ZONE.benchA.gy, offsetPxX: -2, offsetPxY: -4, facingLeft: false, tableId: null, fromExternal: false },
        { id: 'park_bench_b', facId, kind: 'park_tea_news', gx: PARK_ZONE.benchB.gx, gy: PARK_ZONE.benchB.gy, offsetPxX: -2, offsetPxY: -4, facingLeft: true, tableId: null, fromExternal: false },
        { id: 'park_taichi_1', facId, kind: 'park_taichi', gx: PARK_ZONE.fountain.gx - 0.85, gy: PARK_ZONE.fountain.gy + 0.35, offsetPxX: 0, offsetPxY: 0, facingLeft: false, tableId: null, fromExternal: false },
        { id: 'park_pet_1', facId, kind: 'park_pet_walk', gx: PARK_ZONE.flowerLoopCenter.gx + 0.85, gy: PARK_ZONE.flowerLoopCenter.gy + 0.1, offsetPxX: 0, offsetPxY: 0, facingLeft: false, tableId: null, fromExternal: false },
      ];
    }
    if (facId === 'laundry') {
      const ld = getFacilityBaseCoords('laundry');
      return [
        { id: 'laundry_drum_1', facId, kind: 'laundry_wait', gx: ld.gx, gy: ld.gy + 0.28, offsetPxX: -12, offsetPxY: 6, facingLeft: false, tableId: null, fromExternal: false },
        { id: 'laundry_drum_2', facId, kind: 'laundry_wait', gx: ld.gx, gy: ld.gy + 0.28, offsetPxX: 10, offsetPxY: 6, facingLeft: true, tableId: null, fromExternal: false },
      ];
    }
    if (facId === 'supermarket') {
      const mk = getFacilityBaseCoords('supermarket');
      return [
        { id: 'market_shelf_1', facId, kind: 'market_shop', gx: mk.gx, gy: mk.gy + 0.26, offsetPxX: -8, offsetPxY: 6, facingLeft: false, tableId: null, fromExternal: false },
        { id: 'market_shelf_2', facId, kind: 'market_shop', gx: mk.gx, gy: mk.gy + 0.26, offsetPxX: 10, offsetPxY: 6, facingLeft: true, tableId: null, fromExternal: false },
      ];
    }
    return [];
  }

  function getResolvedHotspotsFor(facId) {
    const ext = readExternalHotspotsFor(facId);
    if (ext.length > 0) return ext;
    return getFallbackHotspotsFor(facId);
  }

  function getAllActiveHotspots() {
    const facIds = ['gym', 'boulevard_gym', 'cafe', 'restaurant', 'park', 'laundry', 'supermarket'];
    const all = [];
    for (const fid of facIds) {
      if (!isFacilityUnlocked(fid)) continue;
      const list = getResolvedHotspotsFor(fid);
      for (const s of list) all.push(s);
    }
    return all;
  }

  // Tìm cửa tòa nhà / biệt thự gần nhất để cư dân mua siêu thị xách túi đi về
  function pickResidentialReturnDoor() {
    const candidates = [];
    const lots = global.BUILDING_CONFIG?.lotTemplates || [];
    for (const lot of lots) {
      if (global.TownEngine?.isLotBuilt?.(lot)) {
        const doorGy = lot.gy < 8 ? LANE.northY - 0.35 : LANE.southY + 0.35;
        candidates.push({ gx: lot.gx + (lot.w || 3) * 0.5, gy: doorGy });
      }
    }
    if (!candidates.length) {
      candidates.push(
        { gx: 5.5, gy: LANE.northY - 0.35 },
        { gx: 9.2, gy: LANE.southY + 0.35 },
        { gx: 24.5, gy: LANE.northY - 0.35 }
      );
    }
    return pickRandom(candidates);
  }

  // ==========================================================================
  // 6. HIỆU ỨNG ĐỘNG NHẸ CHO TỪNG TIỆN ÍCH (KHÓI, NƯỚC, BỌT, XÍCH ĐU)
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

  function drawSoapBubbles(ctx, x, y, count = 3, spread = 12, phase = 0) {
    ctx.save();
    for (let i = 0; i < count; i += 1) {
      const t = (clock * 0.85 + phase + i * 0.33) % 1;
      const bx = x + Math.sin(clock * 2.2 + i * 2.1 + phase) * (spread * 0.5) + (i - 1) * 4;
      const by = y - t * 18;
      const r = 1.6 + (i % 2) * 1.0 + t * 0.8;
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.85;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.strokeStyle = '#A6DCF2';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParkGroundAndDetails(ctx, bounds) {
    const center = isoToWorld(PARK_ZONE.fountain.gx, PARK_ZONE.fountain.gy);
    if (!inView(center.x, center.y, bounds)) return;

    ctx.save();
    ctx.fillStyle = 'rgba(244, 233, 204, 0.78)';
    ctx.strokeStyle = 'rgba(205, 190, 156, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y + 1, 58, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawAnimatedParkFountain(ctx, bounds) {
    const pt = isoToWorld(PARK_ZONE.fountain.gx, PARK_ZONE.fountain.gy);
    if (!inView(pt.x, pt.y, bounds)) return;

    stampCachedProp(ctx, getParkFountainSprite(), pt.x, pt.y);
    if (bounds.zoom < 0.65) return;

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
    const sway = Math.sin(clock * 2.1) * 5.5;
    ctx.save();
    setLine(ctx, 1.3, '#6F584A');
    ctx.beginPath();
    ctx.moveTo(pt.x - 5, pt.y - 39); ctx.lineTo(pt.x - 5 + sway, pt.y - 12);
    ctx.moveTo(pt.x + 7, pt.y - 38.5); ctx.lineTo(pt.x + 7 + sway, pt.y - 11.5);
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

    ctx.save();
    for (let idx = 0; idx < 2; idx += 1) {
      const cx = pt.x + (idx === 0 ? -14 : 8);
      const cy = pt.y - 10;
      const rot = clock * (idx === 0 ? 4.8 : -4.2) + idx;

      setLine(ctx, 1.3);
      ctx.fillStyle = '#D9F1FA';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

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

    if (bounds.zoom >= 0.72) {
      ctx.save();
      ctx.strokeStyle = '#B8C2D1';
      ctx.lineWidth = 1.2;
      const offset = (clock * 18) % 5;
      for (let i = 0; i < 3; i += 1) {
        const x = pt.x - 22 + ((i * 5 + offset) % 15);
        ctx.beginPath();
        ctx.moveTo(x, pt.y - 4);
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

  function drawAnimatedMarketStation(ctx, gx, gy, bounds) {
    const pt = isoToWorld(gx, gy);
    if (!inView(pt.x, pt.y, bounds)) return;
    stampCachedProp(ctx, getSupermarketShelfSprite(), pt.x, pt.y);
  }

  // ==========================================================================
  // 7. OBSERVABLE AI NGOÀI TRỜI — ĐI ĐÚNG LÀN VỈA HÈ & KHỚP TỪNG HOTSPOT
  // ==========================================================================
  const SERVICE_VISITORS_POOL = [
    { spriteId: 'gymCoach',       name: 'HLV Minh',     role: 'gym',         ageGroup: 'young',  pet: null },
    { spriteId: 'developer',      name: 'Tuấn IT',      role: 'gym',         ageGroup: 'young',  pet: null },
    { spriteId: 'milkTeaLady',    name: 'Linh Chi',     role: 'cafe',        ageGroup: 'young',  pet: null },
    { spriteId: 'baker',          name: 'Anh Khoa',     role: 'cafe',        ageGroup: 'young',  pet: null },
    { spriteId: 'foodCritic',     name: 'Chú Hùng',     role: 'restaurant',  ageGroup: 'senior', pet: null },
    { spriteId: 'cozyguy',        name: 'Nam Phong',    role: 'restaurant',  ageGroup: 'young',  pet: null },
    { spriteId: 'grandma',        name: 'Bà Lan',       role: 'park_senior', ageGroup: 'senior', pet: null },
    { spriteId: 'manager',        name: 'Bác Thành',    role: 'park_senior', ageGroup: 'senior', pet: null },
    { spriteId: 'artist',         name: 'Họa sĩ Vy',    role: 'park_pet',    ageGroup: 'young',  pet: 'corgi' },
    { spriteId: 'student',        name: 'Bé Na',        role: 'park_pet',    ageGroup: 'young',  pet: 'tabbyCat' },
    { spriteId: 'officeLady',     name: 'Chị Thảo',     role: 'laundry',     ageGroup: 'young',  pet: null },
    { spriteId: 'lady',           name: 'Tiểu thư Mai', role: 'supermarket', ageGroup: 'young',  pet: null },
  ];

  const observableActors = [];
  let aiInitialized = false;

  // Xây lộ trình đi bộ sạch sẽ: chỉ dọc làn vỉa hè + qua vạch sang đường, không đi xuyên tường
  function buildCleanSidewalkPath(fromGx, fromGy, toGx, toGy) {
    const pts = [];
    const push = (gx, gy) => {
      const prev = pts.length ? pts[pts.length - 1] : { gx: fromGx, gy: fromGy };
      if (Math.hypot(gx - prev.gx, gy - prev.gy) > 0.12) pts.push({ gx, gy });
    };

    const startLaneY = fromGy < 8.1 ? LANE.northY : LANE.southY;
    const endLaneY = toGy < 8.1 ? LANE.northY : LANE.southY;

    // 1. Đi thẳng ra làn vỉa hè gần nhất (không cắt chéo qua nhà)
    if (Math.abs(fromGy - startLaneY) > 0.16) {
      push(fromGx, startLaneY);
    }

    // 2. Nếu cần băng qua đại lộ, đi tới vạch sang đường gần nhất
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

    // 3. Đi dọc vỉa hè tới đúng ngang cửa tiện ích rồi rẽ vuông góc vào món đồ
    push(toGx, endLaneY);
    push(toGx, toGy);
    return pts;
  }

  function isSlotOccupied(slotId, exceptActorId) {
    if (!slotId) return false;
    for (let i = 0; i < observableActors.length; i += 1) {
      const other = observableActors[i];
      if (other.id !== exceptActorId && other.slot && other.slot.id === slotId) {
        return true;
      }
    }
    return false;
  }

  function hasTablePartner(actor) {
    if (!actor.slot || !actor.slot.tableId || actor.state !== 'act') return false;
    for (let i = 0; i < observableActors.length; i += 1) {
      const other = observableActors[i];
      if (
        other.id !== actor.id &&
        other.state === 'act' &&
        other.slot &&
        other.slot.tableId === actor.slot.tableId
      ) {
        return true;
      }
    }
    return false;
  }

  function pickHotspotForActor(actor) {
    const allSlots = getAllActiveHotspots();
    if (!allSlots.length) return null;

    // Ưu tiên chọn chỗ trống khớp vai trò & độ tuổi (người lớn tuổi uống trà/dưỡng sinh, bạn trẻ dắt thú cưng)
    const freeSlots = allSlots.filter((s) => !isSlotOccupied(s.id, actor.id));
    const poolBase = freeSlots.length ? freeSlots : allSlots;

    const preferred = poolBase.filter((s) => {
      if (actor.role === 'gym') return s.kind === 'gym_treadmill' || s.kind === 'gym_weights';
      if (actor.role === 'cafe') return s.kind === 'cafe_sit';
      if (actor.role === 'restaurant') return s.kind === 'restaurant_sit';
      if (actor.role === 'park_senior') return s.kind === 'park_tea_news' || s.kind === 'park_taichi';
      if (actor.role === 'park_pet') return s.kind === 'park_pet_walk';
      if (actor.role === 'laundry') return s.kind === 'laundry_wait';
      if (actor.role === 'supermarket') return s.kind === 'market_shop';
      return true;
    });

    const chosenPool = preferred.length && Math.random() < 0.84 ? preferred : poolBase;
    return pickRandom(chosenPool);
  }

  function initObservableAI() {
    if (aiInitialized) return;
    aiInitialized = true;

    SERVICE_VISITORS_POOL.forEach((cfg, idx) => {
      const actor = {
        id: `obs_${idx}_${cfg.spriteId}`,
        spriteId: cfg.spriteId,
        name: cfg.name,
        role: cfg.role,
        ageGroup: cfg.ageGroup,
        pet: cfg.pet,
        gx: 13.8 + (idx % 6) * 2.1,
        gy: idx % 2 === 0 ? LANE.northY : LANE.southY,
        facingLeft: idx % 2 === 1,
        state: 'walk',
        activity: 'walk',
        slot: null,
        waypoints: [],
        stayTimer: 6 + (idx % 4) * 2,
        strideDist: idx * 0.7,
        phase: idx * 1.13,
        carryingBag: false,
        bagColor: idx % 2 === 0 ? '#E8C59E' : '#F4C6CF',
        petGx: 13.5 + (idx % 6) * 2.1,
        petGy: idx % 2 === 0 ? LANE.northY : LANE.southY,
        clickBounce: 0,
      };
      observableActors.push(actor);
    });

    // Gán mục tiêu ban đầu: phần lớn bắt đầu tại đúng vị trí đồ để người chơi zoom vào thấy ngay sự sống động
    observableActors.forEach((actor, idx) => {
      const slot = pickHotspotForActor(actor);
      if (!slot) return;
      actor.slot = slot;
      if (idx % 3 !== 2) {
        actor.gx = slot.gx;
        actor.gy = slot.gy;
        actor.petGx = slot.gx - 0.34;
        actor.petGy = slot.gy + 0.14;
        actor.state = 'act';
        actor.activity = slot.kind;
        actor.stayTimer = 11 + Math.random() * 8;
        actor.facingLeft = Boolean(slot.facingLeft);
      } else {
        actor.state = 'walk';
        actor.activity = 'walk';
        actor.waypoints = buildCleanSidewalkPath(actor.gx, actor.gy, slot.gx, slot.gy);
      }
    });
  }

  function updateObservableAI(dt) {
    if (!aiInitialized) initObservableAI();

    for (let i = 0; i < observableActors.length; i += 1) {
      const a = observableActors[i];
      if (a.clickBounce > 0) a.clickBounce = Math.max(0, a.clickBounce - dt * 3.5);

      if (a.state === 'walk' && a.waypoints.length > 0) {
        const wp = a.waypoints[0];
        const dx = wp.gx - a.gx;
        const dy = wp.gy - a.gy;
        const dist = Math.hypot(dx, dy);
        const baseSpeed = a.ageGroup === 'senior' ? 1.05 : a.role === 'gym' ? 1.65 : 1.38;
        const step = baseSpeed * dt;

        if (dist <= step + 0.03) {
          a.gx = wp.gx;
          a.gy = wp.gy;
          a.waypoints.shift();
          if (a.waypoints.length === 0) {
            if (a.carryingBag) {
              // Đã xách túi đồ siêu thị về tới tòa nhà -> nghỉ ngắn rồi đi tiếp
              a.carryingBag = false;
              a.state = 'act';
              a.activity = 'walk';
              a.slot = null;
              a.stayTimer = 2.5;
            } else if (a.slot) {
              a.state = 'act';
              a.activity = a.slot.kind;
              a.stayTimer = 11 + Math.random() * 8;
              a.facingLeft = Boolean(a.slot.facingLeft);
            }
          }
        } else {
          const prevW = isoToWorld(a.gx, a.gy);
          a.gx += (dx / dist) * step;
          a.gy += (dy / dist) * step;
          a.strideDist += step;
          const nextW = isoToWorld(a.gx, a.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.04) a.facingLeft = nextW.x < prevW.x;
        }
      } else {
        a.stayTimer -= dt;

        // Dắt thú cưng đi dạo nhịp nhàng quanh bồn hoa công viên
        if (a.activity === 'park_pet_walk' && a.stayTimer > 0) {
          const ang = clock * 0.42 + a.phase;
          const prevW = isoToWorld(a.gx, a.gy);
          a.gx = PARK_ZONE.flowerLoopCenter.gx + Math.cos(ang) * 0.88;
          a.gy = PARK_ZONE.flowerLoopCenter.gy + Math.sin(ang) * 0.68;
          a.strideDist += dt * 1.15;
          const nextW = isoToWorld(a.gx, a.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.02) a.facingLeft = nextW.x < prevW.x;
        }

        if (a.stayTimer <= 0) {
          // Nếu vừa chọn hàng xong ở Siêu Thị -> xách túi đồ đi bộ về tòa nhà!
          if (a.activity === 'market_shop') {
            const homeDoor = pickResidentialReturnDoor();
            a.carryingBag = true;
            a.slot = null;
            a.state = 'walk';
            a.activity = 'market_carry_home';
            a.waypoints = buildCleanSidewalkPath(a.gx, a.gy, homeDoor.gx, homeDoor.gy);
          } else {
            const nextSlot = pickHotspotForActor(a);
            a.slot = nextSlot;
            a.state = 'walk';
            a.activity = 'walk';
            a.carryingBag = false;
            if (nextSlot) {
              a.waypoints = buildCleanSidewalkPath(a.gx, a.gy, nextSlot.gx, nextSlot.gy);
            }
          }
        }
      }

      // Thú cưng bám theo êm ái phía trước/bên cạnh chủ
      if (a.pet) {
        const leadX = a.facingLeft ? -0.34 : 0.34;
        const targetGx = a.gx + leadX;
        const targetGy = a.gy + 0.16;
        a.petGx += (targetGx - a.petGx) * Math.min(1, dt * 4.5);
        a.petGy += (targetGy - a.petGy) * Math.min(1, dt * 4.5);
      }
    }
  }

  // ==========================================================================
  // 8. HÀM VẼ NHÂN VẬT HD & ĐẠO CỤ CẦM TAY CHI TIẾT
  // ==========================================================================
  function drawChibiSpriteSafe(ctx, charId, frame, wx, wy, scale = 0.78, flipX = false, shadow = true) {
    if (!global.ChibiSprites || typeof global.ChibiSprites.getSprite !== 'function') return false;
    let sp = null;
    try {
      sp = global.ChibiSprites.getSprite(charId, frame, { shadow });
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

  function drawTinyIconTag(ctx, x, y, icon, phase = 0, bg = 'rgba(255, 253, 249, 0.94)') {
    const bob = Math.sin(clock * 3.2 + phase) * 2.0;
    ctx.save();
    ctx.fillStyle = bg;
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

  function drawShoppingBagProp(ctx, x, y, bagColor = '#E8C59E', sway = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway * 0.18);
    setLine(ctx, 1.15);
    // Bánh mì & rau xanh ló ra miệng túi
    ctx.fillStyle = '#E5B06E';
    ctx.beginPath();
    ctx.ellipse(-2.5, -6, 2.2, 4.2, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#85C479';
    ctx.beginPath();
    ctx.arc(2.5, -5.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Thân túi giấy
    ctx.fillStyle = bagColor;
    drawRoundRectPath(ctx, -5.5, -4, 11, 11, 1.6);
    ctx.fill();
    ctx.stroke();
    // Quai xách
    ctx.beginPath();
    ctx.arc(0, -4, 3, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawPetWithLeash(ctx, a, ownerX, ownerY) {
    const petPt = isoToWorld(a.petGx, a.petGy);
    const moving = a.state === 'walk' || a.activity === 'park_pet_walk';
    const petFrame = moving
      ? Math.floor(a.strideDist * 5.2 + a.phase) % 2 === 0 ? 'walk1' : 'walk2'
      : 'idle';

    ctx.save();
    // Dây dắt mảnh uốn cong nối từ tay chủ tới cổ thú cưng
    ctx.strokeStyle = '#C98A74';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(ownerX + (a.facingLeft ? -7 : 7), ownerY - 21);
    ctx.quadraticCurveTo((ownerX + petPt.x) * 0.5, Math.max(ownerY, petPt.y) - 6, petPt.x, petPt.y - 10);
    ctx.stroke();
    ctx.restore();

    // Ưu tiên dùng sprite thú cưng HD từ sprites.js (tối ưu 2x cache sẵn)
    if (global.ChibiSprites && typeof global.ChibiSprites.drawPetSprite === 'function') {
      global.ChibiSprites.drawPetSprite(ctx, a.pet, petFrame, petPt.x, petPt.y + 3, {
        scale: 0.72,
        flipX: !a.facingLeft,
      });
    } else {
      const hop = Math.abs(Math.sin(clock * 7 + a.phase)) * 2.2;
      ctx.save();
      setLine(ctx, 1.2);
      ctx.fillStyle = '#F2C692';
      ctx.beginPath();
      ctx.ellipse(petPt.x, petPt.y - 5 - hop, 5.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Danh sách hitbox cư dân hiển thị trên frame hiện tại (dùng để click xem suy nghĩ)
  const clickableTargets = [];

  function registerClickableTarget(wx, wy, radius, meta) {
    clickableTargets.push({ wx, wy, r: radius, meta });
  }

  function drawObservableActor(ctx, a, bounds) {
    const basePt = isoToWorld(a.gx, a.gy);
    const px = basePt.x + (a.state === 'act' && a.slot ? a.slot.offsetPxX || 0 : 0);
    const py = basePt.y + (a.state === 'act' && a.slot ? a.slot.offsetPxY || 0 : 0);
    if (!inView(px, py, bounds)) return;

    if (a.pet) {
      drawPetWithLeash(ctx, a, px, py);
    }

    let frame = 'idle';
    let offsetY = 4;
    let icon = null;
    const isPartnered = hasTablePartner(a);
    const clickHop = a.clickBounce > 0 ? Math.sin(a.clickBounce * Math.PI) * 5.5 : 0;

    if (a.state === 'walk' || a.activity === 'park_pet_walk') {
      // Nhún chân tự nhiên đồng bộ chính xác với quãng đường bước đi
      const stride = a.strideDist * 5.4;
      frame = Math.floor(stride) % 2 === 0 ? 'walk1' : 'walk2';
      offsetY = 4 - Math.abs(Math.sin(stride * Math.PI)) * 2.4;
      if (a.activity === 'park_pet_walk') icon = '🐾';
      else if (a.carryingBag) icon = '🛍️';
    } else if (a.activity === 'gym_treadmill') {
      const runCycle = clock * 12.5 + a.phase;
      frame = Math.floor(runCycle) % 2 === 0 ? 'walk1' : 'walk2';
      offsetY = 1 - Math.abs(Math.sin(runCycle)) * 3.0;
      icon = Math.sin(clock * 2.4 + a.phase) > 0 ? '💧' : '🏃';
    } else if (a.activity === 'gym_weights') {
      frame = Math.sin(clock * 4.2 + a.phase) > 0.65 ? 'happy' : 'idle';
      offsetY = 3 - Math.abs(Math.sin(clock * 4.2 + a.phase)) * 1.4;
      icon = '💪';
    } else if (a.activity === 'cafe_sit') {
      frame = isPartnered && Math.sin(clock * 2.2 + a.phase) > 0.35 ? 'happy' : 'sit';
      offsetY = -2;
      if (isPartnered) {
        icon = Math.sin(clock * 1.8 + a.phase) > 0 ? '🎵' : '😆';
      } else {
        icon = '☕';
      }
    } else if (a.activity === 'restaurant_sit') {
      frame = isPartnered && Math.sin(clock * 2.1 + a.phase) > 0.4 ? 'happy' : 'sit';
      offsetY = -2 + Math.sin(clock * 6.5 + a.phase) * 0.7;
      if (isPartnered) {
        icon = Math.sin(clock * 1.7 + a.phase) > 0 ? '😆' : '🎵';
      } else {
        icon = '🍜';
      }
    } else if (a.activity === 'park_tea_news') {
      frame = 'sit';
      offsetY = -3;
      icon = Math.sin(clock * 1.1 + a.phase) > 0 ? '📰' : '🍵';
    } else if (a.activity === 'park_taichi') {
      frame = Math.sin(clock * 1.1 + a.phase) > 0 ? 'idle' : 'idle2';
      offsetY = 3 - Math.sin(clock * 1.1 + a.phase) * 1.6;
      icon = '🌿';
    } else if (a.activity === 'laundry_wait') {
      frame = Math.floor(clock * 2.0 + a.phase) % 2 === 0 ? 'idle' : 'idle2';
      icon = '🫧';
    } else if (a.activity === 'market_shop') {
      frame = Math.floor(clock * 2.4 + a.phase) % 2 === 0 ? 'idle' : 'idle2';
      icon = '🛒';
    }

    const drawY = py + offsetY - clickHop;
    const scale = 0.76;
    drawChibiSpriteSafe(ctx, a.spriteId, frame, px, drawY, scale, a.facingLeft, true);

    // Đăng ký vùng bấm (hitbox) để hiện suy nghĩ
    registerClickableTarget(px, drawY - 26, 22, {
      id: a.id,
      name: a.name,
      activity: isPartnered && a.activity === 'cafe_sit'
        ? 'cafe_chat'
        : isPartnered && a.activity === 'restaurant_sit'
        ? 'restaurant_chat'
        : a.carryingBag
        ? 'market_carry_home'
        : a.activity,
      getAnchor: () => {
        const cur = isoToWorld(a.gx, a.gy);
        return {
          x: cur.x + (a.state === 'act' && a.slot ? a.slot.offsetPxX || 0 : 0),
          y: cur.y + (a.state === 'act' && a.slot ? a.slot.offsetPxY || 0 : 0) - 56,
        };
      },
      onClick: () => { a.clickBounce = 1; },
    });

    // Đạo cụ tương tác chi tiết khi phóng to quan sát (LOD >= 0.74)
    if (bounds.zoom >= 0.74) {
      const dir = a.facingLeft ? -1 : 1;

      if (a.carryingBag) {
        drawShoppingBagProp(ctx, px + dir * 11, drawY - 14, a.bagColor, Math.sin(a.strideDist * 5.4));
      } else if (a.activity === 'gym_treadmill') {
        // Giọt mồ hôi nhỏ lấp lánh văng nhẹ
        ctx.save();
        for (let s = 0; s < 2; s += 1) {
          const st = (clock * 2.8 + a.phase + s * 0.5) % 1;
          const sx = px + (s === 0 ? -11 : 11) + (s === 0 ? -1 : 1) * st * 6;
          const sy = drawY - 40 - Math.sin(st * Math.PI) * 5 + st * 9;
          ctx.globalAlpha = Math.sin(st * Math.PI) * 0.9;
          ctx.fillStyle = '#B8ECFF';
          ctx.beginPath();
          ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (a.activity === 'gym_weights') {
        // Nâng tạ tay lên xuống nhịp nhàng
        const lift = Math.sin(clock * 4.2 + a.phase) * 6.5;
        ctx.save();
        setLine(ctx, 1.25);
        ctx.fillStyle = '#534946';
        for (const side of [-11, 11]) {
          const dx = px + side;
          const dy = drawY - 26 - lift;
          ctx.fillRect(dx - 3.5, dy - 1, 7, 2);
          ctx.beginPath();
          ctx.arc(dx - 3.5, dy, 2.2, 0, Math.PI * 2);
          ctx.arc(dx + 3.5, dy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (a.activity === 'cafe_sit') {
        // Tay nâng tách cà phê ấm lên nhấp môi
        const sip = Math.max(0, Math.sin(clock * 2.2 + a.phase)) * 4.5;
        const cx = px + dir * 9;
        const cy = drawY - 21 - sip;
        ctx.save();
        setLine(ctx, 1.1);
        ctx.fillStyle = '#FFFDF9';
        drawRoundRectPath(ctx, cx - 2.6, cy - 3.2, 5.2, 5.2, 1.2);
        ctx.fill();
        ctx.stroke();
        drawSteamWisps(ctx, cx, cy - 4, 1, 8, a.phase);
        ctx.restore();
      } else if (a.activity === 'restaurant_sit') {
        // Cầm đũa gắp mì từ bát nóng bốc khói
        const lift = Math.max(0, Math.sin(clock * 3.1 + a.phase)) * 5;
        const cx = px + dir * 10;
        const cy = drawY - 20 - lift;
        ctx.save();
        setLine(ctx, 1.15, '#8A5C3B');
        ctx.beginPath();
        ctx.moveTo(cx - dir * 3, cy - 1); ctx.lineTo(cx + dir * 6, cy + 2);
        ctx.moveTo(cx - dir * 3, cy + 1); ctx.lineTo(cx + dir * 6, cy + 4);
        ctx.stroke();
        if (lift > 1.5) {
          ctx.strokeStyle = '#F5D487';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + dir * 4, cy + 3);
          ctx.lineTo(cx + dir * 4, cy + 8);
          ctx.stroke();
        }
        ctx.restore();
      } else if (a.activity === 'park_tea_news') {
        // Đọc báo gấp + tách trà nóng bên cạnh
        const nx = px + dir * 8;
        const ny = drawY - 22;
        ctx.save();
        setLine(ctx, 1.1);
        drawPoly(ctx, [[nx - 5, ny - 5], [nx + 5, ny - 6], [nx + 6, ny + 3], [nx - 4, ny + 4]], '#FFFBF2', 1.1);
        ctx.strokeStyle = '#9E8B7B';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(nx - 3, ny - 2); ctx.lineTo(nx + 3, ny - 2.5);
        ctx.moveTo(nx - 2.5, ny + 0.5); ctx.lineTo(nx + 3.5, ny);
        ctx.stroke();
        // Tách trà đặt trên tay vịn
        const tx = px - dir * 10;
        ctx.fillStyle = '#FFFDF9';
        drawRoundRectPath(ctx, tx - 2.2, ny + 1, 4.4, 4.4, 1.1);
        ctx.fill();
        setLine(ctx, 1.0);
        ctx.stroke();
        drawSteamWisps(ctx, tx, ny, 1, 7, a.phase);
        ctx.restore();
      } else if (a.activity === 'park_taichi') {
        // Luồng khí dưỡng sinh dịu nhẹ uốn lượn quanh tay
        const sway = Math.sin(clock * 1.1 + a.phase);
        ctx.save();
        ctx.strokeStyle = 'rgba(158, 218, 192, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px + sway * 6, drawY - 26, 13, Math.PI * 0.2, Math.PI * 0.85);
        ctx.stroke();
        ctx.restore();
      } else if (a.activity === 'laundry_wait') {
        drawSoapBubbles(ctx, px, drawY - 22, 2, 10, a.phase);
      }
    }

    if (icon && bounds.zoom >= 0.72) {
      drawTinyIconTag(ctx, px, drawY - 56, icon, a.phase);
    }
  }

  // ==========================================================================
  // 9. SINH HOẠT CHI TIẾT BÊN TRONG BIỆT THỰ & CHUNG CƯ CAO TẦNG (CHỈ ĐỒ Lv.1+)
  // ==========================================================================
  function getVillaFurnLevel(lotId, keys) {
    const keyList = Array.isArray(keys) ? keys : [keys];
    let maxLv = 0;
    const stateFurn = global.UpgradesEngine?.getState?.()?.houses?.[lotId]?.furniture;

    for (const k of keyList) {
      if (global.UpgradesEngine?.getFurnitureLevel) {
        const lv = Number(global.UpgradesEngine.getFurnitureLevel(lotId, k)) || 0;
        if (lv > maxLv) maxLv = lv;
      }
      if (stateFurn && typeof stateFurn[k] === 'number' && stateFurn[k] > maxLv) {
        maxLv = stateFurn[k];
      }
    }
    return maxLv;
  }

  function getUnitFurnLevel(furnObj, keys) {
    if (!furnObj || typeof furnObj !== 'object') return 0;
    const keyList = Array.isArray(keys) ? keys : [keys];
    let maxLv = 0;
    for (const k of keyList) {
      const lv = Number(furnObj[k]) || 0;
      if (lv > maxLv) maxLv = lv;
    }
    return maxLv;
  }

  function getAllowedVillaActivities(lotId) {
    const allowed = [];
    const hasEngine = Boolean(global.UpgradesEngine?.getFurnitureLevel || global.UpgradesEngine?.getState?.()?.houses?.[lotId]?.furniture);
    if (!hasEngine) return ['sleep', 'laptop', 'cook', 'tv', 'bath', 'balcony'];

    for (const [act, keys] of Object.entries(INTERIOR_FURN_KEYS)) {
      if (getVillaFurnLevel(lotId, keys) >= 1) allowed.push(act);
    }
    return allowed;
  }

  function getAllowedUnitActivities(unit) {
    const furnObj = unit?.furniture;
    if (!furnObj || typeof furnObj !== 'object' || Object.keys(furnObj).length === 0) {
      return ['sleep', 'laptop', 'cook', 'tv', 'bath', 'balcony'];
    }
    const allowed = [];
    for (const [act, keys] of Object.entries(INTERIOR_FURN_KEYS)) {
      if (getUnitFurnLevel(furnObj, keys) >= 1) allowed.push(act);
    }
    return allowed;
  }

  const INDOOR_SPRITES = ['artist', 'student', 'developer', 'officeLady', 'milkTeaLady', 'musician', 'idol', 'lady', 'cozyguy', 'streamer'];
  const indoorStateMap = new Map();

  function getOrUpdateIndoorState(key, allowedActs, defaultSprite, seed) {
    let st = indoorStateMap.get(key);
    const chosenActs = allowedActs.length ? allowedActs : ['idle_home'];
    if (!st) {
      st = {
        id: key,
        spriteId: defaultSprite || INDOOR_SPRITES[Math.abs(seed) % INDOOR_SPRITES.length],
        activity: chosenActs[Math.abs(seed) % chosenActs.length],
        nextSwitch: clock + 12 + (Math.abs(seed * 7) % 10),
        phase: (seed % 11) * 0.7,
        clickBounce: 0,
      };
      indoorStateMap.set(key, st);
    }
    if (defaultSprite) st.spriteId = defaultSprite;
    if (st.clickBounce > 0) st.clickBounce = Math.max(0, st.clickBounce - 0.05);

    if (!chosenActs.includes(st.activity) || clock >= st.nextSwitch) {
      const idx = Math.floor(Math.random() * chosenActs.length);
      st.activity = chosenActs[idx];
      st.nextSwitch = clock + 14 + Math.random() * 9;
    }
    return st;
  }

  // Hàm vẽ chung 6 hoạt động sinh hoạt chi tiết bên trong (dùng cho cả Biệt Thự & Chung Cư)
  function drawDetailedIndoorActivity(ctx, st, act, pos, opts) {
    const { scale = 0.58, isDark = false, zoom = 1, hitRadius = 18 } = opts;
    const hop = st.clickBounce > 0 ? Math.sin(st.clickBounce * Math.PI) * 4.5 : 0;
    const x = pos.x;
    const y = pos.y - hop;

    if (act === 'sleep') {
      // Nằm đắp chăn ngủ êm trên giường (thở đều + zZ)
      const breathe = Math.sin(clock * 2.1 + st.phase) * 0.9;
      ctx.save();
      setLine(ctx, 1.2);
      drawPoly(ctx, [[x - 16, y - 2], [x + 2, y - 11], [x + 17, y - 3], [x - 1, y + 6]], '#F5E5C8', 1.2);
      // Gối kem mềm
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(x - 6, y - 6, 5.5, 3.2, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawChibiSpriteSafe(ctx, st.spriteId, 'sleep', x - 2, y + 3, scale * 0.92, false, false);

      // Chăn pastel phập phồng nhịp thở đều
      ctx.fillStyle = '#F6C6D0';
      ctx.beginPath();
      ctx.ellipse(x + 3, y - 2 - breathe * 0.5, 11.5, 5.6 + breathe * 0.35, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (zoom >= 0.78) {
        ctx.font = '900 9.5px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        for (let k = 0; k < 2; k += 1) {
          const cyc = (clock * 0.65 + k * 0.5 + st.phase) % 1;
          ctx.globalAlpha = Math.sin(cyc * Math.PI);
          ctx.fillStyle = STYLE.outline;
          ctx.fillText(k === 1 ? 'zZ' : 'z', x + 4 + k * 5, y - 17 - cyc * 15);
        }
      }
      ctx.restore();
    } else if (act === 'laptop') {
      // Ngồi gõ bàn phím laptop bên bàn học (màn hình tỏa ánh sáng xanh nhẹ lúc tối)
      const typeJitter = Math.sin(clock * 14 + st.phase) * 0.7;
      ctx.save();
      drawChibiSpriteSafe(ctx, st.spriteId, 'sit', x - 4, y + 5 + typeJitter * 0.4, scale, false, false);

      // Ánh sáng xanh dịu tỏa ra từ màn hình laptop (rõ hơn vào buổi tối)
      const glowR = isDark ? 24 : 13;
      const blueGlow = ctx.createRadialGradient(x + 5, y - 11, 1, x + 4, y - 10, glowR);
      blueGlow.addColorStop(0, isDark ? 'rgba(128, 212, 255, 0.78)' : 'rgba(155, 224, 255, 0.35)');
      blueGlow.addColorStop(1, 'rgba(128, 212, 255, 0)');
      ctx.fillStyle = blueGlow;
      ctx.beginPath();
      ctx.arc(x + 4, y - 10, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Mặt bàn học & Laptop mở
      setLine(ctx, 1.15);
      drawPoly(ctx, [[x - 2, y - 6], [x + 15, y - 6], [x + 12, y - 1], [x - 5, y - 1]], STYLE.woodTop, 1.15);
      drawPoly(ctx, [[x + 2, y - 7], [x + 9, y - 7], [x + 10.5, y - 13], [x + 3.5, y - 13]], isDark ? '#AEE5FF' : '#D4F1FF', 1.05);
      ctx.restore();
    } else if (act === 'cook') {
      // Đứng nấu ăn trước bếp (chảo/nồi bốc khói nhẹ)
      const stir = Math.sin(clock * 6 + st.phase) * 1.4;
      ctx.save();
      drawChibiSpriteSafe(ctx, st.spriteId, Math.floor(clock * 3.2 + st.phase) % 2 === 0 ? 'idle' : 'idle2', x + 6, y + 6, scale, true, false);
      setLine(ctx, 1.15);
      drawPoly(ctx, [[x - 15, y - 10], [x - 1, y - 10], [x - 1, y], [x - 15, y]], '#F4EFE6', 1.15);
      ctx.fillStyle = '#E88A7E';
      ctx.beginPath();
      ctx.ellipse(x - 8 + stir * 0.3, y - 11, 4.8, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (zoom >= 0.74) {
        drawSteamWisps(ctx, x - 8, y - 14, 2, 14, st.phase);
      }
      ctx.restore();
    } else if (act === 'tv') {
      // Ngồi xem TV trên sofa
      ctx.save();
      setLine(ctx, 1.15);
      ctx.fillStyle = '#C6DEC2';
      drawRoundRectPath(ctx, x - 14, y - 11, 22, 9.5, 4);
      ctx.fill();
      ctx.stroke();

      drawChibiSpriteSafe(ctx, st.spriteId, 'sit', x - 3, y + 5, scale, false, false);

      const flick = 0.72 + Math.sin(clock * 8.5 + st.phase) * 0.18;
      drawPoly(ctx, [[x + 10, y - 15], [x + 20, y - 11], [x + 20, y - 3], [x + 10, y - 7]], '#534946', 1.1);
      ctx.globalAlpha = flick;
      drawPoly(ctx, [[x + 11, y - 13.5], [x + 19, y - 10.5], [x + 19, y - 4.5], [x + 11, y - 7.5]], '#BCE9FF', 0);
      ctx.restore();
    } else if (act === 'bath') {
      // Ngâm bồn tắm gỗ có bọt xà phòng trắng
      ctx.save();
      stampCachedProp(ctx, getWoodenBathtubSprite(), x, y + 2, scale / 0.62);
      // Cư dân ngâm mình thư thái (cắt phần thân dưới bằng clip nhẹ trên miệng bồn)
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 24, y - 44, 48, 41);
      ctx.clip();
      drawChibiSpriteSafe(ctx, st.spriteId, 'happy', x, y + 11, scale * 0.9, false, false);
      ctx.restore();

      // Lớp bọt xà phòng trắng bồng bềnh quanh vai
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBE7F2';
      ctx.lineWidth = 0.9;
      for (const [fx, fy, fr] of [[-10, -4, 3.6], [-5, -3, 4.2], [1, -2.5, 4.0], [7, -3.5, 3.8], [11, -5, 3.0]]) {
        ctx.beginPath();
        ctx.arc(x + fx, y + fy, fr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      if (zoom >= 0.76) {
        drawSoapBubbles(ctx, x, y - 10, 3, 14, st.phase);
      }
      ctx.restore();
    } else if (act === 'balcony') {
      // Ra ban công cầm bình tưới chậu hoa
      ctx.save();
      drawChibiSpriteSafe(ctx, st.spriteId, 'idle', x - 6, y + 4, scale, false, false);
      setLine(ctx, 1.1);
      // Bình tưới cây pastel nghiêng nhẹ trên tay
      ctx.fillStyle = '#9ED3B6';
      drawRoundRectPath(ctx, x - 1, y - 16, 6.5, 5, 1.6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 5, y - 14); ctx.lineTo(x + 9, y - 16.5);
      ctx.stroke();

      // Chậu hoa nở rộ
      ctx.fillStyle = '#D48C6A';
      ctx.fillRect(x + 5, y - 7, 8, 6);
      ctx.strokeRect(x + 5, y - 7, 8, 6);
      ctx.fillStyle = STYLE.leafMid;
      ctx.beginPath();
      ctx.arc(x + 9, y - 9.5, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F6B4C4';
      ctx.beginPath();
      ctx.arc(x + 7.5, y - 10.5, 1.6, 0, Math.PI * 2);
      ctx.arc(x + 10.5, y - 9.2, 1.5, 0, Math.PI * 2);
      ctx.fill();

      if (zoom >= 0.76) {
        for (let d = 0; d < 3; d += 1) {
          const t = (clock * 2.4 + d * 0.33 + st.phase) % 1;
          ctx.fillStyle = '#9EDAF0';
          ctx.globalAlpha = 1 - t;
          ctx.beginPath();
          ctx.arc(x + 8 + (d - 1) * 1.8, y - 16 + t * 8, 1.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else {
      // Phòng chưa nâng cấp đồ -> cư dân đứng nghỉ bình yên
      drawChibiSpriteSafe(ctx, st.spriteId, 'idle', x, y + 4, scale, false, true);
    }

    // Đăng ký vùng bấm cho cư dân trong phòng
    registerClickableTarget(x, y - 18, hitRadius, {
      id: st.id,
      name: 'Cư dân',
      activity: act,
      getAnchor: () => ({ x, y: y - 38 }),
      onClick: () => { st.clickBounce = 1; },
    });
  }

  // Sinh hoạt nội thất bên trong Biệt Thự khi zoom cận cảnh
  function drawVillaLivingDetails(ctx, lot, lightPhase, bounds) {
    if (bounds.zoom < 0.85 && global.TownEngine?.getFocusedHouseId?.() !== lot.id) return;
    const center = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    if (!inView(center.x, center.y, bounds)) return;

    const deckH = global.TownEngine?.DECK_H || 10;
    const isDark = (lightPhase.nightAlpha || 0) > 0.15 || (lightPhase.duskAlpha || 0) > 0.35;
    const allowedActs = getAllowedVillaActivities(lot.id);

    const tenantId =
      global.UpgradesEngine?.getState?.()?.houses?.[lot.id]?.tenantId ||
      INDOOR_SPRITES[Math.floor(lot.gx + lot.gy) % INDOOR_SPRITES.length];

    const st = getOrUpdateIndoorState(`villa_${lot.id}`, allowedActs, tenantId, Math.floor(lot.gx * 3 + lot.gy));

    // Chọn đúng góc phòng tương ứng món đồ
    const spotMap = {
      sleep: { gx: lot.gx + 1.05, gy: lot.gy + 1.05 },
      laptop: { gx: lot.gx + 2.35, gy: lot.gy + 1.35 },
      cook: { gx: lot.gx + 0.72, gy: lot.gy + 0.85 },
      tv: { gx: lot.gx + 2.35, gy: lot.gy + 0.82 },
      bath: { gx: lot.gx + 0.95, gy: lot.gy + 2.25 },
      balcony: { gx: lot.gx + 2.65, gy: lot.gy + 2.65 },
      idle_home: { gx: lot.gx + 1.6, gy: lot.gy + 1.6 },
    };
    const spot = spotMap[st.activity] || spotMap.idle_home;
    const p = isoToWorld(spot.gx, spot.gy);

    drawDetailedIndoorActivity(
      ctx,
      st,
      st.activity,
      { x: p.x, y: p.y - deckH },
      { scale: 0.62, isDark, zoom: bounds.zoom, hitRadius: 20 }
    );
  }

  // Sinh hoạt nội thất bên trong Chung Cư Cao Tầng (HighriseInteriorArt)
  function drawHighriseUnitLiving(ctx, floorCorners, floorData, lightInfo) {
    const camZoom = global.TownEngine?.camera?.zoom || 1;
    if (floorData.isLobby) return;
    const units = floorData.units || [];
    if (!units.length) return;

    const ptAt = floorCorners.isoToFloorWorld;
    if (typeof ptAt !== 'function') return;

    const isDark = Boolean(lightInfo?.isLit);

    units.slice(0, 2).forEach((u, idx) => {
      const allowedActs = getAllowedUnitActivities(u);
      const seed = floorData.floor * 7 + idx * 3 + (floorData.building?.tier || 1) * 5;
      const unitKey = `hr_${floorData.building?.id || 'b'}_${floorData.floor}_${idx}`;
      const st = getOrUpdateIndoorState(unitKey, allowedActs, u.tenantId, seed);

      const uOffset = units.length === 1 ? 0.52 : idx === 0 ? 0.34 : 0.74;
      const vOffset = st.activity === 'balcony' ? 0.85 : units.length === 1 ? 0.56 : idx === 0 ? 0.62 : 0.48;
      const pos = ptAt(uOffset, vOffset, 2);

      drawDetailedIndoorActivity(ctx, st, st.activity, pos, {
        scale: 0.55,
        isDark,
        zoom: camZoom,
        hitRadius: 17,
      });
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
  // 10. HỆ THỐNG BẤM VÀO CƯ DÂN HIỆN BONG BÓNG SUY NGHĨ NHỎ XINH
  // ==========================================================================
  let activeThought = null; // { id, text, getAnchor, createdAt, duration }
  let pointerHooked = false;
  let downPos = null;

  function pickThoughtText(activity) {
    const list = THOUGHTS[activity] || THOUGHTS.walk;
    return pickRandom(list);
  }

  function screenToWorld(clientX, clientY, canvas) {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    if (global.TownEngine && typeof global.TownEngine.screenToWorld === 'function') {
      return global.TownEngine.screenToWorld(sx, sy);
    }
    const cam = global.TownEngine?.camera;
    if (!cam) return { x: sx, y: sy };
    const z = Math.max(0.4, cam.zoom || 1);
    return {
      x: cam.x + (sx - rect.width * 0.5) / z,
      y: cam.y + (sy - rect.height * 0.5) / z,
    };
  }

  function pickResidentAtWorld(wx, wy) {
    let best = null;
    let bestDist = Infinity;
    for (let i = clickableTargets.length - 1; i >= 0; i -= 1) {
      const t = clickableTargets[i];
      const d = Math.hypot(wx - t.wx, wy - t.wy);
      if (d <= t.r && d < bestDist) {
        bestDist = d;
        best = t;
      }
    }
    return best;
  }

  function hookCanvasPointerEvents() {
    if (pointerHooked) return;
    const canvas =
      global.TownEngine?.canvas ||
      document.querySelector('canvas#game-canvas, canvas#town-canvas, canvas');
    if (!canvas) return;
    pointerHooked = true;

    canvas.addEventListener(
      'pointerdown',
      (e) => {
        downPos = { x: e.clientX, y: e.clientY };
      },
      { passive: true }
    );

    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (!downPos) return;
        const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        downPos = null;
        if (moved > 8) return; // Bỏ qua nếu người chơi đang kéo camera

        const w = screenToWorld(e.clientX, e.clientY, canvas);
        const hit = pickResidentAtWorld(w.x, w.y);
        if (hit && hit.meta) {
          if (typeof hit.meta.onClick === 'function') hit.meta.onClick();
          activeThought = {
            id: hit.meta.id,
            text: pickThoughtText(hit.meta.activity),
            getAnchor: hit.meta.getAnchor,
            createdAt: clock,
            duration: 4.4,
          };
        }
      },
      { passive: true }
    );
  }

  function drawActiveThoughtBubble(ctx) {
    if (!activeThought) return;
    const age = clock - activeThought.createdAt;
    if (age >= activeThought.duration) {
      activeThought = null;
      return;
    }

    const anchor = activeThought.getAnchor ? activeThought.getAnchor() : null;
    if (!anchor) return;

    // Hiệu ứng hiện/ẩn mượt mà
    let alpha = 1;
    if (age < 0.22) alpha = age / 0.22;
    else if (age > activeThought.duration - 0.5) alpha = Math.max(0, (activeThought.duration - age) / 0.5);

    const camZoom = clamp(global.TownEngine?.camera?.zoom || 1, 0.55, 2.5);
    const invScale = clamp(1 / Math.sqrt(camZoom), 0.72, 1.15);
    const floatY = Math.sin(clock * 2.8) * 1.8;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(anchor.x, anchor.y - 12 + floatY);
    ctx.scale(invScale, invScale);

    ctx.font = '700 11.5px "Nunito", "Quicksand", system-ui, sans-serif';
    const text = `💭 ${activeThought.text}`;
    const padX = 11;
    const textW = ctx.measureText(text).width;
    const boxW = textW + padX * 2;
    const boxH = 26;
    const bx = -boxW * 0.5;
    const by = -boxH - 8;

    // Bóng mềm dưới bong bóng
    ctx.fillStyle = 'rgba(54, 46, 66, 0.14)';
    drawRoundRectPath(ctx, bx + 1.5, by + 2.5, boxW, boxH, 13);
    ctx.fill();

    // Khung bong bóng màu kem ấm viền sô-cô-la
    ctx.fillStyle = '#FFFDF8';
    setLine(ctx, 1.5, STYLE.outline);
    drawRoundRectPath(ctx, bx, by, boxW, boxH, 13);
    ctx.fill();
    ctx.stroke();

    // 2 chấm tròn nhỏ nối xuống đầu nhân vật (bong bóng suy nghĩ)
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(0, -4.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 1.2, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chữ suy nghĩ sắc nét
    ctx.fillStyle = '#4A352C';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, by + boxH * 0.5 + 0.5);
    ctx.restore();
  }

  // ==========================================================================
  // 11. ÁNH SÁNG ĐÈN CỔ ĐIỂN & LỚP HẬU KỲ (POST-ATMOSPHERE)
  // ==========================================================================
  function drawPostAtmosphereLayer(ctx, lightPhase) {
    const strength = Math.max(lightPhase?.nightAlpha || 0, (lightPhase?.duskAlpha || 0) * 0.5);
    if (strength > 0.04) {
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

    // Luôn vẽ bong bóng suy nghĩ nổi rõ trên cùng (không bị tối ban đêm che mờ)
    drawActiveThoughtBubble(ctx);
  }

  // ==========================================================================
  // 12. ĐĂNG KÝ VÀO TOWNENGINE RENDER PIPELINE
  // ==========================================================================
  let lastTs = 0;
  let registered = false;

  function stepClock() {
    const now = performance.now();
    if (!lastTs) lastTs = now;
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    clock += dt;
    clickableTargets.length = 0; // Làm mới danh sách hitbox cho frame hiện tại (không cấp phát mảng mới)
    updateObservableAI(dt);
  }

  function collectLivingDetailsDrawables(drawables, lightPhase) {
    stepClock();
    if (!pointerHooked) hookCanvasPointerEvents();

    const bounds = getCameraBounds();
    const isLit = (lightPhase?.nightAlpha || 0) > 0.15 || (lightPhase?.duskAlpha || 0) > 0.4;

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

    // 3. Bụi hoa nhỏ li ti dọc hàng rào & bồn hoa công viên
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

    // 8. Chi tiết từng Khu Tiện Ích (tự động nhường vẽ prop nếu art-facilities-hd.js đã cung cấp Hotspot)
    drawables.push({
      sortKey: PARK_ZONE.fountain.gx + PARK_ZONE.fountain.gy,
      draw: (c) => drawAnimatedParkFountain(c, bounds),
    });
    drawables.push({
      sortKey: PARK_ZONE.swing.gx + PARK_ZONE.swing.gy,
      draw: (c) => drawAnimatedParkSwing(c, bounds),
    });

    if (isFacilityUnlocked('cafe') && !hasExternalHotspots('cafe')) {
      const cf = getFacilityBaseCoords('cafe');
      drawables.push({
        sortKey: cf.gx + cf.gy,
        draw: (c) => drawAnimatedCafeStation(c, cf.gx, cf.gy, '#E88A7E', bounds, 0.1),
      });
      drawables.push({
        sortKey: cf.gx + 0.72 + cf.gy + 0.25,
        draw: (c) => drawAnimatedCafeStation(c, cf.gx + 0.72, cf.gy + 0.25, '#86B89A', bounds, 0.6),
      });
    }

    if (isFacilityUnlocked('restaurant') && !hasExternalHotspots('restaurant')) {
      const rs = getFacilityBaseCoords('restaurant');
      drawables.push({
        sortKey: rs.gx + rs.gy,
        draw: (c) => drawAnimatedRestaurantStation(c, rs.gx, rs.gy, bounds, 0.2),
      });
    }

    if (isFacilityUnlocked('gym') && !hasExternalHotspots('gym')) {
      const gm = getFacilityBaseCoords('gym');
      drawables.push({
        sortKey: gm.gx + gm.gy,
        draw: (c) => drawAnimatedGymStation(c, gm.gx, gm.gy, bounds),
      });
    }
    if (isFacilityUnlocked('boulevard_gym') && !hasExternalHotspots('boulevard_gym')) {
      const bgm = getFacilityBaseCoords('boulevard_gym');
      drawables.push({
        sortKey: bgm.gx + bgm.gy,
        draw: (c) => drawAnimatedGymStation(c, bgm.gx, bgm.gy, bounds),
      });
    }

    if (isFacilityUnlocked('laundry') && !hasExternalHotspots('laundry')) {
      const ld = getFacilityBaseCoords('laundry');
      drawables.push({
        sortKey: ld.gx + ld.gy,
        draw: (c) => drawAnimatedLaundryStation(c, ld.gx, ld.gy, bounds),
      });
    }

    if (isFacilityUnlocked('supermarket') && !hasExternalHotspots('supermarket')) {
      const mk = getFacilityBaseCoords('supermarket');
      drawables.push({
        sortKey: mk.gx + mk.gy,
        draw: (c) => drawAnimatedMarketStation(c, mk.gx, mk.gy, bounds),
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

    // Nếu engine không có registerPostAtmosphere thì vẽ bong bóng suy nghĩ trên cùng drawables
    if (typeof global.TownEngine?.registerPostAtmosphere !== 'function' && activeThought) {
      drawables.push({
        sortKey: 9999,
        draw: (c) => drawActiveThoughtBubble(c),
      });
    }
  }

  function register() {
    if (registered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerDrawables !== 'function') return false;

    hookHighriseInteriorArt();
    hookCanvasPointerEvents();
    initObservableAI();
    engine.registerDrawables(collectLivingDetailsDrawables);
    if (typeof engine.registerPostAtmosphere === 'function') {
      engine.registerPostAtmosphere(drawPostAtmosphereLayer);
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
    THOUGHTS,
    getObservableActors: () => observableActors,
    getHotspots: () => getAllActiveHotspots(),
    getActiveThought: () => activeThought,
    dismissThought: () => { activeThought = null; },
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