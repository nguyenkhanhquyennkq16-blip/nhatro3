/**
 * ============================================================================
 * COZY APARTMENT — SRS, IDLE OFFLINE EARNINGS & HUD BRIDGE (srs.js)
 * ============================================================================
 * Xuất ra global:
 *  - window.SRS           : Quản lý từ vựng, Quizlet import, Speech API, 3 chế độ ôn tập
 *  - window.IdleEarnings  : Theo dõi lastOnlineTime (tối đa 8 giờ) & thiệp nhận thưởng
 *  - window.CozyBridge    : Đồng bộ HUD (Xu, Tim, Cấp), phím tắt 1 tay & sự kiện cho building.js
 */
(function (global) {
  'use strict';

  const STORAGE_VOCAB = 'cozy_apt_vocab_v1';
  const STORAGE_STATE = 'cozy_apt_state_v1';
  const STORAGE_LAST_ONLINE = 'lastOnlineTime';

  const MAX_OFFLINE_MS = 8 * 60 * 60 * 1000;
  const MIN_OFFLINE_MS = 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;

  const DEFAULT_WORDS = [
    { word: 'cozy', meaning: 'ấm cúng, dễ chịu', example: 'This small apartment feels warm and cozy in the rain.' },
    { word: 'balcony', meaning: 'ban công', example: 'She drinks morning coffee on the sunny balcony.' },
    { word: 'tenant', meaning: 'người thuê nhà', example: 'Every tenant in our building is friendly and polite.' },
    { word: 'landlord', meaning: 'chủ nhà', example: 'The landlord collects rent and tends the rooftop garden.' },
    { word: 'renovate', meaning: 'cải tạo, sửa sang', example: 'We plan to renovate the kitchen with pastel tiles.' },
    { word: 'furniture', meaning: 'đồ nội thất', example: 'Wooden furniture makes the living room feel calm.' },
    { word: 'neighbor', meaning: 'hàng xóm', example: 'Our kind neighbor baked fresh croissants this morning.' },
    { word: 'tranquil', meaning: 'yên bình, tĩnh lặng', example: 'The courtyard is a tranquil place to read books.' },
    { word: 'deposit', meaning: 'tiền đặt cọc', example: 'New residents pay a small deposit when moving in.' },
    { word: 'amenities', meaning: 'tiện nghi, tiện ích', example: 'The building offers modern amenities like a laundry room.' },
    { word: 'courtyard', meaning: 'sân trong', example: 'Cats love napping in the quiet courtyard below.' },
    { word: 'lease', meaning: 'hợp đồng thuê nhà', example: 'They signed a one-year lease for room 102.' },
  ];

  // ==========================================================================
  // 1. TRẠNG THÁI CHUNG & CẦU NỐI HUD (CozyBridge)
  // ==========================================================================
  const listeners = new Map();
  const heldKeys = { up: false, down: false, left: false, right: false };

  function loadAppState() {
    try {
      const raw = localStorage.getItem(STORAGE_STATE);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        coins: Number.isFinite(parsed.coins) ? parsed.coins : 250,
        hearts: Number.isFinite(parsed.hearts) ? parsed.hearts : 85,
        buildingLevel: Number.isFinite(parsed.buildingLevel) ? parsed.buildingLevel : 1,
        coinsPerMinute: Number.isFinite(parsed.coinsPerMinute) ? parsed.coinsPerMinute : 4,
      };
    } catch {
      return { coins: 250, hearts: 85, buildingLevel: 1, coinsPerMinute: 4 };
    }
  }

  const appState = loadAppState();

  function saveAppState() {
    try {
      localStorage.setItem(STORAGE_STATE, JSON.stringify(appState));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  function showToast(text, tone = '') {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${tone}`.trim();
    el.textContent = text;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-6px)';
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  function renderHud() {
    const coinsEl = document.getElementById('hudCoins');
    const heartsEl = document.getElementById('hudHearts');
    const levelEl = document.getElementById('hudLevel');
    const dueEl = document.getElementById('hudDueBadge');

    if (coinsEl) coinsEl.textContent = Math.floor(appState.coins).toLocaleString('vi-VN');
    if (heartsEl) heartsEl.textContent = Math.floor(appState.hearts);
    if (levelEl) levelEl.textContent = `Lv.${appState.buildingLevel}`;
    if (dueEl) {
      const dueCount = SRS.getDueWords().length;
      dueEl.textContent = dueCount;
      dueEl.classList.toggle('is-clear', dueCount === 0);
    }
  }

  const CozyBridge = {
    keys: heldKeys,

    getState() {
      return { ...appState };
    },

    updateState(patch = {}) {
      Object.assign(appState, patch);
      saveAppState();
      renderHud();
      this.emit('stateChange', this.getState());
    },

    addCoins(amount, reason = '') {
      const val = Math.round(Number(amount) || 0);
      if (val === 0) return;
      appState.coins = Math.max(0, appState.coins + val);
      saveAppState();
      renderHud();
      this.emit('coinsAdded', { amount: val, total: appState.coins, reason });
      if (reason) showToast(`${val > 0 ? '+' : ''}${val.toLocaleString('vi-VN')} xu · ${reason}`, 'sage');
    },

    setCoinsPerMinute(rate) {
      if (Number.isFinite(rate) && rate >= 0) {
        appState.coinsPerMinute = rate;
        saveAppState();
      }
    },

    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(fn);
      return () => listeners.get(event)?.delete(fn);
    },

    emit(event, payload) {
      listeners.get(event)?.forEach((fn) => fn(payload));
    },

    toggleHud(force) {
      const next = typeof force === 'boolean' ? force : !document.body.classList.contains('hud-hidden');
      document.body.classList.toggle('hud-hidden', next);
      this.emit('hudToggle', { hidden: next });
    },

    isAnyModalOpen() {
      return ['idleModal', 'vocabModal', 'challengeModal'].some((id) => {
        const el = document.getElementById(id);
        return el && !el.hidden;
      });
    },

    toast: showToast,
  };

  // ==========================================================================
  // 2. PHÁT ÂM WEB SPEECH API
  // ==========================================================================
  let cachedVoice = null;

  function pickEnglishVoice() {
    if (!('speechSynthesis' in global)) return null;
    const voices = global.speechSynthesis.getVoices();
    if (!voices.length) return null;
    cachedVoice =
      voices.find((v) => /en-US/i.test(v.lang) && /Google|Samantha|Aria|Natural/i.test(v.name)) ||
      voices.find((v) => /en-US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      voices[0];
    return cachedVoice;
  }

  if ('speechSynthesis' in global) {
    global.speechSynthesis.onvoiceschanged = pickEnglishVoice;
  }

  function speak(text, rate = 0.92) {
    if (!text || !('speechSynthesis' in global)) return;
    try {
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate;
      utter.pitch = 1;
      const voice = cachedVoice || pickEnglishVoice();
      if (voice) utter.voice = voice;
      global.speechSynthesis.speak(utter);
    } catch {
      /* Bỏ qua nếu trình duyệt chặn phát âm */
    }
  }

  // ==========================================================================
  // 3. HỆ THỐNG SPACED REPETITION (SRS)
  // ==========================================================================
  function createWordEntry({ word, meaning, example = '' }) {
    const cleanWord = String(word || '').trim();
    return {
      id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      word: cleanWord,
      meaning: String(meaning || '').trim(),
      example: String(example || '').trim(),
      reps: 0,
      interval: 0,
      ease: 2.5,
      nextReview: Date.now(),
      createdAt: Date.now(),
    };
  }

  function loadVocab() {
    try {
      const raw = localStorage.getItem(STORAGE_VOCAB);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* Fallback về danh sách mẫu */
    }
    const seeded = DEFAULT_WORDS.map(createWordEntry);
    saveVocab(seeded);
    return seeded;
  }

  function saveVocab(list) {
    try {
      localStorage.setItem(STORAGE_VOCAB, JSON.stringify(list));
    } catch {
      showToast('Không thể lưu vào bộ nhớ trình duyệt.', 'peach');
    }
  }

  let vocabList = loadVocab();

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeAnswer(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function buildClozeHtml(item) {
    if (!item.example) {
      return `Nghĩa: <strong>${escapeHtml(item.meaning)}</strong> — <span class="prompt-cloze-blank">_____</span>`;
    }
    const re = new RegExp(`\\b${escapeRegExp(item.word)}[a-z]*\\b`, 'i');
    if (re.test(item.example)) {
      return escapeHtml(item.example).replace(
        new RegExp(`\\b${escapeRegExp(escapeHtml(item.word))}[a-z]*\\b`, 'i'),
        '<span class="prompt-cloze-blank">_____</span>'
      );
    }
    return `${escapeHtml(item.example)} <span class="prompt-cloze-blank">_____</span>`;
  }

  function applyRating(wordId, quality) {
    const item = vocabList.find((w) => w.id === wordId);
    if (!item) return null;

    const now = Date.now();
    if (quality <= 1) {
      item.reps = 0;
      item.interval = 0;
      item.ease = Math.max(1.3, item.ease - 0.2);
      item.nextReview = now + 10 * 60 * 1000;
    } else if (quality === 2) {
      item.reps = Math.max(1, item.reps);
      item.interval = item.interval < 1 ? 0.5 : Math.max(1, Math.round(item.interval * 1.2));
      item.ease = Math.max(1.3, item.ease - 0.12);
      item.nextReview = now + item.interval * DAY_MS;
    } else if (quality === 3) {
      item.reps += 1;
      if (item.reps === 1) item.interval = 1;
      else if (item.reps === 2) item.interval = 3;
      else item.interval = Math.round(item.interval * item.ease);
      item.nextReview = now + item.interval * DAY_MS;
    } else {
      item.reps += 1;
      if (item.reps === 1) item.interval = 3;
      else item.interval = Math.round(Math.max(2, item.interval) * item.ease * 1.25);
      item.ease = Math.min(3.0, item.ease + 0.12);
      item.nextReview = now + item.interval * DAY_MS;
    }

    saveVocab(vocabList);
    renderHud();
    return item;
  }

  function parseQuizletText(rawText) {
    const lines = String(rawText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed = [];
    for (const line of lines) {
      let parts = line.split('\t').map((p) => p.trim());
      if (parts.length < 2) {
        parts = line.split(/\s*[;|]\s*/).map((p) => p.trim());
      }
      if (parts.length >= 2 && parts[0] && parts[1]) {
        parsed.push({
          word: parts[0],
          meaning: parts[1],
          example: parts[2] || '',
        });
      }
    }
    return parsed;
  }

  function importQuizlet(rawText) {
    const entries = parseQuizletText(rawText);
    if (!entries.length) return { added: 0, updated: 0 };

    let added = 0;
    let updated = 0;

    for (const entry of entries) {
      const existing = vocabList.find(
        (w) => normalizeAnswer(w.word) === normalizeAnswer(entry.word)
      );
      if (existing) {
        existing.meaning = entry.meaning;
        if (entry.example) existing.example = entry.example;
        updated += 1;
      } else {
        vocabList.unshift(createWordEntry(entry));
        added += 1;
      }
    }

    saveVocab(vocabList);
    renderHud();
    return { added, updated };
  }

  function exportQuizletText() {
    return vocabList
      .map((w) => [w.word, w.meaning, w.example || ''].join('\t'))
      .join('\n');
  }

  // ==========================================================================
  // 4. BỘ ĐIỀU KHIỂN GIAO DIỆN ÔN TẬP (DÙNG CHUNG CHO KHO TỪ & THỬ THÁCH)
  // ==========================================================================
  const practiceState = {
    mode: 'dictation',
    currentItem: null,
    checked: false,
    wasCorrect: false,
    hintShown: false,
  };

  let activeChallenge = null;

  function pickNextWord(excludeId = null) {
    const due = SRS.getDueWords().filter((w) => w.id !== excludeId);
    if (due.length) return due[Math.floor(Math.random() * due.length)];
    const pool = vocabList.filter((w) => w.id !== excludeId);
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
    return vocabList[0] || null;
  }

  function formatHint(word) {
    if (!word) return '';
    if (word.length <= 2) return `${word[0]}_`;
    return `${word[0]}${'·'.repeat(Math.max(1, word.length - 2))}${word[word.length - 1]} (${word.length} chữ cái)`;
  }

  function renderStudyWidget(container, ctxState, opts = {}) {
    if (!container) return;
    const item = ctxState.currentItem;

    if (!item) {
      container.innerHTML = `
        <div class="prompt-main">Kho từ vựng đang trống</div>
        <div class="prompt-hint">Hãy chuyển sang tab "Danh sách từ" hoặc "Nhập Quizlet" để thêm từ nhé.</div>
      `;
      return;
    }

    const modeLabels = {
      dictation: 'Chế độ: Nghe chép tả',
      cloze: 'Chế độ: Điền từ vào ví dụ',
      meaning: 'Chế độ: Gõ từ từ nghĩa',
    };

    let mainPromptHtml = '';
    let subHintHtml = '';

    if (ctxState.mode === 'dictation') {
      mainPromptHtml = `
        <button class="btn-soft" data-action="speak" type="button" style="font-size:16px;padding:10px 20px;">
          🔊 Nghe phát âm từ vựng
        </button>
      `;
      subHintHtml = ctxState.hintShown
        ? `Gợi ý: <strong>${escapeHtml(item.meaning)}</strong> · ${escapeHtml(formatHint(item.word))}`
        : 'Nhấn <kbd>Shift</kbd> để nghe lại · bấm "Gợi ý" nếu cần';
    } else if (ctxState.mode === 'cloze') {
      mainPromptHtml = buildClozeHtml(item);
      subHintHtml = ctxState.hintShown
        ? `Nghĩa: <strong>${escapeHtml(item.meaning)}</strong> · ${escapeHtml(formatHint(item.word))}`
        : `Nghĩa: <strong>${escapeHtml(item.meaning)}</strong>`;
    } else {
      mainPromptHtml = escapeHtml(item.meaning);
      subHintHtml = ctxState.hintShown
        ? `Gợi ý: ${escapeHtml(formatHint(item.word))}`
        : 'Gõ từ tiếng Anh tương ứng';
    }

    const feedbackHtml = ctxState.checked
      ? `
        <div class="study-feedback ${ctxState.wasCorrect ? 'ok' : 'miss'}">
          <strong>${ctxState.wasCorrect ? 'Chính xác!' : 'Chưa đúng rồi — đáp án là:'}</strong>
          <span style="font-size:15px;font-weight:800;margin-left:4px;">${escapeHtml(item.word)}</span>
          <span style="color:var(--ink-muted);">(${escapeHtml(item.meaning)})</span>
          ${item.example ? `<div style="margin-top:4px;font-style:italic;">"${escapeHtml(item.example)}"</div>` : ''}
        </div>
      `
      : '';

    const bottomControlHtml = !ctxState.checked
      ? `
        <div class="answer-row">
          <input
            type="text"
            class="soft-input"
            data-role="answerInput"
            placeholder="Gõ đáp án tiếng Anh rồi nhấn Enter..."
            autocomplete="off"
            spellcheck="false"
          />
          <button class="btn-soft" data-action="hint" type="button">Gợi ý</button>
          <button class="btn-primary" data-action="check" type="button">Kiểm tra</button>
        </div>
      `
      : opts.isChallenge
        ? `
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            ${
              ctxState.wasCorrect
                ? `<button class="btn-primary" data-action="challengeNext" type="button">Tiếp tục (Enter)</button>`
                : `<button class="btn-peach" data-action="challengeRetry" type="button">Thử lại từ khác (Enter)</button>`
            }
          </div>
        `
        : `
          <div class="srs-rate-row">
            <button class="rate-btn" data-q="1" type="button"><span>1 · Quên</span><span class="rate-sub">10 phút</span></button>
            <button class="rate-btn" data-q="2" type="button"><span>2 · Khó</span><span class="rate-sub">Sớm ôn</span></button>
            <button class="rate-btn" data-q="3" type="button"><span>3 · Tốt</span><span class="rate-sub">Đúng lịch</span></button>
            <button class="rate-btn" data-q="4" type="button"><span>4 · Dễ</span><span class="rate-sub">Cách xa</span></button>
          </div>
        `;

    container.innerHTML = `
      <div class="prompt-head">
        <span class="prompt-tag">${modeLabels[ctxState.mode]}</span>
        <button class="btn-audio" data-action="speak" type="button" title="Nghe phát âm (Shift)">
          🔊 Nghe lại
        </button>
      </div>
      <div class="prompt-main">${mainPromptHtml}</div>
      <div class="prompt-hint">${subHintHtml}</div>
      ${feedbackHtml}
      ${bottomControlHtml}
      <div class="shortcut-strip">
        <span><kbd>Shift</kbd> Nghe phát âm</span>
        <span><kbd>Enter</kbd> Kiểm tra / Tiếp</span>
        ${!opts.isChallenge ? '<span><kbd>1</kbd>–<kbd>4</kbd> Chấm độ nhớ</span>' : ''}
      </div>
    `;

    container.querySelectorAll('[data-action="speak"]').forEach((btn) => {
      btn.addEventListener('click', () => speak(item.word));
    });

    const hintBtn = container.querySelector('[data-action="hint"]');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        ctxState.hintShown = true;
        renderStudyWidget(container, ctxState, opts);
      });
    }

    const inputEl = container.querySelector('[data-role="answerInput"]');
    const checkBtn = container.querySelector('[data-action="check"]');
    const runCheck = () => {
      if (!inputEl) return;
      const typed = normalizeAnswer(inputEl.value);
      if (!typed) {
        inputEl.focus();
        return;
      }
      ctxState.checked = true;
      ctxState.wasCorrect = typed === normalizeAnswer(item.word);
      speak(item.word);
      if (opts.onChecked) opts.onChecked(ctxState.wasCorrect, item);
      renderStudyWidget(container, ctxState, opts);
    };

    if (checkBtn) checkBtn.addEventListener('click', runCheck);
    if (inputEl) {
      inputEl.focus();
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runCheck();
        }
      });
    }

    container.querySelectorAll('.rate-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Number(btn.dataset.q);
        applyRating(item.id, q);
        if (opts.onRated) opts.onRated(q);
      });
    });

    const nextBtn = container.querySelector('[data-action="challengeNext"]');
    if (nextBtn) nextBtn.addEventListener('click', () => opts.onChallengeNext?.());

    const retryBtn = container.querySelector('[data-action="challengeRetry"]');
    if (retryBtn) retryBtn.addEventListener('click', () => opts.onChallengeRetry?.());

    if (!ctxState.checked && ctxState.mode === 'dictation' && !ctxState.hintShown) {
      speak(item.word);
    }
  }

  function startPracticeCard(excludeId = null) {
    practiceState.currentItem = pickNextWord(excludeId);
    practiceState.checked = false;
    practiceState.wasCorrect = false;
    practiceState.hintShown = false;

    const box = document.getElementById('practiceStudyBox');
    renderStudyWidget(box, practiceState, {
      isChallenge: false,
      onRated: () => {
        renderVocabStatsAndList();
        startPracticeCard(practiceState.currentItem?.id);
      },
    });
  }

  // ==========================================================================
  // 5. DANH SÁCH TỪ & KHO TỪ VỰNG MODAL
  // ==========================================================================
  function renderVocabStatsAndList() {
    const statsEl = document.getElementById('vocabStatsLine');
    const dueCount = SRS.getDueWords().length;
    if (statsEl) {
      statsEl.textContent = `${vocabList.length} từ trong kho · ${dueCount} từ cần ôn hôm nay`;
    }

    const container = document.getElementById('vocabListContainer');
    if (!container) return;

    const query = normalizeAnswer(document.getElementById('vocabSearch')?.value || '');
    const filter = document.getElementById('vocabFilter')?.value || 'all';
    const now = Date.now();

    const filtered = vocabList.filter((item) => {
      const matchText =
        !query ||
        normalizeAnswer(item.word).includes(query) ||
        normalizeAnswer(item.meaning).includes(query);
      if (!matchText) return false;
      if (filter === 'due') return item.nextReview <= now;
      if (filter === 'mastered') return item.interval >= 3;
      return true;
    });

    if (!filtered.length) {
      container.innerHTML = `<div class="prompt-hint" style="padding:18px 0;">Không tìm thấy từ vựng phù hợp.</div>`;
      return;
    }

    container.innerHTML = filtered
      .map((item) => {
        const isDue = item.nextReview <= now;
        const badgeText = isDue ? 'Cần ôn' : `Sau ${Math.max(1, Math.round(item.interval))} ngày`;
        return `
          <div class="vocab-item" data-id="${item.id}">
            <div class="vocab-item-main">
              <div class="vocab-word-line">
                <span class="vocab-word">${escapeHtml(item.word)}</span>
                <span class="vocab-meaning">— ${escapeHtml(item.meaning)}</span>
              </div>
              ${item.example ? `<p class="vocab-example">${escapeHtml(item.example)}</p>` : ''}
            </div>
            <div class="vocab-item-actions">
              <span class="mini-pill ${isDue ? 'due' : ''}">${badgeText}</span>
              <button class="mini-icon-btn" data-act="speak" type="button" title="Nghe phát âm">🔊</button>
              <button class="mini-icon-btn del" data-act="delete" type="button" title="Xóa từ">✕</button>
            </div>
          </div>
        `;
      })
      .join('');

    container.querySelectorAll('.vocab-item').forEach((row) => {
      const id = row.dataset.id;
      const item = vocabList.find((w) => w.id === id);
      if (!item) return;

      row.querySelector('[data-act="speak"]')?.addEventListener('click', () => speak(item.word));
      row.querySelector('[data-act="delete"]')?.addEventListener('click', () => {
        vocabList = vocabList.filter((w) => w.id !== id);
        saveVocab(vocabList);
        renderHud();
        renderVocabStatsAndList();
        showToast(`Đã xóa "${item.word}"`);
      });
    });
  }

  function openVocabModal(defaultTab = 'practice') {
    const modal = document.getElementById('vocabModal');
    if (!modal) return;
    modal.hidden = false;
    switchVocabTab(defaultTab);
    renderVocabStatsAndList();
    if (defaultTab === 'practice') {
      startPracticeCard();
    }
  }

  function closeVocabModal() {
    const modal = document.getElementById('vocabModal');
    if (modal) modal.hidden = true;
  }

  function switchVocabTab(tabName) {
    document.querySelectorAll('#vocabModal .tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    const map = { practice: 'tabPractice', list: 'tabList', import: 'tabImport' };
    Object.entries(map).forEach(([key, id]) => {
      document.getElementById(id)?.classList.toggle('active', key === tabName);
    });
    if (tabName === 'practice') startPracticeCard();
    if (tabName === 'list') renderVocabStatsAndList();
  }

  // ==========================================================================
  // 6. THỬ THÁCH NHANH (DÙNG CHO X2 TIỀN OFFLINE & NÂNG CẤP PHÒNG)
  // ==========================================================================
  function openQuickChallenge(options = {}) {
    const modal = document.getElementById('challengeModal');
    const titleEl = document.getElementById('challengeTitle');
    const progressEl = document.getElementById('challengeProgress');
    const box = document.getElementById('challengeStudyBox');
    if (!modal || !box) return;

    const total = Math.max(1, options.count || 1);
    const mode = options.mode || practiceState.mode || 'dictation';

    activeChallenge = {
      title: options.title || 'Giải từ vựng nhận thưởng',
      total,
      solved: 0,
      mode,
      currentItem: pickNextWord(),
      checked: false,
      wasCorrect: false,
      hintShown: false,
      onSuccess: options.onSuccess || null,
      onCancel: options.onCancel || null,
    };

    if (titleEl) titleEl.textContent = activeChallenge.title;
    syncChallengeModePills();
    modal.hidden = false;

    const drawStep = () => {
      if (!activeChallenge) return;
      if (progressEl) {
        progressEl.textContent = `Câu ${Math.min(activeChallenge.solved + 1, activeChallenge.total)} / ${activeChallenge.total}`;
      }
      renderStudyWidget(box, activeChallenge, {
        isChallenge: true,
        onChecked: (isOk, item) => {
          applyRating(item.id, isOk ? 3 : 1);
        },
        onChallengeNext: () => {
          if (!activeChallenge) return;
          activeChallenge.solved += 1;
          if (activeChallenge.solved >= activeChallenge.total) {
            const cb = activeChallenge.onSuccess;
            closeChallengeModal(false);
            if (cb) cb();
          } else {
            activeChallenge.currentItem = pickNextWord(activeChallenge.currentItem?.id);
            activeChallenge.checked = false;
            activeChallenge.wasCorrect = false;
            activeChallenge.hintShown = false;
            drawStep();
          }
        },
        onChallengeRetry: () => {
          if (!activeChallenge) return;
          activeChallenge.currentItem = pickNextWord(activeChallenge.currentItem?.id);
          activeChallenge.checked = false;
          activeChallenge.wasCorrect = false;
          activeChallenge.hintShown = false;
          drawStep();
        },
      });
    };

    activeChallenge.drawStep = drawStep;
    drawStep();
  }

  function syncChallengeModePills() {
    if (!activeChallenge) return;
    document.querySelectorAll('#challengeModePills .mode-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cmode === activeChallenge.mode);
    });
  }

  function closeChallengeModal(triggerCancel = true) {
    const modal = document.getElementById('challengeModal');
    if (modal) modal.hidden = true;
    const cancelCb = triggerCancel ? activeChallenge?.onCancel : null;
    activeChallenge = null;
    if (cancelCb) cancelCb();
  }

  // ==========================================================================
  // 7. CƠ CHẾ TIỀN ĐẺ RA TIỀN (IDLE OFFLINE EARNINGS — TỐI ĐA 8 TIẾNG)
  // ==========================================================================
  let pendingIdleOffer = null;

  function formatDurationVi(ms) {
    const totalMinutes = Math.max(1, Math.floor(ms / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hours > 0 && mins > 0) return `${hours} giờ ${mins} phút`;
    if (hours > 0) return `${hours} giờ`;
    return `${mins} phút`;
  }

  function saveLastOnlineTime(ts = Date.now()) {
    try {
      localStorage.setItem(STORAGE_LAST_ONLINE, String(ts));
    } catch {
      /* Bỏ qua */
    }
  }

  function showIdleModal(elapsedMs, baseCoins) {
    const modal = document.getElementById('idleModal');
    const durationEl = document.getElementById('idleDurationLabel');
    const msgEl = document.getElementById('idleMessage');
    const btnClaim = document.getElementById('btnIdleClaim');
    const btnDouble = document.getElementById('btnIdleDouble');
    if (!modal) return;

    const cappedMs = Math.min(elapsedMs, MAX_OFFLINE_MS);
    const cappedNote = elapsedMs >= MAX_OFFLINE_MS ? ' (tối đa 8 tiếng)' : '';

    pendingIdleOffer = { baseCoins, cappedMs };

    if (durationEl) durationEl.textContent = `Vắng mặt ${formatDurationVi(cappedMs)}${cappedNote}`;
    if (msgEl) {
      msgEl.innerHTML = `Trong lúc bạn vắng mặt, khu trọ đã thu về <strong class="coin-highlight">+${baseCoins.toLocaleString('vi-VN')} xu</strong>!`;
    }
    if (btnClaim) btnClaim.textContent = `Nhận (+${baseCoins.toLocaleString('vi-VN')} xu)`;
    if (btnDouble) {
      btnDouble.textContent = `Giải 1 từ vựng để nhận x2 (+${(baseCoins * 2).toLocaleString('vi-VN')} xu)`;
    }

    modal.hidden = false;
  }

  function checkOfflineEarnings() {
    const raw = localStorage.getItem(STORAGE_LAST_ONLINE);
    const now = Date.now();

    if (!raw) {
      saveLastOnlineTime(now);
      return null;
    }

    const last = Number(raw);
    if (!Number.isFinite(last) || last <= 0 || last > now) {
      saveLastOnlineTime(now);
      return null;
    }

    const elapsedMs = now - last;
    saveLastOnlineTime(now);

    if (elapsedMs < MIN_OFFLINE_MS) return null;

    const cappedMs = Math.min(elapsedMs, MAX_OFFLINE_MS);
    const minutes = cappedMs / 60000;
    const baseCoins = Math.max(5, Math.round(minutes * appState.coinsPerMinute));
    showIdleModal(elapsedMs, baseCoins);
    return { elapsedMs, cappedMs, baseCoins };
  }

  const IdleEarnings = {
    MAX_OFFLINE_MS,
    saveLastOnlineTime,
    check: checkOfflineEarnings,
    simulateOffline(minutes = 120) {
      const ms = Math.max(1, Number(minutes)) * 60000;
      const cappedMs = Math.min(ms, MAX_OFFLINE_MS);
      const baseCoins = Math.max(5, Math.round((cappedMs / 60000) * appState.coinsPerMinute));
      showIdleModal(ms, baseCoins);
    },
  };

  // ==========================================================================
  // 8. GẮN SỰ KIỆN GIAO DIỆN & PHÍM TẮT 1 TAY
  // ==========================================================================
  function bindEvents() {
    document.getElementById('btnOpenVocab')?.addEventListener('click', () => openVocabModal('practice'));
    document.getElementById('btnCloseVocab')?.addEventListener('click', closeVocabModal);
    document.getElementById('btnCloseChallenge')?.addEventListener('click', () => closeChallengeModal(true));

    document.querySelectorAll('#vocabModal .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchVocabTab(btn.dataset.tab));
    });

    document.querySelectorAll('#tabPractice .mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        practiceState.mode = btn.dataset.mode;
        document.querySelectorAll('#tabPractice .mode-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        startPracticeCard();
      });
    });

    document.querySelectorAll('#challengeModePills .mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!activeChallenge) return;
        activeChallenge.mode = btn.dataset.cmode;
        activeChallenge.checked = false;
        activeChallenge.hintShown = false;
        syncChallengeModePills();
        activeChallenge.drawStep?.();
      });
    });

    document.getElementById('vocabSearch')?.addEventListener('input', renderVocabStatsAndList);
    document.getElementById('vocabFilter')?.addEventListener('change', renderVocabStatsAndList);

    document.getElementById('quickAddForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const wEl = document.getElementById('addWord');
      const mEl = document.getElementById('addMeaning');
      const exEl = document.getElementById('addExample');
      const word = wEl.value.trim();
      const meaning = mEl.value.trim();
      const example = exEl.value.trim();
      if (!word || !meaning) return;

      const res = importQuizlet(`${word}\t${meaning}\t${example}`);
      wEl.value = '';
      mEl.value = '';
      exEl.value = '';
      renderVocabStatsAndList();
      showToast(res.added ? `Đã thêm "${word}" vào kho!` : `Đã cập nhật "${word}"`, 'sage');
    });

    const qInput = document.getElementById('quizletInput');
    const qPreview = document.getElementById('importPreview');
    qInput?.addEventListener('input', () => {
      const count = parseQuizletText(qInput.value).length;
      if (qPreview) {
        qPreview.textContent = count > 0 ? `Nhận diện được ${count} từ hợp lệ` : 'Chưa thấy dòng hợp lệ (dùng Tab ngăn cách)';
      }
    });

    document.getElementById('btnRunImport')?.addEventListener('click', () => {
      if (!qInput) return;
      const { added, updated } = importQuizlet(qInput.value);
      if (added + updated === 0) {
        showToast('Hãy dán theo mẫu: từ [Tab] nghĩa [Tab] ví dụ', 'peach');
        return;
      }
      qInput.value = '';
      if (qPreview) qPreview.textContent = 'Nhập thành công!';
      renderVocabStatsAndList();
      showToast(`Đã thêm ${added} từ mới${updated ? `, cập nhật ${updated} từ` : ''}`, 'sage');
      switchVocabTab('list');
    });

    document.getElementById('btnExportQuizlet')?.addEventListener('click', async () => {
      const text = exportQuizletText();
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Đã sao chép ${vocabList.length} từ định dạng Quizlet!`, 'sage');
      } catch {
        if (qInput) qInput.value = text;
        showToast('Đã đổ dữ liệu ra khung nhập để bạn tự sao chép.');
      }
    });

    document.getElementById('btnIdleClaim')?.addEventListener('click', () => {
      const modal = document.getElementById('idleModal');
      if (modal) modal.hidden = true;
      if (pendingIdleOffer) {
        CozyBridge.addCoins(pendingIdleOffer.baseCoins, 'Thu nhập ngoại tuyến');
        pendingIdleOffer = null;
      }
    });

    document.getElementById('btnIdleDouble')?.addEventListener('click', () => {
      const modal = document.getElementById('idleModal');
      if (modal) modal.hidden = true;
      if (!pendingIdleOffer) return;

      const offer = pendingIdleOffer;
      pendingIdleOffer = null;

      openQuickChallenge({
        title: `Giải 1 từ nhận x2 (+${(offer.baseCoins * 2).toLocaleString('vi-VN')} xu)`,
        count: 1,
        onSuccess: () => {
          CozyBridge.addCoins(offer.baseCoins * 2, 'Thưởng x2 ngoại tuyến');
        },
        onCancel: () => {
          CozyBridge.addCoins(offer.baseCoins, 'Thu nhập ngoại tuyến');
        },
      });
    });

    document.querySelectorAll('.key-btn[data-dir]').forEach((btn) => {
      const dir = btn.dataset.dir;
      const press = (e) => {
        e.preventDefault();
        heldKeys[dir] = true;
        btn.classList.add('is-pressed');
        CozyBridge.emit('moveInput', { ...heldKeys });
      };
      const release = () => {
        heldKeys[dir] = false;
        btn.classList.remove('is-pressed');
        CozyBridge.emit('moveInput', { ...heldKeys });
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('pointercancel', release);
    });

    document.getElementById('btnCollect')?.addEventListener('click', () => {
      CozyBridge.emit('collect');
    });

    document.getElementById('btnUpgrade')?.addEventListener('click', () => {
      CozyBridge.emit('upgrade');
    });

    document.getElementById('btnToggleHud')?.addEventListener('click', () => CozyBridge.toggleHud());
    document.getElementById('btnRestoreHud')?.addEventListener('click', () => CozyBridge.toggleHud(false));

    document.getElementById('vocabModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'vocabModal') closeVocabModal();
    });

    let shiftSolo = false;

    global.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Shift') {
        shiftSolo = true;
        return;
      }
      shiftSolo = false;

      if (e.key === 'Escape') {
        if (!document.getElementById('challengeModal')?.hidden) {
          closeChallengeModal(true);
        } else if (!document.getElementById('vocabModal')?.hidden) {
          closeVocabModal();
        }
        return;
      }

      if (CozyBridge.isAnyModalOpen()) {
        if (!isTyping && !document.getElementById('challengeModal')?.hidden && activeChallenge?.checked && e.key === 'Enter') {
          e.preventDefault();
          const btn = document.querySelector('#challengeStudyBox [data-action="challengeNext"], #challengeStudyBox [data-action="challengeRetry"]');
          btn?.click();
          return;
        }
        if (!isTyping && !document.getElementById('vocabModal')?.hidden && practiceState.checked && ['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          document.querySelector(`#practiceStudyBox .rate-btn[data-q="${e.key}"]`)?.click();
        }
        return;
      }

      if (isTyping) return;

      const dirMap = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };

      if (dirMap[e.key]) {
        e.preventDefault();
        const dir = dirMap[e.key];
        heldKeys[dir] = true;
        document.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.add('is-pressed');
        CozyBridge.emit('moveInput', { ...heldKeys });
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        const btn = document.getElementById('btnCollect');
        btn?.classList.add('is-pressed');
        setTimeout(() => btn?.classList.remove('is-pressed'), 140);
        CozyBridge.emit('collect');
        return;
      }

      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        const btn = document.getElementById('btnUpgrade');
        btn?.classList.add('is-pressed');
        setTimeout(() => btn?.classList.remove('is-pressed'), 140);
        CozyBridge.emit('upgrade');
        return;
      }

      if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        CozyBridge.toggleHud();
      }
    });

    global.addEventListener('keyup', (e) => {
      if (e.key === 'Shift' && shiftSolo) {
        shiftSolo = false;
        if (!document.getElementById('challengeModal')?.hidden && activeChallenge?.currentItem) {
          speak(activeChallenge.currentItem.word);
        } else if (!document.getElementById('vocabModal')?.hidden && practiceState.currentItem) {
          speak(practiceState.currentItem.word);
        }
        return;
      }

      const dirMap = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right',
      };
      if (dirMap[e.key]) {
        const dir = dirMap[e.key];
        heldKeys[dir] = false;
        document.querySelector(`.key-btn[data-dir="${dir}"]`)?.classList.remove('is-pressed');
        CozyBridge.emit('moveInput', { ...heldKeys });
      }
    });

    setInterval(() => {
      if (!document.hidden) saveLastOnlineTime();
    }, 15000);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        saveLastOnlineTime();
      } else {
        checkOfflineEarnings();
      }
    });

    global.addEventListener('beforeunload', () => saveLastOnlineTime());
  }

  // ==========================================================================
  // 9. API XUẤT RA CHO CÁC MODULE KHÁC
  // ==========================================================================
  const SRS = {
    getAllWords: () => [...vocabList],
    getDueWords: () => {
      const now = Date.now();
      return vocabList.filter((w) => w.nextReview <= now);
    },
    speak,
    importQuizlet,
    exportQuizletText,
    applyRating,
    openVault: openVocabModal,
    closeVault: closeVocabModal,
    openQuickChallenge,
  };

  global.SRS = SRS;
  global.IdleEarnings = IdleEarnings;
  global.CozyBridge = CozyBridge;

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    renderHud();
    checkOfflineEarnings();
  });
})(window);
