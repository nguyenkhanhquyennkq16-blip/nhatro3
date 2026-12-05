/**
 * ============================================================================
 * COZY APARTMENT — VÒNG LẶP HỌC TỪ VỰNG SIÊU MƯỢT (vocab-loop.js)
 * ============================================================================
 * Module độc lập (không cần sửa srs.js hay landlord-interact.js).
 *
 * Tính năng cốt lõi:
 *  1. Khóa chặt quy tắc "Muốn làm gì cũng qua 1 Từ Vựng":
 *     - [Space] / nút Thu tiền: hỏi 1 từ vựng đến hạn trong srs.js theo đúng
 *       chế độ Header (Kết hợp / Gõ từ / Chọn). Đúng + Enter => thu tiền ngay
 *       kèm hiệu ứng xu bay lên. Chặn hoàn toàn thu tiền miễn phí.
 *     - Nâng cấp đồ, Mở tiện ích, Xây tòa nhà, Trò chuyện sâu: bắt buộc qua
 *       1 từ vựng. Riêng nút "🎓 THI Lv.X!" / Thăng cấp / Mở tòa mới sẽ là
 *       bài thi ngắn 3 từ vựng liên tiếp.
 *  2. Giữ chân học lâu (Flow & Dopamine nhẹ nhàng):
 *     - Chuỗi Combo (⚡ 0/5 -> 5/5) & Streak (🔥). Đạt 5/5 kích hoạt
 *       "Giờ Vàng Khu Phố" (2 phút): x2 Xu + thưởng thêm Kim Cương, hạt sao
 *       lấp lánh dịu quanh màn hình & cư dân hiện icon trái tim.
 *     - Nhịp học 0 độ trễ: auto-focus ô nhập, giữ nguyên phím tắt
 *       Shift (gợi ý), M (nghe lại), Enter (nộp & tiếp tục ngay), Esc (thoát),
 *       1-4 (chọn đáp án ở chế độ Chọn).
 *     - Micro-Quests xoay vòng siêu ngắn giúp luôn có mục tiêu nhỏ để gõ tiếp.
 *
 * Phong cách: Cozy Pastel (#FFFDF9 · #FAF6F0 · #523B31 · sage · pastel pink)
 * Lưu trữ độc lập: localStorage ('cozy_vocab_loop_v1')
 * Xuất ra global: window.VocabLoop
 *
 * Tích hợp (đặt SAU srs.js và landlord-interact.js):
 *   <script src="vocab-loop.js"></script>
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cozy_vocab_loop_v1';
  const STYLE_ID = 'cozy-vocab-loop-style';
  const MODAL_ID = 'vlModalBackdrop';
  const FX_CANVAS_ID = 'vlGoldenFxCanvas';
  const QUEST_WIDGET_ID = 'vlMicroQuestCard';
  const GOLDEN_PILL_ID = 'vlGoldenBanner';

  const COMBO_MAX = 5;
  const GOLDEN_DURATION_MS = 2 * 60 * 1000; // 2 phút Giờ Vàng Khu Phố
  const GOLDEN_MAX_MS = 3 * 60 * 1000;      // Cộng dồn tối đa 3 phút
  const DAY_MS = 24 * 60 * 60 * 1000;

  // ==========================================================================
  // 1. DANH MỤC MICRO-QUESTS SIÊU NGẮN XOAY VÒNG
  // ==========================================================================
  const MICRO_QUEST_POOL = [
    { id: 'rent_3', type: 'rent', target: 3, icon: '🪙', label: 'Thu tiền 3 phòng', rewardCoins: 75, rewardDiamonds: 1 },
    { id: 'furn_2', type: 'upgrade', target: 2, icon: '🛋️', label: 'Sắm 2 món nội thất mới', rewardCoins: 90, rewardDiamonds: 1 },
    { id: 'vocab_5', type: 'vocab', target: 5, icon: '📖', label: 'Gõ đúng 5 từ vựng', rewardCoins: 70, rewardDiamonds: 1 },
    { id: 'talk_2', type: 'talk', target: 2, icon: '💬', label: 'Trò chuyện với 2 cư dân', rewardCoins: 65, rewardDiamonds: 1 },
    { id: 'rent_2', type: 'rent', target: 2, icon: '🚪', label: 'Thu tiền thuê 2 căn hộ', rewardCoins: 55, rewardDiamonds: 1 },
    { id: 'amenity_1', type: 'amenity', target: 1, icon: '🍜', label: 'Nâng cấp / Mở 1 tiện ích', rewardCoins: 100, rewardDiamonds: 2 },
    { id: 'golden_1', type: 'golden', target: 1, icon: '⚡', label: 'Kích hoạt Giờ Vàng Khu Phố', rewardCoins: 110, rewardDiamonds: 2 },
    { id: 'vocab_3', type: 'vocab', target: 3, icon: '✨', label: 'Ôn nhanh 3 từ đến hạn', rewardCoins: 50, rewardDiamonds: 1 },
  ];

  // ==========================================================================
  // 2. LƯU TRỮ ĐỘC LẬP (`cozy_vocab_loop_v1`)
  // ==========================================================================
  function createDefaultStore() {
    return {
      version: 1,
      combo: 0,
      streak: 0,
      bestStreak: 0,
      goldenUntil: 0,
      questIndex: 0,
      questProgress: 0,
      completedQuests: 0,
      stats: {
        totalSolved: 0,
        rentCollectedViaVocab: 0,
        upgradesViaVocab: 0,
        examsPassed: 0,
        goldenTriggered: 0,
      },
      updatedAt: Date.now(),
    };
  }

  function loadStore() {
    const base = createDefaultStore();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      return {
        ...base,
        ...parsed,
        stats: { ...base.stats, ...(parsed.stats || {}) },
      };
    } catch {
      return base;
    }
  }

  let store = loadStore();

  function saveStore() {
    store.updatedAt = Date.now();
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. TIỆN ÍCH CHUNG & ĐỒNG BỘ HUD / HEADER
  // ==========================================================================
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function normalizeAnswer(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function countWordLetters(word) {
    return String(word || '').replace(/[\s'-]/g, '').length;
  }

  function buildDotMask(word, revealCount = 0) {
    let rem = revealCount;
    let out = '';
    for (const ch of String(word || '')) {
      if (ch === ' ' || ch === '-' || ch === "'") {
        out += ch;
      } else if (rem > 0) {
        out += ch;
        rem -= 1;
      } else {
        out += '•';
      }
    }
    return out;
  }

  function formatMMSS(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function isGoldenActive() {
    return Date.now() < (store.goldenUntil || 0);
  }

  function getGoldenRemainingMs() {
    return Math.max(0, (store.goldenUntil || 0) - Date.now());
  }

  function getBridgeState() {
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      return global.CozyBridge.getState();
    }
    return { coins: 0, hearts: 85, buildingLevel: 1, stars: 0, diamonds: 0, streak: 0, combo: 0 };
  }

  function addCoins(amount, reason = '') {
    const val = Math.round(Number(amount) || 0);
    if (!val) return;
    if (global.CozyBridge && typeof global.CozyBridge.addCoins === 'function') {
      global.CozyBridge.addCoins(val, reason);
    }
  }

  function addDiamonds(amount) {
    const val = Math.round(Number(amount) || 0);
    if (!val || !global.CozyBridge) return;
    const st = getBridgeState();
    global.CozyBridge.updateState({
      diamonds: Math.max(0, (Number(st.diamonds) || 0) + val),
    });
  }

  function toast(msg, tone = '') {
    if (global.CozyBridge && typeof global.CozyBridge.toast === 'function') {
      global.CozyBridge.toast(msg, tone);
    }
  }

  function syncHudStats() {
    if (global.CozyBridge && typeof global.CozyBridge.updateState === 'function') {
      const cur = getBridgeState();
      if (cur.combo !== store.combo || cur.streak !== store.streak) {
        global.CozyBridge.updateState({
          combo: store.combo,
          streak: store.streak,
        });
      }
    }
    const streakEl = document.getElementById('hudStreak');
    const comboEl = document.getElementById('hudCombo');
    if (streakEl) {
      streakEl.textContent = store.streak > 0 ? String(store.streak) : '0';
    }
    if (comboEl) {
      comboEl.textContent = isGoldenActive() ? `⚡ 5/5` : `${store.combo}/${COMBO_MAX}`;
    }
  }

  // Đọc đúng chế độ học đang chọn trên Header (Kết hợp / Gõ từ / Chọn)
  function detectHeaderStudyStyle() {
    // 1. Kiểm tra các nút active trên Header (hỗ trợ nhiều kiểu đặt class/attribute)
    const activeCandidates = document.querySelectorAll(
      'header .active, header [aria-pressed="true"], .hud-header .active, [data-study-style].active, [data-style].active, .style-pill.active, .study-mode-btn.active'
    );
    for (const el of activeCandidates) {
      const ds = (el.dataset?.studyStyle || el.dataset?.style || el.dataset?.mode || '').toLowerCase();
      if (ds === 'mixed' || ds === 'typing' || ds === 'choice') return ds;
      const txt = (el.textContent || '').toLowerCase().trim();
      if (txt.includes('kết hợp')) return 'mixed';
      if (txt.includes('gõ từ') || txt.includes('gõ')) return 'typing';
      if (txt.includes('chọn') || txt.includes('trắc nghiệm')) return 'choice';
    }

    // 2. Fallback qua SRS.getStudyStyle()
    if (global.SRS && typeof global.SRS.getStudyStyle === 'function') {
      const s = global.SRS.getStudyStyle();
      if (['mixed', 'typing', 'choice'].includes(s)) return s;
    }
    return 'mixed';
  }

  function setStudyStyle(style) {
    if (!['mixed', 'typing', 'choice'].includes(style)) return;
    if (global.SRS && typeof global.SRS.setStudyStyle === 'function') {
      global.SRS.setStudyStyle(style);
    }
  }

  // Theo dõi khi người chơi bấm nút đổi chế độ trên Header để đồng bộ với SRS
  function bindHeaderStyleSync() {
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target?.closest?.('button, [role="button"]');
        if (!btn) return;
        const inHeader = btn.closest('header, .hud-header, .top-bar, .hud-top');
        if (!inHeader && !btn.dataset?.studyStyle && !btn.dataset?.style) return;

        const ds = (btn.dataset?.studyStyle || btn.dataset?.style || '').toLowerCase();
        const txt = (btn.textContent || '').toLowerCase().trim();

        if (ds === 'mixed' || txt === 'kết hợp' || txt.includes('kết hợp')) setStudyStyle('mixed');
        else if (ds === 'typing' || txt === 'gõ từ' || txt.includes('gõ từ')) setStudyStyle('typing');
        else if (ds === 'choice' || txt === 'chọn' || txt.includes('chọn')) setStudyStyle('choice');
      },
      true
    );
  }

  // ==========================================================================
  // 4. LOGIC CHỌN TỪ ĐẾN HẠN & SINH CÂU HỎI (KẾT HỢP / GÕ TỪ / CHỌN)
  // ==========================================================================
  let mixedCursor = 0;

  function pickDueOrPoolWord(excludeIds = []) {
    if (!global.SRS) return null;
    const excluded = new Set(Array.isArray(excludeIds) ? excludeIds : [excludeIds]);
    const due = (global.SRS.getDueWords?.() || []).filter((w) => !excluded.has(w.id));
    if (due.length > 0) {
      // Ưu tiên từ quá hạn lâu nhất + pha chút ngẫu nhiên ở top 5 để không lặp nhàm
      due.sort((a, b) => (a.nextReview || 0) - (b.nextReview || 0));
      const pool = due.slice(0, Math.min(5, due.length));
      return pool[Math.floor(Math.random() * pool.length)];
    }

    const all = (global.SRS.getAllWords?.() || []).filter((w) => !excluded.has(w.id));
    if (all.length > 0) {
      return all[Math.floor(Math.random() * all.length)];
    }
    const fallbackAll = global.SRS.getAllWords?.() || [];
    return fallbackAll[0] || null;
  }

  function resolveQuestionFormat(studyStyle) {
    if (studyStyle === 'choice') return 'choice';
    if (studyStyle === 'typing') {
      const cycle = ['meaning', 'cloze', 'dictation'];
      const mode = cycle[mixedCursor % cycle.length];
      mixedCursor += 1;
      return mode;
    }
    // Chế độ "Kết hợp": xoay vòng mượt giữa Gõ từ (nghĩa / ví dụ / nghe) và Chọn 4 đáp án
    const mixedCycle = ['meaning', 'choice', 'cloze', 'choice', 'dictation'];
    const mode = mixedCycle[mixedCursor % mixedCycle.length];
    mixedCursor += 1;
    return mode;
  }

  function buildChoiceOptions(correctItem) {
    const all = global.SRS?.getAllWords?.() || [];
    const others = all
      .filter((w) => w.id !== correctItem.id && normalizeAnswer(w.word) !== normalizeAnswer(correctItem.word))
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);

    // Nếu kho từ có ít hơn 4 từ, bổ sung đáp án gây nhiễu nhẹ
    const fallbackDistractors = [
      { id: '__d1', word: 'serene', meaning: 'thanh bình, êm đềm' },
      { id: '__d2', word: 'terrace', meaning: 'sân thượng, hiên nhà' },
      { id: '__d3', word: 'breeze', meaning: 'làn gió nhẹ' },
      { id: '__d4', word: 'meadow', meaning: 'đồng cỏ xanh' },
    ];
    while (others.length < 3) {
      const fb = fallbackDistractors[others.length];
      if (fb && normalizeAnswer(fb.word) !== normalizeAnswer(correctItem.word)) {
        others.push(fb);
      } else {
        break;
      }
    }

    const opts = [
      { id: correctItem.id, word: correctItem.word, ipa: correctItem.ipa || '', meaning: correctItem.meaning, isCorrect: true },
      ...others.map((o) => ({ id: o.id, word: o.word, ipa: o.ipa || '', meaning: o.meaning, isCorrect: false })),
    ];

    // Xáo trộn Fisher-Yates
    for (let i = opts.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
  }

  function buildClozeHtml(item) {
    if (!item.example) {
      return `Nghĩa: <strong>${escapeHtml(item.meaning)}</strong> — <span class="vl-cloze-blank">_______</span>`;
    }
    const escapedEx = escapeHtml(item.example);
    const wordEsc = escapeRegExp(escapeHtml(item.word));
    const re = new RegExp(`\\b${wordEsc}[a-z]*\\b`, 'i');
    if (re.test(escapedEx)) {
      return escapedEx.replace(re, '<span class="vl-cloze-blank">_______</span>');
    }
    return `${escapedEx} <span class="vl-cloze-blank">_______</span>`;
  }

  // ==========================================================================
  // 5. COMBO (⚡ 0/5 -> 5/5), STREAK (🔥) & GIỜ VÀNG KHU PHỐ (2 PHÚT)
  // ==========================================================================
  function triggerGoldenHour(durationMs = GOLDEN_DURATION_MS) {
    const now = Date.now();
    const base = Math.max(now, store.goldenUntil || 0);
    store.goldenUntil = Math.min(now + GOLDEN_MAX_MS, base + durationMs);
    store.stats.goldenTriggered += 1;
    saveStore();

    addDiamonds(1);
    addCoins(30, 'Kích hoạt Giờ Vàng Khu Phố!');
    toast('✨ GIỜ VÀNG KHU PHỐ (2 PHÚT)! Mọi thu tiền & nâng cấp x2 Xu + thưởng 💎!', 'sage');

    spawnScreenStarBurst(18);
    updateGoldenBanner();
    advanceMicroQuest('golden', 1);
  }

  function onVocabWordResult(isCorrect, item, qualityOverride = null) {
    if (item && global.SRS && typeof global.SRS.applyRating === 'function') {
      const q = qualityOverride || (isCorrect ? 3 : 1);
      global.SRS.applyRating(item.id, q);
    }

    if (isCorrect) {
      store.streak = (store.streak || 0) + 1;
      if (store.streak > (store.bestStreak || 0)) store.bestStreak = store.streak;
      store.combo = (store.combo || 0) + 1;
      store.stats.totalSolved += 1;

      const reachedGolden = store.combo >= COMBO_MAX;
      if (reachedGolden) {
        store.combo = 0;
        saveStore();
        syncHudStats();
        triggerGoldenHour(GOLDEN_DURATION_MS);
      } else {
        saveStore();
        syncHudStats();
      }

      advanceMicroQuest('vocab', 1);

      if (global.CozyBridge && typeof global.CozyBridge.emit === 'function') {
        global.CozyBridge.emit('vocabAnswered', {
          correct: true,
          item,
          streak: store.streak,
          combo: store.combo,
          goldenActive: isGoldenActive(),
        });
      }
    } else {
      store.streak = 0;
      store.combo = 0;
      saveStore();
      syncHudStats();

      if (global.CozyBridge && typeof global.CozyBridge.emit === 'function') {
        global.CozyBridge.emit('vocabAnswered', {
          correct: false,
          item,
          streak: 0,
          combo: 0,
          goldenActive: isGoldenActive(),
        });
      }
    }
  }

  // ==========================================================================
  // 6. MICRO-QUESTS SIÊU NGẮN XOAY VÒNG
  // ==========================================================================
  let questWidgetEl = null;
  let questCelebrateTimer = null;

  function getCurrentQuest() {
    const idx = ((store.questIndex || 0) % MICRO_QUEST_POOL.length + MICRO_QUEST_POOL.length) % MICRO_QUEST_POOL.length;
    const def = MICRO_QUEST_POOL[idx];
    return {
      ...def,
      progress: clamp(store.questProgress || 0, 0, def.target),
    };
  }

  function ensureQuestWidget() {
    if (questWidgetEl && document.body.contains(questWidgetEl)) return questWidgetEl;
    questWidgetEl = document.createElement('div');
    questWidgetEl.id = QUEST_WIDGET_ID;
    questWidgetEl.className = 'vl-quest-card';
    document.body.appendChild(questWidgetEl);
    return questWidgetEl;
  }

  function renderQuestWidget(justCompleted = false) {
    const el = ensureQuestWidget();
    const q = getCurrentQuest();
    const pct = Math.round((q.progress / q.target) * 100);

    el.classList.toggle('is-done', justCompleted);
    el.innerHTML = `
      <div class="vl-quest-top">
        <span class="vl-quest-badge">${q.icon} Mục tiêu nhỏ</span>
        <span class="vl-quest-reward">+${q.rewardCoins} xu · +${q.rewardDiamonds} 💎</span>
      </div>
      <div class="vl-quest-body">
        <span class="vl-quest-label">${escapeHtml(q.label)}</span>
        <strong class="vl-quest-count">${q.progress}/${q.target}</strong>
      </div>
      <div class="vl-quest-track">
        <div class="vl-quest-fill" style="width:${pct}%"></div>
      </div>
    `;
  }

  function advanceMicroQuest(type, amount = 1) {
    const q = getCurrentQuest();
    if (q.type !== type) return;

    store.questProgress = clamp((store.questProgress || 0) + amount, 0, q.target);
    saveStore();

    if (store.questProgress >= q.target) {
      renderQuestWidget(true);
      const mult = isGoldenActive() ? 2 : 1;
      const totalCoins = q.rewardCoins * mult;
      addCoins(totalCoins, `Xong mục tiêu: ${q.label}`);
      addDiamonds(q.rewardDiamonds);
      spawnScreenStarBurst(10);

      store.completedQuests = (store.completedQuests || 0) + 1;
      store.questIndex = (store.questIndex + 1) % MICRO_QUEST_POOL.length;
      store.questProgress = 0;
      saveStore();

      if (questCelebrateTimer) clearTimeout(questCelebrateTimer);
      questCelebrateTimer = setTimeout(() => {
        renderQuestWidget(false);
      }, 1350);
    } else {
      renderQuestWidget(false);
    }
  }

  // ==========================================================================
  // 7. HIỆU ỨNG CANVAS: HẠT SAO GIỜ VÀNG, TRÁI TIM CƯ DÂN & ĐỒNG XU BAY LÊN
  // ==========================================================================
  let fxCanvas = null;
  let fxCtx = null;
  const ambientStars = [];
  const floatingHearts = [];
  const screenCoins = [];
  const screenFloatLabels = [];
  let lastAmbientSpawn = 0;
  let lastHeartSpawn = 0;

  function ensureFxCanvas() {
    if (fxCanvas && document.body.contains(fxCanvas)) return fxCanvas;
    fxCanvas = document.createElement('canvas');
    fxCanvas.id = FX_CANVAS_ID;
    fxCanvas.className = 'vl-fx-canvas';
    document.body.appendChild(fxCanvas);
    fxCtx = fxCanvas.getContext('2d');
    return fxCanvas;
  }

  function spawnScreenStarBurst(count = 12) {
    const w = global.innerWidth;
    const h = global.innerHeight;
    for (let i = 0; i < count; i += 1) {
      const edge = i % 4;
      let x = Math.random() * w;
      let y = Math.random() * h;
      if (edge === 0) y = 40 + Math.random() * 90;
      else if (edge === 1) y = h - 40 - Math.random() * 90;
      else if (edge === 2) x = 30 + Math.random() * 110;
      else x = w - 30 - Math.random() * 110;

      ambientStars.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.25 - Math.random() * 0.55,
        size: 5 + Math.random() * 5,
        life: 1,
        decay: 0.008 + Math.random() * 0.008,
        twinkleOffset: Math.random() * Math.PI * 2,
        color: i % 2 === 0 ? '#F4C97A' : '#F4B6C2',
      });
    }
  }

  function spawnRentCoinBurstUI(amount, goldenBonus = false) {
    const startX = global.innerWidth * 0.5;
    const startY = global.innerHeight * 0.58;
    const coinsHud = document.getElementById('hudCoins');
    const rect = coinsHud ? coinsHud.getBoundingClientRect() : { left: 110, top: 26, width: 40, height: 20 };
    const endX = rect.left + rect.width * 0.5;
    const endY = rect.top + rect.height * 0.5;

    const count = clamp(Math.ceil(amount / 18) + 6, 7, 15);
    for (let i = 0; i < count; i += 1) {
      screenCoins.push({
        sx: startX + (Math.random() - 0.5) * 80,
        sy: startY + (Math.random() - 0.5) * 35,
        cx: (startX + endX) * 0.5 + (Math.random() - 0.5) * 180,
        cy: Math.min(startY, endY) - 60 - Math.random() * 90,
        ex: endX,
        ey: endY,
        t: -i * 0.045,
        speed: 0.028 + Math.random() * 0.01,
        r: 7 + Math.random() * 3,
      });
    }

    screenFloatLabels.push({
      x: startX,
      y: startY - 20,
      vy: -1.1,
      life: 1,
      text: goldenBonus
        ? `+${amount.toLocaleString('vi-VN')} xu (x2 Giờ Vàng) +1 💎`
        : `+${amount.toLocaleString('vi-VN')} xu!`,
      bg: goldenBonus ? '#FFF4D6' : '#EBF5E6',
    });
  }

  function getResidentScreenPoints() {
    const pts = [];
    const engine = global.TownEngine;
    const list = engine?.residents || engine?.walkers || engine?.state?.residents || [];
    const arr = Array.isArray(list) ? list : Object.values(list || {});

    arr.slice(0, 12).forEach((r) => {
      if (!r) return;
      const wx = Number.isFinite(r.worldX) ? r.worldX : Number.isFinite(r.x) ? r.x : null;
      const wy = Number.isFinite(r.worldY) ? r.worldY : Number.isFinite(r.y) ? r.y : null;
      if (wx === null || wy === null) return;

      let sx = wx;
      let sy = wy;
      if (engine && typeof engine.worldToScreen === 'function') {
        const p = engine.worldToScreen(wx, wy);
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
          sx = p.x;
          sy = p.y;
        }
      } else if (global.HighriseRender && typeof global.HighriseRender.worldToScreen === 'function') {
        const p = global.HighriseRender.worldToScreen(wx, wy);
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
          sx = p.x;
          sy = p.y;
        }
      }
      if (sx > 20 && sx < global.innerWidth - 20 && sy > 50 && sy < global.innerHeight - 40) {
        pts.push({ x: sx, y: sy - 34 });
      }
    });

    // Nếu chưa đọc được tọa độ cư dân trực tiếp, rải nhẹ ở nửa giữa khung cảnh
    if (!pts.length) {
      pts.push({
        x: global.innerWidth * (0.24 + Math.random() * 0.52),
        y: global.innerHeight * (0.38 + Math.random() * 0.34),
      });
    }
    return pts;
  }

  function drawFourPointStar(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.36;
      const a = (i * Math.PI) / 4;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  let goldenBannerEl = null;

  function ensureGoldenBanner() {
    if (goldenBannerEl && document.body.contains(goldenBannerEl)) return goldenBannerEl;
    goldenBannerEl = document.createElement('div');
    goldenBannerEl.id = GOLDEN_PILL_ID;
    goldenBannerEl.className = 'vl-golden-banner';
    goldenBannerEl.hidden = true;
    document.body.appendChild(goldenBannerEl);
    return goldenBannerEl;
  }

  function updateGoldenBanner() {
    const el = ensureGoldenBanner();
    const active = isGoldenActive();
    document.body.classList.toggle('vl-golden-active', active);
    if (!active) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.innerHTML = `
      <span class="vl-golden-spark">✨</span>
      <span><strong>Giờ Vàng Khu Phố</strong> · x2 Xu &amp; +💎</span>
      <span class="vl-golden-timer">${formatMMSS(getGoldenRemainingMs())}</span>
    `;
  }

  function renderFxLoop(now) {
    const canvas = ensureFxCanvas();
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const w = global.innerWidth;
    const h = global.innerHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    }

    if (fxCtx) {
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.clearRect(0, 0, w, h);

      const golden = isGoldenActive();
      if (golden) {
        if (now - lastAmbientSpawn > 480 && ambientStars.length < 18) {
          lastAmbientSpawn = now;
          spawnScreenStarBurst(1);
        }
        if (now - lastHeartSpawn > 950 && floatingHearts.length < 10) {
          lastHeartSpawn = now;
          const pts = getResidentScreenPoints();
          const pick = pts[Math.floor(Math.random() * pts.length)];
          if (pick) {
            floatingHearts.push({
              x: pick.x + (Math.random() - 0.5) * 16,
              y: pick.y,
              vy: -0.55 - Math.random() * 0.35,
              life: 1,
              size: 13 + Math.random() * 4,
            });
          }
        }
      }

      // 1. Vẽ hạt sao lấp lánh nhẹ
      for (let i = ambientStars.length - 1; i >= 0; i -= 1) {
        const s = ambientStars[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.decay;
        if (s.life <= 0) {
          ambientStars.splice(i, 1);
          continue;
        }
        const twinkle = 0.65 + 0.35 * Math.sin(now * 0.008 + s.twinkleOffset);
        drawFourPointStar(fxCtx, s.x, s.y, s.size * twinkle, s.color, s.life * 0.88);
      }

      // 2. Vẽ trái tim cư dân trong Giờ Vàng
      for (let i = floatingHearts.length - 1; i >= 0; i -= 1) {
        const ht = floatingHearts[i];
        ht.y += ht.vy;
        ht.x += Math.sin(now * 0.004 + i) * 0.25;
        ht.life -= 0.011;
        if (ht.life <= 0) {
          floatingHearts.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = clamp(ht.life, 0, 1);
        fxCtx.font = `${Math.round(ht.size)}px system-ui, sans-serif`;
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        fxCtx.fillText('💖', ht.x, ht.y);
        fxCtx.restore();
      }

      // 3. Vẽ đồng xu bay lên thanh HUD khi thu tiền qua từ vựng
      for (let i = screenCoins.length - 1; i >= 0; i -= 1) {
        const c = screenCoins[i];
        c.t += c.speed;
        if (c.t < 0) continue;
        if (c.t >= 1) {
          screenCoins.splice(i, 1);
          continue;
        }
        const t = c.t;
        const inv = 1 - t;
        const x = inv * inv * c.sx + 2 * inv * t * c.cx + t * t * c.ex;
        const y = inv * inv * c.sy + 2 * inv * t * c.cy + t * t * c.ey;

        fxCtx.save();
        fxCtx.translate(x, y);
        fxCtx.fillStyle = '#F6D383';
        fxCtx.strokeStyle = '#523B31';
        fxCtx.lineWidth = 1.8;
        fxCtx.beginPath();
        fxCtx.arc(0, 0, c.r, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.stroke();

        fxCtx.fillStyle = '#FFFDF9';
        fxCtx.beginPath();
        fxCtx.arc(-c.r * 0.28, -c.r * 0.28, c.r * 0.28, 0, Math.PI * 2);
        fxCtx.fill();
        fxCtx.restore();
      }

      // 4. Nhãn thưởng nổi
      for (let i = screenFloatLabels.length - 1; i >= 0; i -= 1) {
        const lb = screenFloatLabels[i];
        lb.y += lb.vy;
        lb.life -= 0.015;
        if (lb.life <= 0) {
          screenFloatLabels.splice(i, 1);
          continue;
        }
        fxCtx.save();
        fxCtx.globalAlpha = clamp(lb.life * 1.4, 0, 1);
        fxCtx.font = '800 13.5px "Nunito", "Quicksand", system-ui, sans-serif';
        const tw = fxCtx.measureText(lb.text).width;
        const bw = tw + 22;
        const bh = 28;
        fxCtx.fillStyle = lb.bg;
        fxCtx.strokeStyle = '#523B31';
        fxCtx.lineWidth = 1.8;
        roundRectPath(fxCtx, lb.x - bw / 2, lb.y - bh / 2, bw, bh, 14);
        fxCtx.fill();
        fxCtx.stroke();

        fxCtx.fillStyle = '#523B31';
        fxCtx.textAlign = 'center';
        fxCtx.textBaseline = 'middle';
        fxCtx.fillText(lb.text, lb.x, lb.y + 0.5);
        fxCtx.restore();
      }
    }

    global.requestAnimationFrame(renderFxLoop);
  }

  // ==========================================================================
  // 8. HỘP THOẠI HỌC TỪ VỰNG KHÔNG ĐỘ TRỄ (HỖ TRỢ KẾT HỢP / GÕ TỪ / CHỌN)
  // ==========================================================================
  let modalEl = null;
  let activeGate = null;

  function ensureModalEl() {
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = MODAL_ID;
    modalEl.className = 'vl-modal-backdrop';
    modalEl.hidden = true;
    modalEl.innerHTML = `<div class="vl-modal-card" role="dialog" aria-modal="true" id="vlModalCard"></div>`;
    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeVocabGate(true);
    });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function isGateOpen() {
    return Boolean(modalEl && !modalEl.hidden && activeGate);
  }

  function closeVocabGate(triggerCancel = true) {
    if (modalEl) modalEl.hidden = true;
    const cancelCb = triggerCancel ? activeGate?.onCancel : null;
    activeGate = null;
    if (typeof cancelCb === 'function') cancelCb();
  }

  function openVocabGate(options = {}) {
    const count = Math.max(1, Number(options.count) || 1);
    const studyStyle = options.studyStyle || detectHeaderStudyStyle();
    const firstWord = pickDueOrPoolWord([]);

    if (!firstWord) {
      toast('Kho từ vựng đang trống, hãy thêm từ trước nhé!', 'peach');
      if (typeof options.onSuccess === 'function') options.onSuccess({ bypassed: true });
      return;
    }

    const format = resolveQuestionFormat(studyStyle);
    activeGate = {
      title: options.title || 'Trả lời 1 từ vựng để thực hiện',
      subtitle: options.subtitle || '',
      actionTag: options.actionTag || 'action', // 'rent' | 'upgrade' | 'amenity' | 'exam' | 'talk'
      total: count,
      solved: 0,
      usedIds: [firstWord.id],
      studyStyle,
      format,
      item: firstWord,
      choices: format === 'choice' ? buildChoiceOptions(firstWord) : [],
      selectedChoiceIdx: -1,
      eliminatedChoices: new Set(),
      hintReveal: 0,
      wrongAttempt: false,
      hadMistake: false,
      draftValue: '',
      solvedStepFlash: false,
      onSuccess: options.onSuccess || null,
      onCancel: options.onCancel || null,
    };

    const backdrop = ensureModalEl();
    backdrop.hidden = false;
    renderVocabGate();

    if (activeGate.format === 'dictation' && global.SRS?.speak) {
      global.SRS.speak(activeGate.item.word, 0.94);
    }
  }

  function advanceGateToNextWord() {
    if (!activeGate) return;
    activeGate.solved += 1;

    if (activeGate.solved >= activeGate.total) {
      const doneCb = activeGate.onSuccess;
      const golden = isGoldenActive();
      closeVocabGate(false);
      if (typeof doneCb === 'function') {
        doneCb({ goldenActive: golden, multiplier: golden ? 2 : 1 });
      }
      return;
    }

    const nextWord = pickDueOrPoolWord(activeGate.usedIds);
    const nextFormat = resolveQuestionFormat(activeGate.studyStyle);
    activeGate.usedIds.push(nextWord.id);
    activeGate.item = nextWord;
    activeGate.format = nextFormat;
    activeGate.choices = nextFormat === 'choice' ? buildChoiceOptions(nextWord) : [];
    activeGate.selectedChoiceIdx = -1;
    activeGate.eliminatedChoices = new Set();
    activeGate.hintReveal = 0;
    activeGate.wrongAttempt = false;
    activeGate.hadMistake = false;
    activeGate.draftValue = '';
    activeGate.solvedStepFlash = false;

    renderVocabGate();
    if (activeGate.format === 'dictation' && global.SRS?.speak) {
      global.SRS.speak(activeGate.item.word, 0.94);
    }
  }

  function handleGateAnswerCorrect() {
    if (!activeGate || activeGate.solvedStepFlash) return;
    const item = activeGate.item;
    const q = activeGate.hadMistake || activeGate.hintReveal > 0 ? 2 : 3;

    activeGate.solvedStepFlash = true;
    onVocabWordResult(true, item, q);
    if (global.SRS?.speak) global.SRS.speak(item.word, 0.96);

    // Hiển thị phản hồi nhẹ nhàng + chuyển bước / thu tiền ngay không độ trễ
    const card = document.getElementById('vlModalCard');
    card?.classList.add('is-correct-flash');
    toast(`✅ ${item.word}${item.ipa ? ` ${item.ipa}` : ''} — ${item.meaning}`, 'sage');

    setTimeout(() => {
      card?.classList.remove('is-correct-flash');
      advanceGateToNextWord();
    }, 140);
  }

  function handleGateAnswerWrong(inputEl) {
    if (!activeGate) return;
    activeGate.wrongAttempt = true;
    activeGate.hadMistake = true;
    onVocabWordResult(false, activeGate.item, 1);
    if (global.SRS?.speak) global.SRS.speak(activeGate.item.word, 0.88);
    renderVocabGate();
    if (inputEl) {
      const fresh = document.getElementById('vlAnswerInput');
      fresh?.focus();
      fresh?.select();
    }
  }

  function triggerGateHint() {
    if (!activeGate || activeGate.solvedStepFlash) return;
    if (activeGate.format === 'choice') {
      // Ở chế độ Chọn: Shift loại bỏ 1 đáp án sai
      const wrongIndices = activeGate.choices
        .map((c, idx) => (!c.isCorrect && !activeGate.eliminatedChoices.has(idx) ? idx : -1))
        .filter((idx) => idx >= 0);
      if (wrongIndices.length > 0) {
        activeGate.eliminatedChoices.add(wrongIndices[0]);
        activeGate.hintReveal += 1;
        renderVocabGate();
      }
      return;
    }

    const maxLetters = countWordLetters(activeGate.item.word);
    activeGate.hintReveal = Math.min(maxLetters, activeGate.hintReveal + 1);
    const inp = document.getElementById('vlAnswerInput');
    if (inp) activeGate.draftValue = inp.value;
    renderVocabGate();
  }

  function renderVocabGate() {
    const card = document.getElementById('vlModalCard');
    if (!card || !activeGate) return;

    const g = activeGate;
    const item = g.item;
    const styleLabels = { mixed: 'Kết hợp', typing: 'Gõ từ', choice: 'Chọn' };
    const formatBadge = {
      meaning: '💡 Gõ từ từ nghĩa',
      cloze: '📝 Điền vào ví dụ',
      dictation: '🎧 Nghe chép tả',
      choice: '🎯 Chọn đáp án đúng',
    }[g.format];

    const dotMask = buildDotMask(item.word, g.hintReveal);
    const totalLetters = countWordLetters(item.word);
    const golden = isGoldenActive();

    let promptHtml = '';
    if (g.format === 'cloze') {
      promptHtml = `
        <div class="vl-cloze-en">${buildClozeHtml(item)}</div>
        ${item.exampleVi ? `<div class="vl-cloze-vi">${escapeHtml(item.exampleVi)}</div>` : ''}
        <div class="vl-meta-row">
          <span>Nghĩa: <strong>${escapeHtml(item.meaning)}</strong></span>
          ${item.ipa ? `<span class="vl-ipa-chip">${escapeHtml(item.ipa)}</span>` : ''}
        </div>
      `;
    } else if (g.format === 'dictation') {
      promptHtml = `
        <div class="vl-dict-row">
          <button class="vl-mini-btn" type="button" id="vlBtnSpeak">🔊 Nghe lại (M)</button>
          <button class="vl-mini-btn" type="button" id="vlBtnSpeakSlow">🐢 Chậm 0.7x</button>
        </div>
        <div class="vl-dot-mask">${escapeHtml(dotMask)} <span class="vl-dot-len">(${totalLetters} chữ)</span></div>
      `;
    } else if (g.format === 'choice') {
      promptHtml = `
        <div class="vl-meaning-big">${escapeHtml(item.meaning)}</div>
        ${item.example ? `<div class="vl-cloze-vi" style="margin-top:4px;">${buildClozeHtml(item)}</div>` : ''}
      `;
    } else {
      promptHtml = `
        <div class="vl-meaning-big">${escapeHtml(item.meaning)}</div>
        <div class="vl-meta-row">
          ${item.ipa ? `<span class="vl-ipa-chip">${escapeHtml(item.ipa)}</span>` : ''}
          <span>${totalLetters} chữ cái</span>
        </div>
      `;
    }

    const hintBannerHtml =
      g.format !== 'choice' && g.hintReveal > 0
        ? `<div class="vl-hint-pill">Gợi ý: <strong>${escapeHtml(dotMask)}</strong></div>`
        : '';

    let interactionHtml = '';
    if (g.format === 'choice') {
      interactionHtml = `
        <div class="vl-choice-grid">
          ${g.choices
            .map((opt, idx) => {
              const elim = g.eliminatedChoices.has(idx);
              const selected = g.selectedChoiceIdx === idx;
              return `
                <button
                  type="button"
                  class="vl-choice-btn ${selected ? 'is-selected' : ''} ${elim ? 'is-eliminated' : ''}"
                  data-choice-idx="${idx}"
                  ${elim ? 'disabled' : ''}
                >
                  <span class="vl-choice-num">${idx + 1}</span>
                  <span class="vl-choice-word">${escapeHtml(opt.word)}</span>
                  ${opt.ipa ? `<span class="vl-choice-ipa">${escapeHtml(opt.ipa)}</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="vl-choice-submit-row">
          <button class="vl-btn-primary" type="button" id="vlBtnSubmitChoice" ${g.selectedChoiceIdx < 0 ? 'disabled' : ''}>
            Enter · Xác nhận ngay
          </button>
        </div>
      `;
    } else {
      interactionHtml = `
        <div class="vl-input-row">
          <input
            id="vlAnswerInput"
            type="text"
            class="vl-input ${g.wrongAttempt ? 'is-wrong' : ''}"
            placeholder="Gõ từ tiếng Anh rồi nhấn Enter..."
            autocomplete="off"
            spellcheck="false"
            value="${escapeHtml(g.draftValue || '')}"
          />
          <button class="vl-btn-soft" type="button" id="vlBtnHint" title="Gợi ý chữ cái (Shift)">Shift</button>
          <button class="vl-btn-primary" type="button" id="vlBtnSubmit">Enter</button>
        </div>
      `;
    }

    const comboPips = Array.from({ length: COMBO_MAX }, (_, idx) => {
      const filled = golden || idx < store.combo;
      return `<span class="vl-pip ${filled ? 'is-on' : ''} ${golden ? 'is-gold' : ''}"></span>`;
    }).join('');

    card.innerHTML = `
      <div class="vl-modal-head">
        <div class="vl-head-left">
          <div class="vl-title">${escapeHtml(g.title)}</div>
          <div class="vl-sub">
            <span class="vl-tag">${formatBadge}</span>
            <span class="vl-tag is-cream">Chế độ: ${styleLabels[g.studyStyle] || 'Kết hợp'}</span>
            ${g.total > 1 ? `<span class="vl-tag is-sage">Câu ${g.solved + 1}/${g.total}</span>` : ''}
          </div>
        </div>
        <button class="vl-close-btn" type="button" id="vlBtnClose">Esc</button>
      </div>

      <div class="vl-status-strip">
        <div class="vl-combo-wrap">
          <span>⚡ ${golden ? 'GIỜ VÀNG x2' : `${store.combo}/${COMBO_MAX}`}</span>
          <div class="vl-pips">${comboPips}</div>
        </div>
        <div class="vl-streak-pill">🔥 ${store.streak}</div>
      </div>

      <div class="vl-prompt-box">
        ${promptHtml}
        ${hintBannerHtml}
      </div>

      ${
        g.wrongAttempt
          ? `<div class="vl-wrong-msg">Chưa đúng — đã phát âm lại, gõ tiếp hoặc nhấn <strong>Shift</strong> để gợi ý!</div>`
          : ''
      }

      ${interactionHtml}

      <div class="vl-shortcuts">
        <span><kbd>Shift</kbd> Gợi ý</span>
        <span><kbd>M</kbd> Nghe lại</span>
        ${g.format === 'choice' ? '<span><kbd>1-4</kbd> Chọn</span>' : ''}
        <span><kbd>Enter</kbd> Nộp &amp; Thu ngay</span>
        <span><kbd>Esc</kbd> Thoát</span>
      </div>
    `;

    card.querySelector('#vlBtnClose')?.addEventListener('click', () => closeVocabGate(true));
    card.querySelector('#vlBtnSpeak')?.addEventListener('click', () => global.SRS?.speak?.(item.word, 0.94));
    card.querySelector('#vlBtnSpeakSlow')?.addEventListener('click', () => global.SRS?.speak?.(item.word, 0.7));
    card.querySelector('#vlBtnHint')?.addEventListener('click', triggerGateHint);

    if (g.format === 'choice') {
      const submitSelectedChoice = () => {
        if (g.selectedChoiceIdx < 0) return;
        const picked = g.choices[g.selectedChoiceIdx];
        if (!picked) return;
        if (picked.isCorrect) {
          handleGateAnswerCorrect();
        } else {
          g.eliminatedChoices.add(g.selectedChoiceIdx);
          g.selectedChoiceIdx = -1;
          handleGateAnswerWrong(null);
        }
      };

      card.querySelectorAll('[data-choice-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.choiceIdx);
          if (g.eliminatedChoices.has(idx)) return;
          if (g.selectedChoiceIdx === idx) {
            submitSelectedChoice();
          } else {
            g.selectedChoiceIdx = idx;
            renderVocabGate();
          }
        });
      });

      card.querySelector('#vlBtnSubmitChoice')?.addEventListener('click', submitSelectedChoice);
      g.submitCurrent = submitSelectedChoice;
    } else {
      const inputEl = card.querySelector('#vlAnswerInput');
      const submitTyped = () => {
        if (!inputEl) return;
        const val = normalizeAnswer(inputEl.value);
        if (!val) {
          inputEl.focus();
          return;
        }
        g.draftValue = inputEl.value;
        if (val === normalizeAnswer(item.word)) {
          handleGateAnswerCorrect();
        } else {
          handleGateAnswerWrong(inputEl);
        }
      };

      card.querySelector('#vlBtnSubmit')?.addEventListener('click', submitTyped);
      g.submitCurrent = submitTyped;

      if (inputEl) {
        global.requestAnimationFrame(() => {
          inputEl.focus();
          inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
        });
        inputEl.addEventListener('input', () => {
          g.draftValue = inputEl.value;
        });
        inputEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            submitTyped();
          }
        });
      }
    }
  }

  // ==========================================================================
  // 9. THU TIỀN THUÊ BẮT BUỘC QUA 1 TỪ VỰNG + HIỆU ỨNG XU BAY LÊN
  // ==========================================================================
  let origHighriseCollect = null;
  let origTownCollect = null;

  function findCollectibleRoomTarget() {
    // 1. Ưu tiên phòng mà Chủ nhà đang đứng ngay trước cửa
    const active = global.LandlordInteract?.getActiveTarget?.();
    if (active && active.kind === 'room') {
      // Đọc lại pendingCoins thực tế mới nhất
      let livePending = Math.floor(Number(active.pendingCoins) || 0);
      if (active.source === 'highrise' && global.HighriseCore?.getUnitSnapshot) {
        const snap = global.HighriseCore.getUnitSnapshot(active.buildingId, active.unitId);
        if (snap) livePending = Math.floor(Number(snap.pendingCoins) || 0);
      } else if (active.raw) {
        livePending = Math.floor(
          Number(
            active.raw.pendingCoins ??
              active.raw.pendingRent ??
              active.raw.uncollectedRent ??
              active.raw.coinsReady ??
              active.raw.rentReady ??
              livePending
          )
        );
      }
      if (livePending > 0) {
        return { ...active, pendingCoins: livePending };
      }
    }

    // 2. Fallback: Tìm phòng đang có tiền thuê nhiều nhất (khi người chơi bấm nút Thu tiền trên HUD)
    let best = null;
    if (global.HighriseCore && typeof global.HighriseCore.getAllBuildings === 'function') {
      global.HighriseCore.getAllBuildings().forEach((b) => {
        if (!b.unlocked) return;
        (b.units || []).forEach((u) => {
          const p = Math.floor(Number(u.pendingCoins) || 0);
          if (p > 0 && (!best || p > best.pendingCoins)) {
            best = {
              kind: 'room',
              source: 'highrise',
              id: `hr:${b.id}:${u.unitId}`,
              buildingId: b.id,
              unitId: u.unitId,
              roomCode: u.roomCode,
              label: `${u.roomCode} · ${b.shortName || b.name}`,
              pendingCoins: p,
              raw: u,
            };
          }
        });
      });
    }

    const engine = global.TownEngine;
    const pools = [engine?.villas, engine?.rooms, engine?.houses, engine?.apartments, engine?.state?.rooms];
    pools.forEach((pool) => {
      if (!pool) return;
      const arr = Array.isArray(pool) ? pool : Object.values(pool);
      arr.forEach((item, idx) => {
        if (!item || typeof item !== 'object') return;
        const p = Math.floor(
          Number(item.pendingCoins ?? item.pendingRent ?? item.uncollectedRent ?? item.coinsReady ?? item.rentReady ?? 0)
        );
        if (p > 0 && (!best || p > best.pendingCoins)) {
          best = {
            kind: 'room',
            source: 'town_villa',
            id: `villa:${item.id || item.roomId || idx}`,
            villaId: item.id || item.roomId || idx,
            roomCode: item.roomCode || item.name || `Phòng ${idx + 1}`,
            label: item.name || item.roomCode || `Biệt thự ${idx + 1}`,
            pendingCoins: p,
            raw: item,
          };
        }
      });
    });

    return best;
  }

  function executeApprovedRentCollection(roomTarget) {
    if (!roomTarget) return 0;
    const golden = isGoldenActive();
    const mult = golden ? 2 : 1;
    let collected = 0;

    if (roomTarget.source === 'highrise' && global.HighriseCore) {
      const fn = origHighriseCollect || global.HighriseCore.collectUnitRent.bind(global.HighriseCore);
      const res = fn(roomTarget.buildingId, roomTarget.unitId, {
        multiplier: mult,
        __vocabApproved: true,
      });
      if (res && res.ok) {
        collected = Number(res.amount) || 0;
      }
    } else if (roomTarget.source === 'town_villa' && roomTarget.raw) {
      const raw = roomTarget.raw;
      const baseAmt = Math.floor(
        Number(raw.pendingCoins ?? raw.pendingRent ?? raw.uncollectedRent ?? raw.coinsReady ?? raw.rentReady ?? 0)
      );
      if (baseAmt > 0) {
        if (origTownCollect) {
          origTownCollect(roomTarget.villaId, { __vocabApproved: true });
          if (mult > 1) addCoins(baseAmt * (mult - 1), `Thưởng x2 Giờ Vàng ${roomTarget.roomCode}`);
        } else {
          if ('pendingCoins' in raw) raw.pendingCoins = 0;
          if ('pendingRent' in raw) raw.pendingRent = 0;
          if ('uncollectedRent' in raw) raw.uncollectedRent = 0;
          if ('coinsReady' in raw) raw.coinsReady = 0;
          if ('rentReady' in raw) raw.rentReady = 0;
          addCoins(baseAmt * mult, `Thu tiền ${roomTarget.roomCode}`);
        }
        collected = baseAmt * mult;
      }
    }

    if (collected > 0) {
      if (golden) {
        addDiamonds(1);
      }
      store.stats.rentCollectedViaVocab += 1;
      saveStore();

      // Hiệu ứng xu bay lên trên HUD + hạt sao tại cửa phòng
      spawnRentCoinBurstUI(collected, golden);
      if (global.LandlordInteract && Number.isFinite(roomTarget.x) && Number.isFinite(roomTarget.y)) {
        global.LandlordInteract.spawnCoinBurst?.({ x: roomTarget.x, y: roomTarget.y }, collected);
      }
      advanceMicroQuest('rent', 1);
    }

    return collected;
  }

  function collectRentWithVocab(explicitTarget = null) {
    const room = explicitTarget || findCollectibleRoomTarget();
    if (!room || room.pendingCoins <= 0) {
      toast('Chưa có phòng nào có tiền thuê sẵn sàng để thu.', '');
      return;
    }

    const golden = isGoldenActive();
    const previewAmt = room.pendingCoins * (golden ? 2 : 1);

    openVocabGate({
      title: `🪙 Thu tiền ${room.roomCode} (+${previewAmt.toLocaleString('vi-VN')} xu${golden ? ' · x2 + 💎' : ''})`,
      actionTag: 'rent',
      count: 1,
      onSuccess: () => {
        executeApprovedRentCollection(room);
      },
    });
  }

  // ==========================================================================
  // 10. KHÓA MỌI HÀNH ĐỘNG MIỄN PHÍ & BÀI THI 3 TỪ CHO "🎓 THI Lv.X!"
  // ==========================================================================
  const patchedTargets = new WeakSet();

  function patchGameApis() {
    // 1. Chuyển hướng SRS.openQuickChallenge sang hộp thoại siêu mượt của VocabLoop
    if (global.SRS && !patchedTargets.has(global.SRS)) {
      patchedTargets.add(global.SRS);
      global.SRS.openQuickChallenge = function (options = {}) {
        const title = options.title || 'Trả lời từ vựng để tiếp tục';
        const isUpgrade = /nâng cấp|nội thất|tiện ích|mở khóa/i.test(title);
        const isTalk = /tâm sự|trò chuyện/i.test(title);
        const isAmenity = /tiện ích|quán ăn|công viên|giặt|gym|văn phòng|cà phê|xe buýt|ga tàu|siêu thị/i.test(title);

        openVocabGate({
          title,
          count: Math.max(1, Number(options.count) || 1),
          actionTag: isAmenity ? 'amenity' : isUpgrade ? 'upgrade' : isTalk ? 'talk' : 'action',
          onSuccess: (meta) => {
            if (isGoldenActive()) {
              addCoins(25, 'Thưởng Giờ Vàng Khu Phố');
              addDiamonds(1);
            }
            if (isAmenity) advanceMicroQuest('amenity', 1);
            else if (isUpgrade) {
              store.stats.upgradesViaVocab += 1;
              saveStore();
              advanceMicroQuest('upgrade', 1);
            } else if (isTalk) {
              advanceMicroQuest('talk', 1);
            }
            if (typeof options.onSuccess === 'function') options.onSuccess(meta);
          },
          onCancel: options.onCancel,
        });
      };
    }

    // 2. Bảo vệ CozyBridge.isAnyModalOpen
    if (global.CozyBridge && !patchedTargets.has(global.CozyBridge)) {
      patchedTargets.add(global.CozyBridge);
      const origCheck = global.CozyBridge.isAnyModalOpen?.bind(global.CozyBridge);
      global.CozyBridge.isAnyModalOpen = function () {
        return (origCheck ? origCheck() : false) || isGateOpen();
      };
    }

    // 3. Khóa HighriseCore: chặn tự động hút xu & nâng cấp không qua từ vựng
    if (global.HighriseCore && !patchedTargets.has(global.HighriseCore)) {
      patchedTargets.add(global.HighriseCore);
      const hc = global.HighriseCore;

      if (typeof hc.collectUnitRent === 'function') {
        origHighriseCollect = hc.collectUnitRent.bind(hc);
        hc.collectUnitRent = function (buildingId, unitId, opts = {}) {
          if (opts && opts.__vocabApproved) {
            return origHighriseCollect(buildingId, unitId, opts);
          }
          // Chặn tự động hút xu miễn phí từ landlord-interact.js
          return { ok: false, amount: 0, blockedByVocabLoop: true };
        };
      }

      if (typeof hc.upgradeFurniture === 'function') {
        const origUpg = hc.upgradeFurniture.bind(hc);
        hc.upgradeFurniture = function (buildingId, unitId, slotId, opts = {}) {
          if (opts && opts.__vocabApproved) {
            return origUpg(buildingId, unitId, slotId);
          }
          openVocabGate({
            title: '🛋️ Giải 1 từ vựng để nâng cấp nội thất',
            count: 1,
            actionTag: 'upgrade',
            onSuccess: () => {
              const res = origUpg(buildingId, unitId, slotId);
              if (res && res.ok) {
                store.stats.upgradesViaVocab += 1;
                saveStore();
                if (isGoldenActive()) addDiamonds(1);
                advanceMicroQuest('upgrade', 1);
              }
            },
          });
          return { ok: false, pendingVocab: true };
        };
      }

      // Khóa mở tòa nhà mới (yêu cầu bài thi ngắn 3 từ vựng liên tiếp)
      ['unlockBuilding', 'buildNewBuilding'].forEach((fnName) => {
        if (typeof hc[fnName] === 'function') {
          const origFn = hc[fnName].bind(hc);
          hc[fnName] = function (...args) {
            const lastArg = args[args.length - 1];
            if (lastArg && typeof lastArg === 'object' && lastArg.__vocabApproved) {
              return origFn(...args);
            }
            openVocabGate({
              title: '🎓 Bài thi 3 từ vựng để mở khóa tòa nhà mới!',
              count: 3,
              actionTag: 'exam',
              onSuccess: () => {
                store.stats.examsPassed += 1;
                saveStore();
                origFn(...args, { __vocabApproved: true });
                spawnScreenStarBurst(14);
              },
            });
            return { ok: false, pendingVocab: true };
          };
        }
      });
    }

    // 4. Khóa TownEngine.collectRoomRent nếu có
    if (global.TownEngine && !patchedTargets.has(global.TownEngine)) {
      patchedTargets.add(global.TownEngine);
      const te = global.TownEngine;
      if (typeof te.collectRoomRent === 'function') {
        origTownCollect = te.collectRoomRent.bind(te);
        te.collectRoomRent = function (villaId, opts = {}) {
          if (opts && opts.__vocabApproved) {
            return origTownCollect(villaId);
          }
          return 0;
        };
      } else {
        // Tạo hook chặn fallback trừ trực tiếp pendingCoins trong landlord-interact.js
        te.collectRoomRent = function () {
          return 0;
        };
      }
    }
  }

  // ==========================================================================
  // 11. DOM GUARD: BỎ NÚT MIỄN PHÍ, BẮT NÚT "🎓 THI Lv.X!" (3 TỪ) & THU TIỀN
  // ==========================================================================
  function sanitizeFreeButtonsInDom() {
    // 1. Ẩn nút nâng cấp thường miễn phí (không cần học) trong modal LandlordInteract
    document.querySelectorAll('[data-hr-upg="normal"], #liVillaUpgNormal').forEach((btn) => {
      btn.style.display = 'none';
    });

    // 2. Cập nhật thẻ gợi ý hành động dưới đáy (#liActionBar) khi đứng trước cửa phòng
    const active = global.LandlordInteract?.getActiveTarget?.();
    const bar = document.getElementById('liActionBar');
    if (bar && active && active.kind === 'room') {
      const liveRoom = findCollectibleRoomTarget();
      const isSameRoom = liveRoom && liveRoom.id === active.id && liveRoom.pendingCoins > 0;
      const btnsWrap = bar.querySelector('.li-bar-btns');
      if (isSameRoom && btnsWrap && !btnsWrap.querySelector('[data-vl-rent-btn]')) {
        // Bỏ nút "Thu x2" cũ (vì giờ mọi lần thu đều phải qua 1 từ)
        btnsWrap.querySelector('[data-li-act="double"]')?.remove();

        const rentBtn = document.createElement('button');
        rentBtn.type = 'button';
        rentBtn.className = 'li-pill-btn is-gold';
        rentBtn.dataset.vlRentBtn = '1';
        const mult = isGoldenActive() ? 2 : 1;
        rentBtn.innerHTML = `<span class="li-kbd">Space</span> Thu ${(liveRoom.pendingCoins * mult).toLocaleString('vi-VN')} xu (1 Từ)`;
        rentBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          collectRentWithVocab(liveRoom);
        });
        btnsWrap.prepend(rentBtn);
      }
    }
  }

  function bindDomInterceptors() {
    // Theo dõi DOM để tự động ẩn nút nâng cấp miễn phí ngay khi modal mở
    const observer = new MutationObserver(() => {
      sanitizeFreeButtonsInDom();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Bắt click toàn cục (capture phase) cho nút Thu tiền & nút "🎓 THI Lv.X!"
    document.addEventListener(
      'click',
      (e) => {
        const btn = e.target?.closest?.('button, [role="button"]');
        if (!btn) return;
        if (btn.closest(`#${MODAL_ID}`)) return; // Không chặn nút bên trong hộp thoại từ vựng

        // Nếu nút đã được VocabLoop duyệt để chạy tiếp, bỏ qua 1 lần
        if (btn.dataset.vlApprovedOnce === '1') {
          delete btn.dataset.vlApprovedOnce;
          return;
        }

        // A. Nút Thu tiền trên HUD (#btnCollect)
        if (btn.id === 'btnCollect') {
          e.preventDefault();
          e.stopImmediatePropagation();
          collectRentWithVocab();
          return;
        }

        const txt = (btn.textContent || '').trim();
        const lower = txt.toLowerCase();

        // B. Nút "🎓 THI Lv.X!" / Thăng cấp thị trấn / Mở tòa nhà mới => 3 TỪ VỰNG LIÊN TIẾP
        const isExamBtn =
          /thi\s*lv\.?\s*\d+/i.test(txt) ||
          txt.includes('🎓') ||
          btn.id === 'btnTownExam' ||
          btn.id === 'btnLevelExam' ||
          btn.dataset.action === 'townExam' ||
          (lower.includes('mở tòa') && !lower.includes('sổ')) ||
          (lower.includes('xây tòa') && !lower.includes('sổ'));

        if (isExamBtn) {
          e.preventDefault();
          e.stopImmediatePropagation();
          openVocabGate({
            title: `🎓 ${txt || 'THI THĂNG CẤP'} — Bài thi 3 từ vựng liên tiếp`,
            count: 3,
            actionTag: 'exam',
            onSuccess: () => {
              store.stats.examsPassed += 1;
              saveStore();
              if (isGoldenActive()) {
                addCoins(80, 'Thưởng Giờ Vàng vượt bài thi!');
                addDiamonds(2);
              } else {
                addDiamonds(1);
              }
              spawnScreenStarBurst(16);
              toast('🎓 Xuất sắc! Vượt qua bài thi 3 từ vựng!', 'sage');
              // Kích hoạt lại hành động gốc của nút sau khi đậu bài thi
              btn.dataset.vlApprovedOnce = '1';
              btn.click();
            },
          });
          return;
        }

        // C. Nút thu tiền miễn phí lạ trong game (nếu có)
        if ((lower.includes('thu tiền') || lower.includes('nhận tiền thuê')) && !btn.dataset.vlRentBtn) {
          const room = findCollectibleRoomTarget();
          if (room && room.pendingCoins > 0) {
            e.preventDefault();
            e.stopImmediatePropagation();
            collectRentWithVocab(room);
          }
        }
      },
      true
    );
  }

  // ==========================================================================
  // 12. PHÍM TẮT TỐC ĐỘ CAO (Space, Shift, M, Enter, Esc, 1-4)
  // ==========================================================================
  function bindKeyboard() {
    let shiftSolo = false;

    global.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Shift') {
          shiftSolo = true;
          return;
        }
        shiftSolo = false;

        // 1. Khi hộp thoại VocabLoop đang mở: khóa toàn bộ phím tắt tốc độ cao
        if (isGateOpen()) {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            closeVocabGate(true);
            return;
          }

          const tag = document.activeElement?.tagName;
          const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

          if ((e.key === 'm' || e.key === 'M') && (!isTyping || e.altKey)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            global.SRS?.speak?.(activeGate.item.word, 0.94);
            return;
          }

          if (activeGate.format === 'choice') {
            if (['1', '2', '3', '4'].includes(e.key)) {
              const idx = Number(e.key) - 1;
              if (idx < activeGate.choices.length && !activeGate.eliminatedChoices.has(idx)) {
                e.preventDefault();
                e.stopImmediatePropagation();
                activeGate.selectedChoiceIdx = idx;
                renderVocabGate();
              }
              return;
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              e.stopImmediatePropagation();
              activeGate.submitCurrent?.();
              return;
            }
          }
          return;
        }

        // 2. Khi đang ở ngoài bản đồ: [Space] mở ngay 1 từ vựng để thu tiền phòng
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (global.CozyBridge?.isAnyModalOpen?.()) return;

        if (e.code === 'Space') {
          const room = findCollectibleRoomTarget();
          if (room && room.pendingCoins > 0) {
            e.preventDefault();
            e.stopImmediatePropagation();
            collectRentWithVocab(room);
          }
        }
      },
      true
    );

    global.addEventListener(
      'keyup',
      (e) => {
        if (e.key === 'Shift' && shiftSolo && isGateOpen()) {
          shiftSolo = false;
          e.preventDefault();
          e.stopImmediatePropagation();
          triggerGateHint();
        }
      },
      true
    );
  }

  // ==========================================================================
  // 13. GIAO DIỆN COZY PASTEL (#FFFDF9 · #FAF6F0 · #523B31)
  // ==========================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .vl-fx-canvas {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 75;
      }

      /* Khung viền ánh sáng dịu khi Giờ Vàng Khu Phố hoạt động */
      body.vl-golden-active::after {
        content: '';
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 40;
        box-shadow: inset 0 0 38px rgba(244, 201, 122, 0.42);
      }

      .vl-golden-banner {
        position: fixed;
        top: 66px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 56;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        border-radius: 999px;
        background: #FFF6DC;
        color: #523B31;
        border: 2px solid #523B31;
        box-shadow: 0 4px 0 rgba(82, 59, 49, 0.14);
        font-family: "Nunito", "Quicksand", system-ui, sans-serif;
        font-size: 12.5px;
        font-weight: 700;
        animation: vlPop 0.22s ease;
      }

      .vl-golden-banner[hidden] { display: none; }

      .vl-golden-timer {
        padding: 2px 8px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1.4px solid #523B31;
        font-weight: 900;
        font-variant-numeric: tabular-nums;
      }

      /* Thẻ Micro-Quest siêu ngắn xoay vòng */
      .vl-quest-card {
        position: fixed;
        right: 16px;
        bottom: 20px;
        z-index: 46;
        width: 248px;
        padding: 10px 12px;
        background: #FFFDF9;
        color: #523B31;
        border: 2px solid #523B31;
        border-radius: 17px;
        box-shadow: 0 5px 0 rgba(82, 59, 49, 0.13);
        font-family: "Nunito", "Quicksand", system-ui, sans-serif;
        transition: transform 0.2s ease, background 0.2s ease;
      }

      body.hud-hidden .vl-quest-card {
        opacity: 0;
        pointer-events: none;
      }

      .vl-quest-card.is-done {
        background: #EBF5E6;
        transform: scale(1.03);
      }

      .vl-quest-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 800;
        color: #7D6457;
        margin-bottom: 5px;
      }

      .vl-quest-reward {
        padding: 1px 6px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.2px solid #523B31;
        color: #523B31;
      }

      .vl-quest-body {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 13px;
        font-weight: 800;
        margin-bottom: 6px;
      }

      .vl-quest-label {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .vl-quest-count {
        font-size: 12.5px;
        font-weight: 900;
        color: #487B4E;
        flex-shrink: 0;
      }

      .vl-quest-track {
        height: 7px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.3px solid #523B31;
        overflow: hidden;
      }

      .vl-quest-fill {
        height: 100%;
        background: linear-gradient(90deg, #A8C69F, #E6B873);
        border-radius: 999px;
        transition: width 0.28s ease;
      }

      /* Hộp thoại học từ vựng tốc độ cao */
      .vl-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 82;
        background: rgba(82, 59, 49, 0.32);
        backdrop-filter: blur(2.5px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: "Nunito", "Quicksand", "Segoe UI", system-ui, sans-serif;
      }

      .vl-modal-backdrop[hidden] { display: none; }

      .vl-modal-card {
        width: min(470px, 95vw);
        background: #FFFDF9;
        color: #523B31;
        border: 2.3px solid #523B31;
        border-radius: 22px;
        padding: 16px 18px 14px;
        box-shadow: 0 10px 0 rgba(82, 59, 49, 0.15), 0 18px 36px rgba(82, 59, 49, 0.2);
        animation: vlPop 0.15s ease-out;
        transition: background 0.14s ease, transform 0.14s ease;
      }

      .vl-modal-card.is-correct-flash {
        background: #EBF7E8;
        transform: scale(1.015);
      }

      @keyframes vlPop {
        from { opacity: 0; transform: translateY(8px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .vl-modal-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 10px;
      }

      .vl-title {
        font-size: 15.5px;
        font-weight: 900;
        line-height: 1.3;
        color: #523B31;
      }

      .vl-sub {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 6px;
      }

      .vl-tag {
        padding: 2px 8px;
        border-radius: 999px;
        border: 1.3px solid #523B31;
        background: #FAF6F0;
        font-size: 11px;
        font-weight: 800;
        color: #523B31;
      }

      .vl-tag.is-cream { background: #FFF4DC; }
      .vl-tag.is-sage { background: #E4F2E0; }

      .vl-close-btn {
        appearance: none;
        border: 1.8px solid #523B31;
        background: #FAF6F0;
        color: #523B31;
        border-radius: 11px;
        padding: 4px 9px;
        font-family: inherit;
        font-size: 11.5px;
        font-weight: 900;
        cursor: pointer;
        flex-shrink: 0;
      }

      .vl-close-btn:hover { background: #FADCE1; }

      .vl-status-strip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 7px 11px;
        margin-bottom: 11px;
        border-radius: 13px;
        background: #FAF6F0;
        border: 1.5px solid #523B31;
        font-size: 12px;
        font-weight: 800;
      }

      .vl-combo-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .vl-pips {
        display: flex;
        gap: 4px;
      }

      .vl-pip {
        width: 15px;
        height: 8px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1.3px solid #523B31;
        transition: background 0.18s ease;
      }

      .vl-pip.is-on { background: #A8C69F; }
      .vl-pip.is-gold { background: #F4C97A; }

      .vl-streak-pill {
        padding: 2px 9px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1.3px solid #523B31;
      }

      .vl-prompt-box {
        background: #FAF6F0;
        border: 1.6px solid #523B31;
        border-radius: 16px;
        padding: 14px 15px;
        margin-bottom: 11px;
      }

      .vl-meaning-big {
        font-size: 19px;
        font-weight: 900;
        color: #523B31;
        line-height: 1.35;
      }

      .vl-cloze-en {
        font-size: 15.5px;
        font-weight: 700;
        line-height: 1.55;
        color: #523B31;
      }

      .vl-cloze-blank {
        display: inline-block;
        min-width: 68px;
        padding: 0 7px;
        border-bottom: 2.5px solid #523B31;
        color: #4B7E52;
        font-weight: 900;
        text-align: center;
      }

      .vl-cloze-vi {
        margin-top: 5px;
        font-size: 13px;
        color: #7D6457;
        font-style: italic;
      }

      .vl-meta-row {
        margin-top: 8px;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 12.5px;
        color: #7D6457;
      }

      .vl-ipa-chip {
        padding: 2px 8px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1.2px solid #523B31;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12px;
        color: #523B31;
      }

      .vl-dict-row {
        display: flex;
        gap: 8px;
        margin-bottom: 10px;
      }

      .vl-mini-btn {
        appearance: none;
        border: 1.5px solid #523B31;
        border-radius: 11px;
        padding: 6px 11px;
        background: #FFFDF9;
        color: #523B31;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
      }

      .vl-mini-btn:hover { background: #EBF5E6; }

      .vl-dot-mask {
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 20px;
        font-weight: 900;
        letter-spacing: 3px;
        color: #523B31;
      }

      .vl-dot-len {
        font-family: "Nunito", system-ui, sans-serif;
        font-size: 12px;
        letter-spacing: 0;
        color: #7D6457;
      }

      .vl-hint-pill {
        margin-top: 10px;
        display: inline-block;
        padding: 4px 10px;
        border-radius: 10px;
        background: #FFF1E0;
        border: 1.4px solid #D9822B;
        color: #B45309;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 14.5px;
        letter-spacing: 2px;
      }

      .vl-wrong-msg {
        margin-bottom: 9px;
        padding: 7px 11px;
        border-radius: 11px;
        background: #FDECEF;
        border: 1.4px solid #D87A86;
        color: #8E303D;
        font-size: 12.5px;
        font-weight: 700;
      }

      .vl-input-row {
        display: flex;
        gap: 7px;
      }

      .vl-input {
        flex: 1;
        min-width: 0;
        padding: 11px 13px;
        border: 2px solid #523B31;
        border-radius: 13px;
        background: #FFFDF9;
        color: #523B31;
        font-family: inherit;
        font-size: 15.5px;
        font-weight: 800;
        outline: none;
      }

      .vl-input:focus {
        box-shadow: 0 0 0 3px rgba(168, 198, 159, 0.45);
      }

      .vl-input.is-wrong {
        background: #FFF3F5;
        border-color: #C95B69;
        animation: vlShake 0.25s ease;
      }

      @keyframes vlShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }

      .vl-btn-soft, .vl-btn-primary {
        appearance: none;
        border: 2px solid #523B31;
        border-radius: 13px;
        padding: 10px 14px;
        font-family: inherit;
        font-size: 13.5px;
        font-weight: 900;
        color: #523B31;
        cursor: pointer;
        white-space: nowrap;
      }

      .vl-btn-soft { background: #FAF6F0; }
      .vl-btn-primary { background: #D7EAD2; }
      .vl-btn-primary:hover:not(:disabled) { background: #C5E2BE; }
      .vl-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

      .vl-choice-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }

      @media (max-width: 480px) {
        .vl-choice-grid { grid-template-columns: 1fr; }
      }

      .vl-choice-btn {
        appearance: none;
        border: 1.8px solid #523B31;
        border-radius: 14px;
        padding: 10px 11px;
        background: #FFFDF9;
        color: #523B31;
        font-family: inherit;
        text-align: left;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: transform 0.1s ease, background 0.14s ease;
      }

      .vl-choice-btn:hover:not(:disabled) {
        background: #FAF6F0;
        transform: translateY(-1px);
      }

      .vl-choice-btn.is-selected {
        background: #E2F2DD;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.16);
      }

      .vl-choice-btn.is-eliminated {
        opacity: 0.35;
        text-decoration: line-through;
        cursor: not-allowed;
      }

      .vl-choice-num {
        width: 22px;
        height: 22px;
        border-radius: 7px;
        background: #FAF6F0;
        border: 1.4px solid #523B31;
        display: grid;
        place-items: center;
        font-size: 11.5px;
        font-weight: 900;
        flex-shrink: 0;
      }

      .vl-choice-word {
        font-size: 14px;
        font-weight: 900;
      }

      .vl-choice-ipa {
        font-size: 11px;
        color: #7D6457;
        margin-left: auto;
      }

      .vl-choice-submit-row {
        margin-top: 9px;
        display: flex;
        justify-content: flex-end;
      }

      .vl-shortcuts {
        margin-top: 11px;
        padding-top: 8px;
        border-top: 1.4px dashed #D8C7BC;
        display: flex;
        flex-wrap: wrap;
        gap: 8px 12px;
        font-size: 11px;
        font-weight: 700;
        color: #7D6457;
      }

      .vl-shortcuts kbd {
        padding: 1px 5px;
        border-radius: 6px;
        background: #FAF6F0;
        border: 1.2px solid #523B31;
        color: #523B31;
        font-family: inherit;
        font-weight: 900;
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 14. KHỞI TẠO & XUẤT GLOBAL API (`window.VocabLoop`)
  // ==========================================================================
  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;

    injectStyles();
    ensureFxCanvas();
    ensureModalEl();
    ensureGoldenBanner();
    ensureQuestWidget();

    patchGameApis();
    bindHeaderStyleSync();
    bindDomInterceptors();
    bindKeyboard();

    syncHudStats();
    renderQuestWidget(false);
    updateGoldenBanner();

    // Đảm bảo patch lại nếu HighriseCore / TownEngine nạp muộn hơn 1 nhịp
    setTimeout(patchGameApis, 350);
    setTimeout(patchGameApis, 1200);

    // Cập nhật đồng hồ đếm ngược Giờ Vàng mỗi giây
    setInterval(() => {
      updateGoldenBanner();
      syncHudStats();
    }, 1000);

    global.requestAnimationFrame(renderFxLoop);
  }

  const VocabLoop = {
    STORAGE_KEY,
    COMBO_MAX,
    GOLDEN_DURATION_MS,

    // Cổng từ vựng & hành động chính
    openVocabGate,
    closeVocabGate,
    collectRentWithVocab,
    startTownExam: (opts = {}) =>
      openVocabGate({
        title: opts.title || '🎓 THI THĂNG CẤP — 3 từ vựng liên tiếp',
        count: 3,
        actionTag: 'exam',
        onSuccess: opts.onSuccess,
        onCancel: opts.onCancel,
      }),

    // Giờ Vàng Khu Phố
    isGoldenActive,
    getGoldenRemainingMs,
    triggerGoldenHour,

    // Micro-Quests
    getCurrentQuest,
    advanceMicroQuest,

    // Chế độ học & Trạng thái
    getStudyStyle: detectHeaderStudyStyle,
    setStudyStyle,
    getState: () => ({
      combo: store.combo,
      streak: store.streak,
      bestStreak: store.bestStreak,
      goldenActive: isGoldenActive(),
      goldenRemainingMs: getGoldenRemainingMs(),
      currentQuest: getCurrentQuest(),
      stats: { ...store.stats },
    }),
  };

  global.VocabLoop = VocabLoop;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
