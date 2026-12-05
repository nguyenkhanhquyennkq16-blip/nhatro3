/**
 * ============================================================================
 * RESIDENT BOOK MODULE (resident-book.js)
 * Sổ "Danh Sách Công Dân" phong cách sưu tầm Happy Citizens & Rent Please!
 * ----------------------------------------------------------------------------
 * - Độc lập hoàn toàn, KHÔNG chỉnh sửa sprites.js hay các file cũ.
 * - Dùng chung bảng màu kem ấm (#FAF6F0), nền thẻ (#FFFDF9), viền nâu (#523B31).
 * - Đọc & đồng bộ an toàn với dữ liệu localStorage + ChibiSprites (18 nhân vật).
 * ============================================================================
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cozy_resident_book_v1';
  const STYLE_ID = 'cozy-resident-book-styles';
  const MODAL_ID = 'residentBookModal';
  const BTN_ID = 'btnOpenResidentBook';

  // ==========================================================================
  // 1. DANH MỤC 18 CÔNG DÂN (KHỚP 100% ID TRONG sprites.js)
  // ==========================================================================
  const RESIDENT_CATALOG = [
    {
      id: 'landlord',
      name: 'Chủ nhà',
      role: 'Quản lý Khu trọ',
      rank: 'A',
      stars: 5,
      jobIcon: '🔑',
      buff: '1.5x',
      buffDesc: 'Tăng 1.5x tổng thu nhập khu trọ',
      maxPayPerHour: 260,
      habit: 'Pha trà hoa cúc mỗi sáng, đi dạo các tầng hỏi thăm cư dân.',
      amenity: 'Quầy lễ tân gỗ ấm, Ban công vườn hoa nắng sớm',
      defaultUnlocked: true,
      reqStars: 1,
      reqSrsWords: 0,
    },
    {
      id: 'cozyguy',
      name: 'Street Boy',
      role: 'Skater & Hip-hop tự do',
      rank: 'D',
      stars: 2,
      jobIcon: '🧢',
      buff: '1.1x',
      buffDesc: 'Tăng 1.1x tiền thuê tầng trệt',
      maxPayPerHour: 85,
      habit: 'Nghe nhạc lofi hip-hop, tập trượt ván quanh sân trước mỗi chiều.',
      amenity: 'Máy bán nước tự động, Sân tập đường phố mini',
      defaultUnlocked: true,
      reqStars: 1,
      reqSrsWords: 0,
    },
    {
      id: 'student',
      name: 'Sinh viên',
      role: 'Sinh viên Ngoại ngữ',
      rank: 'D',
      stars: 2,
      jobIcon: '📚',
      buff: '1.15x',
      buffDesc: 'Tăng 1.15x thưởng khi giải đúng từ vựng',
      maxPayPerHour: 90,
      habit: 'Ôn thẻ từ vựng buổi tối bên đèn bàn vàng, uống cà phê sữa đá.',
      amenity: 'Góc tự học yên tĩnh, Wi-Fi tốc độ cao',
      defaultUnlocked: true,
      reqStars: 1,
      reqSrsWords: 0,
    },
    {
      id: 'handyman',
      name: 'Thợ Skater',
      role: 'Kỹ thuật viên bảo trì',
      rank: 'D',
      stars: 2,
      jobIcon: '🔧',
      buff: '1.2x',
      buffDesc: 'Giảm hao mòn và tăng 1.2x hiệu suất sửa chữa',
      maxPayPerHour: 100,
      habit: 'Tự đóng kệ gỗ nhỏ, thích giúp hàng xóm kiểm tra ổ khóa và đèn.',
      amenity: 'Góc dụng cụ sửa chữa, Giá để ván trượt gỗ',
      defaultUnlocked: false,
      reqStars: 2,
      reqSrsWords: 5,
    },
    {
      id: 'grandma',
      name: 'Cụ bà',
      role: 'Nghệ nhân đan len về hưu',
      rank: 'D',
      stars: 3,
      jobIcon: '🧶',
      buff: '1.2x',
      buffDesc: 'Tăng 1.2x tim hài lòng cho cư dân cùng tầng',
      maxPayPerHour: 105,
      habit: 'Tưới chậu cây sớm mai, nướng bánh quy bơ thơm lừng tặng cả khu.',
      amenity: 'Ghế bập bênh hiên nhà, Vườn thảo mộc ban công',
      defaultUnlocked: false,
      reqStars: 2,
      reqSrsWords: 8,
    },
    {
      id: 'baker',
      name: 'Anh thợ câu cá',
      role: 'Chủ tiệm đồ câu & Bếp gia đình',
      rank: 'C',
      stars: 3,
      jobIcon: '🎣',
      buff: '1.25x',
      buffDesc: 'Tăng 1.25x doanh thu khu bếp & tiện ích ăn uống',
      maxPayPerHour: 125,
      habit: 'Đi câu cuối tuần, nấu súp cá nóng hổi chia cho hàng xóm.',
      amenity: 'Hồ cá cảnh mini, Bếp chung ấm cúng',
      defaultUnlocked: false,
      reqStars: 3,
      reqSrsWords: 12,
    },
    {
      id: 'officeLady',
      name: 'CSKH Tổng đài',
      role: 'Chuyên viên chăm sóc khách hàng',
      rank: 'C',
      stars: 3,
      jobIcon: '🎧',
      buff: '1.25x',
      buffDesc: 'Tăng 1.25x tốc độ hồi phục sự hài lòng',
      maxPayPerHour: 135,
      habit: 'Ghi chép sổ tay màu pastel, nghe podcast chữa lành sau giờ làm.',
      amenity: 'Máy pha cà phê viên nén, Bàn làm việc ánh sáng ấm',
      defaultUnlocked: false,
      reqStars: 3,
      reqSrsWords: 16,
    },
    {
      id: 'milkTeaLady',
      name: 'Cô nàng Hipster',
      role: 'Chủ quán Trà sữa & Vintage',
      rank: 'C',
      stars: 3,
      jobIcon: '🧋',
      buff: '1.3x',
      buffDesc: 'Tăng 1.3x xu thu từ các quầy đồ uống',
      maxPayPerHour: 145,
      habit: 'Thử nghiệm topping trà sữa mới, chụp ảnh máy film vào giờ vàng.',
      amenity: 'Quầy trà sữa pastel, Góc chụp ảnh ban công',
      defaultUnlocked: false,
      reqStars: 4,
      reqSrsWords: 20,
    },
    {
      id: 'gymCoach',
      name: 'Street Dance / HLV',
      role: 'Huấn luyện viên vũ đạo & Gym',
      rank: 'C',
      stars: 3,
      jobIcon: '🏋️',
      buff: '1.3x',
      buffDesc: 'Tăng 1.3x năng lượng hoạt động của khu trọ',
      maxPayPerHour: 150,
      habit: 'Tập nhảy freestyle mỗi sáng, pha sinh tố trái cây giàu đạm.',
      amenity: 'Phòng gym mini, Gương tập nhảy toàn thân',
      defaultUnlocked: false,
      reqStars: 4,
      reqSrsWords: 25,
    },
    {
      id: 'streamer',
      name: 'Street Dancer Nữ',
      role: 'Vũ công & Streamer giải trí',
      rank: 'B',
      stars: 4,
      jobIcon: '🎤',
      buff: '1.4x',
      buffDesc: 'Tăng 1.4x độ nổi tiếng và khách thuê mới',
      maxPayPerHour: 180,
      habit: 'Livestream vũ đạo buổi tối, phối trang phục street pastel cực chất.',
      amenity: 'Đèn studio ringlight, Phòng cách âm êm ái',
      defaultUnlocked: false,
      reqStars: 5,
      reqSrsWords: 30,
    },
    {
      id: 'musician',
      name: 'DJ / Nhạc công',
      role: 'Nhà sản xuất nhạc Lofi',
      rank: 'B',
      stars: 4,
      jobIcon: '🎵',
      buff: '1.4x',
      buffDesc: 'Tăng 1.4x thu nhập ngoại tuyến (Idle)',
      maxPayPerHour: 185,
      habit: 'Phối beat lofi đêm mưa, sưu tầm đĩa than cổ điển từ chợ phiên.',
      amenity: 'Máy phát đĩa than vinyl, Góc chill sân thượng',
      defaultUnlocked: false,
      reqStars: 5,
      reqSrsWords: 36,
    },
    {
      id: 'developer',
      name: 'Truyền thông / IT',
      role: 'Kỹ sư phần mềm & Media',
      rank: 'B',
      stars: 4,
      jobIcon: '💻',
      buff: '1.45x',
      buffDesc: 'Tăng 1.45x hiệu quả hệ thống tự động thu xu',
      maxPayPerHour: 195,
      habit: 'Gõ phím cơ lách tách, tối ưu thiết bị nhà thông minh trong phòng.',
      amenity: 'Internet cáp quang siêu tốc, Ghế công thái học',
      defaultUnlocked: false,
      reqStars: 6,
      reqSrsWords: 42,
    },
    {
      id: 'artist',
      name: 'Họa sĩ',
      role: 'Họa sĩ minh họa màu nước',
      rank: 'B',
      stars: 4,
      jobIcon: '🎨',
      buff: '1.45x',
      buffDesc: 'Tăng 1.45x giá trị nội thất trang trí',
      maxPayPerHour: 190,
      habit: 'Vẽ ký họa khu phố bên cửa sổ, sưu tập màu nước thủ công.',
      amenity: 'Cửa sổ kính rộng đón nắng, Giá vẽ gỗ sồi',
      defaultUnlocked: false,
      reqStars: 6,
      reqSrsWords: 48,
    },
    {
      id: 'manager',
      name: 'Quản lý Văn phòng',
      role: 'Trưởng phòng vận hành',
      rank: 'B',
      stars: 4,
      jobIcon: '💼',
      buff: '1.5x',
      buffDesc: 'Tăng 1.5x tiền thuê định kỳ mỗi giờ',
      maxPayPerHour: 215,
      habit: 'Đọc bản tin buổi sáng kèm cà phê đen, lên lịch làm việc chuẩn xác.',
      amenity: 'Góc đọc sách yên tĩnh, Tủ hồ sơ gỗ tinh gọn',
      defaultUnlocked: false,
      reqStars: 7,
      reqSrsWords: 55,
    },
    {
      id: 'foodCritic',
      name: 'Biên tập / VIP',
      role: 'Biên tập viên ẩm thực cao cấp',
      rank: 'A',
      stars: 5,
      jobIcon: '🍽️',
      buff: '1.6x',
      buffDesc: 'Tăng 1.6x tiền boa và thưởng sự kiện VIP',
      maxPayPerHour: 255,
      habit: 'Thưởng thức món mới mỗi cuối tuần, viết bài phê bình tinh tế.',
      amenity: 'Nhà hàng bistro tầng trệt, Tủ bảo quản trà & vang',
      defaultUnlocked: false,
      reqStars: 8,
      reqSrsWords: 65,
    },
    {
      id: 'idol',
      name: 'Người mẫu Pastel',
      role: 'Lookbook Model & Fashionista',
      rank: 'A',
      stars: 5,
      jobIcon: '✨',
      buff: '1.7x',
      buffDesc: 'Tăng 1.7x độ thu hút toàn tòa nhà',
      maxPayPerHour: 275,
      habit: 'Phối trang phục theo mùa, tập yoga đón nắng và chăm sóc da.',
      amenity: 'Phòng thay đồ gương LED, Góc spa thư giãn',
      defaultUnlocked: false,
      reqStars: 9,
      reqSrsWords: 75,
    },
    {
      id: 'lady',
      name: 'Tiểu thư VIP',
      role: 'Nhà sưu tầm nghệ thuật',
      rank: 'A',
      stars: 5,
      jobIcon: '👑',
      buff: '1.8x',
      buffDesc: 'Tăng 1.8x tiền thuê căn hộ hạng sang',
      maxPayPerHour: 310,
      habit: 'Thưởng trà chiều kiểu Anh, ngắm tranh cổ điển và nghe piano.',
      amenity: 'Phòng trà hoa hồng, Bồn tắm hương thảo mộc',
      defaultUnlocked: false,
      reqStars: 10,
      reqSrsWords: 90,
    },
    {
      id: 'vipBusinessman',
      name: 'Doanh nhân VIP',
      role: 'Chủ tịch tập đoàn sáng tạo',
      rank: 'A',
      stars: 5,
      jobIcon: '💎',
      buff: '2.0x',
      buffDesc: 'Nhân đôi (2.0x) nguồn thu từ khách thuê VIP',
      maxPayPerHour: 360,
      habit: 'Ký kết hợp đồng lớn, thưởng thức cà phê rang xay thủ công.',
      amenity: 'Penthouse view thành phố, Lounge VIP riêng tư',
      defaultUnlocked: false,
      reqStars: 12,
      reqSrsWords: 110,
    },
  ];

  const catalogById = new Map(RESIDENT_CATALOG.map((item) => [item.id, item]));
  const imageCache = new Map(); // key -> dataURL

  // Trạng thái nội bộ
  const state = {
    unlockedIds: new Set(),
    selectedId: 'landlord',
    filter: 'all', // 'all' | 'unlocked' | 'locked'
    isOpen: false,
    metrics: {
      cityStars: 1,
      srsLevel2Count: 0,
      totalWords: 0,
    },
  };

  // ==========================================================================
  // 2. ĐỌC & ĐỒNG BỘ DỮ LIỆU LOCALSTORAGE AN TOÀN
  // ==========================================================================
  function safeJsonParse(raw) {
    if (typeof raw !== 'string' || !raw) return null;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }

  function loadBookState() {
    const defaults = RESIDENT_CATALOG.filter((c) => c.defaultUnlocked).map((c) => c.id);
    const savedSet = new Set(defaults);
    try {
      const parsed = safeJsonParse(localStorage.getItem(STORAGE_KEY));
      if (parsed && Array.isArray(parsed.unlockedIds)) {
        parsed.unlockedIds.forEach((id) => {
          if (catalogById.has(id)) savedSet.add(id);
        });
      }
      if (parsed && typeof parsed.selectedId === 'string' && catalogById.has(parsed.selectedId)) {
        state.selectedId = parsed.selectedId;
      }
    } catch (_) {
      // Bỏ qua nếu localStorage bị giới hạn
    }
    state.unlockedIds = savedSet;
  }

  function saveBookState() {
    try {
      const payload = {
        unlockedIds: Array.from(state.unlockedIds),
        selectedId: state.selectedId,
        updatedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Bỏ qua lỗi quota / private mode
    }
  }

  function extractSrsLevel2FromWordList(list) {
    if (!Array.isArray(list)) return { lv2: 0, total: 0 };
    let lv2 = 0;
    let validTotal = 0;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      // Kiểm tra xem có đúng cấu trúc từ vựng không
      const looksLikeWord =
        typeof item.word === 'string' ||
        typeof item.term === 'string' ||
        typeof item.english === 'string' ||
        typeof item.meaning === 'string';
      if (!looksLikeWord) continue;
      validTotal++;

      const levelVal = Number(
        item.level ??
        item.srsLevel ??
        item.box ??
        item.stage ??
        item.tier ??
        item.reps ??
        item.repetitions ??
        0
      );
      const intervalVal = Number(item.interval ?? item.intervalDays ?? 0);
      if (levelVal >= 2 || intervalVal >= 3 || item.mastered === true) {
        lv2++;
      }
    }
    return { lv2, total: validTotal };
  }

  function collectRecruitedIdsFromObj(obj, outSet, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 4) return;
    if (Array.isArray(obj)) {
      for (const el of obj) {
        if (typeof el === 'string' && catalogById.has(el)) {
          outSet.add(el);
        } else if (el && typeof el === 'object') {
          const cand = el.charId || el.spriteId || el.characterId || el.residentId || el.id;
          if (typeof cand === 'string' && catalogById.has(cand)) {
            outSet.add(cand);
          }
          collectRecruitedIdsFromObj(el, outSet, depth + 1);
        }
      }
      return;
    }
    const candidateKeys = ['residents', 'tenants', 'unlockedResidents', 'hiredResidents', 'rooms', 'apartments', 'citizens'];
    for (const k of candidateKeys) {
      if (obj[k]) collectRecruitedIdsFromObj(obj[k], outSet, depth + 1);
    }
  }

  function readGameMetricsAndSync() {
    let cityStars = 1;
    let bestSrsLv2 = 0;
    let bestWordTotal = 0;
    const discoveredIds = new Set();

    // 1) Đọc trực tiếp từ HUD DOM (index.html)
    const hudLevelEl = document.getElementById('hudLevel');
    if (hudLevelEl) {
      const m = (hudLevelEl.textContent || '').match(/\d+/);
      if (m) cityStars = Math.max(cityStars, parseInt(m[0], 10));
    }

    // 2) Kiểm tra các đối tượng global phổ biến nếu tồn tại
    const srsGlobals = [global.SRS, global.VocabSRS, global.CozySRS, global.SrsManager];
    for (const api of srsGlobals) {
      if (!api) continue;
      try {
        const list =
          (typeof api.getWords === 'function' && api.getWords()) ||
          (typeof api.getAll === 'function' && api.getAll()) ||
          api.words ||
          api.deck ||
          api.items;
        const stats = extractSrsLevel2FromWordList(list);
        if (stats.total > bestWordTotal || stats.lv2 > bestSrsLv2) {
          bestSrsLv2 = Math.max(bestSrsLv2, stats.lv2);
          bestWordTotal = Math.max(bestWordTotal, stats.total);
        }
      } catch (_) {}
    }

    const gameGlobals = [global.Building, global.TownMap, global.Residents, global.GameState, global.CozyGame, global.Upgrades];
    for (const g of gameGlobals) {
      if (!g || typeof g !== 'object') continue;
      try {
        const s = Number(g.stars ?? g.cityStars ?? g.townStars ?? g.level ?? g.buildingLevel ?? 0);
        if (!Number.isNaN(s) && s > cityStars) cityStars = Math.floor(s);
        if (typeof g.getState === 'function') {
          const st = g.getState();
          const stStars = Number(st?.stars ?? st?.cityStars ?? st?.level ?? 0);
          if (!Number.isNaN(stStars) && stStars > cityStars) cityStars = Math.floor(stStars);
          collectRecruitedIdsFromObj(st, discoveredIds);
        }
        collectRecruitedIdsFromObj(g, discoveredIds);
      } catch (_) {}
    }

    // 3) Quét toàn bộ localStorage để đọc dữ liệu SRS & Khu trọ hiện có (chỉ đọc, không ghi đè)
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || key === STORAGE_KEY) continue;
        const raw = localStorage.getItem(key);
        if (!raw || (raw[0] !== '{' && raw[0] !== '[')) continue;
        const data = safeJsonParse(raw);
        if (!data) continue;

        if (Array.isArray(data)) {
          const stats = extractSrsLevel2FromWordList(data);
          bestSrsLv2 = Math.max(bestSrsLv2, stats.lv2);
          bestWordTotal = Math.max(bestWordTotal, stats.total);
          collectRecruitedIdsFromObj(data, discoveredIds);
        } else if (typeof data === 'object') {
          const starCand = Number(
            data.cityStars ?? data.townStars ?? data.stars ?? data.buildingLevel ?? data.level ?? 0
          );
          if (!Number.isNaN(starCand) && starCand > cityStars && starCand < 999) {
            cityStars = Math.floor(starCand);
          }

          for (const wKey of ['words', 'vocab', 'items', 'cards', 'deck', 'list']) {
            if (Array.isArray(data[wKey])) {
              const stats = extractSrsLevel2FromWordList(data[wKey]);
              bestSrsLv2 = Math.max(bestSrsLv2, stats.lv2);
              bestWordTotal = Math.max(bestWordTotal, stats.total);
            }
          }
          collectRecruitedIdsFromObj(data, discoveredIds);
        }
      }
    } catch (_) {}

    state.metrics.cityStars = Math.max(1, cityStars);
    state.metrics.srsLevel2Count = bestSrsLv2;
    state.metrics.totalWords = bestWordTotal;

    // 4) Tự động mở khóa công dân đã tuyển dụng hoặc đã đủ điều kiện
    let changed = false;
    discoveredIds.forEach((id) => {
      if (!state.unlockedIds.has(id)) {
        state.unlockedIds.add(id);
        changed = true;
      }
    });

    for (const c of RESIDENT_CATALOG) {
      if (state.unlockedIds.has(c.id)) continue;
      const meetsStars = c.reqStars > 0 && state.metrics.cityStars >= c.reqStars;
      const meetsSrs = c.reqSrsWords > 0 && state.metrics.srsLevel2Count >= c.reqSrsWords;
      if (meetsStars || meetsSrs) {
        state.unlockedIds.add(c.id);
        changed = true;
      }
    }

    if (changed) saveBookState();
  }

  // ==========================================================================
  // 3. KẾT XUẤT HÌNH STICKER VIỀN TRẮNG 3PX & BÓNG ẨN DANH TỪ sprites.js
  // ==========================================================================
  function getCharacterDataUrl(charId, mode) {
    // mode: 'sticker' | 'silhouette' | 'mini'
    const cacheKey = `${charId}:${mode}`;
    if (imageCache.has(cacheKey)) return imageCache.get(cacheKey);

    const api = global.ChibiSprites;
    if (!api || typeof api.getSprite !== 'function') return '';

    const W = api.WIDTH || 128;
    const H = api.HEIGHT || 160;

    if (mode === 'sticker' || mode === 'mini') {
      // sprites.js vẽ sẵn viền trắng sticker dày 3px khi truyền { sticker: true }
      const frame = mode === 'mini' ? 'happy' : 'idle';
      const src = api.getSprite(charId, frame, { sticker: true });
      const canvas = document.createElement('canvas');
      // Thêm đệm nhẹ 8px quanh biên để không bao giờ cắt đỉnh mũ/búi tóc hay viền trắng 3px
      const pad = 8;
      canvas.width = W + pad * 2;
      canvas.height = H + pad * 2;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(src, pad, pad, W, H);
      const url = canvas.toDataURL('image/png');
      imageCache.set(cacheKey, url);
      return url;
    }

    // mode === 'silhouette': Bóng xám/tím pastel ẩn danh đúng theo dáng nhân vật
    const baseSprite = api.getSprite(charId, 'idle', { sticker: false });
    const pad = 8;
    const cw = W + pad * 2;
    const ch = H + pad * 2;

    // Tạo mặt nạ dáng nhân vật đổ màu gradient xám tím pastel
    const silCanvas = document.createElement('canvas');
    silCanvas.width = cw;
    silCanvas.height = ch;
    const sCtx = silCanvas.getContext('2d');
    sCtx.drawImage(baseSprite, pad, pad, W, H);
    sCtx.globalCompositeOperation = 'source-in';
    const grad = sCtx.createLinearGradient(0, 14, 0, ch - 12);
    grad.addColorStop(0, '#D4CAE2');
    grad.addColorStop(0.55, '#BEB3CE');
    grad.addColorStop(1, '#A79BB9');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, cw, ch);

    // Tạo viền sticker trắng dày 3px quanh bóng để đồng nhất kiểu sưu tầm
    const whiteCanvas = document.createElement('canvas');
    whiteCanvas.width = cw;
    whiteCanvas.height = ch;
    const wCtx = whiteCanvas.getContext('2d');
    wCtx.drawImage(baseSprite, pad, pad, W, H);
    wCtx.globalCompositeOperation = 'source-in';
    wCtx.fillStyle = '#FFFFFF';
    wCtx.fillRect(0, 0, cw, ch);

    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const oCtx = out.getContext('2d');
    const outlineW = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      oCtx.drawImage(whiteCanvas, Math.cos(a) * outlineW, Math.sin(a) * outlineW);
    }
    oCtx.drawImage(silCanvas, 0, 0);

    const url = out.toDataURL('image/png');
    imageCache.set(cacheKey, url);
    return url;
  }

  // ==========================================================================
  // 4. SVG ICON TIỆN ÍCH (SAO VÀNG VIỀN NÂU, Ổ KHÓA NHỎ)
  // ==========================================================================
  function renderStarsHtml(count) {
    let html = '';
    for (let i = 0; i < count; i++) {
      html += `
        <svg class="rb-star-svg" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.4l2.85 5.77 6.37.93-4.61 4.49 1.09 6.34L12 16.93l-5.7 3 1.09-6.34-4.61-4.49 6.37-.93L12 2.4z"
            fill="#FFD452" stroke="#523B31" stroke-width="2.1" stroke-linejoin="round"/>
        </svg>`;
    }
    return html;
  }

  const LOCK_SVG = `
    <svg class="rb-lock-svg" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10" fill="none" stroke="#523B31" stroke-width="2.3" stroke-linecap="round"/>
      <rect x="5" y="10" width="14" height="10.5" rx="3.2" fill="#E6DEF2" stroke="#523B31" stroke-width="2.1"/>
      <circle cx="12" cy="14.7" r="1.45" fill="#523B31"/>
      <path d="M12 16v2.1" stroke="#523B31" stroke-width="1.9" stroke-linecap="round"/>
    </svg>`;

  const BOOK_ICON_SVG = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="3.5" fill="#FCE6B8" stroke="#523B31" stroke-width="2.1"/>
      <circle cx="12" cy="10" r="3" fill="#FFECE0" stroke="#523B31" stroke-width="1.8"/>
      <path d="M7.8 17c.8-2.2 2.4-3.2 4.2-3.2s3.4 1 4.2 3.2" fill="#9BCBB3" stroke="#523B31" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;

  // ==========================================================================
  // 5. CHÈN CSS ĐỘC LẬP (BẢNG MÀU KEM #FAF6F0, THẺ #FFFDF9, VIỀN #523B31)
  // ==========================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      /* Nút mở "Công dân" trên thanh điều khiển */
      .rb-trigger-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #FFF7E4 !important;
        color: #523B31 !important;
        border: 2px solid #523B31 !important;
        border-radius: 14px;
        padding: 7px 12px;
        font-family: 'Nunito', system-ui, -apple-system, sans-serif;
        font-weight: 800;
        font-size: 13px;
        cursor: pointer;
        box-shadow: 0 2px 0 #523B31;
        transition: transform 0.14s ease, box-shadow 0.14s ease, background 0.14s ease;
        white-space: nowrap;
      }
      .rb-trigger-btn:hover {
        background: #FDECC8 !important;
        transform: translateY(-1px);
        box-shadow: 0 3px 0 #523B31;
      }
      .rb-trigger-btn:active {
        transform: translateY(1px);
        box-shadow: 0 1px 0 #523B31;
      }
      .rb-trigger-count {
        background: #9BCBB3;
        color: #3A2922;
        border: 1.5px solid #523B31;
        border-radius: 999px;
        padding: 0 6px;
        font-size: 11px;
        line-height: 1.45;
        font-weight: 800;
      }
      .rb-floating-fallback {
        position: fixed;
        right: 16px;
        bottom: 86px;
        z-index: 950;
      }

      /* Lớp nền nổi modal */
      .rb-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1200;
        background: rgba(67, 49, 42, 0.44);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: 'Nunito', system-ui, -apple-system, sans-serif;
        color: #523B31;
        animation: rbFadeIn 0.18s ease-out;
      }
      .rb-backdrop[hidden] {
        display: none !important;
      }
      @keyframes rbFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes rbPopIn {
        from { opacity: 0; transform: translateY(10px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      /* Khung sổ chính */
      .rb-panel {
        width: min(980px, 100%);
        max-height: min(88vh, 780px);
        background: #FAF6F0;
        border: 3px solid #523B31;
        border-radius: 26px;
        box-shadow: 0 10px 0 rgba(82, 59, 49, 0.22), 0 22px 48px rgba(67, 49, 42, 0.28);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        animation: rbPopIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }

      /* Phần đầu sổ: Tiêu đề + Icon 2 nhân vật + Thanh tiến trình pastel */
      .rb-header {
        background: linear-gradient(180deg, #FFFDF9 0%, #F6EFE4 100%);
        border-bottom: 2.5px solid #523B31;
        padding: 14px 18px 13px;
        display: flex;
        flex-direction: column;
        gap: 11px;
        flex-shrink: 0;
      }
      .rb-header-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .rb-title-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .rb-title-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: #FCE6B8;
        border: 2.2px solid #523B31;
        border-radius: 999px;
        padding: 4px 14px;
        box-shadow: 0 2px 0 #523B31;
      }
      .rb-title-badge h2 {
        margin: 0;
        font-size: 17px;
        font-weight: 800;
        letter-spacing: 0.01em;
        color: #523B31;
      }
      .rb-metrics-mini {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .rb-metric-chip {
        background: #FFFDF9;
        border: 1.8px solid #523B31;
        border-radius: 999px;
        padding: 3px 10px;
        font-size: 12px;
        font-weight: 700;
        color: #523B31;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .rb-close-btn {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        border: 2.2px solid #523B31;
        background: #FAD2CC;
        color: #523B31;
        font-size: 16px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 2px 0 #523B31;
        transition: transform 0.12s ease, background 0.12s ease;
        flex-shrink: 0;
      }
      .rb-close-btn:hover {
        background: #F6BEB6;
        transform: scale(1.06);
      }
      .rb-close-btn:active {
        transform: translateY(1px);
      }

      /* Hàng tiến trình: Icon 2 nhân vật nhỏ + Thanh tiến trình pastel bo tròn */
      .rb-progress-row {
        display: flex;
        align-items: center;
        gap: 12px;
        background: #FFFDF9;
        border: 2px solid #523B31;
        border-radius: 18px;
        padding: 7px 12px;
      }
      .rb-duo-icons {
        display: flex;
        align-items: center;
        flex-shrink: 0;
      }
      .rb-duo-avatar {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        border: 2px solid #523B31;
        background: #F4E9DA;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 1.5px 0 #523B31;
      }
      .rb-duo-avatar:nth-child(2) {
        margin-left: -10px;
        background: #E2F2E9;
      }
      .rb-duo-avatar img {
        width: 118%;
        height: 118%;
        object-fit: contain;
        transform: translateY(4px);
      }
      .rb-progress-main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .rb-progress-label-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 13px;
        font-weight: 800;
        color: #523B31;
      }
      .rb-progress-pill {
        background: #E7F5EC;
        border: 1.8px solid #523B31;
        border-radius: 999px;
        padding: 1px 10px;
        font-size: 12.5px;
        font-weight: 800;
        color: #3C2A23;
      }
      .rb-progress-track {
        height: 14px;
        background: #EFE7DB;
        border: 2px solid #523B31;
        border-radius: 999px;
        overflow: hidden;
        position: relative;
      }
      .rb-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #A3DFC1 0%, #C6E8B5 55%, #FCE18D 100%);
        border-radius: 999px;
        transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        position: relative;
      }
      .rb-progress-fill::after {
        content: '';
        position: absolute;
        left: 6px;
        right: 6px;
        top: 2px;
        height: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.55);
      }

      /* Bộ lọc nhỏ */
      .rb-filter-group {
        display: flex;
        gap: 6px;
        flex-shrink: 0;
      }
      .rb-filter-btn {
        border: 1.8px solid #523B31;
        background: #FAF6F0;
        color: #6B5347;
        border-radius: 999px;
        padding: 4px 10px;
        font-size: 12px;
        font-weight: 800;
        font-family: inherit;
        cursor: pointer;
        transition: all 0.13s ease;
      }
      .rb-filter-btn.active {
        background: #F9D99A;
        color: #523B31;
        box-shadow: 0 1.5px 0 #523B31;
      }

      /* Thân sổ: Lưới thẻ 4 cột bên trái + Khung chi tiết gọn bên phải/dưới */
      .rb-body {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 300px;
        gap: 14px;
        padding: 14px 16px 16px;
        overflow: hidden;
        flex: 1;
        min-height: 0;
      }
      .rb-grid-scroll {
        overflow-y: auto;
        padding: 2px 6px 8px 2px;
        min-height: 0;
      }
      .rb-grid-scroll::-webkit-scrollbar {
        width: 8px;
      }
      .rb-grid-scroll::-webkit-scrollbar-track {
        background: #EFE7DC;
        border-radius: 999px;
      }
      .rb-grid-scroll::-webkit-scrollbar-thumb {
        background: #CBBBA8;
        border: 1.5px solid #523B31;
        border-radius: 999px;
      }

      /* Lưới 4 thẻ mỗi hàng */
      .rb-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 11px;
      }

      /* Thẻ công dân */
      .rb-card {
        position: relative;
        background: #FFFDF9;
        border: 2.3px solid #523B31;
        border-radius: 18px;
        padding: 8px 6px 7px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        min-height: 158px;
        cursor: pointer;
        box-shadow: 0 3px 0 #523B31;
        transition: transform 0.14s ease, box-shadow 0.14s ease, background 0.14s ease;
        user-select: none;
        text-align: center;
        font-family: inherit;
        color: #523B31;
      }
      .rb-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 5px 0 #523B31;
        background: #FFFBF2;
      }
      .rb-card:active {
        transform: translateY(1px);
        box-shadow: 0 2px 0 #523B31;
      }
      .rb-card.selected {
        background: #FFF8E8;
        outline: 3px solid #F2A86B;
        outline-offset: 1px;
      }
      .rb-card.locked {
        background: #F5F1FA;
        border-color: #6B564D;
      }
      .rb-card.locked:hover {
        background: #EFEAF7;
      }

      /* Hàng sao vàng 1-5 sao nằm trên cùng */
      .rb-stars-bar {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 1.5px;
        min-height: 17px;
        width: 100%;
        z-index: 2;
      }
      .rb-star-svg {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
      }

      /* Ổ khóa nhỏ góc trên thẻ chưa mở khóa */
      .rb-lock-corner {
        position: absolute;
        top: 6px;
        right: 6px;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: #FFFDF9;
        border: 1.8px solid #523B31;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 3;
        box-shadow: 0 1.5px 0 rgba(82, 59, 49, 0.25);
      }
      .rb-lock-svg {
        width: 14px;
        height: 14px;
      }

      /* Khung nhân vật chính giữa (căn giữa chuẩn tỷ lệ, không cắt đầu) */
      .rb-sprite-stage {
        position: relative;
        width: 100%;
        height: 92px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 2px 0;
      }
      .rb-sprite-backdrop {
        position: absolute;
        width: 74px;
        height: 74px;
        border-radius: 50%;
        background: radial-gradient(circle at 50% 45%, #F4E9DA 0%, #EFE1CE 100%);
        border: 1.5px dashed rgba(82, 59, 49, 0.16);
        z-index: 0;
      }
      .rb-card.locked .rb-sprite-backdrop {
        background: radial-gradient(circle at 50% 45%, #E8E1F2 0%, #DED4EC 100%);
      }
      .rb-sprite-img {
        position: relative;
        z-index: 1;
        width: 100%;
        height: 100%;
        max-width: 82px;
        max-height: 92px;
        object-fit: contain;
        object-position: center center;
        filter: drop-shadow(0 2px 2.5px rgba(82, 59, 49, 0.26));
        pointer-events: none;
      }
      .rb-card.locked .rb-sprite-img {
        filter: drop-shadow(0 2px 2px rgba(96, 79, 122, 0.22));
      }

      /* Dấu ??? rõ nét chính giữa thẻ khóa */
      .rb-mystery-mark {
        position: absolute;
        z-index: 3;
        top: 52%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 20px;
        font-weight: 900;
        letter-spacing: 1px;
        color: #FFFDF9;
        text-shadow:
          -2px -2px 0 #523B31,
           2px -2px 0 #523B31,
          -2px  2px 0 #523B31,
           2px  2px 0 #523B31,
           0px  2.5px 0 #523B31;
        pointer-events: none;
      }

      /* Hàng đáy thẻ: Góc dưới trái (Hạng) & Góc dưới phải (Nghề + Buff) */
      .rb-card-footer {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        margin-top: 2px;
        z-index: 2;
      }
      .rb-rank-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 24px;
        height: 22px;
        padding: 0 6px;
        border-radius: 8px;
        border: 2px solid #523B31;
        font-size: 12px;
        font-weight: 900;
        line-height: 1;
        color: #FFFDF9;
        text-shadow: 0 1px 0 rgba(82, 59, 49, 0.55);
        box-shadow: 0 1.5px 0 #523B31;
      }
      .rb-rank-D { background: linear-gradient(180deg, #9AB0BE 0%, #7B95A7 100%); }
      .rb-rank-C { background: linear-gradient(180deg, #7FD19C 0%, #58B57C 100%); }
      .rb-rank-B { background: linear-gradient(180deg, #74B9EE 0%, #4E96D3 100%); }
      .rb-rank-A { background: linear-gradient(135deg, #FFB554 0%, #FF829E 100%); }
      .rb-rank-locked {
        background: #D9D0E5;
        color: #6B5B7B;
        text-shadow: none;
      }

      .rb-buff-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: #FFF7E6;
        border: 1.8px solid #523B31;
        border-radius: 999px;
        padding: 2px 6px;
        font-size: 11px;
        font-weight: 800;
        color: #523B31;
        line-height: 1.15;
        box-shadow: 0 1px 0 rgba(82, 59, 49, 0.22);
      }
      .rb-buff-pill .rb-job-ico {
        font-size: 11.5px;
        line-height: 1;
      }
      .rb-locked-tag {
        font-size: 10.5px;
        font-weight: 800;
        color: #776589;
        background: #EBE4F4;
        border: 1.6px solid #7C6A8F;
        border-radius: 999px;
        padding: 2px 7px;
      }

      /* Khung chi tiết gọn bên cạnh (desktop) / bên dưới (mobile) */
      .rb-detail-pane {
        background: #FFFDF9;
        border: 2.3px solid #523B31;
        border-radius: 20px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 11px;
        box-shadow: 0 4px 0 #523B31;
        overflow-y: auto;
        min-height: 0;
      }
      .rb-detail-hero {
        display: flex;
        align-items: center;
        gap: 12px;
        background: #FAF6F0;
        border: 2px solid #523B31;
        border-radius: 16px;
        padding: 10px;
      }
      .rb-detail-avatar-box {
        width: 82px;
        height: 96px;
        flex-shrink: 0;
        border-radius: 14px;
        background: radial-gradient(circle at 50% 45%, #FFF9EE 0%, #EFE2CE 100%);
        border: 1.8px solid rgba(82, 59, 49, 0.24);
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
      }
      .rb-detail-avatar-box.locked {
        background: radial-gradient(circle at 50% 45%, #EFEAF7 0%, #DFD6EC 100%);
      }
      .rb-detail-avatar-box img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        filter: drop-shadow(0 2px 3px rgba(82, 59, 49, 0.25));
      }
      .rb-detail-head-info {
        min-width: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .rb-detail-name {
        margin: 0;
        font-size: 16.5px;
        font-weight: 900;
        color: #523B31;
        line-height: 1.2;
      }
      .rb-detail-role {
        margin: 0;
        font-size: 12.5px;
        font-weight: 700;
        color: #7F6558;
      }
      .rb-detail-badges {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 2px;
      }

      /* Các dòng thông tin chi tiết */
      .rb-info-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .rb-info-item {
        background: #FAF6F0;
        border: 1.8px solid #E2D5C5;
        border-radius: 13px;
        padding: 8px 10px;
      }
      .rb-info-label {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: #8A6E5F;
        margin-bottom: 3px;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .rb-info-val {
        font-size: 13px;
        font-weight: 700;
        color: #523B31;
        line-height: 1.4;
      }
      .rb-pay-highlight {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: #FCE8B6;
        border: 1.6px solid #523B31;
        border-radius: 999px;
        padding: 1px 9px;
        font-size: 13px;
        font-weight: 900;
        color: #523B31;
      }

      /* Khung điều kiện mở khóa */
      .rb-cond-box {
        background: #F6F1FB;
        border: 2px dashed #8B78A3;
        border-radius: 15px;
        padding: 11px;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .rb-cond-title {
        font-size: 12.5px;
        font-weight: 900;
        color: #523B31;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .rb-cond-item {
        background: #FFFDF9;
        border: 1.8px solid #523B31;
        border-radius: 12px;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .rb-cond-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12.5px;
        font-weight: 800;
        color: #523B31;
      }
      .rb-cond-bar {
        height: 9px;
        background: #EDE5F5;
        border: 1.5px solid #523B31;
        border-radius: 999px;
        overflow: hidden;
      }
      .rb-cond-bar-fill {
        height: 100%;
        background: linear-gradient(90deg, #BFA8E6 0%, #9BD9BC 100%);
        border-radius: 999px;
      }
      .rb-cond-or {
        text-align: center;
        font-size: 11px;
        font-weight: 900;
        color: #826E99;
        letter-spacing: 0.06em;
      }
      .rb-study-cta {
        width: 100%;
        border: 2px solid #523B31;
        background: #BCE6CE;
        color: #3E2C24;
        border-radius: 12px;
        padding: 8px 12px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #523B31;
        transition: transform 0.12s ease, background 0.12s ease;
      }
      .rb-study-cta:hover {
        background: #A9DFC1;
        transform: translateY(-1px);
      }

      /* Responsive: Giữ lưới 4 thẻ/hàng và chuyển khung chi tiết xuống gọn bên dưới */
      @media (max-width: 860px) {
        .rb-panel {
          max-height: 92vh;
        }
        .rb-body {
          grid-template-columns: 1fr;
          grid-template-rows: minmax(220px, 1fr) auto;
          gap: 10px;
          padding: 12px;
        }
        .rb-detail-pane {
          max-height: 265px;
          padding: 11px;
        }
        .rb-progress-row {
          flex-wrap: wrap;
        }
      }
      @media (max-width: 540px) {
        .rb-backdrop {
          padding: 8px;
        }
        .rb-header {
          padding: 11px 12px;
        }
        .rb-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 7px;
        }
        .rb-card {
          min-height: 132px;
          padding: 6px 4px 5px;
          border-radius: 14px;
        }
        .rb-sprite-stage {
          height: 74px;
        }
        .rb-star-svg {
          width: 11px;
          height: 11px;
        }
        .rb-rank-badge {
          min-width: 20px;
          height: 19px;
          font-size: 10.5px;
          padding: 0 4px;
        }
        .rb-buff-pill {
          font-size: 9.5px;
          padding: 1.5px 4px;
        }
        .rb-filter-group {
          width: 100%;
          justify-content: flex-end;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // ==========================================================================
  // 6. TỰ ĐỘNG GẮN NÚT MỞ "CÔNG DÂN" LÊN THANH ĐIỀU KHIỂN
  // ==========================================================================
  function ensureTriggerButton() {
    let btn = document.getElementById(BTN_ID);
    if (!btn) {
      btn = document.createElement('button');
      btn.id = BTN_ID;
      btn.type = 'button';
      btn.className = 'action-btn rb-trigger-btn';
      btn.title = 'Mở Sổ Danh Sách Công Dân (Phím C)';
      btn.innerHTML = `
        ${BOOK_ICON_SVG}
        <span>Công dân</span>
        <span class="rb-trigger-count" id="rbTriggerCount">0/${RESIDENT_CATALOG.length}</span>
      `;
      btn.addEventListener('click', openModal);

      // Ưu tiên gắn vào .control-dock của thanh điều khiển dưới đáy (index.html)
      const dock = document.querySelector('#hudBottom .control-dock') || document.querySelector('.control-dock');
      if (dock) {
        const toggleHudBtn = document.getElementById('btnToggleHud');
        if (toggleHudBtn && toggleHudBtn.parentNode === dock) {
          dock.insertBefore(btn, toggleHudBtn);
        } else {
          dock.appendChild(btn);
        }
      } else {
        // Fallback nếu không tìm thấy thanh điều khiển
        btn.classList.add('rb-floating-fallback');
        document.body.appendChild(btn);
      }
    }
    updateTriggerCounter();
  }

  function updateTriggerCounter() {
    const badge = document.getElementById('rbTriggerCount');
    if (badge) {
      badge.textContent = `${state.unlockedIds.size}/${RESIDENT_CATALOG.length}`;
    }
  }

  // ==========================================================================
  // 7. TẠO & RENDER GIAO DIỆN SỔ CÔNG DÂN
  // ==========================================================================
  function ensureModalDom() {
    if (document.getElementById(MODAL_ID)) return;

    const backdrop = document.createElement('div');
    backdrop.id = MODAL_ID;
    backdrop.className = 'rb-backdrop';
    backdrop.hidden = true;
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'rbModalTitle');

    backdrop.innerHTML = `
      <div class="rb-panel">
        <header class="rb-header">
          <div class="rb-header-top">
            <div class="rb-title-wrap">
              <div class="rb-title-badge">
                ${BOOK_ICON_SVG}
                <h2 id="rbModalTitle">Danh Sách Công Dân</h2>
              </div>
              <div class="rb-metrics-mini">
                <span class="rb-metric-chip" id="rbMetricStars" title="Sao thành phố hiện tại">★ 1 Sao</span>
                <span class="rb-metric-chip" id="rbMetricSrs" title="Số từ vựng đạt SRS Cấp 2+">📖 0 từ Cấp 2+</span>
              </div>
            </div>
            <button type="button" class="rb-close-btn" id="rbCloseBtn" aria-label="Đóng sổ công dân">✕</button>
          </div>

          <div class="rb-progress-row">
            <div class="rb-duo-icons" id="rbDuoIcons" aria-hidden="true">
              <div class="rb-duo-avatar"><img id="rbDuoImg1" alt="" /></div>
              <div class="rb-duo-avatar"><img id="rbDuoImg2" alt="" /></div>
            </div>

            <div class="rb-progress-main">
              <div class="rb-progress-label-row">
                <span>Công dân đã tuyển dụng</span>
                <span class="rb-progress-pill" id="rbProgressText">3/18</span>
              </div>
              <div class="rb-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="18" aria-valuenow="3" id="rbProgressTrack">
                <div class="rb-progress-fill" id="rbProgressFill" style="width: 16.6%;"></div>
              </div>
            </div>

            <div class="rb-filter-group" role="tablist" aria-label="Lọc danh sách công dân">
              <button type="button" class="rb-filter-btn active" data-rb-filter="all">Tất cả</button>
              <button type="button" class="rb-filter-btn" data-rb-filter="unlocked">Đã mở</button>
              <button type="button" class="rb-filter-btn" data-rb-filter="locked">Chưa mở</button>
            </div>
          </div>
        </header>

        <div class="rb-body">
          <div class="rb-grid-scroll">
            <div class="rb-grid" id="rbCardGrid"></div>
          </div>
          <aside class="rb-detail-pane" id="rbDetailPane" aria-live="polite"></aside>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    // Gắn sự kiện đóng & chuyển bộ lọc
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal();
    });
    const closeBtn = document.getElementById('rbCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    backdrop.querySelectorAll('[data-rb-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.getAttribute('data-rb-filter') || 'all';
        backdrop.querySelectorAll('[data-rb-filter]').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderGrid();
      });
    });
  }

  function renderHeaderProgress() {
    const total = RESIDENT_CATALOG.length;
    const unlockedCount = state.unlockedIds.size;
    const pct = Math.round((unlockedCount / total) * 100);

    const txt = document.getElementById('rbProgressText');
    const fill = document.getElementById('rbProgressFill');
    const track = document.getElementById('rbProgressTrack');
    const starsEl = document.getElementById('rbMetricStars');
    const srsEl = document.getElementById('rbMetricSrs');

    if (txt) txt.textContent = `${unlockedCount}/${total}`;
    if (fill) fill.style.width = `${pct}%`;
    if (track) track.setAttribute('aria-valuenow', String(unlockedCount));
    if (starsEl) starsEl.textContent = `★ ${state.metrics.cityStars} Sao thành phố`;
    if (srsEl) srsEl.textContent = `📖 ${state.metrics.srsLevel2Count} từ SRS Cấp 2+`;

    // Cập nhật 2 icon nhân vật nhỏ ở đầu thanh tiến trình từ sprites.js
    const img1 = document.getElementById('rbDuoImg1');
    const img2 = document.getElementById('rbDuoImg2');
    if (img1 && !img1.src) {
      const u1 = getCharacterDataUrl('landlord', 'mini');
      if (u1) img1.src = u1;
    }
    if (img2 && !img2.src) {
      const u2 = getCharacterDataUrl('cozyguy', 'mini');
      if (u2) img2.src = u2;
    }

    updateTriggerCounter();
  }

  function renderGrid() {
    const grid = document.getElementById('rbCardGrid');
    if (!grid) return;

    const list = RESIDENT_CATALOG.filter((c) => {
      const isUnlocked = state.unlockedIds.has(c.id);
      if (state.filter === 'unlocked') return isUnlocked;
      if (state.filter === 'locked') return !isUnlocked;
      return true;
    });

    if (list.length === 0) {
      grid.innerHTML = `<div style="grid-column: 1 / -1; padding: 28px 12px; text-align: center; font-weight: 800; color: #8A6E5F;">Chưa có công dân nào trong mục này.</div>`;
      return;
    }

    const frag = document.createDocumentFragment();

    list.forEach((c) => {
      const isUnlocked = state.unlockedIds.has(c.id);
      const isSelected = state.selectedId === c.id;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `rb-card ${isUnlocked ? 'unlocked' : 'locked'}${isSelected ? ' selected' : ''}`;
      card.setAttribute('data-char-id', c.id);
      card.setAttribute('aria-label', isUnlocked ? `${c.name} - Hạng ${c.rank}` : 'Công dân chưa mở khóa');

      if (isUnlocked) {
        const stickerUrl = getCharacterDataUrl(c.id, 'sticker');
        card.innerHTML = `
          <div class="rb-stars-bar" title="${c.stars} sao">${renderStarsHtml(c.stars)}</div>
          <div class="rb-sprite-stage">
            <div class="rb-sprite-backdrop"></div>
            <img class="rb-sprite-img" src="${stickerUrl}" alt="${c.name}" />
          </div>
          <div class="rb-card-footer">
            <span class="rb-rank-badge rb-rank-${c.rank}" title="Hạng ${c.rank}">${c.rank}</span>
            <span class="rb-buff-pill" title="${c.buffDesc}">
              <span class="rb-job-ico" aria-hidden="true">${c.jobIcon}</span>
              <span>${c.buff}</span>
            </span>
          </div>
        `;
      } else {
        const silUrl = getCharacterDataUrl(c.id, 'silhouette');
        card.innerHTML = `
          <div class="rb-lock-corner" title="Chưa mở khóa">${LOCK_SVG}</div>
          <div class="rb-stars-bar" aria-hidden="true"></div>
          <div class="rb-sprite-stage">
            <div class="rb-sprite-backdrop"></div>
            <img class="rb-sprite-img" src="${silUrl}" alt="Công dân ẩn danh" />
            <span class="rb-mystery-mark" aria-hidden="true">???</span>
          </div>
          <div class="rb-card-footer">
            <span class="rb-rank-badge rb-rank-locked">?</span>
            <span class="rb-locked-tag">Khóa</span>
          </div>
        `;
      }

      card.addEventListener('click', () => {
        state.selectedId = c.id;
        saveBookState();
        grid.querySelectorAll('.rb-card').forEach((el) => {
          el.classList.toggle('selected', el.getAttribute('data-char-id') === c.id);
        });
        renderDetailPane(c.id);
      });

      frag.appendChild(card);
    });

    grid.innerHTML = '';
    grid.appendChild(frag);
  }

  function renderDetailPane(charId) {
    const pane = document.getElementById('rbDetailPane');
    if (!pane) return;

    const c = catalogById.get(charId) || RESIDENT_CATALOG[0];
    const isUnlocked = state.unlockedIds.has(c.id);

    if (isUnlocked) {
      const stickerUrl = getCharacterDataUrl(c.id, 'sticker');
      pane.innerHTML = `
        <div class="rb-detail-hero">
          <div class="rb-detail-avatar-box">
            <img src="${stickerUrl}" alt="${c.name}" />
          </div>
          <div class="rb-detail-head-info">
            <div class="rb-stars-bar" style="justify-content: flex-start;">${renderStarsHtml(c.stars)}</div>
            <h3 class="rb-detail-name">${c.name}</h3>
            <p class="rb-detail-role">${c.jobIcon} ${c.role}</p>
            <div class="rb-detail-badges">
              <span class="rb-rank-badge rb-rank-${c.rank}">Hạng ${c.rank}</span>
              <span class="rb-buff-pill"><span class="rb-job-ico">${c.jobIcon}</span><span>Buff ${c.buff}</span></span>
            </div>
          </div>
        </div>

        <div class="rb-info-list">
          <div class="rb-info-item">
            <div class="rb-info-label">💰 Mức chi trả tối đa / giờ</div>
            <div class="rb-info-val">
              <span class="rb-pay-highlight">+${c.maxPayPerHour} xu / giờ</span>
            </div>
          </div>

          <div class="rb-info-item">
            <div class="rb-info-label">✨ Hiệu ứng nghề nghiệp</div>
            <div class="rb-info-val">${c.buffDesc}</div>
          </div>

          <div class="rb-info-item">
            <div class="rb-info-label">☕ Thói quen yêu thích</div>
            <div class="rb-info-val">${c.habit}</div>
          </div>

          <div class="rb-info-item">
            <div class="rb-info-label">🏡 Tiện ích mong muốn</div>
            <div class="rb-info-val">${c.amenity}</div>
          </div>
        </div>
      `;
    } else {
      const silUrl = getCharacterDataUrl(c.id, 'silhouette');
      const starCur = state.metrics.cityStars;
      const starPct = Math.min(100, Math.round((starCur / Math.max(1, c.reqStars)) * 100));
      const srsCur = state.metrics.srsLevel2Count;
      const srsPct = Math.min(100, Math.round((srsCur / Math.max(1, c.reqSrsWords)) * 100));
      const hasVocabBtn = Boolean(document.getElementById('btnOpenVocab'));

      pane.innerHTML = `
        <div class="rb-detail-hero">
          <div class="rb-detail-avatar-box locked">
            <img src="${silUrl}" alt="Công dân bí ẩn" />
            <span class="rb-mystery-mark" style="font-size: 18px;">???</span>
          </div>
          <div class="rb-detail-head-info">
            <h3 class="rb-detail-name">Công dân bí ẩn</h3>
            <p class="rb-detail-role">Chưa tuyển dụng vào khu trọ</p>
            <div class="rb-detail-badges">
              <span class="rb-rank-badge rb-rank-${c.rank}">Gợi ý: Hạng ${c.rank}</span>
              <span class="rb-locked-tag">🔒 Đang khóa</span>
            </div>
          </div>
        </div>

        <div class="rb-cond-box">
          <div class="rb-cond-title">🔓 Điều kiện mở khóa (đạt 1 trong 2 mốc)</div>

          <div class="rb-cond-item">
            <div class="rb-cond-top">
              <span>★ Mốc Sao thành phố</span>
              <span>${starCur} / ${c.reqStars} Sao</span>
            </div>
            <div class="rb-cond-bar">
              <div class="rb-cond-bar-fill" style="width: ${starPct}%;"></div>
            </div>
          </div>

          <div class="rb-cond-or">— HOẶC —</div>

          <div class="rb-cond-item">
            <div class="rb-cond-top">
              <span>📖 Từ vựng đạt SRS Cấp 2+</span>
              <span>${srsCur} / ${c.reqSrsWords} từ</span>
            </div>
            <div class="rb-cond-bar">
              <div class="rb-cond-bar-fill" style="width: ${srsPct}%;"></div>
            </div>
          </div>

          ${hasVocabBtn ? `<button type="button" class="rb-study-cta" id="rbGoStudyBtn">Ôn từ vựng ngay để mở khóa →</button>` : ''}
        </div>
      `;

      const goStudyBtn = document.getElementById('rbGoStudyBtn');
      if (goStudyBtn) {
        goStudyBtn.addEventListener('click', () => {
          closeModal();
          const vocabBtn = document.getElementById('btnOpenVocab');
          if (vocabBtn) vocabBtn.click();
        });
      }
    }
  }

  // ==========================================================================
  // 8. ĐIỀU KHIỂN ĐÓNG / MỞ & PHÍM TẮT
  // ==========================================================================
  function refresh() {
    readGameMetricsAndSync();
    ensureTriggerButton();
    if (state.isOpen) {
      renderHeaderProgress();
      renderGrid();
      renderDetailPane(state.selectedId);
    }
  }

  function openModal() {
    ensureModalDom();
    readGameMetricsAndSync();
    state.isOpen = true;
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.hidden = false;
    renderHeaderProgress();
    renderGrid();
    renderDetailPane(state.selectedId);
  }

  function closeModal() {
    state.isOpen = false;
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.hidden = true;
  }

  function toggleModal() {
    if (state.isOpen) closeModal();
    else openModal();
  }

  function unlockResident(charId) {
    if (!catalogById.has(charId)) return false;
    const isNew = !state.unlockedIds.has(charId);
    state.unlockedIds.add(charId);
    saveBookState();
    refresh();
    return isNew;
  }

  function bindGlobalEvents() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.isOpen) {
        closeModal();
        return;
      }
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) {
        return;
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault();
        toggleModal();
      }
    });

    // Đồng bộ lại khi tab khác cập nhật localStorage
    global.addEventListener('storage', () => {
      refresh();
    });
  }

  // ==========================================================================
  // 9. KHỞI TẠO TỰ ĐỘNG & PUBLIC API
  // ==========================================================================
  function init() {
    injectStyles();
    loadBookState();
    readGameMetricsAndSync();
    ensureTriggerButton();
    ensureModalDom();
    bindGlobalEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  const ResidentBook = {
    open: openModal,
    close: closeModal,
    toggle: toggleModal,
    refresh,
    unlock: unlockResident,
    isUnlocked: (id) => state.unlockedIds.has(id),
    getCatalog: () => RESIDENT_CATALOG.map((c) => ({ ...c, unlocked: state.unlockedIds.has(c.id) })),
    getProgress: () => ({
      unlocked: state.unlockedIds.size,
      total: RESIDENT_CATALOG.length,
      cityStars: state.metrics.cityStars,
      srsLevel2Count: state.metrics.srsLevel2Count,
    }),
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = ResidentBook;
  else global.ResidentBook = ResidentBook;
})(typeof window !== 'undefined' ? window : globalThis);
