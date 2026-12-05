/**
 * ============================================================================
 * COZY APARTMENT — NỘI THẤT ISOMETRIC 2.5D & ÁNH SÁNG ẤM BAN ĐÊM
 * File: highrise_interior_art.js
 * ============================================================================
 *  - Bảng màu tổng thể đậm hơn 1 tông — ấm áp & không chói mắt:
 *      + Viền nét nâu cacao đậm #422E26 sắc nét (1.4px).
 *      + Gỗ nội thất màu sồi ấm #C99765, sàn gỗ mật ong ấm không bợt phấn.
 *      + Cỏ xanh matcha đậm ấm #90BC78, cát mật ong #E5D1A8, nhựa ghi #677182,
 *        mái ngói đỏ đất nung trầm #D45555.
 *  - Cơ chế Ban Đêm tự nhiên 100% chuẩn game Cozy (ZERO fillRect / hộp tối):
 *      + Phòng TẮT ĐÈN đi ngủ: KHÔNG vẽ thêm hộp tối hay đa giác xanh đậm đè
 *        lên phòng — để phòng hưởng đúng lớp bầu không khí đêm xanh indigo dịu
 *        tự nhiên của toàn màn hình, chỉ thêm 1 bóng đèn ngủ cực nhỏ màu xanh
 *        nhạt/vàng mờ hắt rất nhẹ gần gối và chữ zZ bay khẽ thanh thoát.
 *      + Phòng BẬT ĐÈN thức khuya: Dùng ctx.clip() khóa chặt trong đường viền
 *        chính xác gồm 2 bức tường sau và mặt sàn hình thoi của riêng phòng đó,
 *        tô lớp ánh sáng vàng mật ong ấm áp (#FFE9B8) cùng quầng sáng đèn bàn /
 *        đèn trần mềm mại (radialGradient) tỏa nhẹ qua khung cửa kính — tuyệt
 *        đối không lem một pixel nào ra mái nhà hay bầu trời.
 *  - Phòng mới mở (Lv.0) trống gọn gàng (sàn gỗ sồi ấm, nệm trải sàn đơn sơ,
 *    chấm tròn mờ đánh dấu vị trí lắp đồ); nâng cấp món nào (Lv.1 -> Lv.3)
 *    mới xuất hiện món đó.
 *
 * Xuất ra global: window.HighriseInteriorArt
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. BẢNG MÀU COZY ĐẬM HƠN 1 TÔNG — ẤM ÁP & KHÔNG CHÓI MẮT (#422E26, 1.4px)
  // ==========================================================================
  const COZY_PALETTE = Object.freeze({
    grass: '#90BC78',
    sidewalk: '#E5D1A8',
    asphalt: '#677182',
    roofTile: '#D45555',
    oakWood: '#C99765',
    outline: '#422E26',
    warmHoneyLight: '#FFE9B8',
    nightAtmosphere: 'rgba(22, 30, 58, 0.44)',
  });

  const ART = {
    outline: COZY_PALETTE.outline, // #422E26 nâu cacao đậm sắc nét
    outlineRGBA: '66, 46, 38',
    lineW: 1.4,
    thinW: 1.0,
    microW: 0.85,

    // Sàn gỗ sồi mật ong đậm hơn 1 tông (giảm bợt phấn trắng)
    honeyFloor: '#DEC096',
    honeyFloorAlt: '#D3B082',
    honeyFloorNight: '#EED39E',
    honeyFloorNightAlt: '#E2C287',
    honeySeam: '#B58B5B',

    // Ánh sáng vàng mật ong ấm áp #FFE9B8 cho phòng bật đèn ban đêm
    warmHoneyHex: COZY_PALETTE.warmHoneyLight,
    warmNightWallL: '#FFE9B8',
    warmNightWallR: '#F0D6A0',
    warmNightWainscotL: '#E8C98F',
    warmNightWainscotR: '#D8B579',

    // Bóng đổ mềm ấm
    shadowColor: 'rgba(66, 46, 38, 0.17)',

    // Gỗ nội thất màu sồi ấm (#C99765)
    woodTop: '#D9AC7C',
    woodLeft: '#C99765',
    woodRight: '#AE7D4D',
    woodDark: '#8D6038',

    // Vật liệu kem/vải/kim loại trầm ấm hơn 1 tông
    creamTop: '#F7EFE2',
    creamLeft: '#E8DAC4',
    creamRight: '#D6C4AA',
    metalTop: '#DCE3E8',
    metalLeft: '#C1CCD4',
    metalRight: '#A4B3BE',

    // Màu cây xanh matcha đậm ấm
    leafDark: '#5B8F52',
    leafMid: '#76A964',
    leafLight: '#90BC78',
  };

  const BED_THEMES = {
    1: {
      frameTop: '#D9AC7C',
      frameLeft: '#C99765',
      frameRight: '#AE7D4D',
      headboard: '#C99765',
      sheet: '#F8F1E4',
      duvetTop: '#9EC094',
      duvetLeft: '#89AC7F',
      duvetRight: '#74976B',
      cuff: '#F0E4D0',
      pillow: '#F9F2E6',
      pillowShade: '#DDD0BC',
      throwCol: null,
      goldTrim: false,
    },
    2: {
      frameTop: '#D4A582',
      frameLeft: '#BF8E69',
      frameRight: '#A57653',
      headboard: '#E5CAB9',
      sheet: '#F9F2E6',
      duvetTop: '#E6B19E',
      duvetLeft: '#D49A86',
      duvetRight: '#BF8470',
      cuff: '#F4E6D2',
      pillow: '#F9F2E6',
      pillowShade: '#E3D3C4',
      throwCol: '#D48A7C',
      goldTrim: false,
    },
    3: {
      frameTop: '#CFA078',
      frameLeft: '#B9885F',
      frameRight: '#9E704A',
      headboard: '#D8B3C3',
      sheet: '#FAF3E8',
      duvetTop: '#E4BCC9',
      duvetLeft: '#D1A2B2',
      duvetRight: '#BD8C9D',
      cuff: '#F5E8CE',
      pillow: '#FAF3E8',
      pillowShade: '#E2CFD7',
      throwCol: '#D8AC67',
      goldTrim: true,
    },
  };

  const RUG_PALETTES = [
    { main: '#E8CABD', inner: '#F5E7DC', border: '#D4A28E' },
    { main: '#C5DBC0', inner: '#E5F0E0', border: '#9AB990' },
    { main: '#E5D1A8', inner: '#F5EAD2', border: '#CBAF7A' },
    { main: '#D9CDE6', inner: '#EFE8F6', border: '#B6A3CE' },
  ];

  const SOFA_THEMES = {
    1: { top: '#EADECB', left: '#D8C8B2', right: '#C4B29A', cushion: '#9EC094', pillowA: '#E2A08E', pillowB: '#E8CB80' },
    2: { top: '#C4D7BF', left: '#AEC4A9', right: '#97AF92', cushion: '#F4E8D4', pillowA: '#E29E9B', pillowB: '#E8CC82' },
    3: { top: '#E5C9D2', left: '#D4B2BD', right: '#BF9BA7', cushion: '#F6EBD8', pillowA: '#D8AE68', pillowB: '#9EBFD0' },
  };

  const runtime = {
    postRegistered: false,
    frameQueue: [],
    lastFrameMark: 0,
    pillarSizeCache: new Map(),
    lightOverrides: new Map(),
  };

  // ==========================================================================
  // 2. TIỆN ÍCH HÌNH HỌC ISOMETRIC & MÀU SẮC (ZERO fillRect)
  // ==========================================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function hashInt(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pt(c, u, v, z = 0) {
    if (c && typeof c.isoToFloorWorld === 'function') {
      return c.isoToFloorWorld(u, v, z);
    }
    const x = c.top.x + u * (c.right.x - c.top.x) + v * (c.left.x - c.top.x);
    const y = c.top.y + u * (c.right.y - c.top.y) + v * (c.left.y - c.top.y) - z;
    return { x, y };
  }

  function setLine(ctx, w = ART.lineW, color = ART.outline) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function poly(ctx, pts, fill, strokeW = ART.lineW, strokeCol = ART.outline) {
    if (!pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setLine(ctx, strokeW, strokeCol);
      ctx.stroke();
    }
  }

  function quadUV(ctx, c, u, v, du, dv, z, fill, strokeW = 0, strokeCol = ART.outline) {
    const p0 = pt(c, u, v, z);
    const p1 = pt(c, u + du, v, z);
    const p2 = pt(c, u + du, v + dv, z);
    const p3 = pt(c, u, v + dv, z);
    poly(ctx, [p0, p1, p2, p3], fill, strokeW, strokeCol);
  }

  function wallLeftUV(ctx, c, u, v0, v1, z0, h, fill, strokeW = ART.lineW, strokeCol = ART.outline) {
    const a = pt(c, u, v0, z0 + h);
    const b = pt(c, u, v1, z0 + h);
    const d = pt(c, u, v1, z0);
    const e = pt(c, u, v0, z0);
    poly(ctx, [a, b, d, e], fill, strokeW, strokeCol);
  }

  function wallRightUV(ctx, c, v, u0, u1, z0, h, fill, strokeW = ART.lineW, strokeCol = ART.outline) {
    const a = pt(c, u0, v, z0 + h);
    const b = pt(c, u1, v, z0 + h);
    const d = pt(c, u1, v, z0);
    const e = pt(c, u0, v, z0);
    poly(ctx, [a, b, d, e], fill, strokeW, strokeCol);
  }

  function boxUV(ctx, c, u, v, du, dv, z0, h, cols, strokeW = ART.lineW) {
    const b0 = pt(c, u, v, z0);
    const b1 = pt(c, u + du, v, z0);
    const b2 = pt(c, u + du, v + dv, z0);
    const b3 = pt(c, u, v + dv, z0);

    const t0 = pt(c, u, v, z0 + h);
    const t1 = pt(c, u + du, v, z0 + h);
    const t2 = pt(c, u + du, v + dv, z0 + h);
    const t3 = pt(c, u, v + dv, z0 + h);

    poly(ctx, [t3, t2, b2, b3], cols.left, strokeW);
    poly(ctx, [t2, t1, b1, b2], cols.right, strokeW);
    poly(ctx, [t0, t1, t2, t3], cols.top, strokeW);
  }

  function shadowUV(ctx, c, u, v, du, dv, z = 0.2, color = ART.shadowColor) {
    quadUV(ctx, c, u + 0.014, v + 0.014, du, dv, z, color, 0);
  }

  function pill(ctx, x, y, w, h, fill, strokeW = 1.1, r = 6) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    }
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setLine(ctx, strokeW);
      ctx.stroke();
    }
  }

  function getAnimTime() {
    return performance.now() * 0.001;
  }

  function getPillarSizeRatio(floorCorners, floorData) {
    const bid = floorData?.buildingId || 'default';
    let colS = runtime.pillarSizeCache.get(bid);
    if (!Number.isFinite(colS)) {
      if (global.HighriseRender && typeof global.HighriseRender.getLayoutConfig === 'function') {
        try {
          const all = global.HighriseRender.getLayoutConfig();
          if (all?.[bid]?.pillarSize) colS = Number(all[bid].pillarSize);
        } catch {
          colS = NaN;
        }
      }
      if (!Number.isFinite(colS)) {
        const defaults = {
          skyline_tower: 0.2,
          ritzy_beverly: 0.19,
          loft_may_trang: 0.185,
          couple_hoa_giay: 0.18,
          studio_gio_bien: 0.175,
          mini_nang_mai: 0.17,
        };
        colS = defaults[bid] || 0.175;
      }
      runtime.pillarSizeCache.set(bid, colS);
    }
    const w = Number(floorCorners?.w) || 2.5;
    const d = Number(floorCorners?.d) || 2.05;
    return { uCol: colS / w, vCol: colS / d };
  }

  // ==========================================================================
  // 3. XÁC ĐỊNH THỜI GIAN ĐÊM (21:00 – 05:00) & TRẠNG THÁI BẬT / TẮT ĐÈN
  // ==========================================================================
  function detectGameHour(lightPhase) {
    if (lightPhase && Number.isFinite(lightPhase.hour)) {
      return ((lightPhase.hour % 24) + 24) % 24;
    }
    const eng = global.TownEngine;
    if (eng) {
      if (typeof eng.getGameHour === 'function') {
        const h = Number(eng.getGameHour());
        if (Number.isFinite(h)) return ((h % 24) + 24) % 24;
      }
      if (Number.isFinite(eng.gameHour)) return ((eng.gameHour % 24) + 24) % 24;
      if (Number.isFinite(eng.hour)) return ((eng.hour % 24) + 24) % 24;
      if (eng.clock && Number.isFinite(eng.clock.hour)) return ((eng.clock.hour % 24) + 24) % 24;
    }
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      const st = global.CozyBridge.getState();
      if (Number.isFinite(st?.gameHour)) return ((st.gameHour % 24) + 24) % 24;
    }
    return null;
  }

  function getNightMetrics(lightInfo) {
    const lp = lightInfo || {};
    const mode = String(lp.mode || '').toLowerCase();
    const rawNight = clamp(Number(lp.nightAlpha) || 0, 0, 1);
    const rawDusk = clamp(Number(lp.duskAlpha) || 0, 0, 1);
    const hour = detectGameHour(lp);

    const isNightHour = hour !== null && (hour >= 21 || hour < 5);
    const isNightMode = mode === 'night' || mode === 'midnight' || rawNight >= 0.16 || isNightHour;

    let nightIntensity = rawNight;
    if (isNightHour) nightIntensity = Math.max(nightIntensity, 0.88);
    if (mode === 'night' || mode === 'midnight') nightIntensity = Math.max(nightIntensity, 0.85);

    const duskWarmth = clamp((rawDusk - 0.35) / 0.65, 0, 1) * 0.45;
    const warmStrength = clamp(Math.max(nightIntensity, duskWarmth), 0, 1);

    return {
      isNight: isNightMode,
      nightIntensity: clamp(nightIntensity, 0, 1),
      duskWarmth,
      warmStrength,
      hour,
    };
  }

  function isFloorLitAtNight(floorData, gameHour) {
    if (!floorData || floorData.isLobby || floorData.floor === 0) return true;

    const bid = floorData.buildingId || 'building';
    const floor = Number(floorData.floor) || 1;
    const overrideKey = `${bid}:${floor}`;
    if (runtime.lightOverrides.has(overrideKey)) {
      return Boolean(runtime.lightOverrides.get(overrideKey));
    }

    const units = Array.isArray(floorData.units) ? floorData.units : [];
    const hasTenants = units.some((u) => (u.tenantCount || u.tenants?.length || 0) > 0);
    const totalResFloors = Math.max(1, (floorData.totalFloors || 3) - 1);

    const timeBucket = gameHour !== null
      ? Math.floor(((gameHour + 24) % 24) / 2)
      : Math.floor(Date.now() / 120000);

    if (totalResFloors === 2) {
      const studyFloor = (hashInt(`${bid}_${timeBucket}`) % 2) + 1;
      return floor === studyFloor;
    }

    const h = hashInt(`${bid}_f${floor}_t${timeBucket}`);
    const threshold = hasTenants ? 65 : 58;
    const lateNightPenalty = gameHour !== null && gameHour >= 1 && gameHour < 5 ? 15 : 0;
    const isStudyNightOwl = floor === 1 && bid !== 'mini_nang_mai';
    if (isStudyNightOwl && (h % 100) < 78) return true;

    return (h % 100) < (threshold - lateNightPenalty);
  }

  // ==========================================================================
  // 4. ĐỌC ĐÚNG CẤP NỘI THẤT TỪ highrise-core.js (Lv.0 -> Lv.3, KHÔNG ÉP MẶC ĐỊNH)
  // ==========================================================================
  function getFloorUpgradeProfile(floorData) {
    const rawUnits = Array.isArray(floorData?.units) ? floorData.units : [];
    const bid = floorData?.buildingId || floorData?.building?.id || '';

    const units = rawUnits.map((u) => {
      if ((Array.isArray(u?.slots) && u.slots.length > 0) || (u?.furniture && typeof u.furniture === 'object')) {
        return u;
      }
      if (bid && u?.id && global.HighriseCore && typeof global.HighriseCore.getUnitSnapshot === 'function') {
        return global.HighriseCore.getUnitSnapshot(bid, u.id) || u;
      }
      return u;
    });

    const isLuxury =
      bid === 'ritzy_beverly' ||
      bid === 'skyline_tower' ||
      floorData?.building?.unitType === 'ritzy_luxury' ||
      floorData?.building?.unitType === 'skyline_vip' ||
      units.some((u) => u?.unitType === 'ritzy_luxury' || u?.unitType === 'skyline_vip');

    const isCouple =
      bid === 'couple_hoa_giay' ||
      bid === 'loft_may_trang' ||
      floorData?.building?.unitType === 'couple_apartment' ||
      floorData?.building?.unitType === 'youth_loft' ||
      units.some((u) => u?.unitType === 'couple_apartment' || u?.unitType === 'youth_loft');

    function maxSlotLevel(ids) {
      let best = 0;
      units.forEach((u) => {
        if (!u) return;
        if (Array.isArray(u.slots)) {
          u.slots.forEach((s) => {
            if (ids.includes(s.id) && Number(s.level) > best) {
              best = Number(s.level);
            }
          });
        } else if (u.furniture && typeof u.furniture === 'object') {
          ids.forEach((id) => {
            if (Number(u.furniture[id]) > best) best = Number(u.furniture[id]);
          });
        }
      });
      return clamp(best, 0, 3);
    }

    const bedLv = maxSlotLevel(['bed', 'double_bed', 'king_bed']);
    const sofaLv = maxSlotLevel(['mini_sofa', 'living_sofa', 'sofa_tv']);
    const deskLv = maxSlotLevel(['study_desk', 'work_desk']);
    const fridgeLv = maxSlotLevel(['mini_fridge', 'double_fridge', 'side_by_side_fridge']);
    const kitchenLv = maxSlotLevel(['mini_kitchen', 'stove_dining', 'luxury_island']);
    const acLv = maxSlotLevel(['ac', 'central_ac']);
    const artLv = maxSlotLevel(['wall_art']);
    const plantLv = maxSlotLevel(['balcony_plant', 'flower_balcony', 'balcony_garden']);
    const bathLv = maxSlotLevel(['bathtub_wc']);

    const installedKinds = [
      bedLv,
      sofaLv,
      deskLv,
      fridgeLv,
      kitchenLv,
      acLv,
      artLv,
      plantLv,
      bathLv,
    ].filter((lv) => lv >= 1).length;

    return {
      isLuxury,
      isCouple,
      bedLv,
      sofaLv,
      deskLv,
      fridgeLv,
      kitchenLv,
      acLv,
      artLv,
      plantLv,
      bathLv,
      installedKinds,
      isEmptyRoom: installedKinds === 0,
      units,
    };
  }

  // ==========================================================================
  // 5. CHI TIẾT PHÒNG TRỐNG (Lv.0): NỆM TRẢI SÀN ĐƠN SƠ & CHẤM TRÒN ĐÁNH DẤU
  // ==========================================================================
  function drawEmptySlotMarker(ctx, c, u, v, z = 0.5, isWarmLit = false) {
    const p = pt(c, u, v, z);
    ctx.save();
    ctx.fillStyle = isWarmLit ? 'rgba(130, 94, 58, 0.16)' : 'rgba(104, 74, 50, 0.16)';
    ctx.strokeStyle = isWarmLit ? 'rgba(114, 80, 48, 0.38)' : 'rgba(92, 65, 44, 0.36)';
    ctx.lineWidth = 1.05;
    ctx.setLineDash([2.2, 2.2]);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 7.2, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = isWarmLit ? 'rgba(114, 80, 48, 0.44)' : 'rgba(90, 62, 42, 0.40)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWallSlotMarker(ctx, c, wallSide, coord, z, isWarmLit = false) {
    const p = wallSide === 'left' ? pt(c, 0.025, coord, z) : pt(c, coord, 0.025, z);
    ctx.save();
    ctx.fillStyle = isWarmLit ? 'rgba(130, 94, 58, 0.14)' : 'rgba(104, 74, 50, 0.14)';
    ctx.strokeStyle = isWarmLit ? 'rgba(114, 80, 48, 0.34)' : 'rgba(92, 65, 44, 0.32)';
    ctx.lineWidth = 1.0;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(92, 65, 44, 0.38)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawStarterFloorMat(ctx, c, isWarmLit) {
    const u0 = 0.09;
    const v0 = 0.62;
    const du = 0.22;
    const dv = 0.18;

    shadowUV(ctx, c, u0, v0, du, dv, 0.2, 'rgba(66, 46, 38, 0.14)');

    boxUV(ctx, c, u0, v0, du, dv, 0.2, 2.2, {
      top: isWarmLit ? '#EEDCC0' : '#E5D1A8',
      left: '#D4BE98',
      right: '#BFA782',
    }, 1.15);

    boxUV(ctx, c, u0 + 0.075, v0 + 0.015, du - 0.088, dv - 0.03, 2.4, 1.8, {
      top: isWarmLit ? '#BFD2B4' : '#AFC4A4',
      left: '#98AF8D',
      right: '#849B79',
    }, 1.05);

    drawPuffyPillow(ctx, c, u0 + 0.018, v0 + 0.04, 0.052, dv - 0.08, 2.4, '#F8F1E3', '#DDD0BC');

    return {
      sleepAnchor: pt(c, u0 + 0.12, v0 + dv * 0.5, 16),
      pillowPt: pt(c, u0 + 0.045, v0 + dv * 0.5, 6),
    };
  }

  // ==========================================================================
  // 6. CHI TIẾT TƯỜNG SAU: TRANH TREO, ĐIỀU HÒA, ĐÈN TREO TƯỜNG, HÒM THƯ
  // ==========================================================================
  function drawWallPaintingLeft(ctx, c, v0, v1, z0, h, styleIdx, isWarmLit, artLv = 1) {
    const frameCol = artLv >= 3 ? '#C99748' : isWarmLit ? '#BD8652' : '#A97343';
    const canvasBg = isWarmLit ? '#FAF2E1' : '#F2E7D5';
    const u = 0.018;

    wallLeftUV(ctx, c, u, v0, v1, z0, h, frameCol, ART.lineW);
    const padV = (v1 - v0) * 0.12;
    const padZ = h * 0.14;
    wallLeftUV(ctx, c, u + 0.004, v0 + padV, v1 - padV, z0 + padZ, h - padZ * 2, canvasBg, 0.85);

    const vm = (v0 + v1) * 0.5;
    const zm = z0 + h * 0.5;
    if (styleIdx % 2 === 0) {
      const pL = pt(c, u + 0.006, v0 + padV, z0 + padZ);
      const pR = pt(c, u + 0.006, v1 - padV, z0 + padZ);
      const pPeak = pt(c, u + 0.006, vm - (v1 - v0) * 0.12, zm + h * 0.06);
      const pPeak2 = pt(c, u + 0.006, vm + (v1 - v0) * 0.18, zm - h * 0.02);
      poly(ctx, [pL, pPeak, pPeak2, pR], artLv >= 3 ? '#74A67A' : COZY_PALETTE.grass, 0);

      const sun = pt(c, u + 0.007, vm + (v1 - v0) * 0.14, zm + h * 0.18);
      ctx.fillStyle = artLv >= 3 ? '#E5B45A' : '#E3A086';
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const b0 = pt(c, u + 0.006, vm, z0 + padZ + 2);
      const b1 = pt(c, u + 0.006, vm, z0 + h - padZ - 3);
      setLine(ctx, 1.1, '#55824F');
      ctx.beginPath();
      ctx.moveTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();

      const leafA = pt(c, u + 0.006, vm - (v1 - v0) * 0.14, zm);
      const leafB = pt(c, u + 0.006, vm + (v1 - v0) * 0.14, zm + 2);
      ctx.fillStyle = COZY_PALETTE.grass;
      ctx.beginPath();
      ctx.ellipse(leafA.x, leafA.y, 2.8, 1.8, -0.4, 0, Math.PI * 2);
      ctx.ellipse(leafB.x, leafB.y, 2.8, 1.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWallPaintingRight(ctx, c, u0, u1, z0, h, styleIdx, isWarmLit, artLv = 1) {
    const frameCol = artLv >= 3 ? '#C29143' : isWarmLit ? '#B57F4C' : '#A06B3E';
    const canvasBg = isWarmLit ? '#F7EDD8' : '#E8DEC9';
    const v = 0.018;

    wallRightUV(ctx, c, v, u0, u1, z0, h, frameCol, ART.lineW);
    const padU = (u1 - u0) * 0.12;
    const padZ = h * 0.14;
    wallRightUV(ctx, c, v + 0.004, u0 + padU, u1 - padU, z0 + padZ, h - padZ * 2, canvasBg, 0.85);

    const um = (u0 + u1) * 0.5;
    const zm = z0 + h * 0.5;
    if (styleIdx % 2 === 0) {
      const w0 = pt(c, u0 + padU, v + 0.006, z0 + padZ);
      const w1 = pt(c, u1 - padU, v + 0.006, z0 + padZ);
      const w2 = pt(c, u1 - padU, v + 0.006, zm);
      const w3 = pt(c, u0 + padU, v + 0.006, zm - 1);
      poly(ctx, [w0, w1, w2, w3], '#92BAC7', 0);
      const sun = pt(c, um, v + 0.007, zm + h * 0.18);
      ctx.fillStyle = '#E8B874';
      ctx.beginPath();
      ctx.arc(sun.x, sun.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const a = pt(c, um - (u1 - u0) * 0.12, v + 0.006, zm);
      const b = pt(c, um + (u1 - u0) * 0.14, v + 0.006, zm - 1);
      ctx.fillStyle = '#DA9C8D';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COZY_PALETTE.grass;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawIsoWallAC(ctx, c, acLv, isWarmLit) {
    const wallH = c.floorH || 67;
    const u0 = 0.26;
    const du = acLv >= 3 ? 0.26 : 0.22;
    const v0 = 0.015;
    const dv = 0.065;
    const z0 = Math.max(30, wallH - 21);
    const h = acLv >= 3 ? 9.5 : 8.2;

    const bodyCols = acLv >= 3
      ? { top: '#F7F0E3', left: '#E9DFCC', right: '#D7CBB4' }
      : acLv === 2
        ? { top: '#F4F7F8', left: '#E1E9EE', right: '#CDD9E0' }
        : { top: '#F2EDE4', left: '#E0D9CD', right: '#CDC4B6' };

    boxUV(ctx, c, u0, v0, du, dv, z0, h, bodyCols, 1.2);

    const ventA = pt(c, u0 + 0.025, v0 + dv + 0.002, z0 + 2.2);
    const ventB = pt(c, u0 + du - 0.025, v0 + dv + 0.002, z0 + 2.2);
    setLine(ctx, 1.2, '#5F4E46');
    ctx.beginPath();
    ctx.moveTo(ventA.x, ventA.y);
    ctx.lineTo(ventB.x, ventB.y);
    ctx.stroke();

    const led = pt(c, u0 + du - 0.032, v0 + dv + 0.003, z0 + h * 0.62);
    ctx.fillStyle = acLv >= 3 ? '#6BC4B0' : acLv === 2 ? '#78BFDF' : COZY_PALETTE.grass;
    ctx.beginPath();
    ctx.arc(led.x, led.y, 1.5, 0, Math.PI * 2);
    ctx.fill();

    if (acLv >= 3) {
      const trimA = pt(c, u0 + 0.015, v0 + dv + 0.002, z0 + h - 1.5);
      const trimB = pt(c, u0 + du - 0.015, v0 + dv + 0.002, z0 + h - 1.5);
      setLine(ctx, 1.0, '#C89B4D');
      ctx.beginPath();
      ctx.moveTo(trimA.x, trimA.y);
      ctx.lineTo(trimB.x, trimB.y);
      ctx.stroke();
    }

    if (acLv >= 2 && !isWarmLit) {
      ctx.save();
      setLine(ctx, 0.9, 'rgba(130, 190, 218, 0.52)');
      const w1 = pt(c, u0 + du * 0.35, v0 + dv + 0.02, z0 - 1);
      const w2 = pt(c, u0 + du * 0.35, v0 + dv + 0.07, z0 - 5);
      const w3 = pt(c, u0 + du * 0.65, v0 + dv + 0.02, z0 - 1);
      const w4 = pt(c, u0 + du * 0.65, v0 + dv + 0.07, z0 - 5);
      ctx.beginPath();
      ctx.moveTo(w1.x, w1.y);
      ctx.lineTo(w2.x, w2.y);
      ctx.moveTo(w3.x, w3.y);
      ctx.lineTo(w4.x, w4.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWallSconce(ctx, c, wallSide, coord, z, isGlowing) {
    const pos = wallSide === 'left'
      ? pt(c, 0.025, coord, z)
      : pt(c, coord, 0.025, z);

    ctx.save();
    ctx.fillStyle = '#BD8E52';
    setLine(ctx, 1.1);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y + 3.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isGlowing ? ART.warmHoneyHex : '#E8D6BC';
    setLine(ctx, ART.lineW);
    ctx.beginPath();
    ctx.moveTo(pos.x - 4.2, pos.y + 1.5);
    ctx.lineTo(pos.x - 2.6, pos.y - 4.2);
    ctx.lineTo(pos.x + 2.6, pos.y - 4.2);
    ctx.lineTo(pos.x + 4.2, pos.y + 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isGlowing) {
      ctx.fillStyle = '#FFF6DC';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y + 1.4, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return pos;
  }

  function drawLobbyMailboxes(ctx, c, isWarmLit) {
    const u = 0.022;
    const v0 = 0.56;
    const v1 = 0.86;
    const z0 = 14;
    const h = 21;

    boxUV(ctx, c, u, v0, 0.045, v1 - v0, z0, h, {
      top: isWarmLit ? '#DFB584' : '#D2A472',
      left: isWarmLit ? '#CE9D6B' : '#C99765',
      right: isWarmLit ? '#B88757' : '#A87749',
    }, ART.lineW);

    const cols = 4;
    const rows = 2;
    const dv = (v1 - v0 - 0.03) / cols;
    const dh = (h - 3) / rows;
    const boxColors = ['#F5EBD6', '#E9D5BC', '#DAE6D2', '#EED8D2'];

    for (let r = 0; r < rows; r += 1) {
      for (let k = 0; k < cols; k += 1) {
        const cv0 = v0 + 0.015 + k * dv + 0.004;
        const cv1 = cv0 + dv - 0.008;
        const cz0 = z0 + 1.5 + r * dh + 0.6;
        const ch = dh - 1.2;
        wallLeftUV(ctx, c, u + 0.047, cv0, cv1, cz0, ch, boxColors[(k + r) % boxColors.length], 0.9);

        const sA = pt(c, u + 0.048, cv0 + (cv1 - cv0) * 0.22, cz0 + ch * 0.68);
        const sB = pt(c, u + 0.048, cv1 - (cv1 - cv0) * 0.22, cz0 + ch * 0.68);
        setLine(ctx, 1.0, ART.outline);
        ctx.beginPath();
        ctx.moveTo(sA.x, sA.y);
        ctx.lineTo(sB.x, sB.y);
        ctx.stroke();
      }
    }
  }

  // ==========================================================================
  // 7. TRỤC GIAO THÔNG: CẦU THANG BỘ 3D & THANG MÁY KÍNH TRONG SUỐT
  // ==========================================================================
  function drawIsoStaircase3D(ctx, c, floorData, isWarmLit) {
    const wallH = c.floorH || 67;
    const isTopFloor = floorData.floor >= (floorData.totalFloors || 3) - 1;
    const u0 = 0.61;
    const uSpan = 0.31;
    const v0 = 0.05;
    const vSpan = 0.21;

    const treadCol = isWarmLit ? '#E7C590' : '#D9B17E';
    const riserCol = isWarmLit ? '#CE9E6B' : '#C99765';
    const sideCol = isWarmLit ? '#B58453' : '#A67648';

    if (isTopFloor) {
      boxUV(ctx, c, u0, v0, uSpan, vSpan, 0, 3.5, {
        top: treadCol,
        left: riserCol,
        right: sideCol,
      }, ART.lineW);

      const posts = [u0 + 0.02, u0 + uSpan * 0.5, u0 + uSpan - 0.02];
      setLine(ctx, ART.lineW);
      posts.forEach((pu) => {
        const pB = pt(c, pu, v0 + vSpan, 3.5);
        const pT = pt(c, pu, v0 + vSpan, 18);
        ctx.beginPath();
        ctx.moveTo(pB.x, pB.y);
        ctx.lineTo(pT.x, pT.y);
        ctx.stroke();
      });
      const rA = pt(c, u0 + 0.01, v0 + vSpan, 18);
      const rB = pt(c, u0 + uSpan - 0.01, v0 + vSpan, 18);
      setLine(ctx, 2.0, '#9E6E42');
      ctx.beginPath();
      ctx.moveTo(rA.x, rA.y);
      ctx.lineTo(rB.x, rB.y);
      ctx.stroke();
      setLine(ctx, ART.thinW, ART.outline);
      ctx.stroke();
      return;
    }

    const steps = 7;
    const du = uSpan / steps;
    const stepRise = (wallH - 5) / steps;

    for (let i = 0; i < steps; i += 1) {
      const su = u0 + i * du;
      const sh = stepRise * (i + 1);
      boxUV(ctx, c, su, v0, du + 0.005, vSpan, 0, sh, {
        top: treadCol,
        left: riserCol,
        right: sideCol,
      }, 1.15);
    }

    const postU = [u0 + 0.02, u0 + uSpan * 0.48, u0 + uSpan - 0.03];
    const postZ = [stepRise + 1, wallH * 0.48, wallH - 5];
    setLine(ctx, 1.25);
    for (let i = 0; i < postU.length; i += 1) {
      const b = pt(c, postU[i], v0 + vSpan, postZ[i]);
      const t = pt(c, postU[i], v0 + vSpan, postZ[i] + 13);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }
    const hStart = pt(c, postU[0], v0 + vSpan, postZ[0] + 13);
    const hEnd = pt(c, postU[2], v0 + vSpan, postZ[2] + 13);
    setLine(ctx, 2.4, '#AE7B4B');
    ctx.beginPath();
    ctx.moveTo(hStart.x, hStart.y);
    ctx.lineTo(hEnd.x, hEnd.y);
    ctx.stroke();
    setLine(ctx, 1.0, ART.outline);
    ctx.stroke();
  }

  function drawIsoGlassElevator(ctx, c, floorData, isWarmLit) {
    const wallH = c.floorH || 71;
    const u0 = 0.72;
    const du = 0.21;
    const v0 = 0.05;
    const dv = 0.22;
    const floor = Number(floorData.floor) || 0;
    const evFloor = Number(floorData.elevatorFloor) || 0;

    const backTint = isWarmLit ? 'rgba(246, 224, 180, 0.44)' : 'rgba(188, 210, 224, 0.42)';
    wallRightUV(ctx, c, v0 + 0.005, u0, u0 + du, 0, wallH, backTint, 0.9);
    wallLeftUV(ctx, c, u0 + 0.005, v0, v0 + dv, 0, wallH, backTint, 0.9);

    ctx.save();
    setLine(ctx, 0.85, 'rgba(84, 78, 90, 0.50)');
    const c1B = pt(c, u0 + du * 0.38, v0 + dv * 0.42, 0);
    const c1T = pt(c, u0 + du * 0.38, v0 + dv * 0.42, wallH);
    const c2B = pt(c, u0 + du * 0.62, v0 + dv * 0.42, 0);
    const c2T = pt(c, u0 + du * 0.62, v0 + dv * 0.42, wallH);
    ctx.beginPath();
    ctx.moveTo(c1B.x, c1B.y);
    ctx.lineTo(c1T.x, c1T.y);
    ctx.moveTo(c2B.x, c2B.y);
    ctx.lineTo(c2T.x, c2T.y);
    ctx.stroke();
    ctx.restore();

    const diff = evFloor - floor;
    if (diff > -0.78 && diff < 0.88) {
      const cabinH = Math.min(40, wallH * 0.60);
      const rawElev = diff * wallH;
      const clampedZ0 = clamp(rawElev, 0, Math.max(0, wallH - cabinH * 0.4));
      const drawH = Math.min(cabinH, wallH - clampedZ0);
      if (drawH > 6) {
        const accent = floorData.palette?.accent || '#D9AE68';
        boxUV(ctx, c, u0 + 0.025, v0 + 0.025, du - 0.05, dv - 0.05, clampedZ0, 3.5, {
          top: ART.warmHoneyHex,
          left: accent,
          right: '#B58D4F',
        }, 1.0);

        const cabGlowL = isWarmLit ? 'rgba(255, 233, 184, 0.82)' : 'rgba(248, 236, 206, 0.72)';
        const cabGlowR = isWarmLit ? 'rgba(240, 214, 156, 0.78)' : 'rgba(220, 228, 234, 0.68)';
        wallRightUV(ctx, c, v0 + dv - 0.025, u0 + 0.025, u0 + du - 0.025, clampedZ0 + 3.5, Math.max(2, drawH - 7), cabGlowL, 1.0);
        wallLeftUV(ctx, c, u0 + du - 0.025, v0 + 0.025, v0 + dv - 0.025, clampedZ0 + 3.5, Math.max(2, drawH - 7), cabGlowR, 1.0);

        const railA = pt(c, u0 + 0.04, v0 + dv - 0.03, clampedZ0 + drawH * 0.44);
        const railB = pt(c, u0 + du - 0.04, v0 + dv - 0.03, clampedZ0 + drawH * 0.44);
        setLine(ctx, 1.1, '#BA904E');
        ctx.beginPath();
        ctx.moveTo(railA.x, railA.y);
        ctx.lineTo(railB.x, railB.y);
        ctx.stroke();

        if (clampedZ0 + drawH <= wallH + 1) {
          boxUV(ctx, c, u0 + 0.022, v0 + 0.022, du - 0.044, dv - 0.044, clampedZ0 + drawH - 3.5, 3.5, {
            top: accent,
            left: '#E2C794',
            right: '#C6A76F',
          }, 1.0);
        }
      }
    }

    const glassFront = isWarmLit ? 'rgba(255, 233, 184, 0.18)' : 'rgba(182, 216, 234, 0.25)';
    const glassSide = isWarmLit ? 'rgba(240, 216, 166, 0.16)' : 'rgba(162, 202, 224, 0.22)';
    wallRightUV(ctx, c, v0 + dv, u0, u0 + du, 0, wallH, glassFront, ART.lineW);
    wallLeftUV(ctx, c, u0 + du, v0, v0 + dv, 0, wallH, glassSide, ART.lineW);

    ctx.save();
    setLine(ctx, 1.4, 'rgba(255, 252, 244, 0.50)');
    const g1 = pt(c, u0 + du * 0.22, v0 + dv, wallH * 0.24);
    const g2 = pt(c, u0 + du * 0.56, v0 + dv, wallH * 0.68);
    const g3 = pt(c, u0 + du * 0.42, v0 + dv, wallH * 0.18);
    const g4 = pt(c, u0 + du * 0.66, v0 + dv, wallH * 0.48);
    ctx.beginPath();
    ctx.moveTo(g1.x, g1.y);
    ctx.lineTo(g2.x, g2.y);
    ctx.moveTo(g3.x, g3.y);
    ctx.lineTo(g4.x, g4.y);
    ctx.stroke();

    const ledPt = pt(c, u0 + du * 0.5, v0 + dv + 0.005, wallH - 9);
    pill(ctx, ledPt.x - 6, ledPt.y - 3.5, 12, 7, ART.outline, 0.8, 3);
    ctx.fillStyle = '#FFE488';
    ctx.beginPath();
    ctx.arc(ledPt.x, ledPt.y, 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ==========================================================================
  // 8. SẢNH TRỆT (T0)
  // ==========================================================================
  function drawLobbyReceptionDesk(ctx, c, isWarmLit) {
    const u0 = 0.32;
    const v0 = 0.46;
    const du = 0.34;
    const dv = 0.15;

    shadowUV(ctx, c, u0, v0, du, dv);

    boxUV(ctx, c, u0, v0, du, dv, 0, 15, {
      top: isWarmLit ? '#FAF2E2' : ART.creamTop,
      left: isWarmLit ? '#D6A470' : '#C99765',
      right: isWarmLit ? '#BD8B58' : '#AD7C4C',
    }, ART.lineW);

    ctx.save();
    setLine(ctx, 0.85, `rgba(${ART.outlineRGBA}, 0.44)`);
    for (let i = 1; i <= 4; i += 1) {
      const su = u0 + (du * i) / 5;
      const a = pt(c, su, v0 + dv, 1.5);
      const b = pt(c, su, v0 + dv, 13.5);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    boxUV(ctx, c, u0 - 0.015, v0 - 0.012, du + 0.03, dv + 0.025, 15, 2.8, {
      top: isWarmLit ? '#FAF3E6' : '#EFE2CE',
      left: '#E2D2BA',
      right: '#D0BEA4',
    }, ART.lineW);

    const bell = pt(c, u0 + du * 0.25, v0 + dv * 0.55, 18.5);
    ctx.fillStyle = '#DDB25F';
    setLine(ctx, 1.1);
    ctx.beginPath();
    ctx.arc(bell.x, bell.y, 2.7, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    quadUV(ctx, c, u0 + du * 0.42, v0 + dv * 0.28, 0.08, 0.06, 18.2, '#F7EFE2', 0.9);

    const lampBase = pt(c, u0 + du * 0.82, v0 + dv * 0.45, 18);
    setLine(ctx, 1.3);
    ctx.beginPath();
    ctx.moveTo(lampBase.x, lampBase.y);
    ctx.lineTo(lampBase.x, lampBase.y - 6.5);
    ctx.stroke();

    ctx.fillStyle = isWarmLit ? ART.warmHoneyHex : '#EAD5B2';
    setLine(ctx, ART.lineW);
    ctx.beginPath();
    ctx.moveTo(lampBase.x - 5.2, lampBase.y - 5.5);
    ctx.lineTo(lampBase.x - 3.0, lampBase.y - 11.2);
    ctx.lineTo(lampBase.x + 3.0, lampBase.y - 11.2);
    ctx.lineTo(lampBase.x + 5.2, lampBase.y - 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    return { x: lampBase.x, y: lampBase.y - 7.5 };
  }

  function drawLobbyDoormat(ctx, c, isWarmLit) {
    const u0 = 0.36;
    const v0 = 0.77;
    const du = 0.28;
    const dv = 0.14;
    quadUV(ctx, c, u0, v0, du, dv, 0.4, isWarmLit ? '#D6A372' : '#C99765', ART.lineW);
    quadUV(ctx, c, u0 + 0.03, v0 + 0.022, du - 0.06, dv - 0.044, 0.6, isWarmLit ? '#EDD4B2' : '#E5D1A8', 0.85);
  }

  function drawBroadleafPlant(ctx, c, u, v, scale = 1, isWarmLit = false, withFlowers = false) {
    const pSize = 0.095 * scale;
    shadowUV(ctx, c, u - pSize * 0.4, v - pSize * 0.4, pSize, pSize);

    boxUV(ctx, c, u - pSize * 0.5, v - pSize * 0.5, pSize, pSize, 0, 9.5 * scale, {
      top: '#745643',
      left: isWarmLit ? '#E8CBB3' : '#DBC0AD',
      right: isWarmLit ? '#D2B299' : '#C4A592',
    }, ART.lineW);

    const stem = pt(c, u, v, 9.5 * scale);
    ctx.save();
    const leaves = [
      { ox: -7.5 * scale, oy: -5.5 * scale, rx: 5.5 * scale, ry: 3.4 * scale, rot: -0.5, col: ART.leafDark },
      { ox: 7.5 * scale, oy: -5.0 * scale, rx: 5.5 * scale, ry: 3.4 * scale, rot: 0.5, col: ART.leafDark },
      { ox: -4.2 * scale, oy: -11.5 * scale, rx: 5.2 * scale, ry: 3.6 * scale, rot: -0.35, col: ART.leafMid },
      { ox: 4.5 * scale, oy: -11.0 * scale, rx: 5.2 * scale, ry: 3.6 * scale, rot: 0.35, col: ART.leafMid },
      { ox: 0, oy: -14.8 * scale, rx: 4.8 * scale, ry: 4.2 * scale, rot: 0, col: ART.leafLight },
    ];
    leaves.forEach((lf) => {
      ctx.fillStyle = lf.col;
      setLine(ctx, ART.lineW);
      ctx.beginPath();
      ctx.ellipse(stem.x + lf.ox, stem.y + lf.oy, lf.rx, lf.ry, lf.rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    if (withFlowers) {
      const buds = [
        { ox: -5.2 * scale, oy: -12.8 * scale, col: '#E893A6' },
        { ox: 5.4 * scale, oy: -12.0 * scale, col: '#F0CC76' },
        { ox: 0.5 * scale, oy: -18.0 * scale, col: '#E893A6' },
      ];
      buds.forEach((b) => {
        ctx.fillStyle = b.col;
        setLine(ctx, 0.9);
        ctx.beginPath();
        ctx.arc(stem.x + b.ox, stem.y + b.oy, 2.3 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
    ctx.restore();
  }

  function drawLobbyGlassDoors(ctx, c, isWarmLit) {
    const wallH = c.floorH || 73;
    const doorH = Math.min(44, wallH * 0.62);
    const v = 0.965;
    const uL = 0.28;
    const uR = 0.72;
    const uMid = (uL + uR) * 0.5;

    const glassFill = isWarmLit ? 'rgba(255, 233, 184, 0.24)' : 'rgba(188, 222, 236, 0.32)';
    wallRightUV(ctx, c, v, uL, uMid, 0, doorH, glassFill, ART.lineW);
    wallRightUV(ctx, c, v, uMid, uR, 0, doorH, glassFill, ART.lineW);

    boxUV(ctx, c, uL - 0.01, v - 0.015, uR - uL + 0.02, 0.03, doorH, 3.2, {
      top: ART.creamTop,
      left: '#DFCEB6',
      right: '#C9B59B',
    }, ART.lineW);

    ctx.save();
    setLine(ctx, 1.7, 'rgba(255, 250, 240, 0.56)');
    const s1 = pt(c, uL + 0.05, v, 8);
    const s2 = pt(c, uL + 0.14, v, doorH - 8);
    const s3 = pt(c, uMid + 0.06, v, 10);
    const s4 = pt(c, uMid + 0.16, v, doorH - 6);
    ctx.beginPath();
    ctx.moveTo(s1.x, s1.y);
    ctx.lineTo(s2.x, s2.y);
    ctx.moveTo(s3.x, s3.y);
    ctx.lineTo(s4.x, s4.y);
    ctx.stroke();

    setLine(ctx, 1.9, '#BD8D4D');
    const h1A = pt(c, uMid - 0.022, v + 0.004, doorH * 0.36);
    const h1B = pt(c, uMid - 0.022, v + 0.004, doorH * 0.54);
    const h2A = pt(c, uMid + 0.022, v + 0.004, doorH * 0.36);
    const h2B = pt(c, uMid + 0.022, v + 0.004, doorH * 0.54);
    ctx.beginPath();
    ctx.moveTo(h1A.x, h1A.y);
    ctx.lineTo(h1B.x, h1B.y);
    ctx.moveTo(h2A.x, h2A.y);
    ctx.lineTo(h2B.x, h2B.y);
    ctx.stroke();
    ctx.restore();
  }

  function drawLobbyFloorContent(ctx, c, floorData, isWarmLit) {
    const cols = 4;
    const rows = 4;
    const du = 1 / cols;
    const dv = 1 / rows;
    const tileA = isWarmLit ? '#F8E8C2' : '#EFE2CC';
    const tileB = isWarmLit ? '#EAD5A8' : '#E5D1A8';

    quadUV(ctx, c, 0.01, 0.01, 0.98, 0.98, 0, tileA, 0);
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        if ((i + j) % 2 === 1) {
          quadUV(ctx, c, i * du, j * dv, du, dv, 0.1, tileB, 0);
        }
      }
    }

    drawLobbyMailboxes(ctx, c, isWarmLit);
    const scL = drawWallSconce(ctx, c, 'left', 0.48, 30, isWarmLit);
    drawWallPaintingRight(ctx, c, 0.54, 0.67, 15, 16, 1, isWarmLit, 2);

    if (floorData.coreType === 'elevator') {
      drawIsoGlassElevator(ctx, c, floorData, isWarmLit);
    } else {
      drawIsoStaircase3D(ctx, c, floorData, isWarmLit);
    }

    const lampPt = drawLobbyReceptionDesk(ctx, c, isWarmLit);
    drawLobbyDoormat(ctx, c, isWarmLit);
    drawBroadleafPlant(ctx, c, 0.16, 0.80, 1.0, isWarmLit, false);
    drawBroadleafPlant(ctx, c, 0.82, 0.66, 0.95, isWarmLit, false);
    drawLobbyGlassDoors(ctx, c, isWarmLit);

    return {
      lampPoints: [scL, lampPt],
      bedSleepAnchor: null,
      pillowPt: null,
    };
  }

  // ==========================================================================
  // 9. NỘI THẤT CĂN HỘ ISOMETRIC (T1 -> T5+, CHỈ HIỆN MÓN ĐÃ NÂNG CẤP Lv.1–Lv.3)
  // ==========================================================================
  function drawHoneyWoodFloor(ctx, c, showBathTile, isWarmLit) {
    const baseCol = isWarmLit ? ART.honeyFloorNight : ART.honeyFloor;
    const altCol = isWarmLit ? ART.honeyFloorNightAlt : ART.honeyFloorAlt;
    const seamCol = isWarmLit ? '#C89F66' : ART.honeySeam;

    quadUV(ctx, c, 0.01, 0.01, 0.98, 0.98, 0, baseCol, 0);

    const planks = 7;
    const dv = 0.96 / planks;
    for (let i = 0; i < planks; i += 1) {
      const pv = 0.02 + i * dv;
      if (i % 2 === 1) {
        quadUV(ctx, c, 0.02, pv, 0.96, dv, 0.1, altCol, 0);
      }
      const a = pt(c, 0.02, pv, 0.15);
      const b = pt(c, 0.98, pv, 0.15);
      setLine(ctx, 0.8, seamCol);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const jointU = i % 2 === 0 ? 0.36 : 0.64;
      const ja = pt(c, jointU, pv, 0.15);
      const jb = pt(c, jointU, pv + dv, 0.15);
      ctx.beginPath();
      ctx.moveTo(ja.x, ja.y);
      ctx.lineTo(jb.x, jb.y);
      ctx.stroke();
    }

    if (showBathTile) {
      const bu = 0.71;
      const bv = 0.60;
      const bdu = 0.23;
      const bdv = 0.32;
      quadUV(ctx, c, bu, bv, bdu, bdv, 0.25, isWarmLit ? '#E7ECDD' : '#D4E4E1', 1.0);
      const tCols = 3;
      const tRows = 4;
      for (let i = 0; i < tCols; i += 1) {
        for (let j = 0; j < tRows; j += 1) {
          if ((i + j) % 2 === 1) {
            quadUV(
              ctx,
              c,
              bu + (i * bdu) / tCols,
              bv + (j * bdv) / tRows,
              bdu / tCols,
              bdv / tRows,
              0.3,
              isWarmLit ? '#DAE3D3' : '#C5D8D5',
              0
            );
          }
        }
      }
    }
  }

  function drawPastelRug(ctx, c, floorData, isWarmLit) {
    const pal = RUG_PALETTES[hashInt(`${floorData.buildingId}_${floorData.floor}`) % RUG_PALETTES.length];
    const u0 = 0.36;
    const v0 = 0.56;
    const du = 0.32;
    const dv = 0.34;

    quadUV(ctx, c, u0, v0, du, dv, 0.45, isWarmLit ? '#EFE1C7' : pal.main, ART.lineW);
    quadUV(ctx, c, u0 + 0.03, v0 + 0.03, du - 0.06, dv - 0.06, 0.55, pal.inner, 0.9, pal.border);

    ctx.save();
    setLine(ctx, 0.9, ART.outline);
    for (let i = 1; i <= 4; i += 1) {
      const tv = v0 + (dv * i) / 5;
      const f1A = pt(c, u0, tv, 0.45);
      const f1B = pt(c, u0 - 0.022, tv, 0.45);
      const f2A = pt(c, u0 + du, tv, 0.45);
      const f2B = pt(c, u0 + du + 0.022, tv, 0.45);
      ctx.beginPath();
      ctx.moveTo(f1A.x, f1A.y);
      ctx.lineTo(f1B.x, f1B.y);
      ctx.moveTo(f2A.x, f2A.y);
      ctx.lineTo(f2B.x, f2B.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawNightstandAndLamp(ctx, c, isGlowing) {
    const u0 = 0.06;
    const v0 = 0.44;
    const du = 0.12;
    const dv = 0.12;

    shadowUV(ctx, c, u0, v0, du, dv);
    boxUV(ctx, c, u0, v0, du, dv, 0, 11, {
      top: isGlowing ? '#E4BE8C' : ART.woodTop,
      left: isGlowing ? '#D4A470' : ART.woodLeft,
      right: isGlowing ? '#BA8957' : ART.woodRight,
    }, ART.lineW);

    const d1 = pt(c, u0 + du, v0 + dv * 0.16, 5.8);
    const d2 = pt(c, u0 + du, v0 + dv * 0.84, 5.8);
    setLine(ctx, 0.95);
    ctx.beginPath();
    ctx.moveTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.stroke();

    const knob = pt(c, u0 + du + 0.004, v0 + dv * 0.5, 8.2);
    ctx.fillStyle = '#D9B166';
    ctx.beginPath();
    ctx.arc(knob.x, knob.y, 1.3, 0, Math.PI * 2);
    ctx.fill();

    const base = pt(c, u0 + du * 0.52, v0 + dv * 0.5, 11.2);
    ctx.fillStyle = '#C99765';
    setLine(ctx, 1.15);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(base.x, base.y - 1);
    ctx.lineTo(base.x, base.y - 5.5);
    ctx.stroke();

    ctx.fillStyle = isGlowing ? ART.warmHoneyHex : '#E8D5B8';
    setLine(ctx, ART.lineW);
    ctx.beginPath();
    ctx.moveTo(base.x - 5.0, base.y - 4.5);
    ctx.quadraticCurveTo(base.x - 3.6, base.y - 11.0, base.x, base.y - 11.2);
    ctx.quadraticCurveTo(base.x + 3.6, base.y - 11.0, base.x + 5.0, base.y - 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    return { x: base.x, y: base.y - 7.5 };
  }

  function drawPuffyIsoBed(ctx, c, bedLv) {
    const theme = BED_THEMES[clamp(bedLv, 1, 3)] || BED_THEMES[1];
    const u0 = 0.06;
    const v0 = 0.59;
    const du = 0.28;
    const dv = 0.26;

    shadowUV(ctx, c, u0, v0, du, dv);

    const hbH = bedLv >= 3 ? 21 : bedLv === 2 ? 18 : 15;
    boxUV(ctx, c, u0, v0, 0.032, dv, 0, hbH, {
      top: theme.goldTrim ? '#DDB76E' : theme.frameTop,
      left: theme.frameLeft,
      right: theme.headboard,
    }, ART.lineW);

    if (theme.goldTrim) {
      wallLeftUV(ctx, c, u0 + 0.034, v0 + 0.03, v0 + dv - 0.03, 9, hbH - 11, '#EED1DF', 0.9, '#BD8F49');
    }

    boxUV(ctx, c, u0 + 0.03, v0, du - 0.03, dv, 0, 5.5, {
      top: theme.frameTop,
      left: theme.frameLeft,
      right: theme.frameRight,
    }, ART.lineW);

    boxUV(ctx, c, u0 + 0.035, v0 + 0.01, du - 0.04, dv - 0.02, 5.5, 4.2, {
      top: theme.sheet,
      left: '#E4DAC8',
      right: '#D3C7B3',
    }, 1.15);

    const pillowCount = bedLv >= 2 ? 2 : 1;
    const pSpanV = pillowCount === 2 ? (dv - 0.06) * 0.48 : dv * 0.56;
    for (let i = 0; i < pillowCount; i += 1) {
      const pv = pillowCount === 2 ? v0 + 0.025 + i * (pSpanV + 0.02) : v0 + (dv - pSpanV) * 0.5;
      drawPuffyPillow(ctx, c, u0 + 0.045, pv, 0.072, pSpanV, 9.5, theme.pillow, theme.pillowShade);
    }

    const duvU0 = u0 + 0.115;
    const duvDu = du - 0.112;
    const zBase = 8.6;
    const zPuff = bedLv >= 3 ? 13.8 : 12.6;

    boxUV(ctx, c, duvU0 - 0.012, v0 + 0.008, 0.038, dv - 0.016, zBase, zPuff - zBase + 0.5, {
      top: theme.cuff,
      left: '#E0D3BE',
      right: '#D1C2AA',
    }, 1.15);

    const pN = pt(c, duvU0 + 0.02, v0 + 0.008, zPuff);
    const pE = pt(c, duvU0 + duvDu, v0 + 0.008, zPuff - 0.6);
    const pS = pt(c, duvU0 + duvDu, v0 + dv - 0.008, zPuff - 0.6);
    const pW = pt(c, duvU0 + 0.02, v0 + dv - 0.008, zPuff);
    const pSBot = pt(c, duvU0 + duvDu, v0 + dv - 0.008, zBase - 1.2);
    const pWBot = pt(c, duvU0 + 0.02, v0 + dv - 0.008, zBase - 1.2);
    const pEBot = pt(c, duvU0 + duvDu, v0 + 0.008, zBase - 1.2);

    poly(ctx, [pW, pS, pSBot, pWBot], theme.duvetLeft, ART.lineW);
    poly(ctx, [pS, pE, pEBot, pSBot], theme.duvetRight, ART.lineW);

    ctx.save();
    ctx.fillStyle = theme.duvetTop;
    setLine(ctx, ART.lineW);
    ctx.beginPath();
    ctx.moveTo(pN.x, pN.y);
    ctx.quadraticCurveTo((pN.x + pE.x) * 0.5, (pN.y + pE.y) * 0.5 - 2.6, pE.x, pE.y);
    ctx.quadraticCurveTo((pE.x + pS.x) * 0.5 + 1.5, (pE.y + pS.y) * 0.5 - 1.4, pS.x, pS.y);
    ctx.quadraticCurveTo((pS.x + pW.x) * 0.5, (pS.y + pW.y) * 0.5 - 2.2, pW.x, pW.y);
    ctx.quadraticCurveTo((pW.x + pN.x) * 0.5 - 1.4, (pW.y + pN.y) * 0.5 - 1.6, pN.x, pN.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const q1A = pt(c, duvU0 + duvDu * 0.45, v0 + dv * 0.20, zPuff + 0.8);
    const q1B = pt(c, duvU0 + duvDu * 0.45, v0 + dv * 0.82, zPuff + 0.8);
    setLine(ctx, 0.9, `rgba(${ART.outlineRGBA}, 0.30)`);
    ctx.beginPath();
    ctx.moveTo(q1A.x, q1A.y);
    ctx.quadraticCurveTo((q1A.x + q1B.x) * 0.5, (q1A.y + q1B.y) * 0.5 - 1.5, q1B.x, q1B.y);
    ctx.stroke();
    ctx.restore();

    if (theme.throwCol) {
      quadUV(ctx, c, duvU0 + duvDu * 0.68, v0 + 0.01, duvDu * 0.22, dv - 0.02, zPuff + 0.4, theme.throwCol, 1.0);
    }

    return {
      sleepAnchor: pt(c, u0 + 0.14, v0 + dv * 0.5, 22),
      pillowPt: pt(c, u0 + 0.08, v0 + dv * 0.45, 13),
    };
  }

  function drawPuffyPillow(ctx, c, u, v, du, dv, z, topCol, shadeCol) {
    const p0 = pt(c, u, v, z + 2.8);
    const p1 = pt(c, u + du, v, z + 2.2);
    const p2 = pt(c, u + du, v + dv, z + 2.2);
    const p3 = pt(c, u, v + dv, z + 2.8);
    const b2 = pt(c, u + du, v + dv, z);
    const b3 = pt(c, u, v + dv, z);

    poly(ctx, [p3, p2, b2, b3], shadeCol, 1.1);

    ctx.save();
    ctx.fillStyle = topCol;
    setLine(ctx, 1.25);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo((p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5 - 2.2, p1.x, p1.y);
    ctx.quadraticCurveTo((p1.x + p2.x) * 0.5 + 1.2, (p1.y + p2.y) * 0.5 - 1.6, p2.x, p2.y);
    ctx.quadraticCurveTo((p2.x + p3.x) * 0.5, (p2.y + p3.y) * 0.5 - 2.0, p3.x, p3.y);
    ctx.quadraticCurveTo((p3.x + p0.x) * 0.5 - 1.2, (p3.y + p0.y) * 0.5 - 1.6, p0.x, p0.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawStudyDeskAndLaptop(ctx, c, deskLv, isWarmLit) {
    const u0 = 0.48;
    const v0 = 0.33;
    const du = deskLv >= 3 ? 0.22 : 0.19;
    const dv = 0.13;
    const topZ = 12.5;

    shadowUV(ctx, c, u0, v0, du, dv);

    setLine(ctx, 1.8, '#8E623C');
    [
      [u0 + 0.015, v0 + 0.015],
      [u0 + du - 0.015, v0 + 0.015],
      [u0 + du - 0.015, v0 + dv - 0.015],
      [u0 + 0.015, v0 + dv - 0.015],
    ].forEach(([lu, lv]) => {
      const b = pt(c, lu, lv, 0);
      const t = pt(c, lu, lv, topZ);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    });

    boxUV(ctx, c, u0, v0, du, dv, topZ, 2.5, {
      top: deskLv >= 3 ? '#E8CCA4' : isWarmLit ? '#E7C492' : '#D9AC7C',
      left: '#C99765',
      right: '#AE7D4D',
    }, ART.lineW);

    quadUV(ctx, c, u0 + 0.016, v0 + 0.045, 0.032, 0.042, topZ + 2.7, '#E3A08E', 0.9);

    let lampOut = null;
    if (deskLv >= 2) {
      const lapU = u0 + 0.055;
      const lapV = v0 + 0.032;
      quadUV(ctx, c, lapU, lapV, 0.072, 0.052, topZ + 2.7, '#CFD7DF', 1.1);
      const scrCol = isWarmLit ? '#CFEAF8' : '#A9C8D9';
      wallRightUV(ctx, c, lapV + 0.004, lapU, lapU + 0.072, topZ + 2.8, deskLv >= 3 ? 8.2 : 6.8, scrCol, 1.15);

      const lampPt = pt(c, u0 + du - 0.025, v0 + 0.035, topZ + 2.6);
      setLine(ctx, 1.35);
      ctx.beginPath();
      ctx.moveTo(lampPt.x, lampPt.y);
      ctx.quadraticCurveTo(lampPt.x + 2, lampPt.y - 7, lampPt.x - 3.5, lampPt.y - 9);
      ctx.stroke();

      ctx.fillStyle = isWarmLit ? ART.warmHoneyHex : '#D88E80';
      setLine(ctx, 1.25);
      ctx.beginPath();
      ctx.arc(lampPt.x - 4.2, lampPt.y - 8.2, 3.2, Math.PI * 0.9, Math.PI * 2.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      lampOut = { x: lampPt.x - 4.2, y: lampPt.y - 6.8 };
    }

    const chU = u0 + 0.058;
    const chV = v0 + dv + 0.015;
    const chDu = 0.08;
    const chDv = 0.068;
    shadowUV(ctx, c, chU, chV, chDu, chDv);
    setLine(ctx, 1.5, '#845B38');
    [
      [chU + 0.012, chV + 0.012],
      [chU + chDu - 0.012, chV + 0.012],
      [chU + chDu - 0.012, chV + chDv - 0.012],
      [chU + 0.012, chV + chDv - 0.012],
    ].forEach(([cu, cv]) => {
      const b = pt(c, cu, cv, 0);
      const t = pt(c, cu, cv, 6.8);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    });

    boxUV(ctx, c, chU, chV, chDu, chDv, 6.8, 2.2, {
      top: deskLv >= 3 ? '#D8B3C3' : deskLv >= 2 ? '#B0CEAA' : '#E8D5BA',
      left: '#C8B49B',
      right: '#B39F86',
    }, 1.15);
    boxUV(ctx, c, chU, chV + chDv - 0.016, chDu, 0.016, 9.0, deskLv >= 3 ? 8.2 : 6.8, {
      top: deskLv >= 3 ? '#D8B3C3' : deskLv >= 2 ? '#B0CEAA' : '#D9AC7C',
      left: deskLv >= 3 ? '#BE95A8' : deskLv >= 2 ? '#96B590' : '#C99765',
      right: deskLv >= 3 ? '#A67E91' : deskLv >= 2 ? '#809F7A' : '#AE7D4D',
    }, 1.15);

    return lampOut;
  }

  function drawIsoFridge(ctx, c, fridgeLv, isWarmLit) {
    const u0 = 0.77;
    const v0 = 0.27;
    const du = fridgeLv >= 3 ? 0.145 : 0.125;
    const dv = fridgeLv >= 3 ? 0.12 : 0.105;
    const h = fridgeLv >= 3 ? 28 : fridgeLv === 2 ? 23 : 16;

    shadowUV(ctx, c, u0, v0, du, dv);

    const cols = fridgeLv >= 3
      ? {
          top: isWarmLit ? '#E7EEF2' : '#D6E0E5',
          left: isWarmLit ? '#D4E0E8' : '#C1CFD8',
          right: isWarmLit ? '#BCCBD5' : '#A8B9C4',
        }
      : fridgeLv === 2
        ? {
            top: isWarmLit ? '#F7EEDB' : '#EFE3CC',
            left: isWarmLit ? '#E9D8B8' : '#DEC9A6',
            right: isWarmLit ? '#D6C19D' : '#C8B18B',
          }
        : {
            top: '#F5F2EC',
            left: '#E2E4E6',
            right: '#CCD2D8',
          };

    boxUV(ctx, c, u0, v0, du, dv, 0, h, cols, ART.lineW);

    if (fridgeLv === 2) {
      const a = pt(c, u0, v0 + dv, h * 0.65);
      const b = pt(c, u0 + du, v0 + dv, h * 0.65);
      setLine(ctx, 1.0, `rgba(${ART.outlineRGBA}, 0.56)`);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else if (fridgeLv >= 3) {
      const midU = u0 + du * 0.5;
      const a = pt(c, midU, v0 + dv, 1.5);
      const b = pt(c, midU, v0 + dv, h - 1.5);
      setLine(ctx, 1.0, `rgba(${ART.outlineRGBA}, 0.56)`);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      wallRightUV(ctx, c, v0 + dv + 0.002, u0 + 0.015, midU - 0.014, h * 0.45, h * 0.28, '#677182', 0.85);
    }

    const hA = pt(c, u0 + du * 0.22, v0 + dv + 0.003, h * 0.42);
    const hB = pt(c, u0 + du * 0.22, v0 + dv + 0.003, h * 0.72);
    setLine(ctx, 1.5, fridgeLv >= 3 ? '#BD954F' : '#85929C');
    ctx.beginPath();
    ctx.moveTo(hA.x, hA.y);
    ctx.lineTo(hB.x, hB.y);
    ctx.stroke();
  }

  function drawLivingSofaAndTable(ctx, c, sofaLv, isWarmLit) {
    const theme = SOFA_THEMES[clamp(sofaLv, 1, 3)] || SOFA_THEMES[1];
    const u0 = 0.40;
    const v0 = 0.60;
    const du = sofaLv >= 2 ? 0.25 : 0.19;
    const dv = 0.13;

    shadowUV(ctx, c, u0, v0, du, dv);

    boxUV(ctx, c, u0, v0, du, 0.042, 2.5, 13.5, {
      top: theme.top,
      left: theme.left,
      right: theme.right,
    }, ART.lineW);

    boxUV(ctx, c, u0 + 0.02, v0 + 0.036, du - 0.04, dv - 0.036, 2.0, 6.8, {
      top: theme.cushion,
      left: theme.left,
      right: theme.right,
    }, ART.lineW);

    if (sofaLv >= 2) {
      const sepA = pt(c, u0 + du * 0.5, v0 + 0.042, 8.9);
      const sepB = pt(c, u0 + du * 0.5, v0 + dv, 8.9);
      setLine(ctx, 1.0, `rgba(${ART.outlineRGBA}, 0.46)`);
      ctx.beginPath();
      ctx.moveTo(sepA.x, sepA.y);
      ctx.lineTo(sepB.x, sepB.y);
      ctx.stroke();
    }

    boxUV(ctx, c, u0, v0 + 0.025, 0.036, dv - 0.025, 2.0, 10.5, {
      top: theme.top,
      left: theme.left,
      right: theme.right,
    }, ART.lineW);
    boxUV(ctx, c, u0 + du - 0.036, v0 + 0.025, 0.036, dv - 0.025, 2.0, 10.5, {
      top: theme.top,
      left: theme.left,
      right: theme.right,
    }, ART.lineW);

    const pA = pt(c, u0 + 0.065, v0 + 0.065, 11.2);
    const pillows = [[pA, theme.pillowA, -0.25]];
    if (sofaLv >= 2) {
      const pB = pt(c, u0 + du - 0.065, v0 + 0.065, 11.2);
      pillows.push([pB, theme.pillowB, 0.25]);
    }
    pillows.forEach(([pos, col, rot]) => {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(rot);
      pill(ctx, -4.2, -3.4, 8.4, 6.8, col, 1.15, 2.6);
      ctx.restore();
    });

    if (sofaLv >= 2) {
      const tu = u0 + 0.045;
      const tv = v0 + dv + 0.055;
      const tdu = 0.15;
      const tdv = 0.095;
      shadowUV(ctx, c, tu, tv, tdu, tdv);
      boxUV(ctx, c, tu, tv, tdu, tdv, 4.2, 2.2, {
        top: sofaLv >= 3 ? '#F5ECDD' : isWarmLit ? '#E6C595' : '#D9AC7C',
        left: '#C99765',
        right: '#AE7D4D',
      }, ART.lineW);

      const cup = pt(c, tu + tdu * 0.54, tv + tdv * 0.48, 6.8);
      ctx.fillStyle = '#F7EFE2';
      setLine(ctx, 1.0);
      ctx.beginPath();
      ctx.arc(cup.x, cup.y, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawMiniKitchenette(ctx, c, kitchenLv, isLuxury, isWarmLit) {
    const u0 = 0.76;
    const du = 0.16;
    const v0 = isLuxury ? 0.40 : 0.42;
    const dv = kitchenLv >= 2 ? 0.23 : 0.18;

    shadowUV(ctx, c, u0, v0, du, dv);

    boxUV(ctx, c, u0, v0, du, dv, 0, 14.5, {
      top: kitchenLv >= 3 ? '#F6EFE3' : isWarmLit ? '#F5EBD8' : '#EFE3CE',
      left: kitchenLv >= 3 ? '#D6DFD2' : isWarmLit ? '#E5CEAE' : '#D9C3A4',
      right: kitchenLv >= 3 ? '#BDC9B9' : isWarmLit ? '#D1B693' : '#C5AA8A',
    }, ART.lineW);

    const midV = v0 + dv * 0.5;
    const sA = pt(c, u0 + du, midV, 1.8);
    const sB = pt(c, u0 + du, midV, 13.0);
    setLine(ctx, 0.95);
    ctx.beginPath();
    ctx.moveTo(sA.x, sA.y);
    ctx.lineTo(sB.x, sB.y);
    ctx.stroke();

    if (kitchenLv >= 2) {
      quadUV(ctx, c, u0 + 0.03, v0 + 0.02, du - 0.06, dv * 0.36, 14.7, '#C4D3D9', 1.0);
      const tap = pt(c, u0 + du - 0.028, v0 + dv * 0.18, 14.8);
      setLine(ctx, 1.35, kitchenLv >= 3 ? '#C29548' : '#6F7F8C');
      ctx.beginPath();
      ctx.moveTo(tap.x, tap.y);
      ctx.lineTo(tap.x, tap.y - 5.0);
      ctx.quadraticCurveTo(tap.x - 1.5, tap.y - 7.5, tap.x - 4.0, tap.y - 5.2);
      ctx.stroke();
    }

    quadUV(ctx, c, u0 + 0.032, v0 + dv * 0.52, du - 0.064, dv * 0.36, 14.7, '#4F423E', 1.0);
    const burner = pt(c, u0 + du * 0.5, v0 + dv * 0.70, 14.9);
    ctx.strokeStyle = isWarmLit ? '#F2A164' : '#A69891';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(burner.x, burner.y, 4.0, 2.0, 0, 0, Math.PI * 2);
    ctx.stroke();

    const pot = pt(c, u0 + du * 0.45, v0 + dv * 0.68, 16.5);
    ctx.fillStyle = kitchenLv >= 3 ? '#D8B164' : '#DF9E8C';
    setLine(ctx, 1.1);
    ctx.beginPath();
    ctx.arc(pot.x, pot.y, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function drawLuxuryWoodBathtubAndWC(ctx, c, bathLv, isWarmLit) {
    const divGlass = isWarmLit ? 'rgba(255, 233, 184, 0.26)' : 'rgba(186, 218, 228, 0.32)';
    wallLeftUV(ctx, c, 0.715, 0.64, 0.90, 0, 26, divGlass, 1.15);

    const tu = 0.74;
    const tv = 0.66;
    const tdu = 0.175;
    const tdv = 0.135;
    shadowUV(ctx, c, tu, tv, tdu, tdv);

    boxUV(ctx, c, tu, tv, tdu, tdv, 0, 11.5, {
      top: bathLv >= 3 ? '#E9D6BB' : isWarmLit ? '#DFB684' : '#D4A16D',
      left: isWarmLit ? '#CE9A65' : '#C99765',
      right: isWarmLit ? '#B5814E' : '#A77544',
    }, ART.lineW);

    [3.8, 8.2].forEach((bz) => {
      const a = pt(c, tu, tv + tdv, bz);
      const b = pt(c, tu + tdu, tv + tdv, bz);
      const d = pt(c, tu + tdu, tv, bz);
      setLine(ctx, 1.0, '#6E4E34');
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
    });

    quadUV(ctx, c, tu + 0.02, tv + 0.018, tdu - 0.04, tdv - 0.036, 11.6, '#A8D3D8', 0.9);
    const bub = pt(c, tu + tdu * 0.45, tv + tdv * 0.5, 11.8);
    ctx.fillStyle = 'rgba(250, 246, 238, 0.84)';
    ctx.beginPath();
    ctx.arc(bub.x - 3, bub.y, 2.2, 0, Math.PI * 2);
    ctx.arc(bub.x + 2, bub.y - 1.2, 2.6, 0, Math.PI * 2);
    ctx.arc(bub.x + 5, bub.y + 0.6, 1.8, 0, Math.PI * 2);
    ctx.fill();

    const faucet = pt(c, tu + tdu - 0.02, tv + tdv * 0.5, 11.8);
    setLine(ctx, 1.4, bathLv >= 2 ? '#CCA050' : '#8596A3');
    ctx.beginPath();
    ctx.moveTo(faucet.x, faucet.y);
    ctx.lineTo(faucet.x, faucet.y - 4.5);
    ctx.lineTo(faucet.x - 3.5, faucet.y - 4.5);
    ctx.stroke();

    const wu = 0.75;
    const wv = 0.82;
    shadowUV(ctx, c, wu, wv, 0.09, 0.085);

    boxUV(ctx, c, wu + 0.055, wv, 0.038, 0.08, 0, 12.5, {
      top: '#F7F2E8',
      left: '#E4DFD6',
      right: '#D3CEC4',
    }, 1.2);

    boxUV(ctx, c, wu, wv + 0.012, 0.06, 0.056, 0, 6.2, {
      top: '#F8F4EC',
      left: '#E0DBD2',
      right: '#CFC9BF',
    }, 1.2);
  }

  function drawCactusPot(ctx, c, u, v, isWarmLit) {
    const pSize = 0.072;
    shadowUV(ctx, c, u - pSize * 0.4, v - pSize * 0.4, pSize, pSize);

    boxUV(ctx, c, u - pSize * 0.5, v - pSize * 0.5, pSize, pSize, 0, 6.5, {
      top: '#825B44',
      left: isWarmLit ? '#D88B68' : '#C97B5A',
      right: isWarmLit ? '#BF7452' : '#B06747',
    }, ART.lineW);

    const base = pt(c, u, v, 6.5);
    ctx.save();
    ctx.fillStyle = ART.leafMid;
    setLine(ctx, ART.lineW);

    ctx.beginPath();
    ctx.roundRect(base.x - 7.2, base.y - 11.2, 3.6, 6.5, 1.8);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(base.x + 3.6, base.y - 13.0, 3.6, 7.2, 1.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ART.leafLight;
    ctx.beginPath();
    ctx.roundRect(base.x - 4.0, base.y - 16.5, 8.0, 16.5, 4.0);
    ctx.fill();
    ctx.stroke();

    setLine(ctx, 0.85, '#4A7844');
    ctx.beginPath();
    ctx.moveTo(base.x, base.y - 14.2);
    ctx.lineTo(base.x, base.y - 2.0);
    ctx.stroke();

    ctx.fillStyle = '#E893A6';
    setLine(ctx, 0.95);
    ctx.beginPath();
    ctx.arc(base.x, base.y - 17.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawStandingWarmLamp(ctx, c, u, v, isGlowing) {
    const base = pt(c, u, v, 0);
    ctx.save();
    ctx.fillStyle = '#BC8E56';
    setLine(ctx, 1.2);
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, 4.5, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(base.x, base.y - 1);
    ctx.lineTo(base.x, base.y - 24);
    ctx.stroke();

    ctx.fillStyle = isGlowing ? ART.warmHoneyHex : '#E8D5B8';
    setLine(ctx, ART.lineW);
    ctx.beginPath();
    ctx.moveTo(base.x - 6.0, base.y - 21.5);
    ctx.lineTo(base.x - 3.6, base.y - 29.5);
    ctx.lineTo(base.x + 3.6, base.y - 29.5);
    ctx.lineTo(base.x + 6.0, base.y - 21.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return { x: base.x, y: base.y - 24 };
  }

  function drawUnitBadges(ctx, c, floorData) {
    const units = Array.isArray(floorData?.units) ? floorData.units : [];
    if (!units.length) return;
    const t = getAnimTime();

    units.slice(0, 2).forEach((u, idx) => {
      const pu = units.length === 1 ? 0.54 : idx === 0 ? 0.24 : 0.72;
      const pv = units.length === 1 ? 0.86 : idx === 0 ? 0.88 : 0.62;
      const pos = pt(c, pu, pv, 4);

      if (u.roomCode) {
        ctx.save();
        ctx.font = '800 8px "Nunito", sans-serif';
        pill(ctx, pos.x - 15, pos.y - 6, 30, 12, 'rgba(247, 239, 226, 0.92)', 1.0, 5);
        ctx.fillStyle = ART.outline;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(u.roomCode, pos.x, pos.y + 0.4);
        ctx.restore();
      }
      if ((u.pendingCoins || 0) >= 1) {
        const bob = Math.sin(t * 4 + idx + (floorData.floor || 1)) * 1.6;
        ctx.save();
        ctx.fillStyle = '#F2C955';
        setLine(ctx, 1.15);
        ctx.beginPath();
        ctx.arc(pos.x + 17, pos.y - 7 + bob, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    });
  }

  function drawResidentialFloorContent(ctx, c, floorData, isWarmLit) {
    const prof = getFloorUpgradeProfile(floorData);
    const seed = hashInt(`${floorData.buildingId}_${floorData.floor}`);

    drawHoneyWoodFloor(ctx, c, prof.isLuxury && prof.bathLv >= 1, isWarmLit);

    if (prof.sofaLv >= 1 || prof.installedKinds >= 3) {
      drawPastelRug(ctx, c, floorData, isWarmLit);
    }

    const scL = drawWallSconce(ctx, c, 'left', 0.54, 29, isWarmLit);
    const lampPoints = [scL];

    if (prof.artLv >= 1) {
      drawWallPaintingLeft(ctx, c, 0.64, 0.84, 24, 16, seed, isWarmLit, prof.artLv);
      if (prof.artLv >= 2) {
        if (floorData.coreType === 'elevator') {
          drawWallPaintingRight(ctx, c, 0.56, 0.68, 14, 14, seed + 1, isWarmLit, prof.artLv);
        } else {
          drawWallPaintingRight(ctx, c, 0.72, 0.86, 26, 14, seed + 1, isWarmLit, prof.artLv);
        }
      }
    } else {
      drawWallSlotMarker(ctx, c, 'left', 0.74, 30, isWarmLit);
    }

    if (prof.acLv >= 1) {
      drawIsoWallAC(ctx, c, prof.acLv, isWarmLit);
    } else {
      drawWallSlotMarker(ctx, c, 'right', 0.37, Math.max(34, (c.floorH || 67) - 18), isWarmLit);
    }

    if (floorData.coreType === 'elevator') {
      drawIsoGlassElevator(ctx, c, floorData, isWarmLit);
    } else {
      drawIsoStaircase3D(ctx, c, floorData, isWarmLit);
    }

    if (prof.bedLv >= 1) {
      const nightLampPt = drawNightstandAndLamp(ctx, c, isWarmLit);
      lampPoints.push(nightLampPt);
    }

    if (prof.deskLv >= 1) {
      const deskLampPt = drawStudyDeskAndLaptop(ctx, c, prof.deskLv, isWarmLit);
      if (deskLampPt) lampPoints.push(deskLampPt);
    } else {
      drawEmptySlotMarker(ctx, c, 0.57, 0.42, 0.5, isWarmLit);
    }

    if (prof.fridgeLv >= 1) {
      drawIsoFridge(ctx, c, prof.fridgeLv, isWarmLit);
    } else {
      drawEmptySlotMarker(ctx, c, 0.83, 0.33, 0.5, isWarmLit);
    }

    if (prof.kitchenLv >= 1) {
      drawMiniKitchenette(ctx, c, prof.kitchenLv, prof.isLuxury, isWarmLit);
    } else {
      drawEmptySlotMarker(ctx, c, 0.83, 0.52, 0.5, isWarmLit);
    }

    let bedMeta;
    if (prof.bedLv >= 1) {
      bedMeta = drawPuffyIsoBed(ctx, c, prof.bedLv);
    } else {
      bedMeta = drawStarterFloorMat(ctx, c, isWarmLit);
    }

    if (prof.sofaLv >= 1) {
      drawLivingSofaAndTable(ctx, c, prof.sofaLv, isWarmLit);
    } else {
      drawEmptySlotMarker(ctx, c, 0.52, 0.70, 0.5, isWarmLit);
    }

    if (prof.isLuxury) {
      if (prof.bathLv >= 1) {
        drawLuxuryWoodBathtubAndWC(ctx, c, prof.bathLv, isWarmLit);
      } else {
        drawEmptySlotMarker(ctx, c, 0.82, 0.76, 0.5, isWarmLit);
      }
    } else if (prof.sofaLv >= 2) {
      const standLampPt = drawStandingWarmLamp(ctx, c, 0.81, 0.76, isWarmLit);
      lampPoints.push(standLampPt);
    }

    if (prof.plantLv >= 1) {
      if (prof.plantLv === 1) {
        drawCactusPot(ctx, c, 0.25, 0.89, isWarmLit);
      } else {
        drawBroadleafPlant(ctx, c, 0.24, 0.87, prof.plantLv >= 3 ? 0.95 : 0.82, isWarmLit, prof.plantLv >= 3);
      }
    } else {
      drawEmptySlotMarker(ctx, c, 0.25, 0.88, 0.5, isWarmLit);
    }

    drawUnitBadges(ctx, c, floorData);

    return {
      lampPoints,
      bedSleepAnchor: bedMeta.sleepAnchor,
      pillowPt: bedMeta.pillowPt,
    };
  }

  // ==========================================================================
  // 10. ĐƯỜNG VIỀN CLIP CHÍNH XÁC (2 TƯỜNG + SÀN HÌNH THOI) & ÁNH SÁNG ĐÊM
  // ==========================================================================
  /**
   * Trả về lục giác Isometric lồi chính xác khóa chặt trong đường viền
   * 2 bức tường sau (N-W và N-E) + mặt sàn hình thoi (N-E-S-W) của riêng tầng này.
   * Tuyệt đối không lem một pixel nào ra mái nhà hay bầu trời.
   */
  function buildRoomInteriorClipPolygon(c, insetUV = 0.012, insetZ = 0.6) {
    const h = c.floorH || 67;
    const zTop = Math.max(insetZ + 1, h - insetZ);
    return [
      pt(c, insetUV, insetUV, zTop),           // N_top: đỉnh góc sau nơi 2 bức tường gặp nhau
      pt(c, 1 - insetUV, insetUV, zTop),       // E_top: đỉnh mép tường phải
      pt(c, 1 - insetUV, insetUV, insetZ),     // E_bot: góc sàn hình thoi bên phải
      pt(c, 1 - insetUV, 1 - insetUV, insetZ), // S_bot: góc sàn hình thoi phía trước
      pt(c, insetUV, 1 - insetUV, insetZ),     // W_bot: góc sàn hình thoi bên trái
      pt(c, insetUV, 1 - insetUV, zTop),       // W_top: đỉnh mép tường trái
    ];
  }

  function tracePolygonPath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
  }

  function clipPolygon(ctx, pts) {
    tracePolygonPath(ctx, pts);
    ctx.clip();
  }

  function drawWarmNightBackWalls(ctx, c, floorData) {
    const h = c.floorH || 67;
    const isLobby = Boolean(floorData.isLobby);

    // Ánh sáng vàng mật ong ấm áp #FFE9B8 ôm khít 2 bức tường nghiêng bên trong
    wallLeftUV(ctx, c, 0, 0, 1, 0, h, ART.warmNightWallL, 1.2);
    wallRightUV(ctx, c, 0, 0, 1, 0, h, ART.warmNightWallR, 1.2);

    wallLeftUV(ctx, c, 0, 0, 1, 0, 14, ART.warmNightWainscotL, 0.85);
    wallRightUV(ctx, c, 0, 0, 1, 0, 14, ART.warmNightWainscotR, 0.85);

    const wElev = Math.round(h * 0.36);
    const wH = Math.min(24, Math.round(h * 0.36));
    const dMid = 0.56;
    const wMid = 0.62;
    const dvWin = 0.32 / (c.d || 2.05);
    const duWin = 0.36 / (c.w || 2.5);

    wallLeftUV(ctx, c, 0.006, dMid - dvWin, dMid + dvWin, wElev, wH, '#FAF2DF', 1.1);
    wallLeftUV(ctx, c, 0.008, dMid - dvWin * 0.8, dMid + dvWin * 0.8, wElev + 2, wH - 4, '#FFE3A0', 0.85);

    wallRightUV(ctx, c, 0.006, wMid - duWin, wMid + duWin, wElev, wH, '#FAF2DF', 1.1);
    wallRightUV(ctx, c, 0.008, wMid - duWin * 0.8, wMid + duWin * 0.8, wElev + 2, wH - 4, '#F5D68E', 0.85);

    if (!isLobby) {
      const a1 = pt(c, 0.009, dMid, wElev + 2);
      const a2 = pt(c, 0.009, dMid, wElev + wH - 2);
      const b1 = pt(c, wMid, 0.009, wElev + 2);
      const b2 = pt(c, wMid, 0.009, wElev + wH - 2);
      setLine(ctx, 0.85);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.stroke();
    }
  }

  function drawWarmRadialGlows(ctx, c, lampPoints, intensity) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Phủ ánh sáng vàng mật ong ấm áp (#FFE9B8) từ đèn trần mềm mại trong lòng phòng
    const ceilingPt = pt(c, 0.46, 0.48, (c.floorH || 67) * 0.62);
    const roomRad = Math.max(70, (c.right.x - c.left.x) * 0.42);
    const ceilingGlow = ctx.createRadialGradient(ceilingPt.x, ceilingPt.y, 4, ceilingPt.x, ceilingPt.y, roomRad);
    ceilingGlow.addColorStop(0, `rgba(255, 233, 184, ${(0.38 * intensity).toFixed(3)})`);
    ceilingGlow.addColorStop(0.52, `rgba(255, 224, 158, ${(0.18 * intensity).toFixed(3)})`);
    ceilingGlow.addColorStop(1, 'rgba(255, 214, 136, 0)');
    ctx.fillStyle = ceilingGlow;
    ctx.beginPath();
    ctx.arc(ceilingPt.x, ceilingPt.y, roomRad, 0, Math.PI * 2);
    ctx.fill();

    // Quầng sáng đèn bàn / đèn ngủ ấm mềm mại
    (lampPoints || []).forEach((lp) => {
      if (!lp) return;
      const r = 30;
      const g = ctx.createRadialGradient(lp.x, lp.y, 1.5, lp.x, lp.y, r);
      g.addColorStop(0, `rgba(255, 242, 208, ${(0.68 * intensity).toFixed(3)})`);
      g.addColorStop(0.45, `rgba(255, 233, 184, ${(0.30 * intensity).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 216, 138, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  function redrawFrontPillarsAndRailingNight(ctx, c, floorData) {
    const h = c.floorH || 67;
    const { uCol, vCol } = getPillarSizeRatio(c, floorData);

    const nightPillarCols = {
      top: '#9AA3B5',
      left: '#7E889C',
      right: COZY_PALETTE.asphalt, // #677182
    };

    boxUV(ctx, c, 0, 1 - vCol, uCol, vCol, 0, h, nightPillarCols, 1.5);
    boxUV(ctx, c, 1 - uCol, 0, uCol, vCol, 0, h, nightPillarCols, 1.5);

    if (!floorData.isLobby) {
      const railH = 12;
      wallRightUV(ctx, c, 0.99, uCol, 1 - uCol, 0, railH, 'rgba(255, 233, 184, 0.22)', 0);
      wallLeftUV(ctx, c, 0.99, vCol, 1 - vCol, 0, railH, 'rgba(255, 228, 174, 0.18)', 0);

      setLine(ctx, 1.25, `rgba(${ART.outlineRGBA}, 0.80)`);
      const l1 = pt(c, uCol, 0.99, railH);
      const l2 = pt(c, 1 - uCol, 0.99, railH);
      const r1 = pt(c, 0.99, vCol, railH);
      const r2 = pt(c, 0.99, 1 - vCol, railH);
      ctx.beginPath();
      ctx.moveTo(l1.x, l1.y);
      ctx.lineTo(l2.x, l2.y);
      ctx.moveTo(r1.x, r1.y);
      ctx.lineTo(r2.x, r2.y);
      ctx.stroke();
    }

    boxUV(ctx, c, 1 - uCol, 1 - vCol, uCol, vCol, 0, h, nightPillarCols, 1.5);
  }

  /**
   * Tỏa nhẹ ánh sáng vàng mật ong (#FFE9B8) qua đúng 2 mặt cửa kính phía trước
   * của tầng đang bật đèn — khóa chặt trong chiều cao mặt kính (0 .. h - 2)
   * để tuyệt đối không lem một pixel nào ra mái nhà hay bầu trời.
   */
  function drawFrontGlassLightSpill(ctx, c, floorData, intensity) {
    const h = c.floorH || 67;
    const { uCol, vCol } = getPillarSizeRatio(c, floorData);
    const glassTopZ = Math.max(8, h - 2);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    // Mặt cửa kính trái-trước (v = 0.99, u = uCol .. 1-uCol)
    const lTopA = pt(c, uCol, 0.99, glassTopZ);
    const lTopB = pt(c, 1 - uCol, 0.99, glassTopZ);
    const lBotB = pt(c, 1 - uCol, 0.99, 0.5);
    const lBotA = pt(c, uCol, 0.99, 0.5);
    const lMid = pt(c, 0.5, 0.99, glassTopZ * 0.45);
    const lRad = Math.max(26, Math.hypot(lTopB.x - lTopA.x, lTopB.y - lTopA.y) * 0.58);

    ctx.save();
    clipPolygon(ctx, [lTopA, lTopB, lBotB, lBotA]);
    const glowL = ctx.createRadialGradient(lMid.x, lMid.y, 2, lMid.x, lMid.y, lRad);
    glowL.addColorStop(0, `rgba(255, 233, 184, ${(0.22 * intensity).toFixed(3)})`);
    glowL.addColorStop(0.6, `rgba(255, 224, 158, ${(0.11 * intensity).toFixed(3)})`);
    glowL.addColorStop(1, 'rgba(255, 214, 136, 0)');
    ctx.fillStyle = glowL;
    ctx.beginPath();
    ctx.arc(lMid.x, lMid.y, lRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Mặt cửa kính phải-trước (u = 0.99, v = vCol .. 1-vCol)
    const rTopA = pt(c, 0.99, vCol, glassTopZ);
    const rTopB = pt(c, 0.99, 1 - vCol, glassTopZ);
    const rBotB = pt(c, 0.99, 1 - vCol, 0.5);
    const rBotA = pt(c, 0.99, vCol, 0.5);
    const rMid = pt(c, 0.99, 0.5, glassTopZ * 0.45);
    const rRad = Math.max(24, Math.hypot(rTopB.x - rTopA.x, rTopB.y - rTopA.y) * 0.58);

    ctx.save();
    clipPolygon(ctx, [rTopA, rTopB, rBotB, rBotA]);
    const glowR = ctx.createRadialGradient(rMid.x, rMid.y, 2, rMid.x, rMid.y, rRad);
    glowR.addColorStop(0, `rgba(255, 233, 184, ${(0.18 * intensity).toFixed(3)})`);
    glowR.addColorStop(0.6, `rgba(255, 224, 158, ${(0.09 * intensity).toFixed(3)})`);
    glowR.addColorStop(1, 'rgba(255, 214, 136, 0)');
    ctx.fillStyle = glowR;
    ctx.beginPath();
    ctx.arc(rMid.x, rMid.y, rRad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  /**
   * Hiệu ứng cho phòng TẮT ĐÈN đi ngủ chuẩn Cozy:
   * - TUYỆT ĐỐI KHÔNG vẽ thêm hộp tối hay đa giác xanh đậm đè lên phòng nữa.
   *   Phòng tự hưởng ánh đêm xanh indigo dịu tự nhiên của toàn màn hình.
   * - Chỉ thêm 1 bóng đèn ngủ cực nhỏ màu xanh nhạt / vàng mờ hắt rất nhẹ gần gối
   *   (khóa trong clip lòng phòng) và chữ zZ bay khẽ thanh thoát.
   */
  function drawSleepingRoomEffect(ctx, c, bedAnchor, pillowPt, intensity, seed) {
    if (intensity <= 0.03) return;
    const innerPoly = buildRoomInteriorClipPolygon(c, 0.014, 0.8);
    const t = getAnimTime();

    // 1. Bóng đèn ngủ cực nhỏ hắt rất nhẹ gần gối (xanh nhạt hoặc vàng mờ êm dịu)
    const lampPos = pillowPt || pt(c, 0.11, 0.58, 12);
    const isSoftBlue = seed % 2 === 0;
    const pulse = 0.88 + Math.sin(t * 1.6 + seed) * 0.12;
    const glowAlpha = clamp(0.22 * intensity * pulse, 0, 0.24);

    ctx.save();
    clipPolygon(ctx, innerPoly);
    ctx.globalCompositeOperation = 'screen';

    const r = 15;
    const g = ctx.createRadialGradient(lampPos.x, lampPos.y, 0.8, lampPos.x, lampPos.y, r);
    if (isSoftBlue) {
      g.addColorStop(0, `rgba(196, 224, 255, ${glowAlpha.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(168, 204, 248, ${(glowAlpha * 0.42).toFixed(3)})`);
      g.addColorStop(1, 'rgba(150, 190, 240, 0)');
    } else {
      g.addColorStop(0, `rgba(255, 236, 192, ${glowAlpha.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(255, 222, 162, ${(glowAlpha * 0.42).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255, 212, 144, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lampPos.x, lampPos.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Tim bóng đèn ngủ nhỏ li ti
    ctx.fillStyle = isSoftBlue
      ? `rgba(222, 238, 255, ${(0.72 * intensity).toFixed(3)})`
      : `rgba(255, 244, 214, ${(0.72 * intensity).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(lampPos.x, lampPos.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Chữ zZ bay khẽ thanh thoát gần giường ngủ
    const anchor = bedAnchor || pt(c, 0.18, 0.70, 22);
    const glyphs = [
      { ch: 'z', phase: 0.0, size: 8.2 },
      { ch: 'Z', phase: 0.36, size: 10.0 },
      { ch: 'z', phase: 0.72, size: 7.2 },
    ];

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    glyphs.forEach((gItem) => {
      const cycle = (t * 0.30 + gItem.phase + (seed % 7) * 0.13) % 1;
      const alpha = Math.sin(cycle * Math.PI) * clamp(intensity * 0.92, 0, 0.92);
      if (alpha <= 0.03) return;

      const ox = Math.sin(cycle * Math.PI * 2 + gItem.phase * 5) * 4.2 + cycle * 5.8;
      const oy = -cycle * 22;

      ctx.globalAlpha = alpha;
      ctx.font = `800 ${gItem.size}px "Nunito", sans-serif`;
      setLine(ctx, 2.0, 'rgba(28, 34, 62, 0.76)');
      ctx.strokeText(gItem.ch, anchor.x + ox, anchor.y + oy);
      ctx.fillStyle = '#E8ECFF';
      ctx.fillText(gItem.ch, anchor.x + ox, anchor.y + oy);
    });

    ctx.restore();
  }

  // ==========================================================================
  // 11. CỔNG CHÍNH: drawFloor & POST-ATMOSPHERE NIGHT PASS
  // ==========================================================================
  function queueFloorForNightPass(floorCorners, floorData, lightInfo, bedSleepAnchor, pillowPt) {
    const now = performance.now();
    if (runtime.frameQueue.length > 0 && now - runtime.lastFrameMark > 80) {
      runtime.frameQueue.length = 0;
    }
    runtime.lastFrameMark = now;
    runtime.frameQueue.push({
      floorCorners,
      floorData,
      lightInfo,
      bedSleepAnchor,
      pillowPt,
    });
  }

  function drawFloor(ctx, floorCorners, floorData, lightInfo) {
    if (!ctx || !floorCorners || !floorData) return;

    const night = getNightMetrics(lightInfo);
    const floorLit = !night.isNight || isFloorLitAtNight(floorData, night.hour);
    const drawWarm = (night.isNight || night.duskWarmth > 0.1) && floorLit;

    ctx.save();
    let result;
    if (floorData.isLobby) {
      result = drawLobbyFloorContent(ctx, floorCorners, floorData, drawWarm);
    } else {
      result = drawResidentialFloorContent(ctx, floorCorners, floorData, drawWarm);
    }

    if (!runtime.postRegistered && night.isNight) {
      if (floorLit) {
        const innerPoly = buildRoomInteriorClipPolygon(floorCorners, 0.012, 0.6);
        ctx.save();
        clipPolygon(ctx, innerPoly);
        drawWarmRadialGlows(ctx, floorCorners, result.lampPoints, night.nightIntensity);
        ctx.restore();
        drawFrontGlassLightSpill(ctx, floorCorners, floorData, night.nightIntensity);
      } else if (!floorData.isLobby) {
        drawSleepingRoomEffect(
          ctx,
          floorCorners,
          result.bedSleepAnchor,
          result.pillowPt,
          night.nightIntensity,
          hashInt(`${floorData.buildingId}_${floorData.floor}`)
        );
      }
    } else if (night.duskWarmth > 0.08 && !night.isNight && floorLit) {
      const innerPoly = buildRoomInteriorClipPolygon(floorCorners, 0.012, 0.6);
      ctx.save();
      clipPolygon(ctx, innerPoly);
      drawWarmRadialGlows(ctx, floorCorners, result.lampPoints, night.duskWarmth);
      ctx.restore();
    }
    ctx.restore();

    queueFloorForNightPass(floorCorners, floorData, lightInfo, result.bedSleepAnchor, result.pillowPt);
  }

  function drawPostAtmosphere(ctx, lightPhase) {
    const queue = runtime.frameQueue;
    if (!queue.length) return;

    const night = getNightMetrics(lightPhase);
    if (!night.isNight && night.nightIntensity <= 0.08) {
      queue.length = 0;
      return;
    }

    const strength = clamp(Math.max(night.nightIntensity, night.isNight ? 0.85 : 0), 0, 1);

    queue.sort((a, b) => {
      const keyA = (a.floorCorners.gx || 0) + (a.floorCorners.gy || 0);
      const keyB = (b.floorCorners.gx || 0) + (b.floorCorners.gy || 0);
      if (Math.abs(keyA - keyB) > 0.05) return keyA - keyB;
      return (a.floorData.floor || 0) - (b.floorData.floor || 0);
    });

    for (let i = 0; i < queue.length; i += 1) {
      const item = queue[i];
      const c = item.floorCorners;
      const fd = item.floorData;
      const lit = isFloorLitAtNight(fd, night.hour);

      if (lit) {
        const innerPoly = buildRoomInteriorClipPolygon(c, 0.012, 0.6);
        let res = null;

        ctx.save();
        // Khóa chặt vùng vẽ trong đường viền 2 bức tường + mặt sàn hình thoi của riêng phòng này
        clipPolygon(ctx, innerPoly);
        ctx.globalAlpha = clamp(strength * 1.15, 0, 1);

        // 1. Vẽ lại vách tường ánh vàng mật ong #FFE9B8
        drawWarmNightBackWalls(ctx, c, fd);

        // 2. Vẽ lại sàn gỗ sồi ấm & đúng các món nội thất đã mở khóa
        if (fd.isLobby) {
          res = drawLobbyFloorContent(ctx, c, fd, true);
        } else {
          res = drawResidentialFloorContent(ctx, c, fd, true);
        }

        // 3. Quầng sáng đèn trần / đèn bàn vàng mật ong #FFE9B8 mềm mại
        drawWarmRadialGlows(ctx, c, res.lampPoints, strength);

        // 4. Giữ sắc nét cột góc & lan can phía trước
        redrawFrontPillarsAndRailingNight(ctx, c, fd);
        ctx.restore();

        // 5. Tỏa nhẹ qua khung cửa kính phía trước (không lem ra mái hay bầu trời)
        drawFrontGlassLightSpill(ctx, c, fd, strength);
      } else if (!fd.isLobby) {
        // Phòng tắt đèn: KHÔNG vẽ hộp tối đè lên — chỉ đèn ngủ cực nhỏ gần gối & chữ zZ bay khẽ
        drawSleepingRoomEffect(
          ctx,
          c,
          item.bedSleepAnchor,
          item.pillowPt,
          strength,
          hashInt(`${fd.buildingId}_${fd.floor}`)
        );
      }
    }

    queue.length = 0;
  }

  // ==========================================================================
  // 12. TỰ ĐỘNG ĐĂNG KÝ POST-ATMOSPHERE VÀO window.TownEngine
  // ==========================================================================
  function registerPostAtmosphereHook() {
    if (runtime.postRegistered) return true;
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerPostAtmosphere !== 'function') return false;

    engine.registerPostAtmosphere(drawPostAtmosphere);
    runtime.postRegistered = true;
    return true;
  }

  function bootstrap() {
    if (registerPostAtmosphereHook()) return;
    let tries = 0;
    const timer = global.setInterval(() => {
      tries += 1;
      if (registerPostAtmosphereHook() || tries >= 80) {
        global.clearInterval(timer);
      }
    }, 100);
  }

  // ==========================================================================
  // 13. XUẤT GLOBAL API: window.HighriseInteriorArt
  // ==========================================================================
  const HighriseInteriorArt = {
    COZY_PALETTE,
    drawFloor,
    drawPostAtmosphere,
    isFloorLitAtNight,
    setFloorLightOverride: (buildingId, floor, isLit) => {
      runtime.lightOverrides.set(`${buildingId}:${floor}`, Boolean(isLit));
    },
    clearLightOverrides: () => {
      runtime.lightOverrides.clear();
    },
    getArtConfig: () => ({ ...ART }),
    getCozyPalette: () => ({ ...COZY_PALETTE }),
    isPostAtmosphereRegistered: () => runtime.postRegistered,
  };

  global.HighriseInteriorArt = HighriseInteriorArt;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(window);