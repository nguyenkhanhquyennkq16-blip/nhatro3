/**
 * COZY STICKER SPRITE ENGINE (sprites.js) - Modular Paper-Doll HD
 * 18 nhân vật phong cách Khu Căn Hộ Ban Công Hoa | Offscreen Cache 2x HD (256x320px -> vẽ thu 128x160px / 64x80px)
 * Đôi mắt to tròn 3 lớp long lanh (#3B261E + phản quang caramel/pastel + 2 chấm sáng #FFFFFF),
 * miệng chúm chím 1.3px (#5A3E36, <=3.5px), má hồng đào trong trẻo, viền nâu sô-cô-la #523B31,
 * bảng màu pastel tươi trong + thú cưng mini (mèo mướp & cún corgi) đi cạnh cư dân.
 */
(function (global) {
  'use strict';

  const SPRITE_W = 128, SPRITE_H = 160;
  const CACHE_SCALE = 2;
  const CACHE_W = SPRITE_W * CACHE_SCALE, CACHE_H = SPRITE_H * CACHE_SCALE; // 256x320 HD
  const PET_W = 64, PET_H = 64;
  const PET_CACHE_W = PET_W * CACHE_SCALE, PET_CACHE_H = PET_H * CACHE_SCALE; // 128x128 HD

  const INK = '#523B31', EYE_IRIS = '#3B261E', MOUTH_INK = '#5A3E36';
  const BLUSH_FILL = 'rgba(255, 148, 158, 0.45)';
  const LINE_W = 2, MOUTH_W = 1.3, STICKER_W = 3;
  const FRAMES = ['idle', 'idle2', 'walk1', 'walk2', 'sit', 'sleep', 'happy', 'surprised'];

  // 18 nhân vật giữ nguyên toàn bộ ID & vai trò, tinh chỉnh bảng màu pastel tươi trong chuẩn HD
  const CHARACTER_CONFIG = [
    // --- CHỦ NHÀ ---
    { id: 'landlord', name: 'Chủ nhà', gender: 'female', skin: '#FFF3EB', hair: '#A6755B', hairStyle: 'wavyLong', eye: 'dot', irisGlow: '#E8AE7B', outfit: 'cape', c1: '#B5EAD7', c2: '#F3D2B8', acc: '#FFF0A8', shoe: '#B88267', headAcc: 'beret', prop: 'keys' },
    // --- NHÓM TRẺ TRUNG / STREET DANCE (NAM & NỮ) ---
    { id: 'cozyguy', name: 'Street Boy', gender: 'male', skin: '#FFEFE5', hair: '#86604D', hairStyle: 'fluffy', eye: 'wide', irisGlow: '#E3A775', outfit: 'hoodie', widePants: true, c1: '#FFC7BA', c2: '#A9C4DE', acc: '#FCE59B', shoe: '#F2E6DA', headAcc: 'backwardCap' },
    { id: 'streamer', name: 'Street Dancer Nữ', gender: 'female', skin: '#FFF6F0', hair: '#D5C0F4', hairStyle: 'bob', eye: 'wide', irisGlow: '#E9B9E8', outfit: 'croptop', widePants: true, c1: '#FFD0E0', c2: '#B8D0EC', acc: '#BCEEE4', shoe: '#F6EFFF', headAcc: 'headphones' },
    { id: 'gymCoach', name: 'Street Dance / HLV', gender: 'male', skin: '#FDE6D8', hair: '#5A4740', hairStyle: 'spiky', eye: 'chill', irisGlow: '#DDA274', outfit: 'hoodie', widePants: true, c1: '#B8E5B8', c2: '#94AABF', acc: '#FFB7AC', shoe: '#FAD0C6', headAcc: 'bandana' },
    { id: 'musician', name: 'DJ / Nhạc công', gender: 'male', skin: '#FFF1E8', hair: '#F7D68B', hairStyle: 'fluffy', eye: 'chill', irisGlow: '#EAB87D', outfit: 'jacket', widePants: true, c1: '#C2DFF5', c2: '#BDAEA0', acc: '#FFF0AD', shoe: '#BA9177', headAcc: 'headphones' },
    { id: 'handyman', name: 'Thợ Skater', gender: 'male', skin: '#FCE5D7', hair: '#755847', hairStyle: 'short', eye: 'dot', irisGlow: '#E0A373', outfit: 'overalls', c1: '#B2CEE6', c2: '#FFFBF2', acc: '#F9CD9B', shoe: '#AA7B5F', headAcc: 'backwardCap', prop: 'wrench' },
    // --- NHÓM VĂN PHÒNG / TRUYỀN THÔNG (NAM & NỮ) ---
    { id: 'officeLady', name: 'CSKH Tổng đài', gender: 'female', skin: '#FFF4EC', hair: '#7B5A4B', hairStyle: 'bun', eye: 'dot', irisGlow: '#E6AB7B', outfit: 'uniform', c1: '#FFF9F0', c2: '#E3CFC0', acc: '#BDE0F7', shoe: '#AD7D68', headAcc: 'callHeadset', prop: 'tablet' },
    { id: 'developer', name: 'Truyền thông / IT', gender: 'male', skin: '#FFF0E5', hair: '#5D565C', hairStyle: 'parted', eye: 'chill', irisGlow: '#D9A67D', outfit: 'vest', c1: '#B8E4D8', c2: '#A39489', acc: '#FFFFFF', shoe: '#8F7669', headAcc: 'callHeadset', prop: 'tablet' },
    { id: 'manager', name: 'Quản lý Văn phòng', gender: 'male', skin: '#FCE7DA', hair: '#6A5348', hairStyle: 'parted', eye: 'glasses', gShape: 'square', irisGlow: '#DFA476', outfit: 'trench', c1: '#F5E7D3', c2: '#BBA997', acc: '#DFC6A8', shoe: '#997662', prop: 'folder' },
    { id: 'vipBusinessman', name: 'Doanh nhân VIP', gender: 'male', skin: '#FEEFE4', hair: '#4D3F3B', hairStyle: 'sleek', eye: 'chill', irisGlow: '#E5B486', outfit: 'vipRobe', c1: '#B89AC4', c2: '#897482', acc: '#FCE59B', shoe: '#8B6858', neckAcc: 'scarf', prop: 'folder' },
    { id: 'foodCritic', name: 'Biên tập / VIP', gender: 'male', skin: '#FCE8DB', hair: '#7A6A62', hairStyle: 'parted', eye: 'glasses', gShape: 'round', irisGlow: '#E0A77A', outfit: 'vipSuit', c1: '#F2E9DB', c2: '#B8A496', acc: '#F2B2A8', shoe: '#9B735C', prop: 'folder' },
    // --- NHÓM ĐỜI THƯỜNG & CÁ TÍNH ---
    { id: 'grandma', name: 'Cụ bà', gender: 'female', skin: '#FDECE2', hair: '#ECE8E4', hairStyle: 'curlyGrey', eye: 'glasses', gShape: 'round', irisGlow: '#E6B692', outfit: 'dress', c1: '#F6C9CE', c2: '#FFF9F0', acc: '#F7EBD6', shoe: '#C2AAA0', prop: 'cane' },
    { id: 'milkTeaLady', name: 'Cô nàng Hipster', gender: 'female', skin: '#FFF6EF', hair: '#9D6F53', hairStyle: 'wavyLong', eye: 'dot', irisGlow: '#E9AF7E', outfit: 'trench', c1: '#F7E7D5', c2: '#CCAFA0', acc: '#F7BEB8', shoe: '#AD7B66', headAcc: 'blackBeret', neckAcc: 'scarf' },
    { id: 'baker', name: 'Anh thợ câu cá', gender: 'male', skin: '#FCE6D8', hair: '#8A654F', hairStyle: 'short', eye: 'dot', irisGlow: '#E2A677', outfit: 'vest', c1: '#D2E6BE', c2: '#BCA68E', acc: '#F4E8CA', shoe: '#A07763', headAcc: 'bucketHat', prop: 'rod' },
    { id: 'idol', name: 'Người mẫu Pastel', gender: 'female', skin: '#FFF6F0', hair: '#B0DCF7', hairStyle: 'bun', eye: 'wide', irisGlow: '#B7DCF6', outfit: 'croptop', widePants: true, c1: '#FFF7FA', c2: '#DFD2F6', acc: '#FFF0A8', shoe: '#D5E4FA', neckAcc: 'choker' },
    { id: 'artist', name: 'Họa sĩ', gender: 'female', skin: '#FFF2EA', hair: '#FFB8CA', hairStyle: 'wavyLong', eye: 'dot', irisGlow: '#F5B5C8', outfit: 'overalls', c1: '#C2F0DC', c2: '#FFFBF4', acc: '#FFE2E9', shoe: '#BC8B74', headAcc: 'beret', prop: 'palette' },
    { id: 'student', name: 'Sinh viên', gender: 'female', skin: '#FFF1E8', hair: '#785E53', hairStyle: 'bob', eye: 'glasses', gShape: 'round', irisGlow: '#E5AA7B', outfit: 'uniform', c1: '#FAF0E2', c2: '#BDD7F0', acc: '#FFFDF9', shoe: '#AD7B66', prop: 'tablet' },
    { id: 'lady', name: 'Tiểu thư VIP', gender: 'female', skin: '#FFF4EC', hair: '#AC7B61', hairStyle: 'twinBun', eye: 'wide', irisGlow: '#EDB388', outfit: 'vipRobe', c1: '#FFE0E2', c2: '#FFFBF5', acc: '#FFF0A8', shoe: '#E2BCA8', neckAcc: 'scarf' },
  ];

  const PET_CONFIG = {
    tabbyCat: { id: 'tabbyCat', name: 'Mèo mướp', body: '#FFF1DB', stripe: '#D69E70', belly: '#FFFBF4', earInner: '#FFBCC4', irisGlow: '#E9B17C' },
    corgi:    { id: 'corgi',    name: 'Cún Corgi', body: '#F9CF92', stripe: '#E4A865', belly: '#FFFBF4', earInner: '#FFBCC4', irisGlow: '#E7AE78' },
  };

  const POSES = {
    idle:      { dy: 0,    tilt: 0,     lLeg: [0, 0, 0],        rLeg: [0, 0, 0],        arm: 0,     sit: false, expr: 'normal' },
    idle2:     { dy: 1.5,  tilt: 0,     lLeg: [0, 0, 0],        rLeg: [0, 0, 0],        arm: 0.06,  sit: false, expr: 'normal' },
    walk1:     { dy: -2.2, tilt: -0.03, lLeg: [-3, -4.5, 0.16], rLeg: [3, 1, -0.12],    arm: 0.24,  sit: false, expr: 'normal' },
    walk2:     { dy: -2.2, tilt: 0.03,  lLeg: [3, 1, -0.12],    rLeg: [-3, -4.5, 0.16], arm: -0.24, sit: false, expr: 'normal' },
    sit:       { dy: 10,   tilt: 0.01,  lLeg: [-2, 0, 0],       rLeg: [2, 0, 0],        arm: 0.12,  sit: true,  expr: 'normal' },
    sleep:     { dy: 4,    tilt: 0.08,  lLeg: [0, 0, 0],        rLeg: [0, 0, 0],        arm: 0.1,   sit: false, expr: 'sleep'  },
    happy:     { dy: -2.5, tilt: -0.03, lLeg: [0, 0, 0],        rLeg: [0, 0, 0],        arm: -0.32, sit: false, expr: 'happy'  },
    surprised: { dy: -2,   tilt: 0.02,  lLeg: [0, 0, 0],        rLeg: [0, 0, 0],        arm: -0.2,  sit: false, expr: 'wide'   },
  };

  const cache = new Map();
  const petCache = new Map();
  const charMap = new Map(CHARACTER_CONFIG.map((c) => [c.id, c]));

  const makeCanvas = (w, h) => {
    if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
    const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
  };
  const ink = (ctx, w = LINE_W) => {
    ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  };
  function rRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
  }
  function headPath(ctx, cx, cy) {
    ctx.beginPath(); ctx.moveTo(cx, cy - 23.5);
    ctx.bezierCurveTo(cx + 18.5, cy - 23.5, cx + 24.8, cy - 11.5, cx + 24.2, cy + 5);
    ctx.bezierCurveTo(cx + 23.6, cy + 17.8, cx + 14.8, cy + 23.2, cx, cy + 23.2);
    ctx.bezierCurveTo(cx - 14.8, cy + 23.2, cx - 23.6, cy + 17.8, cx - 24.2, cy + 5);
    ctx.bezierCurveTo(cx - 24.8, cy - 11.5, cx - 18.5, cy - 23.5, cx, cy - 23.5);
    ctx.closePath();
  }

  // Bóng chân oval mềm dưới giày giúp nhân vật đứng chắc chân trên vỉa hè và sàn nhà
  function drawFootShadow(ctx, cx, pose) {
    const sy = pose.sit ? 139 : 141;
    const rx = pose.sit ? 17.5 : 21;
    const ry = 5.4;
    ctx.save();
    ctx.translate(cx, sy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx);
    grad.addColorStop(0, 'rgba(82, 59, 49, 0.22)');
    grad.addColorStop(0.62, 'rgba(82, 59, 49, 0.11)');
    grad.addColorStop(1, 'rgba(82, 59, 49, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 1. LỚP TÓC (drawHair: 'back' & 'front') - Mái bồng bềnh & điểm sáng đỉnh tóc
  // ==========================================================================
  function drawHair(ctx, c, cx, cy, layer) {
    ctx.save(); ink(ctx); ctx.fillStyle = c.hair;
    const st = c.hairStyle;

    if (layer === 'back') {
      if (st === 'wavyLong') {
        ctx.beginPath(); ctx.moveTo(cx - 26, cy - 4);
        ctx.bezierCurveTo(cx - 33, cy + 16, cx - 28, cy + 32, cx - 30, cy + 44);
        ctx.quadraticCurveTo(cx, cy + 50, cx + 30, cy + 44);
        ctx.bezierCurveTo(cx + 28, cy + 32, cx + 33, cy + 16, cx + 26, cy - 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (st === 'bob') {
        ctx.beginPath(); ctx.moveTo(cx - 26, cy - 4);
        ctx.quadraticCurveTo(cx - 29, cy + 18, cx - 22, cy + 27);
        ctx.quadraticCurveTo(cx, cy + 31, cx + 22, cy + 27);
        ctx.quadraticCurveTo(cx + 29, cy + 18, cx + 26, cy - 4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (st === 'bun') {
        ctx.beginPath(); ctx.arc(cx, cy - 30.5, 12.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = c.acc; rRect(ctx, cx - 9, cy - 22.5, 18, 4.5, 2.2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = c.hair; ctx.beginPath(); ctx.arc(cx, cy - 2, 25.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (st === 'twinBun') {
        for (const s of [-1, 1]) {
          ctx.fillStyle = c.hair; ctx.beginPath(); ctx.arc(cx + s * 22, cy - 22, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = c.acc; ctx.beginPath(); ctx.arc(cx + s * 16, cy - 17, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = c.hair; ctx.beginPath(); ctx.arc(cx, cy - 2, 25.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (st === 'curlyGrey') {
        ctx.beginPath(); ctx.arc(cx, cy - 2, 25.5, 0, Math.PI * 2); ctx.fill();
        for (const [ox, oy, r] of [[-24, 2, 9], [24, 2, 9], [-22, -13, 10], [22, -13, 10], [-11, -23, 11], [11, -23, 11], [0, -26, 12]]) {
          ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } else if (st === 'fluffy') {
        for (const [ox, oy, r] of [[-21, -13, 10], [21, -13, 10], [-12, -21, 11], [12, -21, 11], [0, -23.5, 12]]) {
          ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      } else if (st === 'spiky') {
        ctx.beginPath(); ctx.moveTo(cx - 25, cy + 4); ctx.lineTo(cx - 28, cy - 15);
        ctx.lineTo(cx - 18, cy - 26); ctx.lineTo(cx - 10, cy - 21); ctx.lineTo(cx - 4, cy - 33);
        ctx.lineTo(cx + 3, cy - 23); ctx.lineTo(cx + 12, cy - 32); ctx.lineTo(cx + 18, cy - 22);
        ctx.lineTo(cx + 28, cy - 15); ctx.lineTo(cx + 25, cy + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(cx, cy - 3, 25.5, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // layer === 'front' (tóc mái bồng bềnh che trán cao, chừa thoáng đôi mắt to ở nửa dưới mặt)
    ctx.beginPath(); ctx.moveTo(cx - 25.5, cy + 4.5);
    ctx.bezierCurveTo(cx - 27.5, cy - 18.5, cx - 15.5, cy - 27.5, cx, cy - 27.5);
    ctx.bezierCurveTo(cx + 15.5, cy - 27.5, cx + 27.5, cy - 18.5, cx + 25.5, cy + 4.5);
    if (st === 'parted' || st === 'sleek') {
      ctx.quadraticCurveTo(cx + 18, cy - 4, cx + 8, cy - 1);
      ctx.quadraticCurveTo(cx + 4, cy - 12, cx + (st === 'sleek' ? 5 : 1), cy - 14);
      ctx.quadraticCurveTo(cx - 6, cy - 2, cx - 25.5, cy + 4.5);
    } else if (st === 'fluffy' || st === 'spiky' || st === 'short') {
      ctx.quadraticCurveTo(cx + 17.5, cy + 1, cx + 10, cy - 4.5);
      ctx.quadraticCurveTo(cx, cy + 2, cx - 10, cy - 4.5);
      ctx.quadraticCurveTo(cx - 17.5, cy + 1, cx - 25.5, cy + 4.5);
    } else if (st === 'bun' || st === 'twinBun' || st === 'curlyGrey') {
      ctx.quadraticCurveTo(cx + 18, cy + 7.5, cx + 10.5, cy - 5.5);
      ctx.quadraticCurveTo(cx, cy - 12, cx - 10.5, cy - 5.5);
      ctx.quadraticCurveTo(cx - 18, cy + 7.5, cx - 25.5, cy + 4.5);
    } else {
      ctx.quadraticCurveTo(cx + 19.5, cy + 11, cx + 14.5, cy - 1);
      ctx.quadraticCurveTo(cx + 6.5, cy + 2.5, cx, cy - 3.5);
      ctx.quadraticCurveTo(cx - 6.5, cy + 2.5, cx - 14.5, cy - 1);
      ctx.quadraticCurveTo(cx - 19.5, cy + 11, cx - 25.5, cy + 4.5);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Điểm sáng mềm trên đỉnh tóc (glossy crown highlight)
    if (st === 'curlyGrey') {
      ctx.strokeStyle = 'rgba(130, 118, 112, 0.45)'; ctx.lineWidth = 1.4;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.arc(cx + s * 12, cy - 16, 4.5, 0.2, Math.PI * 1.4); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(cx, cy - 4, 17, Math.PI * 1.24, Math.PI * 1.46); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.46)'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy - 3.5, 18.2, Math.PI * 1.22, Math.PI * 1.46); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.beginPath(); ctx.ellipse(cx + 6.5, cy - 20.8, 3.0, 1.4, 0.26, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 2. LỚP TRANG PHỤC (drawOutfit)
  // ==========================================================================
  function drawWidePants(ctx, c, cx, topY) {
    ctx.fillStyle = c.c2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 1, topY + 23); ctx.lineTo(cx + s * 13, topY + 23);
      ctx.lineTo(cx + s * 16.5, topY + 42); ctx.lineTo(cx + s * 1.5, topY + 42);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }

  function drawOutfit(ctx, c, cx, topY) {
    ctx.save(); ink(ctx);
    const o = c.outfit;
    const flare = (c.gender === 'female' && o !== 'hoodie' && o !== 'vest' && o !== 'vipSuit') ? 18 : 13;

    if (o === 'cape') {
      ctx.fillStyle = c.c2; ctx.beginPath();
      ctx.moveTo(cx - 12, topY + 18); ctx.lineTo(cx + 12, topY + 18);
      ctx.lineTo(cx + flare, topY + 37); ctx.lineTo(cx - flare, topY + 37); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c1; ctx.beginPath();
      ctx.moveTo(cx - 11, topY + 1); ctx.lineTo(cx + 11, topY + 1);
      ctx.quadraticCurveTo(cx + 21, topY + 11, cx + 19, topY + 22);
      ctx.quadraticCurveTo(cx, topY + 26, cx - 19, topY + 22);
      ctx.quadraticCurveTo(cx - 21, topY + 11, cx - 11, topY + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc; ctx.beginPath(); ctx.arc(cx, topY + 8, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (o === 'overalls') {
      ctx.fillStyle = c.c2; rRect(ctx, cx - 13, topY + 1, 26, 20, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c1; ctx.beginPath();
      ctx.moveTo(cx - 11, topY + 10); ctx.lineTo(cx + 11, topY + 10);
      ctx.lineTo(cx + flare, topY + 36); ctx.lineTo(cx - flare, topY + 36); ctx.closePath(); ctx.fill(); ctx.stroke();
      rRect(ctx, cx - 10, topY + 1, 4, 11, 1.5); ctx.fill(); ctx.stroke();
      rRect(ctx, cx + 6, topY + 1, 4, 11, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc;
      ctx.beginPath(); ctx.arc(cx - 8, topY + 11, 1.8, 0, Math.PI * 2); ctx.arc(cx + 8, topY + 11, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (o === 'dress') {
      ctx.fillStyle = c.c1; ctx.beginPath();
      ctx.moveTo(cx - 12, topY + 1); ctx.lineTo(cx + 12, topY + 1);
      ctx.lineTo(cx + 19, topY + 38); ctx.quadraticCurveTo(cx, topY + 42, cx - 19, topY + 38); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c2; ctx.beginPath();
      ctx.ellipse(cx - 5.5, topY + 4.5, 5.5, 3.2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + 5.5, topY + 4.5, 5.5, 3.2, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc; rRect(ctx, cx - 13, topY + 17, 26, 4, 2); ctx.fill(); ctx.stroke();
    } else if (o === 'uniform') {
      ctx.fillStyle = c.c2; ctx.beginPath();
      ctx.moveTo(cx - 12, topY + 20); ctx.lineTo(cx + 12, topY + 20);
      ctx.lineTo(cx + 18, topY + 37); ctx.lineTo(cx - 18, topY + 37); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c1; rRect(ctx, cx - 13, topY + 1, 26, 23, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(cx - 7, topY + 1); ctx.lineTo(cx, topY + 10); ctx.lineTo(cx + 7, topY + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (o === 'vest') {
      ctx.fillStyle = c.c2; rRect(ctx, cx - 12, topY + 22, 24, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c1; rRect(ctx, cx - 13.5, topY + 1, 27, 24, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc; ctx.beginPath(); ctx.moveTo(cx - 7, topY + 1); ctx.lineTo(cx, topY + 11); ctx.lineTo(cx + 7, topY + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (c.headAcc === 'bucketHat') {
        rRect(ctx, cx - 10, topY + 14, 6, 6, 1.5); ctx.fill(); ctx.stroke();
        rRect(ctx, cx + 4, topY + 14, 6, 6, 1.5); ctx.fill(); ctx.stroke();
      }
    } else if (o === 'croptop') {
      if (c.widePants) drawWidePants(ctx, c, cx, topY);
      else { ctx.fillStyle = c.c2; rRect(ctx, cx - 12, topY + 22, 24, 15, 3); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = c.skin; ctx.fillRect(cx - 10, topY + 18, 20, 5);
      ctx.fillStyle = c.c1; rRect(ctx, cx - 13.5, topY + 1, 27, 17.5, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc; rRect(ctx, cx - 12, topY + 21.5, 24, 3.5, 1.5); ctx.fill(); ctx.stroke();
    } else if (o === 'jacket') {
      if (c.widePants) drawWidePants(ctx, c, cx, topY);
      else { ctx.fillStyle = c.c2; rRect(ctx, cx - 12, topY + 23, 24, 13, 3); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = c.c1; rRect(ctx, cx - 14.5, topY + 1, 29, 24, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFDF8'; rRect(ctx, cx - 5.5, topY + 1, 11, 24, 2); ctx.fill(); ctx.stroke();
    } else if (o === 'trench') {
      ctx.fillStyle = c.c2; rRect(ctx, cx - 12, topY + 28, 24, 11, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c1; ctx.beginPath();
      ctx.moveTo(cx - 13.5, topY + 1); ctx.lineTo(cx + 13.5, topY + 1);
      ctx.lineTo(cx + 18, topY + 40); ctx.quadraticCurveTo(cx, topY + 43, cx - 18, topY + 40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8F796C'; ctx.beginPath(); ctx.moveTo(cx - 6, topY + 1); ctx.lineTo(cx, topY + 14); ctx.lineTo(cx + 6, topY + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc; rRect(ctx, cx - 15, topY + 20, 30, 4, 1.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FCE59B'; rRect(ctx, cx - 2.5, topY + 20, 5, 4, 1); ctx.fill(); ctx.stroke();
    } else if (o === 'vipSuit') {
      ctx.fillStyle = c.c2; rRect(ctx, cx - 12, topY + 23, 24, 14, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c1; rRect(ctx, cx - 14, topY + 1, 28, 25, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(cx - 7, topY + 1); ctx.lineTo(cx, topY + 16); ctx.lineTo(cx + 7, topY + 1); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc; ctx.beginPath(); ctx.moveTo(cx - 2, topY + 3); ctx.lineTo(cx + 2, topY + 3); ctx.lineTo(cx + 2.5, topY + 13); ctx.lineTo(cx, topY + 16); ctx.lineTo(cx - 2.5, topY + 13); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (o === 'vipRobe') {
      ctx.fillStyle = c.c2; ctx.beginPath();
      ctx.moveTo(cx - 12, topY + 14); ctx.lineTo(cx + 12, topY + 14);
      ctx.lineTo(cx + 17, topY + 40); ctx.lineTo(cx - 17, topY + 40); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.c1; ctx.beginPath();
      ctx.moveTo(cx - 14, topY + 1); ctx.lineTo(cx + 14, topY + 1);
      ctx.lineTo(cx + 20, topY + 39); ctx.lineTo(cx + 6, topY + 39); ctx.lineTo(cx + 4, topY + 10);
      ctx.lineTo(cx - 4, topY + 10); ctx.lineTo(cx - 6, topY + 39); ctx.lineTo(cx - 20, topY + 39);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.acc; rRect(ctx, cx - 14, topY, 28, 6.5, 3.2); ctx.fill(); ctx.stroke();
    } else {
      // hoodie
      if (c.widePants) drawWidePants(ctx, c, cx, topY);
      else { ctx.fillStyle = c.c2; rRect(ctx, cx - 12, topY + 23, 24, 13, 3); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = c.c1; rRect(ctx, cx - 14.5, topY + 1, 29, 25, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFDF8'; rRect(ctx, cx - 8, topY + 16, 16, 7, 3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 3.5, topY + 5); ctx.lineTo(cx - 3.5, topY + 12); ctx.moveTo(cx + 3.5, topY + 5); ctx.lineTo(cx + 3.5, topY + 12); ctx.stroke();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 3. LỚP PHỤ KIỆN (drawAccessory: 'head' | 'neck' | 'prop')
  // ==========================================================================
  function drawAccessory(ctx, c, cx, cy, slot) {
    const type = slot === 'head' ? c.headAcc : slot === 'neck' ? c.neckAcc : c.prop;
    if (!type || type === 'none') return;
    ctx.save(); ink(ctx, LINE_W);

    if (slot === 'head') {
      if (type === 'beret' || type === 'blackBeret') {
        ctx.translate(cx - 2, cy - 23.5); ctx.rotate(-0.14);
        ctx.fillStyle = type === 'blackBeret' ? '#584D4C' : c.acc;
        ctx.beginPath(); ctx.ellipse(0, 0, 23, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(1, -14); ctx.stroke();
      } else if (type === 'backwardCap') {
        ctx.fillStyle = c.acc;
        ctx.beginPath(); ctx.ellipse(cx + 22, cy - 13, 11, 4.4, 0.14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy - 12, 23.5, Math.PI * 1.04, Math.PI * 1.96); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFBF2'; ctx.beginPath(); ctx.ellipse(cx - 4, cy - 19, 8.5, 5.5, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (type === 'bandana') {
        ctx.fillStyle = c.acc;
        ctx.beginPath(); ctx.moveTo(cx - 24.5, cy - 10); ctx.quadraticCurveTo(cx, cy - 16, cx + 24.5, cy - 10);
        ctx.lineTo(cx + 25, cy - 4); ctx.quadraticCurveTo(cx, cy - 10, cx - 25, cy - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 24, cy - 7); ctx.lineTo(cx + 33, cy - 12); ctx.lineTo(cx + 31, cy - 5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 24, cy - 6); ctx.lineTo(cx + 33, cy - 1); ctx.lineTo(cx + 29, cy + 3); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (type === 'headphones') {
        ctx.strokeStyle = c.acc; ctx.lineWidth = 4.6;
        ctx.beginPath(); ctx.arc(cx, cy - 1, 27.5, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
        ink(ctx, 1.8); ctx.beginPath(); ctx.arc(cx, cy - 1, 29.8, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
        ink(ctx, LINE_W);
        for (const s of [-1, 1]) {
          ctx.fillStyle = c.acc; rRect(ctx, cx + s * 25.5 - 4.5, cy - 2, 9, 14, 4.5); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFFDF9'; rRect(ctx, cx + s * 24 - 2, cy + 0.5, 4, 9, 2); ctx.fill();
        }
      } else if (type === 'callHeadset') {
        ink(ctx, 2.2); ctx.beginPath(); ctx.arc(cx, cy - 1, 26.5, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
        ctx.fillStyle = '#7A6E69'; rRect(ctx, cx - 28, cy + 1, 6.5, 10, 3); ctx.fill(); ctx.stroke();
        ink(ctx, 1.5); ctx.beginPath(); ctx.moveTo(cx - 24, cy + 9); ctx.quadraticCurveTo(cx - 14, cy + 15.5, cx - 6, cy + 14); ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx - 5.5, cy + 14, 1.9, 0, Math.PI * 2); ctx.fill();
      } else if (type === 'bucketHat') {
        ctx.fillStyle = c.acc;
        ctx.beginPath(); ctx.ellipse(cx, cy - 13, 32, 8.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - 20, cy - 14); ctx.lineTo(cx - 17, cy - 28);
        ctx.quadraticCurveTo(cx, cy - 32, cx + 17, cy - 28); ctx.lineTo(cx + 20, cy - 14);
        ctx.quadraticCurveTo(cx, cy - 11, cx - 20, cy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#927A68'; rRect(ctx, cx - 19, cy - 18, 38, 3.8, 1.5); ctx.fill(); ctx.stroke();
      }
    } else if (slot === 'neck') {
      if (type === 'scarf') {
        ctx.fillStyle = c.acc;
        rRect(ctx, cx - 13, cy - 3, 26, 7.5, 3.5); ctx.fill(); ctx.stroke();
        rRect(ctx, cx + 3, cy + 2, 7.5, 14, 2.5); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 5, cy + 16); ctx.lineTo(cx + 5, cy + 19); ctx.moveTo(cx + 8.5, cy + 16); ctx.lineTo(cx + 8.5, cy + 19); ctx.stroke();
      } else if (type === 'choker') {
        ctx.fillStyle = c.acc; rRect(ctx, cx - 5.5, cy - 2.5, 11, 3.5, 1.5); ctx.fill(); ctx.stroke();
      }
    } else {
      // slot === 'prop' (tọa độ gốc tại tay phải nhân vật)
      ctx.translate(cx, cy);
      if (type === 'tablet') {
        ctx.rotate(-0.14); ctx.fillStyle = '#7A706B'; rRect(ctx, -5, -10, 14, 18, 2.5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E5F5FC'; rRect(ctx, -3.2, -8, 10.4, 13.5, 1.5); ctx.fill();
      } else if (type === 'folder') {
        ctx.rotate(0.1); ctx.fillStyle = '#F0CFA3'; rRect(ctx, -4, -9, 13, 17, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFDF9'; ctx.fillRect(-1.5, -11, 8, 3); ctx.strokeRect(-1.5, -11, 8, 3);
      } else if (type === 'cane') {
        ink(ctx, 3.2); ctx.strokeStyle = '#BE8F6B';
        ctx.beginPath(); ctx.arc(4, 2, 4.5, Math.PI, 0); ctx.lineTo(8.5, 42); ctx.stroke();
        ink(ctx, 1.2); ctx.beginPath(); ctx.arc(4, 2, 4.5, Math.PI, 0); ctx.lineTo(8.5, 42); ctx.stroke();
      } else if (type === 'rod') {
        ink(ctx, 2.4); ctx.strokeStyle = '#AD8060';
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(15, -24); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(15, -24); ctx.lineTo(18, -8); ctx.stroke();
        ink(ctx, 1.4); ctx.fillStyle = '#FFA398'; ctx.beginPath(); ctx.arc(18, -6, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (type === 'keys') {
        ctx.fillStyle = '#FFF0A8'; ctx.beginPath(); ctx.arc(3, 1, 3.5, 0, Math.PI * 2); ctx.stroke();
        rRect(ctx, 1.8, 4, 2.8, 9, 1); ctx.fill(); ctx.stroke();
      } else if (type === 'palette') {
        ctx.fillStyle = '#F4D8B5'; ctx.beginPath(); ctx.ellipse(4, 0, 9.5, 7, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        for (const [dx, dy, col] of [[2, -3, '#FFB8C9'], [7, -2, '#FFF0A8'], [6, 3, '#B5EAD7']]) {
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(dx, dy, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      } else if (type === 'wrench') {
        ctx.rotate(0.4); ctx.fillStyle = '#D9E5EC'; rRect(ctx, 0, -7, 4, 14, 1.5); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(2, -8, 4.2, 0.4, Math.PI * 2 - 0.4); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ==========================================================================
  // 4. ĐÔI MẮT TO TRÒN LONG LANH 3 LỚP & KHUÔN MẶT (drawFace)
  // ==========================================================================
  function drawSparklingEye(ctx, ex, eyeY, rx, ry, glowColor) {
    ctx.save();
    // Lớp 1: Nền đồng tử bầu dục mềm màu nâu hạt dẻ đậm #3B261E
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = EYE_IRIS;
    ctx.fill();

    // Lớp 2: Vòng phản quang sáng nhẹ màu caramel/pastel ở viền dưới con ngươi
    ctx.save();
    ctx.clip();
    ctx.fillStyle = glowColor || '#E4A874';
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + ry * 0.68, rx * 0.86, ry * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FCE2C0';
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY + ry * 0.84, rx * 0.56, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Lớp 3: 2 chấm sáng highlight trắng tinh #FFFFFF (1 to góc trên trái, 1 nhỏ xíu góc dưới phải)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex - rx * 0.34, eyeY - ry * 0.34, Math.max(1.1, rx * 0.37), Math.max(1.15, ry * 0.34), -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + rx * 0.34, eyeY + ry * 0.36, Math.max(0.55, rx * 0.17), 0, Math.PI * 2);
    ctx.fill();

    // Viền sắc nét mảnh quanh con ngươi
    ctx.strokeStyle = EYE_IRIS;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawLashes(ctx, ex, eyeY, rx, ry, side) {
    ctx.save();
    ctx.strokeStyle = EYE_IRIS;
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';
    const ox = ex + side * (rx - 0.2);
    const oy = eyeY - ry * 0.36;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.quadraticCurveTo(ox + side * 1.4, oy - 0.5, ox + side * 2.1, oy - 1.3);
    ctx.moveTo(ex + side * (rx + 0.1), eyeY - ry * 0.05);
    ctx.lineTo(ex + side * (rx + 1.55), eyeY - ry * 0.18);
    ctx.stroke();
    ctx.restore();
  }

  function drawFace(ctx, c, cx, cy, pose) {
    ctx.save();
    // Đặt cặp mắt ở nửa dưới khuôn mặt (trán cao che bởi tóc mái bồng bềnh)
    const eyeY = cy + 6.4, dx = 9.4, blushY = cy + 12.2, mouthY = cy + 14.0;
    const eyeType = pose.expr === 'wide' ? 'wide' : c.eye;
    const isFemale = c.gender === 'female';
    const glow = c.irisGlow || '#E4A874';

    // Má hồng đào phớt nhẹ hình bầu dục dẹt đặt sát dưới đuôi mắt
    ctx.fillStyle = BLUSH_FILL;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + s * 13.2, blushY, 4.6, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vẽ đôi mắt to tròn long lanh theo biểu cảm & nghề nghiệp
    for (const s of [-1, 1]) {
      const ex = cx + s * dx;
      if (pose.expr === 'sleep') {
        ink(ctx, 1.7);
        ctx.beginPath(); ctx.arc(ex, eyeY + 0.6, 3.8, 0.14 * Math.PI, 0.86 * Math.PI); ctx.stroke();
        if (isFemale) {
          ctx.strokeStyle = EYE_IRIS; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(ex + s * 3.4, eyeY + 2.0); ctx.lineTo(ex + s * 4.8, eyeY + 1.5);
          ctx.stroke();
        }
      } else if (pose.expr === 'happy') {
        ink(ctx, 1.8);
        ctx.beginPath(); ctx.arc(ex, eyeY + 2.2, 3.9, 1.14 * Math.PI, 1.86 * Math.PI); ctx.stroke();
        if (isFemale) {
          ctx.strokeStyle = EYE_IRIS; ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(ex + s * 3.6, eyeY + 0.2); ctx.lineTo(ex + s * 5.0, eyeY - 0.6);
          ctx.stroke();
        }
      } else if (eyeType === 'chill') {
        const rx = 4.2, ry = 4.8;
        drawSparklingEye(ctx, ex, eyeY + 0.3, rx, ry, glow);
        // Nét mí lờ đờ đặc trưng nghề nghiệp/cá tính
        ctx.fillStyle = c.skin;
        ctx.fillRect(ex - rx - 1.2, eyeY - ry - 1, (rx + 1.2) * 2, ry * 0.72 + 1);
        ink(ctx, 1.8);
        ctx.beginPath(); ctx.moveTo(ex - rx - 0.5, eyeY - ry * 0.22); ctx.lineTo(ex + rx + 0.5, eyeY - ry * 0.22); ctx.stroke();
        if (isFemale) drawLashes(ctx, ex, eyeY + 0.3, rx, ry * 0.7, s);
      } else {
        const rx = eyeType === 'wide' ? 4.7 : eyeType === 'glasses' ? 3.85 : 4.3;
        const ry = eyeType === 'wide' ? 5.5 : eyeType === 'glasses' ? 4.55 : 5.1;
        drawSparklingEye(ctx, ex, eyeY, rx, ry, glow);
        if (isFemale) drawLashes(ctx, ex, eyeY, rx, ry, s);
      }
    }

    // Kính đặc trưng theo nghề nghiệp
    if (c.eye === 'glasses') {
      ink(ctx, 1.45); ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      for (const s of [-1, 1]) {
        const gx = cx + s * dx;
        if (c.gShape === 'square') rRect(ctx, gx - 6.3, eyeY - 5.2, 12.6, 10.4, 2.8);
        else { ctx.beginPath(); ctx.arc(gx, eyeY, 6.2, 0, Math.PI * 2); }
        ctx.fill(); ctx.stroke();
        // Vệt phản chiếu nhẹ trên tròng kính
        ctx.save(); ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(gx - 3.6, eyeY - 2.6); ctx.lineTo(gx - 1.8, eyeY - 3.8); ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath(); ctx.moveTo(cx - 3.0, eyeY - 0.2); ctx.lineTo(cx + 3.0, eyeY - 0.2); ctx.stroke();
    }

    // Miệng chúm chím cực nhỏ: stroke 1.3px, màu #5A3E36, rộng tối đa 3.5px (không fill)
    ctx.strokeStyle = MOUTH_INK; ctx.lineWidth = MOUTH_W; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (pose.expr === 'sleep' || eyeType === 'chill') {
      ctx.moveTo(cx - 1.45, mouthY);
      ctx.quadraticCurveTo(cx, mouthY + 0.55, cx + 1.45, mouthY);
    } else if (pose.expr === 'happy') {
      ctx.moveTo(cx - 1.7, mouthY - 0.25);
      ctx.quadraticCurveTo(cx, mouthY + 1.35, cx + 1.7, mouthY - 0.25);
    } else if (pose.expr === 'wide') {
      ctx.moveTo(cx - 1.3, mouthY - 0.1);
      ctx.quadraticCurveTo(cx, mouthY + 1.25, cx + 1.3, mouthY - 0.1);
    } else {
      ctx.moveTo(cx - 1.65, mouthY - 0.15);
      ctx.quadraticCurveTo(cx, mouthY + 1.15, cx + 1.65, mouthY - 0.15);
    }
    ctx.stroke();
    ctx.restore();
  }

  // ==========================================================================
  // 5. THÚ CƯNG MINI MẮT TRÒN LONG LANH (MÈO MƯỚP & CÚN CORGI)
  // ==========================================================================
  function drawPet(ctx, petType, frame, cx, cy) {
    const p = PET_CONFIG[petType] || PET_CONFIG.tabbyCat;
    const pose = POSES[frame] || POSES.idle;
    const isCat = p.id === 'tabbyCat';
    const bounce = pose.dy * 0.45;
    const walkSwing = frame === 'walk1' ? 1 : frame === 'walk2' ? -1 : 0;
    const py = cy + bounce;

    ctx.save();
    // Bóng oval mềm dưới chân thú cưng
    ctx.save();
    ctx.translate(cx, cy + 16.5);
    ctx.scale(1, 0.34);
    const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, 15);
    sg.addColorStop(0, 'rgba(82, 59, 49, 0.22)');
    sg.addColorStop(1, 'rgba(82, 59, 49, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ink(ctx, 1.7);

    // Đuôi thú cưng
    ctx.save();
    if (isCat) {
      ctx.strokeStyle = INK; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 10, py + 7);
      ctx.bezierCurveTo(cx + 18, py + 4 + walkSwing * 2, cx + 20, py - 6 + walkSwing * 2, cx + 15, py - 8);
      ctx.stroke();
      ctx.strokeStyle = p.body; ctx.lineWidth = 2.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = p.belly;
      ctx.beginPath(); ctx.arc(cx + 12, py + 6 + walkSwing, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // Thân mini tròn mũm mĩm
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(cx + 1, py + 7.5, 11.5, 8.2, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Bụng trắng kem
    ctx.fillStyle = p.belly;
    ctx.beginPath();
    ctx.ellipse(cx - 1.5, py + 9.2, 6.2, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Vằn lưng cho mèo mướp / đốm lưng cho corgi
    ctx.fillStyle = p.stripe;
    if (isCat) {
      for (const ox of [3, 6.8]) {
        rRect(ctx, cx + ox, py + 0.6, 2.2, 5.2, 1.1); ctx.fill();
      }
    }

    // 4 chân ngắn bước lon ton
    for (const [lx, shift] of [[-6, walkSwing * 1.6], [-1.5, -walkSwing * 1.6], [5, -walkSwing * 1.6], [8.5, walkSwing * 1.6]]) {
      ctx.fillStyle = p.belly;
      rRect(ctx, cx + lx - 2.1, py + 11.2 + shift * 0.5, 4.2, 5.2, 2.0);
      ctx.fill(); ctx.stroke();
    }

    // Đầu thú cưng to tròn đáng yêu
    const hx = cx - 4.5, hy = py - 2.8;
    // Tai
    for (const s of [-1, 1]) {
      ctx.fillStyle = p.body;
      ctx.beginPath();
      if (isCat) {
        ctx.moveTo(hx + s * 4.2, hy - 7.5);
        ctx.lineTo(hx + s * 10.6, hy - 14.5);
        ctx.lineTo(hx + s * 11.2, hy - 4.5);
      } else {
        ctx.moveTo(hx + s * 4.0, hy - 7.2);
        ctx.quadraticCurveTo(hx + s * 12.2, hy - 16.5, hx + s * 12.5, hy - 8.5);
        ctx.quadraticCurveTo(hx + s * 12.0, hy - 4.0, hx + s * 9.8, hy - 3.5);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = p.earInner;
      ctx.beginPath();
      ctx.ellipse(hx + s * 8.6, hy - 9.0, 2.0, 3.0, s * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mặt tròn
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 11.4, 9.8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Vằn trán mèo mướp hoặc mảng mõm trắng cún corgi
    if (isCat) {
      ctx.strokeStyle = p.stripe; ctx.lineWidth = 1.5;
      for (const ox of [-2.4, 0, 2.4]) {
        ctx.beginPath(); ctx.moveTo(hx + ox, hy - 8.8); ctx.lineTo(hx + ox, hy - 5.6); ctx.stroke();
      }
    } else {
      ctx.fillStyle = p.belly;
      ctx.beginPath(); ctx.ellipse(hx, hy + 2.8, 6.2, 4.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(hx, hy - 3.5, 2.0, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Má hồng đào
    ctx.fillStyle = BLUSH_FILL;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(hx + s * 6.8, hy + 2.6, 2.4, 1.1, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Đôi mắt tròn long lanh 3 lớp
    for (const s of [-1, 1]) {
      const ex = hx + s * 4.5, ey = hy + 0.3;
      if (pose.expr === 'sleep') {
        ink(ctx, 1.3); ctx.beginPath(); ctx.arc(ex, ey + 0.5, 2.1, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      } else if (pose.expr === 'happy') {
        ink(ctx, 1.3); ctx.beginPath(); ctx.arc(ex, ey + 1.2, 2.1, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();
      } else {
        drawSparklingEye(ctx, ex, ey, 2.45, 2.75, p.irisGlow);
      }
    }

    // Mũi nhỏ & miệng chúm chím
    ctx.fillStyle = isCat ? '#FF9AA8' : INK;
    ctx.beginPath(); ctx.ellipse(hx, hy + 2.3, 1.2, 0.85, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = MOUTH_INK; ctx.lineWidth = 1.05; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 1.5, hy + 3.8); ctx.quadraticCurveTo(hx, hy + 4.8, hx + 1.5, hy + 3.8);
    ctx.stroke();

    ctx.restore();
  }

  // ==========================================================================
  // 6. HÀM VẼ THÂN & ĐẦU DÙNG CHUNG (GIỮ NGUYÊN CẤU TRÚC MODULAR PAPER-DOLL)
  // ==========================================================================
  function drawBaseCharacter(ctx, c, pose, opts = {}) {
    const cx = SPRITE_W / 2;
    const headY = 58 + pose.dy, torsoY = 85 + pose.dy, hipY = 120 + (pose.sit ? 4 : pose.dy);
    const hasPants = c.widePants || c.outfit === 'vest' || c.outfit === 'hoodie' || c.outfit === 'jacket' || c.outfit === 'vipSuit' || (c.gender === 'male' && c.outfit !== 'dress');
    const showShadow = opts.shadow !== undefined ? Boolean(opts.shadow) : !opts.sticker;
    if (showShadow && !opts.sticker) {
      drawFootShadow(ctx, cx, pose);
    }
    ctx.save(); ctx.translate(cx, headY); ctx.rotate(pose.tilt); drawHair(ctx, c, 0, 0, 'back'); ctx.restore();
    ink(ctx);
    for (const [s, m] of [[-1, pose.lLeg], [1, pose.rLeg]]) {
      ctx.save(); ctx.translate(cx + s * 6.8 + m[0], hipY + m[1]); ctx.rotate(m[2]);
      ctx.fillStyle = hasPants ? c.c2 : c.skin; rRect(ctx, -3.8, -2, 7.6, pose.sit ? 11 : 17, 3.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.shoe; ctx.beginPath(); ctx.ellipse(s, pose.sit ? 10 : 16.5, 5.6, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.save(); ctx.translate(cx, torsoY); ctx.rotate(pose.tilt * 0.8);
    drawOutfit(ctx, c, 0, 0);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 14, 5); ctx.rotate(s * (0.1 + pose.arm)); ink(ctx);
      ctx.fillStyle = c.outfit === 'overalls' ? c.c2 : c.c1; rRect(ctx, -3.6, -1.5, 7.2, 13, 3.5); ctx.fill(); ctx.stroke();
      if (s === 1 && c.prop) drawAccessory(ctx, c, 2, 13, 'prop');
      ctx.fillStyle = c.skin; ctx.beginPath(); ctx.arc(0, 13, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    // Cổ & đổ bóng cổ
    ink(ctx); ctx.fillStyle = c.skin; rRect(ctx, cx - 3.6, torsoY - 6, 7.2, 8.5, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(115, 76, 58, 0.20)'; ctx.beginPath(); ctx.ellipse(cx, torsoY - 1, 7.5, 3.0, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(cx, headY); ctx.rotate(pose.tilt); ink(ctx);
    for (const s of [-1, 1]) {
      ctx.fillStyle = c.skin; ctx.beginPath(); ctx.ellipse(s * 23.5, 5.5, 3.8, 4.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    headPath(ctx, 0, 0); ctx.fillStyle = c.skin; ctx.fill(); ctx.stroke();
    drawFace(ctx, c, 0, 0, pose);
    drawHair(ctx, c, 0, 0, 'front');
    drawAccessory(ctx, c, 0, 0, 'head');
    ctx.restore();
    drawAccessory(ctx, c, cx, torsoY, 'neck');
    if (pose.expr === 'sleep') {
      ctx.save(); ctx.fillStyle = '#92B2CE'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.4;
      ctx.font = 'bold 13px sans-serif'; ctx.strokeText('zZ', cx + 24, headY - 16); ctx.fillText('zZ', cx + 24, headY - 16); ctx.restore();
    }
  }

  // Render Offscreen Sprite Cache chuẩn HD 2x (256x320) -> thu về 128x160 / 64x80 cực nét
  function renderFrame(c, frame, sticker = false, shadow = !sticker) {
    const pose = POSES[frame] || POSES.idle;
    const base = makeCanvas(CACHE_W, CACHE_H);
    const bCtx = base.getContext('2d');
    bCtx.save();
    bCtx.scale(CACHE_SCALE, CACHE_SCALE);
    drawBaseCharacter(bCtx, c, pose, { sticker, shadow: sticker ? false : shadow });
    bCtx.restore();
    if (!sticker) return base;

    const sil = makeCanvas(CACHE_W, CACHE_H), sCtx = sil.getContext('2d');
    sCtx.drawImage(base, 0, 0); sCtx.globalCompositeOperation = 'source-in';
    sCtx.fillStyle = '#FFFFFF'; sCtx.fillRect(0, 0, CACHE_W, CACHE_H);
    const out = makeCanvas(CACHE_W, CACHE_H), oCtx = out.getContext('2d');
    if (shadow) {
      oCtx.save(); oCtx.scale(CACHE_SCALE, CACHE_SCALE);
      drawFootShadow(oCtx, SPRITE_W / 2, pose);
      oCtx.restore();
    }
    const sw = STICKER_W * CACHE_SCALE;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      oCtx.drawImage(sil, Math.cos(a) * sw, Math.sin(a) * sw);
    }
    oCtx.drawImage(base, 0, 0);
    return out;
  }

  function renderPetFrame(petType, frame) {
    const canvas = makeCanvas(PET_CACHE_W, PET_CACHE_H);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(CACHE_SCALE, CACHE_SCALE);
    drawPet(ctx, petType, frame, PET_W / 2, PET_H / 2 + 6);
    ctx.restore();
    return canvas;
  }

  // ==========================================================================
  // 7. PUBLIC API (TƯƠNG THÍCH 100% VỚI building.js, residents.js, events.js)
  // ==========================================================================
  function getSprite(charId, frame = 'idle', opts = {}) {
    const sticker = Boolean(opts && opts.sticker);
    const shadow = opts && opts.shadow !== undefined ? Boolean(opts.shadow) : !sticker;
    const key = `${charId}:${frame}:${sticker ? 1 : 0}:${shadow ? 1 : 0}`;
    let sprite = cache.get(key);
    if (!sprite) {
      sprite = renderFrame(charMap.get(charId) || CHARACTER_CONFIG[0], frame, sticker, shadow);
      cache.set(key, sprite);
    }
    return sprite;
  }

  function getPetSprite(petType = 'tabbyCat', frame = 'idle') {
    const id = PET_CONFIG[petType] ? petType : 'tabbyCat';
    const key = `${id}:${frame}`;
    let sprite = petCache.get(key);
    if (!sprite) {
      sprite = renderPetFrame(id, frame);
      petCache.set(key, sprite);
    }
    return sprite;
  }

  function preloadAll() {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    for (const c of CHARACTER_CONFIG) for (const f of FRAMES) getSprite(c.id, f);
    for (const petId of Object.keys(PET_CONFIG)) for (const f of FRAMES) getPetSprite(petId, f);
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return { totalCharacters: CHARACTER_CONFIG.length, totalSprites: cache.size, totalPetSprites: petCache.size, durationMs: +(t1 - t0).toFixed(2) };
  }

  function drawPetSprite(ctx, petType, frame, x, y, opts = {}) {
    const sprite = getPetSprite(petType, frame);
    const sc = opts.scale !== undefined ? opts.scale : 1;
    const w = (PET_W / 2) * sc, h = (PET_H / 2) * sc;
    const anc = opts.anchorBottomCenter !== false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    if (opts.flipX) {
      ctx.translate(x, y); ctx.scale(-1, 1);
      ctx.drawImage(sprite, anc ? -w / 2 : 0, anc ? -h : 0, w, h);
    } else {
      ctx.drawImage(sprite, anc ? x - w / 2 : x, anc ? y - h : y, w, h);
    }
    ctx.restore();
  }

  function draw(ctx, charId, frame, x, y, opts = {}) {
    const sprite = getSprite(charId, frame, opts);
    const sc = opts.scale !== undefined ? opts.scale : 1;
    const w = (SPRITE_W / 2) * sc, h = (SPRITE_H / 2) * sc;
    const anc = opts.anchorBottomCenter !== false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    if (opts.flipX) {
      ctx.translate(x, y); ctx.scale(-1, 1);
      ctx.drawImage(sprite, anc ? -w / 2 : 0, anc ? -h : 0, w, h);
    } else {
      ctx.drawImage(sprite, anc ? x - w / 2 : x, anc ? y - h : y, w, h);
    }
    ctx.restore();

    // Tùy chọn vẽ thú cưng mini (mèo mướp / cún corgi) đi cạnh cư dân
    if (opts.pet) {
      const petType = typeof opts.pet === 'string' ? opts.pet : 'tabbyCat';
      const side = opts.petSide !== undefined ? opts.petSide : (opts.flipX ? 1 : -1);
      drawPetSprite(ctx, petType, frame, x + side * 22 * sc, y - 1 * sc, {
        scale: sc * (opts.petScale || 0.92),
        flipX: Boolean(opts.flipX),
        anchorBottomCenter: anc,
      });
    }
  }

  const ChibiSprites = {
    WIDTH: SPRITE_W, HEIGHT: SPRITE_H,
    CACHE_WIDTH: CACHE_W, CACHE_HEIGHT: CACHE_H, CACHE_SCALE,
    DISPLAY_WIDTH: SPRITE_W / 2, DISPLAY_HEIGHT: SPRITE_H / 2,
    FRAMES, CHARACTERS: CHARACTER_CONFIG, CHARACTER_CONFIG,
    PETS: PET_CONFIG, PET_CONFIG,
    drawBaseCharacter, drawFootShadow, drawSparklingEye, drawFace, drawHair, drawOutfit, drawAccessory,
    drawPet, getPetSprite, drawPetSprite,
    preloadAll, getSprite, draw,
    clearCache: () => { cache.clear(); petCache.clear(); },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = ChibiSprites;
  else global.ChibiSprites = ChibiSprites;
})(typeof window !== 'undefined' ? window : globalThis);