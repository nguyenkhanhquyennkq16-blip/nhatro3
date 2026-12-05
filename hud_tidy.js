/**
 * ============================================================================
 * COZY APARTMENT — 2-ROW PASTEL PILL HUD CONTROLLER (hud-tidy.js)
 * ============================================================================
 * Tự động thiết kế lại thanh HUD phía trên thành ĐÚNG 2 HÀNG VIÊN THUỐC GỌN XINH:
 *  - Hàng 1: [≡ Menu (số thông báo)] | [🔀 Kết hợp | ⌨️ Gõ từ | 📱 Chọn] |
 *            [Chọn bộ từ vựng ▾] | [• 🎯 Ôn đến hạn (X)] | [• 🎵 Nhạc ▾] | [👁️ Ẩn HUD (H)]
 *  - Hàng 2 (1 khung viên thuốc kem dài duy nhất):
 *            [🪙 Xu] [🏅 Điểm hài lòng] [⭐ Sao] [💎 Kim cương]
 *            [🎓 THI Lv.X! + thanh tiến độ mini] [🎓 Số từ đã thuộc]
 *            [🔥 Chuỗi đúng] [⚡ Combo X/5] [☀️ / 🌙 Đổi Sáng/Tối]
 *
 * Đồng thời:
 *  - Tự động gom & ẩn các nút rời rạc bị chồng đè từ script cũ vào Ngăn kéo Menu.
 *  - Vô hiệu hóa mọi modal vắng mặt (Offline Earnings) nếu có script cũ nào cố hiện.
 *  - Nhúng <script src="hud-tidy.js"></script> ở cuối <body> trong index.html.
 */
