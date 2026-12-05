/**
 * ============================================================================
 * COZY APARTMENT — SRS & HUD BRIDGE (srs.js)
 * ============================================================================
 * Phiên bản đã XÓA HOÀN TOÀN tính năng "Nhận tiền khi chủ vắng nhà" (Offline Earnings).
 * Tiến độ và thu nhập chỉ đến khi người chơi trực tiếp thao tác và học từ vựng.
 *
 * Xuất ra global:
 *  - window.SRS           : Quản lý từ vựng, Quizlet import, Speech API, 3 chế độ ôn tập
 *  - window.IdleEarnings  : Stub vô hiệu hóa (an toàn cho các module khác, không hiện modal)
 *  - window.CozyBridge    : Đồng bộ HUD (Xu, Tim, Cấp, Sao, Kim cương, Chuỗi, Combo)
 */
(function (global) {
  'use strict';

  const STORAGE_VOCAB = 'cozy_apt_vocab_v1';
  const STORAGE_STATE = 'cozy_apt_state_v1';
  const STORAGE_SRS_PREFS = 'cozy_apt_srs_prefs_v1';

  const DAY_MS = 24 * 60 * 60 * 1000;
  const MODE_CYCLE = ['cloze', 'meaning', 'dictation'];

  const DEFAULT_WORDS = [
    {
      word: 'cozy',
      ipa: '/ˈkoʊ.zi/',
      meaning: 'ấm cúng, dễ chịu',
      example: 'This small apartment feels warm and cozy in the rain.',
      exampleVi: 'Căn hộ nhỏ này mang lại cảm giác ấm áp và dễ chịu dưới cơn mưa.',
    },
    {
      word: 'balcony',
      ipa: '/ˈbæl.kə.ni/',
      meaning: 'ban công',
      example: 'She drinks morning coffee on the sunny balcony.',
      exampleVi: 'Cô ấy uống cà phê sáng ngoài ban công đầy nắng.',
    },
    {
      word: 'tenant',
      ipa: '/ˈten.ənt/',
      meaning: 'người thuê nhà',
      example: 'Every tenant in our building is friendly and polite.',
      exampleVi: 'Mọi người thuê nhà trong tòa nhà của chúng tôi đều thân thiện và lịch sự.',
    },
    {
      word: 'landlord',
      ipa: '/ˈlænd.lɔːrd/',
      meaning: 'chủ nhà',
      example: 'The landlord collects rent and tends the rooftop garden.',
      exampleVi: 'Chủ nhà thu tiền thuê và chăm sóc khu vườn trên sân thượng.',
    },
    {
      word: 'renovate',
      ipa: '/ˈren.ə.veɪt/',
      meaning: 'cải tạo, sửa sang',
      example: 'We plan to renovate the kitchen with pastel tiles.',
      exampleVi: 'Chúng tôi dự định cải tạo căn bếp bằng gạch màu pastel.',
    },
    {
      word: 'furniture',
      ipa: '/ˈfɜːr.nɪ.tʃər/',
      meaning: 'đồ nội thất',
      example: 'Wooden furniture makes the living room feel calm.',
      exampleVi: 'Đồ nội thất bằng gỗ giúp phòng khách mang cảm giác bình yên.',
    },
    {
      word: 'neighbor',
      ipa: '/ˈneɪ.bər/',
      meaning: 'hàng xóm',
      example: 'Our kind neighbor baked fresh croissants this morning.',
      exampleVi: 'Người hàng xóm tốt bụng đã nướng bánh sừng bò mới ra lò sáng nay.',
    },
    {
      word: 'tranquil',
      ipa: '/ˈtræŋ.kwɪl/',
      meaning: 'yên bình, tĩnh lặng',
      example: 'The courtyard is a tranquil place to read books.',
      exampleVi: 'Khoảng sân trong là một nơi yên bình để đọc sách.',
    },
    {
      word: 'deposit',
      ipa: '/dɪˈpɑː.zɪt/',
      meaning: 'tiền đặt cọc',
      example: 'New residents pay a small deposit when moving in.',
      exampleVi: 'Cư dân mới đóng một khoản tiền đặt cọc nhỏ khi dọn vào.',
    },
    {
      word: 'amenities',
      ipa: '/əˈmen.ə.tiz/',
      meaning: 'tiện nghi, tiện ích',
      example: 'The building offers modern amenities like a laundry room.',
      exampleVi: 'Tòa nhà cung cấp nhiều tiện nghi hiện đại như phòng giặt sấy.',
    },
    {
      word: 'courtyard',
      ipa: '/ˈkɔːrt.jɑːrd/',
      meaning: 'sân trong',
      example: 'Cats love napping in the quiet courtyard below.',
      exampleVi: 'Lũ mèo thích ngủ trưa ở khoảng sân trong yên tĩnh bên dưới.',
    },
    {
      word: 'lease',
      ipa: '/liːs/',
      meaning: 'hợp đồng thuê nhà',
      example: 'They signed a one-year lease for room 102.',
      exampleVi: 'Họ đã ký hợp đồng thuê nhà một năm cho phòng 102.',
    },
  ];

  // ==========================================================================
  // 0. TỰ TIÊM CSS GIAO DIỆN ÔN TẬP & NHẬP QUIZLET
  // ==========================================================================
  function injectUpgradedStyles() {
    if (document.getElementById('srs-upgraded-styles')) return;
    const style = document.createElement('style');
    style.id = 'srs-upgraded-styles';
    style.textContent = `
      .srs-import-card {
        background: #ffffff;
        border: 1.5px solid #cfe7d9;
        border-radius: 20px;
        padding: 20px 22px;
        box-shadow: 0 8px 24px rgba(45, 106, 79, 0.06);
        color: #1f4534;
        font-family: inherit;
      }
      .srs-import-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 4px;
      }
      .srs-import-title {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
        color: #1b4332;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .srs-import-sub {
        margin: 0 0 14px;
        font-size: 13px;
        line-height: 1.5;
        color: #557265;
      }
      .srs-import-textarea {
        width: 100%;
        min-height: 196px;
        box-sizing: border-box;
        padding: 14px 16px;
        border: 1.5px solid #4fa978;
        border-radius: 14px;
        background: #ffffff;
        color: #1b4332;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 13.5px;
        line-height: 1.65;
        resize: vertical;
        outline: none;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
      }
      .srs-import-textarea::placeholder { color: #7c9387; }
      .srs-import-textarea:focus {
        border-color: #2d8a5b;
        box-shadow: 0 0 0 3px rgba(79, 169, 120, 0.16);
      }
      .srs-import-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
        margin-top: 14px;
      }
      @media (max-width: 600px) { .srs-import-grid { grid-template-columns: 1fr; } }
      .srs-field-label {
        display: block;
        font-size: 12.5px;
        font-weight: 700;
        color: #23533d;
        margin-bottom: 6px;
      }
      .srs-select {
        width: 100%;
        box-sizing: border-box;
        padding: 10px 12px;
        border: 1.5px solid #d2e6da;
        border-radius: 12px;
        background: #ffffff;
        color: #1f4534;
        font-size: 13.5px;
        font-weight: 600;
        outline: none;
        cursor: pointer;
      }
      .srs-select:focus {
        border-color: #4fa978;
        box-shadow: 0 0 0 3px rgba(79, 169, 120, 0.14);
      }
      .srs-check-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 14px;
      }
      .srs-check-item {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 600;
        color: #2b4d3e;
        cursor: pointer;
        user-select: none;
      }
      .srs-check-item input[type="checkbox"] {
        width: 16px;
        height: 16px;
        accent-color: #2563eb;
        cursor: pointer;
        margin: 0;
      }
      .srs-check-item.is-ipa { color: #1d5b3e; }
      .srs-preview-box {
        margin-top: 14px;
        padding: 11px 14px;
        border: 1.5px dashed #a8d5bc;
        border-radius: 12px;
        background: #f3faf6;
        color: #2e5d47;
        font-size: 13px;
        line-height: 1.45;
      }
      .srs-preview-box.has-cards {
        border-color: #5bb384;
        background: #eaf7f0;
        color: #194d34;
        font-weight: 600;
      }
      .srs-import-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-top: 14px;
      }
      @media (max-width: 520px) { .srs-import-actions { grid-template-columns: 1fr; } }
      .srs-btn-import-main {
        padding: 12px 16px;
        border: none;
        border-radius: 13px;
        background: #489d70;
        color: #ffffff;
        font-size: 14.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      .srs-btn-import-main:hover:not(:disabled) { background: #3b885f; transform: translateY(-1px); }
      .srs-btn-import-main:disabled { background: #9ec3ae; cursor: not-allowed; opacity: 0.85; }
      .srs-btn-import-clear {
        padding: 12px 16px;
        border: 1px solid #d5e9dd;
        border-radius: 13px;
        background: #eaf5ee;
        color: #1f4d37;
        font-size: 14.5px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      .srs-btn-import-clear:hover { background: #dceddf; }
      .srs-btn-export-mini {
        padding: 6px 11px;
        border: 1px solid #cde4d7;
        border-radius: 999px;
        background: #f5fbf7;
        color: #255a41;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .srs-study-card {
        position: relative;
        background: #ffffff;
        border: 1.5px solid #d7eadf;
        border-radius: 18px;
        padding: 16px 18px;
        box-shadow: 0 6px 18px rgba(31, 78, 55, 0.05);
      }
      .srs-study-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .srs-mode-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border-radius: 999px;
        background: #eaf7f0;
        color: #1d5c3e;
        font-size: 12px;
        font-weight: 800;
      }
      .srs-top-actions { display: flex; align-items: center; gap: 6px; }
      .srs-mini-btn {
        padding: 5px 10px;
        border: 1px solid #d4e6dc;
        border-radius: 10px;
        background: #f8fcf9;
        color: #295641;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .srs-mini-btn:hover { background: #e8f5ee; border-color: #9dcbb2; }
      .srs-prompt-box {
        background: #f7fbf9;
        border: 1px solid #e1efe7;
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 12px;
      }
      .srs-cloze-en { font-size: 16.5px; line-height: 1.6; color: #1c3b2d; font-weight: 600; }
      .srs-cloze-blank {
        display: inline-block;
        min-width: 72px;
        padding: 0 8px;
        margin: 0 2px;
        border-bottom: 2.5px solid #489d70;
        color: #2b7a52;
        font-weight: 800;
        text-align: center;
        letter-spacing: 1px;
      }
      .srs-cloze-vi { margin-top: 6px; font-size: 13.5px; color: #547264; font-style: italic; }
      .srs-meaning-main { font-size: 19px; font-weight: 800; color: #19412f; line-height: 1.4; }
      .srs-meta-hint {
        margin-top: 8px;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 13px;
        color: #4c6c5d;
      }
      .srs-ipa-chip {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 999px;
        background: #eef5ff;
        color: #2b5797;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 12.5px;
        font-weight: 600;
      }
      .srs-dictation-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .srs-audio-btn {
        padding: 9px 14px;
        border: 1.5px solid #bfe0ce;
        border-radius: 12px;
        background: #ffffff;
        color: #1c5338;
        font-size: 13.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .srs-audio-btn:hover { background: #ebf8f1; }
      .srs-audio-btn.is-slow { border-color: #dbe4ef; color: #35506d; }
      .srs-dot-pattern {
        margin-top: 12px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 20px;
        font-weight: 800;
        letter-spacing: 3px;
        color: #365f4b;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
      }
      .srs-dot-count { font-family: inherit; font-size: 12px; font-weight: 600; letter-spacing: 0; color: #6b887a; }
      .srs-hint-orange {
        margin-top: 10px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 12px;
        border-radius: 10px;
        background: #fff4e8;
        border: 1px solid #ffd5a8;
        color: #d96b08;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 15.5px;
        font-weight: 800;
        letter-spacing: 2px;
      }
      .srs-hint-orange-label { font-family: system-ui, -apple-system, sans-serif; font-size: 11.5px; font-weight: 700; letter-spacing: 0; color: #b85600; }
      .srs-answer-row { display: flex; gap: 8px; align-items: center; }
      .srs-answer-input {
        flex: 1;
        min-width: 0;
        padding: 11px 14px;
        border: 1.5px solid #c7e1d3;
        border-radius: 12px;
        background: #ffffff;
        color: #183a2a;
        font-size: 15px;
        font-weight: 600;
        outline: none;
      }
      .srs-answer-input:focus { border-color: #489d70; box-shadow: 0 0 0 3px rgba(72, 157, 112, 0.15); }
      .srs-answer-input.is-wrong { border-color: #e67c73; background: #fff5f5; animation: srsShake 0.28s ease; }
      @keyframes srsShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }
      .srs-wrong-banner {
        margin-top: 10px;
        padding: 9px 12px;
        border-radius: 12px;
        background: #fff2f2;
        border: 1px solid #f5c2c0;
        color: #b43632;
        font-size: 13px;
        font-weight: 600;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .srs-reveal-link {
        background: none;
        border: none;
        color: #9b2c2c;
        font-size: 12px;
        font-weight: 700;
        text-decoration: underline;
        cursor: pointer;
        padding: 0;
      }
      .srs-correct-box {
        margin-top: 12px;
        padding: 14px 16px;
        border-radius: 14px;
        background: #ebf9f1;
        border: 1.5px solid #a9dfc0;
        color: #1a4731;
      }
      .srs-correct-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; }
      .srs-correct-word { font-size: 18px; font-weight: 800; color: #14532d; }
      .srs-correct-meaning { font-size: 14.5px; font-weight: 600; color: #2c5b43; }
      .srs-correct-ex { margin-top: 8px; font-size: 13.5px; line-height: 1.55; color: #264d3b; }
      .srs-correct-ex strong { color: #115e38; background: #d1f3e0; padding: 1px 4px; border-radius: 5px; }
      .srs-correct-ex-vi { margin-top: 3px; font-size: 12.5px; color: #547464; font-style: italic; }
      .srs-correct-foot {
        margin-top: 10px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .srs-level-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 999px;
        background: #ffffff;
        border: 1px solid #bce4cd;
        color: #1c5f3f;
        font-size: 12px;
        font-weight: 800;
      }
      .srs-shortcut-bar {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px dashed #dfeee5;
        display: flex;
        flex-wrap: wrap;
        gap: 10px 14px;
        font-size: 11.5px;
        color: #627f70;
      }
      .srs-edit-drawer {
        margin-bottom: 12px;
        padding: 13px 14px;
        border-radius: 14px;
        background: #f6fbf8;
        border: 1.5px solid #bfe0ce;
      }
      .srs-edit-title {
        font-size: 13px;
        font-weight: 800;
        color: #1c4c35;
        margin: 0 0 10px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .srs-edit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      @media (max-width: 560px) { .srs-edit-grid { grid-template-columns: 1fr; } }
      .srs-edit-input {
        width: 100%;
        box-sizing: border-box;
        padding: 8px 10px;
        border: 1px solid #c9e0d3;
        border-radius: 10px;
        background: #ffffff;
        color: #1b3f2e;
        font-size: 13px;
        outline: none;
      }
      .srs-edit-full { grid-column: 1 / -1; }
      .srs-edit-ipa-row { display: flex; gap: 6px; }
      .srs-edit-actions { margin-top: 10px; display: flex; justify-content: flex-end; gap: 8px; }
      .srs-due-panel {
        margin-top: 14px;
        background: #ffffff;
        border: 1.5px solid #d5eadc;
        border-radius: 18px;
        padding: 15px 17px;
        box-shadow: 0 6px 18px rgba(31, 78, 55, 0.05);
      }
      .srs-due-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .srs-due-title { margin: 0; font-size: 15px; font-weight: 800; color: #1b4332; display: flex; align-items: center; gap: 6px; }
      .srs-due-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }
      .srs-stat-tile { padding: 10px 12px; border-radius: 13px; background: #f5fbf7; border: 1px solid #dceee3; text-align: center; }
      .srs-stat-tile.is-due { background: #fff7ed; border-color: #fed7aa; }
      .srs-stat-num { font-size: 20px; font-weight: 800; color: #1a4731; line-height: 1.2; }
      .srs-stat-tile.is-due .srs-stat-num { color: #c2410c; }
      .srs-stat-label { margin-top: 2px; font-size: 11.5px; font-weight: 700; color: #5a7768; }
      .srs-due-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 10px;
        padding: 8px 12px;
        border-radius: 12px;
        background: #f7fbf9;
        border: 1px solid #e3f0e8;
      }
      .srs-switch-label { display: inline-flex; align-items: center; gap: 9px; font-size: 13px; font-weight: 700; color: #214a37; cursor: pointer; }
      .srs-switch {
        position: relative;
        width: 38px;
        height: 21px;
        appearance: none;
        -webkit-appearance: none;
        background: #cbdcd2;
        border-radius: 999px;
        outline: none;
        cursor: pointer;
        margin: 0;
      }
      .srs-switch::after {
        content: '';
        position: absolute;
        top: 2.5px;
        left: 2.5px;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #ffffff;
        box-shadow: 0 1px 3px rgba(0,0,0,0.18);
        transition: transform 0.18s ease;
      }
      .srs-switch:checked { background: #489d70; }
      .srs-switch:checked::after { transform: translateX(17px); }
      .srs-quick-review-btn {
        padding: 7px 14px;
        border: none;
        border-radius: 10px;
        background: #489d70;
        color: #ffffff;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
      }
      .srs-quick-review-btn:hover { background: #3a855e; }
      .srs-due-list { max-height: 190px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
      .srs-due-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 11px;
        border-radius: 11px;
        background: #fbfdfc;
        border: 1px solid #e4f0e8;
      }
      .srs-due-row-main { min-width: 0; flex: 1; }
      .srs-due-row-word { font-size: 13.5px; font-weight: 800; color: #19412f; }
      .srs-due-row-ipa { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: #3b639a; margin-left: 5px; }
      .srs-due-row-meaning { font-size: 12.5px; color: #537163; margin-left: 6px; }
      .srs-due-row-actions { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
      .srs-due-empty { padding: 12px; text-align: center; font-size: 13px; color: #4f7261; background: #f5fbf7; border-radius: 11px; }
    `;
    document.head.appendChild(style);
  }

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
        stars: Number.isFinite(parsed.stars) ? parsed.stars : 0,
        diamonds: Number.isFinite(parsed.diamonds) ? parsed.diamonds : 0,
        streak: Number.isFinite(parsed.streak) ? parsed.streak : 0,
        combo: Number.isFinite(parsed.combo) ? parsed.combo : 0,
        levelProgress: Number.isFinite(parsed.levelProgress) ? parsed.levelProgress : 20,
      };
    } catch {
      return {
        coins: 250,
        hearts: 85,
        buildingLevel: 1,
        stars: 0,
        diamonds: 0,
        streak: 0,
        combo: 0,
        levelProgress: 20,
      };
    }
  }

  function loadSrsPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_SRS_PREFS);
      const parsed = raw ? JSON.parse(raw) : {};
      return {
        onlyDue: Boolean(parsed.onlyDue),
        modeIndex: Number.isInteger(parsed.modeIndex) ? parsed.modeIndex % MODE_CYCLE.length : 0,
        studyStyle: parsed.studyStyle || 'mixed', // 'mixed' | 'typing' | 'choice'
      };
    } catch {
      return { onlyDue: false, modeIndex: 0, studyStyle: 'mixed' };
    }
  }

  const appState = loadAppState();
  const srsPrefs = loadSrsPrefs();

  function saveAppState() {
    try {
      localStorage.setItem(STORAGE_STATE, JSON.stringify(appState));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  function saveSrsPrefs() {
    try {
      localStorage.setItem(STORAGE_SRS_PREFS, JSON.stringify(srsPrefs));
    } catch {
      /* Bỏ qua */
    }
  }

  function nextRotatedMode() {
    if (srsPrefs.studyStyle === 'typing') return 'meaning';
    if (srsPrefs.studyStyle === 'choice') return 'cloze';
    const mode = MODE_CYCLE[srsPrefs.modeIndex % MODE_CYCLE.length];
    srsPrefs.modeIndex = (srsPrefs.modeIndex + 1) % MODE_CYCLE.length;
    saveSrsPrefs();
    return mode;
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
    const starsEl = document.getElementById('hudStars');
    const diamondsEl = document.getElementById('hudDiamonds');
    const masteredEl = document.getElementById('hudMastered');
    const streakEl = document.getElementById('hudStreak');
    const comboEl = document.getElementById('hudCombo');

    if (coinsEl) coinsEl.textContent = Math.floor(appState.coins).toLocaleString('vi-VN');
    if (heartsEl) heartsEl.textContent = Math.floor(appState.hearts).toLocaleString('vi-VN');
    if (levelEl) levelEl.textContent = `Lv.${appState.buildingLevel}`;
    if (starsEl) starsEl.textContent = Math.floor(appState.stars).toLocaleString('vi-VN');
    if (diamondsEl) diamondsEl.textContent = Math.floor(appState.diamonds).toLocaleString('vi-VN');

    const dueCount = SRS.getDueWords().length;
    const masteredCount = SRS.getMasteredCount();

    if (dueEl) {
      dueEl.textContent = dueCount;
      dueEl.classList.toggle('is-clear', dueCount === 0);
    }
    if (masteredEl) masteredEl.textContent = masteredCount;
    if (streakEl) streakEl.textContent = appState.streak > 0 ? String(appState.streak) : 'TẮT';
    if (comboEl) comboEl.textContent = `${appState.combo}/5`;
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

    // Giữ lại hàm rỗng để tương thích với các script cũ, không tích lũy tiền vắng mặt
    setCoinsPerMinute() {},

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
      return ['vocabModal', 'challengeModal'].some((id) => {
        const el = document.getElementById(id);
        return el && !el.hidden;
      });
    },

    toast: showToast,
  };

  // ==========================================================================
  // 2. PHÁT ÂM WEB SPEECH API & TRA IPA TỰ ĐỘNG
  // ==========================================================================
  let cachedVoice = null;
  const ipaMemoryCache = new Map();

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

  function speak(text, rate = 0.94) {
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

  function formatIpaValue(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return '';
    if ((clean.startsWith('/') && clean.endsWith('/')) || (clean.startsWith('[') && clean.endsWith(']'))) {
      return clean;
    }
    return `/${clean.replace(/^\/+|\/+$/g, '')}/`;
  }

  async function fetchIpaForWord(word) {
    const clean = String(word || '').trim().toLowerCase();
    if (!clean || !/^[a-z'-]+$/i.test(clean)) return '';
    if (ipaMemoryCache.has(clean)) return ipaMemoryCache.get(clean);
    if (typeof fetch !== 'function') return '';
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return '';

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4500) : null;

    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`, {
        signal: controller ? controller.signal : undefined,
      });
      if (!res.ok) {
        ipaMemoryCache.set(clean, '');
        return '';
      }
      const data = await res.json();
      let found = '';
      if (Array.isArray(data)) {
        for (const entry of data) {
          if (entry && typeof entry.phonetic === 'string' && entry.phonetic.trim()) {
            found = entry.phonetic.trim();
            break;
          }
          if (entry && Array.isArray(entry.phonetics)) {
            const withText = entry.phonetics.find((p) => p && typeof p.text === 'string' && p.text.trim());
            if (withText) {
              found = withText.text.trim();
              break;
            }
          }
        }
      }
      const formatted = formatIpaValue(found);
      ipaMemoryCache.set(clean, formatted);
      return formatted;
    } catch {
      return '';
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function backfillMissingIpa(targetItems = []) {
    const queue = targetItems.filter((item) => item && !item.ipa && /^[a-z'-]+$/i.test(String(item.word || '').trim()));
    if (!queue.length) return 0;

    let updatedCount = 0;
    let cursor = 0;
    const concurrency = 3;

    async function worker() {
      while (cursor < queue.length) {
        const idx = cursor++;
        const item = queue[idx];
        const ipa = await fetchIpaForWord(item.word);
        if (ipa) {
          const live = vocabList.find((w) => w.id === item.id);
          if (live && !live.ipa) {
            live.ipa = ipa;
            updatedCount += 1;
          }
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, worker));

    if (updatedCount > 0) {
      saveVocab(vocabList);
      renderVocabStatsAndList();
      renderDuePanel();
      showToast(`✨ Đã tự động điền IPA chuẩn cho ${updatedCount} từ!`, 'sage');
    }
    return updatedCount;
  }

  // ==========================================================================
  // 3. HỆ THỐNG SPACED REPETITION (SRS)
  // ==========================================================================
  function createWordEntry({ word, ipa = '', meaning, example = '', exampleVi = '' }) {
    const cleanWord = String(word || '').trim();
    return {
      id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      word: cleanWord,
      ipa: formatIpaValue(ipa),
      meaning: String(meaning || '').trim(),
      example: String(example || '').trim(),
      exampleVi: String(exampleVi || '').trim(),
      reps: 0,
      interval: 0,
      ease: 2.5,
      nextReview: Date.now(),
      createdAt: Date.now(),
    };
  }

  function normalizeStoredItem(raw) {
    return {
      ...raw,
      id: raw.id || `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      word: String(raw.word || '').trim(),
      ipa: formatIpaValue(raw.ipa || ''),
      meaning: String(raw.meaning || '').trim(),
      example: String(raw.example || '').trim(),
      exampleVi: String(raw.exampleVi || '').trim(),
      reps: Number.isFinite(raw.reps) ? raw.reps : 0,
      interval: Number.isFinite(raw.interval) ? raw.interval : 0,
      ease: Number.isFinite(raw.ease) ? raw.ease : 2.5,
      nextReview: Number.isFinite(raw.nextReview) ? raw.nextReview : Date.now(),
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
    };
  }

  function loadVocab() {
    try {
      const raw = localStorage.getItem(STORAGE_VOCAB);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(normalizeStoredItem);
        }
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

  function formatDateDDMM(ts) {
    const d = new Date(ts);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}`;
  }

  function isIpaToken(token) {
    const t = String(token || '').trim();
    return /^\/[^/]+\/$/.test(t) || /^\[[^\]]+\]$/.test(t);
  }

  function extractInlineIpa(wordPart) {
    const match = String(wordPart || '').match(/^(.*?)\s*(\/[^/]+\/|\[[^\]]+\])\s*$/);
    if (match && match[1].trim()) {
      return { word: match[1].trim(), ipa: formatIpaValue(match[2]) };
    }
    return { word: String(wordPart || '').trim(), ipa: '' };
  }

  function splitLineByTermSep(line, termSep = 'auto') {
    const clean = String(line || '').trim();
    if (!clean) return [];

    if (termSep === 'tab') return clean.split(/\t+/).map((p) => p.trim()).filter(Boolean);
    if (termSep === 'pipe') return clean.split(/\s*\|\s*/).map((p) => p.trim()).filter(Boolean);
    if (termSep === 'dash') {
      const spaced = clean.split(/\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean);
      if (spaced.length >= 2) return spaced;
      return clean.split(/\s*[-–—]\s*/).map((p) => p.trim()).filter(Boolean);
    }
    if (termSep === 'colon') return clean.split(/\s*:\s*/).map((p) => p.trim()).filter(Boolean);
    if (termSep === 'equals') return clean.split(/\s*=\s*/).map((p) => p.trim()).filter(Boolean);
    if (termSep === 'semicolon') return clean.split(/\s*;\s*/).map((p) => p.trim()).filter(Boolean);
    if (termSep === 'comma') return clean.split(/\s*,\s*/).map((p) => p.trim()).filter(Boolean);

    if (clean.includes('\t')) return clean.split(/\t+/).map((p) => p.trim()).filter(Boolean);
    if (clean.includes('|')) return clean.split(/\s*\|\s*/).map((p) => p.trim()).filter(Boolean);
    if (/\s+[-–—]\s+/.test(clean)) return clean.split(/\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean);
    if (/\s*[:=]\s*/.test(clean)) {
      const idxColon = clean.indexOf(':');
      const idxEq = clean.indexOf('=');
      const sep = idxColon !== -1 && (idxEq === -1 || idxColon < idxEq) ? ':' : '=';
      const firstIdx = clean.indexOf(sep);
      return [clean.slice(0, firstIdx).trim(), clean.slice(firstIdx + 1).trim()].filter(Boolean);
    }
    if (clean.includes(';')) return clean.split(/\s*;\s*/).map((p) => p.trim()).filter(Boolean);
    if (/\s{2,}/.test(clean)) return clean.split(/\s{2,}/).map((p) => p.trim()).filter(Boolean);
    return [clean];
  }

  function parseQuizletText(rawText, options = {}) {
    const termSep = options.termSep || 'auto';
    const cardSep = options.cardSep || 'newline';
    const text = String(rawText || '').trim();
    if (!text) return [];

    let blocks = [];
    if (cardSep === 'blankline') {
      blocks = text
        .split(/\r?\n\s*\r?\n/)
        .map((b) => b.replace(/\r?\n/g, '\t').trim())
        .filter(Boolean);
    } else if (cardSep === 'semicolon') {
      blocks = text.split(/\s*;\s*/).map((b) => b.trim()).filter(Boolean);
    } else {
      blocks = text.split(/\r?\n/).map((b) => b.trim()).filter(Boolean);
    }

    const parsed = [];
    for (const block of blocks) {
      const parts = splitLineByTermSep(block, termSep);
      if (parts.length < 2) continue;

      const first = extractInlineIpa(parts[0]);
      const word = first.word;
      let ipa = first.ipa;
      let rest = parts.slice(1);

      if (rest.length >= 2 && isIpaToken(rest[0])) {
        ipa = formatIpaValue(rest[0]);
        rest = rest.slice(1);
      }

      const meaning = (rest[0] || '').trim();
      const example = (rest[1] || '').trim();
      const exampleVi = (rest[2] || '').trim();

      if (word && meaning) {
        parsed.push({ word, ipa, meaning, example, exampleVi });
      }
    }
    return parsed;
  }

  function importQuizlet(rawText, options = {}) {
    const skipExisting = options.skipExisting !== undefined ? Boolean(options.skipExisting) : false;
    const autoIpa = Boolean(options.autoIpa);
    const entries = parseQuizletText(rawText, options);
    if (!entries.length) return { added: 0, updated: 0, skipped: 0, createdItems: [] };

    let added = 0;
    let updated = 0;
    let skipped = 0;
    const createdItems = [];
    const needIpaItems = [];

    for (const entry of entries) {
      const existing = vocabList.find(
        (w) => normalizeAnswer(w.word) === normalizeAnswer(entry.word)
      );
      if (existing) {
        if (skipExisting) {
          skipped += 1;
          continue;
        }
        existing.meaning = entry.meaning;
        if (entry.ipa) existing.ipa = formatIpaValue(entry.ipa);
        if (entry.example) existing.example = entry.example;
        if (entry.exampleVi) existing.exampleVi = entry.exampleVi;
        if (autoIpa && !existing.ipa) needIpaItems.push(existing);
        updated += 1;
      } else {
        const newItem = createWordEntry(entry);
        vocabList.unshift(newItem);
        createdItems.push(newItem);
        if (autoIpa && !newItem.ipa) needIpaItems.push(newItem);
        added += 1;
      }
    }

    saveVocab(vocabList);
    renderHud();
    renderDuePanel();
    CozyBridge.emit('vocabChange', SRS.getStats());

    if (autoIpa && needIpaItems.length > 0) {
      backfillMissingIpa(needIpaItems);
    }

    return { added, updated, skipped, createdItems };
  }

  function exportQuizletText() {
    return vocabList
      .map((w) => {
        const cols = [w.word];
        if (w.ipa) cols.push(w.ipa);
        cols.push(w.meaning);
        if (w.example) cols.push(w.example);
        if (w.exampleVi) cols.push(w.exampleVi);
        return cols.join('\t');
      })
      .join('\n');
  }

  function updateWord(wordId, patch = {}) {
    const item = vocabList.find((w) => w.id === wordId);
    if (!item) return null;
    if (patch.word !== undefined && String(patch.word).trim()) item.word = String(patch.word).trim();
    if (patch.ipa !== undefined) item.ipa = formatIpaValue(patch.ipa);
    if (patch.meaning !== undefined && String(patch.meaning).trim()) item.meaning = String(patch.meaning).trim();
    if (patch.example !== undefined) item.example = String(patch.example).trim();
    if (patch.exampleVi !== undefined) item.exampleVi = String(patch.exampleVi).trim();
    saveVocab(vocabList);
    renderHud();
    renderVocabStatsAndList();
    renderDuePanel();
    CozyBridge.emit('vocabChange', SRS.getStats());
    return item;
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
      item.interval = item.interval < 1 ? 1 : Math.max(1, Math.round(item.interval * 1.2));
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
    renderDuePanel();
    CozyBridge.emit('vocabChange', SRS.getStats());
    return item;
  }

  function recordStudyOutcome(isCorrect, item) {
    if (isCorrect) {
      appState.streak = (appState.streak || 0) + 1;
      appState.combo = (appState.combo || 0) + 1;
      appState.levelProgress = Math.min(100, (appState.levelProgress || 0) + 10);
      let bonusCoins = 12;
      if (appState.combo >= 5) {
        appState.combo = 0;
        appState.stars = (appState.stars || 0) + 1;
        bonusCoins += 25;
        showToast('⚡ Combo 5/5! +1 ⭐ & +37 xu thưởng học chăm!', 'sage');
      }
      appState.coins = Math.max(0, (appState.coins || 0) + bonusCoins);
    } else {
      appState.streak = 0;
      appState.combo = 0;
    }
    saveAppState();
    renderHud();
    CozyBridge.emit('vocabAnswered', {
      correct: isCorrect,
      item,
      streak: appState.streak,
      combo: appState.combo,
    });
    CozyBridge.emit('stateChange', CozyBridge.getState());
  }

  function buildClozeHtml(item) {
    if (!item.example) {
      return `Nghĩa: <strong>${escapeHtml(item.meaning)}</strong> — <span class="srs-cloze-blank">_______</span>`;
    }
    const escapedExample = escapeHtml(item.example);
    const wordEsc = escapeRegExp(escapeHtml(item.word));
    const exactRe = new RegExp(`\\b${wordEsc}[a-z]*\\b`, 'i');
    if (exactRe.test(escapedExample)) {
      return escapedExample.replace(exactRe, '<span class="srs-cloze-blank">_______</span>');
    }
    return `${escapedExample} <span class="srs-cloze-blank">_______</span>`;
  }

  function buildHighlightedExampleHtml(item) {
    if (!item.example) return '';
    const escapedExample = escapeHtml(item.example);
    const wordEsc = escapeRegExp(escapeHtml(item.word));
    const re = new RegExp(`(\\b${wordEsc}[a-z]*\\b)`, 'gi');
    if (re.test(escapedExample)) {
      return escapedExample.replace(re, '<strong>$1</strong>');
    }
    return escapedExample;
  }

  function buildDotMask(word, revealCount = 0) {
    let remaining = revealCount;
    let out = '';
    for (const ch of String(word || '')) {
      if (ch === ' ' || ch === '-' || ch === "'") {
        out += ch;
      } else if (remaining > 0) {
        out += ch;
        remaining -= 1;
      } else {
        out += '•';
      }
    }
    return out;
  }

  function countWordLetters(word) {
    return String(word || '').replace(/[\s'-]/g, '').length;
  }

  // ==========================================================================
  // 4. BỘ ĐIỀU KHIỂN GIAO DIỆN ÔN TẬP 3 CHẾ ĐỘ & SỬA THẺ
  // ==========================================================================
  const practiceState = {
    mode: nextRotatedMode(),
    currentItem: null,
    checked: false,
    wasCorrect: false,
    hadMistake: false,
    wrongAttempt: false,
    hintReveal: 0,
    editing: false,
    ratedOnce: false,
  };

  let activeChallenge = null;

  function pickNextWord(excludeId = null, forceDueOnly = null) {
    const useOnlyDue = forceDueOnly !== null ? forceDueOnly : srsPrefs.onlyDue;
    const due = SRS.getDueWords().filter((w) => w.id !== excludeId);
    if (due.length) return due[Math.floor(Math.random() * due.length)];

    if (useOnlyDue) {
      const anyDue = SRS.getDueWords();
      if (anyDue.length) return anyDue[0];
      return null;
    }

    const pool = vocabList.filter((w) => w.id !== excludeId);
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
    return vocabList[0] || null;
  }

  function syncPracticeModePills() {
    const labels = {
      cloze: '1. Điền ví dụ',
      meaning: '2. Gõ từ nghĩa',
      dictation: '3. Nghe chép tả',
    };
    document.querySelectorAll('#tabPractice .mode-pill').forEach((btn) => {
      const m = btn.dataset.mode;
      if (labels[m]) btn.textContent = labels[m];
      btn.classList.toggle('active', m === practiceState.mode);
    });
  }

  function syncChallengeModePills() {
    if (!activeChallenge) return;
    const labels = {
      cloze: '1. Điền ví dụ',
      meaning: '2. Gõ từ nghĩa',
      dictation: '3. Nghe chép tả',
    };
    document.querySelectorAll('#challengeModePills .mode-pill').forEach((btn) => {
      const m = btn.dataset.cmode;
      if (labels[m]) btn.textContent = labels[m];
      btn.classList.toggle('active', m === activeChallenge.mode);
    });
  }

  function renderStudyWidget(container, ctxState, opts = {}) {
    if (!container) return;
    const item = ctxState.currentItem;

    if (!item) {
      const isDueEmpty = vocabList.length > 0 && srsPrefs.onlyDue;
      container.innerHTML = `
        <div class="srs-study-card">
          <div class="prompt-main" style="font-size:17px;font-weight:800;color:#1b4332;">
            ${isDueEmpty ? '🎉 Bạn đã ôn hết từ đến hạn hôm nay!' : 'Kho từ vựng đang trống'}
          </div>
          <div class="prompt-hint" style="margin-top:6px;">
            ${
              isDueEmpty
                ? 'Bạn có thể tắt công tắc "Chỉ dùng từ đến hạn hôm nay" bên dưới để luyện thêm toàn bộ bài tủ.'
                : 'Hãy chuyển sang tab "Nhập Quizlet" hoặc "Danh sách từ" để thêm từ vựng nhé.'
            }
          </div>
          ${
            isDueEmpty
              ? `<div style="margin-top:12px;">
                  <button class="srs-quick-review-btn" data-action="disableOnlyDue" type="button">Ôn tất cả bài tủ</button>
                 </div>`
              : ''
          }
        </div>
      `;
      container.querySelector('[data-action="disableOnlyDue"]')?.addEventListener('click', () => {
        SRS.setOnlyDue(false);
        startPracticeCard();
      });
      return;
    }

    const modeMeta = {
      cloze: { icon: '📝', label: '1. Điền Từ Vào Câu Ví Dụ' },
      meaning: { icon: '💡', label: '2. Gõ Từ Từ Nghĩa' },
      dictation: { icon: '🎧', label: '3. Nghe Chép Tả' },
    };
    const meta = modeMeta[ctxState.mode] || modeMeta.cloze;
    const totalLetters = countWordLetters(item.word);
    const dotMask = buildDotMask(item.word, ctxState.hintReveal);

    let promptInnerHtml = '';
    if (ctxState.mode === 'cloze') {
      promptInnerHtml = `
        <div class="srs-cloze-en">${buildClozeHtml(item)}</div>
        ${item.exampleVi ? `<div class="srs-cloze-vi">${escapeHtml(item.exampleVi)}</div>` : ''}
        <div class="srs-meta-hint">
          <span>Nghĩa: <strong>${escapeHtml(item.meaning)}</strong></span>
          ${item.ipa ? `<span class="srs-ipa-chip">${escapeHtml(item.ipa)}</span>` : ''}
        </div>
      `;
    } else if (ctxState.mode === 'meaning') {
      promptInnerHtml = `
        <div class="srs-meaning-main">${escapeHtml(item.meaning)}</div>
        <div class="srs-meta-hint">
          ${item.ipa ? `<span class="srs-ipa-chip">${escapeHtml(item.ipa)}</span>` : ''}
          <span>Gõ từ tiếng Anh tương ứng (${totalLetters} chữ cái)</span>
        </div>
      `;
    } else {
      promptInnerHtml = `
        <div class="srs-dictation-row">
          <button class="srs-audio-btn" data-action="speakNormal" type="button">🔊 Nghe (M)</button>
          <button class="srs-audio-btn is-slow" data-action="speakSlow" type="button">🐢 Chậm 0.7x</button>
        </div>
        <div class="srs-dot-pattern">
          <span>${escapeHtml(dotMask)}</span>
          <span class="srs-dot-count">(${totalLetters} chữ cái)</span>
        </div>
      `;
    }

    const orangeHintHtml =
      ctxState.hintReveal > 0 && !ctxState.checked
        ? `
          <div class="srs-hint-orange">
            <span class="srs-hint-orange-label">Gợi ý:</span>
            <span>${escapeHtml(dotMask)}</span>
          </div>
        `
        : '';

    const editDrawerHtml = ctxState.editing
      ? `
        <div class="srs-edit-drawer">
          <div class="srs-edit-title">
            <span>✎ Sửa nhanh thẻ từ vựng</span>
            <button class="srs-mini-btn" data-action="cancelEdit" type="button">Đóng</button>
          </div>
          <div class="srs-edit-grid">
            <div>
              <label class="srs-field-label">Từ tiếng Anh</label>
              <input class="srs-edit-input" data-edit="word" value="${escapeHtml(item.word)}" />
            </div>
            <div>
              <label class="srs-field-label">Phiên âm IPA</label>
              <div class="srs-edit-ipa-row">
                <input class="srs-edit-input" data-edit="ipa" value="${escapeHtml(item.ipa || '')}" placeholder="/.../" />
                <button class="srs-mini-btn" data-action="fetchEditIpa" type="button" title="Tra IPA tự động">✨</button>
              </div>
            </div>
            <div class="srs-edit-full">
              <label class="srs-field-label">Nghĩa tiếng Việt</label>
              <input class="srs-edit-input" data-edit="meaning" value="${escapeHtml(item.meaning)}" />
            </div>
            <div class="srs-edit-full">
              <label class="srs-field-label">Câu ví dụ (EN)</label>
              <input class="srs-edit-input" data-edit="example" value="${escapeHtml(item.example || '')}" />
            </div>
            <div class="srs-edit-full">
              <label class="srs-field-label">Dịch câu ví dụ (VI)</label>
              <input class="srs-edit-input" data-edit="exampleVi" value="${escapeHtml(item.exampleVi || '')}" />
            </div>
          </div>
          <div class="srs-edit-actions">
            <button class="srs-mini-btn" data-action="cancelEdit" type="button">Hủy</button>
            <button class="srs-quick-review-btn" data-action="saveEdit" type="button">Lưu thẻ</button>
          </div>
        </div>
      `
      : '';

    const wrongBannerHtml =
      ctxState.wrongAttempt && !ctxState.checked
        ? `
          <div class="srs-wrong-banner">
            <span>Chưa chính xác — đã đọc lại phát âm, hãy thử lại hoặc nhấn <strong>Shift</strong> để mở chữ gợi ý!</span>
            <button class="srs-reveal-link" data-action="revealAnswer" type="button">Xem đáp án</button>
          </div>
        `
        : '';

    const srsLevelNum = Math.max(0, item.reps || 0);
    const nextDateStr = formatDateDDMM(item.nextReview || Date.now());
    const highlightedEx = buildHighlightedExampleHtml(item);

    const correctBoxHtml = ctxState.checked
      ? `
        <div class="srs-correct-box">
          <div class="srs-correct-head">
            <span class="srs-correct-word">${ctxState.wasCorrect ? '✅' : '📖'} ${escapeHtml(item.word)}</span>
            ${item.ipa ? `<span class="srs-ipa-chip">${escapeHtml(item.ipa)}</span>` : ''}
            <span class="srs-correct-meaning">— ${escapeHtml(item.meaning)}</span>
          </div>
          ${highlightedEx ? `<div class="srs-correct-ex">${highlightedEx}</div>` : ''}
          ${item.exampleVi ? `<div class="srs-correct-ex-vi">${escapeHtml(item.exampleVi)}</div>` : ''}
          <div class="srs-correct-foot">
            <span class="srs-level-pill">SRS Cấp ${srsLevelNum} • Ôn lại ngày ${nextDateStr}</span>
            <button class="srs-quick-review-btn" data-action="continueNext" type="button">
              ${opts.isChallenge ? (ctxState.wasCorrect ? 'Tiếp tục / Nhận thưởng (Enter)' : 'Thử từ khác (Enter)') : 'Thẻ tiếp theo (Enter)'}
            </button>
          </div>
        </div>
      `
      : '';

    const answerInputHtml = !ctxState.checked
      ? `
        <div class="srs-answer-row">
          <input
            type="text"
            class="srs-answer-input ${ctxState.wrongAttempt ? 'is-wrong' : ''}"
            data-role="answerInput"
            placeholder="Gõ từ tiếng Anh rồi nhấn Enter..."
            autocomplete="off"
            spellcheck="false"
            value="${escapeHtml(ctxState.draftValue || '')}"
          />
          <button class="srs-mini-btn" data-action="hintLetter" type="button" title="Lộ 1 chữ (Shift)">Gợi ý (Shift)</button>
          <button class="srs-quick-review-btn" data-action="check" type="button">Gửi</button>
        </div>
        ${wrongBannerHtml}
      `
      : !opts.isChallenge
        ? `
          <div class="srs-rate-row" style="margin-top:10px;">
            <button class="rate-btn" data-q="1" type="button"><span>1 · Quên</span><span class="rate-sub">10 phút</span></button>
            <button class="rate-btn" data-q="2" type="button"><span>2 · Khó</span><span class="rate-sub">Sớm ôn</span></button>
            <button class="rate-btn" data-q="3" type="button"><span>3 · Tốt</span><span class="rate-sub">Đúng lịch</span></button>
            <button class="rate-btn" data-q="4" type="button"><span>4 · Dễ</span><span class="rate-sub">Cách xa</span></button>
          </div>
        `
        : '';

    container.innerHTML = `
      <div class="srs-study-card">
        <div class="srs-study-top">
          <span class="srs-mode-badge">${meta.icon} ${meta.label}</span>
          <div class="srs-top-actions">
            <button class="srs-mini-btn" data-action="speakNormal" type="button" title="Nghe phát âm (M)">🔊 Nghe (M)</button>
            <button class="srs-mini-btn" data-action="toggleEdit" type="button" title="Sửa thẻ hiện tại">✎ Sửa thẻ</button>
          </div>
        </div>
        ${editDrawerHtml}
        <div class="srs-prompt-box">
          ${promptInnerHtml}
          ${orangeHintHtml}
        </div>
        ${answerInputHtml}
        ${correctBoxHtml}
        <div class="srs-shortcut-bar">
          <span><kbd>Shift</kbd> Lộ chữ gợi ý</span>
          <span><kbd>M</kbd> Phát âm lại</span>
          <span><kbd>Enter</kbd> Gửi / Tiếp tục</span>
          <span><kbd>Esc</kbd> Đóng</span>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-action="speakNormal"]').forEach((btn) => {
      btn.addEventListener('click', () => speak(item.word, 0.94));
    });
    container.querySelectorAll('[data-action="speakSlow"]').forEach((btn) => {
      btn.addEventListener('click', () => speak(item.word, 0.7));
    });

    container.querySelector('[data-action="toggleEdit"]')?.addEventListener('click', () => {
      ctxState.editing = !ctxState.editing;
      renderStudyWidget(container, ctxState, opts);
    });
    container.querySelectorAll('[data-action="cancelEdit"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ctxState.editing = false;
        renderStudyWidget(container, ctxState, opts);
      });
    });
    container.querySelector('[data-action="fetchEditIpa"]')?.addEventListener('click', async () => {
      const wInput = container.querySelector('[data-edit="word"]');
      const ipaInput = container.querySelector('[data-edit="ipa"]');
      const targetWord = wInput ? wInput.value.trim() : item.word;
      if (!targetWord || !ipaInput) return;
      ipaInput.placeholder = 'Đang tra...';
      const ipa = await fetchIpaForWord(targetWord);
      if (ipa) {
        ipaInput.value = ipa;
        showToast(`Đã tìm thấy IPA: ${ipa}`, 'sage');
      } else {
        ipaInput.placeholder = '/.../';
        showToast('Không tìm thấy IPA tự động cho từ này.', 'peach');
      }
    });
    container.querySelector('[data-action="saveEdit"]')?.addEventListener('click', () => {
      const patch = {
        word: container.querySelector('[data-edit="word"]')?.value || item.word,
        ipa: container.querySelector('[data-edit="ipa"]')?.value || '',
        meaning: container.querySelector('[data-edit="meaning"]')?.value || item.meaning,
        example: container.querySelector('[data-edit="example"]')?.value || '',
        exampleVi: container.querySelector('[data-edit="exampleVi"]')?.value || '',
      };
      updateWord(item.id, patch);
      ctxState.editing = false;
      showToast(`Đã cập nhật thẻ "${patch.word}"`, 'sage');
      renderStudyWidget(container, ctxState, opts);
    });

    const revealNextLetter = () => {
      if (ctxState.checked) return;
      const maxReveal = countWordLetters(item.word);
      ctxState.hintReveal = Math.min(maxReveal, (ctxState.hintReveal || 0) + 1);
      const inp = container.querySelector('[data-role="answerInput"]');
      if (inp) ctxState.draftValue = inp.value;
      renderStudyWidget(container, ctxState, opts);
    };
    ctxState.revealNextLetter = revealNextLetter;

    container.querySelector('[data-action="hintLetter"]')?.addEventListener('click', revealNextLetter);

    const inputEl = container.querySelector('[data-role="answerInput"]');
    const checkBtn = container.querySelector('[data-action="check"]');

    const runCheck = () => {
      if (!inputEl) return;
      const typed = normalizeAnswer(inputEl.value);
      if (!typed) {
        inputEl.focus();
        return;
      }
      ctxState.draftValue = inputEl.value;
      const isOk = typed === normalizeAnswer(item.word);

      if (isOk) {
        ctxState.checked = true;
        ctxState.wasCorrect = true;
        ctxState.wrongAttempt = false;
        ctxState.draftValue = '';
        speak(item.word, 0.94);

        if (!ctxState.ratedOnce) {
          const quality = ctxState.hadMistake || ctxState.hintReveal > 0 ? 2 : 3;
          applyRating(item.id, quality);
          recordStudyOutcome(true, item);
          ctxState.ratedOnce = true;
        }
        if (opts.onChecked) opts.onChecked(true, item);
        renderStudyWidget(container, ctxState, opts);
      } else {
        ctxState.wrongAttempt = true;
        ctxState.hadMistake = true;
        speak(item.word, 0.9);
        renderStudyWidget(container, ctxState, opts);
      }
    };

    if (checkBtn) checkBtn.addEventListener('click', runCheck);

    container.querySelector('[data-action="revealAnswer"]')?.addEventListener('click', () => {
      ctxState.checked = true;
      ctxState.wasCorrect = false;
      ctxState.wrongAttempt = false;
      ctxState.draftValue = '';
      speak(item.word, 0.9);
      if (!ctxState.ratedOnce) {
        applyRating(item.id, 1);
        recordStudyOutcome(false, item);
        ctxState.ratedOnce = true;
      }
      if (opts.onChecked) opts.onChecked(false, item);
      renderStudyWidget(container, ctxState, opts);
    });

    if (inputEl && !ctxState.editing) {
      inputEl.focus();
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
      inputEl.addEventListener('input', () => {
        ctxState.draftValue = inputEl.value;
      });
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          runCheck();
        }
      });
    }

    container.querySelector('[data-action="continueNext"]')?.addEventListener('click', () => {
      if (opts.isChallenge) {
        if (ctxState.wasCorrect) opts.onChallengeNext?.();
        else opts.onChallengeRetry?.();
      } else {
        opts.onRated?.(3);
      }
    });

    container.querySelectorAll('.rate-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Number(btn.dataset.q);
        applyRating(item.id, q);
        opts.onRated?.(q);
      });
    });

    if (
      !ctxState.checked &&
      !ctxState.editing &&
      ctxState.mode === 'dictation' &&
      ctxState.hintReveal === 0 &&
      !ctxState.wrongAttempt &&
      !ctxState.autoSpokenForId
    ) {
      ctxState.autoSpokenForId = item.id;
      speak(item.word, 0.94);
    }
  }

  function startPracticeCard(excludeId = null, forcedMode = null) {
    practiceState.mode = forcedMode || nextRotatedMode();
    practiceState.currentItem = pickNextWord(excludeId);
    practiceState.checked = false;
    practiceState.wasCorrect = false;
    practiceState.hadMistake = false;
    practiceState.wrongAttempt = false;
    practiceState.hintReveal = 0;
    practiceState.editing = false;
    practiceState.ratedOnce = false;
    practiceState.draftValue = '';
    practiceState.autoSpokenForId = null;

    syncPracticeModePills();
    renderDuePanel();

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
  // 5. BẢNG "ÔN TỪ ĐẾN HẠN (SRS)" + GIAO DIỆN DÁN TỪ VỰNG KIỂU QUIZLET
  // ==========================================================================
  function ensureDuePanelHost() {
    const tabPractice = document.getElementById('tabPractice');
    if (!tabPractice) return null;
    let panel = document.getElementById('srsDuePanel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'srsDuePanel';
      panel.className = 'srs-due-panel';
      tabPractice.appendChild(panel);
    }
    return panel;
  }

  function renderDuePanel() {
    const panel = ensureDuePanelHost();
    if (!panel) return;

    const dueWords = SRS.getDueWords();
    const totalWords = vocabList.length;
    const activeSrsCount = vocabList.filter((w) => (w.reps || 0) > 0).length;

    const listHtml = dueWords.length
      ? dueWords
          .slice(0, 30)
          .map(
            (w) => `
            <div class="srs-due-row" data-id="${w.id}">
              <div class="srs-due-row-main">
                <span class="srs-due-row-word">${escapeHtml(w.word)}</span>
                ${w.ipa ? `<span class="srs-due-row-ipa">${escapeHtml(w.ipa)}</span>` : ''}
                <span class="srs-due-row-meaning">— ${escapeHtml(w.meaning)}</span>
              </div>
              <div class="srs-due-row-actions">
                <span class="mini-pill due">Cấp ${w.reps || 0}</span>
                <button class="srs-mini-btn" data-due-act="speak" type="button" title="Nghe">🔊</button>
                <button class="srs-mini-btn" data-due-act="study" type="button" title="Ôn ngay từ này">Ôn</button>
              </div>
            </div>
          `
          )
          .join('')
      : `<div class="srs-due-empty">✨ Không còn từ nào đến hạn hôm nay. Bạn đã hoàn thành xuất sắc!</div>`;

    panel.innerHTML = `
      <div class="srs-due-header">
        <h4 class="srs-due-title">🗓️ Ôn Từ Đến Hạn (SRS)</h4>
        <button class="srs-quick-review-btn" id="btnSrsQuickReview" type="button">⚡ Ôn nhanh (${dueWords.length > 0 ? Math.min(5, dueWords.length) : Math.min(5, totalWords)} từ)</button>
      </div>
      <div class="srs-due-stats">
        <div class="srs-stat-tile ${dueWords.length > 0 ? 'is-due' : ''}">
          <div class="srs-stat-num">${dueWords.length}</div>
          <div class="srs-stat-label">Đến hạn hôm nay</div>
        </div>
        <div class="srs-stat-tile">
          <div class="srs-stat-num">${totalWords}</div>
          <div class="srs-stat-label">Tất cả bài tủ</div>
        </div>
        <div class="srs-stat-tile">
          <div class="srs-stat-num">${activeSrsCount}</div>
          <div class="srs-stat-label">Đang theo SRS</div>
        </div>
      </div>
      <div class="srs-due-toolbar">
        <label class="srs-switch-label">
          <input type="checkbox" class="srs-switch" id="chkSrsOnlyDue" ${srsPrefs.onlyDue ? 'checked' : ''} />
          <span>Chỉ dùng từ đến hạn hôm nay</span>
        </label>
        <span style="font-size:12px;color:#5a7768;">Xoay vòng tự động 3 chế độ</span>
      </div>
      <div class="srs-due-list">${listHtml}</div>
    `;

    panel.querySelector('#chkSrsOnlyDue')?.addEventListener('change', (e) => {
      SRS.setOnlyDue(e.target.checked);
      startPracticeCard();
    });

    panel.querySelector('#btnSrsQuickReview')?.addEventListener('click', () => {
      const count = dueWords.length > 0 ? Math.min(5, dueWords.length) : Math.min(5, vocabList.length);
      if (count <= 0) {
        showToast('Kho từ đang trống, hãy thêm từ trước nhé!', 'peach');
        return;
      }
      closeVocabModal();
      openQuickChallenge({
        title: dueWords.length > 0 ? `Ôn nhanh ${count} từ đến hạn (SRS)` : `Ôn nhanh ${count} từ vựng`,
        count,
        forceDueOnly: dueWords.length > 0,
        onSuccess: () => {
          showToast(`Hoàn thành phiên ôn nhanh ${count} từ!`, 'sage');
        },
      });
    });

    panel.querySelectorAll('.srs-due-row').forEach((row) => {
      const id = row.dataset.id;
      const item = vocabList.find((w) => w.id === id);
      if (!item) return;
      row.querySelector('[data-due-act="speak"]')?.addEventListener('click', () => speak(item.word, 0.94));
      row.querySelector('[data-due-act="study"]')?.addEventListener('click', () => {
        practiceState.mode = nextRotatedMode();
        practiceState.currentItem = item;
        practiceState.checked = false;
        practiceState.wasCorrect = false;
        practiceState.hadMistake = false;
        practiceState.wrongAttempt = false;
        practiceState.hintReveal = 0;
        practiceState.editing = false;
        practiceState.ratedOnce = false;
        practiceState.draftValue = '';
        practiceState.autoSpokenForId = null;
        syncPracticeModePills();
        renderStudyWidget(document.getElementById('practiceStudyBox'), practiceState, {
          isChallenge: false,
          onRated: () => {
            renderVocabStatsAndList();
            startPracticeCard(practiceState.currentItem?.id);
          },
        });
      });
    });
  }

  function buildUpgradedImportUI() {
    const tabImport = document.getElementById('tabImport');
    if (!tabImport) return;

    const placeholderText = [
      'Ví dụ dán trực tiếp:',
      'mitigate\t\tgiảm nhẹ, làm dịu bớt',
      'ubiquitous - /juːˈbɪk.wɪ.təs/ - phổ biến khắp nơi',
      'curb the menace | kiềm chế mối đe dọa | Governments must curb the menace.',
    ].join('\n');

    tabImport.innerHTML = `
      <div class="srs-import-card">
        <div class="srs-import-head">
          <h3 class="srs-import-title">📥 Dán danh sách từ vựng (kiểu Quizlet / Excel / Google Sheets)</h3>
          <button id="btnExportQuizlet" class="srs-btn-export-mini" type="button">📋 Xuất Quizlet</button>
        </div>
        <p class="srs-import-sub">
          Hỗ trợ copy thẳng từ <strong>Quizlet, Excel, Google Sheets</strong> hoặc gõ nhanh dạng:
          <code>từ - nghĩa</code>, <code>từ - /IPA/ - nghĩa</code>, hoặc <code>từ | nghĩa | ví dụ</code> (mỗi dòng 1 từ).
        </p>
        <textarea id="quizletInput" class="srs-import-textarea" placeholder="${escapeHtml(placeholderText)}" spellcheck="false"></textarea>
        <div class="srs-import-grid">
          <div>
            <label class="srs-field-label" for="importTermSep">Ngăn cách Từ ↔ Nghĩa</label>
            <select id="importTermSep" class="srs-select">
              <option value="auto" selected>✨ Tự động (Tab, |, -, :, =)</option>
              <option value="tab">Tab (Quizlet / Excel / Sheets)</option>
              <option value="pipe">Dấu gạch đứng ( | )</option>
              <option value="dash">Dấu gạch ngang ( - )</option>
              <option value="colon">Dấu hai chấm ( : )</option>
              <option value="equals">Dấu bằng ( = )</option>
              <option value="semicolon">Dấu chấm phẩy ( ; )</option>
              <option value="comma">Dấu phẩy ( , )</option>
            </select>
          </div>
          <div>
            <label class="srs-field-label" for="importCardSep">Ngăn cách giữa các thẻ</label>
            <select id="importCardSep" class="srs-select">
              <option value="newline" selected>Xuống dòng (Enter)</option>
              <option value="blankline">Dòng trống (2 lần Enter)</option>
              <option value="semicolon">Dấu chấm phẩy ( ; )</option>
            </select>
          </div>
        </div>
        <div class="srs-check-group">
          <label class="srs-check-item">
            <input type="checkbox" id="importSkipExisting" checked />
            <span>Tự động bỏ qua các từ đã tồn tại trong bộ này</span>
          </label>
          <label class="srs-check-item is-ipa">
            <input type="checkbox" id="importAutoIpa" checked />
            <span>✨ Tự động tra &amp; điền phiên âm IPA chuẩn từ điển cho từ chưa có IPA</span>
          </label>
        </div>
        <div id="importPreview" class="srs-preview-box">
          Chưa nhận diện được thẻ nào — hãy dán ít nhất 1 dòng theo dạng từ [Tab hoặc -] nghĩa.
        </div>
        <div class="srs-import-actions">
          <button id="btnRunImport" class="srs-btn-import-main" type="button" disabled>📥 Nhập 0 thẻ</button>
          <button id="btnClearImport" class="srs-btn-import-clear" type="button">🧹 Xóa ô nhập</button>
        </div>
      </div>
    `;
  }

  function updateImportPreview() {
    const qInput = document.getElementById('quizletInput');
    const qPreview = document.getElementById('importPreview');
    const btnImport = document.getElementById('btnRunImport');
    if (!qInput || !qPreview || !btnImport) return;

    const termSep = document.getElementById('importTermSep')?.value || 'auto';
    const cardSep = document.getElementById('importCardSep')?.value || 'newline';
    const skipExisting = document.getElementById('importSkipExisting')?.checked ?? true;
    const autoIpa = document.getElementById('importAutoIpa')?.checked ?? true;

    const parsed = parseQuizletText(qInput.value, { termSep, cardSep });
    if (!parsed.length) {
      qPreview.className = 'srs-preview-box';
      qPreview.textContent = 'Chưa nhận diện được thẻ nào — hãy dán ít nhất 1 dòng theo dạng từ [Tab hoặc -] nghĩa.';
      btnImport.disabled = true;
      btnImport.textContent = '📥 Nhập 0 thẻ';
      return;
    }

    const existingSet = new Set(vocabList.map((w) => normalizeAnswer(w.word)));
    let newCount = 0;
    let dupCount = 0;
    let missingIpaCount = 0;

    for (const entry of parsed) {
      const isDup = existingSet.has(normalizeAnswer(entry.word));
      if (isDup) {
        dupCount += 1;
        if (!skipExisting && !entry.ipa) missingIpaCount += 1;
      } else {
        newCount += 1;
        if (!entry.ipa) missingIpaCount += 1;
      }
    }

    const effectiveCount = skipExisting ? newCount : parsed.length;
    qPreview.className = 'srs-preview-box has-cards';

    const parts = [`Nhận diện được ${parsed.length} thẻ hợp lệ`];
    if (dupCount > 0) parts.push(skipExisting ? `bỏ qua ${dupCount} từ trùng` : `cập nhật ${dupCount} từ đã có`);
    if (autoIpa && missingIpaCount > 0) parts.push(`tự tra IPA cho ~${missingIpaCount} từ`);
    qPreview.textContent = parts.join(' · ');

    btnImport.disabled = effectiveCount === 0;
    btnImport.textContent = `📥 Nhập ${effectiveCount} thẻ`;
  }

  // ==========================================================================
  // 6. DANH SÁCH TỪ & KHO TỪ VỰNG MODAL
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
        normalizeAnswer(item.meaning).includes(query) ||
        normalizeAnswer(item.ipa || '').includes(query);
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
        const badgeText = isDue ? 'Cần ôn' : `Cấp ${item.reps || 0} · ${formatDateDDMM(item.nextReview)}`;
        return `
          <div class="vocab-item" data-id="${item.id}">
            <div class="vocab-item-main">
              <div class="vocab-word-line">
                <span class="vocab-word">${escapeHtml(item.word)}</span>
                ${item.ipa ? `<span class="srs-ipa-chip" style="margin-left:6px;">${escapeHtml(item.ipa)}</span>` : ''}
                <span class="vocab-meaning">— ${escapeHtml(item.meaning)}</span>
              </div>
              ${item.example ? `<p class="vocab-example">${escapeHtml(item.example)}</p>` : ''}
              ${item.exampleVi ? `<p class="vocab-example" style="opacity:0.78;margin-top:2px;">${escapeHtml(item.exampleVi)}</p>` : ''}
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

      row.querySelector('[data-act="speak"]')?.addEventListener('click', () => speak(item.word, 0.94));
      row.querySelector('[data-act="delete"]')?.addEventListener('click', () => {
        vocabList = vocabList.filter((w) => w.id !== id);
        saveVocab(vocabList);
        renderHud();
        renderVocabStatsAndList();
        renderDuePanel();
        CozyBridge.emit('vocabChange', SRS.getStats());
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
    renderDuePanel();
    if (defaultTab === 'practice') startPracticeCard();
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
    if (tabName === 'import') updateImportPreview();
  }

  // ==========================================================================
  // 7. THỬ THÁCH NHANH (GIẢI TỪ VỰNG KHI THAO TÁC / THI LÊN CẤP)
  // ==========================================================================
  function openQuickChallenge(options = {}) {
    const modal = document.getElementById('challengeModal');
    const titleEl = document.getElementById('challengeTitle');
    const progressEl = document.getElementById('challengeProgress');
    const box = document.getElementById('challengeStudyBox');
    if (!modal || !box) return;

    const total = Math.max(1, options.count || 1);
    const mode = options.mode || nextRotatedMode();
    const forceDueOnly = options.forceDueOnly !== undefined ? options.forceDueOnly : null;

    activeChallenge = {
      title: options.title || 'Giải từ vựng nhận thưởng',
      total,
      solved: 0,
      mode,
      forceDueOnly,
      currentItem: pickNextWord(null, forceDueOnly) || pickNextWord(null, false),
      checked: false,
      wasCorrect: false,
      hadMistake: false,
      wrongAttempt: false,
      hintReveal: 0,
      editing: false,
      ratedOnce: false,
      draftValue: '',
      autoSpokenForId: null,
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
        onChallengeNext: () => {
          if (!activeChallenge) return;
          activeChallenge.solved += 1;
          if (activeChallenge.solved >= activeChallenge.total) {
            const cb = activeChallenge.onSuccess;
            closeChallengeModal(false);
            if (cb) cb();
          } else {
            activeChallenge.mode = nextRotatedMode();
            activeChallenge.currentItem =
              pickNextWord(activeChallenge.currentItem?.id, activeChallenge.forceDueOnly) ||
              pickNextWord(activeChallenge.currentItem?.id, false);
            activeChallenge.checked = false;
            activeChallenge.wasCorrect = false;
            activeChallenge.hadMistake = false;
            activeChallenge.wrongAttempt = false;
            activeChallenge.hintReveal = 0;
            activeChallenge.editing = false;
            activeChallenge.ratedOnce = false;
            activeChallenge.draftValue = '';
            activeChallenge.autoSpokenForId = null;
            syncChallengeModePills();
            drawStep();
          }
        },
        onChallengeRetry: () => {
          if (!activeChallenge) return;
          activeChallenge.mode = nextRotatedMode();
          activeChallenge.currentItem =
            pickNextWord(activeChallenge.currentItem?.id, activeChallenge.forceDueOnly) ||
            pickNextWord(activeChallenge.currentItem?.id, false);
          activeChallenge.checked = false;
          activeChallenge.wasCorrect = false;
          activeChallenge.hadMistake = false;
          activeChallenge.wrongAttempt = false;
          activeChallenge.hintReveal = 0;
          activeChallenge.editing = false;
          activeChallenge.ratedOnce = false;
          activeChallenge.draftValue = '';
          activeChallenge.autoSpokenForId = null;
          syncChallengeModePills();
          drawStep();
        },
      });
    };

    activeChallenge.drawStep = drawStep;
    drawStep();
  }

  function closeChallengeModal(triggerCancel = true) {
    const modal = document.getElementById('challengeModal');
    if (modal) modal.hidden = true;
    const cancelCb = triggerCancel ? activeChallenge?.onCancel : null;
    activeChallenge = null;
    if (cancelCb) cancelCb();
  }

  // ==========================================================================
  // 8. VÔ HIỆU HÓA HOÀN TOÀN OFFLINE EARNINGS (STUB AN TOÀN)
  // ==========================================================================
  function purgeOfflineEarningsArtifacts() {
    try {
      localStorage.removeItem('lastOnlineTime');
    } catch {
      /* Bỏ qua */
    }
    const idleModal = document.getElementById('idleModal');
    if (idleModal) {
      idleModal.hidden = true;
      idleModal.remove();
    }
  }

  const IdleEarnings = {
    enabled: false,
    MAX_OFFLINE_MS: 0,
    saveLastOnlineTime() {},
    check() {
      purgeOfflineEarningsArtifacts();
      return null;
    },
    simulateOffline() {
      return null;
    },
  };

  // ==========================================================================
  // 9. GẮN SỰ KIỆN GIAO DIỆN & PHÍM TẮT TỐC ĐỘ CAO
  // ==========================================================================
  function getActiveStudyContext() {
    if (!document.getElementById('challengeModal')?.hidden && activeChallenge) {
      return { ctx: activeChallenge, boxSelector: '#challengeStudyBox', isChallenge: true };
    }
    const tabPracticeActive = document.getElementById('tabPractice')?.classList.contains('active');
    if (!document.getElementById('vocabModal')?.hidden && tabPracticeActive && practiceState.currentItem) {
      return { ctx: practiceState, boxSelector: '#practiceStudyBox', isChallenge: false };
    }
    return null;
  }

  function bindEvents() {
    injectUpgradedStyles();
    purgeOfflineEarningsArtifacts();
    buildUpgradedImportUI();

    document.getElementById('btnOpenVocab')?.addEventListener('click', () => openVocabModal('practice'));
    document.getElementById('btnCloseVocab')?.addEventListener('click', closeVocabModal);
    document.getElementById('btnCloseChallenge')?.addEventListener('click', () => closeChallengeModal(true));

    document.querySelectorAll('#vocabModal .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchVocabTab(btn.dataset.tab));
    });

    document.querySelectorAll('#tabPractice .mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        startPracticeCard(null, btn.dataset.mode);
      });
    });

    document.querySelectorAll('#challengeModePills .mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!activeChallenge) return;
        activeChallenge.mode = btn.dataset.cmode;
        activeChallenge.checked = false;
        activeChallenge.wrongAttempt = false;
        activeChallenge.hintReveal = 0;
        activeChallenge.autoSpokenForId = null;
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

      const res = importQuizlet(`${word}\t${meaning}\t${example}`, {
        termSep: 'tab',
        cardSep: 'newline',
        skipExisting: false,
        autoIpa: true,
      });
      wEl.value = '';
      mEl.value = '';
      exEl.value = '';
      renderVocabStatsAndList();
      showToast(res.added ? `Đã thêm "${word}" vào kho!` : `Đã cập nhật "${word}"`, 'sage');
    });

    const qInput = document.getElementById('quizletInput');
    qInput?.addEventListener('input', updateImportPreview);
    document.getElementById('importTermSep')?.addEventListener('change', updateImportPreview);
    document.getElementById('importCardSep')?.addEventListener('change', updateImportPreview);
    document.getElementById('importSkipExisting')?.addEventListener('change', updateImportPreview);
    document.getElementById('importAutoIpa')?.addEventListener('change', updateImportPreview);

    document.getElementById('btnClearImport')?.addEventListener('click', () => {
      if (!qInput) return;
      qInput.value = '';
      updateImportPreview();
      qInput.focus();
    });

    document.getElementById('btnRunImport')?.addEventListener('click', () => {
      if (!qInput) return;
      const termSep = document.getElementById('importTermSep')?.value || 'auto';
      const cardSep = document.getElementById('importCardSep')?.value || 'newline';
      const skipExisting = document.getElementById('importSkipExisting')?.checked ?? true;
      const autoIpa = document.getElementById('importAutoIpa')?.checked ?? true;

      const { added, updated, skipped } = importQuizlet(qInput.value, {
        termSep,
        cardSep,
        skipExisting,
        autoIpa,
      });

      if (added + updated === 0) {
        showToast(
          skipped > 0
            ? `Tất cả ${skipped} từ đều đã tồn tại trong bộ này.`
            : 'Hãy dán ít nhất 1 dòng theo dạng từ [Tab hoặc -] nghĩa.',
          'peach'
        );
        return;
      }

      qInput.value = '';
      updateImportPreview();
      renderVocabStatsAndList();
      renderDuePanel();

      const msgParts = [];
      if (added) msgParts.push(`thêm ${added} thẻ mới`);
      if (updated) msgParts.push(`cập nhật ${updated} thẻ`);
      if (skipped) msgParts.push(`bỏ qua ${skipped} từ trùng`);
      showToast(`Đã ${msgParts.join(', ')}!`, 'sage');
      switchVocabTab('list');
    });

    document.getElementById('btnExportQuizlet')?.addEventListener('click', async () => {
      const text = exportQuizletText();
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Đã sao chép ${vocabList.length} thẻ định dạng Quizlet!`, 'sage');
      } catch {
        if (qInput) {
          qInput.value = text;
          updateImportPreview();
        }
        showToast('Đã đổ dữ liệu ra khung nhập để bạn tự sao chép.');
      }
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

    document.getElementById('btnCollect')?.addEventListener('click', () => CozyBridge.emit('collect'));
    document.getElementById('btnUpgrade')?.addEventListener('click', () => CozyBridge.emit('upgrade'));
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
        const active = getActiveStudyContext();
        if (active?.ctx?.editing) {
          active.ctx.editing = false;
          const box = document.querySelector(active.boxSelector);
          if (active.isChallenge) active.ctx.drawStep?.();
          else {
            renderStudyWidget(box, practiceState, {
              isChallenge: false,
              onRated: () => {
                renderVocabStatsAndList();
                startPracticeCard(practiceState.currentItem?.id);
              },
            });
          }
          return;
        }
        if (!document.getElementById('challengeModal')?.hidden) {
          closeChallengeModal(true);
        } else if (!document.getElementById('vocabModal')?.hidden) {
          closeVocabModal();
        }
        return;
      }

      if (CozyBridge.isAnyModalOpen()) {
        const active = getActiveStudyContext();
        if ((e.key === 'm' || e.key === 'M') && active?.ctx?.currentItem && (!isTyping || e.altKey)) {
          e.preventDefault();
          speak(active.ctx.currentItem.word, 0.94);
          return;
        }
        if (!isTyping && active?.ctx?.checked && e.key === 'Enter') {
          e.preventDefault();
          document.querySelector(`${active.boxSelector} [data-action="continueNext"]`)?.click();
          return;
        }
        if (!isTyping && active && !active.isChallenge && active.ctx.checked && ['1', '2', '3', '4'].includes(e.key)) {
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
        const active = getActiveStudyContext();
        if (active?.ctx && !active.ctx.checked && !active.ctx.editing) {
          active.ctx.revealNextLetter?.();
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
  }

  // ==========================================================================
  // 10. API XUẤT RA CHO CÁC MODULE KHÁC
  // ==========================================================================
  const SRS = {
    getAllWords: () => [...vocabList],
    getDueWords: () => {
      const now = Date.now();
      return vocabList.filter((w) => w.nextReview <= now);
    },
    getMasteredCount: () => vocabList.filter((w) => (w.reps || 0) >= 1 || (w.interval || 0) >= 1).length,
    getStats: () => {
      const dueCount = SRS.getDueWords().length;
      const activeSrsCount = vocabList.filter((w) => (w.reps || 0) > 0).length;
      return {
        dueToday: dueCount,
        total: vocabList.length,
        activeSrs: activeSrsCount,
        mastered: SRS.getMasteredCount(),
        onlyDue: srsPrefs.onlyDue,
        studyStyle: srsPrefs.studyStyle,
      };
    },
    setOnlyDue: (flag) => {
      srsPrefs.onlyDue = Boolean(flag);
      saveSrsPrefs();
      renderDuePanel();
      renderHud();
    },
    getOnlyDue: () => srsPrefs.onlyDue,
    setStudyStyle: (style) => {
      if (['mixed', 'typing', 'choice'].includes(style)) {
        srsPrefs.studyStyle = style;
        saveSrsPrefs();
        CozyBridge.emit('studyStyleChange', { style });
      }
    },
    getStudyStyle: () => srsPrefs.studyStyle,
    speak,
    fetchIpaForWord,
    backfillMissingIpa,
    parseQuizletText,
    importQuizlet,
    exportQuizletText,
    updateWord,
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
    renderDuePanel();
  });
})(window);