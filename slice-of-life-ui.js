/**
 * ============================================================================
 * COZY APARTMENT — GIAO DIỆN TÂM SỰ & SỔ LƯU BÚT CƯ DÂN (slice-of-life-ui.js)
 * ============================================================================
 * Module UI & tương tác độc lập hoàn toàn (chỉ cần nhúng <script src="slice-of-life-ui.js"></script>).
 * Tích hợp tự động với:
 *   - window.SliceOfLifeData (slice-of-life-data.js)
 *   - window.ChibiSprites    (sprites.js — Avatar sticker viền trắng 3px)
 *   - window.SRS & window.CozyBridge (srs.js — Thử thách giải 1 từ vựng SRS)
 *   - window.TownEngine / window.BuildingEngine / window.ResidentsEngine (nếu có)
 *
 * Lưu trữ độ gắn kết & lưu bút kỷ niệm tại localStorage: `cozy_slice_of_life_ui_v1`
 * API toàn cục: `window.SliceOfLifeUI`
 */
(function (global) {
  'use strict';

  const UI_STORAGE_KEY = 'cozy_slice_of_life_ui_v1';
  const STYLE_ELEMENT_ID = 'cozy-slice-of-life-ui-styles';
  const MAX_AMBIENT_KEEPSAKES = 60;
  const PROXIMITY_RADIUS_PX = 66;
  const PROXIMITY_REARM_PX = 96;
  const PROXIMITY_DISMISS_COOLDOWN_MS = 25000;
  const AMBIENT_REFRESH_MS = 3 * 60 * 1000;
  const BOND_POINTS_PER_SHARE = 25;
  const HEARTS_REWARD_PER_SHARE = 8;

  // Nhãn hiển thị thân thiện chuẩn cho 4 nhóm cư dân
  const ARCHETYPE_UI = Object.freeze({
    student: {
      label: 'Sinh viên',
      icon: '📖',
      bg: '#E9F4E5',
      border: '#8DB882',
      avatarBg: '#EDF5EA',
      bubbleIcon: 'book',
      sprites: ['student', 'cozyguy', 'streamer', 'artist', 'idol'],
    },
    office_worker: {
      label: 'Văn phòng',
      icon: '💼',
      bg: '#E6F0FA',
      border: '#88A9C7',
      avatarBg: '#EAF2FA',
      bubbleIcon: 'letter',
      sprites: ['officeLady', 'developer', 'manager', 'foodCritic', 'vipBusinessman'],
    },
    retiree: {
      label: 'Người lớn tuổi',
      icon: '🍵',
      bg: '#FBF1DF',
      border: '#D6A86E',
      avatarBg: '#FAF0DF',
      bubbleIcon: 'tea',
      sprites: ['grandma', 'baker', 'manager'],
    },
    young_couple: {
      label: 'Cặp đôi',
      icon: '💗',
      bg: '#FCEBF0',
      border: '#E59AA9',
      avatarBg: '#FDEEF2',
      bubbleIcon: 'heart',
      sprites: ['milkTeaLady', 'musician', 'lady', 'cozyguy', 'handyman', 'gymCoach'],
    },
  });

  const AMENITY_TRIGGERS = new Set([
    'upgrade_ac',
    'upgrade_bed',
    'upgrade_kitchen',
    'upgrade_desk',
    'facility_eatery',
    'facility_cafe',
    'facility_park',
  ]);

  const TRIGGER_META = Object.freeze({
    upgrade_ac: { label: 'Điều hòa mát rượi', icon: '❄️', bubble: 'heart', category: 'amenities' },
    upgrade_bed: { label: 'Chiếc đệm êm ái', icon: '🛏️', bubble: 'heart', category: 'amenities' },
    upgrade_kitchen: { label: 'Góc bếp ấm cúng', icon: '🥘', bubble: 'tea', category: 'amenities' },
    upgrade_desk: { label: 'Góc bàn học mới', icon: '📖', bubble: 'book', category: 'amenities' },
    facility_eatery: { label: 'Quán ăn dưới nhà', icon: '🍲', bubble: 'tea', category: 'amenities' },
    facility_cafe: { label: 'Quán cà phê sảnh', icon: '☕', bubble: 'tea', category: 'amenities' },
    facility_park: { label: 'Công viên xanh mát', icon: '🌿', bubble: 'tea', category: 'amenities' },
    midnight_moment: { label: 'Tâm sự đêm khuya', icon: '🌙', bubble: 'letter', category: 'midnight' },
    ambient_life: { label: 'Lời nhắn thường ngày', icon: '💌', bubble: 'letter', category: 'all' },
  });

  // ==========================================================================
  // 1. LƯU TRỮ TRẠNG THÁI GẮN KẾT & LƯU BÚT KỶ NIỆM
  // ==========================================================================
  function createDefaultUiStore() {
    return {
      version: 1,
      bonds: {},
      keepsakes: {},
      ambientEntries: [],
      lastFilter: 'all',
    };
  }

  function loadUiStore() {
    const fallback = createDefaultUiStore();
    try {
      const raw = global.localStorage.getItem(UI_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;
      return {
        version: 1,
        bonds: parsed.bonds && typeof parsed.bonds === 'object' ? parsed.bonds : {},
        keepsakes: parsed.keepsakes && typeof parsed.keepsakes === 'object' ? parsed.keepsakes : {},
        ambientEntries: Array.isArray(parsed.ambientEntries)
          ? parsed.ambientEntries.slice(0, MAX_AMBIENT_KEEPSAKES)
          : [],
        lastFilter: ['all', 'amenities', 'midnight'].includes(parsed.lastFilter)
          ? parsed.lastFilter
          : 'all',
      };
    } catch {
      return fallback;
    }
  }

  let uiStore = loadUiStore();

  function saveUiStore() {
    try {
      global.localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(uiStore));
    } catch {
      /* Bỏ qua nếu bộ nhớ trình duyệt đầy */
    }
  }

  function getBondInfo(residentId) {
    const id = String(residentId || 'guest');
    const b = uiStore.bonds[id] || { points: 0, sharedCount: 0, lastSharedAt: 0 };
    const level = Math.min(10, Math.floor(b.points / 50) + 1);
    return { ...b, level };
  }

  function addBondPoints(residentId, points, meta = {}) {
    const id = String(residentId || 'guest');
    const current = uiStore.bonds[id] || { points: 0, sharedCount: 0, lastSharedAt: 0 };
    current.points = Math.max(0, (Number(current.points) || 0) + points);
    current.sharedCount = (Number(current.sharedCount) || 0) + 1;
    current.lastSharedAt = Date.now();
    uiStore.bonds[id] = current;

    if (meta.reviewId) {
      uiStore.keepsakes[meta.reviewId] = {
        collectedAt: Date.now(),
        wordSolved: meta.wordSolved || '',
        bondGain: points,
        residentId: id,
        residentName: meta.residentName || '',
      };
    }

    saveUiStore();
    return getBondInfo(id);
  }

  // ==========================================================================
  // 2. TIỆN ÍCH CHUNG & CHUẨN HÓA DỮ LIỆU
  // ==========================================================================
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hashString(str) {
    const s = String(str || '');
    let h = 0;
    for (let i = 0; i < s.length; i += 1) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function getDataApi() {
    return global.SliceOfLifeData || null;
  }

  function getSpritesApi() {
    return global.ChibiSprites || null;
  }

  function getBridgeApi() {
    return global.CozyBridge || null;
  }

  function getSrsApi() {
    return global.SRS || null;
  }

  function getArchetypeUi(archetypeId) {
    return ARCHETYPE_UI[archetypeId] || ARCHETYPE_UI.student;
  }

  function inferResidentArchetype(resident) {
    const dataApi = getDataApi();
    if (!resident) return 'student';
    if (resident.archetypeId && ARCHETYPE_UI[resident.archetypeId]) {
      return resident.archetypeId;
    }
    if (dataApi && typeof dataApi.inferArchetype === 'function') {
      return dataApi.inferArchetype(resident);
    }
    const seed = resident.id || resident.residentId || resident.name || 'guest';
    const keys = Object.keys(ARCHETYPE_UI);
    return keys[hashString(seed) % keys.length];
  }

  function resolveSpriteId(resident, archetypeId) {
    const sprites = getSpritesApi();
    const validIds = new Set(
      sprites && Array.isArray(sprites.CHARACTER_CONFIG)
        ? sprites.CHARACTER_CONFIG.map((c) => c.id)
        : []
    );

    const candidates = [
      resident?.spriteId,
      resident?.charId,
      resident?.characterId,
      resident?.avatarId,
      resident?.sprite,
      resident?.skinId,
    ];
    for (const cand of candidates) {
      if (cand && (validIds.size === 0 || validIds.has(cand))) {
        return cand;
      }
    }

    const archUi = getArchetypeUi(archetypeId || inferResidentArchetype(resident));
    const pool = archUi.sprites.filter((id) => validIds.size === 0 || validIds.has(id));
    const seed = resident?.id || resident?.residentId || resident?.name || 'resident';
    if (pool.length) {
      return pool[hashString(seed) % pool.length];
    }
    return 'student';
  }

  function getCurrentGameHour() {
    const eng = getDetectedEngine();
    const candidates = [
      eng?.gameHour,
      eng?.hour,
      eng?.timeOfDay,
      eng?.clock?.hour,
      eng?.time?.hour,
      eng?.state?.gameHour,
      eng?.state?.hour,
      global.MidnightLights?.getHour?.(),
      global.GameClock?.hour,
    ];
    for (const val of candidates) {
      if (Number.isFinite(Number(val))) {
        const n = Number(val);
        return ((n % 24) + 24) % 24;
      }
    }
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  }

  function formatHourLabel(hourVal) {
    const dataApi = getDataApi();
    if (dataApi && typeof dataApi.formatHourLabel === 'function') {
      return dataApi.formatHourLabel(hourVal);
    }
    const h = Number.isFinite(Number(hourVal)) ? ((Number(hourVal) % 24) + 24) % 24 : 12;
    const total = Math.floor(h * 60) % (24 * 60);
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }

  function isMidnightReview(entry) {
    if (!entry) return false;
    if (entry.trigger === 'midnight_moment') return true;
    const h = Number(entry.gameHour);
    if (Number.isFinite(h) && ((h >= 0 && h < 3.25) || h >= 22.5)) return true;
    return false;
  }

  function isAmenityReview(entry) {
    if (!entry) return false;
    return AMENITY_TRIGGERS.has(entry.trigger);
  }

  function getBubbleIconForEntry(entry, archetypeId) {
    if (entry && entry.trigger && TRIGGER_META[entry.trigger]) {
      return TRIGGER_META[entry.trigger].bubble;
    }
    if (entry && isMidnightReview(entry)) return 'letter';
    return getArchetypeUi(archetypeId || entry?.archetypeId).bubbleIcon || 'heart';
  }

  function getTriggerMeta(trigger) {
    return TRIGGER_META[trigger] || TRIGGER_META.ambient_life;
  }

  function formatRoomLabel(roomId) {
    if (!roomId) return '';
    const str = String(roomId).trim();
    if (!str || str === 'default_room') return '';
    if (/^p\.?\s*\d+/i.test(str) || /^phòng/i.test(str)) return str;
    if (/^\d+$/.test(str)) return `P.${str}`;
    return str.replace(/^room[_-]?/i, 'P.');
  }

  function notifyToast(text, tone = 'sage') {
    const bridge = getBridgeApi();
    if (bridge && typeof bridge.toast === 'function') {
      bridge.toast(text, tone);
      return;
    }
    showLocalToast(text, tone);
  }

  // ==========================================================================
  // 3. KẾT NỐI KHÔNG XÂM LẤN VỚI GAME ENGINE & CANVAS
  // ==========================================================================
  let customAdapter = null;
  let lastWorldDrawStamp = 0;

  function getDetectedEngine() {
    if (customAdapter && customAdapter.engine) return customAdapter.engine;
    return (
      global.TownEngine ||
      global.BuildingEngine ||
      global.CozyTown ||
      global.ApartmentGame ||
      global.GameEngine ||
      global.Game ||
      null
    );
  }

  function getGameCanvas() {
    if (customAdapter && customAdapter.canvas) return customAdapter.canvas;
    const eng = getDetectedEngine();
    if (eng?.canvas instanceof HTMLCanvasElement) return eng.canvas;
    if (eng?.ctx?.canvas instanceof HTMLCanvasElement) return eng.ctx.canvas;

    const preferredIds = ['townCanvas', 'gameCanvas', 'buildingCanvas', 'mainCanvas', 'cozyCanvas'];
    for (const id of preferredIds) {
      const el = document.getElementById(id);
      if (el instanceof HTMLCanvasElement) return el;
    }

    const canvases = Array.from(document.querySelectorAll('canvas')).filter(
      (c) => !c.closest('.sol-ui-root') && c.id !== 'solBubbleOverlayCanvas'
    );
    if (!canvases.length) return null;
    canvases.sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight);
    return canvases[0];
  }

  function normalizeResidentRecord(raw, idx = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const id = String(raw.id || raw.residentId || raw.uid || raw.name || `res_${idx}`);
    if (id === 'landlord' || raw.isPlayer || raw.isLandlord || raw.role === 'landlord') {
      return null;
    }
    const archetypeId = inferResidentArchetype(raw);
    const spriteId = resolveSpriteId(raw, archetypeId);
    return {
      raw,
      id,
      name: raw.name || raw.displayName || `Cư dân ${idx + 1}`,
      roomId: raw.roomId || raw.room || raw.unitId || null,
      archetypeId,
      spriteId,
      x: Number.isFinite(raw.x) ? raw.x : Number.isFinite(raw.worldX) ? raw.worldX : null,
      y: Number.isFinite(raw.y) ? raw.y : Number.isFinite(raw.worldY) ? raw.worldY : null,
      screenX: Number.isFinite(raw.screenX) ? raw.screenX : null,
      screenY: Number.isFinite(raw.screenY) ? raw.screenY : null,
      height: Number.isFinite(raw.height) ? raw.height : 80,
      hidden: Boolean(raw.hidden || raw.isAway || raw.visible === false),
    };
  }

  function getActiveResidents() {
    if (customAdapter && typeof customAdapter.getResidents === 'function') {
      const list = customAdapter.getResidents() || [];
      return list.map(normalizeResidentRecord).filter(Boolean);
    }

    const eng = getDetectedEngine();
    const sources = [
      eng?.residents,
      eng?.state?.residents,
      eng?.entities?.residents,
      global.ResidentsEngine?.residents,
      global.ResidentsEngine?.getAll?.(),
      global.Residents?.list,
      global.Residents?.getAll?.(),
      global.ResidentLife?.residents,
    ];

    for (const src of sources) {
      if (Array.isArray(src) && src.length) {
        return src.map(normalizeResidentRecord).filter(Boolean);
      }
    }

    // Fallback từ danh sách phòng nếu mỗi phòng giữ đối tượng resident
    const rooms = eng?.rooms || eng?.state?.rooms || eng?.building?.rooms;
    if (Array.isArray(rooms) && rooms.length) {
      const extracted = [];
      rooms.forEach((rm, i) => {
        if (rm?.resident) {
          extracted.push(
            normalizeResidentRecord(
              {
                ...rm.resident,
                roomId: rm.resident.roomId || rm.id,
                x: Number.isFinite(rm.resident.x) ? rm.resident.x : rm.x,
                y: Number.isFinite(rm.resident.y) ? rm.resident.y : rm.y,
              },
              i
            )
          );
        }
        if (Array.isArray(rm?.residents)) {
          rm.residents.forEach((r, j) => {
            extracted.push(normalizeResidentRecord({ ...r, roomId: r.roomId || rm.id }, i * 4 + j));
          });
        }
      });
      if (extracted.filter(Boolean).length) return extracted.filter(Boolean);
    }

    return [];
  }

  function getLandlordPosition() {
    if (customAdapter && typeof customAdapter.getLandlord === 'function') {
      const p = customAdapter.getLandlord();
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }

    const eng = getDetectedEngine();
    const candidates = [
      eng?.landlord,
      eng?.player,
      eng?.hero,
      eng?.state?.landlord,
      eng?.state?.player,
      global.landlord,
      global.player,
    ];
    for (const c of candidates) {
      if (c && Number.isFinite(c.x) && Number.isFinite(c.y)) {
        return { x: c.x, y: c.y };
      }
    }
    return null;
  }

  function worldToScreen(wx, wy, canvas) {
    if (customAdapter && typeof customAdapter.worldToScreen === 'function') {
      return customAdapter.worldToScreen(wx, wy);
    }

    const eng = getDetectedEngine();
    if (eng && typeof eng.worldToScreen === 'function') {
      const pt = eng.worldToScreen(wx, wy);
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) return pt;
    }

    const cam = eng?.camera || eng?.viewport || null;
    if (cam) {
      const zoom = Number.isFinite(cam.zoom)
        ? cam.zoom
        : Number.isFinite(cam.scale)
          ? cam.scale
          : 1;
      const cx = Number.isFinite(cam.x) ? cam.x : 0;
      const cy = Number.isFinite(cam.y) ? cam.y : 0;
      if (cam.centerOrigin && canvas) {
        const w = canvas.clientWidth || canvas.width;
        const h = canvas.clientHeight || canvas.height;
        return {
          x: (wx - cx) * zoom + w / 2,
          y: (wy - cy) * zoom + h / 2,
        };
      }
      const ox = Number.isFinite(cam.offsetX) ? cam.offsetX : 0;
      const oy = Number.isFinite(cam.offsetY) ? cam.offsetY : 0;
      return {
        x: (wx - cx) * zoom + ox,
        y: (wy - cy) * zoom + oy,
      };
    }

    return { x: wx, y: wy };
  }

  function getCameraZoom() {
    const eng = getDetectedEngine();
    const cam = eng?.camera || eng?.viewport;
    if (cam && Number.isFinite(cam.zoom)) return cam.zoom;
    if (cam && Number.isFinite(cam.scale)) return cam.scale;
    return 1;
  }

  // ==========================================================================
  // 4. QUẢN LÝ TÂM SỰ ĐANG CHỜ (BUBBLE QUEUE) & SỔ LƯU BÚT TỔNG HỢP
  // ==========================================================================
  const residentBubbles = new Map(); // residentId -> { entry, iconType, isUnreadReview, createdAt }
  const dismissedProximity = new Map(); // residentId -> timestamp
  let lastAmbientCycleAt = 0;

  function buildAmbientEntryForResident(resident) {
    const dataApi = getDataApi();
    const hour = getCurrentGameHour();
    const archId = resident.archetypeId || inferResidentArchetype(resident);
    const archUi = getArchetypeUi(archId);
    const activity =
      dataApi && typeof dataApi.getResidentActivity === 'function'
        ? dataApi.getResidentActivity(
            {
              id: resident.id,
              name: resident.name,
              roomId: resident.roomId,
              archetypeId: archId,
            },
            hour
          )
        : null;

    const text =
      (activity && activity.dialogue) ||
      'Hôm nay khu nhà thật yên bình và dễ chịu, cảm ơn chủ nhà luôn chăm chút từng góc nhỏ.';

    const title = activity
      ? activity.label
      : `Góc nhỏ của ${archUi.label.toLowerCase()}`;

    const isMid = (hour >= 0 && hour < 3) || hour >= 22.5;
    return {
      id: `amb_${resident.id}_${Math.floor(hour)}`,
      trigger: isMid ? 'midnight_moment' : 'ambient_life',
      residentId: resident.id,
      residentName: resident.name,
      roomId: resident.roomId || null,
      spriteId: resident.spriteId,
      archetypeId: archId,
      archetypeName: archUi.label,
      icon: activity?.icon || archUi.icon,
      title,
      text,
      rating: 5,
      gameHour: hour,
      gameTimeLabel: formatHourLabel(hour),
      createdAt: Date.now(),
      read: false,
      isAmbient: true,
    };
  }

  function syncResidentBubbles() {
    const dataApi = getDataApi();
    const residents = getActiveResidents();
    const unreadReviews = dataApi ? dataApi.getLatestReviews({ limit: 40, unreadOnly: true }) : [];

    // 1. Gán bong bóng ưu tiên cho các đánh giá ngữ cảnh chưa đọc
    const assignedResidents = new Set();
    for (const rev of unreadReviews) {
      if (uiStore.keepsakes[rev.id]) continue;
      let target = residents.find((r) => r.id === rev.residentId);
      if (!target && rev.roomId) {
        target = residents.find((r) => String(r.roomId) === String(rev.roomId));
      }
      if (!target && residents.length) {
        target =
          residents.find((r) => r.archetypeId === rev.archetypeId && !assignedResidents.has(r.id)) ||
          residents.find((r) => !assignedResidents.has(r.id));
      }
      const key = target ? target.id : rev.residentId;
      if (!key || assignedResidents.has(key)) continue;

      assignedResidents.add(key);
      residentBubbles.set(key, {
        residentId: key,
        spriteId: target ? target.spriteId : resolveSpriteId(rev, rev.archetypeId),
        entry: {
          ...rev,
          residentId: key,
          residentName: target?.name || rev.residentName,
          roomId: target?.roomId || rev.roomId,
        },
        iconType: getBubbleIconForEntry(rev, rev.archetypeId),
        isUnreadReview: true,
        updatedAt: Date.now(),
      });
    }

    // Dọn các bubble cũ đã đọc hoặc đã chia sẻ
    for (const [resId, bubble] of residentBubbles.entries()) {
      if (bubble.isUnreadReview && !assignedResidents.has(resId)) {
        residentBubbles.delete(resId);
      }
    }

    // 2. Giữ tối đa 1–2 cư dân có bong bóng tâm sự đời thường nếu bản đồ đang yên ắng
    const now = Date.now();
    if (residents.length > 0 && residentBubbles.size < 2 && now - lastAmbientCycleAt > 8000) {
      lastAmbientCycleAt = now;
      const available = residents.filter(
        (r) => !r.hidden && !residentBubbles.has(r.id)
      );
      if (available.length) {
        const pick = available[Math.floor(Math.random() * available.length)];
        const ambEntry = buildAmbientEntryForResident(pick);
        if (!uiStore.keepsakes[ambEntry.id]) {
          residentBubbles.set(pick.id, {
            residentId: pick.id,
            spriteId: pick.spriteId,
            entry: ambEntry,
            iconType: getBubbleIconForEntry(ambEntry, pick.archetypeId),
            isUnreadReview: false,
            updatedAt: now,
          });
        }
      }
    }
  }

  function getCombinedFeedEntries() {
    const dataApi = getDataApi();
    const storedReviews = dataApi ? dataApi.getLatestReviews({ limit: 120 }) : [];
    const seen = new Set(storedReviews.map((r) => r.id));
    const extras = (uiStore.ambientEntries || []).filter((e) => e && !seen.has(e.id));

    return [...storedReviews, ...extras].sort(
      (a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)
    );
  }

  function getUnreadBadgeCount() {
    const dataApi = getDataApi();
    const unread = dataApi && typeof dataApi.getUnreadCount === 'function' ? dataApi.getUnreadCount() : 0;
    return unread;
  }

  // ==========================================================================
  // 5. VẼ BONG BÓNG ICON NHỎ XINH TRÊN ĐẦU CƯ DÂN (KHÔNG NHỒI CHỮ)
  // ==========================================================================
  function roundedRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawMiniVectorIcon(ctx, iconType, cx, cy, r) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = 1.45;

    if (iconType === 'heart') {
      // Trái tim hồng pastel
      ctx.fillStyle = '#F28FA4';
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.62);
      ctx.bezierCurveTo(cx - r * 0.95, cy + r * 0.05, cx - r * 0.82, cy - r * 0.78, cx, cy - r * 0.22);
      ctx.bezierCurveTo(cx + r * 0.82, cy - r * 0.78, cx + r * 0.95, cy + r * 0.05, cx, cy + r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.arc(cx - r * 0.3, cy - r * 0.2, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (iconType === 'book') {
      // Quyển sách nhỏ mở xinh
      const w = r * 1.42;
      const h = r * 1.05;
      ctx.fillStyle = '#97C48E';
      roundedRectPath(ctx, cx - w / 2, cy - h / 2, w, h, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF9';
      roundedRectPath(ctx, cx - w * 0.4, cy - h * 0.36, w * 0.8, h * 0.72, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - h * 0.36);
      ctx.lineTo(cx, cy + h * 0.36);
      ctx.stroke();
    } else if (iconType === 'tea') {
      // Tách trà ấm có làn khói mảnh
      ctx.fillStyle = '#A8C69F';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.62, cy - r * 0.08);
      ctx.lineTo(cx + r * 0.48, cy - r * 0.08);
      ctx.quadraticCurveTo(cx + r * 0.45, cy + r * 0.62, cx - r * 0.07, cy + r * 0.62);
      ctx.quadraticCurveTo(cx - r * 0.59, cy + r * 0.62, cx - r * 0.62, cy - r * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Quai tách
      ctx.beginPath();
      ctx.arc(cx + r * 0.52, cy + r * 0.18, r * 0.24, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      // Đĩa lót & hơi trà
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.65, cy + r * 0.74);
      ctx.lineTo(cx + r * 0.55, cy + r * 0.74);
      ctx.stroke();
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = '#9E8577';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.2, cy - r * 0.3);
      ctx.quadraticCurveTo(cx - r * 0.3, cy - r * 0.52, cx - r * 0.14, cy - r * 0.68);
      ctx.moveTo(cx + r * 0.12, cy - r * 0.3);
      ctx.quadraticCurveTo(cx + r * 0.24, cy - r * 0.52, cx + r * 0.08, cy - r * 0.68);
      ctx.stroke();
    } else {
      // Lá thư nhỏ xinh có dấu tim hồng
      const w = r * 1.48;
      const h = r * 1.04;
      ctx.fillStyle = '#FFF3DE';
      roundedRectPath(ctx, cx - w / 2, cy - h / 2, w, h, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 + 1, cy - h / 2 + 1);
      ctx.lineTo(cx, cy + h * 0.08);
      ctx.lineTo(cx + w / 2 - 1, cy - h / 2 + 1);
      ctx.stroke();
      ctx.fillStyle = '#F28FA4';
      ctx.beginPath();
      ctx.arc(cx, cy + h * 0.12, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBubble(ctx, bubbleInfo, x, y, timeMs = Date.now(), scale = 1) {
    if (!ctx || !bubbleInfo) return;
    const phase = hashString(bubbleInfo.residentId || 'b') % 10;
    const bob = Math.sin(timeMs * 0.0042 + phase) * 2.8 * scale;
    const bx = x;
    const by = y + bob;
    const radius = 14.5 * scale;

    ctx.save();

    // Vầng sáng mềm khi có đánh giá mới chưa đọc
    if (bubbleInfo.isUnreadReview) {
      const pulse = 0.28 + 0.16 * Math.sin(timeMs * 0.006 + phase);
      ctx.fillStyle = `rgba(244, 180, 194, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, by, radius + 4.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bóng đổ ấm nhẹ
    ctx.fillStyle = 'rgba(82, 59, 49, 0.14)';
    ctx.beginPath();
    ctx.ellipse(bx, by + radius + 5.5 * scale, radius * 0.55, 2.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Đuôi bong bóng + thân bong bóng nền kem #FFFDF9, viền nâu #523B31
    ctx.fillStyle = '#FFFDF9';
    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = Math.max(1.5, 2 * scale);
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.arc(bx, by, radius, 0.22 * Math.PI, 0.78 * Math.PI, true);
    ctx.lineTo(bx, by + radius + 5.2 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Icon nhỏ xinh duy nhất ở giữa (tuyệt đối không có chữ)
    drawMiniVectorIcon(ctx, bubbleInfo.iconType || 'heart', bx, by, 7.6 * scale);

    // Chấm hồng siêu nhỏ báo tin mới góc trên phải
    if (bubbleInfo.isUnreadReview) {
      ctx.fillStyle = '#E87A90';
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = Math.max(1.2, 1.5 * scale);
      ctx.beginPath();
      ctx.arc(bx + radius * 0.72, by - radius * 0.68, 3.6 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * API tùy chọn để engine game gọi trực tiếp trong vòng lặp world-space.
   */
  function drawAllBubbles(ctx, residentsInput = null, opts = {}) {
    lastWorldDrawStamp = Date.now();
    if (document.body.classList.contains('hud-hidden') && !opts.ignoreHudHidden) return;
    const list = Array.isArray(residentsInput)
      ? residentsInput.map(normalizeResidentRecord).filter(Boolean)
      : getActiveResidents();
    const now = opts.timeMs || Date.now();
    const scale = Number.isFinite(opts.scale) ? opts.scale : 1;

    for (const r of list) {
      if (r.hidden) continue;
      const bubble = residentBubbles.get(r.id);
      if (!bubble) continue;
      const rx = Number.isFinite(r.x) ? r.x : r.screenX;
      const ry = Number.isFinite(r.y) ? r.y : r.screenY;
      if (!Number.isFinite(rx) || !Number.isFinite(ry)) continue;
      const headOffset = (r.height || 80) + 18;
      drawBubble(ctx, bubble, rx, ry - headOffset, now, scale);
    }
  }

  // Lớp Canvas phủ trong suốt tự động bám sát Canvas game (chỉ vẽ khi engine không tự gọi drawAllBubbles)
  let overlayCanvas = null;
  let overlayCtx = null;
  const hitRegions = []; // [{ resident, bubble, sx, sy, r }]

  function ensureOverlayCanvas() {
    if (overlayCanvas && document.body.contains(overlayCanvas)) return overlayCanvas;
    overlayCanvas = document.createElement('canvas');
    overlayCanvas.id = 'solBubbleOverlayCanvas';
    overlayCanvas.setAttribute('aria-hidden', 'true');
    overlayCanvas.style.cssText =
      'position:fixed;left:0;top:0;pointer-events:none;z-index:42;display:block;';
    document.body.appendChild(overlayCanvas);
    overlayCtx = overlayCanvas.getContext('2d');
    return overlayCanvas;
  }

  function renderOverlayFrame(now) {
    const gameCanvas = getGameCanvas();
    if (!gameCanvas) {
      if (overlayCanvas) overlayCanvas.style.display = 'none';
      return;
    }

    const rect = gameCanvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    ensureOverlayCanvas();
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    overlayCanvas.style.display = 'block';
    overlayCanvas.style.left = `${rect.left}px`;
    overlayCanvas.style.top = `${rect.top}px`;
    overlayCanvas.style.width = `${rect.width}px`;
    overlayCanvas.style.height = `${rect.height}px`;

    if (overlayCanvas.width !== targetW || overlayCanvas.height !== targetH) {
      overlayCanvas.width = targetW;
      overlayCanvas.height = targetH;
    }

    overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    overlayCtx.clearRect(0, 0, rect.width, rect.height);
    hitRegions.length = 0;

    if (document.body.classList.contains('hud-hidden')) return;

    const residents = getActiveResidents();
    if (!residents.length) return;

    const zoom = Math.max(0.55, Math.min(1.6, getCameraZoom()));
    const drawnByEngine = Date.now() - lastWorldDrawStamp < 250;

    for (const r of residents) {
      if (r.hidden) continue;
      const bubble = residentBubbles.get(r.id);
      if (!bubble) continue;

      let screenPt = null;
      if (Number.isFinite(r.screenX) && Number.isFinite(r.screenY)) {
        screenPt = { x: r.screenX, y: r.screenY };
      } else if (Number.isFinite(r.x) && Number.isFinite(r.y)) {
        screenPt = worldToScreen(r.x, r.y, gameCanvas);
      }
      if (!screenPt) continue;

      const bubbleX = screenPt.x;
      const bubbleY = screenPt.y - ((r.height || 80) * 0.96 + 18) * zoom;

      // Lưu vùng click (cả bong bóng và thân nhân vật)
      hitRegions.push({
        resident: r,
        bubble,
        bx: bubbleX,
        by: bubbleY,
        br: 22 * Math.max(0.85, zoom),
        cx: screenPt.x,
        cy: screenPt.y - 36 * zoom,
        cr: 30 * Math.max(0.85, zoom),
      });

      if (!drawnByEngine) {
        if (bubbleX < -40 || bubbleX > rect.width + 40 || bubbleY < -40 || bubbleY > rect.height + 40) {
          continue;
        }
        drawBubble(overlayCtx, bubble, bubbleX, bubbleY, now, Math.max(0.8, Math.min(1.15, zoom)));
      }
    }
  }

  // ==========================================================================
  // 6. TỰ ĐỘNG PHÁT HIỆN NÂNG CẤP NỘI THẤT, MỞ QUÁN & NỬA ĐÊM
  // ==========================================================================
  const seenSnapshotLevels = {
    rooms: {},
    facilities: {},
    initialized: false,
  };

  function pollWorldContextDiffs() {
    const dataApi = getDataApi();
    if (!dataApi) return;

    const eng = getDetectedEngine();
    const residents = getActiveResidents();
    const hour = getCurrentGameHour();

    // 1. Kiểm tra khoảnh khắc nửa đêm (00:00–03:00)
    if (dataApi.isMidnightWindow && dataApi.isMidnightWindow(hour)) {
      dataApi.checkMidnightMoments(
        residents.map((r) => ({
          id: r.id,
          name: r.name,
          roomId: r.roomId,
          archetypeId: r.archetypeId,
        })),
        hour
      );
    }

    if (!eng) return;

    // 2. So sánh nâng cấp nội thất trong từng phòng
    const rooms = eng.rooms || eng.state?.rooms || eng.building?.rooms;
    if (Array.isArray(rooms)) {
      rooms.forEach((room) => {
        if (!room || !room.id) return;
        const roomKey = String(room.id);
        const upgrades = room.upgrades || room.furniture || room.items || null;
        if (!upgrades || typeof upgrades !== 'object') return;

        if (!seenSnapshotLevels.rooms[roomKey]) {
          seenSnapshotLevels.rooms[roomKey] = {};
        }

        const roomRes =
          residents.find((r) => String(r.roomId) === roomKey) ||
          (room.resident ? normalizeResidentRecord(room.resident) : null);

        Object.entries(upgrades).forEach(([itemKey, rawVal]) => {
          const lv = typeof rawVal === 'object' && rawVal !== null ? Number(rawVal.level) || 0 : Number(rawVal) || 0;
          const prev = seenSnapshotLevels.rooms[roomKey][itemKey];

          if (seenSnapshotLevels.initialized && Number.isFinite(prev) && lv > prev) {
            dataApi.recordUpgradeContext({
              roomId: roomKey,
              itemType: itemKey,
              level: lv,
              resident: roomRes
                ? {
                    id: roomRes.id,
                    name: roomRes.name,
                    roomId: roomKey,
                    archetypeId: roomRes.archetypeId,
                  }
                : undefined,
              hour,
            });
          }
          seenSnapshotLevels.rooms[roomKey][itemKey] = lv;
        });
      });
    }

    // 3. So sánh tiện ích dưới chân tòa nhà (quán ăn, quán cà phê, công viên)
    const facSource =
      eng.facilities || eng.state?.facilities || eng.shops || eng.state?.shops || eng.street?.facilities;
    if (facSource && typeof facSource === 'object') {
      const entries = Array.isArray(facSource)
        ? facSource.map((f, i) => [f.type || f.id || `fac_${i}`, f.unlocked || f.level || 0])
        : Object.entries(facSource);

      entries.forEach(([facKey, rawVal]) => {
        const lv =
          typeof rawVal === 'boolean'
            ? rawVal
              ? 1
              : 0
            : typeof rawVal === 'object' && rawVal !== null
              ? rawVal.unlocked || rawVal.built
                ? Math.max(1, Number(rawVal.level) || 1)
                : Number(rawVal.level) || 0
              : Number(rawVal) || 0;

        const prev = seenSnapshotLevels.facilities[facKey];
        if (seenSnapshotLevels.initialized && Number.isFinite(prev) && lv > prev) {
          dataApi.recordFacilityContext({
            facilityType: facKey,
            level: lv,
            residents: residents.map((r) => ({
              id: r.id,
              name: r.name,
              roomId: r.roomId,
              archetypeId: r.archetypeId,
            })),
            hour,
          });
        }
        seenSnapshotLevels.facilities[facKey] = lv;
      });
    }

    seenSnapshotLevels.initialized = true;
  }

  // ==========================================================================
  // 7. VẼ AVATAR STICKER VIỀN TRẮNG 3PX TỪ sprites.js
  // ==========================================================================
  function renderStickerAvatar(canvasEl, spriteId, frame = 'idle') {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    const sprites = getSpritesApi();
    if (sprites && typeof sprites.getSprite === 'function') {
      const spriteCanvas = sprites.getSprite(spriteId || 'student', frame, { sticker: true });
      if (spriteCanvas) {
        // Căn giữa trọn vẹn sticker 128x160 (giữ rõ viền trắng 3px)
        const scale = Math.min((w - 6) / spriteCanvas.width, (h - 4) / spriteCanvas.height);
        const dw = spriteCanvas.width * scale;
        const dh = spriteCanvas.height * scale;
        const dx = (w - dw) / 2;
        const dy = (h - dh) / 2 + 2;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(spriteCanvas, dx, dy, dw, dh);
        return;
      }
    }

    // Fallback tối giản nếu sprites.js chưa nạp
    ctx.fillStyle = '#FFE8DA';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ==========================================================================
  // 8. CHÈN CSS COZY PASTEL (#FFFDF9, #523B31, BO GÓC MỀM)
  // ==========================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ELEMENT_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ELEMENT_ID;
    style.textContent = `
      /* === COZY SLICE-OF-LIFE UI === */
      .sol-ui-root {
        --sol-cream: #FFFDF9;
        --sol-cream-soft: #FAF4EA;
        --sol-cream-warm: #F5ECE0;
        --sol-ink: #523B31;
        --sol-ink-muted: #7F6559;
        --sol-sage: #8DB882;
        --sol-sage-deep: #6C9B62;
        --sol-sage-soft: #EAF4E6;
        --sol-pink: #F2A7B8;
        --sol-pink-soft: #FDEEF2;
        --sol-amber: #FFE6A3;
        --sol-amber-soft: #FFF8E3;
        font-family: 'Quicksand', 'Nunito', 'Segoe UI', system-ui, -apple-system, sans-serif;
        color: var(--sol-ink);
      }

      /* Nút "Lưu bút" gọn gàng trên thanh công cụ */
      .sol-toolbar-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 13px;
        background: #FFFDF9;
        color: #523B31;
        border: 2px solid #523B31;
        border-radius: 999px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.16);
        transition: transform 0.14s ease, box-shadow 0.14s ease, background-color 0.14s ease;
        user-select: none;
        white-space: nowrap;
      }
      .sol-toolbar-btn:hover {
        background: #FAF4EA;
        transform: translateY(-1px);
        box-shadow: 0 4px 0 rgba(82, 59, 49, 0.18);
      }
      .sol-toolbar-btn:active {
        transform: translateY(1px);
        box-shadow: 0 1px 0 rgba(82, 59, 49, 0.16);
      }
      .sol-toolbar-btn.is-floating {
        position: fixed;
        top: 14px;
        right: 16px;
        z-index: 65;
      }
      body.hud-hidden .sol-toolbar-btn,
      body.hud-hidden .sol-bottom-card {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      .sol-btn-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: #E87A90;
        color: #FFFDF9;
        border: 1.5px solid #523B31;
        font-size: 11px;
        font-weight: 800;
        transition: transform 0.2s ease;
      }
      .sol-btn-badge.is-empty {
        display: none;
      }
      @keyframes solBadgePop {
        0% { transform: scale(1); }
        45% { transform: scale(1.28); }
        100% { transform: scale(1); }
      }
      .sol-btn-badge.is-pop {
        animation: solBadgePop 0.42s ease;
      }

      /* Thẻ Tâm Sự Cozy ở cạnh dưới màn hình */
      .sol-bottom-card {
        position: fixed;
        left: 50%;
        bottom: 18px;
        transform: translate(-50%, 130%);
        width: min(740px, calc(100vw - 28px));
        background: var(--sol-cream);
        border: 2.5px solid var(--sol-ink);
        border-radius: 22px;
        box-shadow: 0 10px 28px rgba(82, 59, 49, 0.18), 0 4px 0 rgba(82, 59, 49, 0.14);
        padding: 15px 18px;
        z-index: 80;
        opacity: 0;
        pointer-events: none;
        transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease;
      }
      .sol-bottom-card.is-open {
        transform: translate(-50%, 0);
        opacity: 1;
        pointer-events: auto;
      }
      .sol-card-grid {
        display: grid;
        grid-template-columns: 116px 1fr;
        gap: 16px;
        align-items: stretch;
      }
      .sol-card-left {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 10px 8px;
        background: var(--sol-cream-soft);
        border: 2px solid rgba(82, 59, 49, 0.18);
        border-radius: 16px;
        text-align: center;
      }
      .sol-avatar-frame {
        width: 82px;
        height: 92px;
        border-radius: 16px;
        border: 2px solid var(--sol-ink);
        background: #F4E9DC;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        box-shadow: inset 0 -4px 0 rgba(82, 59, 49, 0.06);
      }
      .sol-avatar-canvas {
        width: 76px;
        height: 88px;
        display: block;
      }
      .sol-arch-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 999px;
        border: 1.5px solid var(--sol-ink);
        font-size: 11px;
        font-weight: 800;
        color: var(--sol-ink);
        max-width: 100%;
        white-space: nowrap;
      }
      .sol-time-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--sol-ink-muted);
      }
      .sol-card-right {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
        min-width: 0;
      }
      .sol-card-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sol-res-meta {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
      }
      .sol-res-name {
        font-size: 16px;
        font-weight: 800;
        color: var(--sol-ink);
      }
      .sol-room-tag {
        padding: 2px 8px;
        border-radius: 999px;
        background: var(--sol-cream-warm);
        border: 1.5px solid rgba(82, 59, 49, 0.35);
        font-size: 11px;
        font-weight: 700;
        color: var(--sol-ink);
      }
      .sol-context-tag {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 9px;
        border-radius: 999px;
        background: var(--sol-amber-soft);
        border: 1.5px solid #D9B36C;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--sol-ink);
      }
      .sol-context-tag.is-midnight {
        background: #EFEBF8;
        border-color: #9E8FC7;
      }
      .sol-story-box {
        background: var(--sol-cream-soft);
        border: 1.5px solid rgba(82, 59, 49, 0.16);
        border-radius: 14px;
        padding: 11px 14px;
      }
      .sol-story-title {
        font-size: 13px;
        font-weight: 800;
        color: var(--sol-ink);
        margin: 0 0 4px 0;
      }
      .sol-story-text {
        font-size: 14px;
        line-height: 1.52;
        color: #463229;
        margin: 0;
      }
      .sol-bond-strip {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 12px;
        font-weight: 700;
        color: var(--sol-ink-muted);
      }
      .sol-keepsake-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 9px;
        border-radius: 999px;
        background: var(--sol-pink-soft);
        border: 1.5px solid #E59AA9;
        color: var(--sol-ink);
        font-size: 11.5px;
        font-weight: 800;
      }
      .sol-card-actions {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 9px;
        flex-wrap: wrap;
      }
      .sol-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 9px 15px;
        border-radius: 13px;
        border: 2px solid var(--sol-ink);
        font-family: inherit;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        transition: transform 0.12s ease, box-shadow 0.12s ease, filter 0.12s ease;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.18);
      }
      .sol-btn:hover {
        transform: translateY(-1px);
      }
      .sol-btn:active {
        transform: translateY(1px);
        box-shadow: 0 1px 0 rgba(82, 59, 49, 0.18);
      }
      .sol-btn-primary {
        background: var(--sol-sage);
        color: #243620;
      }
      .sol-btn-primary:hover {
        background: #9AC48F;
      }
      .sol-btn-primary.is-shared {
        background: var(--sol-pink-soft);
        color: var(--sol-ink);
      }
      .sol-btn-ghost {
        background: var(--sol-cream);
        color: var(--sol-ink);
      }
      .sol-btn-ghost:hover {
        background: var(--sol-cream-soft);
      }
      .sol-kbd {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 1px 6px;
        border-radius: 6px;
        background: rgba(255, 253, 249, 0.85);
        border: 1.5px solid var(--sol-ink);
        font-size: 11px;
        font-weight: 800;
        line-height: 1.25;
      }

      /* Modal Sổ "Đánh Giá & Lưu Bút Khu Nhà" (Reviews Feed) */
      .sol-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(58, 42, 35, 0.42);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        z-index: 95;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.22s ease;
      }
      .sol-modal-backdrop.is-open {
        opacity: 1;
        pointer-events: auto;
      }
      .sol-feed-modal {
        width: min(680px, 100%);
        max-height: min(84vh, 720px);
        display: flex;
        flex-direction: column;
        background: var(--sol-cream);
        border: 2.5px solid var(--sol-ink);
        border-radius: 24px;
        box-shadow: 0 18px 42px rgba(58, 42, 35, 0.26);
        overflow: hidden;
        transform: translateY(14px) scale(0.98);
        transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .sol-modal-backdrop.is-open .sol-feed-modal {
        transform: translateY(0) scale(1);
      }
      .sol-feed-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 18px 20px 14px;
        background: var(--sol-cream-soft);
        border-bottom: 2px solid rgba(82, 59, 49, 0.14);
      }
      .sol-feed-title {
        margin: 0;
        font-size: 19px;
        font-weight: 800;
        color: var(--sol-ink);
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .sol-feed-sub {
        margin: 4px 0 0;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--sol-ink-muted);
      }
      .sol-filter-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 20px;
        background: var(--sol-cream);
        border-bottom: 1.5px solid rgba(82, 59, 49, 0.1);
        flex-wrap: wrap;
      }
      .sol-filter-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 13px;
        border-radius: 999px;
        border: 2px solid rgba(82, 59, 49, 0.28);
        background: var(--sol-cream);
        color: var(--sol-ink);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.14s ease;
      }
      .sol-filter-pill:hover {
        background: var(--sol-cream-soft);
        border-color: var(--sol-ink);
      }
      .sol-filter-pill.is-active {
        background: var(--sol-ink);
        color: var(--sol-cream);
        border-color: var(--sol-ink);
      }
      .sol-filter-count {
        opacity: 0.8;
        font-size: 11px;
      }
      .sol-feed-body {
        flex: 1;
        overflow-y: auto;
        padding: 14px 20px 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .sol-feed-body::-webkit-scrollbar {
        width: 8px;
      }
      .sol-feed-body::-webkit-scrollbar-thumb {
        background: rgba(82, 59, 49, 0.22);
        border-radius: 999px;
      }
      .sol-feed-item {
        display: grid;
        grid-template-columns: 62px 1fr;
        gap: 13px;
        padding: 13px 14px;
        background: var(--sol-cream-soft);
        border: 2px solid rgba(82, 59, 49, 0.2);
        border-radius: 18px;
        transition: border-color 0.16s ease, transform 0.16s ease;
      }
      .sol-feed-item:hover {
        border-color: var(--sol-ink);
      }
      .sol-feed-item.is-fresh {
        background: #FFFDF5;
        border-color: #D8A96A;
      }
      .sol-feed-item.is-midnight {
        background: #F9F7FD;
        border-color: rgba(124, 108, 168, 0.42);
      }
      .sol-feed-avatar-wrap {
        width: 60px;
        height: 68px;
        border-radius: 14px;
        border: 2px solid var(--sol-ink);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        flex-shrink: 0;
      }
      .sol-feed-avatar-canvas {
        width: 56px;
        height: 64px;
        display: block;
      }
      .sol-feed-item-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 5px;
      }
      .sol-feed-who {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .sol-feed-name {
        font-size: 14px;
        font-weight: 800;
        color: var(--sol-ink);
      }
      .sol-feed-time {
        font-size: 11.5px;
        font-weight: 700;
        color: var(--sol-ink-muted);
      }
      .sol-feed-entry-title {
        font-size: 13.5px;
        font-weight: 800;
        color: var(--sol-ink);
        margin: 0 0 4px;
      }
      .sol-feed-entry-text {
        font-size: 13.5px;
        line-height: 1.5;
        color: #463229;
        margin: 0 0 8px;
      }
      .sol-feed-item-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sol-mini-btn {
        padding: 4px 10px;
        border-radius: 10px;
        border: 1.5px solid var(--sol-ink);
        background: var(--sol-sage-soft);
        color: var(--sol-ink);
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 800;
        cursor: pointer;
      }
      .sol-mini-btn:hover {
        background: var(--sol-sage);
      }
      .sol-feed-empty {
        text-align: center;
        padding: 36px 20px;
        color: var(--sol-ink-muted);
      }
      .sol-feed-empty-icon {
        font-size: 32px;
        margin-bottom: 8px;
      }
      .sol-feed-empty-text {
        font-size: 14px;
        line-height: 1.55;
        max-width: 420px;
        margin: 0 auto;
      }

      /* Fallback Mini SRS Modal (chỉ dùng nếu trang không có #challengeModal của srs.js) */
      .sol-mini-srs-card {
        width: min(460px, 100%);
        background: var(--sol-cream);
        border: 2.5px solid var(--sol-ink);
        border-radius: 22px;
        padding: 18px 20px;
        box-shadow: 0 16px 36px rgba(58, 42, 35, 0.25);
      }
      .sol-mini-srs-input {
        width: 100%;
        box-sizing: border-box;
        padding: 10px 13px;
        border-radius: 12px;
        border: 2px solid var(--sol-ink);
        background: #FFFFFF;
        color: var(--sol-ink);
        font-family: inherit;
        font-size: 14.5px;
        font-weight: 700;
        outline: none;
      }
      .sol-mini-srs-input:focus {
        box-shadow: 0 0 0 3px rgba(141, 184, 130, 0.35);
      }

      /* Local toast fallback */
      .sol-toast-stack {
        position: fixed;
        top: 64px;
        right: 16px;
        z-index: 120;
        display: flex;
        flex-direction: column;
        gap: 8px;
        pointer-events: none;
      }
      .sol-toast-item {
        padding: 9px 14px;
        background: #FFFDF9;
        color: #523B31;
        border: 2px solid #523B31;
        border-radius: 14px;
        font-size: 13px;
        font-weight: 700;
        box-shadow: 0 4px 12px rgba(82, 59, 49, 0.16);
        transition: opacity 0.24s ease, transform 0.24s ease;
      }

      @media (max-width: 600px) {
        .sol-card-grid {
          grid-template-columns: 1fr;
          gap: 10px;
        }
        .sol-card-left {
          flex-direction: row;
          justify-content: flex-start;
          text-align: left;
          padding: 8px 10px;
        }
        .sol-avatar-frame {
          width: 60px;
          height: 68px;
          flex-shrink: 0;
        }
        .sol-avatar-canvas {
          width: 56px;
          height: 64px;
        }
        .sol-card-actions {
          justify-content: stretch;
        }
        .sol-card-actions .sol-btn {
          flex: 1;
        }
        .sol-feed-item {
          grid-template-columns: 1fr;
        }
        .sol-feed-avatar-wrap {
          width: 52px;
          height: 58px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 9. KHỞI TẠO DOM GIAO DIỆN (NÚT LƯU BÚT, THẺ TÂM SỰ DƯỚI, SỔ LƯU BÚT)
  // ==========================================================================
  let rootEl = null;
  let toolbarBtn = null;
  let toolbarBadge = null;
  let bottomCardEl = null;
  let feedBackdropEl = null;
  let miniSrsBackdropEl = null;
  let toastStackEl = null;

  let activeCardContext = null; // { residentId, spriteId, entry, isShared }
  let isFeedOpen = false;
  let isMiniSrsOpen = false;
  let currentFilter = uiStore.lastFilter || 'all';
  let activeMiniSrsSession = null;

  function showLocalToast(text) {
    if (!toastStackEl) {
      toastStackEl = document.createElement('div');
      toastStackEl.className = 'sol-ui-root sol-toast-stack';
      document.body.appendChild(toastStackEl);
    }
    const el = document.createElement('div');
    el.className = 'sol-toast-item';
    el.textContent = text;
    toastStackEl.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      setTimeout(() => el.remove(), 260);
    }, 2700);
  }

  function mountToolbarButton() {
    if (toolbarBtn && document.body.contains(toolbarBtn)) return;

    toolbarBtn = document.createElement('button');
    toolbarBtn.id = 'btnOpenSliceOfLifeFeed';
    toolbarBtn.type = 'button';
    toolbarBtn.className = 'sol-toolbar-btn';
    toolbarBtn.title = 'Mở Sổ Đánh Giá & Lưu Bút Khu Nhà';
    toolbarBtn.innerHTML = `
      <span aria-hidden="true">💌</span>
      <span>Lưu bút</span>
      <span class="sol-btn-badge is-empty" id="solFeedUnreadBadge">0</span>
    `;
    toolbarBadge = toolbarBtn.querySelector('#solFeedUnreadBadge');
    toolbarBtn.addEventListener('click', () => openFeedModal());

    // Tự động tìm thanh công cụ có sẵn để gắn nút thật gọn gàng
    const anchorCandidates = [
      document.getElementById('btnOpenVocab')?.parentElement,
      document.getElementById('btnToggleHud')?.parentElement,
      document.querySelector('.hud-actions, .top-actions, .toolbar-actions, .hud-right, .hud-toolbar, header .actions'),
    ].filter(Boolean);

    if (anchorCandidates.length > 0) {
      const container = anchorCandidates[0];
      const hudToggle = container.querySelector('#btnToggleHud');
      if (hudToggle) {
        container.insertBefore(toolbarBtn, hudToggle);
      } else {
        container.appendChild(toolbarBtn);
      }
    } else {
      toolbarBtn.classList.add('is-floating');
      document.body.appendChild(toolbarBtn);
    }

    updateToolbarBadge(false);
  }

  function updateToolbarBadge(pop = false) {
    if (!toolbarBadge) return;
    const count = getUnreadBadgeCount();
    toolbarBadge.textContent = count > 99 ? '99+' : String(count);
    toolbarBadge.classList.toggle('is-empty', count <= 0);
    if (pop && count > 0) {
      toolbarBadge.classList.remove('is-pop');
      void toolbarBadge.offsetWidth;
      toolbarBadge.classList.add('is-pop');
    }
  }

  function createUiDom() {
    if (rootEl && document.body.contains(rootEl)) return;

    rootEl = document.createElement('div');
    rootEl.className = 'sol-ui-root';
    rootEl.id = 'cozySliceOfLifeUiRoot';

    // 1. Thẻ Tâm Sự Cozy ở cạnh dưới màn hình
    bottomCardEl = document.createElement('section');
    bottomCardEl.className = 'sol-bottom-card';
    bottomCardEl.id = 'solCozyBottomCard';
    bottomCardEl.setAttribute('aria-live', 'polite');
    bottomCardEl.setAttribute('role', 'dialog');
    bottomCardEl.setAttribute('aria-label', 'Thẻ tâm sự cư dân');
    rootEl.appendChild(bottomCardEl);

    // 2. Sổ "Đánh Giá & Lưu Bút Khu Nhà" (Reviews Feed Modal)
    feedBackdropEl = document.createElement('div');
    feedBackdropEl.className = 'sol-modal-backdrop';
    feedBackdropEl.id = 'solReviewsFeedModal';
    feedBackdropEl.innerHTML = `
      <div class="sol-feed-modal" role="dialog" aria-modal="true" aria-labelledby="solFeedModalTitle">
        <div class="sol-feed-header">
          <div>
            <h2 class="sol-feed-title" id="solFeedModalTitle">
              <span aria-hidden="true">📖</span>
              <span>Đánh Giá & Lưu Bút Khu Nhà</span>
            </h2>
            <p class="sol-feed-sub" id="solFeedSubtitle">
              Những lời cảm ơn, đánh giá tiện nghi và tâm sự ấm áp của cư dân
            </p>
          </div>
          <button type="button" class="sol-btn sol-btn-ghost" id="solBtnCloseFeed">
            <span class="sol-kbd">Esc</span>
            <span>Đóng</span>
          </button>
        </div>
        <div class="sol-filter-bar" id="solFeedFilterBar">
          <button type="button" class="sol-filter-pill" data-filter="all">
            <span>Tất cả</span>
            <span class="sol-filter-count" data-count="all">0</span>
          </button>
          <button type="button" class="sol-filter-pill" data-filter="amenities">
            <span>✨ Khen tiện nghi</span>
            <span class="sol-filter-count" data-count="amenities">0</span>
          </button>
          <button type="button" class="sol-filter-pill" data-filter="midnight">
            <span>🌙 Tâm sự đêm khuya</span>
            <span class="sol-filter-count" data-count="midnight">0</span>
          </button>
        </div>
        <div class="sol-feed-body" id="solFeedList"></div>
      </div>
    `;
    rootEl.appendChild(feedBackdropEl);

    // 3. Fallback Mini SRS Modal (chỉ hiển thị nếu trang chưa có #challengeModal của srs.js)
    miniSrsBackdropEl = document.createElement('div');
    miniSrsBackdropEl.className = 'sol-modal-backdrop';
    miniSrsBackdropEl.id = 'solMiniSrsModal';
    miniSrsBackdropEl.innerHTML = `<div class="sol-mini-srs-card" id="solMiniSrsCard"></div>`;
    rootEl.appendChild(miniSrsBackdropEl);

    document.body.appendChild(rootEl);

    feedBackdropEl.addEventListener('click', (e) => {
      if (e.target === feedBackdropEl) closeFeedModal();
    });
    feedBackdropEl.querySelector('#solBtnCloseFeed')?.addEventListener('click', closeFeedModal);
    feedBackdropEl.querySelectorAll('.sol-filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentFilter = btn.dataset.filter || 'all';
        uiStore.lastFilter = currentFilter;
        saveUiStore();
        renderFeedModal();
      });
    });

    miniSrsBackdropEl.addEventListener('click', (e) => {
      if (e.target === miniSrsBackdropEl) closeMiniSrsModal(true);
    });

    mountToolbarButton();
  }

  // ==========================================================================
  // 10. HIỂN THỊ & TƯƠNG TÁC THẺ TÂM SỰ COZY (CẠNH DƯỚI MÀN HÌNH)
  // ==========================================================================
  function openStoryCard(payload) {
    if (!payload) return;
    createUiDom();

    let entry = payload.entry || payload;
    const residents = getActiveResidents();
    const matchedRes =
      residents.find((r) => r.id === (payload.residentId || entry.residentId)) || null;

    // Nếu truyền vào resident thuần chưa có entry
    if (!entry.text) {
      const normalized = matchedRes || normalizeResidentRecord(payload);
      if (!normalized) return;
      const existingBubble = residentBubbles.get(normalized.id);
      entry = existingBubble ? existingBubble.entry : buildAmbientEntryForResident(normalized);
    }

    const residentId = payload.residentId || entry.residentId || matchedRes?.id || 'guest';
    const archetypeId = entry.archetypeId || matchedRes?.archetypeId || inferResidentArchetype(entry);
    const spriteId =
      payload.spriteId ||
      entry.spriteId ||
      matchedRes?.spriteId ||
      resolveSpriteId({ id: residentId, name: entry.residentName }, archetypeId);

    activeCardContext = {
      residentId,
      spriteId,
      archetypeId,
      entry: {
        ...entry,
        residentId,
        archetypeId,
        residentName: entry.residentName || matchedRes?.name || 'Cư dân khu nhà',
        roomId: entry.roomId || matchedRes?.roomId || null,
      },
      isShared: Boolean(uiStore.keepsakes[entry.id]),
    };

    // Đánh dấu đã đọc nếu là review từ SliceOfLifeData
    const dataApi = getDataApi();
    if (dataApi && !entry.isAmbient && entry.id) {
      dataApi.markReviewsRead([entry.id]);
      updateToolbarBadge(false);
    }

    renderBottomStoryCard();
    requestAnimationFrame(() => {
      bottomCardEl?.classList.add('is-open');
    });
  }

  function renderBottomStoryCard() {
    if (!bottomCardEl || !activeCardContext) return;
    const { entry, spriteId, archetypeId, isShared, residentId } = activeCardContext;
    const archUi = getArchetypeUi(archetypeId);
    const trigMeta = getTriggerMeta(entry.trigger);
    const bond = getBondInfo(residentId);
    const roomLabel = formatRoomLabel(entry.roomId);
    const currentClock = formatHourLabel(getCurrentGameHour());
    const midnightTag = isMidnightReview(entry);

    bottomCardEl.innerHTML = `
      <div class="sol-card-grid">
        <div class="sol-card-left">
          <div class="sol-avatar-frame" style="background:${archUi.avatarBg};">
            <canvas class="sol-avatar-canvas" id="solCardAvatarCanvas" width="128" height="148"></canvas>
          </div>
          <span class="sol-arch-pill" style="background:${archUi.bg};border-color:${archUi.border};">
            <span aria-hidden="true">${archUi.icon}</span>
            <span>${escapeHtml(archUi.label)}</span>
          </span>
          <span class="sol-time-chip" title="Giờ hiện tại trong game">
            <span aria-hidden="true">🕒</span>
            <span>${escapeHtml(currentClock)}</span>
          </span>
        </div>

        <div class="sol-card-right">
          <div class="sol-card-head">
            <div class="sol-res-meta">
              <span class="sol-res-name">${escapeHtml(entry.residentName)}</span>
              ${roomLabel ? `<span class="sol-room-tag">${escapeHtml(roomLabel)}</span>` : ''}
            </div>
            <span class="sol-context-tag ${midnightTag ? 'is-midnight' : ''}">
              <span aria-hidden="true">${entry.icon || trigMeta.icon}</span>
              <span>${escapeHtml(trigMeta.label)}</span>
            </span>
          </div>

          <div class="sol-story-box">
            ${entry.title ? `<h3 class="sol-story-title">${escapeHtml(entry.title)}</h3>` : ''}
            <p class="sol-story-text">“${escapeHtml(entry.text)}”</p>
          </div>

          <div class="sol-bond-strip">
            <span>💕 Gắn kết: Lv.${bond.level} (${bond.points} điểm)</span>
            ${
              isShared
                ? `<span class="sol-keepsake-badge">💌 Đã nhận lưu bút kỷ niệm</span>`
                : `<span>✨ Sẻ chia để tăng mạnh gắn kết & lưu kỷ niệm</span>`
            }
          </div>

          <div class="sol-card-actions">
            <button
              type="button"
              class="sol-btn sol-btn-primary ${isShared ? 'is-shared' : ''}"
              id="solBtnShareSrs"
            >
              <span class="sol-kbd">1</span>
              <span>${
                isShared
                  ? 'Trò chuyện thêm (Giải 1 từ vựng SRS)'
                  : 'Lắng nghe & Sẻ chia (Giải 1 từ vựng SRS)'
              }</span>
            </button>
            <button type="button" class="sol-btn sol-btn-ghost" id="solBtnCloseCard">
              <span class="sol-kbd">Esc</span>
              <span>Đóng</span>
            </button>
          </div>
        </div>
      </div>
    `;

    const avatarCanvas = bottomCardEl.querySelector('#solCardAvatarCanvas');
    renderStickerAvatar(avatarCanvas, spriteId, isShared ? 'happy' : 'idle');

    bottomCardEl.querySelector('#solBtnShareSrs')?.addEventListener('click', triggerListenAndShare);
    bottomCardEl.querySelector('#solBtnCloseCard')?.addEventListener('click', () => closeStoryCard(true));
  }

  function closeStoryCard(recordCooldown = false) {
    if (recordCooldown && activeCardContext?.residentId) {
      dismissedProximity.set(activeCardContext.residentId, Date.now());
    }
    bottomCardEl?.classList.remove('is-open');
    activeCardContext = null;
  }

  // ==========================================================================
  // 11. HÀNH ĐỘNG "[1] LẮNG NGHE & SẺ CHIA (GIẢI 1 TỪ VỰNG SRS)"
  // ==========================================================================
  function completeListenAndShare(solvedWord = '') {
    if (!activeCardContext) return;
    const { residentId, entry } = activeCardContext;
    const firstTime = !uiStore.keepsakes[entry.id];

    const bondGain = firstTime ? BOND_POINTS_PER_SHARE : 12;
    const heartsGain = firstTime ? HEARTS_REWARD_PER_SHARE : 3;
    const updatedBond = addBondPoints(residentId, bondGain, {
      reviewId: entry.id,
      wordSolved: solvedWord,
      residentName: entry.residentName,
    });

    // Nếu đây là tâm sự đời thường, lưu thành 1 dòng lưu bút kỷ niệm vào Sổ Lưu Bút
    if (entry.isAmbient && firstTime) {
      const savedCopy = {
        ...entry,
        read: true,
        createdAt: Date.now(),
        gameHour: getCurrentGameHour(),
        gameTimeLabel: formatHourLabel(getCurrentGameHour()),
      };
      uiStore.ambientEntries.unshift(savedCopy);
      if (uiStore.ambientEntries.length > MAX_AMBIENT_KEEPSAKES) {
        uiStore.ambientEntries = uiStore.ambientEntries.slice(0, MAX_AMBIENT_KEEPSAKES);
      }
      saveUiStore();
    }

    // Cộng Tim & độ gắn kết sang CozyBridge / Engine (nếu có)
    const bridge = getBridgeApi();
    if (bridge && typeof bridge.getState === 'function' && typeof bridge.updateState === 'function') {
      const st = bridge.getState();
      bridge.updateState({ hearts: (Number(st.hearts) || 0) + heartsGain });
      bridge.emit?.('sliceOfLifeShared', {
        residentId,
        reviewId: entry.id,
        bond: updatedBond,
        heartsGain,
      });
    }

    const residents = getActiveResidents();
    const liveRes = residents.find((r) => r.id === residentId);
    if (liveRes?.raw && Number.isFinite(liveRes.raw.happiness)) {
      liveRes.raw.happiness = Math.min(100, liveRes.raw.happiness + 12);
    }

    // Gỡ bong bóng đã sẻ chia của cư dân đó
    residentBubbles.delete(residentId);
    dismissedProximity.set(residentId, Date.now());

    activeCardContext.isShared = true;
    renderBottomStoryCard();
    if (isFeedOpen) renderFeedModal();
    updateToolbarBadge(false);

    notifyToast(
      `💕 +${bondGain} gắn kết · +${heartsGain} Tim · Đã nhận lưu bút kỷ niệm từ ${entry.residentName}!`,
      'sage'
    );
  }

  function triggerListenAndShare() {
    if (!activeCardContext) return;
    const { entry } = activeCardContext;
    const srs = getSrsApi();

    // Ưu tiên dùng thử thách chuẩn của srs.js nếu DOM có #challengeModal
    if (srs && typeof srs.openQuickChallenge === 'function' && document.getElementById('challengeModal')) {
      srs.openQuickChallenge({
        title: `Lắng nghe & Sẻ chia cùng ${entry.residentName}`,
        count: 1,
        onSuccess: () => completeListenAndShare(),
        onCancel: () => {},
      });
      return;
    }

    // Fallback: mở mini SRS 1 từ vựng tích hợp sẵn
    openMiniSrsModal(entry.residentName);
  }

  function openMiniSrsModal(residentName) {
    const srs = getSrsApi();
    const due = srs?.getDueWords?.() || [];
    const all = srs?.getAllWords?.() || [];
    const pool = due.length ? due : all;
    const wordItem = pool.length
      ? pool[Math.floor(Math.random() * pool.length)]
      : { id: 'fallback_cozy', word: 'cozy', meaning: 'ấm cúng, dễ chịu', example: 'This apartment feels warm and cozy.' };

    activeMiniSrsSession = {
      residentName,
      item: wordItem,
      hintShown: false,
      wrongMsg: '',
    };
    isMiniSrsOpen = true;
    renderMiniSrsModal();
    miniSrsBackdropEl?.classList.add('is-open');
    srs?.speak?.(wordItem.word);
  }

  function renderMiniSrsModal() {
    const card = miniSrsBackdropEl?.querySelector('#solMiniSrsCard');
    if (!card || !activeMiniSrsSession) return;
    const { residentName, item, hintShown, wrongMsg } = activeMiniSrsSession;
    const hintStr =
      item.word.length <= 2
        ? `${item.word[0]}_`
        : `${item.word[0]}${'·'.repeat(item.word.length - 2)}${item.word[item.word.length - 1]} (${item.word.length} chữ)`;

    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
        <strong style="font-size:15px;">💌 Sẻ chia cùng ${escapeHtml(residentName)}</strong>
        <button type="button" class="sol-btn sol-btn-ghost" id="solMiniSrsClose" style="padding:5px 10px;font-size:12px;">Esc</button>
      </div>
      <div style="background:#FAF4EA;border:1.5px solid rgba(82,59,49,0.18);border-radius:14px;padding:12px 14px;margin-bottom:12px;">
        <div style="font-size:12px;font-weight:700;color:#7F6559;margin-bottom:4px;">Giải 1 từ vựng SRS để nhận lưu bút kỷ niệm:</div>
        <div style="font-size:17px;font-weight:800;color:#523B31;margin-bottom:6px;">${escapeHtml(item.meaning)}</div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;color:#7F6559;">
          <button type="button" class="sol-mini-btn" id="solMiniSrsSpeak">🔊 Nghe phát âm (Shift)</button>
          <button type="button" class="sol-mini-btn" id="solMiniSrsHint" style="background:#FFFDF9;">💡 Gợi ý</button>
          ${hintShown ? `<span>Gợi ý: <strong>${escapeHtml(hintStr)}</strong></span>` : ''}
        </div>
      </div>
      ${
        wrongMsg
          ? `<div style="margin-bottom:8px;font-size:12.5px;font-weight:700;color:#B84A5E;">${escapeHtml(wrongMsg)}</div>`
          : ''
      }
      <div style="display:flex;gap:8px;">
        <input type="text" class="sol-mini-srs-input" id="solMiniSrsInput" placeholder="Gõ từ tiếng Anh rồi nhấn Enter..." autocomplete="off" spellcheck="false" />
        <button type="button" class="sol-btn sol-btn-primary" id="solMiniSrsCheck">Gửi</button>
      </div>
    `;

    const inputEl = card.querySelector('#solMiniSrsInput');
    const check = () => {
      const typed = String(inputEl?.value || '').trim().toLowerCase();
      if (!typed) {
        inputEl?.focus();
        return;
      }
      if (typed === String(item.word || '').trim().toLowerCase()) {
        getSrsApi()?.applyRating?.(item.id, 3);
        getSrsApi()?.speak?.(item.word);
        const solved = item.word;
        closeMiniSrsModal(false);
        completeListenAndShare(solved);
      } else {
        getSrsApi()?.applyRating?.(item.id, 1);
        activeMiniSrsSession.wrongMsg = `Chưa khớp rồi, thử lại nhé! (Gợi ý: ${hintStr})`;
        activeMiniSrsSession.hintShown = true;
        renderMiniSrsModal();
      }
    };

    card.querySelector('#solMiniSrsClose')?.addEventListener('click', () => closeMiniSrsModal(true));
    card.querySelector('#solMiniSrsSpeak')?.addEventListener('click', () => getSrsApi()?.speak?.(item.word));
    card.querySelector('#solMiniSrsHint')?.addEventListener('click', () => {
      activeMiniSrsSession.hintShown = true;
      renderMiniSrsModal();
    });
    card.querySelector('#solMiniSrsCheck')?.addEventListener('click', check);
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        check();
      } else if (e.key === 'Shift') {
        getSrsApi()?.speak?.(item.word);
      }
    });
    inputEl?.focus();
  }

  function closeMiniSrsModal() {
    isMiniSrsOpen = false;
    activeMiniSrsSession = null;
    miniSrsBackdropEl?.classList.remove('is-open');
  }

  // ==========================================================================
  // 12. SỔ "ĐÁNH GIÁ & LƯU BÚT KHU NHÀ" (REVIEWS FEED)
  // ==========================================================================
  function openFeedModal(filterOverride = null) {
    createUiDom();
    if (filterOverride && ['all', 'amenities', 'midnight'].includes(filterOverride)) {
      currentFilter = filterOverride;
    }
    isFeedOpen = true;
    renderFeedModal();
    feedBackdropEl?.classList.add('is-open');

    // Đánh dấu đã xem danh sách để làm dịu chấm báo trên nút Lưu bút
    const dataApi = getDataApi();
    if (dataApi && typeof dataApi.markReviewsRead === 'function') {
      dataApi.markReviewsRead();
      updateToolbarBadge(false);
    }
  }

  function closeFeedModal() {
    isFeedOpen = false;
    feedBackdropEl?.classList.remove('is-open');
  }

  function renderFeedModal() {
    if (!feedBackdropEl) return;

    const allEntries = getCombinedFeedEntries();
    const amenityEntries = allEntries.filter(isAmenityReview);
    const midnightEntries = allEntries.filter(isMidnightReview);

    const counts = {
      all: allEntries.length,
      amenities: amenityEntries.length,
      midnight: midnightEntries.length,
    };

    feedBackdropEl.querySelectorAll('.sol-filter-pill').forEach((btn) => {
      const key = btn.dataset.filter;
      btn.classList.toggle('is-active', key === currentFilter);
      const cEl = btn.querySelector(`[data-count="${key}"]`);
      if (cEl) cEl.textContent = String(counts[key] || 0);
    });

    const keepsakeCount = Object.keys(uiStore.keepsakes || {}).length;
    const subEl = feedBackdropEl.querySelector('#solFeedSubtitle');
    if (subEl) {
      subEl.textContent = `${allEntries.length} dòng lưu bút · ${keepsakeCount} kỷ niệm đã sẻ chia cùng cư dân`;
    }

    const filtered =
      currentFilter === 'amenities'
        ? amenityEntries
        : currentFilter === 'midnight'
          ? midnightEntries
          : allEntries;

    const listEl = feedBackdropEl.querySelector('#solFeedList');
    if (!listEl) return;

    if (!filtered.length) {
      const emptyMsg =
        currentFilter === 'amenities'
          ? 'Chưa có đánh giá tiện nghi nào. Hãy thử nâng cấp điều hòa, giường đệm, góc bếp hoặc mở thêm quán ăn, quán cà phê dưới sảnh nhé!'
          : currentFilter === 'midnight'
            ? 'Chưa có tâm sự đêm khuya nào. Khi khu nhà bước vào khung giờ 00:00–03:00, những cư dân thức muộn sẽ để lại đôi dòng nhắn gửi ấm áp.'
            : 'Sổ lưu bút đang chờ những trang đầu tiên. Nâng cấp nội thất phòng, mở quán dưới sảnh hoặc trò chuyện với cư dân có bong bóng nhỏ trên đầu nhé!';
      listEl.innerHTML = `
        <div class="sol-feed-empty">
          <div class="sol-feed-empty-icon">💌</div>
          <p class="sol-feed-empty-text">${escapeHtml(emptyMsg)}</p>
        </div>
      `;
      return;
    }

    const now = Date.now();
    listEl.innerHTML = filtered
      .map((entry, idx) => {
        const archUi = getArchetypeUi(entry.archetypeId);
        const trigMeta = getTriggerMeta(entry.trigger);
        const roomLabel = formatRoomLabel(entry.roomId);
        const isShared = Boolean(uiStore.keepsakes[entry.id]);
        const isFresh = now - (Number(entry.createdAt) || 0) < 90 * 1000;
        const isMid = isMidnightReview(entry);
        const stars = '★'.repeat(Math.max(1, Math.min(5, Number(entry.rating) || 5)));

        return `
          <article class="sol-feed-item ${isFresh ? 'is-fresh' : ''} ${isMid ? 'is-midnight' : ''}" data-idx="${idx}">
            <div class="sol-feed-avatar-wrap" style="background:${archUi.avatarBg};">
              <canvas class="sol-feed-avatar-canvas" data-feed-avatar="${idx}" width="112" height="128"></canvas>
            </div>
            <div>
              <div class="sol-feed-item-top">
                <div class="sol-feed-who">
                  <span class="sol-feed-name">${escapeHtml(entry.residentName || 'Cư dân khu nhà')}</span>
                  ${roomLabel ? `<span class="sol-room-tag">${escapeHtml(roomLabel)}</span>` : ''}
                  <span class="sol-arch-pill" style="background:${archUi.bg};border-color:${archUi.border};">
                    <span>${archUi.icon}</span>
                    <span>${escapeHtml(archUi.label)}</span>
                  </span>
                </div>
                <span class="sol-feed-time">🕒 ${escapeHtml(entry.gameTimeLabel || formatHourLabel(entry.gameHour))}</span>
              </div>

              ${entry.title ? `<h4 class="sol-feed-entry-title">${escapeHtml(entry.title)}</h4>` : ''}
              <p class="sol-feed-entry-text">“${escapeHtml(entry.text)}”</p>

              <div class="sol-feed-item-foot">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="sol-context-tag ${isMid ? 'is-midnight' : ''}">
                    <span>${entry.icon || trigMeta.icon}</span>
                    <span>${escapeHtml(trigMeta.label)}</span>
                  </span>
                  <span style="color:#D89B3C;font-size:12px;letter-spacing:1px;" aria-label="5 sao">${stars}</span>
                </div>
                ${
                  isShared
                    ? `<span class="sol-keepsake-badge">💌 Đã sẻ chia · Kỷ niệm</span>`
                    : `<button type="button" class="sol-mini-btn" data-open-entry="${idx}">💬 Lắng nghe & Sẻ chia</button>`
                }
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    // Vẽ avatar sticker viền trắng 3px cho từng dòng lưu bút
    filtered.forEach((entry, idx) => {
      const cv = listEl.querySelector(`[data-feed-avatar="${idx}"]`);
      const spId = entry.spriteId || resolveSpriteId(entry, entry.archetypeId);
      const shared = Boolean(uiStore.keepsakes[entry.id]);
      renderStickerAvatar(cv, spId, shared ? 'happy' : 'idle');
    });

    listEl.querySelectorAll('[data-open-entry]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.openEntry);
        const entry = filtered[idx];
        if (!entry) return;
        closeFeedModal();
        openStoryCard({
          residentId: entry.residentId,
          spriteId: entry.spriteId || resolveSpriteId(entry, entry.archetypeId),
          entry,
        });
      });
    });
  }

  // ==========================================================================
  // 13. TƯƠNG TÁC BẢN ĐỒ: CLICK CƯ DÂN, CHỦ NHÀ BƯỚC TỚI GẦN & PHÍM TẮT
  // ==========================================================================
  let pointerDownPos = null;
  let lastProximityResidentId = null;

  function isSrsNativeModalOpen() {
    return ['idleModal', 'vocabModal', 'challengeModal'].some((id) => {
      const el = document.getElementById(id);
      return el && !el.hidden;
    });
  }

  function bindCanvasClick() {
    document.addEventListener(
      'pointerdown',
      (e) => {
        const gameCanvas = getGameCanvas();
        if (!gameCanvas || e.target !== gameCanvas) {
          pointerDownPos = null;
          return;
        }
        pointerDownPos = { x: e.clientX, y: e.clientY };
      },
      true
    );

    document.addEventListener(
      'pointerup',
      (e) => {
        if (!pointerDownPos) return;
        const gameCanvas = getGameCanvas();
        const start = pointerDownPos;
        pointerDownPos = null;
        if (!gameCanvas || e.target !== gameCanvas) return;

        // Bỏ qua nếu người chơi đang kéo bản đồ (pan/drag)
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) return;
        if (isFeedOpen || isMiniSrsOpen || isSrsNativeModalOpen()) return;
        if (document.body.classList.contains('hud-hidden')) return;

        const rect = gameCanvas.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;

        // Kiểm tra click trúng bong bóng nhỏ hoặc nhân vật có bong bóng
        for (let i = hitRegions.length - 1; i >= 0; i -= 1) {
          const hit = hitRegions[i];
          const inBubble = Math.hypot(lx - hit.bx, ly - hit.by) <= hit.br;
          const inBody = Math.hypot(lx - hit.cx, ly - hit.cy) <= hit.cr;
          if (inBubble || inBody) {
            openStoryCard({
              residentId: hit.resident.id,
              spriteId: hit.resident.spriteId,
              entry: hit.bubble.entry,
            });
            return;
          }
        }
      },
      true
    );
  }

  function checkLandlordProximity() {
    if (activeCardContext || isFeedOpen || isMiniSrsOpen || isSrsNativeModalOpen()) return;
    if (document.body.classList.contains('hud-hidden')) return;

    const landlord = getLandlordPosition();
    if (!landlord) return;

    const residents = getActiveResidents();
    const now = Date.now();
    let closest = null;
    let closestDist = Infinity;

    for (const r of residents) {
      if (r.hidden || !Number.isFinite(r.x) || !Number.isFinite(r.y)) continue;
      const bubble = residentBubbles.get(r.id);
      if (!bubble) continue;

      const dist = Math.hypot(landlord.x - r.x, landlord.y - r.y);

      // Cho phép kích hoạt lại sớm nếu chủ nhà đã bước ra xa hẳn
      if (dist > PROXIMITY_REARM_PX && lastProximityResidentId === r.id) {
        lastProximityResidentId = null;
      }

      const dismissedAt = dismissedProximity.get(r.id) || 0;
      if (now - dismissedAt < PROXIMITY_DISMISS_COOLDOWN_MS) continue;
      if (lastProximityResidentId === r.id) continue;

      if (dist <= PROXIMITY_RADIUS_PX && dist < closestDist) {
        closestDist = dist;
        closest = { resident: r, bubble };
      }
    }

    if (closest) {
      lastProximityResidentId = closest.resident.id;
      openStoryCard({
        residentId: closest.resident.id,
        spriteId: closest.resident.spriteId,
        entry: closest.bubble.entry,
      });
    }
  }

  function bindKeyboardShortcuts() {
    // Mở rộng nhẹ CozyBridge.isAnyModalOpen để chặn phím di chuyển khi Sổ Lưu Bút đang mở
    const bridge = getBridgeApi();
    if (bridge && typeof bridge.isAnyModalOpen === 'function' && !bridge._solWrappedModalCheck) {
      const origCheck = bridge.isAnyModalOpen.bind(bridge);
      bridge.isAnyModalOpen = () => origCheck() || isFeedOpen || isMiniSrsOpen;
      bridge._solWrappedModalCheck = true;
    }

    global.addEventListener(
      'keydown',
      (e) => {
        const tag = document.activeElement?.tagName;
        const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || document.activeElement?.isContentEditable;

        // Nhường ưu tiên tuyệt đối cho các modal của srs.js
        if (isSrsNativeModalOpen()) return;

        if (isMiniSrsOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            closeMiniSrsModal(true);
          }
          return;
        }

        if (isFeedOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            closeFeedModal();
          }
          return;
        }

        if (activeCardContext) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            closeStoryCard(true);
            return;
          }
          if (!isTyping && (e.key === '1' || e.code === 'Digit1')) {
            e.preventDefault();
            e.stopImmediatePropagation();
            triggerListenAndShare();
          }
        }
      },
      true
    );
  }

  // ==========================================================================
  // 14. LẮNG NGHE SỰ KIỆN TỪ slice-of-life-data.js & COZYBRIDGE
  // ==========================================================================
  function bindDataAndBridgeEvents() {
    const dataApi = getDataApi();
    if (dataApi && typeof dataApi.on === 'function') {
      dataApi.on('newReview', (entry) => {
        syncResidentBubbles();
        updateToolbarBadge(true);
        if (isFeedOpen) renderFeedModal();

        const who = entry?.residentName || 'Cư dân';
        const icon = entry?.icon || '💌';
        notifyToast(`${icon} ${who} vừa gửi một dòng lưu bút mới!`, 'sage');
      });

      dataApi.on('reviewsRead', () => {
        updateToolbarBadge(false);
      });
    }

    // Bắt thêm các tên sự kiện nâng cấp / mở quán phổ biến (tránh trùng 2 sự kiện gốc của slice-of-life-data.js)
    const bridge = getBridgeApi();
    if (bridge && typeof bridge.on === 'function') {
      const altUpgradeEvents = ['roomUpgraded', 'interiorUpgraded', 'upgradeComplete', 'upgradeSuccess'];
      altUpgradeEvents.forEach((evt) => {
        bridge.on(evt, (payload) => {
          if (payload && dataApi) {
            dataApi.recordUpgradeContext({ ...payload, hour: payload.hour ?? getCurrentGameHour() });
          }
        });
      });

      const altFacilityEvents = ['facilityBuilt', 'facilityUpgraded', 'shopOpened', 'venueOpened'];
      altFacilityEvents.forEach((evt) => {
        bridge.on(evt, (payload) => {
          if (payload && dataApi) {
            dataApi.recordFacilityContext({ ...payload, hour: payload.hour ?? getCurrentGameHour() });
          }
        });
      });

      bridge.on('hudToggle', ({ hidden }) => {
        if (hidden && activeCardContext) {
          bottomCardEl?.classList.remove('is-open');
        } else if (!hidden && activeCardContext) {
          bottomCardEl?.classList.add('is-open');
        }
      });
    }

    // Lắng nghe CustomEvent chuẩn trên window để dễ tích hợp từ bất kỳ script nào
    global.addEventListener('cozy:furnitureUpgraded', (e) => {
      if (e.detail && dataApi) {
        dataApi.recordUpgradeContext({ ...e.detail, hour: e.detail.hour ?? getCurrentGameHour() });
      }
    });
    global.addEventListener('cozy:facilityUnlocked', (e) => {
      if (e.detail && dataApi) {
        dataApi.recordFacilityContext({ ...e.detail, hour: e.detail.hour ?? getCurrentGameHour() });
      }
    });
  }

  // ==========================================================================
  // 15. VÒNG LẶP CẬP NHẬT NHẸ NHÀNG & KHỞI ĐỘNG TỰ ĐỘNG
  // ==========================================================================
  let rafId = null;
  let initialized = false;

  function animationLoop(now) {
    renderOverlayFrame(now);
    checkLandlordProximity();
    rafId = global.requestAnimationFrame(animationLoop);
  }

  function init() {
    if (initialized) return;
    initialized = true;

    injectStyles();
    createUiDom();
    bindDataAndBridgeEvents();
    bindCanvasClick();
    bindKeyboardShortcuts();

    syncResidentBubbles();
    pollWorldContextDiffs();
    updateToolbarBadge(false);

    // Định kỳ đồng bộ trạng thái phòng, tiện ích, nửa đêm và bong bóng tâm sự
    setInterval(() => {
      pollWorldContextDiffs();
      syncResidentBubbles();
      mountToolbarButton();
    }, 1500);

    // Làm mới tâm sự đời thường sau mỗi chu kỳ
    setInterval(() => {
      lastAmbientCycleAt = 0;
      syncResidentBubbles();
    }, AMBIENT_REFRESH_MS);

    rafId = global.requestAnimationFrame(animationLoop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ==========================================================================
  // 16. PUBLIC API (`window.SliceOfLifeUI`)
  // ==========================================================================
  const SliceOfLifeUI = {
    init,

    /**
     * Đăng ký adapter tùy chỉnh nếu game dùng tên engine/hàm tọa độ riêng:
     * { engine, canvas, getResidents(), getLandlord(), worldToScreen(x, y) }
     */
    registerEngine(adapter = {}) {
      customAdapter = adapter;
      syncResidentBubbles();
      pollWorldContextDiffs();
    },

    // Vẽ bong bóng icon nhỏ (trái tim, sách, tách trà, lá thư) trực tiếp trên canvas game
    drawBubble,
    drawAllBubbles,
    getResidentBubble: (residentId) => residentBubbles.get(String(residentId)) || null,
    syncBubbles: syncResidentBubbles,

    // Mở/đóng Thẻ Tâm Sự Cozy ở cạnh dưới
    openStoryCard,
    closeStoryCard,

    // Mở/đóng Sổ Đánh Giá & Lưu Bút Khu Nhà
    openFeed: openFeedModal,
    closeFeed: closeFeedModal,
    refreshFeed: () => {
      updateToolbarBadge(false);
      if (isFeedOpen) renderFeedModal();
    },

    // Kích hoạt trực tiếp khi nâng cấp nội thất phòng hoặc mở quán dưới chân tòa nhà
    notifyFurnitureUpgraded(options = {}) {
      const dataApi = getDataApi();
      if (!dataApi) return null;
      return dataApi.recordUpgradeContext({
        ...options,
        hour: options.hour ?? getCurrentGameHour(),
      });
    },

    notifyFacilityOpened(options = {}) {
      const dataApi = getDataApi();
      if (!dataApi) return null;
      return dataApi.recordFacilityContext({
        ...options,
        hour: options.hour ?? getCurrentGameHour(),
      });
    },

    // Truy vấn độ gắn kết & lưu bút kỷ niệm
    getBond: getBondInfo,
    getKeepsakes: () => ({ ...uiStore.keepsakes }),
    renderStickerAvatar,
  };

  global.SliceOfLifeUI = SliceOfLifeUI;
})(typeof window !== 'undefined' ? window : globalThis);