(function (global) {
  'use strict';

  const STORAGE_THEME = 'cozy_apt_theme_mode_v1';
  const STORAGE_MUSIC = 'cozy_apt_music_pref_v1';

  const capturedActions = new Map();
  let menuDrawerEl = null;
  let musicPopoverEl = null;
  let audioCtx = null;
  let musicTimer = null;
  let musicGain = null;
  let musicState = { playing: false, track: 'lofi', volume: 0.25 };

  // ==========================================================================
  // 1. VÔ HIỆU HÓA HOÀN TOÀN MODAL VẮNG MẶT (OFFLINE EARNINGS)
  // ==========================================================================
  function suppressOfflineModals() {
    const idleModal = document.getElementById('idleModal');
    if (idleModal) {
      idleModal.hidden = true;
      idleModal.remove();
    }
    try {
      localStorage.removeItem('lastOnlineTime');
    } catch {
      /* Bỏ qua */
    }

    document.querySelectorAll('.modal-backdrop, [role="dialog"]').forEach((el) => {
      if (el.id === 'vocabModal' || el.id === 'challengeModal') return;
      const txt = (el.textContent || '').toLowerCase();
      if (
        txt.includes('chào mừng chủ nhà trở lại') ||
        txt.includes('vắng mặt') ||
        txt.includes('thu nhập ngoại tuyến')
      ) {
        el.hidden = true;
        el.remove();
      }
    });
  }

  // ==========================================================================
  // 2. GOM & ẨN CÁC NÚT RỜI RẠC PHÍA TRÊN VÀO NGĂN KÉO MENU
  // ==========================================================================
  const CATEGORY_RULES = [
    { key: 'citizens', label: 'Công dân', icon: '📒', re: /công dân|cư dân|danh bạ|sổ cư dân|resident|directory/i },
    { key: 'buildings', label: 'Công trình', icon: '🏢', re: /cao tầng|công trình|thuê nhà|tòa nhà|nâng cấp|bản đồ|highrise|town|upgrade/i },
    { key: 'guestbook', label: 'Lưu bút', icon: '💌', re: /lưu bút|nhật ký|tâm sự|slice|diary|guestbook/i },
    { key: 'decor', label: 'Trang trí phố', icon: '🌳', re: /trang trí|phố|công cộng|nghệ thuật|decor|art/i },
    { key: 'settings', label: 'Cài đặt', icon: '⚙️', re: /cài đặt|setting|tùy chọn|âm thanh|hướng dẫn/i },
  ];

  const THEME_BTN_RE = /sáng|tối|đêm|ngày|midnight|night|dark|light|theme/i;
  const MUSIC_BTN_RE = /nhạc|bgm|music|audio/i;

  let proxiedThemeBtn = null;
  let proxiedMusicBtn = null;

  function isInsideProtectedUI(el) {
    if (!el || el.nodeType !== 1) return true;
    return Boolean(
      el.closest('#hudTop') ||
      el.closest('#hudBottom') ||
      el.closest('#btnRestoreHud') ||
      el.closest('#vocabModal') ||
      el.closest('#challengeModal') ||
      el.closest('#toastStack') ||
      el.closest('.ht-popover') ||
      el.closest('.hc-floor-rail') ||
      el.closest('.hc-zoom-bar')
    );
  }

  function extractBadgeCount(el) {
    const badge = el.querySelector('.badge, .due-badge, .hc-mini-badge, [data-count]');
    if (badge) {
      const n = parseInt(badge.textContent || badge.dataset.count || '0', 10);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const m = (el.textContent || '').match(/\((\d+)\)/);
    return m ? parseInt(m[1], 10) : 0;
  }

  function classifyButton(text) {
    for (const rule of CATEGORY_RULES) {
      if (rule.re.test(text)) return rule.key;
    }
    return 'other';
  }

  function scanAndTidyLooseControls() {
    suppressOfflineModals();

    const hudTop = document.getElementById('hudTop');
    // Ẩn các cụm cũ từ hud-clean.js nếu còn sót lại
    document.querySelectorAll('.hc-stat-capsule, .hc-header-actions').forEach((el) => {
      if (!el.closest('.ht-row') && !el.closest('.ht-stats-bar')) {
        el.classList.add('ht-proxied-source');
      }
    });

    // Quét các nút/thanh trôi nổi ở nửa trên màn hình (trừ HUD chuẩn và modal)
    const candidates = document.querySelectorAll('button, [role="button"], .floating-btn, .top-bar button, .hud-btn');
    candidates.forEach((btn) => {
      if (isInsideProtectedUI(btn)) return;
      if (btn.classList.contains('ht-proxied-source')) return;
      if (btn.id === 'btnOpenVocab' || btn.id === 'btnRestoreHud') return;

      const style = global.getComputedStyle(btn);
      if (style.display === 'none' || style.visibility === 'hidden') return;

      const rect = btn.getBoundingClientRect();
      // Chỉ gom các nút nổi nằm ở vùng top (y < 140px) có thể gây đè HUD
      const isFixedOrAbs = style.position === 'fixed' || style.position === 'absolute' ||
        (btn.parentElement && ['fixed', 'absolute'].includes(global.getComputedStyle(btn.parentElement).position));

      if (!isFixedOrAbs || rect.width === 0 || rect.height === 0 || rect.top > 140) return;

      const rawText = (btn.textContent || btn.getAttribute('title') || btn.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
      if (!rawText) return;

      if (THEME_BTN_RE.test(rawText) && !proxiedThemeBtn) {
        proxiedThemeBtn = btn;
        btn.classList.add('ht-proxied-source');
        return;
      }

      if (MUSIC_BTN_RE.test(rawText) && !proxiedMusicBtn) {
        proxiedMusicBtn = btn;
        btn.classList.add('ht-proxied-source');
        return;
      }

      const category = classifyButton(rawText);
      const idKey = btn.id || `${category}_${rawText.slice(0, 24)}`;
      capturedActions.set(idKey, {
        id: idKey,
        category,
        label: rawText,
        el: btn,
        badge: extractBadgeCount(btn),
      });
      btn.classList.add('ht-proxied-source');

      // Nếu container cha chỉ chứa toàn nút đã gom thì ẩn luôn vỏ ngoài để tránh khung trắng thừa
      const parent = btn.parentElement;
      if (parent && parent !== document.body && !isInsideProtectedUI(parent) && parent !== hudTop) {
        const visibleKids = Array.from(parent.children).filter(
          (c) => !c.classList.contains('ht-proxied-source') && global.getComputedStyle(c).display !== 'none'
        );
        if (visibleKids.length === 0) {
          parent.classList.add('ht-proxied-source');
        }
      }
    });

    updateMenuBadge();
    if (menuDrawerEl && !menuDrawerEl.hidden) {
      renderMenuDrawerContent();
    }
  }

  // ==========================================================================
  // 3. DỰNG CẤU TRÚC 2 HÀNG VIÊN THUỐC COZY PASTEL TRONG #hudTop
  // ==========================================================================
  function buildTwoRowHud() {
    const hudTop = document.getElementById('hudTop');
    if (!hudTop || hudTop.dataset.htReady === '1') return;

    const state = global.CozyBridge ? global.CozyBridge.getState() : { coins: 250, hearts: 85, buildingLevel: 1, stars: 0, diamonds: 0, streak: 0, combo: 0, levelProgress: 20 };
    const srsStats = global.SRS ? global.SRS.getStats() : { dueToday: 0, total: 0, mastered: 0, studyStyle: 'mixed' };

    hudTop.innerHTML = `
      <!-- HÀNG 1: ĐIỀU KHIỂN HỌC & MENU -->
      <div class="ht-row ht-row-1" role="toolbar" aria-label="Điều khiển học và Menu">
        <button class="ht-pill" id="htBtnMenu" type="button" aria-expanded="false" aria-controls="htMenuDrawer">
          <span aria-hidden="true">≡</span>
          <span>Menu</span>
          <span class="ht-menu-badge is-zero" id="htMenuBadge">0</span>
        </button>

        <div class="ht-mode-group" id="htModeGroup" role="group" aria-label="Chế độ học từ vựng">
          <button class="ht-mode-btn ${srsStats.studyStyle === 'mixed' ? 'is-active' : ''}" data-ht-mode="mixed" type="button">
            <span aria-hidden="true">🔀</span><span>Kết hợp</span>
          </button>
          <button class="ht-mode-btn ${srsStats.studyStyle === 'typing' ? 'is-active' : ''}" data-ht-mode="typing" type="button">
            <span aria-hidden="true">⌨️</span><span>Gõ từ</span>
          </button>
          <button class="ht-mode-btn ${srsStats.studyStyle === 'choice' ? 'is-active' : ''}" data-ht-mode="choice" type="button">
            <span aria-hidden="true">📱</span><span>Chọn</span>
          </button>
        </div>

        <div class="ht-deck-wrap" title="Chọn bộ từ vựng">
          <select class="ht-deck-select" id="htDeckSelect" aria-label="Chọn bộ từ vựng">
            <option value="all">Kho từ vựng (${srsStats.total})</option>
            <option value="due">Từ đến hạn (${srsStats.dueToday})</option>
            <option value="mastered">Đã thuộc (${srsStats.mastered})</option>
            <option value="import">+ Nhập bộ Quizlet...</option>
          </select>
          <span class="ht-deck-caret" aria-hidden="true">▾</span>
        </div>

        <button class="ht-pill ht-due-pill" id="btnOpenVocab" type="button" title="Mở ôn tập từ đến hạn">
          <span class="ht-dot ht-dot-due ${srsStats.dueToday === 0 ? 'is-clear' : ''}" id="htDueDot" aria-hidden="true"></span>
          <span aria-hidden="true">🎯</span>
          <span>Ôn đến hạn (<span id="hudDueBadge">${srsStats.dueToday}</span>)</span>
        </button>

        <button class="ht-pill" id="htBtnMusic" type="button" aria-expanded="false" aria-controls="htMusicPopover">
          <span class="ht-dot ht-dot-music" id="htMusicDot" aria-hidden="true"></span>
          <span aria-hidden="true">🎵</span>
          <span>Nhạc</span>
          <span class="ht-caret" aria-hidden="true">▾</span>
        </button>

        <button class="ht-pill ht-hide-pill" id="htBtnHideHud" type="button" title="Ẩn / hiện HUD (Phím H)">
          <span aria-hidden="true">👁️</span>
          <span>Ẩn HUD (H)</span>
        </button>
      </div>

      <!-- HÀNG 2: THANH CHỈ SỐ GỘP TRONG 1 KHUNG VIÊN THUỐC KEM DÀI DUY NHẤT -->
      <div class="ht-stats-bar" role="status" aria-label="Chỉ số khu trọ và học tập">
        <div class="ht-stat-chip is-coin" title="Xu hiện có">
          <span aria-hidden="true">🪙</span>
          <span id="hudCoins">${Math.floor(state.coins).toLocaleString('vi-VN')}</span>
        </div>

        <div class="ht-stat-chip is-medal" title="Điểm hài lòng cư dân">
          <span aria-hidden="true">🏅</span>
          <span id="hudHearts">${Math.floor(state.hearts).toLocaleString('vi-VN')}</span>
        </div>

        <div class="ht-stat-chip is-star" title="Sao thành tích">
          <span aria-hidden="true">⭐</span>
          <span id="hudStars">${Math.floor(state.stars || 0).toLocaleString('vi-VN')}</span>
        </div>

        <div class="ht-stat-chip is-diamond" title="Kim cương">
          <span aria-hidden="true">💎</span>
          <span id="hudDiamonds">${Math.floor(state.diamonds || 0).toLocaleString('vi-VN')}</span>
        </div>

        <button class="ht-exam-chip" id="htBtnExam" type="button" title="Thi từ vựng lên cấp tòa nhà">
          <span aria-hidden="true">🎓</span>
          <span>THI <span id="hudLevel">Lv.${state.buildingLevel}</span>!</span>
          <span class="ht-lv-track" aria-hidden="true">
            <span class="ht-lv-fill" id="htLvFill" style="width:${Math.max(8, Math.min(100, state.levelProgress || 20))}%"></span>
          </span>
        </button>

        <div class="ht-stat-chip is-clickable" id="htChipMastered" title="Số từ đã thuộc">
          <span aria-hidden="true">🎓</span>
          <span id="hudMastered">${srsStats.mastered}</span>
        </div>

        <div class="ht-stat-chip" title="Chuỗi trả lời đúng liên tiếp">
          <span aria-hidden="true">🔥</span>
          <span id="hudStreak">${state.streak > 0 ? state.streak : 'TẮT'}</span>
        </div>

        <div class="ht-stat-chip" title="Combo thưởng học từ">
          <span aria-hidden="true">⚡</span>
          <span id="hudCombo">${state.combo || 0}/5</span>
        </div>

        <button class="ht-theme-chip" id="htBtnTheme" type="button" title="Đổi chế độ Sáng / Tối" aria-label="Đổi Sáng / Tối">
          ☀️
        </button>
      </div>
    `;

    hudTop.dataset.htReady = '1';
    createPopovers();
    bindHudInteractions();
    applySavedTheme();
    syncHudData();
  }

  // ==========================================================================
  // 4. NGĂN KÉO MENU GỌN & POPOVER NHẠC
  // ==========================================================================
  function createPopovers() {
    if (!document.getElementById('htMenuDrawer')) {
      menuDrawerEl = document.createElement('div');
      menuDrawerEl.id = 'htMenuDrawer';
      menuDrawerEl.className = 'ht-popover';
      menuDrawerEl.hidden = true;
      document.body.appendChild(menuDrawerEl);
    } else {
      menuDrawerEl = document.getElementById('htMenuDrawer');
    }

    if (!document.getElementById('htMusicPopover')) {
      musicPopoverEl = document.createElement('div');
      musicPopoverEl.id = 'htMusicPopover';
      musicPopoverEl.className = 'ht-popover';
      musicPopoverEl.hidden = true;
      musicPopoverEl.innerHTML = `
        <div class="ht-drawer-head">
          <span>🎵 Nhạc nền Cozy</span>
          <span id="htMusicStatus">Đang tắt</span>
        </div>
        <div class="ht-drawer-list">
          <button class="ht-drawer-item" data-track="lofi" type="button">
            <span class="ht-drawer-left"><span>☕</span><span>Lo-fi Góc Căn Hộ</span></span>
            <span class="ht-drawer-sub">Êm dịu</span>
          </button>
          <button class="ht-drawer-item" data-track="rain" type="button">
            <span class="ht-drawer-left"><span>🌧️</span><span>Mưa Ban Công</span></span>
            <span class="ht-drawer-sub">Tập trung</span>
          </button>
          <button class="ht-drawer-item" data-track="off" type="button">
            <span class="ht-drawer-left"><span>🔇</span><span>Tắt nhạc nền</span></span>
          </button>
        </div>
        <div class="ht-drawer-divider"></div>
        <div class="ht-music-row">
          <span>Âm lượng</span>
          <input type="range" class="ht-music-range" id="htMusicVolume" min="0" max="100" value="25" />
        </div>
      `;
      document.body.appendChild(musicPopoverEl);
    } else {
      musicPopoverEl = document.getElementById('htMusicPopover');
    }
  }

  function positionPopover(pop, anchorBtn) {
    if (!pop || !anchorBtn) return;
    const rect = anchorBtn.getBoundingClientRect();
    const top = Math.min(window.innerHeight - 180, rect.bottom + 8);
    const left = Math.max(10, Math.min(window.innerWidth - 260, rect.left));
    pop.style.top = `${top}px`;
    pop.style.left = `${left}px`;
  }

  function closeAllPopovers() {
    if (menuDrawerEl) menuDrawerEl.hidden = true;
    if (musicPopoverEl) musicPopoverEl.hidden = true;
    document.getElementById('htBtnMenu')?.classList.remove('is-open');
    document.getElementById('htBtnMenu')?.setAttribute('aria-expanded', 'false');
    document.getElementById('htBtnMusic')?.classList.remove('is-open');
    document.getElementById('htBtnMusic')?.setAttribute('aria-expanded', 'false');
  }

  function triggerCategoryOrFallback(catKey) {
    closeAllPopovers();
    const matches = Array.from(capturedActions.values()).filter((item) => item.category === catKey);
    if (matches.length > 0 && matches[0].el) {
      matches[0].el.click();
      return;
    }

    if (catKey === 'buildings') {
      document.getElementById('btnUpgrade')?.click();
      return;
    }
    if (catKey === 'settings') {
      global.SRS?.openVault('import');
      return;
    }

    const labelMap = {
      citizens: 'Sổ Công Dân',
      buildings: 'Công trình',
      guestbook: 'Lưu bút cư dân',
      decor: 'Trang trí phố',
      settings: 'Cài đặt',
    };
    global.CozyBridge?.toast(`Mục "${labelMap[catKey] || catKey}" sẽ mở khi tính năng tương ứng sẵn sàng.`);
  }

  function renderMenuDrawerContent() {
    if (!menuDrawerEl) return;

    const grouped = new Map();
    CATEGORY_RULES.forEach((r) => grouped.set(r.key, []));
    grouped.set('other', []);

    capturedActions.forEach((item) => {
      const bucket = grouped.get(item.category) || grouped.get('other');
      bucket.push(item);
    });

    const primaryHtml = CATEGORY_RULES.map((rule) => {
      const items = grouped.get(rule.key) || [];
      const badgeSum = items.reduce((acc, it) => acc + (it.badge || 0), 0);
      const subText = badgeSum > 0 ? `${badgeSum}` : items.length > 0 ? 'Mở' : 'Nhanh';
      return `
        <button class="ht-drawer-item" data-menu-cat="${rule.key}" type="button">
          <span class="ht-drawer-left">
            <span aria-hidden="true">${rule.icon}</span>
            <span>${rule.label}</span>
          </span>
          <span class="ht-drawer-sub">${subText}</span>
        </button>
      `;
    }).join('');

    const extras = [];
    CATEGORY_RULES.forEach((rule) => {
      const items = grouped.get(rule.key) || [];
      if (items.length > 1) {
        items.slice(1).forEach((it) => extras.push(it));
      }
    });
    (grouped.get('other') || []).forEach((it) => extras.push(it));

    const extrasHtml = extras.length
      ? `
        <div class="ht-drawer-divider"></div>
        <div class="ht-drawer-head" style="margin-bottom:4px;border:none;padding-bottom:2px;">
          <span>Tiện ích khác</span>
        </div>
        ${extras
          .map(
            (it) => `
            <button class="ht-drawer-item" data-proxy-id="${it.id.replace(/"/g, '&quot;')}" type="button">
              <span class="ht-drawer-left"><span>✨</span><span>${it.label}</span></span>
              ${it.badge > 0 ? `<span class="ht-drawer-sub">${it.badge}</span>` : ''}
            </button>
          `
          )
          .join('')}
      `
      : '';

    menuDrawerEl.innerHTML = `
      <div class="ht-drawer-head">
        <span>Khu Trọ Cozy</span>
        <span>${capturedActions.size} mục</span>
      </div>
      <div class="ht-drawer-list">
        ${primaryHtml}
        ${extrasHtml}
      </div>
    `;

    menuDrawerEl.querySelectorAll('[data-menu-cat]').forEach((btn) => {
      btn.addEventListener('click', () => triggerCategoryOrFallback(btn.dataset.menuCat));
    });

    menuDrawerEl.querySelectorAll('[data-proxy-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const entry = capturedActions.get(btn.dataset.proxyId);
        closeAllPopovers();
        entry?.el?.click();
      });
    });
  }

  function updateMenuBadge() {
    const badgeEl = document.getElementById('htMenuBadge');
    if (!badgeEl) return;
    let total = 0;
    capturedActions.forEach((item) => {
      total += item.badge || 0;
    });
    const due = global.SRS ? global.SRS.getDueWords().length : 0;
    const displayCount = total > 0 ? total : due;
    badgeEl.textContent = String(displayCount);
    badgeEl.classList.toggle('is-zero', displayCount <= 0);
  }

  // ==========================================================================
  // 5. NHẠC NỀN COZY NHẸ (WEB AUDIO SYNTH — KHÔNG TỐN BĂNG THÔNG)
  // ==========================================================================
  function stopAmbientMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    musicState.playing = false;
    updateMusicUI();
  }

  function startAmbientMusic(track) {
    if (proxiedMusicBtn && track !== 'off') {
      proxiedMusicBtn.click();
    }
    if (track === 'off') {
      stopAmbientMusic();
      return;
    }

    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtx) {
      audioCtx = new AudioCtx();
      musicGain = audioCtx.createGain();
      musicGain.gain.value = musicState.volume;
      musicGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    stopAmbientMusic();
    musicState.track = track;
    musicState.playing = true;

    const chords =
      track === 'rain'
        ? [
            [261.63, 329.63, 392.0, 493.88],
            [220.0, 261.63, 329.63, 392.0],
            [174.61, 220.0, 261.63, 329.63],
            [196.0, 246.94, 293.66, 392.0],
          ]
        : [
            [293.66, 349.23, 440.0, 523.25],
            [261.63, 329.63, 392.0, 493.88],
            [220.0, 261.63, 329.63, 440.0],
            [196.0, 246.94, 329.63, 392.0],
          ];

    let step = 0;
    const playChord = () => {
      if (!audioCtx || !musicGain || !musicState.playing) return;
      const now = audioCtx.currentTime;
      const notes = chords[step % chords.length];
      step += 1;

      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();
        osc.type = track === 'rain' ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        noteGain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        noteGain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.08 + 0.22);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 2.4);
        osc.connect(noteGain);
        noteGain.connect(musicGain);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 2.5);
      });
    };

    playChord();
    musicTimer = setInterval(playChord, 2600);
    updateMusicUI();
    try {
      localStorage.setItem(STORAGE_MUSIC, JSON.stringify({ track: musicState.track, volume: musicState.volume }));
    } catch {
      /* Bỏ qua */
    }
  }

  function updateMusicUI() {
    const dot = document.getElementById('htMusicDot');
    const status = document.getElementById('htMusicStatus');
    if (dot) dot.classList.toggle('is-playing', musicState.playing);
    if (status) {
      status.textContent = musicState.playing
        ? musicState.track === 'rain'
          ? 'Mưa Ban Công'
          : 'Lo-fi Căn Hộ'
        : 'Đang tắt';
    }
  }

  // ==========================================================================
  // 6. ĐỔI CHẾ ĐỘ SÁNG / TỐI & ĐỒNG BỘ DỮ LIỆU HUD
  // ==========================================================================
  function applyTheme(isDark) {
    document.body.classList.toggle('ht-dark-mode', isDark);
    const btn = document.getElementById('htBtnTheme');
    if (btn) btn.textContent = isDark ? '🌙' : '☀️';
    try {
      localStorage.setItem(STORAGE_THEME, isDark ? 'dark' : 'light');
    } catch {
      /* Bỏ qua */
    }
  }

  function applySavedTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem(STORAGE_THEME) || 'light';
    } catch {
      /* Bỏ qua */
    }
    applyTheme(saved === 'dark');
  }

  function syncHudData() {
    const state = global.CozyBridge ? global.CozyBridge.getState() : null;
    const stats = global.SRS ? global.SRS.getStats() : null;

    if (state) {
      const coinsEl = document.getElementById('hudCoins');
      const heartsEl = document.getElementById('hudHearts');
      const starsEl = document.getElementById('hudStars');
      const diamondsEl = document.getElementById('hudDiamonds');
      const levelEl = document.getElementById('hudLevel');
      const streakEl = document.getElementById('hudStreak');
      const comboEl = document.getElementById('hudCombo');
      const fillEl = document.getElementById('htLvFill');

      if (coinsEl) coinsEl.textContent = Math.floor(state.coins || 0).toLocaleString('vi-VN');
      if (heartsEl) heartsEl.textContent = Math.floor(state.hearts || 0).toLocaleString('vi-VN');
      if (starsEl) starsEl.textContent = Math.floor(state.stars || 0).toLocaleString('vi-VN');
      if (diamondsEl) diamondsEl.textContent = Math.floor(state.diamonds || 0).toLocaleString('vi-VN');
      if (levelEl) levelEl.textContent = `Lv.${state.buildingLevel || 1}`;
      if (streakEl) streakEl.textContent = (state.streak || 0) > 0 ? String(state.streak) : 'TẮT';
      if (comboEl) comboEl.textContent = `${state.combo || 0}/5`;
      if (fillEl) fillEl.style.width = `${Math.max(8, Math.min(100, state.levelProgress || 20))}%`;
    }

    if (stats) {
      const dueEl = document.getElementById('hudDueBadge');
      const dueDot = document.getElementById('htDueDot');
      const masteredEl = document.getElementById('hudMastered');
      const deckSel = document.getElementById('htDeckSelect');

      if (dueEl) dueEl.textContent = String(stats.dueToday);
      if (dueDot) dueDot.classList.toggle('is-clear', stats.dueToday === 0);
      if (masteredEl) masteredEl.textContent = String(stats.mastered);

      if (deckSel && deckSel.options.length >= 3) {
        deckSel.options[0].textContent = `Kho từ vựng (${stats.total})`;
        deckSel.options[1].textContent = `Từ đến hạn (${stats.dueToday})`;
        deckSel.options[2].textContent = `Đã thuộc (${stats.mastered})`;
      }
    }

    updateMenuBadge();
  }

  // ==========================================================================
  // 7. GẮN SỰ KIỆN CHO 2 HÀNG HUD
  // ==========================================================================
  function bindHudInteractions() {
    // Menu Drawer
    const btnMenu = document.getElementById('htBtnMenu');
    btnMenu?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menuDrawerEl.hidden;
      closeAllPopovers();
      if (willOpen) {
        scanAndTidyLooseControls();
        renderMenuDrawerContent();
        positionPopover(menuDrawerEl, btnMenu);
        menuDrawerEl.hidden = false;
        btnMenu.classList.add('is-open');
        btnMenu.setAttribute('aria-expanded', 'true');
      }
    });

    // Cụm 3 nút gộp liền nhau: Kết hợp | Gõ từ | Chọn
    document.querySelectorAll('#htModeGroup .ht-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.htMode;
        document.querySelectorAll('#htModeGroup .ht-mode-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        global.SRS?.setStudyStyle(mode);
        const label = mode === 'mixed' ? 'Kết hợp' : mode === 'typing' ? 'Gõ từ' : 'Chọn nhanh';
        global.CozyBridge?.toast(`Đã chọn chế độ học: ${label}`, 'sage');
      });
    });

    // Dropdown chọn bộ từ vựng
    document.getElementById('htDeckSelect')?.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val === 'import') {
        e.target.value = 'all';
        global.SRS?.openVault('import');
        return;
      }
      if (val === 'due') {
        global.SRS?.setOnlyDue(true);
        global.CozyBridge?.toast('Đang lọc: Chỉ ôn từ đến hạn hôm nay', 'sage');
      } else if (val === 'mastered') {
        global.SRS?.setOnlyDue(false);
        const filterEl = document.getElementById('vocabFilter');
        if (filterEl) filterEl.value = 'mastered';
        global.SRS?.openVault('list');
      } else {
        global.SRS?.setOnlyDue(false);
        global.CozyBridge?.toast('Đang dùng toàn bộ kho từ vựng', 'sage');
      }
    });

    // Nút Ôn đến hạn (X)
    document.getElementById('btnOpenVocab')?.addEventListener('click', () => {
      global.SRS?.openVault('practice');
    });

    // Nút Nhạc ▾
    const btnMusic = document.getElementById('htBtnMusic');
    btnMusic?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = musicPopoverEl.hidden;
      closeAllPopovers();
      if (willOpen) {
        positionPopover(musicPopoverEl, btnMusic);
        musicPopoverEl.hidden = false;
        btnMusic.classList.add('is-open');
        btnMusic.setAttribute('aria-expanded', 'true');
      }
    });

    musicPopoverEl?.querySelectorAll('[data-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        startAmbientMusic(btn.dataset.track);
        closeAllPopovers();
      });
    });

    musicPopoverEl?.querySelector('#htMusicVolume')?.addEventListener('input', (e) => {
      musicState.volume = Math.max(0, Math.min(1, Number(e.target.value) / 100));
      if (musicGain) musicGain.gain.value = musicState.volume;
    });

    // Nút Ẩn HUD (H)
    document.getElementById('htBtnHideHud')?.addEventListener('click', () => {
      closeAllPopovers();
      global.CozyBridge?.toggleHud();
    });

    // Nút THI Lv.X! -> Mở thử thách 3 từ vựng để lên cấp
    document.getElementById('htBtnExam')?.addEventListener('click', () => {
      const state = global.CozyBridge ? global.CozyBridge.getState() : { buildingLevel: 1 };
      const nextLv = (state.buildingLevel || 1) + 1;
      if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
        global.SRS.openQuickChallenge({
          title: `🎓 THI LÊN CẤP Lv.${nextLv}! (Giải 3 từ vựng)`,
          count: 3,
          onSuccess: () => {
            global.CozyBridge?.updateState({
              buildingLevel: nextLv,
              levelProgress: 0,
              diamonds: (state.diamonds || 0) + 5,
            });
            global.CozyBridge?.addCoins(80, `Lên cấp Lv.${nextLv}`);
            global.CozyBridge?.toast(`🎉 Chúc mừng lên Lv.${nextLv}! +5 💎`, 'sage');
          },
        });
      } else {
        document.getElementById('btnUpgrade')?.click();
      }
    });

    // Bấm số từ đã thuộc -> mở danh sách từ
    document.getElementById('htChipMastered')?.addEventListener('click', () => {
      const filterEl = document.getElementById('vocabFilter');
      if (filterEl) filterEl.value = 'mastered';
      global.SRS?.openVault('list');
    });

    // Đổi Sáng / Tối
    document.getElementById('htBtnTheme')?.addEventListener('click', () => {
      const nextDark = !document.body.classList.contains('ht-dark-mode');
      applyTheme(nextDark);
      if (proxiedThemeBtn) proxiedThemeBtn.click();
    });

    // Bấm ra ngoài để đóng popover
    document.addEventListener('click', (e) => {
      if (
        !e.target.closest('#htMenuDrawer') &&
        !e.target.closest('#htBtnMenu') &&
        !e.target.closest('#htMusicPopover') &&
        !e.target.closest('#htBtnMusic')
      ) {
        closeAllPopovers();
      }
    });

    // Lắng nghe sự kiện từ CozyBridge để đồng bộ tức thì
    if (global.CozyBridge) {
      global.CozyBridge.on('stateChange', syncHudData);
      global.CozyBridge.on('coinsAdded', syncHudData);
      global.CozyBridge.on('vocabChange', syncHudData);
      global.CozyBridge.on('vocabAnswered', syncHudData);
    }
  }

  // ==========================================================================
  // 8. KHỞI TẠO & THEO DÕI DOM TỰ ĐỘNG
  // ==========================================================================
  function initHudTidy() {
    suppressOfflineModals();
    buildTwoRowHud();
    scanAndTidyLooseControls();

    // Quét thêm sau khi các script khác (highrise-ui, resident-book, level-unlocks...) dựng xong nút
    [250, 800, 1800, 3500].forEach((ms) => setTimeout(scanAndTidyLooseControls, ms));

    let debounceTimer = null;
    const observer = new MutationObserver(() => {
      if (debounceTimer) return;
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        scanAndTidyLooseControls();
      }, 180);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  global.HudTidy = {
    refresh: () => {
      scanAndTidyLooseControls();
      syncHudData();
    },
    closePopovers: closeAllPopovers,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHudTidy);
  } else {
    initHudTidy();
  }
})(window);