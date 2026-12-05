/**
 * ============================================================================
 * COZY APARTMENT — GIAO DIỆN TƯƠNG TÁC CHUNG CƯ CAO TẦNG (highrise-ui.js)
 * ============================================================================
 * Module giao diện độc lập phong cách Cozy Pastel / Happy Citizens
 * (nền kem #FFFDF9, viền nâu #523B31, bo góc mềm, dịu mắt).
 *
 * Tính năng chính:
 *  1. Cận cảnh Tòa nhà & Chọn Tầng nhanh:
 *     - Click tòa nhà cao tầng trên bản đồ (hoặc bấm "Xem" từ city-directory.js)
 *       để camera trượt + zoom mượt về tòa nhà.
 *     - Dãy nút chọn tầng nhỏ gọn (T6..T0), danh sách căn hộ từng tầng (P.101, P.102...)
 *       kèm nút "Xây thêm tầng mới" khi đủ điều kiện & thông tin Sảnh trệt T0.
 *  2. Bảng Nâng Cấp Nội Thất Cố Định (chia khu vực phòng):
 *     - Thẻ quản lý căn hộ gọn gàng: Tên căn hộ, Quy mô (Đơn / Đôi / Sang trọng),
 *       Cư dân đang ở, Tổng tiền thuê/giờ (nhảy số), Thanh tiến trình tiện nghi (D/C/B/A).
 *     - Lọc phòng cho căn hộ sang trọng Ritzy/Beverly:
 *       Tất cả | Phòng ngủ | Phòng khách | Bếp | WC.
 *     - Chọn món nội thất -> Hiện mũi tên vàng nhỏ nhún nhảy chỉ đúng vị trí trên Canvas.
 *     - Nâng cấp Lv.1 / Lv.2 / Lv.3 -> Trừ Xu + mở 1 câu ôn tập từ vựng đến hạn (srs.js).
 *       Giải đúng -> Biến hình ngay lập tức, bung sao lấp lánh trên Canvas & tăng tiền thuê/giờ.
 *  3. Đồng bộ tự động 3 tòa nhà cao tầng vào tab "Tòa nhà dân cư" của city-directory.js.
 *
 * API toàn cục: window.HighriseUI
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH KHU VỰC PHÒNG, BẢNG MÀU & TRẠNG THÁI GIAO DIỆN
  // ==========================================================================
  const UNIT_SCALE_LABELS = {
    single_studio: { label: 'Đơn', badgeBg: '#E6F2E2', badgeInk: '#355E2E' },
    couple_apartment: { label: 'Đôi', badgeBg: '#FDE8EC', badgeInk: '#7E3D4B' },
    ritzy_luxury: { label: 'Sang trọng', badgeBg: '#FCEBC7', badgeInk: '#7B541D' },
  };

  const ZONE_FILTER_PRESETS = {
    ritzy_luxury: [
      { id: 'all', label: 'Tất cả' },
      { id: 'master_bedroom', label: 'Phòng ngủ' },
      { id: 'living_room', label: 'Phòng khách' },
      { id: 'kitchen_dining', label: 'Bếp' },
      { id: 'private_bathroom', label: 'WC' },
    ],
    couple_apartment: [
      { id: 'all', label: 'Tất cả' },
      { id: 'bedroom', label: 'Phòng ngủ' },
      { id: 'kitchen_living', label: 'Bếp – Khách' },
    ],
    single_studio: [],
  };

  const SAMPLE_RECRUIT_POOL = {
    D: [
      { name: 'Minh An', job: 'Sinh viên thiết kế', avatarKey: 'res_01' },
      { name: 'Gia Hân', job: 'Thực tập sinh Marketing', avatarKey: 'res_02' },
      { name: 'Tuấn Kiệt', job: 'Barista bán thời gian', avatarKey: 'res_03' },
    ],
    C: [
      { name: 'Khánh Linh', job: 'Nhân viên kế toán', avatarKey: 'res_04' },
      { name: 'Hoàng Nam', job: 'Lập trình viên Junior', avatarKey: 'res_05' },
      { name: 'Thảo Vy', job: 'Biên tập viên nội dung', avatarKey: 'res_06' },
    ],
    B: [
      { name: 'Phương Nghi', job: 'Kiến trúc sư nội thất', avatarKey: 'res_07' },
      { name: 'Đức Anh', job: 'Product Designer', avatarKey: 'res_08' },
      { name: 'Bảo Trâm', job: 'Chuyên viên phân tích', avatarKey: 'res_09' },
    ],
    A: [
      { name: 'Quốc Bảo', job: 'Giám đốc sáng tạo', avatarKey: 'res_10' },
      { name: 'Ngọc Diệp', job: 'Nhà đầu tư công nghệ', avatarKey: 'res_11' },
      { name: 'Hải Đăng', job: 'Kiến trúc sư trưởng', avatarKey: 'res_12' },
    ],
  };

  const uiState = {
    open: false,
    buildingId: null,
    floor: 1, // 0 = T0 Sảnh trệt, 1..6 = Tầng căn hộ
    unitId: null,
    zoneFilter: 'all',
    selectedSlotId: null,
    justUpgradedSlotId: null,
    rentJumpUntil: 0,
    lastRentDelta: 0,
    pendingPayment: null, // { cost, buildingId, unitId, slotId, slotName, nextLevel }
  };

  // Hiệu ứng Canvas (mũi tên vàng nhún nhảy + sao lấp lánh + chữ nhảy tiền thuê)
  const fxState = {
    rafId: null,
    particles: [],
    floatingTexts: [],
    pulseRing: null,
    lastFrameTime: 0,
  };

  let activeCamAnimId = null;
  let floorRailEl = null;
  let unitCardEl = null;
  let overlayCanvas = null;
  let overlayCtx = null;

  // ==========================================================================
  // 2. TIỆN ÍCH CHUNG & TRUY CẬP DỮ LIỆU AN TOÀN
  // ==========================================================================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatNumber(n) {
    return Math.round(Number(n) || 0).toLocaleString('vi-VN');
  }

  function getCore() {
    return global.HighriseCore || null;
  }

  function getPlayerCoins() {
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      return Number(global.CozyBridge.getState().coins) || 0;
    }
    const core = getCore();
    if (core && typeof core.getSummary === 'function') {
      try {
        const raw = localStorage.getItem(core.STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Number.isFinite(parsed.fallbackCoins)) return parsed.fallbackCoins;
        }
      } catch {
        /* bỏ qua */
      }
    }
    return 0;
  }

  function adjustPlayerCoins(delta, reason = '') {
    const amt = Math.round(Number(delta) || 0);
    if (amt === 0) return;
    if (global.CozyBridge && typeof global.CozyBridge.addCoins === 'function') {
      global.CozyBridge.addCoins(amt, reason);
    }
  }

  function toast(msg, tone = '') {
    if (global.CozyBridge && typeof global.CozyBridge.toast === 'function') {
      global.CozyBridge.toast(msg, tone);
    }
  }

  function getGameCanvas() {
    return (
      document.getElementById('gameCanvas') ||
      document.querySelector('canvas[data-role="game"]') ||
      Array.from(document.querySelectorAll('canvas')).find((c) => c.id !== 'highriseUiOverlayCanvas') ||
      null
    );
  }

  function getDueVocabCount() {
    if (global.SRS && typeof global.SRS.getDueWords === 'function') {
      return global.SRS.getDueWords().length;
    }
    return 0;
  }

  // ==========================================================================
  // 3. TỌA ĐỘ THẾ GIỚI <-> MÀN HÌNH & HIT-TEST TÒA NHÀ CAO TẦNG
  // ==========================================================================
  function getCameraObject() {
    const te = global.TownEngine;
    if (!te) return null;
    return te.camera || te.state?.camera || null;
  }

  function worldToScreen(wx, wy) {
    const canvas = getGameCanvas();
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();

    // Ưu tiên hàm chuyển đổi có sẵn từ HighriseRender hoặc TownEngine
    const hr = global.HighriseRender;
    if (hr && typeof hr.worldToScreen === 'function') {
      const p = hr.worldToScreen(wx, wy);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
        return { x: rect.left + p.x, y: rect.top + p.y, zoom: getCameraObject()?.zoom || 1 };
      }
    }

    const te = global.TownEngine;
    if (te && typeof te.worldToScreen === 'function') {
      const p = te.worldToScreen(wx, wy);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
        return { x: rect.left + p.x, y: rect.top + p.y, zoom: getCameraObject()?.zoom || 1 };
      }
    }

    const cam = getCameraObject();
    const cx = Number.isFinite(cam?.x) ? cam.x : 0;
    const cy = Number.isFinite(cam?.y) ? cam.y : 0;
    const zoom = Number.isFinite(cam?.zoom) && cam.zoom > 0 ? cam.zoom : 1;

    return {
      x: rect.left + rect.width * 0.5 + (wx - cx) * zoom,
      y: rect.top + rect.height * 0.5 + (wy - cy) * zoom,
      zoom,
    };
  }

  function screenToWorld(clientX, clientY) {
    const canvas = getGameCanvas();
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;

    const hr = global.HighriseRender;
    if (hr && typeof hr.screenToWorld === 'function') {
      const p = hr.screenToWorld(sx, sy);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }

    const te = global.TownEngine;
    if (te && typeof te.screenToWorld === 'function') {
      const p = te.screenToWorld(sx, sy);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }

    const cam = getCameraObject();
    const cx = Number.isFinite(cam?.x) ? cam.x : 0;
    const cy = Number.isFinite(cam?.y) ? cam.y : 0;
    const zoom = Number.isFinite(cam?.zoom) && cam.zoom > 0 ? cam.zoom : 1;

    return {
      x: cx + (sx - rect.width * 0.5) / zoom,
      y: cy + (sy - rect.height * 0.5) / zoom,
    };
  }

  /**
   * Tính khung hình học (world space) cho tòa nhà, tầng, căn hộ và món nội thất.
   * Tự động ưu tiên dữ liệu trực tiếp từ window.HighriseRender nếu có.
   */
  function getBuildingWorldRect(building) {
    if (!building) return null;

    const hr = global.HighriseRender;
    if (hr) {
      const getter = hr.getBuildingBounds || hr.getBuildingRect;
      if (typeof getter === 'function') {
        try {
          const b = getter.call(hr, building.id);
          if (b && Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.w || b.width)) {
            return {
              x: b.x,
              y: b.y,
              w: b.w ?? b.width,
              h: b.h ?? b.height,
              lobbyH: b.lobbyH || 66,
              floorH: b.floorH || 68,
            };
          }
        } catch {
          /* Fallback hình học chuẩn */
        }
      }
    }

    const plot = building.plot || {};
    const pos = plot.worldPos || { x: 1180, y: 420 };
    const w = Math.max(190, Number(plot.footprint?.width) || 240);
    const lobbyH = 66;
    const floorH = building.unitType === 'ritzy_luxury' ? 74 : 66;
    const resFloors = Math.max(1, (building.currentTotalFloors || 3) - 1);
    const totalH = lobbyH + resFloors * floorH + 22;
    const baseY = pos.y + (Number(plot.footprint?.depth) || 140) * 0.35;

    return {
      x: pos.x - w * 0.5,
      y: baseY - totalH,
      w,
      h: totalH,
      baseY,
      lobbyH,
      floorH,
    };
  }

  function getFloorWorldCenter(building, floorNum) {
    const rect = getBuildingWorldRect(building);
    if (!rect) return null;
    const baseY = rect.baseY ?? rect.y + rect.h;
    const f = Math.max(0, Number(floorNum) || 0);
    const centerX = rect.x + rect.w * 0.5;
    if (f === 0) {
      return { x: centerX, y: baseY - rect.lobbyH * 0.5 };
    }
    const floorBottom = baseY - rect.lobbyH - (f - 1) * rect.floorH;
    return { x: centerX, y: floorBottom - rect.floorH * 0.5 };
  }

  function getUnitWorldRect(building, unit) {
    if (!building || !unit) return null;

    const hr = global.HighriseRender;
    if (hr) {
      const getter = hr.getUnitBounds || hr.getUnitRect;
      if (typeof getter === 'function') {
        try {
          const r = getter.call(hr, building.id, unit.unitId || unit.id);
          if (r && Number.isFinite(r.x) && Number.isFinite(r.y)) {
            return {
              x: r.x,
              y: r.y,
              w: r.w ?? r.width ?? 120,
              h: r.h ?? r.height ?? 64,
            };
          }
        } catch {
          /* Fallback */
        }
      }
    }

    const bRect = getBuildingWorldRect(building);
    if (!bRect) return null;

    const floorUnits = (building.units || []).filter((u) => u.floor === unit.floor);
    const count = Math.max(1, floorUnits.length);
    const idx = Math.max(
      0,
      floorUnits.findIndex((u) => u.unitId === unit.unitId || u.roomCode === unit.roomCode)
    );

    const wallPad = 14;
    const shaftWidth = count > 1 ? 26 : 0;
    const usableW = bRect.w - wallPad * 2 - shaftWidth;
    const unitW = usableW / count;
    const baseY = bRect.baseY ?? bRect.y + bRect.h;
    const floorBottom = baseY - bRect.lobbyH - (Math.max(1, unit.floor) - 1) * bRect.floorH;

    let ux = bRect.x + wallPad + idx * unitW;
    if (count > 1 && idx >= 1) ux += shaftWidth;

    return {
      x: ux,
      y: floorBottom - bRect.floorH + 6,
      w: unitW,
      h: bRect.floorH - 10,
    };
  }

  function getSlotWorldPosition(building, unit, slotId) {
    if (!building || !unit || !slotId) return null;

    const hr = global.HighriseRender;
    if (hr) {
      const fn = hr.getSlotWorldPos || hr.getFurnitureWorldPos;
      if (typeof fn === 'function') {
        try {
          const p = fn.call(hr, building.id, unit.unitId || unit.id, slotId);
          if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
        } catch {
          /* Fallback */
        }
      }
    }

    const uRect = getUnitWorldRect(building, unit);
    if (!uRect) return null;
    const slot = (unit.slots || []).find((s) => s.id === slotId);
    const ax = Number.isFinite(slot?.anchor?.x) ? slot.anchor.x : 0.5;
    const ay = Number.isFinite(slot?.anchor?.y) ? slot.anchor.y : 0.55;

    return {
      x: uRect.x + uRect.w * ax,
      y: uRect.y + uRect.h * ay,
      unitRect: uRect,
    };
  }

  function hitTestHighriseAtClient(clientX, clientY) {
    const core = getCore();
    if (!core) return null;
    const world = screenToWorld(clientX, clientY);
    if (!world) return null;

    // Ưu tiên hit-test từ HighriseRender nếu module vẽ có cung cấp
    const hr = global.HighriseRender;
    if (hr && typeof hr.hitTest === 'function') {
      try {
        const res = hr.hitTest(world.x, world.y);
        if (res && res.buildingId) return res;
      } catch {
        /* Fallback */
      }
    }

    const buildings = core.getAllBuildings();
    // Duyệt ngược để ưu tiên tòa phía trước
    for (let i = buildings.length - 1; i >= 0; i -= 1) {
      const b = buildings[i];
      const rect = getBuildingWorldRect(b);
      if (!rect) continue;

      const pad = 16;
      if (
        world.x >= rect.x - pad &&
        world.x <= rect.x + rect.w + pad &&
        world.y >= rect.y - pad &&
        world.y <= rect.y + rect.h + pad
      ) {
        // Xác định chính xác tầng & căn hộ nếu người chơi click thẳng vào phòng
        let hitFloor = null;
        let hitUnitId = null;

        const baseY = rect.baseY ?? rect.y + rect.h;
        if (world.y >= baseY - rect.lobbyH) {
          hitFloor = 0;
        } else {
          for (const unit of b.units || []) {
            const uRect = getUnitWorldRect(b, unit);
            if (
              uRect &&
              world.x >= uRect.x &&
              world.x <= uRect.x + uRect.w &&
              world.y >= uRect.y &&
              world.y <= uRect.y + uRect.h
            ) {
              hitFloor = unit.floor;
              hitUnitId = unit.unitId;
              break;
            }
          }
          if (hitFloor === null) {
            const relFromLobby = baseY - rect.lobbyH - world.y;
            const estFloor = Math.max(
              1,
              Math.min(b.residentialFloors, Math.floor(relFromLobby / rect.floorH) + 1)
            );
            hitFloor = estFloor;
          }
        }

        return {
          buildingId: b.id,
          floor: hitFloor,
          unitId: hitUnitId,
        };
      }
    }

    return null;
  }

  // ==========================================================================
  // 4. ĐIỀU KHIỂN CAMERA TRƯỢT & ZOOM MƯỢT (GIỮ NGUYÊN PHÍM MŨI TÊN & ZOOM)
  // ==========================================================================
  function cancelCameraFlight() {
    if (activeCamAnimId !== null) {
      cancelAnimationFrame(activeCamAnimId);
      activeCamAnimId = null;
    }
  }

  function flyCameraSmooth(targetX, targetY, targetZoom = 1.48, duration = 560) {
    cancelCameraFlight();

    const te = global.TownEngine;
    const cam = getCameraObject();

    if (cam && typeof cam === 'object') {
      const minZ = Number.isFinite(cam.minZoom) ? cam.minZoom : 0.55;
      const maxZ = Number.isFinite(cam.maxZoom) ? cam.maxZoom : 2.35;
      const clampedZoom = Math.max(minZ, Math.min(maxZ, targetZoom));

      const startX = Number.isFinite(cam.x) ? cam.x : targetX;
      const startY = Number.isFinite(cam.y) ? cam.y : targetY;
      const startZoom = Number.isFinite(cam.zoom) ? cam.zoom : 1;

      if ('followLandlord' in cam) cam.followLandlord = false;
      if ('follow' in cam) cam.follow = null;
      if ('locked' in cam) cam.locked = false;

      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        const ease = 1 - Math.pow(1 - p, 3);

        const nx = startX + (targetX - startX) * ease;
        const ny = startY + (targetY - startY) * ease;
        const nz = startZoom + (clampedZoom - startZoom) * ease;

        cam.x = nx;
        cam.y = ny;
        cam.zoom = nz;
        if ('targetX' in cam) cam.targetX = nx;
        if ('targetY' in cam) cam.targetY = ny;
        if ('targetZoom' in cam) cam.targetZoom = nz;

        if (typeof te?.requestRender === 'function') te.requestRender();

        if (p < 1) {
          activeCamAnimId = requestAnimationFrame(step);
        } else {
          activeCamAnimId = null;
        }
      };

      activeCamAnimId = requestAnimationFrame(step);
    } else if (te && typeof te.focusOn === 'function') {
      te.focusOn(targetX, targetY, targetZoom);
    } else if (te && typeof te.panTo === 'function') {
      te.panTo(targetX, targetY, targetZoom);
    }

    syncRendererSelection();
  }

  function syncRendererSelection() {
    const hr = global.HighriseRender;
    if (!hr) return;
    try {
      if (typeof hr.setSelection === 'function') {
        hr.setSelection({
          buildingId: uiState.open ? uiState.buildingId : null,
          floor: uiState.open ? uiState.floor : null,
          unitId: uiState.open ? uiState.unitId : null,
          slotId: uiState.open ? uiState.selectedSlotId : null,
        });
      } else {
        if ('selectedBuildingId' in hr) hr.selectedBuildingId = uiState.open ? uiState.buildingId : null;
        if ('selectedFloor' in hr) hr.selectedFloor = uiState.open ? uiState.floor : null;
        if ('selectedUnitId' in hr) hr.selectedUnitId = uiState.open ? uiState.unitId : null;
        if ('highlightedSlotId' in hr) hr.highlightedSlotId = uiState.open ? uiState.selectedSlotId : null;
      }
    } catch {
      /* Bỏ qua nếu chữ ký khác */
    }
  }

  // ==========================================================================
  // 5. LỚP CANVAS PHỦ: MŨI TÊN VÀNG NHÚN NHẢY & HIỆU ỨNG SAO LẤP LÁNH
  // ==========================================================================
  function ensureOverlayCanvas() {
    if (overlayCanvas) return overlayCanvas;
    const c = document.createElement('canvas');
    c.id = 'highriseUiOverlayCanvas';
    c.style.cssText = [
      'position:fixed',
      'inset:0',
      'width:100vw',
      'height:100vh',
      'pointer-events:none',
      'z-index:920',
    ].join(';');
    document.body.appendChild(c);
    overlayCanvas = c;
    overlayCtx = c.getContext('2d');
    resizeOverlayCanvas();
    global.addEventListener('resize', resizeOverlayCanvas);
    return c;
  }

  function resizeOverlayCanvas() {
    if (!overlayCanvas) return;
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    const w = global.innerWidth;
    const h = global.innerHeight;
    if (overlayCanvas.width !== Math.round(w * dpr) || overlayCanvas.height !== Math.round(h * dpr)) {
      overlayCanvas.width = Math.round(w * dpr);
      overlayCanvas.height = Math.round(h * dpr);
    }
    if (overlayCtx) {
      overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function startFxLoop() {
    ensureOverlayCanvas();
    if (fxState.rafId !== null) return;
    fxState.lastFrameTime = performance.now();
    fxState.rafId = requestAnimationFrame(renderFxFrame);
  }

  function triggerUpgradeSparkles(buildingId, unitId, slotId, rentDelta = 0) {
    const core = getCore();
    if (!core) return;
    const building = core.getBuildingSnapshot(buildingId);
    const unit = building?.units.find((u) => u.unitId === unitId);
    const worldPos = getSlotWorldPosition(building, unit, slotId);

    // Phát tia sao trên lớp overlay tại đúng vị trí nội thất
    const colors = ['#FFE169', '#FFF8D6', '#F8B9C7', '#A9D99E', '#F9C784'];
    const cx = worldPos ? worldPos.x : building?.plot?.worldPos?.x || 0;
    const cy = worldPos ? worldPos.y : building?.plot?.worldPos?.y || 0;

    for (let i = 0; i < 22; i += 1) {
      const angle = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.25;
      const speed = 38 + Math.random() * 88;
      fxState.particles.push({
        wx: cx + (Math.random() - 0.5) * 14,
        wy: cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 5 + Math.random() * 7,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 6,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.72 + Math.random() * 0.45,
        kind: i % 3 === 0 ? 'dot' : 'star',
      });
    }

    fxState.pulseRing = {
      wx: cx,
      wy: cy,
      life: 0,
      maxLife: 0.65,
    };

    if (rentDelta > 0) {
      fxState.floatingTexts.push({
        wx: cx,
        wy: cy - 18,
        text: `+${formatNumber(rentDelta)} xu/giờ ✨`,
        life: 0,
        maxLife: 1.45,
      });
    }

    // Báo thêm cho HighriseRender nếu có hiệu ứng nội bộ
    if (global.HighriseRender && typeof global.HighriseRender.spawnSparkle === 'function') {
      try {
        global.HighriseRender.spawnSparkle(buildingId, unitId, slotId);
      } catch {
        /* Bỏ qua */
      }
    }

    startFxLoop();
  }

  function drawFourPointStar(ctx, x, y, r, rot, fillColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.36;
      const a = (i * Math.PI) / 4;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = 1.4;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawBouncingGoldenArrow(ctx, sx, sy, now, labelText) {
    const bob = Math.sin(now * 0.0085) * 6.5;
    const tipY = sy - 14 + bob;
    const scalePulse = 1 + Math.sin(now * 0.0085) * 0.06;

    // Vòng hào quang sáng mềm ngay vị trí món nội thất
    ctx.save();
    const glowR = 16 + Math.sin(now * 0.007) * 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy + 2, glowR, glowR * 0.52, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 214, 76, 0.28)';
    ctx.strokeStyle = '#E8A825';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Mũi tên vàng nhỏ nhún nhảy (cel-shaded viền nâu #523B31)
    ctx.save();
    ctx.translate(sx, tipY);
    ctx.scale(scalePulse, scalePulse);

    // Bóng đổ nhẹ
    ctx.shadowColor = 'rgba(82, 59, 49, 0.32)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;

    ctx.beginPath();
    ctx.moveTo(0, 0);          // Đỉnh mũi tên chỉ xuống món đồ
    ctx.lineTo(-11, -13);
    ctx.lineTo(-4.8, -13);
    ctx.lineTo(-4.8, -26);
    ctx.quadraticCurveTo(-4.8, -29.5, -1.3, -29.5);
    ctx.lineTo(1.3, -29.5);
    ctx.quadraticCurveTo(4.8, -29.5, 4.8, -26);
    ctx.lineTo(4.8, -13);
    ctx.lineTo(11, -13);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, -30, 0, 0);
    grad.addColorStop(0, '#FFF199');
    grad.addColorStop(0.55, '#FFD24C');
    grad.addColorStop(1, '#F2A92C');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.fill();
    ctx.stroke();

    // Điểm sáng nhỏ phía trên thân mũi tên
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.roundRect(-2.4, -26, 2.2, 9, 1.5);
    ctx.fill();
    ctx.restore();

    // Nhãn nhỏ gọn phía trên mũi tên
    if (labelText) {
      ctx.save();
      ctx.font = '800 11.5px "Nunito", system-ui, sans-serif';
      const padX = 9;
      const tw = ctx.measureText(labelText).width;
      const bw = tw + padX * 2;
      const bh = 22;
      const bx = sx - bw * 0.5;
      const by = tipY - 56;

      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#523B31';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, sx, by + bh * 0.5 + 0.5);
      ctx.restore();
    }
  }

  function renderFxFrame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - fxState.lastFrameTime) / 1000));
    fxState.lastFrameTime = now;

    if (!overlayCtx || !overlayCanvas) {
      fxState.rafId = null;
      return;
    }

    const w = global.innerWidth;
    const h = global.innerHeight;
    overlayCtx.clearRect(0, 0, w, h);

    let keepAlive = false;
    const core = getCore();

    // 1. Vẽ viền nhấn nhẹ căn hộ đang chọn + Mũi tên vàng nhún nhảy chỉ đúng món đồ
    if (uiState.open && uiState.buildingId && uiState.unitId && core) {
      const building = core.getBuildingSnapshot(uiState.buildingId);
      const unit = building?.units.find((u) => u.unitId === uiState.unitId);

      if (building && unit) {
        const uRect = getUnitWorldRect(building, unit);
        if (uRect) {
          const tl = worldToScreen(uRect.x, uRect.y);
          const br = worldToScreen(uRect.x + uRect.w, uRect.y + uRect.h);
          if (tl && br) {
            overlayCtx.save();
            overlayCtx.strokeStyle = 'rgba(242, 179, 65, 0.85)';
            overlayCtx.lineWidth = 2.5;
            overlayCtx.setLineDash([6, 4]);
            overlayCtx.beginPath();
            overlayCtx.roundRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y, 8);
            overlayCtx.stroke();
            overlayCtx.setLineDash([]);
            overlayCtx.restore();
            keepAlive = true;
          }
        }

        if (uiState.selectedSlotId) {
          const slot = unit.slots.find((s) => s.id === uiState.selectedSlotId);
          const wPos = getSlotWorldPosition(building, unit, uiState.selectedSlotId);
          if (slot && wPos) {
            const sPos = worldToScreen(wPos.x, wPos.y);
            if (sPos) {
              const clampedX = Math.max(36, Math.min(w - 36, sPos.x));
              const clampedY = Math.max(78, Math.min(h - 90, sPos.y));
              drawBouncingGoldenArrow(overlayCtx, clampedX, clampedY, now, `${slot.icon} ${slot.name}`);
              keepAlive = true;
            }
          }
        }
      }
    }

    // 2. Vòng sóng lấp lánh sau nâng cấp
    if (fxState.pulseRing) {
      fxState.pulseRing.life += dt;
      const t = fxState.pulseRing.life / fxState.pulseRing.maxLife;
      if (t >= 1) {
        fxState.pulseRing = null;
      } else {
        const sp = worldToScreen(fxState.pulseRing.wx, fxState.pulseRing.wy);
        if (sp) {
          overlayCtx.save();
          overlayCtx.globalAlpha = 1 - t;
          overlayCtx.strokeStyle = '#FFD24C';
          overlayCtx.lineWidth = 4 * (1 - t);
          overlayCtx.beginPath();
          overlayCtx.arc(sp.x, sp.y, 12 + t * 54, 0, Math.PI * 2);
          overlayCtx.stroke();
          overlayCtx.restore();
        }
        keepAlive = true;
      }
    }

    // 3. Hạt sao lấp lánh bung ra quanh món nội thất
    if (fxState.particles.length > 0) {
      keepAlive = true;
      for (let i = fxState.particles.length - 1; i >= 0; i -= 1) {
        const pt = fxState.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          fxState.particles.splice(i, 1);
          continue;
        }
        pt.vy += 120 * dt;
        pt.wx += pt.vx * dt;
        pt.wy += pt.vy * dt;
        pt.rot += pt.vrot * dt;

        const sp = worldToScreen(pt.wx, pt.wy);
        if (!sp) continue;

        const alpha = Math.max(0, 1 - Math.pow(pt.life / pt.maxLife, 1.4));
        const r = pt.size * (0.6 + 0.5 * Math.sin((pt.life / pt.maxLife) * Math.PI));

        overlayCtx.save();
        overlayCtx.globalAlpha = alpha;
        if (pt.kind === 'dot') {
          overlayCtx.fillStyle = pt.color;
          overlayCtx.strokeStyle = '#523B31';
          overlayCtx.lineWidth = 1.2;
          overlayCtx.beginPath();
          overlayCtx.arc(sp.x, sp.y, r * 0.55, 0, Math.PI * 2);
          overlayCtx.fill();
          overlayCtx.stroke();
        } else {
          drawFourPointStar(overlayCtx, sp.x, sp.y, r, pt.rot, pt.color);
        }
        overlayCtx.restore();
      }
    }

    // 4. Chữ nổi "+Xu/giờ" bay lên
    if (fxState.floatingTexts.length > 0) {
      keepAlive = true;
      for (let i = fxState.floatingTexts.length - 1; i >= 0; i -= 1) {
        const ft = fxState.floatingTexts[i];
        ft.life += dt;
        if (ft.life >= ft.maxLife) {
          fxState.floatingTexts.splice(i, 1);
          continue;
        }
        ft.wy -= 26 * dt;
        const sp = worldToScreen(ft.wx, ft.wy);
        if (!sp) continue;

        const progress = ft.life / ft.maxLife;
        const alpha = progress < 0.7 ? 1 : (1 - progress) / 0.3;

        overlayCtx.save();
        overlayCtx.globalAlpha = Math.max(0, alpha);
        overlayCtx.font = '800 14px "Nunito", system-ui, sans-serif';
        overlayCtx.textAlign = 'center';
        overlayCtx.textBaseline = 'middle';
        overlayCtx.lineWidth = 4;
        overlayCtx.strokeStyle = '#FFFDF9';
        overlayCtx.strokeText(ft.text, sp.x, sp.y);
        overlayCtx.fillStyle = '#3B7A35';
        overlayCtx.fillText(ft.text, sp.x, sp.y);
        overlayCtx.restore();
      }
    }

    if (keepAlive) {
      fxState.rafId = requestAnimationFrame(renderFxFrame);
    } else {
      fxState.rafId = null;
    }
  }

  // ==========================================================================
  // 6. STICKER CƯ DÂN (DÙNG sprites.js HOẶC FALLBACK CHIBI PASTEL) & SVG TÒA NHÀ
  // ==========================================================================
  const residentAvatarCache = new Map();

  function getResidentAvatarUrl(resident) {
    const key = resident?.avatarKey || resident?.spriteId || resident?.id || resident?.name || 'tenant';
    if (residentAvatarCache.has(key)) return residentAvatarCache.get(key);

    const spriteLib =
      global.Sprites ||
      global.CharacterSprites ||
      global.CozySprites ||
      global.SpriteSystem ||
      global.ResidentSprites ||
      null;

    let srcCanvas = null;
    if (spriteLib) {
      const candidates = [resident?.avatarKey, resident?.spriteId, resident?.id, resident?.name].filter(Boolean);
      for (const cid of candidates) {
        for (const fn of ['getCanvas', 'getSprite', 'getPortrait', 'getAvatar', 'get']) {
          if (typeof spriteLib[fn] === 'function') {
            try {
              const res = spriteLib[fn](cid);
              if (res instanceof HTMLCanvasElement || res instanceof HTMLImageElement) {
                srcCanvas = res;
                break;
              }
              if (res?.canvas instanceof HTMLCanvasElement) {
                srcCanvas = res.canvas;
                break;
              }
            } catch {
              /* thử tiếp */
            }
          }
        }
        if (srcCanvas) break;
      }
    }

    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    if (srcCanvas) {
      const sw = srcCanvas.width || 128;
      const sh = srcCanvas.height || 160;
      const cropH = Math.min(sh, Math.round(sw * 1.02));
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(32, 32, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.arc(32, 32, 28, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(srcCanvas, 0, 0, sw, cropH, 4, 4, 56, 56);
      ctx.restore();
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(32, 32, 29, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const seed = Array.from(String(key)).reduce((a, ch) => a + ch.charCodeAt(0), 0);
      const hairs = ['#6D4C41', '#8C5E45', '#523B31', '#B57B5A', '#7A5969'];
      const shirts = ['#F5B8B8', '#A8D8EA', '#B6D9A8', '#F6D79A', '#D3BCEB'];
      const hair = hairs[seed % hairs.length];
      const shirt = shirts[(seed >> 1) % shirts.length];

      ctx.fillStyle = '#FAF1E6';
      ctx.beginPath();
      ctx.arc(32, 32, 29, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(32, 32, 28, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = shirt;
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(32, 58, 18, 13, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(32, 29, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE7D4';
      ctx.beginPath();
      ctx.arc(32, 33, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(32, 27, 13.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.quadraticCurveTo(32, 31, 19, 27);
      ctx.fill();

      ctx.fillStyle = 'rgba(242, 148, 152, 0.55)';
      ctx.beginPath();
      ctx.ellipse(24.5, 37, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.ellipse(39.5, 37, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#523B31';
      ctx.beginPath();
      ctx.arc(27.5, 35.5, 1.8, 0, Math.PI * 2);
      ctx.arc(36.5, 35.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(32, 39, 1.8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(32, 32, 29, 0, Math.PI * 2);
      ctx.stroke();
    }

    const url = c.toDataURL('image/png');
    residentAvatarCache.set(key, url);
    return url;
  }

  function renderHighriseThumbSvg(building) {
    const pal = building.palette || {
      facade: '#FCEFD8',
      roof: '#E8A598',
      trim: '#523B31',
      accent: '#A8C69F',
    };
    const dimStyle = building.unlocked ? '' : 'filter:saturate(0.45) opacity(0.82);';
    const tier = building.tier || 1;

    if (tier === 1) {
      // Chung cư Mini Nắng Mai (3 tầng ấm áp)
      return `
        <svg viewBox="0 0 64 64" width="54" height="54" style="${dimStyle}" aria-hidden="true">
          <ellipse cx="32" cy="58" rx="23" ry="4.5" fill="rgba(82,59,49,0.14)"/>
          <rect x="13" y="16" width="38" height="40" rx="4" fill="${pal.facade}" stroke="#523B31" stroke-width="2.2"/>
          <path d="M10 18 L15 10 H49 L54 18 Z" fill="${pal.roof}" stroke="#523B31" stroke-width="2.2" stroke-linejoin="round"/>
          <rect x="18" y="23" width="10" height="8" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.7"/>
          <rect x="36" y="23" width="10" height="8" rx="2" fill="#FDE6B2" stroke="#523B31" stroke-width="1.7"/>
          <rect x="18" y="34" width="10" height="8" rx="2" fill="#FDE6B2" stroke="#523B31" stroke-width="1.7"/>
          <rect x="36" y="34" width="10" height="8" rx="2" fill="#CBE8F6" stroke="#523B31" stroke-width="1.7"/>
          <path d="M27 56 V46 a5 5 0 0 1 10 0 V56 Z" fill="${pal.roof}" stroke="#523B31" stroke-width="2"/>
          <circle cx="15" cy="52" r="4" fill="${pal.accent}" stroke="#523B31" stroke-width="1.7"/>
          <circle cx="49" cy="52" r="4" fill="${pal.accent}" stroke="#523B31" stroke-width="1.7"/>
        </svg>
      `;
    }

    if (tier === 2) {
      // Couple Apartment Hoa Giấy (4 tầng hồng phấn)
      return `
        <svg viewBox="0 0 64 64" width="54" height="54" style="${dimStyle}" aria-hidden="true">
          <ellipse cx="32" cy="58" rx="24" ry="4.5" fill="rgba(82,59,49,0.14)"/>
          <rect x="12" y="11" width="40" height="45" rx="4" fill="${pal.facade}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="9" y="7" width="46" height="7" rx="3" fill="${pal.roof}" stroke="#523B31" stroke-width="2.2"/>
          <rect x="17" y="18" width="11" height="7" rx="1.8" fill="#CBE8F6" stroke="#523B31" stroke-width="1.6"/>
          <rect x="36" y="18" width="11" height="7" rx="1.8" fill="#CBE8F6" stroke="#523B31" stroke-width="1.6"/>
          <rect x="17" y="28" width="11" height="7" rx="1.8" fill="#FDE7B2" stroke="#523B31" stroke-width="1.6"/>
          <rect x="36" y="28" width="11" height="7" rx="1.8" fill="#FDE7B2" stroke="#523B31" stroke-width="1.6"/>
          <rect x="17" y="38" width="11" height="7" rx="1.8" fill="#CBE8F6" stroke="#523B31" stroke-width="1.6"/>
          <rect x="36" y="38" width="11" height="7" rx="1.8" fill="#CBE8F6" stroke="#523B31" stroke-width="1.6"/>
          <path d="M26 56 V47 a6 6 0 0 1 12 0 V56 Z" fill="${pal.roof}" stroke="#523B31" stroke-width="2"/>
          <circle cx="24" cy="48" r="3" fill="#F4A5BA" stroke="#523B31" stroke-width="1.4"/>
          <circle cx="40" cy="48" r="3" fill="#F4A5BA" stroke="#523B31" stroke-width="1.4"/>
        </svg>
      `;
    }

    // Ritzy Residence / Beverly Bldg (5–7 tầng sang trọng mái vương miện vàng)
    return `
      <svg viewBox="0 0 64 64" width="54" height="54" style="${dimStyle}" aria-hidden="true">
        <ellipse cx="32" cy="58" rx="25" ry="4.5" fill="rgba(82,59,49,0.16)"/>
        <rect x="13" y="9" width="38" height="47" rx="4" fill="${pal.facade}" stroke="#523B31" stroke-width="2.2"/>
        <rect x="10" y="6" width="44" height="6" rx="2.5" fill="${pal.roof}" stroke="#523B31" stroke-width="2.1"/>
        <rect x="22" y="2.5" width="20" height="4.5" rx="2" fill="${pal.accent}" stroke="#523B31" stroke-width="1.7"/>
        <rect x="18" y="16" width="28" height="6" rx="1.8" fill="#FDE8B4" stroke="#523B31" stroke-width="1.6"/>
        <rect x="18" y="25" width="11" height="6.5" rx="1.6" fill="#CBE8F6" stroke="#523B31" stroke-width="1.6"/>
        <rect x="35" y="25" width="11" height="6.5" rx="1.6" fill="#CBE8F6" stroke="#523B31" stroke-width="1.6"/>
        <rect x="18" y="34.5" width="11" height="6.5" rx="1.6" fill="#FDE8B4" stroke="#523B31" stroke-width="1.6"/>
        <rect x="35" y="34.5" width="11" height="6.5" rx="1.6" fill="#CBE8F6" stroke="#523B31" stroke-width="1.6"/>
        <rect x="24" y="45" width="16" height="11" rx="2.5" fill="${pal.accent}" stroke="#523B31" stroke-width="2"/>
        <line x1="32" y1="45" x2="32" y2="56" stroke="#523B31" stroke-width="1.6"/>
      </svg>
    `;
  }

  // ==========================================================================
  // 7. TIÊM CSS PHONG CÁCH COZY PASTEL (#FFFDF9 & #523B31)
  // ==========================================================================
  function injectStyles() {
    if (document.getElementById('highriseUiStyles')) return;
    const style = document.createElement('style');
    style.id = 'highriseUiStyles';
    style.textContent = `
      /* ================= KHUNG CHUNG ================= */
      .hr-panel {
        position: fixed;
        z-index: 960;
        font-family: 'Nunito', system-ui, -apple-system, sans-serif;
        color: #523B31;
        background: #FFFDF9;
        border: 2.5px solid #523B31;
        border-radius: 22px;
        box-shadow: 0 7px 0 rgba(82, 59, 49, 0.2), 0 16px 32px rgba(56, 38, 29, 0.18);
        animation: hrPopIn 0.2s cubic-bezier(0.2, 0.85, 0.3, 1.05);
      }
      .hr-panel[hidden] {
        display: none !important;
      }
      @keyframes hrPopIn {
        from { opacity: 0; transform: translateY(8px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      /* ================= 1. CỘT CHỌN TẦNG & CĂN HỘ NHANH ================= */
      .hr-floor-rail {
        left: 16px;
        top: 78px;
        width: 282px;
        max-height: calc(100vh - 165px);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .hr-rail-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 12px 13px 10px;
        background: linear-gradient(180deg, #FFF6E8 0%, #FFFDF9 100%);
        border-bottom: 2px solid #EDE1D1;
      }
      .hr-rail-title-wrap {
        min-width: 0;
      }
      .hr-rail-title {
        margin: 0;
        font-size: 14.5px;
        font-weight: 800;
        color: #523B31;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .hr-rail-meta {
        margin-top: 2px;
        font-size: 11.5px;
        font-weight: 700;
        color: #876E60;
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .hr-icon-close {
        width: 30px;
        height: 30px;
        border-radius: 10px;
        border: 2px solid #523B31;
        background: #FAF2E6;
        color: #523B31;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #523B31;
        flex-shrink: 0;
        transition: transform 0.1s ease, background-color 0.12s ease;
      }
      .hr-icon-close:hover {
        background: #F6D8CE;
      }
      .hr-icon-close:active {
        transform: translateY(1.5px);
        box-shadow: none;
      }

      /* Thanh chuyển nhanh 3 tòa cao tầng */
      .hr-building-switcher {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 5px;
        padding: 8px 10px 7px;
        background: #FAF6F0;
        border-bottom: 1.8px solid #EDE1D1;
      }
      .hr-b-tab {
        padding: 5px 4px;
        border-radius: 10px;
        border: 1.8px solid #D9C6B2;
        background: #FFFDF9;
        color: #7D6457;
        font-family: inherit;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: all 0.13s ease;
      }
      .hr-b-tab:hover {
        border-color: #523B31;
        color: #523B31;
      }
      .hr-b-tab.is-active {
        background: #FCE5C8;
        border-color: #523B31;
        color: #523B31;
        box-shadow: 0 2px 0 #523B31;
      }
      .hr-b-tab.is-locked {
        opacity: 0.72;
      }

      /* Thân chọn tầng (2 cột: Nút tầng bên trái + Căn hộ bên phải) */
      .hr-rail-body {
        display: grid;
        grid-template-columns: 62px minmax(0, 1fr);
        gap: 10px;
        padding: 10px 11px 12px;
        overflow-y: auto;
      }
      .hr-floor-col {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .hr-floor-btn {
        height: 34px;
        border-radius: 11px;
        border: 2px solid #523B31;
        background: #FAF6F0;
        color: #523B31;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #523B31;
        transition: transform 0.1s ease, background-color 0.12s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 2px;
      }
      .hr-floor-btn:hover {
        background: #FFF3E0;
        transform: translateY(-1px);
      }
      .hr-floor-btn.is-active {
        background: #FFD97D;
        box-shadow: 0 2px 0 #523B31;
      }
      .hr-floor-btn.is-lobby {
        background: #E6F2E2;
      }
      .hr-floor-btn.is-lobby.is-active {
        background: #B9DEA9;
      }
      .hr-floor-btn:active {
        transform: translateY(1.5px);
        box-shadow: none;
      }

      /* Danh sách căn hộ trong tầng đang chọn */
      .hr-units-col {
        display: flex;
        flex-direction: column;
        gap: 7px;
        min-width: 0;
      }
      .hr-floor-caption {
        font-size: 11.5px;
        font-weight: 800;
        color: #7D6457;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .hr-unit-item {
        text-align: left;
        padding: 8px 10px;
        border-radius: 14px;
        border: 2px solid #523B31;
        background: #FAF6F0;
        cursor: pointer;
        box-shadow: 0 2.5px 0 rgba(82, 59, 49, 0.16);
        transition: transform 0.12s ease, background-color 0.12s ease;
        font-family: inherit;
        color: #523B31;
      }
      .hr-unit-item:hover {
        background: #FFF8EC;
        transform: translateY(-1px);
      }
      .hr-unit-item.is-selected {
        background: #FFF1D6;
        box-shadow: 0 2.5px 0 #523B31;
      }
      .hr-unit-item-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .hr-unit-code {
        font-size: 13.5px;
        font-weight: 800;
      }
      .hr-unit-rent-mini {
        font-size: 11px;
        font-weight: 800;
        color: #8A5A2B;
        background: #FFFDF9;
        border: 1.4px solid #DFC8AF;
        border-radius: 99px;
        padding: 1px 6px;
      }
      .hr-unit-sub {
        margin-top: 4px;
        font-size: 11px;
        font-weight: 700;
        color: #7D6457;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
      }

      /* Nút Xây thêm tầng mới & Khối Sảnh T0 / Khóa tòa */
      .hr-expand-box {
        margin-top: 4px;
        padding: 9px 10px;
        border-radius: 14px;
        border: 2px dashed #9D8170;
        background: #FFF8EE;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .hr-expand-box.is-ready {
        border-style: solid;
        border-color: #523B31;
        background: #F1F9EC;
      }
      .hr-expand-title {
        font-size: 11.5px;
        font-weight: 800;
        color: #523B31;
      }
      .hr-expand-req {
        font-size: 10.8px;
        font-weight: 700;
        color: #7E6557;
        line-height: 1.35;
      }

      .hr-lobby-card, .hr-locked-card {
        padding: 10px 11px;
        border-radius: 14px;
        border: 2px solid #523B31;
        background: #FAF6F0;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .hr-amenity-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .hr-amenity-chip {
        font-size: 10.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 99px;
        border: 1.4px solid #C9B7A4;
        background: #FFFDF9;
        color: #7D6457;
      }
      .hr-amenity-chip.is-active {
        background: #DFF1D8;
        border-color: #7EAA74;
        color: #2E5F29;
      }

      /* ================= 2. THẺ QUẢN LÝ CĂN HỘ & NỘI THẤT CỐ ĐỊNH ================= */
      .hr-unit-card {
        right: 16px;
        bottom: 70px;
        width: min(472px, calc(100vw - 32px));
        max-height: min(62vh, 500px);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .hr-card-head {
        padding: 13px 15px 11px;
        background: linear-gradient(180deg, #FFF6E8 0%, #FFFDF9 100%);
        border-bottom: 2px solid #EDE1D1;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .hr-card-top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .hr-card-title-group {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 7px;
      }
      .hr-room-name {
        font-size: 17px;
        font-weight: 800;
        color: #523B31;
        line-height: 1.1;
      }
      .hr-scale-pill {
        padding: 2px 9px;
        border-radius: 99px;
        border: 1.6px solid #523B31;
        font-size: 11px;
        font-weight: 800;
      }
      .hr-rent-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 10px;
        border-radius: 99px;
        border: 1.8px solid #523B31;
        background: #FFFDF9;
        font-size: 12.5px;
        font-weight: 800;
        color: #8A5725;
        transition: transform 0.2s ease, background-color 0.25s ease;
      }
      .hr-rent-badge.is-jumping {
        background: #D7F0CE;
        color: #265922;
        transform: scale(1.09);
      }

      /* Dòng cư dân + nút thu tiền */
      .hr-tenant-strip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .hr-tenant-list {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .hr-tenant-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 2px 9px 2px 3px;
        border-radius: 99px;
        background: #FAF6F0;
        border: 1.6px solid #D9C6B2;
        font-size: 11.5px;
        font-weight: 800;
        color: #523B31;
      }
      .hr-tenant-avatar {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        object-fit: contain;
      }
      .hr-rank-tag {
        padding: 0 5px;
        border-radius: 6px;
        font-size: 10px;
        font-weight: 800;
        border: 1.2px solid #523B31;
        background: #FCE6C4;
      }
      .hr-vacant-inline {
        font-size: 11.5px;
        font-weight: 800;
        color: #886F60;
        padding: 3px 9px;
        border-radius: 99px;
        border: 1.5px dashed #C0A898;
        background: #F7F0E7;
      }

      /* Thanh tiến trình tiện nghi (D / C / B / A) */
      .hr-comfort-wrap {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .hr-comfort-label {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11.5px;
        font-weight: 800;
        color: #6B5347;
      }
      .hr-comfort-track {
        position: relative;
        height: 11px;
        border-radius: 99px;
        background: #F0E4D5;
        border: 1.8px solid #523B31;
        overflow: hidden;
      }
      .hr-comfort-fill {
        height: 100%;
        border-radius: 99px;
        background: linear-gradient(90deg, #A9CFA0 0%, #8DB882 55%, #F2C36B 100%);
        transition: width 0.35s cubic-bezier(0.2, 0.85, 0.3, 1);
      }
      .hr-rank-milestones {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 5px;
        font-size: 10.5px;
        font-weight: 800;
      }
      .hr-milestone-chip {
        padding: 1px 6px;
        border-radius: 8px;
        border: 1.3px solid #D8C4B0;
        background: #FAF6F0;
        color: #8E7568;
      }
      .hr-milestone-chip.is-open {
        background: #E0F2D9;
        border-color: #7FA975;
        color: #2E5F29;
      }

      /* Tab lọc khu vực phòng (Ritzy: Tất cả | Phòng ngủ | Phòng khách | Bếp | WC) */
      .hr-zone-tabs {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 15px 6px;
        background: #FFFDF9;
        border-bottom: 1.6px solid #F0E4D6;
        overflow-x: auto;
      }
      .hr-zone-tab {
        padding: 4px 10px;
        border-radius: 99px;
        border: 1.8px solid #D9C6B2;
        background: #FAF6F0;
        color: #7D6457;
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.13s ease;
      }
      .hr-zone-tab:hover {
        border-color: #523B31;
        color: #523B31;
      }
      .hr-zone-tab.is-active {
        background: #FCE5C8;
        border-color: #523B31;
        color: #523B31;
        box-shadow: 0 2px 0 #523B31;
      }

      /* Danh sách món nội thất cố định */
      .hr-slot-list {
        flex: 1;
        overflow-y: auto;
        padding: 10px 15px 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        background: #FFFDF9;
      }
      .hr-slot-list::-webkit-scrollbar,
      .hr-rail-body::-webkit-scrollbar {
        width: 7px;
      }
      .hr-slot-list::-webkit-scrollbar-track,
      .hr-rail-body::-webkit-scrollbar-track {
        background: #FAF6F0;
        border-radius: 8px;
      }
      .hr-slot-list::-webkit-scrollbar-thumb,
      .hr-rail-body::-webkit-scrollbar-thumb {
        background: #D8C3AE;
        border-radius: 8px;
      }

      .hr-slot-row {
        display: grid;
        grid-template-columns: 40px minmax(0, 1fr) auto;
        align-items: center;
        gap: 10px;
        padding: 9px 11px;
        border-radius: 16px;
        border: 2px solid #E2D1BF;
        background: #FAF6F0;
        cursor: pointer;
        transition: transform 0.12s ease, border-color 0.14s ease, background-color 0.14s ease;
      }
      .hr-slot-row:hover {
        border-color: #523B31;
        background: #FFF9EE;
      }
      .hr-slot-row.is-selected {
        border-color: #523B31;
        background: #FFF3D8;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.18);
      }
      .hr-slot-row.is-upgraded-flash {
        animation: hrSlotFlash 0.8s ease;
      }
      @keyframes hrSlotFlash {
        0% { background: #FFF2A6; transform: scale(1.02); }
        50% { background: #DDF3D4; }
        100% { background: #FFF3D8; transform: scale(1); }
      }

      .hr-slot-icon {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        border: 2px solid #523B31;
        background: #FFFDF9;
        display: grid;
        place-items: center;
        font-size: 20px;
        flex-shrink: 0;
      }
      .hr-slot-info {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .hr-slot-top {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .hr-slot-name {
        font-size: 13.5px;
        font-weight: 800;
        color: #523B31;
      }
      .hr-lv-pill {
        padding: 1px 7px;
        border-radius: 99px;
        font-size: 10.5px;
        font-weight: 800;
        border: 1.4px solid #523B31;
        background: #FFFDF9;
      }
      .hr-lv-pill.lv-0 { background: #EFE7DC; color: #7C6558; border-color: #A79082; }
      .hr-lv-pill.lv-1 { background: #E3F2DD; color: #2E5F29; }
      .hr-lv-pill.lv-2 { background: #D9ECF9; color: #275878; }
      .hr-lv-pill.lv-3 { background: #FCE6B3; color: #7A5016; }

      .hr-slot-tier-desc {
        font-size: 11.3px;
        font-weight: 700;
        color: #7D6457;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .hr-slot-gain {
        font-size: 11px;
        font-weight: 800;
        color: #467441;
      }

      /* Nút hành động chuẩn Cozy */
      .hr-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        padding: 7px 11px;
        border-radius: 12px;
        border: 2px solid #523B31;
        font-family: inherit;
        font-size: 11.8px;
        font-weight: 800;
        color: #523B31;
        cursor: pointer;
        box-shadow: 0 2.5px 0 #523B31;
        transition: transform 0.1s ease, box-shadow 0.1s ease, filter 0.12s ease;
        white-space: nowrap;
      }
      .hr-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 3.5px 0 #523B31;
        filter: brightness(1.02);
      }
      .hr-btn:active {
        transform: translateY(1.5px);
        box-shadow: 0 0.5px 0 #523B31;
      }
      .hr-btn-upgrade {
        background: #C8E7BC;
        flex-direction: column;
        line-height: 1.15;
        padding: 6px 10px;
        min-width: 102px;
      }
      .hr-btn-upgrade.is-poor {
        background: #F4E6DA;
        color: #8A6F61;
      }
      .hr-btn-cost {
        font-size: 10.5px;
        font-weight: 800;
        opacity: 0.9;
      }
      .hr-btn-warm {
        background: #FAD8B4;
      }
      .hr-btn-sky {
        background: #BEE3F5;
      }
      .hr-btn-sage {
        background: #C5E5B8;
      }
      .hr-btn-max {
        background: #EAE2D7;
        border-color: #9A8477;
        color: #7D6659;
        box-shadow: none;
        cursor: default;
        min-width: 82px;
      }
      .hr-btn-max:hover {
        transform: none;
        box-shadow: none;
      }
      .hr-btn-sm {
        padding: 4px 8px;
        font-size: 11px;
        border-radius: 10px;
        box-shadow: 0 2px 0 #523B31;
      }

      /* Nhãn phân nhóm trong city-directory.js */
      .hr-cd-divider {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 6px 0 2px;
        font-size: 12px;
        font-weight: 800;
        color: #7D6457;
      }
      .hr-cd-divider::after {
        content: '';
        flex: 1;
        height: 1.6px;
        background: #E5D5C3;
        border-radius: 2px;
      }
      .hr-cd-tag {
        display: inline-flex;
        align-items: center;
        padding: 2px 8px;
        border-radius: 99px;
        background: #E9F3E5;
        border: 1.5px solid #8DB882;
        color: #2E5F29;
        font-size: 11px;
        font-weight: 800;
      }

      @media (max-width: 820px) {
        .hr-floor-rail {
          left: 10px;
          top: 66px;
          width: min(252px, calc(100vw - 20px));
          max-height: 36vh;
        }
        .hr-unit-card {
          left: 10px;
          right: 10px;
          bottom: 12px;
          width: auto;
          max-height: 48vh;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 8. KHỞI TẠO DOM CHO 2 BẢNG NỔI (CHỌN TẦNG & NÂNG CẤP NỘI THẤT)
  // ==========================================================================
  function createPanels() {
    if (!floorRailEl) {
      floorRailEl = document.createElement('aside');
      floorRailEl.id = 'hrFloorRail';
      floorRailEl.className = 'hr-panel hr-floor-rail';
      floorRailEl.hidden = true;
      floorRailEl.setAttribute('aria-label', 'Chọn tầng tòa nhà cao tầng');
      document.body.appendChild(floorRailEl);
    }

    if (!unitCardEl) {
      unitCardEl = document.createElement('section');
      unitCardEl.id = 'hrUnitCard';
      unitCardEl.className = 'hr-panel hr-unit-card';
      unitCardEl.hidden = true;
      unitCardEl.setAttribute('aria-label', 'Quản lý nội thất cố định căn hộ');
      document.body.appendChild(unitCardEl);
    }
  }

  // ==========================================================================
  // 9. HÀNH ĐỘNG CHÍNH: MỞ TÒA NHÀ, CHỌN TẦNG, CHỌN CĂN HỘ, NÂNG CẤP QUA SRS
  // ==========================================================================
  function focusBuilding(buildingId, opts = {}) {
    const core = getCore();
    if (!core) return;
    const building = core.getBuildingSnapshot(buildingId);
    if (!building) return;

    uiState.open = true;
    uiState.buildingId = building.id;

    // Chọn tầng phù hợp
    const maxFloor = Math.max(0, building.residentialFloors);
    if (Number.isInteger(opts.floor) && opts.floor >= 0 && opts.floor <= maxFloor) {
      uiState.floor = opts.floor;
    } else if (!building.unlocked) {
      uiState.floor = 0;
    } else {
      uiState.floor = Math.min(maxFloor, Math.max(1, uiState.floor || 1));
    }

    // Chọn căn hộ (nếu truyền vào hoặc tự chọn căn đầu tiên của tầng)
    if (opts.unitId && building.units.some((u) => u.unitId === opts.unitId)) {
      uiState.unitId = opts.unitId;
      const foundU = building.units.find((u) => u.unitId === opts.unitId);
      if (foundU) uiState.floor = foundU.floor;
    } else if (uiState.floor >= 1 && building.unlocked) {
      const unitsOnFloor = building.units.filter((u) => u.floor === uiState.floor);
      uiState.unitId = unitsOnFloor[0]?.unitId || null;
    } else {
      uiState.unitId = null;
    }

    uiState.zoneFilter = 'all';
    uiState.selectedSlotId = null;

    // Trượt & zoom camera mượt về tòa nhà / tầng đang xem
    const targetCenter =
      getFloorWorldCenter(building, uiState.floor) || building.plot?.worldPos || { x: 1180, y: 420 };
    const focusZoom = building.tier === 3 ? 1.28 : 1.44;
    // Dịch nhẹ Y xuống để tòa nhà nằm gọn ở phần trên-giữa màn hình (không bị thẻ căn hộ che)
    flyCameraSmooth(targetCenter.x + 28, targetCenter.y + 38, focusZoom, 580);

    renderAll();
    startFxLoop();
  }

  function selectFloor(floorNum) {
    const core = getCore();
    if (!core || !uiState.buildingId) return;
    const building = core.getBuildingSnapshot(uiState.buildingId);
    if (!building) return;

    const maxFloor = Math.max(0, building.residentialFloors);
    uiState.floor = Math.max(0, Math.min(maxFloor, Number(floorNum) || 0));
    uiState.zoneFilter = 'all';
    uiState.selectedSlotId = null;

    if (uiState.floor === 0) {
      uiState.unitId = null;
    } else if (building.unlocked) {
      const unitsOnFloor = building.units.filter((u) => u.floor === uiState.floor);
      uiState.unitId = unitsOnFloor[0]?.unitId || null;
    }

    const floorCenter = getFloorWorldCenter(building, uiState.floor);
    if (floorCenter) {
      const curZoom = getCameraObject()?.zoom || 1.42;
      flyCameraSmooth(floorCenter.x + 28, floorCenter.y + 34, Math.max(1.22, curZoom), 420);
    }

    renderAll();
    startFxLoop();
  }

  function selectUnit(unitId) {
    const core = getCore();
    if (!core || !uiState.buildingId) return;
    const building = core.getBuildingSnapshot(uiState.buildingId);
    const unit = building?.units.find((u) => u.unitId === unitId);
    if (!unit) return;

    uiState.floor = unit.floor;
    uiState.unitId = unit.unitId;
    uiState.zoneFilter = 'all';
    uiState.selectedSlotId = null;

    const uRect = getUnitWorldRect(building, unit);
    if (uRect) {
      const targetZoom = building.tier === 3 ? 1.45 : 1.58;
      flyCameraSmooth(uRect.x + uRect.w * 0.5 + 24, uRect.y + uRect.h * 0.5 + 48, targetZoom, 450);
    }

    renderAll();
    startFxLoop();
  }

  function selectFurnitureSlot(slotId) {
    const core = getCore();
    if (!core || !uiState.buildingId || !uiState.unitId) return;
    uiState.selectedSlotId = slotId;

    const building = core.getBuildingSnapshot(uiState.buildingId);
    const unit = building?.units.find((u) => u.unitId === uiState.unitId);
    const wPos = getSlotWorldPosition(building, unit, slotId);

    if (wPos) {
      const curZoom = getCameraObject()?.zoom || 1.5;
      flyCameraSmooth(wPos.x + 22, wPos.y + 42, Math.max(1.42, curZoom), 340);
    }

    syncRendererSelection();
    renderUnitCard();
    startFxLoop();
  }

  function closeUnitCard() {
    uiState.unitId = null;
    uiState.selectedSlotId = null;
    syncRendererSelection();
    renderAll();
  }

  function closeAll() {
    uiState.open = false;
    uiState.unitId = null;
    uiState.selectedSlotId = null;
    if (floorRailEl) floorRailEl.hidden = true;
    if (unitCardEl) unitCardEl.hidden = true;
    syncRendererSelection();
  }

  function refundPendingPaymentIfAny(silent = false) {
    if (!uiState.pendingPayment) return;
    const pay = uiState.pendingPayment;
    uiState.pendingPayment = null;
    if (pay.cost > 0) {
      adjustPlayerCoins(pay.cost, silent ? '' : `Hoàn xu hủy nâng ${pay.slotName}`);
    }
  }

  /**
   * Nâng cấp nội thất cố định:
   * - Kiểm tra & trừ Xu
   * - Mở 1 câu ôn tập từ vựng đến hạn trong srs.js
   * - Giải đúng -> Món đồ biến hình ngay, sao lấp lánh bung trên Canvas, tiền thuê/giờ nhảy tăng!
   */
  function handleUpgradeSlot(buildingId, unitId, slotId) {
    const core = getCore();
    if (!core) return;
    const unitBefore = core.getUnitSnapshot(buildingId, unitId);
    if (!unitBefore) return;
    const slot = unitBefore.slots.find((s) => s.id === slotId);
    if (!slot || slot.isMaxed || !slot.nextTier) return;

    // Đồng thời chỉ mũi tên vàng về món đồ đang nâng cấp
    uiState.selectedSlotId = slotId;
    syncRendererSelection();
    startFxLoop();

    const cost = Math.max(0, Math.round(Number(slot.nextTier.cost) || 0));
    const coins = getPlayerCoins();
    if (coins < cost) {
      toast(`Cần ${formatNumber(cost)} xu để nâng ${slot.name} lên Lv.${slot.nextTier.level} (thiếu ${formatNumber(cost - coins)} xu).`, 'peach');
      return;
    }

    const prevRent = unitBefore.actualHourlyRent || unitBefore.listedHourlyRent;
    const dueCount = getDueVocabCount();

    const finalizeUpgrade = (alreadyPaid) => {
      const res = core.upgradeFurniture(buildingId, unitId, slotId, { free: alreadyPaid });
      if (!res || !res.ok) {
        if (alreadyPaid && cost > 0) {
          adjustPlayerCoins(cost, 'Hoàn xu nâng cấp');
        }
        toast(res?.reason || 'Không thể nâng cấp món nội thất này.', 'peach');
        return;
      }

      const unitAfter = res.unit || core.getUnitSnapshot(buildingId, unitId);
      const nextRent = unitAfter ? unitAfter.actualHourlyRent || unitAfter.listedHourlyRent : prevRent;
      const rentDelta = Math.max(slot.deltaRentPerHour || 0, nextRent - prevRent);

      uiState.justUpgradedSlotId = slotId;
      uiState.lastRentDelta = rentDelta;
      uiState.rentJumpUntil = Date.now() + 1400;

      // Hiệu ứng sao lấp lánh ngay vị trí món nội thất trên Canvas
      triggerUpgradeSparkles(buildingId, unitId, slotId, rentDelta);
      toast(
        `✨ ${slot.name} đã biến hình thành Lv.${res.newLevel} (${res.tierName})! +${formatNumber(rentDelta)} xu/giờ`,
        'sage'
      );

      renderAll();
      refreshCityDirectorySync();

      setTimeout(() => {
        if (uiState.justUpgradedSlotId === slotId) {
          uiState.justUpgradedSlotId = null;
        }
        renderUnitCard();
      }, 1300);
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      // Trừ Xu ngay khi bắt đầu nâng cấp (và hoàn lại công bằng nếu người chơi hủy modal)
      if (cost > 0) {
        adjustPlayerCoins(-cost, `Đặt cọc nâng ${slot.name} Lv.${slot.nextTier.level}`);
      }
      uiState.pendingPayment = {
        cost,
        buildingId,
        unitId,
        slotId,
        slotName: slot.name,
        nextLevel: slot.nextTier.level,
      };

      const dueTag = dueCount > 0 ? '1 từ đến hạn' : '1 từ ôn tập';
      global.SRS.openQuickChallenge({
        title: `Nâng ${slot.name} lên Lv.${slot.nextTier.level} (${dueTag})`,
        count: 1,
        onSuccess: () => {
          uiState.pendingPayment = null;
          finalizeUpgrade(true);
        },
        onCancel: () => {
          refundPendingPaymentIfAny(false);
          renderUnitCard();
        },
      });
    } else {
      finalizeUpgrade(false);
    }
  }

  function handleExpandFloor(buildingId) {
    const core = getCore();
    if (!core) return;
    const building = core.getBuildingSnapshot(buildingId);
    const nextFloor = building?.nextExpandableFloor;
    if (!building || !nextFloor) return;

    if (building.totalComfort < nextFloor.minComfortBuilding) {
      toast(
        `Cần tổng tiện nghi tòa nhà đạt ${nextFloor.minComfortBuilding} điểm (hiện ${building.totalComfort}).`,
        'peach'
      );
      return;
    }

    const coins = getPlayerCoins();
    if (coins < nextFloor.buildCost) {
      toast(
        `Cần ${formatNumber(nextFloor.buildCost)} xu để xây thêm tầng ${nextFloor.label} (thiếu ${formatNumber(nextFloor.buildCost - coins)} xu).`,
        'peach'
      );
      return;
    }

    const res = core.expandBuildingFloor(buildingId, {
      withVocabChallenge: true,
      onDone: (result) => {
        if (result && result.ok) {
          uiState.floor = result.floor;
          uiState.unitId = result.addedUnits?.[0] || null;
          renderAll();
          refreshCityDirectorySync();
          const updatedB = core.getBuildingSnapshot(buildingId);
          const center = getFloorWorldCenter(updatedB, result.floor);
          if (center) {
            flyCameraSmooth(center.x + 28, center.y + 34, 1.32, 520);
          }
        }
      },
    });

    if (res && !res.ok && !res.pendingChallenge) {
      toast(res.reason || 'Chưa đủ điều kiện xây thêm tầng.', 'peach');
    }
  }

  function handleQuickRecruit(buildingId, unitId) {
    const core = getCore();
    if (!core) return;
    const unit = core.getUnitSnapshot(buildingId, unitId);
    if (!unit) return;

    // Ưu tiên gọi module HighriseResidents nếu có sẵn
    if (global.HighriseResidents && typeof global.HighriseResidents.recruitForUnit === 'function') {
      const r = global.HighriseResidents.recruitForUnit(buildingId, unitId);
      if (r?.ok) {
        renderAll();
        refreshCityDirectorySync();
        return;
      }
    }

    if (!unit.canMoveIn || !unit.highestEligibleRank) {
      const missing = unit.missingEssentials?.length
        ? `Cần lắp ${unit.missingEssentials.join(', ')} Lv.1 trước.`
        : 'Cần nâng thêm nội thất để đạt điểm tiện nghi tối thiểu.';
      toast(missing, 'peach');
      return;
    }

    const rank = unit.highestEligibleRank;
    const pool = SAMPLE_RECRUIT_POOL[rank] || SAMPLE_RECRUIT_POOL.D;
    const takenNames = new Set((unit.tenants || []).map((t) => t.name));
    const candidate = pool.find((p) => !takenNames.has(p.name)) || pool[Math.floor(Math.random() * pool.length)];

    const res = core.assignResident(buildingId, unitId, {
      name: candidate.name,
      rank,
      job: candidate.job,
      avatarKey: candidate.avatarKey,
    });

    if (!res.ok) {
      toast(res.reason || 'Chưa thể xếp cư dân vào phòng.', 'peach');
      return;
    }

    renderAll();
    refreshCityDirectorySync();
  }

  // ==========================================================================
  // 10. RENDER CỘT CHỌN TẦNG NHANH (PHẦN 1)
  // ==========================================================================
  function renderFloorRail() {
    createPanels();
    const core = getCore();
    if (!uiState.open || !uiState.buildingId || !core) {
      floorRailEl.hidden = true;
      return;
    }

    const allBuildings = core.getAllBuildings();
    const building = core.getBuildingSnapshot(uiState.buildingId);
    if (!building) {
      floorRailEl.hidden = true;
      return;
    }

    floorRailEl.hidden = false;

    const switcherHtml = allBuildings
      .map((b) => {
        const active = b.id === building.id;
        return `
          <button
            type="button"
            class="hr-b-tab ${active ? 'is-active' : ''} ${b.unlocked ? '' : 'is-locked'}"
            data-hr-switch="${escapeHtml(b.id)}"
            title="${escapeHtml(b.name)}"
          >
            ${b.unlocked ? '' : '🔒 '}${escapeHtml(b.shortName.replace(' Mini', '').replace(' Couple', '').replace(' Bldg', ''))}
          </button>
        `;
      })
      .join('');

    // Danh sách nút tầng từ cao xuống thấp: T6/T5/T4/T3/T2/T1 -> T0
    const floorNums = [];
    for (let f = building.residentialFloors; f >= 0; f -= 1) {
      floorNums.push(f);
    }

    const floorBtnsHtml = floorNums
      .map((f) => {
        const active = uiState.floor === f;
        const isLobby = f === 0;
        return `
          <button
            type="button"
            class="hr-floor-btn ${active ? 'is-active' : ''} ${isLobby ? 'is-lobby' : ''}"
            data-hr-floor="${f}"
            title="${isLobby ? 'Sảnh trệt T0' : `Tầng ${f}`}"
          >
            T${f}
          </button>
        `;
      })
      .join('');

    // Cột bên phải: Căn hộ của tầng đang chọn (hoặc Sảnh T0 / Mở khóa tòa nhà)
    let rightColHtml = '';

    if (!building.unlocked) {
      const check = building.unlockCheck || { ok: false, reasons: [] };
      rightColHtml = `
        <div class="hr-locked-card">
          <div class="hr-expand-title">🔒 Tòa nhà chưa mở khóa</div>
          <div class="hr-expand-req">
            • Chi phí: <strong>${formatNumber(building.unlockCost)} xu</strong><br/>
            • Cấp TP: <strong>Lv.${building.unlockRequirements.cityLevel}</strong><br/>
            • Từ thuộc SRS: <strong>${building.unlockRequirements.masteredVocab} từ</strong>
          </div>
          ${
            !check.ok && check.reasons?.length
              ? `<div class="hr-expand-req" style="color:#9A4B38;">${escapeHtml(check.reasons[0])}</div>`
              : ''
          }
          <button type="button" class="hr-btn ${check.ok ? 'hr-btn-sage' : 'hr-btn-warm'}" id="hrBtnUnlockBuilding">
            ${check.ok ? '✨ Mở khóa ngay' : '🔒 Mở khóa tòa nhà'}
          </button>
        </div>
      `;
    } else if (uiState.floor === 0) {
      const lobby = building.lobby;
      const allAmen = [...(lobby?.activeAmenities || []), ...(lobby?.outOfRangeAmenities || [])];
      const amenHtml = allAmen
        .map(
          (a) => `
            <span class="hr-amenity-chip ${a.active ? 'is-active' : ''}" title="${escapeHtml(a.desc)}">
              ${a.icon} ${escapeHtml(a.name)} ${a.active ? `+${Math.round(a.effect.rentRate * 100)}%` : ''}
            </span>
          `
        )
        .join('');

      const canUpgradeLobby = lobby && lobby.lobbyLevel < lobby.lobbyMaxLevel;
      rightColHtml = `
        <div class="hr-floor-caption">
          <span>Sảnh trệt T0</span>
          <span>Lv.${lobby?.lobbyLevel || 1}/${lobby?.lobbyMaxLevel || 3}</span>
        </div>
        <div class="hr-lobby-card">
          <div class="hr-expand-title">🏛️ ${escapeHtml(lobby?.lobbyTierName || 'Sảnh trệt')}</div>
          <div class="hr-expand-req">
            • Vỉa hè: <strong>${lobby?.sidewalkConnected ? 'Thông trực tiếp' : 'Chưa nối'}</strong><br/>
            • Buff tiền thuê: <strong>+${Math.round((lobby?.totalRentBonusRate || 0) * 100)}%</strong><br/>
            • Cộng hưởng tiện nghi: <strong>+${lobby?.totalComfortBonus || 0} đ</strong>
          </div>
          <div class="hr-amenity-chips">${amenHtml}</div>
          ${
            lobby?.hasTripleCombo
              ? `<div class="hr-slot-gain">🌟 Combo Khu Phố Đáng Sống (+10% thuê)</div>`
              : ''
          }
          ${
            canUpgradeLobby
              ? `<button type="button" class="hr-btn hr-btn-warm hr-btn-sm" id="hrBtnUpgradeLobby">⬆ Nâng cấp Sảnh T0</button>`
              : `<button type="button" class="hr-btn hr-btn-max hr-btn-sm" disabled>★ Sảnh tối đa</button>`
          }
        </div>
      `;
    } else {
      const unitsOnFloor = building.units.filter((u) => u.floor === uiState.floor);
      const unitButtonsHtml = unitsOnFloor
        .map((u) => {
          const isSel = u.unitId === uiState.unitId;
          const rentShown = u.actualHourlyRent > 0 ? u.actualHourlyRent : u.listedHourlyRent;
          const tenantText =
            u.tenantCount > 0
              ? `👤 ${u.tenants.map((t) => t.name.split(' ').slice(-1)[0]).join(' & ')}`
              : '☁️ Đang trống';

          return `
            <button
              type="button"
              class="hr-unit-item ${isSel ? 'is-selected' : ''}"
              data-hr-unit="${escapeHtml(u.unitId)}"
            >
              <div class="hr-unit-item-top">
                <span class="hr-unit-code">${escapeHtml(u.roomCode)}</span>
                <span class="hr-unit-rent-mini">+${formatNumber(rentShown)}/h</span>
              </div>
              <div class="hr-unit-sub">
                <span>${escapeHtml(tenantText)}</span>
                <span>✨ ${u.comfortScore}đ</span>
              </div>
            </button>
          `;
        })
        .join('');

      rightColHtml = `
        <div class="hr-floor-caption">
          <span>Tầng T${uiState.floor}</span>
          <span>${unitsOnFloor.length} căn hộ</span>
        </div>
        ${unitButtonsHtml}
      `;
    }

    // Nút "Xây thêm tầng mới" khi tòa nhà có tầng mở rộng (VD: Ritzy T5, T6)
    let expandHtml = '';
    if (building.unlocked && building.nextExpandableFloor) {
      const nf = building.nextExpandableFloor;
      const comfortOk = building.totalComfort >= nf.minComfortBuilding;
      const coinsOk = getPlayerCoins() >= nf.buildCost;
      const ready = comfortOk && coinsOk;
      expandHtml = `
        <div class="hr-expand-box ${ready ? 'is-ready' : ''}">
          <div class="hr-expand-title">🏗️ Mở rộng tầng ${escapeHtml(nf.label)}</div>
          <div class="hr-expand-req">
            ${escapeHtml(nf.suiteTag || 'Tầng căn hộ mới')}<br/>
            • ${formatNumber(nf.buildCost)} xu · Tiện nghi ${building.totalComfort}/${nf.minComfortBuilding}
          </div>
          <button
            type="button"
            class="hr-btn ${ready ? 'hr-btn-sage' : 'hr-btn-warm'} hr-btn-sm"
            id="hrBtnExpandFloor"
          >
            + Xây thêm tầng mới
          </button>
        </div>
      `;
    }

    const displayBuildingRent =
      building.totalActualHourlyRent > 0 ? building.totalActualHourlyRent : building.totalListedHourlyRent;

    floorRailEl.innerHTML = `
      <div class="hr-rail-head">
        <div class="hr-rail-title-wrap">
          <h3 class="hr-rail-title">${escapeHtml(building.name)}</h3>
          <div class="hr-rail-meta">
            <span>🏢 ${building.currentTotalFloors} tầng</span>
            <span>·</span>
            <span>🪙 +${formatNumber(displayBuildingRent)} xu/h</span>
          </div>
        </div>
        <button type="button" class="hr-icon-close" id="hrBtnCloseRail" title="Đóng (Esc)" aria-label="Đóng">✕</button>
      </div>
      <div class="hr-building-switcher">${switcherHtml}</div>
      <div class="hr-rail-body">
        <div class="hr-floor-col">${floorBtnsHtml}</div>
        <div class="hr-units-col">
          ${rightColHtml}
          ${expandHtml}
        </div>
      </div>
    `;

    // Gắn sự kiện cho cột chọn tầng
    floorRailEl.querySelector('#hrBtnCloseRail')?.addEventListener('click', closeAll);
    floorRailEl.querySelectorAll('[data-hr-switch]').forEach((btn) => {
      btn.addEventListener('click', () => focusBuilding(btn.dataset.hrSwitch));
    });
    floorRailEl.querySelectorAll('[data-hr-floor]').forEach((btn) => {
      btn.addEventListener('click', () => selectFloor(Number(btn.dataset.hrFloor)));
    });
    floorRailEl.querySelectorAll('[data-hr-unit]').forEach((btn) => {
      btn.addEventListener('click', () => selectUnit(btn.dataset.hrUnit));
    });
    floorRailEl.querySelector('#hrBtnExpandFloor')?.addEventListener('click', () => {
      handleExpandFloor(building.id);
    });
    floorRailEl.querySelector('#hrBtnUnlockBuilding')?.addEventListener('click', () => {
      const res = core.unlockBuilding(building.id);
      if (!res.ok) {
        toast(res.reason || 'Chưa đủ điều kiện mở khóa.', 'peach');
      } else {
        focusBuilding(building.id, { floor: 1 });
        refreshCityDirectorySync();
      }
    });
    floorRailEl.querySelector('#hrBtnUpgradeLobby')?.addEventListener('click', () => {
      const res = core.upgradeLobby(building.id);
      if (!res.ok) toast(res.reason || 'Không đủ xu nâng cấp sảnh.', 'peach');
      else {
        toast(`✨ Đã nâng cấp Sảnh trệt lên Lv.${res.level}!`, 'sage');
        renderAll();
        refreshCityDirectorySync();
      }
    });
  }

  // ==========================================================================
  // 11. RENDER THẺ QUẢN LÝ NỘI THẤT CỐ ĐỊNH CĂN HỘ (PHẦN 2)
  // ==========================================================================
  function renderUnitCard() {
    createPanels();
    const core = getCore();
    if (!uiState.open || !uiState.buildingId || !uiState.unitId || !core) {
      unitCardEl.hidden = true;
      return;
    }

    const building = core.getBuildingSnapshot(uiState.buildingId);
    const unit = building?.units.find((u) => u.unitId === uiState.unitId);
    if (!building || !building.unlocked || !unit) {
      unitCardEl.hidden = true;
      return;
    }

    unitCardEl.hidden = false;

    const scaleMeta = UNIT_SCALE_LABELS[unit.unitType] || UNIT_SCALE_LABELS.single_studio;
    const hourlyRent = unit.actualHourlyRent > 0 ? unit.actualHourlyRent : unit.listedHourlyRent;
    const isRentJumping = Date.now() < uiState.rentJumpUntil;
    const rentCaption = unit.actualHourlyRent > 0 ? 'đang thu' : 'dự kiến';

    // Danh sách cư dân đang ở
    let tenantsHtml = '';
    if (unit.tenants.length > 0) {
      tenantsHtml = unit.tenants
        .map((t) => {
          const avatarUrl = getResidentAvatarUrl(t);
          return `
            <span class="hr-tenant-pill">
              <img class="hr-tenant-avatar" src="${avatarUrl}" alt="${escapeHtml(t.name)}" />
              <span>${escapeHtml(t.name)}</span>
              <span class="hr-rank-tag">Hạng ${escapeHtml(t.rank)}</span>
            </span>
          `;
        })
        .join('');
    } else {
      tenantsHtml = `<span class="hr-vacant-inline">☁️ Chưa có cư dân</span>`;
    }

    const canAddMoreTenants = unit.tenantCount < unit.maxTenants;
    const recruitBtnHtml = canAddMoreTenants
      ? `<button type="button" class="hr-btn hr-btn-sky hr-btn-sm" id="hrBtnQuickRecruit">
           ${unit.tenantCount === 0 ? '+ Đón cư dân' : '+ Ghép đôi'}
         </button>`
      : unit.isCoupleOccupied
        ? `<span class="hr-slot-gain">💕 +${Math.round((unit.rentBreakdown.coupleMultiplier - 1) * 100)}% cặp đôi</span>`
        : '';

    const collectBtnHtml =
      unit.pendingCoins > 0
        ? `<button type="button" class="hr-btn hr-btn-warm hr-btn-sm" id="hrBtnCollectUnit">
             🪙 Thu +${formatNumber(unit.pendingCoins)}
           </button>`
        : '';

    // Thanh tiến trình tiện nghi (mốc tối đa theo loại phòng)
    const maxComfortTarget = unit.unitType === 'ritzy_luxury' ? 240 : unit.unitType === 'couple_apartment' ? 160 : 110;
    const comfortPct = Math.min(100, Math.round((unit.comfortScore / maxComfortTarget) * 100));
    const ranksHtml = ['D', 'C', 'B', 'A']
      .map((rk) => {
        const info = unit.rankEligibility?.[rk];
        const unlocked = Boolean(info?.unlocked);
        return `
          <span class="hr-milestone-chip ${unlocked ? 'is-open' : ''}" title="${escapeHtml(info?.reasons?.join(' · ') || 'Đã mở khóa')}">
            ${unlocked ? '✓' : '·'} Hạng ${rk}
          </span>
        `;
      })
      .join('');

    // Tab lọc khu vực phòng (Ritzy: Tất cả, Phòng ngủ, Phòng khách, Bếp, WC)
    const presetTabs = ZONE_FILTER_PRESETS[unit.unitType] || [];
    const zoneTabsHtml = presetTabs.length
      ? `
        <div class="hr-zone-tabs" role="tablist" aria-label="Lọc theo khu vực phòng">
          ${presetTabs
            .map(
              (tab) => `
                <button
                  type="button"
                  class="hr-zone-tab ${uiState.zoneFilter === tab.id ? 'is-active' : ''}"
                  data-hr-zone="${escapeHtml(tab.id)}"
                  role="tab"
                  aria-selected="${String(uiState.zoneFilter === tab.id)}"
                >
                  ${escapeHtml(tab.label)}
                </button>
              `
            )
            .join('')}
        </div>
      `
      : '';

    // Lọc danh sách nội thất theo tab đang chọn
    const visibleSlots =
      uiState.zoneFilter === 'all'
        ? unit.slots
        : unit.slots.filter((s) => s.zoneId === uiState.zoneFilter);

    const playerCoins = getPlayerCoins();

    const slotsHtml = visibleSlots
      .map((slot) => {
        const isSelected = uiState.selectedSlotId === slot.id;
        const isFlashing = uiState.justUpgradedSlotId === slot.id;

        let actionHtml = '';
        if (slot.isMaxed || !slot.nextTier) {
          actionHtml = `<button type="button" class="hr-btn hr-btn-max" disabled>★ Tối đa</button>`;
        } else {
          const cost = slot.nextTier.cost;
          const canAfford = playerCoins >= cost;
          const verb = slot.level === 0 ? `Lắp Lv.1` : `Nâng cấp Lv.${slot.nextTier.level}`;
          actionHtml = `
            <button
              type="button"
              class="hr-btn hr-btn-upgrade ${canAfford ? '' : 'is-poor'}"
              data-hr-upgrade="${escapeHtml(slot.id)}"
              title="Trừ ${formatNumber(cost)} xu & ôn 1 từ vựng đến hạn trong srs.js"
            >
              <span>${verb}</span>
              <span class="hr-btn-cost">🪙 ${formatNumber(cost)} · 1 từ</span>
            </button>
          `;
        }

        const gainText = slot.nextTier
          ? `→ +${slot.deltaComfort} tiện nghi · +${formatNumber(slot.deltaRentPerHour)} xu/giờ`
          : `✨ Đã đạt chất lượng cao nhất (${slot.currentTier.comfort} đ tiện nghi)`;

        return `
          <div
            class="hr-slot-row ${isSelected ? 'is-selected' : ''} ${isFlashing ? 'is-upgraded-flash' : ''}"
            data-hr-slot="${escapeHtml(slot.id)}"
          >
            <div class="hr-slot-icon" aria-hidden="true">${slot.icon}</div>
            <div class="hr-slot-info">
              <div class="hr-slot-top">
                <span class="hr-slot-name">${escapeHtml(slot.name)}</span>
                <span class="hr-lv-pill lv-${slot.level}">Lv.${slot.level}/${slot.maxLevel}</span>
              </div>
              <div class="hr-slot-tier-desc">${escapeHtml(slot.currentTier.tierName)}</div>
              <div class="hr-slot-gain">${escapeHtml(gainText)}</div>
            </div>
            <div>${actionHtml}</div>
          </div>
        `;
      })
      .join('');

    unitCardEl.innerHTML = `
      <div class="hr-card-head">
        <div class="hr-card-top-row">
          <div class="hr-card-title-group">
            <span class="hr-room-name">${escapeHtml(unit.roomCode)}</span>
            <span class="hr-scale-pill" style="background:${scaleMeta.badgeBg};color:${scaleMeta.badgeInk};">
              ${escapeHtml(scaleMeta.label)}
            </span>
            ${
              unit.suiteTag
                ? `<span class="hr-scale-pill" style="background:#FFF3C4;color:#7B541D;">👑 ${escapeHtml(unit.suiteTag)}</span>`
                : ''
            }
            <span class="hr-rent-badge ${isRentJumping ? 'is-jumping' : ''}" title="Tiền thuê mỗi giờ (${rentCaption})">
              🪙 +${formatNumber(hourlyRent)} xu/giờ
            </span>
          </div>
          <button type="button" class="hr-icon-close" id="hrBtnCloseUnit" title="Ẩn thẻ phòng" aria-label="Đóng thẻ phòng">✕</button>
        </div>

        <div class="hr-tenant-strip">
          <div class="hr-tenant-list">${tenantsHtml}</div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${collectBtnHtml}
            ${recruitBtnHtml}
          </div>
        </div>

        <div class="hr-comfort-wrap">
          <div class="hr-comfort-label">
            <span>🛋️ Tiến trình tiện nghi (${unit.installedCount}/${unit.totalSlots} món · ${unit.completionPercent}%)</span>
            <span><strong>${unit.comfortScore}</strong> điểm</span>
          </div>
          <div class="hr-comfort-track">
            <div class="hr-comfort-fill" style="width:${comfortPct}%"></div>
          </div>
          <div class="hr-rank-milestones">${ranksHtml}</div>
        </div>
      </div>

      ${zoneTabsHtml}

      <div class="hr-slot-list" id="hrSlotList">
        ${slotsHtml}
      </div>
    `;

    // Gắn sự kiện thẻ căn hộ
    unitCardEl.querySelector('#hrBtnCloseUnit')?.addEventListener('click', closeUnitCard);
    unitCardEl.querySelector('#hrBtnQuickRecruit')?.addEventListener('click', () => {
      handleQuickRecruit(building.id, unit.unitId);
    });
    unitCardEl.querySelector('#hrBtnCollectUnit')?.addEventListener('click', () => {
      const res = core.collectUnitRent(building.id, unit.unitId);
      if (res.ok) {
        renderAll();
        refreshCityDirectorySync();
      }
    });

    unitCardEl.querySelectorAll('[data-hr-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.zoneFilter = btn.dataset.hrZone;
        renderUnitCard();
      });
    });

    unitCardEl.querySelectorAll('[data-hr-slot]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-hr-upgrade]')) return;
        selectFurnitureSlot(row.dataset.hrSlot);
      });
    });

    unitCardEl.querySelectorAll('[data-hr-upgrade]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        handleUpgradeSlot(building.id, unit.unitId, btn.dataset.hrUpgrade);
      });
    });
  }

  function renderAll() {
    renderFloorRail();
    renderUnitCard();
    syncRendererSelection();
  }

  // ==========================================================================
  // 12. ĐỒNG BỘ TỰ ĐỘNG 3 TÒA NHÀ CAO TẦNG VÀO city-directory.js (PHẦN 3)
  // ==========================================================================
  function buildHighriseDirectoryItems() {
    const core = getCore();
    if (!core) return [];

    return core.getAllBuildings().map((b) => {
      const tenants = [];
      (b.units || []).forEach((u) => {
        (u.tenants || []).forEach((t) => tenants.push(t));
      });

      const rentPerHour =
        b.totalActualHourlyRent > 0 ? b.totalActualHourlyRent : b.totalListedHourlyRent;

      return {
        id: b.id,
        name: b.name,
        shortName: b.shortName,
        kind: 'highrise',
        tier: b.tier,
        unlocked: b.unlocked,
        unlockCost: b.unlockCost,
        unlockCheck: b.unlockCheck,
        currentTotalFloors: b.currentTotalFloors,
        maxTotalFloors: b.maxTotalFloors,
        totalUnits: b.totalUnits,
        occupiedUnits: b.occupiedUnits,
        totalComfort: b.totalComfort,
        level: b.currentTotalFloors,
        maxLevel: b.maxTotalFloors,
        residents: tenants,
        rentPerHour,
        pos: b.plot?.worldPos || { x: 1180, y: 420 },
        zoom: b.tier === 3 ? 1.28 : 1.44,
        palette: b.palette,
        rawBuilding: b,
      };
    });
  }

  function injectHighrisesIntoCityDirectory() {
    const modal = document.getElementById('cityDirectoryModal');
    const core = getCore();
    if (!modal || !core) return;

    const hrItems = buildHighriseDirectoryItems();

    // Cập nhật số lượng tab "Tòa nhà dân cư"
    const countResEl = modal.querySelector('#cdCountRes');
    if (countResEl) {
      const baseCount = Number(countResEl.dataset.baseCount) || Number(countResEl.textContent) || 6;
      if (!countResEl.dataset.baseCount) {
        countResEl.dataset.baseCount = String(baseCount);
      }
      countResEl.textContent = String(baseCount + hrItems.length);
    }

    if (modal.hidden) return;

    const resTabBtn = modal.querySelector('[data-cd-tab="residential"]');
    const isResTabActive = Boolean(resTabBtn && resTabBtn.classList.contains('is-active'));
    if (!isResTabActive) return;

    const bodyEl = modal.querySelector('#cdListBody');
    const summaryEl = modal.querySelector('#cdSummaryStrip');
    if (!bodyEl) return;

    // Xóa node cũ (tránh nhân bản khi refresh)
    bodyEl.querySelectorAll('[data-hr-cd-node="1"]').forEach((el) => el.remove());

    // Dòng tiêu đề phân khu gọn gàng
    const divider = document.createElement('div');
    divider.className = 'hr-cd-divider';
    divider.dataset.hrCdNode = '1';
    divider.innerHTML = `<span>🏙️ Chung cư cao tầng (3 tòa mở rộng)</span>`;
    bodyEl.appendChild(divider);

    hrItems.forEach((item) => {
      const b = item.rawBuilding;
      const row = document.createElement('article');
      row.className = `cd-row ${b.unlocked ? '' : b.unlockCheck?.ok ? 'is-ready-unlock' : 'is-locked'}`;
      row.dataset.hrCdNode = '1';
      row.dataset.resId = b.id;

      let residentHtml = '';
      if (!b.unlocked) {
        residentHtml = `<span class="cd-vacant-pill">🔒 Chưa mở · ${formatNumber(b.unlockCost)} xu</span>`;
      } else if (item.residents.length > 0) {
        const shown = item.residents.slice(0, 3);
        const extra = item.residents.length - shown.length;
        const imgs = shown
          .map((r) => {
            const url = getResidentAvatarUrl(r);
            return `<img class="cd-sticker-img" src="${url}" alt="${escapeHtml(r.name)}" title="${escapeHtml(r.name)}" />`;
          })
          .join('');
        const label =
          shown.map((r) => r.name).join(', ') + (extra > 0 ? ` +${extra}` : '');
        residentHtml = `
          <div class="cd-sticker-group">
            <span class="cd-sticker-stack">${imgs}</span>
            <span class="cd-resident-names">${escapeHtml(label)}</span>
          </div>
        `;
      } else {
        residentHtml = `<span class="cd-vacant-pill">☁️ Đang trống (${b.occupiedUnits}/${b.totalUnits} căn)</span>`;
      }

      const scaleLabel = UNIT_SCALE_LABELS[b.unitType]?.label || 'Cao tầng';

      row.innerHTML = `
        <div class="cd-thumb">
          ${renderHighriseThumbSvg(b)}
          ${!b.unlocked ? '<span class="cd-lock-corner" aria-hidden="true">🔒</span>' : ''}
        </div>
        <div class="cd-info">
          <div class="cd-row-top">
            <span class="cd-name">${escapeHtml(b.name)}</span>
            <span class="cd-level-pill">${b.currentTotalFloors} tầng · ${b.totalUnits} căn</span>
            <span class="hr-cd-tag">${escapeHtml(scaleLabel)}</span>
            <span class="cd-rent-pill">● +${formatNumber(item.rentPerHour)} xu/giờ</span>
          </div>
          <div class="cd-resident-line">
            ${residentHtml}
          </div>
        </div>
        <div class="cd-actions">
          <button type="button" class="cd-btn cd-btn-view" data-hr-cd-view="${escapeHtml(b.id)}">
            🔍 Xem
          </button>
          ${
            !b.unlocked
              ? `<button type="button" class="cd-btn cd-btn-unlock ${b.unlockCheck?.ok ? 'is-ready' : ''}" data-hr-cd-unlock="${escapeHtml(b.id)}">
                   ${b.unlockCheck?.ok ? '✨ Mở khóa' : '🔒 Mở khóa'}
                 </button>`
              : ''
          }
        </div>
      `;

      row.querySelector('[data-hr-cd-view]')?.addEventListener('click', () => {
        global.CityDirectory?.close?.();
        focusBuilding(b.id, { floor: b.unlocked ? 1 : 0 });
      });

      row.querySelector('[data-hr-cd-unlock]')?.addEventListener('click', () => {
        const res = core.unlockBuilding(b.id);
        if (!res.ok) {
          toast(res.reason || 'Chưa đủ điều kiện mở khóa tòa nhà.', 'peach');
          return;
        }
        injectHighrisesIntoCityDirectory();
      });

      bodyEl.appendChild(row);
    });

    // Cập nhật lại dải thống kê tổng ở đầu tab "Tòa nhà dân cư"
    if (summaryEl) {
      const baseRes =
        typeof global.CityDirectory?._origGetResidentialList === 'function'
          ? global.CityDirectory._origGetResidentialList()
          : [];
      const totalHouses = baseRes.length + hrItems.length;
      const occupiedHouses =
        baseRes.filter((h) => (h.residents || []).length > 0).length +
        hrItems.filter((h) => h.residents.length > 0).length;
      const totalRent =
        baseRes.reduce((sum, h) => sum + (Number(h.rentPerHour) || 0), 0) +
        hrItems.reduce((sum, h) => sum + (Number(h.rentPerHour) || 0), 0);

      summaryEl.innerHTML = `
        <div class="cd-summary-pills">
          <span class="cd-mini-stat">🏡 Có cư dân: ${occupiedHouses}/${totalHouses}</span>
          <span class="cd-mini-stat">🪙 Tổng thuê: +${formatNumber(totalRent)} xu/giờ</span>
        </div>
        <span class="cd-shortcut-hint">Phím 1 / 2 đổi tab · Esc đóng</span>
      `;
    }
  }

  function refreshCityDirectorySync() {
    if (global.CityDirectory && global.CityDirectory.isOpen?.()) {
      injectHighrisesIntoCityDirectory();
    } else {
      // Vẫn cập nhật số đếm tab ẩn nếu modal đã được dựng
      const modal = document.getElementById('cityDirectoryModal');
      if (modal) injectHighrisesIntoCityDirectory();
    }
  }

  function hookCityDirectory() {
    const cd = global.CityDirectory;
    if (!cd || cd._highriseUiHooked) return false;
    cd._highriseUiHooked = true;

    // Lưu bản gốc để cộng tổng chính xác
    if (typeof cd.getResidentialList === 'function') {
      cd._origGetResidentialList = cd.getResidentialList.bind(cd);
      cd.getResidentialList = function () {
        return [...cd._origGetResidentialList(), ...buildHighriseDirectoryItems()];
      };
    }

    if (typeof cd.open === 'function') {
      const origOpen = cd.open.bind(cd);
      cd.open = function (tab) {
        const out = origOpen(tab);
        injectHighrisesIntoCityDirectory();
        return out;
      };
    }

    if (typeof cd.switchTab === 'function') {
      const origSwitch = cd.switchTab.bind(cd);
      cd.switchTab = function (tabName) {
        const out = origSwitch(tabName);
        injectHighrisesIntoCityDirectory();
        return out;
      };
    }

    if (typeof cd.refresh === 'function') {
      const origRefresh = cd.refresh.bind(cd);
      cd.refresh = function () {
        const out = origRefresh();
        injectHighrisesIntoCityDirectory();
        return out;
      };
    }

    if (typeof cd.flyToBuilding === 'function') {
      const origFly = cd.flyToBuilding.bind(cd);
      cd.flyToBuilding = function (id) {
        const core = getCore();
        if (core && core.getBuildingSnapshot(id)) {
          cd.close?.();
          focusBuilding(id);
          return;
        }
        return origFly(id);
      };
    }

    // MutationObserver dự phòng nếu city-directory.js tự re-render từ sự kiện nội bộ
    const modal = document.getElementById('cityDirectoryModal');
    if (modal && typeof MutationObserver !== 'undefined') {
      let scheduled = false;
      const scheduleInject = () => {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(() => {
          scheduled = false;
          injectHighrisesIntoCityDirectory();
        });
      };

      const bodyEl = modal.querySelector('#cdListBody');
      const obs = new MutationObserver((mutations) => {
        const hasExternalChange = mutations.some((m) =>
          Array.from(m.addedNodes || []).some((n) => !(n instanceof HTMLElement && n.dataset.hrCdNode === '1'))
        );
        if (hasExternalChange) scheduleInject();
      });
      if (bodyEl) obs.observe(bodyEl, { childList: true });

      const modalObs = new MutationObserver(() => {
        if (!modal.hidden) scheduleInject();
      });
      modalObs.observe(modal, { attributes: true, attributeFilter: ['hidden'] });
    }

    injectHighrisesIntoCityDirectory();
    return true;
  }

  // ==========================================================================
  // 13. LẮNG NGHE CLICK TRÊN CANVAS, PHÍM TẮT & SỰ KIỆN TOÀN CỤC
  // ==========================================================================
  function bindCanvasInteractions() {
    const canvas = getGameCanvas();
    if (!canvas || canvas._highriseUiBound) return;
    canvas._highriseUiBound = true;

    let downX = 0;
    let downY = 0;
    let downTime = 0;

    canvas.addEventListener(
      'pointerdown',
      (e) => {
        cancelCameraFlight();
        downX = e.clientX;
        downY = e.clientY;
        downTime = performance.now();
      },
      { passive: true }
    );

    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;

      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsed = performance.now() - downTime;
      if (dist > 8 || elapsed > 420) return;

      const hit = hitTestHighriseAtClient(e.clientX, e.clientY);
      if (hit && hit.buildingId) {
        focusBuilding(hit.buildingId, {
          floor: hit.floor,
          unitId: hit.unitId,
        });
      }
    });

    canvas.addEventListener('wheel', cancelCameraFlight, { passive: true });
  }

  function bindGlobalEvents() {
    // Hủy camera glide nếu người chơi nhấn phím mũi tên (giữ nguyên điều khiển camera gốc)
    global.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        cancelCameraFlight();
        return;
      }

      if (global.CozyBridge?.isAnyModalOpen?.()) return;
      if (isTyping || !uiState.open) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        if (uiState.unitId) closeUnitCard();
        else closeAll();
        return;
      }

      // Phím 1–5 lọc nhanh khu vực phòng khi đang mở thẻ căn hộ
      if (uiState.unitId && ['1', '2', '3', '4', '5'].includes(e.key)) {
        const core = getCore();
        const unit = core?.getUnitSnapshot(uiState.buildingId, uiState.unitId);
        const tabs = unit ? ZONE_FILTER_PRESETS[unit.unitType] || [] : [];
        const targetTab = tabs[Number(e.key) - 1];
        if (targetTab) {
          e.preventDefault();
          uiState.zoneFilter = targetTab.id;
          renderUnitCard();
        }
      }
    });

    // Đồng bộ khi người chơi bấm Xem từ sự kiện cameraFocusBuilding
    global.CozyBridge?.on?.('cameraFocusBuilding', (payload) => {
      if (payload?.id && getCore()?.getBuildingSnapshot(payload.id)) {
        focusBuilding(payload.id);
      }
    });

    global.CozyBridge?.on?.('stateChange', () => {
      if (uiState.open) renderAll();
    });

    // Cập nhật tự động khi dữ liệu HighriseCore thay đổi
    const core = getCore();
    if (core && typeof core.on === 'function') {
      [
        'furnitureUpgraded',
        'floorExpanded',
        'buildingUnlocked',
        'lobbyUpgraded',
        'residentAssigned',
        'residentRemoved',
        'rentCollected',
        'rentAccrued',
      ].forEach((evt) => {
        core.on(evt, () => {
          if (uiState.open) renderAll();
          refreshCityDirectorySync();
        });
      });
    }

    // Hoàn tiền an toàn nếu đóng trang giữa chừng lúc đang mở thử thách từ vựng
    global.addEventListener('beforeunload', () => {
      refundPendingPaymentIfAny(true);
    });
  }

  function init() {
    injectStyles();
    createPanels();
    ensureOverlayCanvas();
    bindCanvasInteractions();
    bindGlobalEvents();

    // Thử móc vào CityDirectory ngay và thử lại sau 300ms nếu file nạp sau
    if (!hookCityDirectory()) {
      setTimeout(hookCityDirectory, 300);
      setTimeout(hookCityDirectory, 1000);
    }

    // Đề phòng canvas được tạo động sau DOMContentLoaded
    if (!getGameCanvas()) {
      setTimeout(bindCanvasInteractions, 400);
    }
  }

  // ==========================================================================
  // 14. XUẤT GLOBAL API: window.HighriseUI
  // ==========================================================================
  global.HighriseUI = {
    focusBuilding,
    selectFloor,
    selectUnit,
    selectFurnitureSlot,
    upgradeSlot: handleUpgradeSlot,
    expandFloor: handleExpandFloor,
    triggerUpgradeSparkles,
    closeUnitCard,
    close: closeAll,
    refresh: () => {
      renderAll();
      refreshCityDirectorySync();
    },
    getState: () => ({ ...uiState }),
    syncCityDirectory: injectHighrisesIntoCityDirectory,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
