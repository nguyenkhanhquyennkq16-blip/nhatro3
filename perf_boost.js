/**
 * ============================================================================
 * COZY APARTMENT — BỘ TỐI ƯU HIỆU NĂNG 60FPS & HD RETINA (perf-boost.js)
 * ============================================================================
 * File độc lập — gắn NGAY SAU `building.js` trong `index.html`:
 *   <script src="building.js"></script>
 *   <script src="perf-boost.js"></script>
 *
 * Bảo toàn 100%: gameplay, camera.zoom, phím mũi tên ↑ ↓ ← →, D-Pad,
 * chế độ zoom cận cảnh nhà (enterHouseFocus) và dữ liệu localStorage.
 *
 * 4 Trụ cột tối ưu:
 *  1. HD Retina sắc nét: đồng bộ DPR = Math.min(devicePixelRatio || 1, 2),
 *     khóa CSS pixel 1:1 và bật imageSmoothingEnabled + imageSmoothingQuality='high'.
 *  2. Offscreen Static Map Cache (`staticMapCache`): vẽ toàn bộ nền tĩnh (cỏ,
 *     đường nhựa, bó vỉa, vạch kẻ đường, vỉa hè, hoa dại, sân/sàn nhà, bóng tĩnh)
 *     1 lần duy nhất ra Offscreen Canvas; mỗi frame chỉ blit 1 lát cắt nhìn thấy
 *     bằng 1 lệnh `drawImage`.
 *  3. Cắt bỏ tác nhân tụt FPS:
 *     - Tự động triệt tiêu mọi `ctx.shadowBlur` tốn GPU, thay bằng bóng oval/tròn
 *       bán trong suốt `rgba(58, 46, 40, 0.16)` siêu nhẹ.
 *     - Chống trùng lặp `requestAnimationFrame` (gom về đúng 1 vòng lặp 60fps
 *       duy nhất, tự động tạm nghỉ khi tab ẩn).
 *     - Viewport Culling: bỏ qua vẽ các vật thể/chi tiết nhỏ nằm ngoài khung
 *       nhìn camera.
 *  4. HUD DOM Diff & Throttle: chỉ ghi DOM thanh HUD (Xu, Đồng hồ, Badge...)
 *     khi giá trị thực sự thay đổi, không ghi DOM lặp lại mỗi frame.
 *
 * Xuất API kiểm tra/điều khiển: window.PerfBoost
 */
