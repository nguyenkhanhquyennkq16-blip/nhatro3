/**
 * ============================================================================
 * COZY PASTEL CHIBI SPRITE ENGINE & OFFSCREEN CACHE (sprites.js)
 * ============================================================================
 * - Độ phân giải cache: 128 x 160px (tỷ lệ 2x Retina, hiển thị chuẩn 64 x 80px)
 * - Trạng thái: idle, idle2 (thở nhún vai), walk1, walk2, sit, sleep, happy, surprised
 * - 18 nhân vật độc bản: 17 Cư dân Nam/Nữ đa dạng phong cách + 1 Chủ nhà
 * - Tỷ lệ mặt Chibi chuẩn Nhật/Hàn (trán cao, mắt thấp long lanh, miệng chúm chím 3–4px)
 * - Không phụ thuộc thư viện ngoài, tương thích 100% với building.js, residents.js, events.js.
 */
(function (global) {
  'use strict';

  const SPRITE_W = 128;
  const SPRITE_H = 160;
  const OUTLINE = '#5C4B43';
  const LINE_W = 2.2;
  const MOUTH_LINE_W = 1.4;
  const MOUTH_DOT_COLOR = '#E58A8A';
  const BLUSH_COLOR = 'rgba(244, 164, 164, 0.55)';
  const FRAMES = ['idle', 'idle2', 'walk1', 'walk2', 'sit', 'sleep', 'happy', 'surprised'];

  // ==========================================================================
  // 1. DANH SÁCH 18 NHÂN VẬT COZY PASTEL (12 MẪU GỐC + 6 MẪU MỚI)
  // ==========================================================================
  const CHARACTERS = [
    // --- 5 NHÂN VẬT NỮ GỐC ---
    {
      id: 'artist',
      name: 'Họa sĩ',
      gender: 'female',
      skin: '#FFE8DC',
      skinShadow: '#F2CCBA',
      hair: '#F4A9BC',
      hairShadow: '#D78099',
      hairStyle: 'wavyLong',
      eyeTop: '#7B5A87',
      eyeBottom: '#D8B2E6',
      mouthStyle: 'cat',
      outfit: 'overallsDress',
      outfitColors: { shirt: '#FFF9F0', main: '#A5DEC5', shadow: '#7EC2A6', accent: '#EBC26E', shoe: '#8C6755' },
      headAcc: 'none',
      faceAcc: 'none',
      prop: 'palette',
    },
    {
      id: 'lady',
      name: 'Tiểu thư',
      gender: 'female',
      skin: '#FFEDE2',
      skinShadow: '#F1D0BF',
      hair: '#9D6E55',
      hairShadow: '#7A503B',
      hairStyle: 'twintails',
      eyeTop: '#855A42',
      eyeBottom: '#E7B98A',
      mouthStyle: 'arc',
      outfit: 'peterPanDress',
      outfitColors: { main: '#F9D3C2', shadow: '#E4AE99', collar: '#FFFFFF', accent: '#F7D774', shoe: '#C4967E' },
      headAcc: 'yellowRibbons',
      faceAcc: 'none',
      prop: 'laceBag',
    },
    {
      id: 'student',
      name: 'Sinh viên',
      gender: 'female',
      skin: '#FFE7DA',
      skinShadow: '#F0CAB7',
      hair: '#695147',
      hairShadow: '#4E3A32',
      hairStyle: 'bob',
      eyeTop: '#59443C',
      eyeBottom: '#A68777',
      mouthStyle: 'arc',
      outfit: 'studentUniform',
      outfitColors: { shirt: '#FFFDF8', vest: '#EAD9C4', skirt: '#98B7D4', shadow: '#7999B8', shoe: '#7A594B' },
      headAcc: 'none',
      faceAcc: 'roundGlasses',
      prop: 'books',
    },
    {
      id: 'idol',
      name: 'Idol',
      gender: 'female',
      skin: '#FFF0E6',
      skinShadow: '#F3D2C1',
      hair: '#F8DC92',
      hairShadow: '#DAB762',
      hairStyle: 'straightLong',
      eyeTop: '#5A89BD',
      eyeBottom: '#ADE0FF',
      mouthStyle: 'v',
      outfit: 'idolCardigan',
      outfitColors: { cardigan: '#F5C2D7', shadow: '#DD9BB7', shirt: '#FFFFFF', skirt: '#D2C3E8', shoe: '#E29EBA' },
      headAcc: 'pastelBow',
      faceAcc: 'none',
      prop: 'starMic',
    },
    {
      id: 'grandma',
      name: 'Bà cụ',
      gender: 'female',
      skin: '#FAE1D2',
      skinShadow: '#E8C3AE',
      hair: '#E5E0DC',
      hairShadow: '#C2BAB4',
      hairStyle: 'highBun',
      eyeTop: '#6B564A',
      eyeBottom: '#B09583',
      mouthStyle: 'arc',
      outfit: 'cozySweater',
      outfitColors: { main: '#D9A4A4', shadow: '#BC8282', collar: '#FFF6EB', skirt: '#DCD0C0', shoe: '#9A8478' },
      headAcc: 'jadePin',
      faceAcc: 'none',
      prop: 'teacup',
    },

    // --- 6 NHÂN VẬT NAM GỐC ---
    {
      id: 'developer',
      name: 'Lập trình viên',
      gender: 'male',
      skin: '#FFE5D6',
      skinShadow: '#EEC8B4',
      hair: '#4D474B',
      hairShadow: '#353034',
      hairStyle: 'partedMale',
      eyeTop: '#4A5768',
      eyeBottom: '#8EA4BD',
      mouthStyle: 'arc',
      outfit: 'sweaterVest',
      outfitColors: { shirt: '#FFFFFF', vest: '#92B9AE', shadow: '#709B8F', pants: '#7A716B', shoe: '#5F5149' },
      headAcc: 'none',
      faceAcc: 'none',
      prop: 'laptop',
    },
    {
      id: 'musician',
      name: 'Nhạc công',
      gender: 'male',
      skin: '#FFE8DA',
      skinShadow: '#F0CAB7',
      hair: '#F1CA78',
      hairShadow: '#CFA24E',
      hairStyle: 'fluffyMale',
      eyeTop: '#647755',
      eyeBottom: '#B2CA9B',
      mouthStyle: 'v',
      outfit: 'musicianJacket',
      outfitColors: { shirt: '#FAF4EA', jacket: '#A3C4DF', shadow: '#7FA3C2', pants: '#CBB292', shoe: '#8D6D58' },
      headAcc: 'headphones',
      faceAcc: 'none',
      prop: 'ukulele',
    },
    {
      id: 'baker',
      name: 'Thợ làm bánh',
      gender: 'male',
      skin: '#FFE6D5',
      skinShadow: '#EFC9B3',
      hair: '#8D6247',
      hairShadow: '#6D4831',
      hairStyle: 'shortMale',
      eyeTop: '#694A3A',
      eyeBottom: '#B88B70',
      mouthStyle: 'arc',
      outfit: 'bakerApron',
      outfitColors: { shirt: '#FFFFFF', apron: '#F7E9D4', shadow: '#DECBB0', scarf: '#E89286', pants: '#8A7467', shoe: '#6F5548' },
      headAcc: 'chefHat',
      faceAcc: 'none',
      prop: 'pastryTray',
    },
    {
      id: 'handyman',
      name: 'Thợ sửa chữa',
      gender: 'male',
      skin: '#F8D7C2',
      skinShadow: '#E3B99F',
      hair: '#684E3F',
      hairShadow: '#4B362A',
      hairStyle: 'shortMale',
      eyeTop: '#5E463A',
      eyeBottom: '#9E7D6A',
      mouthStyle: 'arc',
      outfit: 'workOveralls',
      outfitColors: { shirt: '#FFF7EC', main: '#82A2BF', shadow: '#6383A1', belt: '#A87C58', shoe: '#785845' },
      headAcc: 'backwardCap',
      faceAcc: 'none',
      prop: 'wrench',
    },
    {
      id: 'manager',
      name: 'Chú quản lý',
      gender: 'male',
      skin: '#F6D9C6',
      skinShadow: '#E2BCA4',
      hair: '#5B473D',
      hairShadow: '#413129',
      hairStyle: 'neatlyStyled',
      eyeTop: '#52443C',
      eyeBottom: '#8C7A70',
      mouthStyle: 'arc',
      outfit: 'pastelSuit',
      outfitColors: { jacket: '#D9CEBC', shadow: '#BEB19C', shirt: '#FFFFFF', tie: '#84A6C2', pants: '#B5A895', shoe: '#685245' },
      headAcc: 'none',
      faceAcc: 'sunglasses',
      prop: 'briefcase',
    },
    {
      id: 'cozyguy',
      name: 'Chàng trai Hoodie',
      gender: 'male',
      skin: '#FFE6D8',
      skinShadow: '#EFCAB6',
      hair: '#7E5A48',
      hairShadow: '#5D3F30',
      hairStyle: 'curlyMale',
      eyeTop: '#634B40',
      eyeBottom: '#B08F7D',
      mouthStyle: 'cat',
      outfit: 'hoodie',
      outfitColors: { main: '#EEA993', shadow: '#D48A73', strings: '#FFF9F2', pants: '#8DA6BC', shoe: '#EFE6DA' },
      headAcc: 'none',
      faceAcc: 'none',
      prop: 'cocoaMug',
    },

    // --- NHÂN VẬT CHÍNH: CHỦ NHÀ (12) ---
    {
      id: 'landlord',
      name: 'Chủ nhà',
      gender: 'female',
      skin: '#FFECE0',
      skinShadow: '#F2CEBC',
      hair: '#9B6B52',
      hairShadow: '#784E37',
      hairStyle: 'landlordWave',
      eyeTop: '#4F8470',
      eyeBottom: '#9EDAC0',
      mouthStyle: 'arc',
      outfit: 'landlordCape',
      outfitColors: { cape: '#A0CEB7', shadow: '#7CB096', shirt: '#FFFBF2', bottom: '#CFA07B', bag: '#C78C5E', gold: '#F4CC64', shoe: '#8C634E' },
      headAcc: 'pastelBeret',
      faceAcc: 'none',
      prop: 'goldKeys',
    },

    // ========================================================================
    // 6 MẪU NHÂN VẬT MỚI (13 -> 18)
    // ========================================================================
    // (13) Cô nàng công sở tóc búi củ tỏi, blazer kem, váy xếp ly, ly cà phê mang đi
    {
      id: 'officeLady',
      name: 'Cô nàng công sở',
      gender: 'female',
      skin: '#FFECE0',
      skinShadow: '#F1CDBC',
      hair: '#6E4F41',
      hairShadow: '#50372C',
      hairStyle: 'topKnotBun',
      eyeTop: '#5E473D',
      eyeBottom: '#B38F7B',
      mouthStyle: 'arc',
      outfit: 'officeBlazer',
      outfitColors: { blazer: '#F6ECD9', shadow: '#DECDB1', shirt: '#FFFFFF', skirt: '#BFA796', skirtShadow: '#A28977', shoe: '#7A5B4D' },
      headAcc: 'scrunchie',
      faceAcc: 'none',
      prop: 'takeawayCoffee',
    },

    // (14) Anh chàng huấn luyện viên Gym tóc vuốt dựng, tank-top thể thao & băng đô trán
    {
      id: 'gymCoach',
      name: 'HLV Gym',
      gender: 'male',
      skin: '#F9D9C4',
      skinShadow: '#E3BA9E',
      hair: '#4D3D37',
      hairShadow: '#332722',
      hairStyle: 'spikyMale',
      eyeTop: '#4E5E54',
      eyeBottom: '#95B5A1',
      mouthStyle: 'v',
      outfit: 'gymTankTop',
      outfitColors: { main: '#8DB882', shadow: '#6E9A64', stripe: '#FFF9F0', pants: '#6F7B88', shoe: '#E8A598' },
      headAcc: 'headband',
      faceAcc: 'none',
      prop: 'dumbbell',
    },

    // (15) Cô gái tiểu thư tóc xoăn sóng nước màu trà sữa đội mũ nồi pastel
    {
      id: 'milkTeaLady',
      name: 'Tiểu thư trà sữa',
      gender: 'female',
      skin: '#FFF0E6',
      skinShadow: '#F3D2C1',
      hair: '#D6B69C',
      hairShadow: '#B49174',
      hairStyle: 'waterWaveLong',
      eyeTop: '#8C6854',
      eyeBottom: '#E6BEA1',
      mouthStyle: 'arc',
      outfit: 'milkTeaDress',
      outfitColors: { main: '#F6DFDA', shadow: '#DFBDB5', collar: '#FFFDF9', ribbon: '#E8A8B4', shoe: '#B88D7A' },
      headAcc: 'pinkBeret',
      faceAcc: 'none',
      prop: 'pearlPurse',
    },

    // (16) Chú đầu bếp / nhà phê bình ẩm thực đeo kính gọng tròn mặc sơ mi kẻ caro
    {
      id: 'foodCritic',
      name: 'Phê bình ẩm thực',
      gender: 'male',
      skin: '#F7DAC6',
      skinShadow: '#E3BEA6',
      hair: '#6B5C55',
      hairShadow: '#4E413B',
      hairStyle: 'neatlyStyled',
      eyeTop: '#56473F',
      eyeBottom: '#9A8579',
      mouthStyle: 'arc',
      outfit: 'plaidShirt',
      outfitColors: { shirt: '#F7E7D5', plaidA: '#D99B8C', plaidB: '#95B5A6', pants: '#8A7A6E', belt: '#6B5244', shoe: '#694F41' },
      headAcc: 'none',
      faceAcc: 'roundGlasses',
      prop: 'tastingNote',
    },

    // (17) Bạn nữ streamer tóc buộc lệch hai bên màu tím pastel đeo tai nghe mèo
    {
      id: 'streamer',
      name: 'Nữ Streamer',
      gender: 'female',
      skin: '#FFF1E8',
      skinShadow: '#F2D2C3',
      hair: '#CCB4EA',
      hairShadow: '#A68AC9',
      hairStyle: 'asymTwintails',
      eyeTop: '#765D9E',
      eyeBottom: '#D6BEFF',
      mouthStyle: 'cat',
      outfit: 'streamerSweater',
      outfitColors: { main: '#FFF7FA', accent: '#F4B8D0', shadow: '#DF99B6', skirt: '#B6C9E8', shoe: '#C8AEE8' },
      headAcc: 'catHeadphones',
      faceAcc: 'none',
      prop: 'gamepad',
    },

    // (18) Anh chàng doanh nhân VIP tóc rẽ ngôi mượt mặc áo măng tô dài màu be
    {
      id: 'vipBusinessman',
      name: 'Doanh nhân VIP',
      gender: 'male',
      skin: '#FCE3D4',
      skinShadow: '#E8C4B0',
      hair: '#3E3330',
      hairShadow: '#261E1C',
      hairStyle: 'sleekParted',
      eyeTop: '#465466',
      eyeBottom: '#8EA6BF',
      mouthStyle: 'arc',
      outfit: 'trenchCoat',
      outfitColors: { coat: '#E5D3B8', shadow: '#C8B294', inner: '#6D625C', belt: '#B89A78', pants: '#7D746D', shoe: '#5A453B' },
      headAcc: 'none',
      faceAcc: 'none',
      prop: 'vipFolio',
    },
  ];

  // ==========================================================================
  // 2. BỘ NHỚ ĐỆM OFFSCREEN CANVAS & TIỆN ÍCH VẼ
  // ==========================================================================
  const cache = new Map();

  function createOffscreenCanvas(w, h) {
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      return c;
    }
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(w, h);
    }
    throw new Error('Không tìm thấy môi trường hỗ trợ Canvas.');
  }

  function applyOutline(ctx, width = LINE_W) {
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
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

  function getPose(frame) {
    switch (frame) {
      case 'idle2':
        return {
          bodyDy: 1.6,
          headDy: 2.0,
          bodyTilt: 0,
          headTilt: 0,
          lLeg: { dx: 0, dy: 0, rot: 0 },
          rLeg: { dx: 0, dy: 0, rot: 0 },
          lArmRot: 0.08,
          rArmRot: -0.08,
          isSit: false,
          isSleep: false,
          expression: 'normal',
          shadowScale: 1.02,
        };
      case 'walk1':
        return {
          bodyDy: -2.2,
          headDy: -2.6,
          bodyTilt: -0.032,
          headTilt: -0.02,
          lLeg: { dx: -3.2, dy: -4.2, rot: 0.14 },
          rLeg: { dx: 3.0, dy: 0.8, rot: -0.1 },
          lArmRot: -0.22,
          rArmRot: 0.24,
          isSit: false,
          isSleep: false,
          expression: 'normal',
          shadowScale: 0.92,
        };
      case 'walk2':
        return {
          bodyDy: -2.2,
          headDy: -2.6,
          bodyTilt: 0.032,
          headTilt: 0.02,
          lLeg: { dx: 3.0, dy: 0.8, rot: -0.1 },
          rLeg: { dx: -3.2, dy: -4.2, rot: 0.14 },
          lArmRot: 0.24,
          rArmRot: -0.22,
          isSit: false,
          isSleep: false,
          expression: 'normal',
          shadowScale: 0.92,
        };
      case 'sit':
        return {
          bodyDy: 10.5,
          headDy: 10.5,
          bodyTilt: 0,
          headTilt: 0.015,
          lLeg: { dx: -2, dy: 0, rot: 0 },
          rLeg: { dx: 2, dy: 0, rot: 0 },
          lArmRot: 0.16,
          rArmRot: -0.16,
          isSit: true,
          isSleep: false,
          expression: 'normal',
          shadowScale: 1.12,
        };
      case 'sleep':
        return {
          bodyDy: 4.5,
          headDy: 6.2,
          bodyTilt: 0.03,
          headTilt: 0.09,
          lLeg: { dx: 0, dy: 0, rot: 0 },
          rLeg: { dx: 0, dy: 0, rot: 0 },
          lArmRot: 0.18,
          rArmRot: -0.18,
          isSit: false,
          isSleep: true,
          expression: 'sleep',
          shadowScale: 1.04,
        };
      case 'happy':
        return {
          bodyDy: -2.5,
          headDy: -3.0,
          bodyTilt: 0,
          headTilt: -0.035,
          lLeg: { dx: 0, dy: 0, rot: 0 },
          rLeg: { dx: 0, dy: 0, rot: 0 },
          lArmRot: -0.35,
          rArmRot: 0.35,
          isSit: false,
          isSleep: false,
          expression: 'happy',
          shadowScale: 0.94,
        };
      case 'surprised':
        return {
          bodyDy: -1.8,
          headDy: -2.2,
          bodyTilt: 0,
          headTilt: 0.02,
          lLeg: { dx: 0, dy: 0, rot: 0 },
          rLeg: { dx: 0, dy: 0, rot: 0 },
          lArmRot: -0.26,
          rArmRot: 0.26,
          isSit: false,
          isSleep: false,
          expression: 'surprised',
          shadowScale: 0.95,
        };
      case 'idle':
      default:
        return {
          bodyDy: 0,
          headDy: 0,
          bodyTilt: 0,
          headTilt: 0,
          lLeg: { dx: 0, dy: 0, rot: 0 },
          rLeg: { dx: 0, dy: 0, rot: 0 },
          lArmRot: 0,
          rArmRot: 0,
          isSit: false,
          isSleep: false,
          expression: 'normal',
          shadowScale: 1.0,
        };
    }
  }

  // ==========================================================================
  // 3. VẼ BÓNG MẶT ĐẤT & TÓC LỚP SAU (BACK HAIR)
  // ==========================================================================
  function drawGroundShadow(ctx, cx, y, scale) {
    ctx.save();
    ctx.fillStyle = 'rgba(130, 108, 94, 0.17)';
    ctx.beginPath();
    ctx.ellipse(cx, y, 25 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBackHair(ctx, c, cx, cy) {
    ctx.save();
    ctx.fillStyle = c.hair;
    applyOutline(ctx);

    switch (c.hairStyle) {
      case 'wavyLong': {
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy - 6);
        ctx.bezierCurveTo(cx - 42, cy + 16, cx - 35, cy + 32, cx - 40, cy + 48);
        ctx.quadraticCurveTo(cx - 34, cy + 58, cx - 22, cy + 54);
        ctx.quadraticCurveTo(cx - 10, cy + 60, cx, cy + 55);
        ctx.quadraticCurveTo(cx + 12, cy + 60, cx + 23, cy + 54);
        ctx.quadraticCurveTo(cx + 35, cy + 58, cx + 40, cy + 47);
        ctx.bezierCurveTo(cx + 35, cy + 32, cx + 42, cy + 16, cx + 34, cy - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.hairShadow;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 38, 25, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = c.hairShadow;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 32, cy + 30);
        ctx.quadraticCurveTo(cx - 26, cy + 42, cx - 32, cy + 49);
        ctx.moveTo(cx + 32, cy + 30);
        ctx.quadraticCurveTo(cx + 26, cy + 42, cx + 32, cy + 49);
        ctx.stroke();
        break;
      }

      case 'waterWaveLong': {
        // Tóc xoăn sóng nước bồng bềnh màu trà sữa (Tiểu thư trà sữa)
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy - 6);
        ctx.bezierCurveTo(cx - 44, cy + 10, cx - 34, cy + 22, cx - 42, cy + 36);
        ctx.bezierCurveTo(cx - 46, cy + 48, cx - 35, cy + 58, cx - 25, cy + 60);
        ctx.quadraticCurveTo(cx - 12, cy + 65, cx, cy + 59);
        ctx.quadraticCurveTo(cx + 12, cy + 65, cx + 25, cy + 60);
        ctx.bezierCurveTo(cx + 35, cy + 58, cx + 46, cy + 48, cx + 42, cy + 36);
        ctx.bezierCurveTo(cx + 34, cy + 22, cx + 44, cy + 10, cx + 34, cy - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.hairShadow;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 43, 27, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Gợn sóng nước mềm 2 bên
        ctx.strokeStyle = c.hairShadow;
        ctx.lineWidth = 1.5;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(cx + side * 34, cy + 16);
          ctx.bezierCurveTo(cx + side * 28, cy + 28, cx + side * 39, cy + 38, cx + side * 32, cy + 52);
          ctx.stroke();
        }
        break;
      }

      case 'twintails': {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(cx + side * 26, cy - 10);
          ctx.bezierCurveTo(
            cx + side * 48, cy - 12,
            cx + side * 50, cy + 18,
            cx + side * 42, cy + 38
          );
          ctx.quadraticCurveTo(cx + side * 34, cy + 44, cx + side * 29, cy + 33);
          ctx.bezierCurveTo(
            cx + side * 33, cy + 18,
            cx + side * 30, cy + 4,
            cx + side * 23, cy
          );
          ctx.closePath();
          ctx.fillStyle = c.hair;
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = c.hairShadow;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + side * 35, cy + 4);
          ctx.quadraticCurveTo(cx + side * 41, cy + 18, cx + side * 36, cy + 32);
          ctx.stroke();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 33, 0, Math.PI * 2);
        ctx.fillStyle = c.hair;
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'asymTwintails': {
        // Tóc buộc lệch hai bên năng động của Nữ Streamer (bên trái cao dài bồng bềnh, bên phải buộc thấp gọn)
        // Đuôi trái cao & dày
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy - 14);
        ctx.bezierCurveTo(cx - 52, cy - 18, cx - 54, cy + 16, cx - 44, cy + 46);
        ctx.quadraticCurveTo(cx - 35, cy + 54, cx - 29, cy + 40);
        ctx.bezierCurveTo(cx - 34, cy + 20, cx - 31, cy + 4, cx - 23, cy - 3);
        ctx.closePath();
        ctx.fillStyle = c.hair;
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = c.hairShadow;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx - 38, cy);
        ctx.quadraticCurveTo(cx - 44, cy + 20, cx - 37, cy + 39);
        ctx.stroke();
        ctx.restore();

        // Đuôi phải buộc thấp & ngắn hơn tạo nét lệch cá tính
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx + 27, cy + 3);
        ctx.bezierCurveTo(cx + 45, cy + 5, cx + 47, cy + 26, cx + 38, cy + 38);
        ctx.quadraticCurveTo(cx + 31, cy + 42, cx + 27, cy + 31);
        ctx.quadraticCurveTo(cx + 30, cy + 19, cx + 23, cy + 12);
        ctx.closePath();
        ctx.fillStyle = c.hair;
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Nền tóc sau đầu
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 33, 0, Math.PI * 2);
        ctx.fillStyle = c.hair;
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'bob': {
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy - 4);
        ctx.quadraticCurveTo(cx - 37, cy + 20, cx - 28, cy + 31);
        ctx.quadraticCurveTo(cx, cy + 37, cx + 28, cy + 31);
        ctx.quadraticCurveTo(cx + 37, cy + 20, cx + 34, cy - 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.hairShadow;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 25, 24, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'straightLong': {
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy - 8);
        ctx.bezierCurveTo(cx - 38, cy + 20, cx - 39, cy + 46, cx - 34, cy + 60);
        ctx.quadraticCurveTo(cx - 18, cy + 65, cx, cy + 62);
        ctx.quadraticCurveTo(cx + 18, cy + 65, cx + 34, cy + 60);
        ctx.bezierCurveTo(cx + 39, cy + 46, cx + 38, cy + 20, cx + 34, cy - 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.hairShadow;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 45, 27, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'highBun': {
        ctx.beginPath();
        ctx.arc(cx, cy - 34, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = c.hairShadow;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 34, 8.5, 0.3, Math.PI * 1.45);
        ctx.stroke();
        applyOutline(ctx);
        ctx.fillStyle = c.hair;
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 32.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'topKnotBun': {
        // Búi củ tỏi tròn đầy trên đỉnh đầu + tóc gáy gọn (Cô nàng công sở)
        ctx.beginPath();
        ctx.arc(cx, cy - 37, 15.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Lọn xoắn nhỏ bên trong củ tỏi
        ctx.strokeStyle = c.hairShadow;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 37, 9.5, -0.4, Math.PI * 1.15);
        ctx.stroke();
        // Sợi tóc mai buông lơi nhẹ sau gáy
        applyOutline(ctx);
        ctx.fillStyle = c.hair;
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 32.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'landlordWave': {
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy - 6);
        ctx.bezierCurveTo(cx - 39, cy + 14, cx - 38, cy + 32, cx - 30, cy + 42);
        ctx.quadraticCurveTo(cx - 16, cy + 47, cx, cy + 44);
        ctx.quadraticCurveTo(cx + 16, cy + 47, cx + 30, cy + 42);
        ctx.bezierCurveTo(cx + 38, cy + 32, cx + 39, cy + 14, cx + 34, cy - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c.hairShadow;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 33, 25, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'spikyMale': {
        // Tóc vuốt dựng thể thao năng động (HLV Gym)
        ctx.beginPath();
        ctx.moveTo(cx - 32, cy + 4);
        ctx.lineTo(cx - 35, cy - 16);
        ctx.lineTo(cx - 25, cy - 31);
        ctx.lineTo(cx - 15, cy - 25);
        ctx.lineTo(cx - 8, cy - 42);
        ctx.lineTo(cx + 1, cy - 30);
        ctx.lineTo(cx + 10, cy - 43);
        ctx.lineTo(cx + 17, cy - 27);
        ctx.lineTo(cx + 28, cy - 33);
        ctx.lineTo(cx + 35, cy - 15);
        ctx.lineTo(cx + 32, cy + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'curlyMale': {
        const puffs = [
          [-26, -16, 12], [-31, -2, 11], [-27, 11, 10],
          [26, -16, 12], [31, -2, 11], [27, 11, 10],
          [0, -28, 14], [-15, -25, 13], [15, -25, 13],
        ];
        ctx.beginPath();
        ctx.arc(cx, cy - 3, 31, 0, Math.PI * 2);
        ctx.fill();
        for (const [ox, oy, r] of puffs) {
          ctx.beginPath();
          ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      default: {
        ctx.beginPath();
        ctx.ellipse(cx, cy - 3, 33, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  // ==========================================================================
  // 4. CHÂN & GIÀY (ĐỨNG / ĐI BỘ / NGỒI)
  // ==========================================================================
  const PANTS_OUTFITS = new Set([
    'sweaterVest', 'musicianJacket', 'bakerApron', 'workOveralls',
    'pastelSuit', 'hoodie', 'gymTankTop', 'plaidShirt', 'trenchCoat',
  ]);

  function drawLegsAndShoes(ctx, c, cx, hipY, pose) {
    const shoeColor = c.outfitColors.shoe || '#7D5E4F';
    const legSkin = c.skin;
    const isPants = PANTS_OUTFITS.has(c.outfit);
    const pantsColor = c.outfitColors.pants || c.outfitColors.main || '#8A9BB0';

    ctx.save();
    applyOutline(ctx);

    if (pose.isSit) {
      for (const side of [-1, 1]) {
        const lx = cx + side * 10.5;
        const ly = hipY + 9;
        ctx.fillStyle = isPants ? pantsColor : legSkin;
        roundedRectPath(ctx, lx - 5.2, ly - 5, 10.4, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = shoeColor;
        ctx.beginPath();
        ctx.ellipse(lx + side * 1.5, ly + 8, 6.8, 5.2, side * 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,250,244,0.65)';
        ctx.beginPath();
        ctx.ellipse(lx + side * 1.5, ly + 9.2, 4.2, 2.2, side * 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const legs = [
      { side: -1, mod: pose.lLeg },
      { side: 1, mod: pose.rLeg },
    ];

    for (const { side, mod } of legs) {
      ctx.save();
      const baseX = cx + side * 8.5 + mod.dx;
      const baseY = hipY + mod.dy;
      ctx.translate(baseX, baseY);
      ctx.rotate(mod.rot);

      ctx.fillStyle = isPants ? pantsColor : legSkin;
      roundedRectPath(ctx, -4.6, -2, 9.2, 15, 4.2);
      ctx.fill();
      ctx.stroke();

      if (!isPants) {
        ctx.fillStyle = '#FFFDF9';
        roundedRectPath(ctx, -4.5, 7, 9.0, 6.5, 2.5);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = shoeColor;
      ctx.beginPath();
      ctx.ellipse(side * 1.2, 15.2, 6.8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (c.gender === 'female') {
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(side * 1.4, 14.3, 3.2, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,250,242,0.75)';
        ctx.beginPath();
        ctx.ellipse(side * 1.5, 17.5, 4.8, 1.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 5. TRANG PHỤC CHI TIẾT (12 MẪU CŨ + 6 MẪU MỚI)
  // ==========================================================================
  function drawOutfit(ctx, c, cx, topY) {
    const col = c.outfitColors;
    ctx.save();
    applyOutline(ctx);

    ctx.fillStyle = c.skinShadow;
    roundedRectPath(ctx, cx - 4.5, topY - 4, 9, 8, 3);
    ctx.fill();

    switch (c.outfit) {
      case 'overallsDress': {
        ctx.fillStyle = col.shirt;
        ctx.beginPath();
        ctx.moveTo(cx - 15, topY + 2);
        ctx.lineTo(cx + 15, topY + 2);
        ctx.lineTo(cx + 18, topY + 20);
        ctx.lineTo(cx - 18, topY + 20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.main;
        ctx.beginPath();
        ctx.moveTo(cx - 12, topY + 11);
        ctx.lineTo(cx + 12, topY + 11);
        ctx.lineTo(cx + 22, topY + 41);
        ctx.quadraticCurveTo(cx, topY + 45, cx - 22, topY + 41);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.main;
        roundedRectPath(ctx, cx - 12.5, topY + 2, 4.5, 11, 2);
        ctx.fill(); ctx.stroke();
        roundedRectPath(ctx, cx + 8, topY + 2, 4.5, 11, 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.accent;
        for (const bx of [cx - 10.2, cx + 10.2]) {
          ctx.beginPath(); ctx.arc(bx, topY + 12, 2.1, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = col.shadow;
        roundedRectPath(ctx, cx - 6, topY + 17, 12, 8.5, 3);
        ctx.fill();
        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 8, topY + 31); ctx.lineTo(cx - 11, topY + 41);
        ctx.moveTo(cx + 8, topY + 31); ctx.lineTo(cx + 11, topY + 41);
        ctx.stroke();
        break;
      }

      case 'peterPanDress': {
        ctx.fillStyle = col.main;
        ctx.beginPath();
        ctx.moveTo(cx - 14, topY + 2);
        ctx.lineTo(cx + 14, topY + 2);
        ctx.lineTo(cx + 24, topY + 41);
        ctx.quadraticCurveTo(cx, topY + 46, cx - 24, topY + 41);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx - 21, topY + 38.5);
        ctx.quadraticCurveTo(cx, topY + 43, cx + 21, topY + 38.5);
        ctx.stroke();

        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 7, topY + 24); ctx.lineTo(cx - 11, topY + 38);
        ctx.moveTo(cx, topY + 25); ctx.lineTo(cx, topY + 39);
        ctx.moveTo(cx + 7, topY + 24); ctx.lineTo(cx + 11, topY + 38);
        ctx.stroke();

        applyOutline(ctx, 1.8);
        ctx.fillStyle = col.collar;
        ctx.beginPath();
        ctx.ellipse(cx - 6.5, topY + 5.5, 6.8, 4.2, -0.25, 0, Math.PI * 2);
        ctx.ellipse(cx + 6.5, topY + 5.5, 6.8, 4.2, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.ellipse(cx - 3.5, topY + 10, 3.6, 2.2, -0.2, 0, Math.PI * 2);
        ctx.ellipse(cx + 3.5, topY + 10, 3.6, 2.2, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'studentUniform': {
        ctx.fillStyle = col.skirt;
        ctx.beginPath();
        ctx.moveTo(cx - 15, topY + 22);
        ctx.lineTo(cx + 15, topY + 22);
        ctx.lineTo(cx + 21, topY + 40);
        ctx.quadraticCurveTo(cx, topY + 43, cx - 21, topY + 40);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.5;
        for (const px of [-9, -3, 3, 9]) {
          ctx.beginPath();
          ctx.moveTo(cx + px, topY + 25);
          ctx.lineTo(cx + px * 1.35, topY + 39);
          ctx.stroke();
        }
        applyOutline(ctx);
        ctx.fillStyle = col.vest;
        roundedRectPath(ctx, cx - 15, topY + 2, 30, 23, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = col.shirt;
        ctx.beginPath();
        ctx.moveTo(cx - 9, topY + 1);
        ctx.lineTo(cx, topY + 11);
        ctx.lineTo(cx + 9, topY + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'idolCardigan': {
        ctx.fillStyle = col.skirt;
        ctx.beginPath();
        ctx.moveTo(cx - 15, topY + 23);
        ctx.lineTo(cx + 15, topY + 23);
        ctx.lineTo(cx + 22, topY + 40);
        ctx.quadraticCurveTo(cx, topY + 43, cx - 22, topY + 40);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.cardigan;
        roundedRectPath(ctx, cx - 16, topY + 2, 32, 26, 7);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.shirt;
        ctx.beginPath();
        ctx.moveTo(cx - 7, topY + 2);
        ctx.lineTo(cx + 7, topY + 2);
        ctx.lineTo(cx + 4, topY + 27);
        ctx.lineTo(cx - 4, topY + 27);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFDF9';
        for (const by of [topY + 12, topY + 18, topY + 23.5]) {
          ctx.beginPath(); ctx.arc(cx - 7.2, by, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#F79EC2';
        ctx.beginPath();
        ctx.arc(cx, topY + 6.5, 2.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'cozySweater': {
        ctx.fillStyle = col.skirt;
        ctx.beginPath();
        ctx.moveTo(cx - 15, topY + 23);
        ctx.lineTo(cx + 15, topY + 23);
        ctx.lineTo(cx + 21, topY + 42);
        ctx.quadraticCurveTo(cx, topY + 45, cx - 21, topY + 42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.main;
        roundedRectPath(ctx, cx - 16.5, topY + 2, 33, 27, 8);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 7); ctx.lineTo(cx, topY + 28);
        ctx.moveTo(cx - 9, topY + 10); ctx.lineTo(cx - 9, topY + 25);
        ctx.moveTo(cx + 9, topY + 10); ctx.lineTo(cx + 9, topY + 25);
        ctx.stroke();

        applyOutline(ctx, 1.8);
        ctx.fillStyle = col.collar;
        ctx.beginPath();
        ctx.ellipse(cx, topY + 4.5, 10, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#8C624A';
        for (const by of [topY + 12, topY + 18.5, topY + 24.5]) {
          ctx.beginPath(); ctx.arc(cx, by, 1.9, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'sweaterVest': {
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14.5, topY + 24, 29, 13, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.vest;
        roundedRectPath(ctx, cx - 15.5, topY + 2, 31, 26, 6);
        ctx.fill(); ctx.stroke();

        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - 8, topY + 16); ctx.lineTo(cx, topY + 22); ctx.lineTo(cx + 8, topY + 16);
        ctx.stroke();

        applyOutline(ctx, 1.8);
        ctx.fillStyle = col.shirt;
        ctx.beginPath();
        ctx.moveTo(cx - 9, topY + 1.5);
        ctx.lineTo(cx, topY + 12);
        ctx.lineTo(cx + 9, topY + 1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'musicianJacket': {
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14.5, topY + 25, 29, 12, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.jacket;
        roundedRectPath(ctx, cx - 16.5, topY + 2, 33, 27, 7);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.shirt;
        roundedRectPath(ctx, cx - 6.5, topY + 1, 13, 27, 3);
        ctx.fill(); ctx.stroke();

        ctx.strokeStyle = '#DDD2C0';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 5, topY + 5); ctx.lineTo(cx + 5, topY + 5);
        ctx.stroke();
        break;
      }

      case 'bakerApron': {
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14.5, topY + 25, 29, 12, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.shirt;
        roundedRectPath(ctx, cx - 15.5, topY + 2, 31, 25, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.apron;
        ctx.beginPath();
        ctx.moveTo(cx - 11, topY + 9);
        ctx.lineTo(cx + 11, topY + 9);
        ctx.lineTo(cx + 16, topY + 37);
        ctx.lineTo(cx - 16, topY + 37);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.shadow;
        roundedRectPath(ctx, cx - 7.5, topY + 23, 15, 8, 2.5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.scarf;
        ctx.beginPath();
        ctx.moveTo(cx - 10, topY + 2);
        ctx.quadraticCurveTo(cx, topY + 11, cx + 10, topY + 2);
        ctx.lineTo(cx + 5, topY + 10);
        ctx.lineTo(cx - 5, topY + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'workOveralls': {
        ctx.fillStyle = col.shirt;
        roundedRectPath(ctx, cx - 15.5, topY + 2, 31, 20, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.main;
        roundedRectPath(ctx, cx - 15, topY + 10, 30, 27, 5);
        ctx.fill(); ctx.stroke();

        roundedRectPath(ctx, cx - 12, topY + 2, 4.5, 11, 2);
        ctx.fill(); ctx.stroke();
        roundedRectPath(ctx, cx + 7.5, topY + 2, 4.5, 11, 2);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.belt;
        roundedRectPath(ctx, cx - 15.5, topY + 23, 31, 5.5, 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ECC56B';
        roundedRectPath(ctx, cx - 3.5, topY + 23.2, 7, 5, 1.5);
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'pastelSuit': {
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14.5, topY + 25, 29, 12, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.jacket;
        roundedRectPath(ctx, cx - 16.5, topY + 2, 33, 28, 6);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.shirt;
        ctx.beginPath();
        ctx.moveTo(cx - 8, topY + 2);
        ctx.lineTo(cx + 8, topY + 2);
        ctx.lineTo(cx, topY + 19);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.tie;
        ctx.beginPath();
        ctx.moveTo(cx - 2.4, topY + 4);
        ctx.lineTo(cx + 2.4, topY + 4);
        ctx.lineTo(cx + 3.2, topY + 15);
        ctx.lineTo(cx, topY + 18.5);
        ctx.lineTo(cx - 3.2, topY + 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFDF8';
        ctx.fillRect(cx + 6.5, topY + 11, 5.5, 2.4);
        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 10, topY + 6); ctx.lineTo(cx - 3, topY + 17);
        ctx.moveTo(cx + 10, topY + 6); ctx.lineTo(cx + 3, topY + 17);
        ctx.stroke();
        break;
      }

      case 'hoodie': {
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14.5, topY + 26, 29, 11, 4);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.main;
        roundedRectPath(ctx, cx - 17.5, topY + 2, 35, 28, 9);
        ctx.fill(); ctx.stroke();

        ctx.fillStyle = col.shadow;
        ctx.beginPath();
        ctx.ellipse(cx, topY + 5, 11.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.shadow;
        ctx.beginPath();
        ctx.moveTo(cx - 10, topY + 18);
        ctx.lineTo(cx + 10, topY + 18);
        ctx.lineTo(cx + 12.5, topY + 27);
        ctx.lineTo(cx - 12.5, topY + 27);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = col.strings;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(cx - 4, topY + 7); ctx.lineTo(cx - 4.5, topY + 15.5);
        ctx.moveTo(cx + 4, topY + 7); ctx.lineTo(cx + 4.5, topY + 15.5);
        ctx.stroke();
        break;
      }

      case 'landlordCape': {
        ctx.fillStyle = col.bottom;
        ctx.beginPath();
        ctx.moveTo(cx - 15, topY + 23);
        ctx.lineTo(cx + 15, topY + 23);
        ctx.lineTo(cx + 20, topY + 41);
        ctx.quadraticCurveTo(cx, topY + 44, cx - 20, topY + 41);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.shirt;
        roundedRectPath(ctx, cx - 14.5, topY + 2, 29, 24, 6);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = col.bag;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(cx - 11, topY + 3);
        ctx.lineTo(cx + 14, topY + 28);
        ctx.stroke();
        applyOutline(ctx, 1.3);
        ctx.beginPath();
        ctx.moveTo(cx - 12.5, topY + 4); ctx.lineTo(cx + 12.5, topY + 29);
        ctx.stroke();

        applyOutline(ctx);
        ctx.fillStyle = col.cape;
        ctx.beginPath();
        ctx.moveTo(cx - 12, topY + 2);
        ctx.lineTo(cx + 12, topY + 2);
        ctx.quadraticCurveTo(cx + 25, topY + 12, cx + 23, topY + 23);
        ctx.quadraticCurveTo(cx + 10, topY + 27, cx + 2, topY + 20);
        ctx.lineTo(cx, topY + 12);
        ctx.lineTo(cx - 2, topY + 20);
        ctx.quadraticCurveTo(cx - 10, topY + 27, cx - 23, topY + 23);
        ctx.quadraticCurveTo(cx - 25, topY + 12, cx - 12, topY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.gold;
        ctx.beginPath();
        ctx.arc(cx, topY + 7.5, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = col.bag;
        roundedRectPath(ctx, cx + 8, topY + 24, 15, 13, 4);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 8, topY + 28.5);
        ctx.quadraticCurveTo(cx + 15.5, topY + 33, cx + 23, topY + 28.5);
        ctx.stroke();
        ctx.fillStyle = col.gold;
        ctx.beginPath();
        ctx.arc(cx + 15.5, topY + 30.8, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      // --- 6 TRANG PHỤC MỚI ---
      case 'officeBlazer': {
        // (13) Chân váy xếp ly thanh lịch + Áo blazer kem ve cổ mở
        ctx.fillStyle = col.skirt;
        ctx.beginPath();
        ctx.moveTo(cx - 15, topY + 22);
        ctx.lineTo(cx + 15, topY + 22);
        ctx.lineTo(cx + 22, topY + 41);
        ctx.quadraticCurveTo(cx, topY + 44, cx - 22, topY + 41);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Nếp xếp ly chân váy
        ctx.strokeStyle = col.skirtShadow;
        ctx.lineWidth = 1.4;
        for (const px of [-10, -4, 4, 10]) {
          ctx.beginPath();
          ctx.moveTo(cx + px, topY + 25);
          ctx.lineTo(cx + px * 1.35, topY + 40);
          ctx.stroke();
        }

        // Áo blazer kem
        applyOutline(ctx);
        ctx.fillStyle = col.blazer;
        roundedRectPath(ctx, cx - 16.5, topY + 2, 33, 25, 6);
        ctx.fill();
        ctx.stroke();

        // Áo trắng mặc trong cổ tròn
        ctx.fillStyle = col.shirt;
        ctx.beginPath();
        ctx.moveTo(cx - 7, topY + 2);
        ctx.lineTo(cx + 7, topY + 2);
        ctx.lineTo(cx + 3.5, topY + 26);
        ctx.lineTo(cx - 3.5, topY + 26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ve áo blazer & cúc gỗ đôi
        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - 10, topY + 5); ctx.lineTo(cx - 4.5, topY + 15);
        ctx.moveTo(cx + 10, topY + 5); ctx.lineTo(cx + 4.5, topY + 15);
        ctx.stroke();
        ctx.fillStyle = '#9E7B5F';
        ctx.beginPath();
        ctx.arc(cx - 7, topY + 19, 1.8, 0, Math.PI * 2);
        ctx.arc(cx + 7, topY + 19, 1.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'gymTankTop': {
        // (14) Quần thể thao + Áo tank-top xanh xô thơm có sọc thể thao & số áo
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14.5, topY + 24, 29, 13, 4);
        ctx.fill();
        ctx.stroke();

        // Áo tank-top khoét vai năng động
        ctx.fillStyle = col.main;
        ctx.beginPath();
        ctx.moveTo(cx - 11, topY + 2);
        ctx.lineTo(cx - 5, topY + 2);
        ctx.quadraticCurveTo(cx, topY + 9, cx + 5, topY + 2);
        ctx.lineTo(cx + 11, topY + 2);
        ctx.lineTo(cx + 15.5, topY + 10);
        ctx.lineTo(cx + 15, topY + 26);
        ctx.lineTo(cx - 15, topY + 26);
        ctx.lineTo(cx - 15.5, topY + 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đường sọc thể thao ngang ngực & dây rút quần
        ctx.fillStyle = col.stripe;
        ctx.fillRect(cx - 14, topY + 13, 28, 4.5);
        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - 14, topY + 13); ctx.lineTo(cx + 14, topY + 13);
        ctx.moveTo(cx - 14, topY + 17.5); ctx.lineTo(cx + 14, topY + 17.5);
        ctx.stroke();

        ctx.strokeStyle = '#FFFDF9';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 2.5, topY + 26); ctx.lineTo(cx - 3.5, topY + 32);
        ctx.moveTo(cx + 2.5, topY + 26); ctx.lineTo(cx + 3.5, topY + 32);
        ctx.stroke();
        break;
      }

      case 'milkTeaDress': {
        // (15) Váy tiểu thư trà sữa 2 tầng bèo mềm + nơ eo hồng phấn
        ctx.fillStyle = col.main;
        ctx.beginPath();
        ctx.moveTo(cx - 14, topY + 2);
        ctx.lineTo(cx + 14, topY + 2);
        ctx.lineTo(cx + 24, topY + 42);
        ctx.quadraticCurveTo(cx, topY + 46, cx - 24, topY + 42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đường bèo tầng váy giữa
        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - 19, topY + 30);
        ctx.quadraticCurveTo(cx - 10, topY + 34, cx, topY + 31);
        ctx.quadraticCurveTo(cx + 10, topY + 34, cx + 19, topY + 30);
        ctx.stroke();

        // Cổ yếm ren trắng hình vỏ sò
        applyOutline(ctx, 1.7);
        ctx.fillStyle = col.collar;
        ctx.beginPath();
        ctx.moveTo(cx - 12, topY + 2);
        ctx.quadraticCurveTo(cx - 6, topY + 12, cx, topY + 9);
        ctx.quadraticCurveTo(cx + 6, topY + 12, cx + 12, topY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đai nơ hồng phấn ngang eo
        ctx.fillStyle = col.ribbon;
        roundedRectPath(ctx, cx - 15.5, topY + 18, 31, 4.5, 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx - 4, topY + 20.2, 4.2, 2.5, -0.2, 0, Math.PI * 2);
        ctx.ellipse(cx + 4, topY + 20.2, 4.2, 2.5, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'plaidShirt': {
        // (16) Áo sơ mi kẻ caro ấm áp + thắt lưng da & quần tây
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14.5, topY + 25, 29, 12, 4);
        ctx.fill();
        ctx.stroke();

        // Thân sơ mi cắt clip để kẻ sọc caro gọn gàng
        ctx.save();
        roundedRectPath(ctx, cx - 16, topY + 2, 32, 25, 6);
        ctx.fillStyle = col.shirt;
        ctx.fill();
        ctx.clip();

        // Sọc caro dọc & ngang pastel
        ctx.fillStyle = 'rgba(217, 155, 140, 0.35)';
        for (const sx of [-11, -1, 9]) {
          ctx.fillRect(cx + sx, topY + 2, 4, 26);
        }
        ctx.fillStyle = 'rgba(149, 181, 166, 0.35)';
        for (const sy of [8, 16, 23]) {
          ctx.fillRect(cx - 16, topY + sy, 32, 3.5);
        }
        ctx.restore();

        applyOutline(ctx);
        roundedRectPath(ctx, cx - 16, topY + 2, 32, 25, 6);
        ctx.stroke();

        // Cổ sơ mi nhọn + cúc áo
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.moveTo(cx - 9, topY + 2); ctx.lineTo(cx - 3, topY + 9); ctx.lineTo(cx, topY + 4);
        ctx.lineTo(cx + 3, topY + 9); ctx.lineTo(cx + 9, topY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Thắt lưng da nhỏ
        ctx.fillStyle = col.belt;
        roundedRectPath(ctx, cx - 15, topY + 24.5, 30, 4, 1.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ECC56B';
        ctx.fillRect(cx - 2.5, topY + 25, 5, 3);
        break;
      }

      case 'streamerSweater': {
        // (17) Chân váy xếp ly xanh pastel + Áo sweater oversized gamer có hình tai mèo/trái tim
        ctx.fillStyle = col.skirt;
        ctx.beginPath();
        ctx.moveTo(cx - 15, topY + 24);
        ctx.lineTo(cx + 15, topY + 24);
        ctx.lineTo(cx + 22, topY + 40);
        ctx.quadraticCurveTo(cx, topY + 43, cx - 22, topY + 40);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Áo sweater oversized trắng kem phối viền hồng
        ctx.fillStyle = col.main;
        roundedRectPath(ctx, cx - 17.5, topY + 2, 35, 26, 9);
        ctx.fill();
        ctx.stroke();

        // Cổ áo & bo gấu hồng pastel
        ctx.fillStyle = col.accent;
        ctx.beginPath();
        ctx.ellipse(cx, topY + 4.5, 9.5, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        roundedRectPath(ctx, cx - 16.5, topY + 23.5, 33, 4.5, 2.2);
        ctx.fill();
        ctx.stroke();

        // Icon trái tim / pixel nhỏ dễ thương trước ngực
        ctx.fillStyle = col.shadow;
        ctx.beginPath();
        ctx.arc(cx - 2.5, topY + 13.5, 2.6, 0, Math.PI * 2);
        ctx.arc(cx + 2.5, topY + 13.5, 2.6, 0, Math.PI * 2);
        ctx.moveTo(cx - 4.8, topY + 14.5);
        ctx.lineTo(cx, topY + 19.5);
        ctx.lineTo(cx + 4.8, topY + 14.5);
        ctx.fill();
        break;
      }

      case 'trenchCoat': {
        // (18) Áo măng tô dài màu be thanh lịch của Doanh nhân VIP
        // Quần tây bên dưới
        ctx.fillStyle = col.pants;
        roundedRectPath(ctx, cx - 14, topY + 28, 28, 11, 4);
        ctx.fill();
        ctx.stroke();

        // Thân áo măng tô dài dáng chữ A nhẹ phủ gần xuống gối
        ctx.fillStyle = col.coat;
        ctx.beginPath();
        ctx.moveTo(cx - 16, topY + 2);
        ctx.lineTo(cx + 16, topY + 2);
        ctx.lineTo(cx + 21, topY + 41);
        ctx.quadraticCurveTo(cx, topY + 44, cx - 21, topY + 41);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Áo cổ lọ sẫm bên trong
        ctx.fillStyle = col.inner;
        ctx.beginPath();
        ctx.moveTo(cx - 7.5, topY + 1);
        ctx.lineTo(cx + 7.5, topY + 1);
        ctx.lineTo(cx, topY + 17);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Ve áo măng tô bản lớn
        ctx.fillStyle = col.shadow;
        ctx.beginPath();
        ctx.moveTo(cx - 12, topY + 3); ctx.lineTo(cx - 4, topY + 16); ctx.lineTo(cx - 14, topY + 14);
        ctx.closePath();
        ctx.moveTo(cx + 12, topY + 3); ctx.lineTo(cx + 4, topY + 16); ctx.lineTo(cx + 14, topY + 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Đường xẻ vạt giữa & 2 hàng cúc nâu
        ctx.strokeStyle = col.shadow;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, topY + 17); ctx.lineTo(cx, topY + 42);
        ctx.stroke();

        ctx.fillStyle = '#6B5244';
        for (const by of [topY + 19, topY + 29]) {
          ctx.beginPath();
          ctx.arc(cx - 5.5, by, 1.7, 0, Math.PI * 2);
          ctx.arc(cx + 5.5, by, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }

        // Đai thắt eo áo măng tô có khóa vàng đồng
        applyOutline(ctx, 1.6);
        ctx.fillStyle = col.belt;
        roundedRectPath(ctx, cx - 17, topY + 22, 34, 4.5, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E8C068';
        roundedRectPath(ctx, cx - 3, topY + 22, 6, 4.5, 1.2);
        ctx.fill();
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  // ==========================================================================
  // 6. TAY & PHỤ KIỆN CẦM TAY (PROPS)
  // ==========================================================================
  function getSleeveColor(c) {
    if (c.outfit === 'gymTankTop') return c.skin; // Áo tank-top không tay
    const col = c.outfitColors;
    return col.coat || col.blazer || col.cardigan || col.jacket || col.cape || col.shirt || col.main || '#FFFFFF';
  }

  function drawArmsAndProp(ctx, c, cx, shoulderY, pose) {
    const sleeveColor = getSleeveColor(c);
    const isSleeveless = c.outfit === 'gymTankTop';

    // Tay trái
    ctx.save();
    ctx.translate(cx - 16.5, shoulderY);
    ctx.rotate(pose.lArmRot + 0.12);
    applyOutline(ctx);
    ctx.fillStyle = sleeveColor;
    roundedRectPath(ctx, -4.5, -2, 9, 14.5, 4.5);
    ctx.fill();
    ctx.stroke();
    // Băng cổ tay thể thao cho HLV Gym
    if (isSleeveless) {
      ctx.fillStyle = '#FFF9F0';
      roundedRectPath(ctx, -4.4, 8, 8.8, 3.6, 1.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(0, 14.5, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Tay phải
    ctx.save();
    ctx.translate(cx + 16.5, shoulderY);
    ctx.rotate(pose.rArmRot - 0.12);
    applyOutline(ctx);
    ctx.fillStyle = sleeveColor;
    roundedRectPath(ctx, -4.5, -2, 9, 14.5, 4.5);
    ctx.fill();
    ctx.stroke();
    if (isSleeveless) {
      ctx.fillStyle = '#FFF9F0';
      roundedRectPath(ctx, -4.4, 8, 8.8, 3.6, 1.5);
      ctx.fill();
      ctx.stroke();
    }

    if (c.prop && c.prop !== 'books' && c.prop !== 'ukulele' && c.prop !== 'gamepad') {
      drawProp(ctx, c.prop, 2, 14.5);
    }

    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(0, 14.5, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (c.prop === 'books' || c.prop === 'ukulele' || c.prop === 'gamepad') {
      ctx.save();
      ctx.translate(cx, shoulderY + 13);
      drawProp(ctx, c.prop, 0, 0);
      ctx.restore();
    }
  }

  function drawProp(ctx, prop, x, y) {
    ctx.save();
    ctx.translate(x, y);
    applyOutline(ctx, 1.8);

    switch (prop) {
      case 'palette': {
        ctx.fillStyle = '#E4C094';
        ctx.beginPath();
        ctx.ellipse(4, 0, 11.5, 8.8, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FAF6F0';
        ctx.beginPath(); ctx.arc(0, 2.5, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const dots = [
          [2, -4, '#F59BB3'], [7.5, -4, '#FCE084'],
          [10.5, 0, '#96D9BE'], [7.5, 4.2, '#9DC6EC'],
        ];
        for (const [dx, dy, col] of dots) {
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(dx, dy, 2.1, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'laceBag': {
        ctx.strokeStyle = '#D5A76E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(4, 1, 5.2, Math.PI, 0);
        ctx.stroke();
        applyOutline(ctx, 1.8);
        ctx.fillStyle = '#FFF5DF';
        roundedRectPath(ctx, -3, 2, 14, 11, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F7C96F';
        ctx.beginPath(); ctx.arc(4, 6.2, 2.2, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'books': {
        ctx.rotate(-0.08);
        ctx.fillStyle = '#B7D7B9';
        roundedRectPath(ctx, -14, -3, 27, 7.5, 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(-12, -0.5, 23, 2.2);

        ctx.fillStyle = '#F9E097';
        roundedRectPath(ctx, -12, -9.5, 25, 7, 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(-10, -7, 21, 2);
        break;
      }

      case 'starMic': {
        ctx.rotate(0.25);
        ctx.fillStyle = '#F5B5CE';
        roundedRectPath(ctx, 1, -2, 4.5, 13, 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFE38A';
        ctx.beginPath();
        ctx.arc(3.2, -5.5, 5.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(1.8, -7, 1.4, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'teacup': {
        ctx.fillStyle = '#FFF8EE';
        ctx.beginPath();
        ctx.arc(5, 1, 6.2, 0, Math.PI);
        ctx.lineTo(-1.2, -2);
        ctx.lineTo(11.2, -2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#9BC2A8';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(0.5, 1.5); ctx.lineTo(9.5, 1.5); ctx.stroke();
        applyOutline(ctx, 1.6);
        ctx.fillStyle = '#E8DFD3';
        ctx.beginPath(); ctx.ellipse(5, 7.2, 7.5, 2.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(180, 165, 155, 0.7)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(3, -5); ctx.quadraticCurveTo(1, -8, 3.5, -11);
        ctx.moveTo(7, -5); ctx.quadraticCurveTo(9, -8, 6.5, -11);
        ctx.stroke();
        break;
      }

      case 'laptop': {
        ctx.rotate(-0.18);
        ctx.fillStyle = '#DDE4EB';
        roundedRectPath(ctx, -2, -8, 17, 12.5, 2.5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#92C7B4';
        ctx.beginPath(); ctx.arc(6.5, -1.8, 2.1, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'ukulele': {
        ctx.rotate(-0.35);
        ctx.fillStyle = '#A67551';
        roundedRectPath(ctx, 4, -2.5, 18, 4.5, 1.5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EBB97A';
        ctx.beginPath();
        ctx.arc(-8, 0, 8.2, 0, Math.PI * 2);
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6E4C37';
        ctx.beginPath(); ctx.arc(-2, 0, 2.6, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'pastryTray': {
        ctx.fillStyle = '#D9C7B4';
        ctx.beginPath();
        ctx.ellipse(6, 3, 11.5, 4.2, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EEB565';
        ctx.beginPath();
        ctx.ellipse(6, -0.5, 7.2, 4.4, -0.1, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#C98A3F';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(3, -4); ctx.lineTo(4, 3);
        ctx.moveTo(8, -4); ctx.lineTo(9, 3);
        ctx.stroke();
        break;
      }

      case 'wrench': {
        ctx.rotate(0.45);
        ctx.fillStyle = '#C0CDD6';
        roundedRectPath(ctx, 1, -9, 4.6, 17, 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(3.3, -10.5, 5.2, 0.4, Math.PI * 2 - 0.4);
        ctx.lineTo(3.3, -9.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'briefcase': {
        ctx.fillStyle = '#B8835A';
        roundedRectPath(ctx, -4, 3, 17, 12, 3);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = OUTLINE;
        ctx.beginPath();
        ctx.arc(4.5, 3, 3.6, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#F2CA67';
        ctx.fillRect(3, 7.5, 3.2, 2.4);
        break;
      }

      case 'cocoaMug': {
        ctx.fillStyle = '#FFF7EB';
        roundedRectPath(ctx, -1, -4, 11.5, 11, 3);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(10.8, 1.5, 3, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.fillStyle = '#E8928C';
        ctx.beginPath(); ctx.arc(4.7, 1.5, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(180, 160, 148, 0.65)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(3, -6.5); ctx.quadraticCurveTo(1.5, -9.5, 3.8, -12);
        ctx.moveTo(7, -6.5); ctx.quadraticCurveTo(8.5, -9.5, 6.2, -12);
        ctx.stroke();
        break;
      }

      case 'goldKeys': {
        ctx.rotate(0.2);
        ctx.strokeStyle = '#E8B84B';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(4, 1, 4.2, 0, Math.PI * 2); ctx.stroke();
        applyOutline(ctx, 1.6);
        ctx.fillStyle = '#F6CE66';
        roundedRectPath(ctx, 2.5, 5, 3.5, 11, 1.5);
        ctx.fill(); ctx.stroke();
        ctx.fillRect(5.5, 11.5, 3.2, 2);
        ctx.fillRect(5.5, 14.2, 2.4, 1.8);
        ctx.fillStyle = '#A0CEB7';
        ctx.beginPath();
        ctx.moveTo(8, 7); ctx.lineTo(12, 4); ctx.lineTo(16, 7);
        ctx.lineTo(16, 12); ctx.lineTo(8, 12); ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      }

      // --- 6 PHỤ KIỆN MỚI ---
      case 'takeawayCoffee': {
        // (13) Ly cà phê mang đi có ống hút & đai giấy nâu
        // Ống hút pastel
        ctx.strokeStyle = '#9DC095';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(5.5, -8); ctx.lineTo(8, -14.5);
        ctx.stroke();
        // Thân ly
        applyOutline(ctx, 1.6);
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.moveTo(0, -6); ctx.lineTo(11, -6);
        ctx.lineTo(9.4, 7.5); ctx.lineTo(1.6, 7.5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Đai giấy nâu kraft
        ctx.fillStyle = '#D5AC83';
        ctx.fillRect(1.1, -1.5, 8.8, 5.2);
        ctx.strokeRect(1.1, -1.5, 8.8, 5.2);
        // Nắp ly
        ctx.fillStyle = '#F5EFE6';
        roundedRectPath(ctx, -1, -9, 13, 3.4, 1.5);
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'dumbbell': {
        // (14) Tạ tay thể thao nhỏ gọn
        ctx.rotate(-0.3);
        ctx.fillStyle = '#9BAAB8';
        roundedRectPath(ctx, -2, -2, 13, 4, 1.5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6D7F91';
        roundedRectPath(ctx, -5, -6, 4.5, 12, 2);
        ctx.fill(); ctx.stroke();
        roundedRectPath(ctx, 9.5, -6, 4.5, 12, 2);
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'pearlPurse': {
        // (15) Túi xách quai ngọc trai tiểu thư
        ctx.fillStyle = '#FFFDF9';
        for (let i = 0; i < 5; i++) {
          const ang = Math.PI + (i / 4) * Math.PI;
          ctx.beginPath();
          ctx.arc(4.5 + Math.cos(ang) * 5, 2 + Math.sin(ang) * 4.5, 1.8, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = '#F8D4DC';
        roundedRectPath(ctx, -3, 2.5, 15, 11.5, 4.5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath(); ctx.arc(4.5, 6.8, 2.2, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'tastingNote': {
        // (16) Sổ chấm điểm ẩm thực & nĩa vàng nhỏ
        ctx.rotate(-0.15);
        ctx.fillStyle = '#FFF9EE';
        roundedRectPath(ctx, -1, -8, 13, 15, 2.5);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#C99B7B';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(2, -3.5); ctx.lineTo(9, -3.5);
        ctx.moveTo(2, 0); ctx.lineTo(9, 0);
        ctx.moveTo(2, 3.5); ctx.lineTo(7, 3.5);
        ctx.stroke();
        // Ngôi sao đánh giá Michelin nhỏ
        ctx.fillStyle = '#F4C95D';
        ctx.beginPath(); ctx.arc(9.5, 4.2, 2.2, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'gamepad': {
        // (17) Tay cầm chơi game pastel của Nữ Streamer (ôm trước bụng)
        ctx.fillStyle = '#EDE4FA';
        roundedRectPath(ctx, -12, -5.5, 24, 11, 5.5);
        ctx.fill(); ctx.stroke();
        // Phím D-pad bên trái
        ctx.strokeStyle = '#7C659E';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7.5, 0); ctx.lineTo(-3.5, 0);
        ctx.moveTo(-5.5, -2); ctx.lineTo(-5.5, 2);
        ctx.stroke();
        // 2 nút pastel bên phải
        ctx.fillStyle = '#F49BB8';
        ctx.beginPath(); ctx.arc(4.5, -1.5, 1.7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8CCBB8';
        ctx.beginPath(); ctx.arc(7.5, 1.5, 1.7, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'vipFolio': {
        // (18) Ví cầm tay / Cặp da doanh nhân VIP màu nâu đậm có khóa vàng
        ctx.fillStyle = '#6B5246';
        roundedRectPath(ctx, -3, 2, 16, 12, 3);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#E8C068';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-2, 6.2); ctx.lineTo(12, 6.2);
        ctx.stroke();
        ctx.fillStyle = '#F6CE66';
        ctx.fillRect(3.5, 4.8, 3, 2.8);
        break;
      }
    }
    ctx.restore();
  }

  // ==========================================================================
  // 7. KHUÔN MẶT BẦU BĨNH CHUẨN CHIBI (TRÁN CAO, MẮT THẤP, MIỆNG CHÚM CHÍM 3–4PX)
  // ==========================================================================
  function drawHeadBase(ctx, c, cx, cy) {
    ctx.save();
    applyOutline(ctx);

    // Tai nhỏ đặt thấp cân đối với cặp mắt
    ctx.fillStyle = c.skin;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 30.5, cy + 7.5, 5.0, 6.2, side * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c.skinShadow;
      ctx.beginPath();
      ctx.arc(cx + side * 29.8, cy + 8.0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.skin;
    }

    // Đầu Chibi má bầu bĩnh mềm mại (trán cao, 2 bên má tròn đầy)
    ctx.beginPath();
    ctx.moveTo(cx, cy - 27);
    ctx.bezierCurveTo(cx + 22, cy - 27, cx + 31.8, cy - 12, cx + 31.8, cy + 5.5);
    ctx.bezierCurveTo(cx + 31.8, cy + 22.5, cx + 19.5, cy + 28, cx, cy + 28);
    ctx.bezierCurveTo(cx - 19.5, cy + 28, cx - 31.8, cy + 22.5, cx - 31.8, cy + 5.5);
    ctx.bezierCurveTo(cx - 31.8, cy - 12, cx - 22, cy - 27, cx, cy - 27);
    ctx.closePath();
    ctx.fillStyle = c.skin;
    ctx.fill();

    // Đổ bóng mềm nhẹ dưới cằm
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(225, 168, 145, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 27.5, 25, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.stroke();
    ctx.restore();
  }

  /**
   * Vẽ cái miệng siêu nhỏ chúm chím (rộng ~3px–4px, nét thanh mảnh 1.4px màu #5C4B43),
   * nằm sát ngay giữa hai bên má hồng.
   */
  function drawDaintyMouth(ctx, c, cx, mouthY, pose) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Trạng thái vui vẻ / ngạc nhiên: Chấm tròn nhỏ xíu màu hồng đào (#E58A8A, bán kính 2px) như đang chu môi chúm chím
    if (pose.expression === 'happy' || pose.expression === 'surprised') {
      ctx.fillStyle = MOUTH_DOT_COLOR;
      ctx.beginPath();
      ctx.arc(cx, mouthY + 0.4, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Trạng thái ngủ: chấm tròn hồng đào siêu nhỏ êm ái
    if (pose.isSleep) {
      ctx.fillStyle = MOUTH_DOT_COLOR;
      ctx.beginPath();
      ctx.arc(cx, mouthY + 0.6, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Trạng thái bình thường (idle / walk / sit): nét cong / chữ ω / chữ v mini rộng 3–4px, dày 1.4px
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = MOUTH_LINE_W;

    const style = c.mouthStyle || 'arc';
    if (style === 'cat') {
      // Hình chữ ω mini xinh xắn (tổng ngang ~4.0px)
      ctx.beginPath();
      ctx.arc(cx - 1.0, mouthY - 0.1, 1.0, 0.1 * Math.PI, 0.92 * Math.PI);
      ctx.arc(cx + 1.0, mouthY - 0.1, 1.0, 0.08 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (style === 'v') {
      // Hình chữ v cong nhẹ mini (tổng ngang ~3.4px)
      ctx.beginPath();
      ctx.moveTo(cx - 1.7, mouthY - 0.5);
      ctx.quadraticCurveTo(cx, mouthY + 1.4, cx + 1.7, mouthY - 0.5);
      ctx.stroke();
    } else {
      // Nét cong mỉm cười tí hon (arc bán kính 2.2px, tổng ngang ~3.4px)
      ctx.beginPath();
      ctx.arc(cx, mouthY - 1.1, 2.2, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawFace(ctx, c, cx, cy, pose) {
    ctx.save();

    // Tỷ lệ trán cao, mắt thấp chuẩn Chibi Nhật/Hàn
    const eyeY = cy + 8.6;
    const eyeOffsetX = 12.6;
    const blushY = cy + 15.6;
    const mouthY = cy + 15.8; // Đặt sát ngay giữa hai bên má hồng

    // 1. Má hồng phấn mịn đặt thấp sát hai bên miệng chúm chím
    ctx.fillStyle = BLUSH_COLOR;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * 18.2, blushY, 6.4, 3.4, side * -0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Cặp mắt to tròn long lanh đẩy xuống thấp
    if (pose.isSleep) {
      applyOutline(ctx, 2.0);
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeOffsetX;
        ctx.beginPath();
        ctx.arc(ex, eyeY + 1.0, 5.0, 0.16 * Math.PI, 0.84 * Math.PI);
        ctx.stroke();
        if (c.gender === 'female') {
          ctx.beginPath();
          ctx.moveTo(ex + side * 4.4, eyeY + 3.4);
          ctx.lineTo(ex + side * 6.4, eyeY + 4.6);
          ctx.stroke();
        }
      }
    } else if (pose.expression === 'happy' && c.faceAcc !== 'sunglasses') {
      // Mắt cười cong vút rạng rỡ khi ở trạng thái happy
      applyOutline(ctx, 2.2);
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeOffsetX;
        ctx.beginPath();
        ctx.arc(ex, eyeY + 2.5, 5.2, 1.16 * Math.PI, 1.84 * Math.PI);
        ctx.stroke();
        if (c.gender === 'female') {
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(ex + side * 4.5, eyeY - 0.5);
          ctx.lineTo(ex + side * 6.8, eyeY - 2.0);
          ctx.stroke();
          ctx.lineWidth = 2.2;
        }
      }
    } else if (c.faceAcc !== 'sunglasses') {
      const eyeRx = pose.expression === 'surprised' ? 5.6 : 5.4;
      const eyeRy = pose.expression === 'surprised' ? 6.8 : 6.5;

      for (const side of [-1, 1]) {
        const ex = cx + side * eyeOffsetX;

        const grad = ctx.createLinearGradient(ex, eyeY - eyeRy, ex, eyeY + eyeRy);
        grad.addColorStop(0, c.eyeTop);
        grad.addColorStop(0.55, c.eyeTop);
        grad.addColorStop(1, c.eyeBottom);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(42, 30, 26, 0.55)';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY - 0.4, 2.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.beginPath();
        ctx.arc(ex, eyeY + 2.9, 2.7, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.fill();

        applyOutline(ctx, 2.1);
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, eyeRx + 0.1, eyeRy + 0.1, 0, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();

        if (c.gender === 'female') {
          ctx.lineWidth = 1.85;
          ctx.beginPath();
          ctx.moveTo(ex + side * 4.6, eyeY - 3.6);
          ctx.quadraticCurveTo(ex + side * 7.2, eyeY - 5.2, ex + side * 7.8, eyeY - 6.7);
          ctx.moveTo(ex + side * 5.2, eyeY - 1.2);
          ctx.lineTo(ex + side * 7.5, eyeY - 2.3);
          ctx.stroke();
        }

        // 2 chấm sáng trắng long lanh
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 2.0, eyeY - 2.5, 2.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(ex + 1.8, eyeY + 2.2, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Chân mày mảnh đồng màu tóc (cao nhẹ khi ngạc nhiên)
    const browDy = pose.expression === 'surprised' ? -1.5 : 0;
    ctx.strokeStyle = c.hairShadow;
    ctx.lineWidth = 1.55;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const bx = cx + side * eyeOffsetX;
      ctx.beginPath();
      ctx.moveTo(bx - 3.3, eyeY - 9.4 + browDy);
      ctx.quadraticCurveTo(bx, eyeY - 11.0 + browDy, bx + 3.3, eyeY - 9.2 + browDy);
      ctx.stroke();
    }

    // 4. Cái miệng tí hon chúm chím đặt giữa hai bên má hồng
    drawDaintyMouth(ctx, c, cx, mouthY, pose);

    // 5. Phụ kiện khuôn mặt (Kính gọng tròn / Kính râm) tự căn theo eyeY mới
    if (c.faceAcc === 'roundGlasses') {
      ctx.strokeStyle = '#6B5246';
      ctx.lineWidth = 1.65;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + side * eyeOffsetX, eyeY + 0.4, 8.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - (eyeOffsetX - 8.6), eyeY + 0.4);
      ctx.quadraticCurveTo(cx, eyeY - 1.6, cx + (eyeOffsetX - 8.6), eyeY + 0.4);
      ctx.stroke();
    } else if (c.faceAcc === 'sunglasses') {
      ctx.save();
      if (pose.isSleep) ctx.translate(0, 2.0);
      applyOutline(ctx, 2.0);
      ctx.fillStyle = '#4B3E3A';
      for (const side of [-1, 1]) {
        const sx = cx + side * eyeOffsetX - 9.0;
        roundedRectPath(ctx, sx, eyeY - 5.4, 18.0, 11.4, 4.4);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 250, 244, 0.45)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sx + 4, eyeY + 3.4);
        ctx.lineTo(sx + 10, eyeY - 3.2);
        ctx.stroke();
        applyOutline(ctx, 2.0);
      }
      ctx.beginPath();
      ctx.moveTo(cx - 3.6, eyeY - 1.0);
      ctx.lineTo(cx + 3.6, eyeY - 1.0);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // ==========================================================================
  // 8. TÓC MÁI ÔM MẶT (FRONT HAIR) & VỆT SÁNG BÓNG HÌNH BÁN NGUYỆT
  // ==========================================================================
  function drawFrontHairAndHighlight(ctx, c, cx, cy) {
    ctx.save();
    applyOutline(ctx);
    ctx.fillStyle = c.hair;

    ctx.beginPath();
    ctx.moveTo(cx - 32.5, cy + 5);
    ctx.bezierCurveTo(cx - 34, cy - 22, cx - 19, cy - 33, cx, cy - 33);
    ctx.bezierCurveTo(cx + 19, cy - 33, cx + 34, cy - 22, cx + 32.5, cy + 5);

    if (c.hairStyle === 'partedMale' || c.hairStyle === 'neatlyStyled') {
      ctx.quadraticCurveTo(cx + 27, cy - 9, cx + 16, cy - 4);
      ctx.quadraticCurveTo(cx + 8, cy - 14, cx + 3, cy - 19);
      ctx.quadraticCurveTo(cx - 3, cy - 7, cx - 16, cy - 3);
      ctx.quadraticCurveTo(cx - 27, cy - 7, cx - 32.5, cy + 5);
    } else if (c.hairStyle === 'sleekParted') {
      // Mái rẽ ngôi 7/3 mượt mà của Doanh nhân VIP
      ctx.quadraticCurveTo(cx + 28, cy - 7, cx + 17, cy - 2);
      ctx.quadraticCurveTo(cx + 10, cy - 14, cx + 6, cy - 21);
      ctx.quadraticCurveTo(cx - 2, cy - 10, cx - 15, cy - 2);
      ctx.quadraticCurveTo(cx - 26, cy - 4, cx - 32.5, cy + 5);
    } else if (c.hairStyle === 'spikyMale') {
      // Tóc vuốt dựng khoe vầng trán thể thao (để lộ băng đô trán cực đẹp)
      ctx.quadraticCurveTo(cx + 27, cy - 12, cx + 18, cy - 14);
      ctx.quadraticCurveTo(cx + 9, cy - 21, cx, cy - 15);
      ctx.quadraticCurveTo(cx - 9, cy - 21, cx - 18, cy - 14);
      ctx.quadraticCurveTo(cx - 27, cy - 12, cx - 32.5, cy + 5);
    } else if (c.hairStyle === 'fluffyMale' || c.hairStyle === 'curlyMale') {
      ctx.quadraticCurveTo(cx + 26, cy - 3, cx + 19, cy - 9);
      ctx.quadraticCurveTo(cx + 12, cy + 1, cx + 4, cy - 7);
      ctx.quadraticCurveTo(cx - 4, cy + 2, cx - 12, cy - 8);
      ctx.quadraticCurveTo(cx - 21, cy - 1, cx - 32.5, cy + 5);
    } else if (c.hairStyle === 'highBun' || c.hairStyle === 'topKnotBun') {
      // Tóc mái rẽ giữa / mái bay ôm má thanh lịch
      ctx.quadraticCurveTo(cx + 27, cy + 12, cx + 24, cy + 15);
      ctx.quadraticCurveTo(cx + 24, cy - 5, cx + 12, cy - 11);
      ctx.quadraticCurveTo(cx + 3, cy - 16, cx, cy - 21);
      ctx.quadraticCurveTo(cx - 3, cy - 16, cx - 12, cy - 11);
      ctx.quadraticCurveTo(cx - 24, cy - 5, cx - 24, cy + 15);
      ctx.quadraticCurveTo(cx - 27, cy + 12, cx - 32.5, cy + 5);
    } else {
      // Mái thưa / mái bay ôm mặt cực xinh cho các mẫu nữ & chủ nhà
      ctx.quadraticCurveTo(cx + 29, cy + 16, cx + 25, cy + 19);
      ctx.quadraticCurveTo(cx + 24, cy - 1, cx + 16, cy - 4);
      ctx.quadraticCurveTo(cx + 10, cy + 1, cx + 6, cy - 9);
      ctx.quadraticCurveTo(cx, cy + 0.5, cx - 6, cy - 9);
      ctx.quadraticCurveTo(cx - 11, cy + 1, cx - 16, cy - 4);
      ctx.quadraticCurveTo(cx - 24, cy - 1, cx - 25, cy + 19);
      ctx.quadraticCurveTo(cx - 29, cy + 16, cx - 32.5, cy + 5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đường tỉa lọn mái tinh tế
    ctx.strokeStyle = c.hairShadow;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 21); ctx.quadraticCurveTo(cx - 15, cy - 12, cx - 13, cy - 6);
    ctx.moveTo(cx + 12, cy - 21); ctx.quadraticCurveTo(cx + 14, cy - 12, cx + 12, cy - 6);
    ctx.stroke();

    // Vệt sáng bóng trên đỉnh tóc (Hair Highlight hình bán nguyệt mờ)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 22.5, Math.PI * 1.18, Math.PI * 1.43);
    ctx.stroke();

    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 22.5, Math.PI * 1.54, Math.PI * 1.76);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(cx + 1.2, cy - 25.2, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // ==========================================================================
  // 9. MŨ & PHỤ KIỆN TÓC (CŨ + 4 PHỤ KIỆN MỚI: SCRUNCHIE, BĂNG ĐÔ, MŨ NỒI HỒNG, TAI NGHE MÈO)
  // ==========================================================================
  function drawHeadAccessory(ctx, c, cx, cy) {
    if (!c.headAcc || c.headAcc === 'none') return;
    ctx.save();
    applyOutline(ctx, 2.0);

    switch (c.headAcc) {
      case 'yellowRibbons': {
        for (const side of [-1, 1]) {
          const rx = cx + side * 27;
          const ry = cy - 13;
          ctx.fillStyle = '#F9DC7E';
          ctx.beginPath();
          ctx.ellipse(rx - 4, ry, 5.2, 3.2, -0.3, 0, Math.PI * 2);
          ctx.ellipse(rx + 4, ry, 5.2, 3.2, 0.3, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#F2C14E';
          ctx.beginPath(); ctx.arc(rx, ry, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        break;
      }

      case 'pastelBow': {
        const bx = cx + 21;
        const by = cy - 22;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(0.45);
        ctx.fillStyle = '#F8B9D2';
        ctx.beginPath();
        ctx.ellipse(-6, 0, 6.8, 4.2, -0.15, 0, Math.PI * 2);
        ctx.ellipse(6, 0, 6.8, 4.2, 0.15, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF3C4';
        ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        break;
      }

      case 'scrunchie': {
        // Dây buộc tóc vải nhún màu kem đào ôm chân búi củ tỏi (Cô nàng công sở)
        ctx.fillStyle = '#F3C6C6';
        for (const ox of [-9, -3, 3, 9]) {
          ctx.beginPath();
          ctx.arc(cx + ox, cy - 25.5, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'jadePin': {
        ctx.strokeStyle = '#DFBA62';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx - 21, cy - 30);
        ctx.lineTo(cx + 22, cy - 39);
        ctx.stroke();
        applyOutline(ctx, 1.8);
        ctx.fillStyle = '#7CC0A0';
        ctx.beginPath();
        ctx.arc(cx + 22, cy - 39, 5.2, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath(); ctx.arc(cx + 20.5, cy - 40.5, 1.5, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'headband': {
        // Băng đô trán thể thao có sọc kem (HLV Gym)
        ctx.fillStyle = '#E89B8C';
        ctx.beginPath();
        ctx.moveTo(cx - 31, cy - 9);
        ctx.quadraticCurveTo(cx, cy - 16, cx + 31, cy - 9);
        ctx.lineTo(cx + 31.5, cy - 2);
        ctx.quadraticCurveTo(cx, cy - 9, cx - 31.5, cy - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Sọc trắng nhỏ giữa băng đô
        ctx.strokeStyle = '#FFF9F0';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - 28, cy - 5.5);
        ctx.quadraticCurveTo(cx, cy - 12.2, cx + 28, cy - 5.5);
        ctx.stroke();
        break;
      }

      case 'headphones': {
        ctx.strokeStyle = '#89C7BC';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 1, 34.5, Math.PI * 1.03, Math.PI * 1.97);
        ctx.stroke();
        applyOutline(ctx, 1.8);
        ctx.beginPath();
        ctx.arc(cx, cy - 1, 37, Math.PI * 1.04, Math.PI * 1.96);
        ctx.stroke();

        for (const side of [-1, 1]) {
          ctx.fillStyle = '#9CD6CC';
          roundedRectPath(ctx, cx + side * 32 - 5, cy - 2, 10, 17, 5);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF9F0';
          roundedRectPath(ctx, cx + side * 30 - 2.5, cy + 0.5, 5, 12, 2.5);
          ctx.fill();
        }
        break;
      }

      case 'catHeadphones': {
        // Tai nghe mèo siêu xinh màu hồng phấn - trắng (Nữ Streamer)
        // Vòng tai nghe
        ctx.strokeStyle = '#F6C2D7';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.arc(cx, cy - 1, 34.5, Math.PI * 1.03, Math.PI * 1.97);
        ctx.stroke();
        applyOutline(ctx, 1.8);
        ctx.beginPath();
        ctx.arc(cx, cy - 1, 37, Math.PI * 1.04, Math.PI * 1.96);
        ctx.stroke();

        // Đôi tai mèo 2 bên đỉnh vòng
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(cx + side * 21, cy - 29);
          ctx.rotate(side * 0.34);
          ctx.fillStyle = '#FFF7FA';
          ctx.beginPath();
          ctx.moveTo(-7.5, 4);
          ctx.quadraticCurveTo(-1, -13, 0, -13);
          ctx.quadraticCurveTo(1, -13, 7.5, 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Lòng tai màu hồng đào sáng nhẹ
          ctx.fillStyle = '#F7A8C8';
          ctx.beginPath();
          ctx.moveTo(-4, 2);
          ctx.lineTo(0, -7.5);
          ctx.lineTo(4, 2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Chụp tai tròn êm
        for (const side of [-1, 1]) {
          ctx.fillStyle = '#F6C2D7';
          roundedRectPath(ctx, cx + side * 32 - 5, cy - 2, 10, 17, 5);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFFDF9';
          roundedRectPath(ctx, cx + side * 30 - 2.5, cy + 0.5, 5, 12, 2.5);
          ctx.fill();
        }
        break;
      }

      case 'chefHat': {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx - 14, cy - 36, 11.5, 0, Math.PI * 2);
        ctx.arc(cx + 14, cy - 36, 11.5, 0, Math.PI * 2);
        ctx.arc(cx, cy - 41, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FAF5EE';
        roundedRectPath(ctx, cx - 22, cy - 31, 44, 10, 4);
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'backwardCap': {
        ctx.fillStyle = '#EAA866';
        ctx.beginPath();
        ctx.ellipse(cx + 27, cy - 17, 13, 5.2, 0.15, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy - 16, 29, Math.PI * 1.05, Math.PI * 1.95);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFF5E4';
        ctx.beginPath();
        ctx.ellipse(cx - 4, cy - 24, 11, 7.5, -0.1, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        break;
      }

      case 'pastelBeret': {
        ctx.save();
        ctx.translate(cx - 2, cy - 28);
        ctx.rotate(-0.14);
        ctx.fillStyle = '#F7DF9A';
        ctx.beginPath();
        ctx.ellipse(0, 0, 29, 13.5, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -13); ctx.lineTo(1.5, -17.5);
        ctx.stroke();
        ctx.fillStyle = '#9BCBB3';
        ctx.beginPath(); ctx.ellipse(15, 3, 5.5, 2.8, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F2C552';
        ctx.beginPath(); ctx.arc(11, 4.5, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        break;
      }

      case 'pinkBeret': {
        // Mũ nồi pastel hồng dâu nghiêng duyên dáng (Tiểu thư trà sữa)
        ctx.save();
        ctx.translate(cx + 3, cy - 28);
        ctx.rotate(0.15);
        ctx.fillStyle = '#F4C6D0';
        ctx.beginPath();
        ctx.ellipse(0, 0, 28.5, 13.2, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, -13); ctx.lineTo(-1.2, -17.5);
        ctx.stroke();
        // Đính 3 hạt ngọc trai nhỏ xinh trên vành mũ
        ctx.fillStyle = '#FFFDF9';
        for (const [px, py] of [[-14, 3.5], [-9.5, 4.8], [-5, 5.5]]) {
          ctx.beginPath(); ctx.arc(px, py, 2.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
        break;
      }
    }
    ctx.restore();
  }

  // ==========================================================================
  // 10. HIỆU ỨNG NGỦ NHỎ XINH (zZ)
  // ==========================================================================
  function drawSleepZzz(ctx, cx, cy) {
    ctx.save();
    ctx.fillStyle = '#8EA8C3';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.font = 'bold 13px "Quicksand", "Nunito", sans-serif';
    ctx.strokeText('z', cx + 31, cy - 14);
    ctx.fillText('z', cx + 31, cy - 14);
    ctx.font = 'bold 17px "Quicksand", "Nunito", sans-serif';
    ctx.strokeText('Z', cx + 40, cy - 26);
    ctx.fillText('Z', cx + 40, cy - 26);
    ctx.restore();
  }

  // ==========================================================================
  // 11. PIPELINE RENDER CHÍNH RA OFFSCREEN CANVAS (128x160px)
  // ==========================================================================
  function renderCharacterFrame(character, frame) {
    const canvas = createOffscreenCanvas(SPRITE_W, SPRITE_H);
    const ctx = canvas.getContext('2d');
    const pose = getPose(frame);

    const cx = SPRITE_W / 2;
    const groundY = 148;
    const headBaseY = 64 + pose.headDy;
    const torsoTopY = 92 + pose.bodyDy;
    const hipY = 128 + (pose.isSit ? 2 : pose.bodyDy);

    drawGroundShadow(ctx, cx, groundY, pose.shadowScale);

    ctx.save();
    ctx.translate(cx, headBaseY);
    ctx.rotate(pose.headTilt);
    drawBackHair(ctx, character, 0, 0);
    ctx.restore();

    drawLegsAndShoes(ctx, character, cx, hipY, pose);

    ctx.save();
    ctx.translate(cx, torsoTopY);
    ctx.rotate(pose.bodyTilt);
    drawOutfit(ctx, character, 0, 0);
    drawArmsAndProp(ctx, character, 0, 6, pose);
    ctx.restore();

    ctx.save();
    ctx.translate(cx, headBaseY);
    ctx.rotate(pose.headTilt);
    drawHeadBase(ctx, character, 0, 0);
    drawFace(ctx, character, 0, 0, pose);
    drawFrontHairAndHighlight(ctx, character, 0, 0);
    drawHeadAccessory(ctx, character, 0, 0);
    ctx.restore();

    if (pose.isSleep) {
      drawSleepZzz(ctx, cx, headBaseY);
    }

    return canvas;
  }

  // ==========================================================================
  // 12. PUBLIC API (PRELOAD CACHE & VẼ SIÊU NHANH 60FPS — GIỮ NGUYÊN 100% TÊN HÀM)
  // ==========================================================================
  const charMap = new Map(CHARACTERS.map((c) => [c.id, c]));

  function getSprite(charId, frame = 'idle') {
    const key = `${charId}:${frame}`;
    let sprite = cache.get(key);
    if (!sprite) {
      const charData = charMap.get(charId);
      if (!charData) throw new Error(`Không tìm thấy nhân vật: "${charId}"`);
      sprite = renderCharacterFrame(charData, frame);
      cache.set(key, sprite);
    }
    return sprite;
  }

  function preloadAll() {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    for (const c of CHARACTERS) {
      for (const f of FRAMES) {
        getSprite(c.id, f);
      }
    }
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      totalCharacters: CHARACTERS.length,
      totalSprites: cache.size,
      durationMs: +(t1 - t0).toFixed(2),
    };
  }

  function draw(ctx, charId, frame, x, y, opts = {}) {
    const sprite = getSprite(charId, frame);
    const scale = opts.scale !== undefined ? opts.scale : 1;
    const drawW = (SPRITE_W / 2) * scale;
    const drawH = (SPRITE_H / 2) * scale;
    const anchor = opts.anchorBottomCenter !== false;
    const flipX = Boolean(opts.flipX);

    if (flipX) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(-1, 1);
      ctx.drawImage(
        sprite,
        anchor ? -drawW / 2 : 0,
        anchor ? -drawH : 0,
        drawW,
        drawH
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        sprite,
        anchor ? x - drawW / 2 : x,
        anchor ? y - drawH : y,
        drawW,
        drawH
      );
    }
  }

  const ChibiSprites = {
    WIDTH: SPRITE_W,
    HEIGHT: SPRITE_H,
    DISPLAY_WIDTH: SPRITE_W / 2,
    DISPLAY_HEIGHT: SPRITE_H / 2,
    FRAMES,
    CHARACTERS,
    preloadAll,
    getSprite,
    draw,
    clearCache: () => cache.clear(),
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChibiSprites;
  } else {
    global.ChibiSprites = ChibiSprites;
  }
})(typeof window !== 'undefined' ? window : globalThis);