(function (global) {
  'use strict';

  if (global.__COZY_PERF_BOOST_INSTALLED__) return;
  global.__COZY_PERF_BOOST_INSTALLED__ = true;

  // ==========================================================================
  // 1. CẤU HÌNH & TRẠNG THÁI CHUNG
  // ==========================================================================
  const PERF_CONFIG = {
    maxDpr: 2,
    maxCacheDimension: 6144, // An toàn với giới hạn texture GPU laptop
    flatShadowColor: 'rgba(58, 46, 40, 0.16)',
    hudMinIntervalMs: 100,   // Tối đa 10 lần cập nhật HUD/giây khi giá trị đổi liên tục
    cullMarginX: 160,
    cullMarginTop: 190,
    cullMarginBottomOldTown: 240,
    cullMarginBottomHighrise: 680,
  };

  const perfState = {
    enabled: true,
    canvas: null,
    ctx: null,
    dpr: Math.min(global.devicePixelRatio || 1, PERF_CONFIG.maxDpr),
    viewW: global.innerWidth || 1280,
    viewH: global.innerHeight || 720,

    // Offscreen Static Map Cache
    staticMapCache: null,
    staticMapCtx: null,
    cacheReady: false,
    cacheSignature: '',
    cacheBounds: { minX: -900, minY: -120, width: 3400, height: 1850 },
    cacheScale: 1,
    cacheRebuilds: 0,

    // Theo dõi trạng thái render từng frame để bỏ qua drawTownGround() gốc
    frameStage: 0,
    suppressGroundPass: false,

    // Hiệu ứng gợn sóng click (thay thế phần động trong drawTownGround)
    clickRipples: [],
    lastFrameTs: 0,

    // Thống kê hiệu năng
    stats: {
      fps: 60,
      frameCount: 0,
      fpsWindowStart: 0,
      culledDrawables: 0,
      drawnDrawables: 0,
      shadowBlurIntercepted: 0,
      domWritesSkipped: 0,
      domWritesApplied: 0,
      rafDuplicatesBlocked: 0,
    },
  };

  // ==========================================================================
  // 2. CHỐNG TRÙNG LẶP REQUESTANIMATIONFRAME (1 VÒNG LẶP DUY NHẤT 60FPS)
  // ==========================================================================
  (function installSingleRafScheduler() {
    const nativeRAF = global.requestAnimationFrame.bind(global);
    const nativeCAF = global.cancelAnimationFrame.bind(global);

    let nextVirtualId = 1;
    let masterNativeId = null;
    const queue = new Map();         // virtualId -> callback
    const fnToVirtualId = new Map(); // callback -> virtualId (chống đăng ký trùng)

    function runMasterTick(ts) {
      masterNativeId = null;

      // Cập nhật thống kê FPS
      perfState.stats.frameCount += 1;
      if (!perfState.stats.fpsWindowStart) perfState.stats.fpsWindowStart = ts;
      const elapsed = ts - perfState.stats.fpsWindowStart;
      if (elapsed >= 500) {
        perfState.stats.fps = Math.round((perfState.stats.frameCount * 1000) / elapsed);
        perfState.stats.frameCount = 0;
        perfState.stats.fpsWindowStart = ts;
      }

      // Cập nhật đồng hồ clickRipples nhẹ
      const dt = perfState.lastFrameTs
        ? Math.min(0.05, Math.max(0, (ts - perfState.lastFrameTs) / 1000))
        : 0.016;
      perfState.lastFrameTs = ts;
      for (let i = perfState.clickRipples.length - 1; i >= 0; i -= 1) {
        perfState.clickRipples[i].life -= dt;
        if (perfState.clickRipples[i].life <= 0) perfState.clickRipples.splice(i, 1);
      }

      // Snapshot hàng đợi hiện tại để các callback đăng ký cho frame sau không chạy trùng frame này
      const batch = Array.from(queue.entries());
      queue.clear();
      fnToVirtualId.clear();

      for (let i = 0; i < batch.length; i += 1) {
        const cb = batch[i][1];
        try {
          cb(ts);
        } catch (err) {
          console.error('[PerfBoost] Lỗi trong frame callback:', err);
        } finally {
          // Bảo đảm không bao giờ kẹt trạng thái suppress sau một callback
          perfState.suppressGroundPass = false;
          perfState.frameStage = 0;
        }
      }

      if (queue.size > 0 && masterNativeId === null) {
        masterNativeId = nativeRAF(runMasterTick);
      }
    }

    global.requestAnimationFrame = function patchedRAF(callback) {
      if (typeof callback !== 'function') return 0;

      // Chống trùng lặp cùng một hàm loop đăng ký 2 lần trong cùng 1 frame
      if (fnToVirtualId.has(callback)) {
        perfState.stats.rafDuplicatesBlocked += 1;
        return fnToVirtualId.get(callback);
      }

      const id = nextVirtualId++;
      queue.set(id, callback);
      fnToVirtualId.set(callback, id);

      if (masterNativeId === null) {
        masterNativeId = nativeRAF(runMasterTick);
      }
      return id;
    };

    global.cancelAnimationFrame = function patchedCAF(id) {
      if (queue.has(id)) {
        const cb = queue.get(id);
        queue.delete(id);
        if (fnToVirtualId.get(cb) === id) {
          fnToVirtualId.delete(cb);
        }
        if (queue.size === 0 && masterNativeId !== null) {
          nativeCAF(masterNativeId);
          masterNativeId = null;
        }
        return;
      }
      nativeCAF(id);
    };
  })();

  // ==========================================================================
  // 3. HD RETINA (DEVICEPIXELRATIO) & LÀM SẮC NÉT CANVAS
  // ==========================================================================
  function applyCrispContextSettings(ctx) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    try {
      ctx.imageSmoothingQuality = 'high';
    } catch {
      /* Một số trình duyệt cũ không hỗ trợ imageSmoothingQuality */
    }
  }

  function syncCanvasRetinaSize() {
    const canvas = perfState.canvas || document.getElementById('gameCanvas');
    if (!canvas) return;
    perfState.canvas = canvas;

    const dpr = Math.min(global.devicePixelRatio || 1, PERF_CONFIG.maxDpr);
    const w = Math.max(1, Math.round(global.innerWidth || 1280));
    const h = Math.max(1, Math.round(global.innerHeight || 720));

    perfState.dpr = dpr;
    perfState.viewW = w;
    perfState.viewH = h;

    const targetW = Math.floor(w * dpr);
    const targetH = Math.floor(h * dpr);

    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;

    // Khóa kích thước hiển thị CSS 1:1 tránh co giãn mờ đường viền
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    if (perfState.ctx) {
      applyCrispContextSettings(perfState.ctx);
    }
  }

  function watchDprChanges() {
    if (typeof global.matchMedia !== 'function') return;
    const bind = () => {
      try {
        const mql = global.matchMedia(`(resolution: ${global.devicePixelRatio || 1}dppx)`);
        const onChange = () => {
          syncCanvasRetinaSize();
          perfState.cacheSignature = ''; // Tạo lại cache ở DPR mới
          bind();
        };
        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', onChange, { once: true });
        } else if (typeof mql.addListener === 'function') {
          mql.addListener(onChange);
        }
      } catch {
        /* Bỏ qua nếu trình duyệt không hỗ trợ */
      }
    };
    bind();
  }

  // ==========================================================================
  // 4. OFFSCREEN STATIC MAP CACHE (staticMapCache)
  //    Vẽ 1 lần duy nhất toàn bộ lớp nền tĩnh của building.js & highrise-render.js
  // ==========================================================================
  function getIsoHelper() {
    const cfg = global.BUILDING_CONFIG;
    const iso = cfg?.iso || { tileW: 92, tileH: 46, mapCols: 22, mapRows: 17 };
    const halfW = (iso.tileW || 92) / 2;
    const halfH = (iso.tileH || 46) / 2;
    return {
      iso,
      halfW,
      halfH,
      mapCols: iso.mapCols || 22,
      mapRows: iso.mapRows || 17,
      toWorld: (gx, gy) => ({
        x: (gx - gy) * halfW,
        y: (gx + gy) * halfH,
      }),
    };
  }

  function computeStaticCacheSignature() {
    const cfg = global.BUILDING_CONFIG;
    const town = global.TOWN_STATE;
    const iso = cfg?.iso || { mapCols: 22, mapRows: 17 };
    const built = Array.isArray(town?.builtLots) ? town.builtLots.join(',') : '';
    const constructing = town?.constructingLots ? Object.keys(town.constructingLots).sort().join(',') : '';
    const lv = town?.level || 1;

    let hrSig = 'nohr';
    if (global.HighriseRender) {
      const blds = global.HighriseCore?.getAllBuildings?.() || [];
      hrSig = 'hr:' + blds.map((b) => `${b.id}:${b.unlocked ? 1 : 0}`).join(',');
    }
    return `${iso.mapCols}x${iso.mapRows}|dpr:${perfState.dpr}|lv:${lv}|b:${built}|c:${constructing}|${hrSig}`;
  }

  function createOffscreenCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function rebuildStaticMapCache() {
    const cfg = global.BUILDING_CONFIG;
    const engine = global.TownEngine;
    if (!cfg || !engine) return false;

    const { mapCols, mapRows, halfW, halfH, toWorld } = getIsoHelper();
    const P = cfg.palette;
    const R = cfg.roads;
    const DECK_H = engine.DECK_H || 10;

    // Tính khung bao thế giới chính xác của toàn bản đồ Isometric
    const padX = 110;
    const padTop = 90;
    const padBottom = 110;
    const minX = -mapRows * halfW - padX;
    const maxX = mapCols * halfW + padX;
    const minY = -padTop;
    const maxY = (mapCols + mapRows) * halfH + padBottom;
    const worldW = maxX - minX;
    const worldH = maxY - minY;

    // Giữ độ sắc nét Retina nhưng giới hạn kích thước texture an toàn cho GPU
    const maxDim = PERF_CONFIG.maxCacheDimension;
    const cacheScale = Math.min(perfState.dpr, maxDim / worldW, maxDim / worldH);
    const pxW = Math.ceil(worldW * cacheScale);
    const pxH = Math.ceil(worldH * cacheScale);

    if (!perfState.staticMapCache || perfState.staticMapCache.width !== pxW || perfState.staticMapCache.height !== pxH) {
      perfState.staticMapCache = createOffscreenCanvas(pxW, pxH);
      perfState.staticMapCtx = perfState.staticMapCache.getContext('2d');
    }

    const c = perfState.staticMapCtx;
    if (!c) return false;

    perfState.cacheBounds = { minX, minY, width: worldW, height: worldH };
    perfState.cacheScale = cacheScale;

    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, pxW, pxH);
    applyCrispContextSettings(c);

    c.save();
    c.scale(cacheScale, cacheScale);
    c.translate(-minX, -minY);

    // --- Tiện ích vẽ nội bộ cho Offscreen Cache ---
    const setStroke = (w = 1.6, col = P.outline) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.lineCap = 'round';
      c.lineJoin = 'round';
    };

    const fillPoly = (pts, fill, strokeW = 0) => {
      c.beginPath();
      for (let i = 0; i < pts.length; i += 1) {
        if (i === 0) c.moveTo(pts[i].x, pts[i].y);
        else c.lineTo(pts[i].x, pts[i].y);
      }
      c.closePath();
      if (fill) {
        c.fillStyle = fill;
        c.fill();
      }
      if (strokeW > 0) {
        setStroke(strokeW);
        c.stroke();
      }
    };

    const drawIsoQuad = (gx, gy, w, d, fill, strokeW = 0, elev = 0) => {
      const p0 = toWorld(gx, gy);
      const p1 = toWorld(gx + w, gy);
      const p2 = toWorld(gx + w, gy + d);
      const p3 = toWorld(gx, gy + d);
      if (elev !== 0) {
        p0.y -= elev; p1.y -= elev; p2.y -= elev; p3.y -= elev;
      }
      fillPoly([p0, p1, p2, p3], fill, strokeW);
    };

    const drawIsoBox = (gx, gy, w, d, h, colors, strokeW = 1.4, baseElev = 0) => {
      const t0 = toWorld(gx, gy);
      const t1 = toWorld(gx + w, gy);
      const t2 = toWorld(gx + w, gy + d);
      const t3 = toWorld(gx, gy + d);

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

      fillPoly(leftFace, colors.left, strokeW);
      fillPoly(rightFace, colors.right, strokeW);
      fillPoly(top, colors.top, strokeW);
    };

    const drawWalkwayStrip = (gx, gy, w, d) => {
      drawIsoQuad(gx, gy, w, d, P.walkwayBorder, 0);
      const pad = 0.08;
      if (w > pad * 2 && d > pad * 2) {
        drawIsoQuad(gx + pad, gy + pad, w - pad * 2, d - pad * 2, P.walkway, 0);
      }
    };

    const drawTiledPlaza = (gx, gy, w, d, isUnlocked) => {
      drawIsoQuad(gx, gy, w, d, isUnlocked ? P.walkwayBorder : '#D9CEB8', 0);
      const pad = 0.1;
      drawIsoQuad(gx + pad, gy + pad, w - pad * 2, d - pad * 2, isUnlocked ? P.walkway : '#ECE4D2', 0);
      c.save();
      c.strokeStyle = isUnlocked ? 'rgba(186, 166, 128, 0.34)' : 'rgba(158, 144, 122, 0.25)';
      c.lineWidth = 0.95;
      for (let x = gx + 0.65; x < gx + w - 0.2; x += 0.65) {
        const a = toWorld(x, gy + pad);
        const b = toWorld(x, gy + d - pad);
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
      for (let y = gy + 0.65; y < gy + d - 0.2; y += 0.65) {
        const a = toWorld(gx + pad, y);
        const b = toWorld(gx + w - pad, y);
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
      }
      c.restore();
    };

    // ------------------------------------------------------------------------
    // 4.1 NỀN THẢM CỎ, VỈA HÈ, ĐƯỜNG NHỰA, BÓ VỈA & VẠCH KẺ ĐƯỜNG (building.js)
    // ------------------------------------------------------------------------
    drawIsoBox(0, 0, mapCols, mapRows, 26, {
      top: P.grass,
      left: '#CBB89D',
      right: '#B19D83',
    }, 2.0, -26);

    // Mảng thảm cỏ sáng khu phố cũ
    drawIsoQuad(0.55, 0.65, 11.9, 5.45, P.grassLight, 0);
    drawIsoQuad(0.55, 10.05, 11.9, 5.75, P.grassLight, 0);
    drawIsoQuad(16.1, 0.65, 5.2, 5.45, P.grassLight, 0);
    drawIsoQuad(16.1, 10.05, 5.2, 5.75, P.grassLight, 0);
    drawIsoQuad(0.95, 1.05, 11.1, 0.7, 'rgba(154, 197, 126, 0.35)', 0);
    drawIsoQuad(0.95, 14.95, 11.1, 0.65, 'rgba(154, 197, 126, 0.35)', 0);

    // Mảng thảm cỏ mở rộng Đại Lộ Cao Tầng (nếu highrise-render.js đã mở rộng mapCols)
    if (mapCols > 22) {
      const lawnStartX = 21.25;
      const lawnWidth = mapCols - 0.65 - lawnStartX;
      drawIsoQuad(lawnStartX, 0.65, lawnWidth, 5.45, P.grassLight, 0);
      drawIsoQuad(lawnStartX, 10.05, lawnWidth, 5.75, P.grassLight, 0);
      drawIsoQuad(lawnStartX + 0.35, 1.05, lawnWidth - 0.7, 0.70, 'rgba(154, 197, 126, 0.35)', 0);
      drawIsoQuad(lawnStartX + 0.35, 14.95, lawnWidth - 0.7, 0.65, 'rgba(154, 197, 126, 0.35)', 0);
    }

    // Dải vỉa hè chính
    drawWalkwayStrip(0, R.sidewalkNorthY1, mapCols, R.sidewalkNorthY2 - R.sidewalkNorthY1);
    drawWalkwayStrip(0, R.sidewalkSouthY1, mapCols, R.sidewalkSouthY2 - R.sidewalkSouthY1);
    drawWalkwayStrip(R.sidewalkWestX1, 0, R.sidewalkWestX2 - R.sidewalkWestX1, mapRows);
    drawWalkwayStrip(R.sidewalkEastX1, 0, R.sidewalkEastX2 - R.sidewalkEastX1, mapRows);

    // Đường ron gạch vỉa hè khu Đại Lộ Cao Tầng
    if (mapCols > 22) {
      c.save();
      c.strokeStyle = 'rgba(186, 166, 128, 0.42)';
      c.lineWidth = 1.05;
      for (let gx = 21.8; gx < mapCols - 0.4; gx += 0.75) {
        const nA = toWorld(gx, R.sidewalkNorthY1 + 0.08);
        const nB = toWorld(gx, R.sidewalkNorthY2 - 0.14);
        c.beginPath(); c.moveTo(nA.x, nA.y); c.lineTo(nB.x, nB.y); c.stroke();

        const sA = toWorld(gx, R.sidewalkSouthY1 + 0.14);
        const sB = toWorld(gx, R.sidewalkSouthY2 - 0.08);
        c.beginPath(); c.moveTo(sA.x, sA.y); c.lineTo(sB.x, sB.y); c.stroke();
      }
      c.restore();
    }

    // Lối đi nối từ nhà đã xây ra vỉa hè
    for (const lot of cfg.lotTemplates) {
      if (!engine.isLotBuilt(lot)) continue;
      const midX = lot.gx + lot.w * 0.5;
      if (lot.doorSide === 'south') {
        drawWalkwayStrip(midX - 0.65, lot.gy + lot.d - 0.05, 1.3, R.sidewalkNorthY1 - (lot.gy + lot.d) + 0.12);
      } else {
        drawWalkwayStrip(midX - 0.65, R.sidewalkSouthY2 - 0.08, 1.3, lot.gy - R.sidewalkSouthY2 + 0.15);
      }
    }

    // Mặt đường nhựa & viền bóng đường
    drawIsoQuad(0, R.mainY1, mapCols, R.mainY2 - R.mainY1, P.road, 0);
    drawIsoQuad(R.crossX1, 0, R.crossX2 - R.crossX1, mapRows, P.road, 0);

    drawIsoQuad(0, R.mainY1, R.crossX1, 0.16, P.roadShade, 0);
    drawIsoQuad(R.crossX2, R.mainY1, mapCols - R.crossX2, 0.16, P.roadShade, 0);
    drawIsoQuad(R.crossX1, 0, 0.16, R.mainY1, P.roadShade, 0);
    drawIsoQuad(R.crossX1, R.mainY2, 0.16, mapRows - R.mainY2, P.roadShade, 0);

    // Bó vỉa 3D
    const curbH = 4.2;
    const curbColors = { top: P.curbTop, left: P.curbFront, right: P.curbSide };
    drawIsoBox(0, R.mainY1 - 0.16, R.crossX1 - 0.14, 0.16, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2 + 0.14, R.mainY1 - 0.16, mapCols - (R.crossX2 + 0.14), 0.16, curbH, curbColors, 0.9);
    drawIsoBox(0, R.mainY2, R.crossX1 - 0.14, 0.16, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2 + 0.14, R.mainY2, mapCols - (R.crossX2 + 0.14), 0.16, curbH, curbColors, 0.9);

    drawIsoBox(R.crossX1 - 0.16, 0, 0.16, R.mainY1 - 0.14, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX1 - 0.16, R.mainY2 + 0.14, 0.16, mapRows - (R.mainY2 + 0.14), curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2, 0, 0.16, R.mainY1 - 0.14, curbH, curbColors, 0.9);
    drawIsoBox(R.crossX2, R.mainY2 + 0.14, 0.16, mapRows - (R.mainY2 + 0.14), curbH, curbColors, 0.9);

    // Vạch tim đường nét đứt & vạch qua đường zebra
    c.save();
    c.strokeStyle = P.roadMark;
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    const midMainY = (R.mainY1 + R.mainY2) / 2;
    for (let x = 0.45; x < mapCols - 0.45; x += 1.25) {
      if (x > R.crossX1 - 0.75 && x < R.crossX2 + 0.3) continue;
      const a = toWorld(x, midMainY);
      const b = toWorld(Math.min(mapCols - 0.35, x + 0.62), midMainY);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }

    const midCrossX = (R.crossX1 + R.crossX2) / 2;
    for (let y = 0.45; y < mapRows - 0.45; y += 1.25) {
      if (y > R.mainY1 - 0.75 && y < R.mainY2 + 0.3) continue;
      const a = toWorld(midCrossX, y);
      const b = toWorld(midCrossX, Math.min(mapRows - 0.35, y + 0.62));
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }

    for (let i = 0; i < 4; i += 1) {
      const yBand = R.mainY1 + 0.22 + i * 0.42;
      drawIsoQuad(R.crossX1 - 0.62, yBand, 0.46, 0.22, P.roadMark, 0);
      drawIsoQuad(R.crossX2 + 0.16, yBand, 0.46, 0.22, P.roadMark, 0);
    }
    for (let i = 0; i < 3; i += 1) {
      const xBand = R.crossX1 + 0.2 + i * 0.46;
      drawIsoQuad(xBand, R.mainY1 - 0.6, 0.24, 0.44, P.roadMark, 0);
      drawIsoQuad(xBand, R.mainY2 + 0.16, 0.24, 0.44, P.roadMark, 0);
    }

    // Vạch qua đường & quảng trường gạch khu Cao Tầng (highrise-render.js)
    if (mapCols > 22) {
      [22.5, 27.1, 35.3, 44.5].forEach((cwGx) => {
        for (let i = 0; i < 4; i += 1) {
          drawIsoQuad(cwGx, R.mainY1 + 0.22 + i * 0.42, 0.56, 0.22, P.roadMark, 0);
        }
      });

      if (global.HighriseRender) {
        const layouts = global.HighriseRender.getLayoutConfig?.() || {};
        const buildings = global.HighriseCore?.getAllBuildings?.() || [];
        const unlockMap = new Map(buildings.map((b) => [b.id, Boolean(b.unlocked)]));

        Object.entries(layouts).forEach(([id, lay]) => {
          const isUnlocked = unlockMap.has(id) ? unlockMap.get(id) : false;
          if (lay.plaza) {
            drawTiledPlaza(lay.plaza.gx, lay.plaza.gy, lay.plaza.w, lay.plaza.d, isUnlocked);
          }
          const fp = lay.footprint;
          if (fp) {
            const doorGx = fp.gx + fp.w * 0.5;
            const doorGy = fp.gy + fp.d;
            drawWalkwayStrip(doorGx - 0.65, doorGy - 0.05, 1.3, R.sidewalkNorthY1 - doorGy + 0.18);
          }
        });

        const amenities = global.HighriseRender.getAmenityLayoutConfig?.() || {};
        Object.values(amenities).forEach((pos) => {
          if (pos?.plaza) {
            drawTiledPlaza(pos.plaza.gx, pos.plaza.gy, pos.plaza.w, pos.plaza.d, true);
          }
          if (pos?.footprint) {
            drawWalkwayStrip(pos.isoGx - 0.6, R.sidewalkSouthY2 - 0.14, 1.2, pos.footprint.gy - R.sidewalkSouthY2 + 0.28);
          }
        });
      }
    }
    c.restore();

    // ------------------------------------------------------------------------
    // 4.2 HOA DẠI TĨNH TRÊN THẢM CỎ (Cả khu phố cũ & khu cao tầng)
    // ------------------------------------------------------------------------
    const drawWildflowers = (list) => {
      for (const wf of list) {
        const pt = toWorld(wf.gx, wf.gy);
        c.fillStyle = '#97C57D';
        c.beginPath();
        c.ellipse(pt.x, pt.y + 1.5, 9, 4.2, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#FFFDF9';
        c.beginPath();
        c.arc(pt.x - 4, pt.y - 0.5, 2.2, 0, Math.PI * 2);
        c.arc(pt.x + 4.5, pt.y + 0.5, 1.9, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#F9E48E';
        c.beginPath();
        c.arc(pt.x + 0.5, pt.y - 2.2, 2.1, 0, Math.PI * 2);
        c.fill();
      }
    };

    if (Array.isArray(cfg.wildflowers)) drawWildflowers(cfg.wildflowers);
    if (mapCols > 22) {
      drawWildflowers([
        { gx: 22.8, gy: 4.7 },  { gx: 30.8, gy: 2.2 },  { gx: 32.5, gy: 4.5 },
        { gx: 39.2, gy: 2.0 },  { gx: 41.1, gy: 4.2 },  { gx: 48.8, gy: 4.6 },
        { gx: 22.9, gy: 13.0 }, { gx: 26.2, gy: 14.6 }, { gx: 30.6, gy: 13.4 },
        { gx: 34.4, gy: 14.9 }, { gx: 38.8, gy: 13.2 }, { gx: 43.0, gy: 14.7 },
        { gx: 47.4, gy: 13.8 }, { gx: 49.6, gy: 12.6 },
      ]);
    }

    // ------------------------------------------------------------------------
    // 4.3 SÀN NHÀ, BÓNG TĨNH NHÀ / CÂY & LÔ ĐẤT TRỐNG / KHÓA
    // ------------------------------------------------------------------------
    for (const lot of cfg.lotTemplates) {
      if (engine.isLotBuilt(lot)) {
        // Bóng đổ tĩnh dưới toàn bộ ngôi nhà
        drawIsoQuad(lot.gx + 0.16, lot.gy + 0.18, lot.w + 0.14, lot.d + 0.14, PERF_CONFIG.flatShadowColor, 0);

        // Khối sàn gỗ nâng cao
        drawIsoBox(lot.gx, lot.gy, lot.w, lot.d, DECK_H, {
          top: P.deckTop,
          left: P.woodStepFront,
          right: P.woodStepSide,
        }, 1.5);

        // Vân ván sàn gỗ
        c.strokeStyle = P.deckPlank;
        c.lineWidth = 1.0;
        for (let s = 0.44; s < lot.d; s += 0.44) {
          const a = toWorld(lot.gx + 0.06, lot.gy + s);
          const b = toWorld(lot.gx + lot.w - 0.06, lot.gy + s);
          c.beginPath(); c.moveTo(a.x, a.y - DECK_H); c.lineTo(b.x, b.y - DECK_H); c.stroke();
        }

        // Gạch phòng tắm pastel
        const bx = lot.gx + 0.04;
        const by = lot.gy + 1.38;
        const bw = 1.28;
        const bd = lot.d - 1.42;
        drawIsoQuad(bx, by, bw, bd, P.bathTileA, 1.0, DECK_H);

        const cols = 4;
        const rows = 5;
        const tw = bw / cols;
        const td = bd / rows;
        for (let cx = 0; cx < cols; cx += 1) {
          for (let cy = 0; cy < rows; cy += 1) {
            if ((cx + cy) % 2 === 0) {
              drawIsoQuad(bx + cx * tw, by + cy * td, tw, td, P.bathTileB, 0, DECK_H);
            }
          }
        }
        drawIsoBox(bx + bw - 0.05, by, 0.05, bd, 2.2, {
          top: '#FFFDF9', left: '#D4E4E8', right: '#BED4DA',
        }, 0.8, DECK_H);
        drawIsoBox(bx, by, bw, 0.05, 2.2, {
          top: '#FFFDF9', left: '#D4E4E8', right: '#BED4DA',
        }, 0.8, DECK_H);

        // 2 bậc tam cấp gỗ
        const stepW = 0.92;
        const stepX = lot.gx + lot.w * 0.5 - stepW / 2;
        const stepCols = { top: P.woodStepTop, left: P.woodStepFront, right: P.woodStepSide };
        if (lot.doorSide === 'south') {
          drawIsoBox(stepX, lot.gy + lot.d, stepW, 0.34, 6.5, stepCols, 1.3);
          drawIsoBox(stepX, lot.gy + lot.d + 0.24, stepW, 0.32, 3.2, stepCols, 1.3);
        } else {
          drawIsoBox(stepX, lot.gy - 0.34, stepW, 0.34, 6.5, stepCols, 1.3);
          drawIsoBox(stepX, lot.gy - 0.56, stepW, 0.32, 3.2, stepCols, 1.3);
        }
      } else if (engine.isLotConstructing(lot)) {
        drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, '#DFD2B8', 0);
        drawIsoQuad(lot.gx + 0.14, lot.gy + 0.14, lot.w - 0.28, lot.d - 0.28, '#EADFC8', 0);
        drawIsoBox(lot.gx + 0.25, lot.gy + 0.25, lot.w - 0.5, lot.d - 0.5, 6, {
          top: '#D8B78E', left: '#BE9A70', right: '#A6835B',
        }, 1.2);
      } else if (engine.isLotAvailableToBuild(lot)) {
        drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, '#D5E9BD', 0);
        drawIsoQuad(lot.gx + 0.14, lot.gy + 0.14, lot.w - 0.28, lot.d - 0.28, '#E7F3D8', 0);
        c.save();
        c.setLineDash([7, 5]);
        c.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        c.lineWidth = 2.1;
        const p0 = toWorld(lot.gx + 0.12, lot.gy + 0.12);
        const p1 = toWorld(lot.gx + lot.w - 0.12, lot.gy + 0.12);
        const p2 = toWorld(lot.gx + lot.w - 0.12, lot.gy + lot.d - 0.12);
        const p3 = toWorld(lot.gx + 0.12, lot.gy + lot.d - 0.12);
        c.beginPath();
        c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(p3.x, p3.y);
        c.closePath();
        c.stroke();
        c.restore();
      } else {
        drawIsoQuad(lot.gx, lot.gy, lot.w, lot.d, '#D9DFC0', 0);
        drawIsoQuad(lot.gx + 0.16, lot.gy + 0.16, lot.w - 0.32, lot.d - 0.32, '#E5DFC5', 0);
        c.save();
        c.setLineDash([5, 5]);
        c.strokeStyle = 'rgba(128, 114, 94, 0.35)';
        c.lineWidth = 1.4;
        const p0 = toWorld(lot.gx + 0.12, lot.gy + 0.12);
        const p1 = toWorld(lot.gx + lot.w - 0.12, lot.gy + 0.12);
        const p2 = toWorld(lot.gx + lot.w - 0.12, lot.gy + lot.d - 0.12);
        const p3 = toWorld(lot.gx + 0.12, lot.gy + lot.d - 0.12);
        c.beginPath();
        c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(p3.x, p3.y);
        c.closePath();
        c.stroke();
        c.restore();
      }
    }

    // Bóng nền nhẹ tĩnh dưới gốc cây lớn để tăng chiều sâu tiếp đất
    c.fillStyle = 'rgba(58, 46, 40, 0.06)';
    for (const t of (cfg.scenicTrees || [])) {
      const pt = toWorld(t.gx, t.gy);
      const s = t.size || 1;
      c.beginPath();
      c.ellipse(pt.x + 3, pt.y + 3, 21 * s, 10 * s, 0, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();
    perfState.cacheReady = true;
    perfState.cacheRebuilds += 1;
    return true;
  }

  function ensureStaticMapCache() {
    const sig = computeStaticCacheSignature();
    if (!perfState.cacheReady || sig !== perfState.cacheSignature) {
      if (rebuildStaticMapCache()) {
        perfState.cacheSignature = sig;
      }
    }
  }

  // Blit đúng phần nhìn thấy trong khung nhìn camera từ staticMapCache (chỉ 1 lệnh drawImage!)
  function drawStaticMapSlice(ctx, lightPhase) {
    if (!perfState.cacheReady || !perfState.staticMapCache) return;

    const cam = global.TownEngine?.camera;
    const b = perfState.cacheBounds;
    const scale = perfState.cacheScale;

    if (cam && cam.zoom > 0) {
      const halfVW = (perfState.viewW * 0.5) / cam.zoom + 32;
      const halfVH = (perfState.viewH * 0.5) / cam.zoom + 32;

      const visMinX = Math.max(b.minX, cam.x - halfVW);
      const visMaxX = Math.min(b.minX + b.width, cam.x + halfVW);
      const visMinY = Math.max(b.minY, cam.y - halfVH);
      const visMaxY = Math.min(b.minY + b.height, cam.y + halfVH);

      const dw = visMaxX - visMinX;
      const dh = visMaxY - visMinY;
      if (dw > 1 && dh > 1) {
        const sx = (visMinX - b.minX) * scale;
        const sy = (visMinY - b.minY) * scale;
        const sw = dw * scale;
        const sh = dh * scale;
        ctx.drawImage(perfState.staticMapCache, sx, sy, sw, sh, visMinX, visMinY, dw, dh);
      }
    } else {
      ctx.drawImage(perfState.staticMapCache, b.minX, b.minY, b.width, b.height);
    }

    // Vẽ lại phần động nhỏ trên mặt đất: viền sáng nhà đang focus + gợn sóng click + vạch tiện ích cao tầng
    const engine = global.TownEngine;
    const cfg = global.BUILDING_CONFIG;
    if (engine && cfg) {
      const focusedId = engine.getFocusedHouseId?.();
      if (focusedId) {
        const lot = cfg.lotTemplates.find((l) => l.id === focusedId);
        if (lot && engine.isLotBuilt(lot)) {
          const DECK_H = engine.DECK_H || 10;
          const p0 = engine.isoToWorld(lot.gx - 0.04, lot.gy - 0.04);
          const p1 = engine.isoToWorld(lot.gx + lot.w + 0.04, lot.gy - 0.04);
          const p2 = engine.isoToWorld(lot.gx + lot.w + 0.04, lot.gy + lot.d + 0.04);
          const p3 = engine.isoToWorld(lot.gx - 0.04, lot.gy + lot.d + 0.04);
          ctx.fillStyle = 'rgba(255, 245, 214, 0.14)';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y - DECK_H);
          ctx.lineTo(p1.x, p1.y - DECK_H);
          ctx.lineTo(p2.x, p2.y - DECK_H);
          ctx.lineTo(p3.x, p3.y - DECK_H);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Gợn sóng click trên mặt đất
      if (perfState.clickRipples.length > 0) {
        ctx.save();
        ctx.strokeStyle = '#FFFDF9';
        ctx.lineWidth = 2.4;
        for (const rp of perfState.clickRipples) {
          const progress = 1 - rp.life / rp.maxLife;
          const pt = engine.isoToWorld(rp.gx, rp.gy);
          ctx.globalAlpha = Math.max(0, (1 - progress) * 0.8);
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y, 10 + progress * 24, 5 + progress * 12, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Đường nét đứt động nối sảnh tòa cao tầng với vỉa hè (nếu có tiện ích kích hoạt)
      if (global.HighriseRender && global.HighriseCore) {
        const buildings = global.HighriseCore.getAllBuildings?.() || [];
        const layouts = global.HighriseRender.getLayoutConfig?.() || {};
        const R = cfg.roads;
        const dashOffset = -(performance.now() * 0.016);
        for (const bld of buildings) {
          if (!bld.unlocked || !bld.lobby?.activeAmenities?.length) continue;
          const lay = layouts[bld.id];
          const fp = lay?.footprint;
          if (!fp) continue;
          const doorGx = fp.gx + fp.w * 0.5;
          const doorGy = fp.gy + fp.d;
          const pStart = engine.isoToWorld(doorGx, doorGy + 0.25);
          const pEnd = engine.isoToWorld(doorGx, R.sidewalkNorthY1 + 0.42);
          ctx.save();
          ctx.strokeStyle =
            (lightPhase?.nightAlpha || 0) > 0.3
              ? 'rgba(255, 232, 152, 0.65)'
              : 'rgba(130, 178, 122, 0.65)';
          ctx.lineWidth = 2.0;
          ctx.setLineDash([5, 6]);
          ctx.lineDashOffset = dashOffset;
          ctx.beginPath();
          ctx.moveTo(pStart.x, pStart.y);
          ctx.lineTo(pEnd.x, pEnd.y);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  // ==========================================================================
  // 5. CAN THIỆP CANVAS 2D CONTEXT:
  //    (a) Thay mọi `shadowBlur` bằng hình oval/tròn `rgba(58, 46, 40, 0.16)`
  //    (b) Bỏ qua `drawTownGround()` gốc khi `staticMapCache` sẵn sàng
  //    (c) Giữ `imageSmoothingQuality = 'high'` xuyên suốt mọi frame
  // ==========================================================================
  function patchCanvasContext(ctx) {
    if (!ctx || ctx.__cozyPerfPatched) return;
    ctx.__cozyPerfPatched = true;
    perfState.ctx = ctx;

    applyCrispContextSettings(ctx);

    const proto = Object.getPrototypeOf(ctx);
    const nativeShadowBlurDesc = Object.getOwnPropertyDescriptor(proto, 'shadowBlur');
    const nativeShadowColorDesc = Object.getOwnPropertyDescriptor(proto, 'shadowColor');
    const nativeShadowOffXDesc = Object.getOwnPropertyDescriptor(proto, 'shadowOffsetX');
    const nativeShadowOffYDesc = Object.getOwnPropertyDescriptor(proto, 'shadowOffsetY');

    // Khóa native shadowBlur = 0 tuyệt đối trên GPU
    if (nativeShadowBlurDesc?.set) nativeShadowBlurDesc.set.call(ctx, 0);

    let virtualBlur = 0;
    let virtualOffX = 0;
    let virtualOffY = 2;
    let recordedOps = null; // Ghi lại các hình cơ bản khi virtualBlur > 0 để vẽ bóng oval trước rồi vẽ hình đè lên
    let recordedBounds = null;

    function resetShadowRecord() {
      recordedOps = null;
      recordedBounds = null;
    }

    function expandBounds(minX, minY, maxX, maxY) {
      if (!recordedBounds) {
        recordedBounds = { minX, minY, maxX, maxY };
      } else {
        if (minX < recordedBounds.minX) recordedBounds.minX = minX;
        if (minY < recordedBounds.minY) recordedBounds.minY = minY;
        if (maxX > recordedBounds.maxX) recordedBounds.maxX = maxX;
        if (maxY > recordedBounds.maxY) recordedBounds.maxY = maxY;
      }
    }

    Object.defineProperty(ctx, 'shadowBlur', {
      configurable: true,
      get() { return virtualBlur; },
      set(val) {
        const num = Number(val) || 0;
        virtualBlur = num > 0 ? num : 0;
        if (num > 0) {
          perfState.stats.shadowBlurIntercepted += 1;
        } else {
          resetShadowRecord();
        }
        // Không bao giờ bật shadowBlur thật trên GPU
        if (nativeShadowBlurDesc?.set) nativeShadowBlurDesc.set.call(ctx, 0);
      },
    });

    Object.defineProperty(ctx, 'shadowColor', {
      configurable: true,
      get() { return PERF_CONFIG.flatShadowColor; },
      set() {
        if (nativeShadowColorDesc?.set) nativeShadowColorDesc.set.call(ctx, 'transparent');
      },
    });

    Object.defineProperty(ctx, 'shadowOffsetX', {
      configurable: true,
      get() { return virtualOffX; },
      set(val) {
        virtualOffX = Number(val) || 0;
        if (nativeShadowOffXDesc?.set) nativeShadowOffXDesc.set.call(ctx, 0);
      },
    });

    Object.defineProperty(ctx, 'shadowOffsetY', {
      configurable: true,
      get() { return virtualOffY; },
      set(val) {
        virtualOffY = Number(val) || 0;
        if (nativeShadowOffYDesc?.set) nativeShadowOffYDesc.set.call(ctx, 0);
      },
    });

    const origSetTransform = ctx.setTransform.bind(ctx);
    const origFillRect = ctx.fillRect.bind(ctx);
    const origStrokeRect = ctx.strokeRect.bind(ctx);
    const origTranslate = ctx.translate.bind(ctx);
    const origScale = ctx.scale.bind(ctx);
    const origBeginPath = ctx.beginPath.bind(ctx);
    const origClosePath = ctx.closePath.bind(ctx);
    const origMoveTo = ctx.moveTo.bind(ctx);
    const origLineTo = ctx.lineTo.bind(ctx);
    const origArc = ctx.arc.bind(ctx);
    const origEllipse = ctx.ellipse.bind(ctx);
    const origRect = ctx.rect.bind(ctx);
    const origRoundRect = typeof ctx.roundRect === 'function' ? ctx.roundRect.bind(ctx) : null;
    const origBezier = ctx.bezierCurveTo.bind(ctx);
    const origQuad = ctx.quadraticCurveTo.bind(ctx);
    const origFill = ctx.fill.bind(ctx);
    const origStroke = ctx.stroke.bind(ctx);
    const origFillText = ctx.fillText.bind(ctx);
    const origStrokeText = ctx.strokeText.bind(ctx);
    const origDrawImage = ctx.drawImage.bind(ctx);

    function drawFlatShadowOval(cx, cy, rx, ry) {
      const savedFill = ctx.fillStyle;
      const ox = virtualOffX || 0;
      const oy = virtualOffY || 2.5;
      const pad = Math.min(6, virtualBlur * 0.3);

      ctx.fillStyle = PERF_CONFIG.flatShadowColor;
      origBeginPath();
      origEllipse(
        cx + ox,
        cy + oy,
        Math.max(4, rx + pad),
        Math.max(3, ry + pad * 0.65),
        0,
        0,
        Math.PI * 2
      );
      origFill();
      ctx.fillStyle = savedFill;
    }

    // Nhận diện đúng chuỗi lệnh mở đầu render() của building.js để tạm tắt drawTownGround()
    ctx.setTransform = function (a, b, c, d, e, f) {
      perfState.suppressGroundPass = false;
      perfState.frameStage = 1;
      virtualBlur = 0;
      resetShadowRecord();

      const res = origSetTransform(a, b, c, d, e, f);
      applyCrispContextSettings(ctx);
      return res;
    };

    ctx.fillRect = function (x, y, w, h) {
      if (perfState.suppressGroundPass) return;
      if (perfState.frameStage === 1 && x === 0 && y === 0) {
        perfState.frameStage = 2;
      }
      if (virtualBlur > 0) {
        drawFlatShadowOval(x + w * 0.5, y + h * 0.5, Math.abs(w) * 0.5, Math.abs(h) * 0.45);
      }
      return origFillRect(x, y, w, h);
    };

    ctx.strokeRect = function (x, y, w, h) {
      if (perfState.suppressGroundPass) return;
      return origStrokeRect(x, y, w, h);
    };

    ctx.translate = function (x, y) {
      if (perfState.frameStage === 2) {
        perfState.frameStage = 3;
      } else if (perfState.frameStage === 4) {
        perfState.frameStage = 5;
        if (perfState.enabled) {
          ensureStaticMapCache();
          if (perfState.cacheReady) {
            perfState.suppressGroundPass = true;
          }
        }
      }
      return origTranslate(x, y);
    };

    ctx.scale = function (x, y) {
      if (perfState.frameStage === 3) {
        perfState.frameStage = 4;
      }
      return origScale(x, y);
    };

    ctx.beginPath = function () {
      if (perfState.suppressGroundPass) return;
      if (virtualBlur > 0) {
        recordedOps = [];
        recordedBounds = null;
      } else {
        resetShadowRecord();
      }
      return origBeginPath();
    };

    ctx.closePath = function () {
      if (perfState.suppressGroundPass) return;
      return origClosePath();
    };

    ctx.moveTo = function (x, y) {
      if (perfState.suppressGroundPass) return;
      if (recordedOps) resetShadowRecord(); // Path phức tạp: không ghi đè path gốc
      return origMoveTo(x, y);
    };

    ctx.lineTo = function (x, y) {
      if (perfState.suppressGroundPass) return;
      if (recordedOps) resetShadowRecord();
      return origLineTo(x, y);
    };

    ctx.bezierCurveTo = function (cp1x, cp1y, cp2x, cp2y, x, y) {
      if (perfState.suppressGroundPass) return;
      if (recordedOps) resetShadowRecord();
      return origBezier(cp1x, cp1y, cp2x, cp2y, x, y);
    };

    ctx.quadraticCurveTo = function (cpx, cpy, x, y) {
      if (perfState.suppressGroundPass) return;
      if (recordedOps) resetShadowRecord();
      return origQuad(cpx, cpy, x, y);
    };

    ctx.arc = function (x, y, r, s, e, ccw) {
      if (perfState.suppressGroundPass) return;
      if (recordedOps) {
        recordedOps.push(['arc', x, y, r, s, e, ccw]);
        expandBounds(x - r, y - r, x + r, y + r);
      }
      return origArc(x, y, r, s, e, ccw);
    };

    ctx.ellipse = function (x, y, rx, ry, rot, s, e, ccw) {
      if (perfState.suppressGroundPass) return;
      if (recordedOps) {
        recordedOps.push(['ellipse', x, y, rx, ry, rot, s, e, ccw]);
        expandBounds(x - rx, y - ry, x + rx, y + ry);
      }
      return origEllipse(x, y, rx, ry, rot, s, e, ccw);
    };

    ctx.rect = function (x, y, w, h) {
      if (perfState.suppressGroundPass) return;
      if (recordedOps) {
        recordedOps.push(['rect', x, y, w, h]);
        expandBounds(x, y, x + w, y + h);
      }
      return origRect(x, y, w, h);
    };

    if (origRoundRect) {
      ctx.roundRect = function (x, y, w, h, radii) {
        if (perfState.suppressGroundPass) return;
        if (recordedOps) {
          recordedOps.push(['roundRect', x, y, w, h, radii]);
          expandBounds(x, y, x + w, y + h);
        }
        return origRoundRect(x, y, w, h, radii);
      };
    }

    ctx.fill = function (...args) {
      if (perfState.suppressGroundPass) return;
      if (virtualBlur > 0 && recordedOps && recordedOps.length > 0 && recordedBounds) {
        const ops = recordedOps;
        const b = recordedBounds;
        resetShadowRecord();

        // 1. Vẽ bóng oval bán trong suốt rgba(58, 46, 40, 0.16) ở dưới trước
        const cx = (b.minX + b.maxX) * 0.5;
        const cy = (b.minY + b.maxY) * 0.5;
        const rx = (b.maxX - b.minX) * 0.5;
        const ry = (b.maxY - b.minY) * 0.5;
        drawFlatShadowOval(cx, cy, rx, ry);

        // 2. Dựng lại path gốc và tô đè lên sắc nét
        origBeginPath();
        for (let i = 0; i < ops.length; i += 1) {
          const op = ops[i];
          if (op[0] === 'roundRect' && origRoundRect) origRoundRect(op[1], op[2], op[3], op[4], op[5]);
          else if (op[0] === 'rect') origRect(op[1], op[2], op[3], op[4]);
          else if (op[0] === 'arc') origArc(op[1], op[2], op[3], op[4], op[5], op[6]);
          else if (op[0] === 'ellipse') origEllipse(op[1], op[2], op[3], op[4], op[5], op[6], op[7], op[8]);
        }
        return origFill(...args);
      }
      return origFill(...args);
    };

    ctx.stroke = function (...args) {
      if (perfState.suppressGroundPass) return;
      return origStroke(...args);
    };

    ctx.fillText = function (text, x, y, maxW) {
      if (perfState.suppressGroundPass) return;
      if (virtualBlur > 0) {
        const prevFill = ctx.fillStyle;
        ctx.fillStyle = PERF_CONFIG.flatShadowColor;
        if (maxW !== undefined) origFillText(text, x + (virtualOffX || 0), y + (virtualOffY || 1.5), maxW);
        else origFillText(text, x + (virtualOffX || 0), y + (virtualOffY || 1.5));
        ctx.fillStyle = prevFill;
      }
      return maxW !== undefined ? origFillText(text, x, y, maxW) : origFillText(text, x, y);
    };

    ctx.strokeText = function (text, x, y, maxW) {
      if (perfState.suppressGroundPass) return;
      return maxW !== undefined ? origStrokeText(text, x, y, maxW) : origStrokeText(text, x, y);
    };

    ctx.drawImage = function (...args) {
      if (perfState.suppressGroundPass) return;
      return origDrawImage(...args);
    };
  }

  // Bắt chắc chắn mọi lần lấy context 2d của #gameCanvas (kể cả trước/sau DOMContentLoaded)
  const origGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function patchedGetContext(type, options) {
    const context = origGetContext.call(this, type, options);
    if (type === '2d' && this && this.id === 'gameCanvas') {
      perfState.canvas = this;
      patchCanvasContext(context);
    }
    return context;
  };

  // ==========================================================================
  // 6. VIEWPORT CULLING & TÍCH HỢP VÀO TownEngine.registerDrawables
  // ==========================================================================
  function hookTownEnginePipeline() {
    const engine = global.TownEngine;
    if (!engine || typeof engine.registerDrawables !== 'function' || engine.__perfHooked) return false;
    engine.__perfHooked = true;

    const externalCollectors = [];
    const origRegisterDrawables = engine.registerDrawables.bind(engine);

    // Chặn các plugin đăng ký sau (như highrise-render.js, upgrades.js, residents.js...)
    // để master collector của PerfBoost luôn chạy sau cùng trước khi drawables.sort()
    engine.registerDrawables = function wrappedRegisterDrawables(fn) {
      if (typeof fn === 'function' && !externalCollectors.includes(fn)) {
        externalCollectors.push(fn);
      }
    };

    origRegisterDrawables(function masterPerfCollector(drawables, lightPhase, ctx) {
      // Kết thúc giai đoạn bỏ qua drawTownGround() gốc
      perfState.suppressGroundPass = false;
      perfState.frameStage = 6;

      // Chạy toàn bộ collector của các module mở rộng (highrise-render.js, upgrades.js, ...)
      for (let i = 0; i < externalCollectors.length; i += 1) {
        try {
          externalCollectors[i](drawables, lightPhase, ctx);
        } catch (err) {
          console.error('[PerfBoost] Lỗi plugin collector:', err);
        }
      }

      if (!perfState.enabled) return;

      // 1. Chèn tấm nền tĩnh Offscreen Cache vẽ đầu tiên (chỉ 1 lệnh drawImage)
      ensureStaticMapCache();
      if (perfState.cacheReady) {
        drawables.push({
          sortKey: -9999,
          draw: (c) => drawStaticMapSlice(c, lightPhase),
        });
      }

      // 2. Viewport Culling theo khung nhìn camera hiện tại
      const cam = engine.camera;
      const halfH = (global.BUILDING_CONFIG?.iso?.tileH || 46) * 0.5;
      if (!cam || !cam.zoom) return;

      const visHalfH = (perfState.viewH * 0.5) / cam.zoom;
      const viewMinY = cam.y - visHalfH;
      const viewMaxY = cam.y + visHalfH;

      let culled = 0;
      let writeIdx = 0;
      const total = drawables.length;

      for (let i = 0; i < total; i += 1) {
        const item = drawables[i];
        if (!item) continue;

        // Bỏ qua lớp vẽ nền đất lặp lại của highrise-render.js (sortKey === -40) vì đã gộp vào staticMapCache
        if (perfState.cacheReady && item.sortKey === -40) {
          culled += 1;
          continue;
        }

        // Culling theo trục dọc Isometric: worldY = sortKey * HALF_TH
        const sk = item.sortKey;
        if (Number.isFinite(sk) && sk > -10 && sk < 110) {
          const approxWorldY = sk * halfH;
          const bottomMargin = sk < 34 ? PERF_CONFIG.cullMarginBottomOldTown : PERF_CONFIG.cullMarginBottomHighrise;
          if (approxWorldY < viewMinY - PERF_CONFIG.cullMarginTop || approxWorldY > viewMaxY + bottomMargin) {
            culled += 1;
            continue;
          }
        }

        drawables[writeIdx++] = item;
      }

      drawables.length = writeIdx;
      perfState.stats.culledDrawables = culled;
      perfState.stats.drawnDrawables = writeIdx;
    });

    return true;
  }

  // Theo dõi nhẹ click mặt đất để hiển thị gợn sóng khi drawTownGround gốc được bỏ qua
  function bindPassiveClickRipple() {
    const canvas = perfState.canvas || document.getElementById('gameCanvas');
    if (!canvas || canvas.__perfRippleBound) return;
    canvas.__perfRippleBound = true;

    let downX = 0;
    let downY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    }, { passive: true });

    canvas.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;
      const engine = global.TownEngine;
      if (!engine || engine.getFocusedHouseId?.()) return;

      const w = engine.screenToWorld(e.clientX, e.clientY);
      const iso = engine.worldToIso(w.x, w.y);
      const cfg = global.BUILDING_CONFIG;
      if (!cfg) return;
      if (iso.gx < 0 || iso.gx > cfg.iso.mapCols || iso.gy < 0 || iso.gy > cfg.iso.mapRows) return;

      perfState.clickRipples.push({ gx: iso.gx, gy: iso.gy, life: 0.55, maxLife: 0.55 });
      if (perfState.clickRipples.length > 6) perfState.clickRipples.shift();
    }, { passive: true });
  }

  // ==========================================================================
  // 7. GIỚI HẠN TẦN SUẤT CẬP NHẬT DOM TRÊN THANH HUD (DIFF + THROTTLE)
  // ==========================================================================
  const HUD_SELECTORS = [
    '#townMiniBadge',
    '#coinCount', '#coins', '#hudCoins', '#coinDisplay', '#goldCount', '[data-hud="coins"]',
    '#clock', '#gameClock', '#timeDisplay', '#hudClock', '#townClock', '[data-hud="clock"]',
    '#levelDisplay', '#hudLevel', '#townLevel', '#buildingLevel', '[data-hud="level"]',
    '#vocabCount', '#srsCount', '#hudVocab', '[data-hud="vocab"]',
    '.hud-coin', '.hud-coins', '.hud-clock', '.hud-time', '.hud-stat', '.coin-value', '.clock-value',
  ];

  const textContentDesc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  const innerHTMLDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');

  function patchHudElement(el) {
    if (!el || el.__perfHudPatched) return;
    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return;
    el.__perfHudPatched = true;

    let lastText = textContentDesc?.get ? textContentDesc.get.call(el) : '';
    let lastHtml = innerHTMLDesc?.get ? innerHTMLDesc.get.call(el) : '';
    let lastWriteAt = 0;
    let pendingTimer = null;
    let pendingKind = null;
    let pendingValue = '';

    function flushPending() {
      pendingTimer = null;
      if (!pendingKind) return;
      const kind = pendingKind;
      const val = pendingValue;
      pendingKind = null;
      lastWriteAt = performance.now();

      if (kind === 'text' && textContentDesc?.set) {
        lastText = val;
        textContentDesc.set.call(el, val);
        perfState.stats.domWritesApplied += 1;
      } else if (kind === 'html' && innerHTMLDesc?.set) {
        lastHtml = val;
        innerHTMLDesc.set.call(el, val);
        perfState.stats.domWritesApplied += 1;
      }
    }

    if (textContentDesc?.get && textContentDesc?.set) {
      Object.defineProperty(el, 'textContent', {
        configurable: true,
        get() {
          return pendingKind === 'text' ? pendingValue : textContentDesc.get.call(el);
        },
        set(val) {
          const str = val === null || val === undefined ? '' : String(val);
          if (str === lastText && pendingKind !== 'html') {
            perfState.stats.domWritesSkipped += 1;
            return;
          }
          const now = performance.now();
          const wait = PERF_CONFIG.hudMinIntervalMs - (now - lastWriteAt);
          if (wait > 0) {
            pendingKind = 'text';
            pendingValue = str;
            lastText = str;
            if (!pendingTimer) pendingTimer = global.setTimeout(flushPending, wait);
            perfState.stats.domWritesSkipped += 1;
            return;
          }
          if (pendingTimer) {
            global.clearTimeout(pendingTimer);
            pendingTimer = null;
            pendingKind = null;
          }
          lastText = str;
          lastWriteAt = now;
          textContentDesc.set.call(el, str);
          perfState.stats.domWritesApplied += 1;
        },
      });
    }

    if (innerHTMLDesc?.get && innerHTMLDesc?.set) {
      Object.defineProperty(el, 'innerHTML', {
        configurable: true,
        get() {
          return pendingKind === 'html' ? pendingValue : innerHTMLDesc.get.call(el);
        },
        set(val) {
          const str = val === null || val === undefined ? '' : String(val);
          if (str === lastHtml && pendingKind !== 'text') {
            perfState.stats.domWritesSkipped += 1;
            return;
          }
          const now = performance.now();
          const wait = PERF_CONFIG.hudMinIntervalMs - (now - lastWriteAt);
          if (wait > 0) {
            pendingKind = 'html';
            pendingValue = str;
            lastHtml = str;
            if (!pendingTimer) pendingTimer = global.setTimeout(flushPending, wait);
            perfState.stats.domWritesSkipped += 1;
            return;
          }
          if (pendingTimer) {
            global.clearTimeout(pendingTimer);
            pendingTimer = null;
            pendingKind = null;
          }
          lastHtml = str;
          lastWriteAt = now;
          innerHTMLDesc.set.call(el, str);
          perfState.stats.domWritesApplied += 1;
        },
      });
    }
  }

  function scanAndPatchHudElements() {
    try {
      const nodes = document.querySelectorAll(HUD_SELECTORS.join(','));
      for (let i = 0; i < nodes.length; i += 1) {
        patchHudElement(nodes[i]);
      }
    } catch {
      /* Bỏ qua nếu selector không hợp lệ */
    }
  }

  // ==========================================================================
  // 8. KHỞI TẠO & ĐỒNG BỘ AN TOÀN
  // ==========================================================================
  function initPerfBoost() {
    hookTownEnginePipeline();

    const canvas = document.getElementById('gameCanvas');
    if (canvas) {
      perfState.canvas = canvas;
      const existingCtx = origGetContext.call(canvas, '2d');
      if (existingCtx) {
        patchCanvasContext(existingCtx);
      }
      syncCanvasRetinaSize();
      bindPassiveClickRipple();
    }

    scanAndPatchHudElements();
    watchDprChanges();

    // Quét lại HUD sau khi các script khác (highrise-render.js, residents.js, upgrades.js) gắn xong
    global.setTimeout(() => {
      syncCanvasRetinaSize();
      scanAndPatchHudElements();
      perfState.cacheSignature = '';
    }, 350);

    global.setTimeout(() => {
      scanAndPatchHudElements();
      perfState.cacheSignature = '';
    }, 1400);

    // Chạy sau resizeCanvas() của building.js để đảm bảo kích thước Retina & smoothing luôn chuẩn
    let resizeRaf = null;
    global.addEventListener('resize', () => {
      if (resizeRaf) global.cancelAnimationFrame(resizeRaf);
      resizeRaf = global.requestAnimationFrame(() => {
        resizeRaf = null;
        syncCanvasRetinaSize();
      });
    }, { passive: true });
  }

  // Hook ngay lập tức vào TownEngine (đã có sẵn do đặt ngay sau building.js)
  hookTownEnginePipeline();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPerfBoost);
  } else {
    initPerfBoost();
  }

  // ==========================================================================
  // 9. XUẤT API TOÀN CỤC: window.PerfBoost
  // ==========================================================================
  global.PerfBoost = {
    version: '1.0.0',
    isEnabled: () => perfState.enabled,
    setEnabled(flag) {
      perfState.enabled = Boolean(flag);
      if (!perfState.enabled) {
        perfState.suppressGroundPass = false;
      }
    },
    invalidateMapCache() {
      perfState.cacheSignature = '';
      ensureStaticMapCache();
    },
    refreshRetina() {
      syncCanvasRetinaSize();
      perfState.cacheSignature = '';
    },
    getStaticMapCache() {
      return perfState.staticMapCache;
    },
    getStats() {
      return {
        ...perfState.stats,
        dpr: perfState.dpr,
        cacheReady: perfState.cacheReady,
        cacheRebuilds: perfState.cacheRebuilds,
        cacheSize: perfState.staticMapCache
          ? `${perfState.staticMapCache.width}x${perfState.staticMapCache.height}`
          : '0x0',
      };
    },
  };
})(window);