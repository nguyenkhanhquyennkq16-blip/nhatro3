/**
 * ============================================================================
 * COZY APARTMENT — RESIDENTS, CITIZEN BOOK, INCOME TIERS & 2.5D ROUTINES (residents.js)
 * ============================================================================
 * Tương thích hoàn hảo với toàn bộ hệ sinh thái 2.5D Cozy Town:
 *   - sprites.js   (18 nhân vật Chibi Offscreen 2x + chế độ Sticker viền trắng 3px)
 *   - srs.js       (SRS, CozyBridge, IdleEarnings — đếm từ vựng SRS Cấp 2+)
 *   - building.js  (TOWN_STATE, BUILDING_CONFIG, BuildingEngine — 2.5D Isometric)
 *   - town-map.js  (TOWN_MAP_CONFIG, TownMapEngine — 4 khu tiện ích & cây vỉa hè)
 *   - upgrades.js  (UPGRADES_CONFIG, UpgradesEngine — 4 món nội thất Lv.1 -> Lv.3)
 *   - events.js    (RESIDENT_STORIES, EventsEngine — Góc tâm sự)
 *
 * Bảo toàn 100% các khóa localStorage cũ. Dữ liệu riêng lưu tại: cozy_apt_residents_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. RESIDENT_PROFILES — ĐỦ 18 NHÂN VẬT SPRITES.JS + HẠNG (D/C/B/A), SAO (1-5★), BUFF & ĐIỀU KIỆN MỞ KHÓA
  // ==========================================================================
  const RESIDENT_PROFILES = [
    // ------------------------------------------------------------------------
    // NHÓM TIẾT KIỆM (Tier 1) — Ngân sách thấp (145 – 175 xu/giờ), Hạng D
    // ------------------------------------------------------------------------
    {
      spriteId: 'student',
      name: 'Bé Thảo',
      handle: '@bethao.sv',
      job: 'Sinh viên năm 3',
      jobIcon: '🎓',
      rank: 'D',
      stars: 1,
      buffMultiplier: 1.0,
      buffLabel: '1.0x',
      buffDesc: 'Ổn định tiền thuê cơ bản & chăm ôn bài mỗi tối',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 150,
      incomePerHour: 150,
      rentBonusPerCycle: 5,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      desiredFacilities: ['Quầy Lễ Tân & Trạm Giao Hàng', 'Bàn học cơ bản Lv.1+'],
      unlockReq: { townLevel: 1, srsLv2: 0 },
      habit: 'admireTrees',
      habitLabel: 'Hay đi bộ ngắm cây dọc vỉa hè & ôn bài',
      bio: 'Sinh viên chăm chỉ săn học bổng, chuộng phòng cơ bản giá êm để dành tiền mua sách.',
      hireable: true,
    },
    {
      spriteId: 'cozyguy',
      name: 'Khánh Duy',
      handle: '@duy.thuctap',
      job: 'Thực tập sinh',
      jobIcon: '☕',
      rank: 'D',
      stars: 1,
      buffMultiplier: 1.05,
      buffLabel: '1.05x',
      buffDesc: 'Tăng nhẹ năng lượng tích cực cho khu nhà trọ',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 145,
      incomePerHour: 145,
      rentBonusPerCycle: 5,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      desiredFacilities: ['Quầy Lễ Tân & Quán ăn bình dân', 'Góc Cà Phê ấm cúng'],
      unlockReq: { townLevel: 1, srsLv2: 0 },
      habit: 'visitCafe',
      habitLabel: 'Hay ghé góc ăn uống làm cốc cacao nóng',
      bio: 'Mới đi thực tập lương còn khiêm tốn, chỉ mong phòng ấm cúng vừa túi tiền.',
      hireable: true,
    },
    {
      spriteId: 'handyman',
      name: 'Tuấn Kiệt',
      handle: '@kiet.suachua',
      job: 'Thợ sửa chữa trẻ',
      jobIcon: '🔧',
      rank: 'D',
      stars: 2,
      buffMultiplier: 1.1,
      buffLabel: '1.1x',
      buffDesc: 'Giữ nội thất phòng bền đẹp & cộng thêm tiền thuê',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 165,
      incomePerHour: 165,
      rentBonusPerCycle: 7,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Trạm Giao Hàng' }],
      desiredFacilities: ['Quầy Lễ Tân & Trạm Giao Hàng', 'Phòng cơ bản gọn gàng'],
      unlockReq: { townLevel: 1, srsLv2: 0 },
      habit: 'visitReception',
      habitLabel: 'Hay ghé Trạm Giao Hàng nhận đồ nghề',
      bio: 'Khéo tay hay giúp hàng xóm vặn ốc, sống giản dị và tiết kiệm.',
      hireable: true,
    },
    {
      spriteId: 'grandma',
      name: 'Bà Tư Lan',
      handle: '@batulan.len',
      job: 'Nghệ nhân đan len về hưu',
      jobIcon: '🧶',
      rank: 'D',
      stars: 2,
      buffMultiplier: 1.1,
      buffLabel: '1.1x',
      buffDesc: 'Lan tỏa không khí ấm áp, giúp cư dân dễ hài lòng hơn',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 160,
      incomePerHour: 160,
      rentBonusPerCycle: 6,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      desiredFacilities: ['Quầy Lễ Tân & Quán ăn bình dân', 'Hàng cây xanh dọc vỉa hè'],
      unlockReq: { townLevel: 2, srsLv2: 3 },
      habit: 'admireTrees',
      habitLabel: 'Hay đứng ngắm cây xanh & hóng gió phố',
      bio: 'Sống bằng lương hưu nhẹ nhàng, thích đi dạo dưới hàng cây vỉa hè mỗi sáng.',
      hireable: true,
    },
    {
      spriteId: 'musician',
      name: 'Hoàng Nam',
      handle: '@nam.acoustic',
      job: 'Thực tập sinh nhạc viện',
      jobIcon: '🎸',
      rank: 'D',
      stars: 2,
      buffMultiplier: 1.15,
      buffLabel: '1.15x',
      buffDesc: 'Giai điệu acoustic tăng 1.15x sức hút khu phố',
      tier: 1,
      tierKey: 'budget',
      tierLabel: 'Tiết Kiệm',
      maxBudgetPerHour: 175,
      incomePerHour: 175,
      rentBonusPerCycle: 8,
      minFurnitureLevel: 1,
      requiredFacilities: [{ id: 'reception', minLevel: 1, label: 'Quầy Lễ Tân & Quán ăn bình dân' }],
      desiredFacilities: ['Quầy Lễ Tân & Quán ăn bình dân', 'Vỉa hè yên bình nhiều cây'],
      unlockReq: { townLevel: 2, srsLv2: 5 },
      habit: 'admireTrees',
      habitLabel: 'Hay dạo phố ngắm cây tìm giai điệu mới',
      bio: 'Ôm đàn ukulele đi diễn phòng trà nhỏ cuối tuần, thích khu phố yên bình giá phải chăng.',
      hireable: true,
    },

    // ------------------------------------------------------------------------
    // NHÓM TRUNG LƯU (Tier 2) — Ngân sách khá (390 – 460 xu/giờ), Hạng C & B
    // Yêu cầu: Tiệm Giặt Sấy (mở Lv.2) & Nội thất Lv.2+
    // ------------------------------------------------------------------------
    {
      spriteId: 'milkTeaLady',
      name: 'Khả Hân',
      handle: '@han.milktea',
      job: 'Chủ tiệm trà sữa online',
      jobIcon: '🧋',
      rank: 'C',
      stars: 2,
      buffMultiplier: 1.2,
      buffLabel: '1.2x',
      buffDesc: 'Kinh doanh trà sữa đắt khách, tăng 1.2x hiệu suất thuê',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 390,
      incomePerHour: 390,
      rentBonusPerCycle: 17,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      desiredFacilities: ['Tiệm Giặt Sấy Tự Động', 'Nội thất phòng Lv.2+'],
      unlockReq: { townLevel: 2, srsLv2: 8 },
      habit: 'admireTrees',
      habitLabel: 'Hay đứng ngắm hàng cây pastel chụp ảnh',
      bio: 'Thích không gian dịu ngọt màu trà sữa, sẵn sàng chi khá cho phòng có nội thất Lv.2+.',
      hireable: true,
    },
    {
      spriteId: 'officeLady',
      name: 'Ngọc Hân',
      handle: '@han.office',
      job: 'Nhân viên văn phòng',
      jobIcon: '💼',
      rank: 'C',
      stars: 3,
      buffMultiplier: 1.25,
      buffLabel: '1.25x',
      buffDesc: 'Thanh toán đúng giờ tuyệt đối, thưởng 1.25x tiền thuê',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 400,
      incomePerHour: 400,
      rentBonusPerCycle: 18,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      desiredFacilities: ['Tiệm Giặt Sấy Tự Động', 'Khu Ăn Uống & Cà Phê', 'Nội thất Lv.2+'],
      unlockReq: { townLevel: 2, srsLv2: 10 },
      habit: 'visitCafe',
      habitLabel: 'Sáng ghé Khu Ăn Uống mua cà phê mang đi',
      bio: 'Bận rộn giờ hành chính nên rất cần Tiệm Giặt Sấy tự động và căn phòng gọn đẹp Lv.2+.',
      hireable: true,
    },
    {
      spriteId: 'baker',
      name: 'Gia Bảo',
      handle: '@bao.croissant',
      job: 'Thợ làm bánh',
      jobIcon: '🥐',
      rank: 'C',
      stars: 3,
      buffMultiplier: 1.3,
      buffLabel: '1.3x',
      buffDesc: 'Hương bánh nướng thơm phố, tăng 1.3x thưởng khu ăn uống',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 410,
      incomePerHour: 410,
      rentBonusPerCycle: 19,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      desiredFacilities: ['Tiệm Giặt Sấy Tự Động', 'Khu Ăn Uống & Cà Phê', 'Góc bếp Lv.2+'],
      unlockReq: { townLevel: 3, srsLv2: 12 },
      habit: 'visitCafe',
      habitLabel: 'Hay ghé Khu Ăn Uống & Cà Phê thưởng bánh',
      bio: 'Thu nhập ổn định từ tiệm bánh ngọt, cần tiệm giặt sấy tạp dề và góc bếp nâng cấp Lv.2+.',
      hireable: true,
    },
    {
      spriteId: 'developer',
      name: 'Quốc Minh',
      handle: '@minh.devlife',
      job: 'Kỹ sư phần mềm',
      jobIcon: '💻',
      rank: 'C',
      stars: 3,
      buffMultiplier: 1.35,
      buffLabel: '1.35x',
      buffDesc: 'Tối ưu tiện ích thông minh, tăng 1.35x năng suất phòng',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 430,
      incomePerHour: 430,
      rentBonusPerCycle: 21,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      desiredFacilities: ['Tiệm Giặt Sấy Tự Động', 'Góc làm việc Lv.2+'],
      unlockReq: { townLevel: 3, srsLv2: 15 },
      habit: 'visitLaundry',
      habitLabel: 'Hay ghé Tiệm Giặt Sấy & đi dạo giãn mắt',
      bio: 'Làm việc từ xa thu nhập tốt, không thích tự giặt tay nên bắt buộc khu phố phải có Tiệm Giặt Sấy.',
      hireable: true,
    },
    {
      spriteId: 'streamer',
      name: 'Linh Chi',
      handle: '@chi.streaming',
      job: 'Nữ Streamer',
      jobIcon: '🎧',
      rank: 'B',
      stars: 3,
      buffMultiplier: 1.4,
      buffLabel: '1.4x',
      buffDesc: 'Livestream quảng bá phố trọ, tăng 1.4x danh tiếng',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 440,
      incomePerHour: 440,
      rentBonusPerCycle: 22,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      desiredFacilities: ['Tiệm Giặt Sấy Tự Động', 'Bàn học & Kệ sách Lv.2+'],
      unlockReq: { townLevel: 3, srsLv2: 18 },
      habit: 'visitLaundry',
      habitLabel: 'Hay ghé Tiệm Giặt Sấy & Trạm Giao Hàng',
      bio: 'Livestream mỗi tối với tai nghe mèo, chuộng phòng có bàn học & kệ sách Lv.2+ lên hình cực xinh.',
      hireable: true,
    },
    {
      spriteId: 'foodCritic',
      name: 'Chú Hải',
      handle: '@hai.foodie',
      job: 'Nhà phê bình ẩm thực',
      jobIcon: '🍽️',
      rank: 'B',
      stars: 4,
      buffMultiplier: 1.5,
      buffLabel: '1.5x',
      buffDesc: 'Bài review 5 sao giúp tăng 1.5x thu nhập khu phố',
      tier: 2,
      tierKey: 'middle',
      tierLabel: 'Trung Lưu',
      maxBudgetPerHour: 460,
      incomePerHour: 460,
      rentBonusPerCycle: 24,
      minFurnitureLevel: 2,
      requiredFacilities: [{ id: 'laundry', minLevel: 1, label: 'Tiệm Giặt Sấy Tự Động' }],
      desiredFacilities: ['Tiệm Giặt Sấy Tự Động', 'Khu Ăn Uống & Cà Phê', 'Nội thất Lv.2+'],
      unlockReq: { townLevel: 4, srsLv2: 22 },
      habit: 'visitCafe',
      habitLabel: 'Ngày nào cũng ghé Khu Ăn Uống chấm điểm món',
      bio: 'Sành ăn và lịch thiệp, thích căn phòng tiện nghi Lv.2+ có tiệm giặt ủi giữ áo sơ mi phẳng phiu.',
      hireable: true,
    },

    // ------------------------------------------------------------------------
    // NHÓM THƯỢNG LƯU / VIP (Tier 3) — Ngân sách rất cao (1.050 – 1.450 xu/giờ), Hạng B & A
    // Khó tính: Đòi hỏi có Phòng Gym (Lv.5), Khu Ăn Uống (Lv.3) & Nội thất Lv.3
    // ------------------------------------------------------------------------
    {
      spriteId: 'lady',
      name: 'Thảo Nhi',
      handle: '@nhi.hautefloral',
      job: 'Giám đốc nghệ thuật hoa',
      jobIcon: '💐',
      rank: 'B',
      stars: 4,
      buffMultiplier: 1.55,
      buffLabel: '1.55x',
      buffDesc: 'Trang hoàng cảnh quan tinh tế, thưởng 1.55x độ hài lòng',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1050,
      incomePerHour: 1050,
      rentBonusPerCycle: 40,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      desiredFacilities: ['Phòng Tập Gym & Yoga', 'Khu Ăn Uống & Cà Phê', 'Full Nội thất Lv.3'],
      unlockReq: { townLevel: 4, srsLv2: 26 },
      habit: 'admireTrees',
      habitLabel: 'Hay đứng ngắm cây hoa vỉa hè & uống trà chiều',
      bio: 'Gu thẩm mỹ tinh tế, chỉ hài lòng với nội thất Lv.3 sang trọng kèm Phòng Gym & Khu Ăn Uống.',
      hireable: true,
    },
    {
      spriteId: 'gymCoach',
      name: 'Minh Quân',
      handle: '@quan.ptpro',
      job: 'Huấn luyện viên Gym',
      jobIcon: '🏋️',
      rank: 'B',
      stars: 4,
      buffMultiplier: 1.6,
      buffLabel: '1.6x',
      buffDesc: 'Truyền cảm hứng sống khỏe, nhân 1.6x lợi tức tiện ích Gym',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1100,
      incomePerHour: 1100,
      rentBonusPerCycle: 42,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      desiredFacilities: ['Phòng Tập Gym & Yoga', 'Khu Ăn Uống & Cà Phê', 'Full Nội thất Lv.3'],
      unlockReq: { townLevel: 5, srsLv2: 30 },
      habit: 'jogToGym',
      habitLabel: 'Chạy bộ mỗi ngày tới Phòng Gym & Yoga',
      bio: 'HLV cá nhân cho giới nghệ sĩ, cần Phòng Gym ngay khu phố, Khu Ăn Uống healthy và phòng Lv.3.',
      hireable: true,
    },
    {
      spriteId: 'artist',
      name: 'Hà My',
      handle: '@hamy.atelier',
      job: 'Họa sĩ nổi tiếng',
      jobIcon: '🎨',
      rank: 'A',
      stars: 4,
      buffMultiplier: 1.7,
      buffLabel: '1.7x',
      buffDesc: 'Nâng tầm thẩm mỹ cả khu phố, nhân 1.7x giá trị căn hộ',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1150,
      incomePerHour: 1150,
      rentBonusPerCycle: 44,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      desiredFacilities: ['Phòng Tập Gym & Yoga', 'Khu Ăn Uống & Cà Phê', 'Full Nội thất Lv.3'],
      unlockReq: { townLevel: 5, srsLv2: 35 },
      habit: 'admireTrees',
      habitLabel: 'Hay ngắm cây ngoài phố lấy cảm hứng & ghé Cà Phê',
      bio: 'Tranh triển lãm bán chạy quốc tế, đòi hỏi nội thất nghệ thuật Lv.3 cùng tiện ích Gym & Cà Phê.',
      hireable: true,
    },
    {
      spriteId: 'manager',
      name: 'Chú Thành',
      handle: '@thanh.director',
      job: 'Giám đốc dự án VIP',
      jobIcon: '📊',
      rank: 'A',
      stars: 5,
      buffMultiplier: 1.75,
      buffLabel: '1.75x',
      buffDesc: 'Tư vấn quản lý tài chính, nhân 1.75x dòng tiền thuê',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1200,
      incomePerHour: 1200,
      rentBonusPerCycle: 48,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      desiredFacilities: ['Phòng Tập Gym & Yoga', 'Khu Ăn Uống & Cà Phê', 'Full Nội thất Lv.3'],
      unlockReq: { townLevel: 6, srsLv2: 40 },
      habit: 'jogToGym',
      habitLabel: 'Sáng chạy bộ qua Phòng Gym, chiều ghé Cà Phê',
      bio: 'Phong thái điềm đạm, sẵn sàng chi trả mức thuê Thượng Lưu cho khu phố đủ Gym, Ăn Uống & Lv.3.',
      hireable: true,
    },
    {
      spriteId: 'idol',
      name: 'Yến Vy',
      handle: '@vy.starlight',
      job: 'Ca sĩ nổi tiếng',
      jobIcon: '🎤',
      rank: 'A',
      stars: 5,
      buffMultiplier: 1.85,
      buffLabel: '1.85x',
      buffDesc: 'Hào quang ngôi sao hút khách VIP, nhân 1.85x lợi tức',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1280,
      incomePerHour: 1280,
      rentBonusPerCycle: 50,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      desiredFacilities: ['Phòng Tập Gym & Yoga', 'Khu Ăn Uống & Cà Phê', 'Giường Luxury & Bồn tắm Lv.3'],
      unlockReq: { townLevel: 6, srsLv2: 45 },
      habit: 'jogToGym',
      habitLabel: 'Hay tập Yoga ở Phòng Gym & nhâm nhi trà chiều',
      bio: 'Lịch diễn bận rộn nên yêu cầu phòng tắm bọt & giường Luxury Lv.3 cùng Phòng Gym giữ dáng.',
      hireable: true,
    },
    {
      spriteId: 'vipBusinessman',
      name: 'Đức Anh',
      handle: '@ducanh.vip',
      job: 'Doanh nhân VIP',
      jobIcon: '💎',
      rank: 'A',
      stars: 5,
      buffMultiplier: 2.0,
      buffLabel: '2.0x',
      buffDesc: 'Đầu tư mạnh tay nhất phố, nhân 2.0x doanh thu phòng',
      tier: 3,
      tierKey: 'vip',
      tierLabel: 'Thượng Lưu · VIP',
      maxBudgetPerHour: 1450,
      incomePerHour: 1450,
      rentBonusPerCycle: 58,
      minFurnitureLevel: 3,
      requiredFacilities: [
        { id: 'gym', minLevel: 1, label: 'Phòng Tập Gym & Yoga' },
        { id: 'cafe', minLevel: 1, label: 'Khu Ăn Uống & Cà Phê' },
      ],
      desiredFacilities: ['Phòng Tập Gym & Yoga', 'Khu Ăn Uống & Cà Phê', 'Full Nội thất Luxury Lv.3'],
      unlockReq: { townLevel: 7, srsLv2: 55 },
      habit: 'jogToGym',
      habitLabel: 'Sáng chạy bộ tới Phòng Gym, chiều ghé Cà Phê',
      bio: 'Doanh nhân thành đạt, ngân sách thuê cực thoáng nhưng chỉ chọn căn hộ nội thất đỉnh cao Lv.3.',
      hireable: true,
    },

    // ------------------------------------------------------------------------
    // NHÂN VẬT CHÍNH: CHỦ NHÀ (Đủ bộ 18/18 sprites.js — Thẻ Sưu Tầm Huyền Thoại)
    // ------------------------------------------------------------------------
    {
      spriteId: 'landlord',
      name: 'Chủ Nhà',
      handle: '@cozy.landlord',
      job: 'Chủ khu phố Cozy Town',
      jobIcon: '🔑',
      rank: 'A',
      stars: 5,
      buffMultiplier: 2.0,
      buffLabel: '2.0x',
      buffDesc: 'Huy hiệu Chủ Trọ Huyền Thoại — nhân đôi cảm hứng học tập',
      tier: 3,
      tierKey: 'owner',
      tierLabel: 'Chủ Trọ',
      maxBudgetPerHour: 9999,
      incomePerHour: 9999,
      rentBonusPerCycle: 0,
      minFurnitureLevel: 1,
      requiredFacilities: [],
      desiredFacilities: ['Toàn bộ tiện ích Cozy Town', 'Thói quen ôn từ vựng mỗi ngày'],
      unlockReq: { townLevel: 8, srsLv2: 65 },
      habit: 'admireTrees',
      habitLabel: 'Dạo phố chăm sóc cư dân & thu tiền thuê',
      bio: 'Người xây dựng thị trấn khu trọ ấm áp kết hợp học từ vựng mỗi ngày.',
      hireable: false,
      isPlayer: true,
    },
  ];

  const HIREABLE_PROFILES = RESIDENT_PROFILES.filter((p) => p.hireable !== false);
  const PROFILE_MAP = new Map(RESIDENT_PROFILES.map((p) => [p.spriteId, p]));

  const RESIDENTS_CONFIG = {
    storageKey: 'cozy_apt_residents_v1',
    gameMinutesPerRealSec: 7.5, // ~3.2 phút = 1 ngày đêm trọn vẹn trong game
    walkSpeedTiles: 1.55,       // Tốc độ đi bộ trên bản đồ 2.5D (ô/giây)
    jogSpeedTiles: 2.55,        // Tốc độ chạy bộ tới Phòng Gym (ô/giây)
    overBudgetTickSec: 12,      // Cứ 12 giây quá sức chi trả -> giảm dần độ hài lòng (-1♥)
    feedIntervalSec: 28,
    maxFeedPosts: 36,
    candidatesPerRoom: 4,
  };

  // ==========================================================================
  // 2. BỘ LƯU TRỮ RIÊNG (cozy_apt_residents_v1) — BẢO TOÀN 100% LOCALSTORAGE CŨ
  // ==========================================================================
  function createDefaultResidentStorage() {
    // Khởi tạo 3 căn nhà mở sẵn ở Lv.1 bằng nhóm Tiết Kiệm (Bé Thảo, Khánh Duy, Tuấn Kiệt)
    // => Tiến trình Sổ Công Dân khởi đầu tự nhiên ở mức 3/18
    return {
      knownLotIds: ['house_101', 'house_102', 'house_103'],
      houseTenants: {
        house_101: 'student',  // Bé Thảo (tối đa 150 xu/h)
        house_102: 'cozyguy',  // Khánh Duy (tối đa 145 xu/h)
        house_103: 'handyman', // Tuấn Kiệt (tối đa 165 xu/h)
      },
      recruitedIds: ['student', 'cozyguy', 'handyman'],
      // feeWaivers[lotId] = { capPerHour: number, rawRentAtWaiver: number }
      feeWaivers: {},
      gameMinutes: 8 * 60 + 45,
      feedPosts: [],
      unreadCount: 0,
      candidatePools: {},
      moveInMap: {},
    };
  }

  function loadResidentStorage() {
    const def = createDefaultResidentStorage();
    try {
      const raw = localStorage.getItem(RESIDENTS_CONFIG.storageKey);
      if (!raw) return def;
      const p = JSON.parse(raw);
      const houseTenants =
        p.houseTenants && typeof p.houseTenants === 'object'
          ? { ...def.houseTenants, ...p.houseTenants }
          : def.houseTenants;

      const activeIds = Object.values(houseTenants).filter((id) => id && PROFILE_MAP.has(id));
      const storedRecruited = Array.isArray(p.recruitedIds)
        ? p.recruitedIds.filter((id) => PROFILE_MAP.has(id))
        : [];
      const recruitedIds = Array.from(new Set([...storedRecruited, ...activeIds]));

      return {
        knownLotIds: Array.isArray(p.knownLotIds) ? p.knownLotIds : def.knownLotIds,
        houseTenants,
        recruitedIds,
        feeWaivers: p.feeWaivers && typeof p.feeWaivers === 'object' ? p.feeWaivers : {},
        gameMinutes: Number.isFinite(p.gameMinutes) ? p.gameMinutes : def.gameMinutes,
        feedPosts: Array.isArray(p.feedPosts) ? p.feedPosts.slice(0, RESIDENTS_CONFIG.maxFeedPosts) : [],
        unreadCount: Number.isFinite(p.unreadCount) ? p.unreadCount : 0,
        candidatePools: p.candidatePools && typeof p.candidatePools === 'object' ? p.candidatePools : {},
        moveInMap: p.moveInMap && typeof p.moveInMap === 'object' ? p.moveInMap : {},
      };
    } catch {
      return def;
    }
  }

  let resData = loadResidentStorage();

  function saveResidentStorage() {
    try {
      localStorage.setItem(RESIDENTS_CONFIG.storageKey, JSON.stringify(resData));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. CẦU NỐI DỮ LIỆU 2.5D VỚI BUILDING.JS, TOWN-MAP.JS, UPGRADES.JS & SRS.JS
  // ==========================================================================
  function getLots() {
    return global.BUILDING_CONFIG?.lotTemplates || [];
  }

  function getTownLevel() {
    return global.TOWN_STATE?.level || global.BuildingEngine?.getTownState?.()?.level || 1;
  }

  function isLotUnlocked(lot) {
    const ts = global.TOWN_STATE || global.BuildingEngine?.getTownState?.();
    if (!ts) return lot.unlockLevel <= 1;
    return (Array.isArray(ts.unlockedLots) && ts.unlockedLots.includes(lot.id)) || ts.level >= lot.unlockLevel;
  }

  function getUnlockedLots() {
    return getLots().filter(isLotUnlocked);
  }

  function isoToWorld(gx, gy) {
    if (global.BuildingEngine && typeof global.BuildingEngine.isoToWorld === 'function') {
      return global.BuildingEngine.isoToWorld(gx, gy);
    }
    return { x: (gx - gy) * 46, y: (gx + gy) * 23 };
  }

  function getHouseTenantId(lotId) {
    if (Object.prototype.hasOwnProperty.call(resData.houseTenants, lotId)) {
      return resData.houseTenants[lotId];
    }
    return null;
  }

  function findLotByTenant(spriteId) {
    for (const lot of getUnlockedLots()) {
      if (getHouseTenantId(lot.id) === spriteId) return lot;
    }
    for (const [lotId, tid] of Object.entries(resData.houseTenants || {})) {
      if (tid === spriteId) {
        return getLots().find((l) => l.id === lotId) || { id: lotId, code: getLotCode(lotId) };
      }
    }
    return null;
  }

  // Đếm số từ vựng đạt SRS Cấp 2+ từ srs.js (tương thích đa cấu trúc, KHÔNG ghi đè localStorage)
  function extractWordsArray(source) {
    if (!source) return null;
    if (Array.isArray(source)) return source;
    if (typeof source === 'object') {
      for (const k of ['words', 'cards', 'vocab', 'vocabulary', 'items', 'deck', 'list']) {
        if (Array.isArray(source[k])) return source[k];
      }
      const vals = Object.values(source);
      if (vals.length && vals.every((v) => v && typeof v === 'object' && ('term' in v || 'word' in v || 'front' in v || 'level' in v || 'box' in v || 'srsLevel' in v))) {
        return vals;
      }
    }
    return null;
  }

  function getWordSrsLevel(w) {
    if (!w || typeof w !== 'object') return 0;
    const raw =
      w.srsLevel ??
      w.level ??
      w.box ??
      w.stage ??
      w.step ??
      w.reps ??
      w.repetitions ??
      w.streak ??
      0;
    const num = Number(raw);
    return Number.isFinite(num) ? num : 0;
  }

  function getSrsLevel2Count() {
    // 1. Ưu tiên gọi API chính thức từ window.SRS hoặc window.CozyBridge
    try {
      const srsObj = global.SRS || global.CozySRS;
      if (srsObj) {
        if (typeof srsObj.getLevel2Count === 'function') {
          const n = Number(srsObj.getLevel2Count());
          if (Number.isFinite(n)) return n;
        }
        const rawList =
          (typeof srsObj.getAllWords === 'function' && srsObj.getAllWords()) ||
          (typeof srsObj.getWords === 'function' && srsObj.getWords()) ||
          (typeof srsObj.getCards === 'function' && srsObj.getCards()) ||
          (typeof srsObj.getState === 'function' && srsObj.getState()) ||
          srsObj.words ||
          srsObj.cards ||
          srsObj.deck;
        const arr = extractWordsArray(rawList);
        if (arr) return arr.filter((w) => getWordSrsLevel(w) >= 2).length;
      }
    } catch {
      /* fallback */
    }

    try {
      const bridge = global.CozyBridge;
      if (bridge) {
        const rawList =
          (typeof bridge.getWords === 'function' && bridge.getWords()) ||
          (typeof bridge.getVocab === 'function' && bridge.getVocab()) ||
          (typeof bridge.getState === 'function' && bridge.getState());
        const arr = extractWordsArray(rawList);
        if (arr) return arr.filter((w) => getWordSrsLevel(w) >= 2).length;
      }
    } catch {
      /* fallback */
    }

    // 2. Đọc chỉ-đọc từ các khóa localStorage phổ biến của srs.js
    const candidateKeys = [
      'cozy_apt_srs_v1',
      'cozy_srs_words',
      'cozy_srs_v1',
      'cozy_vocab_v1',
      'cozy_vocab',
      'srs_words',
      'vocab_cards',
      'flashcards',
    ];
    try {
      for (const key of candidateKeys) {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        const arr = extractWordsArray(parsed);
        if (arr && arr.length) {
          return arr.filter((w) => getWordSrsLevel(w) >= 2).length;
        }
      }
    } catch {
      /* ignore */
    }
    return 0;
  }

  // Kiểm tra trạng thái mở khóa & tiến trình Sổ Công Dân
  function isCitizenUnlocked(spriteId) {
    if (!PROFILE_MAP.has(spriteId)) return false;
    if (Array.isArray(resData.recruitedIds) && resData.recruitedIds.includes(spriteId)) {
      return true;
    }
    return Object.values(resData.houseTenants || {}).includes(spriteId);
  }

  function checkCitizenUnlockProgress(profile) {
    const req = profile.unlockReq || { townLevel: 1, srsLv2: 0 };
    const curTown = getTownLevel();
    const curSrs = getSrsLevel2Count();
    const townMet = curTown >= (req.townLevel || 1);
    const srsMet = (req.srsLv2 || 0) > 0 && curSrs >= req.srsLv2;
    const readyToUnlock = townMet || srsMet;
    return {
      reqTown: req.townLevel || 1,
      reqSrs: req.srsLv2 || 0,
      curTown,
      curSrs,
      townMet,
      srsMet,
      readyToUnlock,
    };
  }

  function unlockCitizenInBook(spriteId, silent = false) {
    const profile = PROFILE_MAP.get(spriteId);
    if (!profile) return false;
    if (!Array.isArray(resData.recruitedIds)) resData.recruitedIds = [];
    if (!resData.recruitedIds.includes(spriteId)) {
      resData.recruitedIds.push(spriteId);
      saveResidentStorage();
      updateCitizenBookBadge();
      if (!silent) {
        global.CozyBridge?.toast(`🎉 Đã mở khóa hồ sơ ${profile.name} (${profile.rank} · ${profile.stars}★) trong Sổ Công Dân!`, 'sage');
      }
      return true;
    }
    return false;
  }

  function getCollectionProgress() {
    const total = RESIDENT_PROFILES.length;
    const unlocked = RESIDENT_PROFILES.filter((p) => isCitizenUnlocked(p.spriteId)).length;
    const readyCount = RESIDENT_PROFILES.filter(
      (p) => !isCitizenUnlocked(p.spriteId) && checkCitizenUnlockProgress(p).readyToUnlock
    ).length;
    return {
      unlocked,
      total,
      pct: total > 0 ? Math.round((unlocked / total) * 100) : 0,
      readyCount,
    };
  }

  function getHouseFurnitureLevels(lotId) {
    const up = global.UpgradesEngine?.getState?.();
    const furn = up?.houses?.[lotId]?.furniture;
    if (furn) {
      return {
        bed: furn.bed || 1,
        kitchen: furn.kitchen || 1,
        study: furn.study || 1,
        bath: furn.bath || 1,
      };
    }
    return { bed: 1, kitchen: 1, study: 1, bath: 1 };
  }

  function getHouseMinFurnitureLevel(lotId) {
    const f = getHouseFurnitureLevels(lotId);
    return Math.min(f.bed, f.kitchen, f.study, f.bath);
  }

  function getHouseAvgFurnitureLevel(lotId) {
    const f = getHouseFurnitureLevels(lotId);
    return (f.bed + f.kitchen + f.study + f.bath) / 4;
  }

  function isTownFacilityAvailable(facId, minLevel = 1) {
    if (global.TOWN_MAP_CONFIG && global.TownMapEngine) {
      const fac = global.TOWN_MAP_CONFIG.facilities.find((f) => f.id === facId);
      if (!fac) return true;
      if (!global.TownMapEngine.isFacilityUnlocked(fac)) return false;
      const lv = global.TownMapEngine.getState()?.facilities?.[facId]?.level || 1;
      return lv >= minLevel;
    }
    // Dự phòng nếu chưa gắn town-map.js
    const unlockMap = { reception: 1, laundry: 2, cafe: 3, gym: 5 };
    return getTownLevel() >= (unlockMap[facId] || 1);
  }

  function checkCandidateEligibility(profile, lotId) {
    const missing = [];

    // 1. Kiểm tra tiện ích thị trấn yêu cầu
    for (const req of profile.requiredFacilities || []) {
      if (!isTownFacilityAvailable(req.id, req.minLevel || 1)) {
        missing.push(req.label);
      }
    }

    // 2. Kiểm tra cấp độ nội thất trong phòng (Lv.2+ cho Trung Lưu, Lv.3 cho Thượng Lưu/VIP)
    const minNeeded = profile.minFurnitureLevel || 1;
    if (minNeeded >= 2 && lotId) {
      const f = getHouseFurnitureLevels(lotId);
      const countAtLevel = [f.bed, f.kitchen, f.study, f.bath].filter((lv) => lv >= minNeeded).length;
      // Trung Lưu cần ít nhất 2 món đạt Lv.2+, Thượng Lưu/VIP khó tính đòi hỏi tất cả 4 món đạt Lv.3
      const requiredCount = minNeeded >= 3 ? 4 : 2;
      if (countAtLevel < requiredCount) {
        missing.push(
          minNeeded >= 3
            ? `Nội thất phòng Lv.3 (${countAtLevel}/4 món)`
            : `Nội thất Lv.2+ (${countAtLevel}/2 món)`
        );
      }
    }

    return {
      ok: missing.length === 0,
      missing,
    };
  }

  // Giá thuê niêm yết của căn nhà (xu/giờ) dựa trên nội thất + tiện ích
  function getRawHouseRentPerHour(lotId) {
    if (global.UpgradesEngine && typeof global.UpgradesEngine.getHouseRentPerHour === 'function') {
      return global.UpgradesEngine.getHouseRentPerHour(lotId);
    }
    const f = getHouseFurnitureLevels(lotId);
    const base = 40 + (f.bed + f.kitchen + f.study + f.bath) * 20;
    const boost = global.TownMapEngine?.getTotalRentBoostPct?.() || 0;
    return Math.round(base * (1 + boost / 100));
  }

  /**
   * Kiểm tra cơ chế "Giá thuê vượt quá khả năng chi trả" cho 1 căn nhà
   */
  function getBudgetStatus(lotId) {
    const tenantId = getHouseTenantId(lotId);
    const profile = tenantId ? PROFILE_MAP.get(tenantId) : null;
    const rawRent = getRawHouseRentPerHour(lotId);

    if (!profile) {
      return {
        hasTenant: false,
        rawRent,
        effectiveRent: 0,
        maxBudget: 0,
        overBudget: false,
        waiverActive: false,
      };
    }

    const waiver = resData.feeWaivers[lotId];
    // Nếu chủ nhà đã bấm "Giảm bớt phụ phí giữ khách" ở mức giá hiện tại -> giữ giá đúng bằng ngân sách tối đa
    const waiverValid = Boolean(waiver && rawRent <= waiver.rawRentAtWaiver && waiver.tenantId === tenantId);
    const effectiveRent = waiverValid ? Math.min(rawRent, profile.maxBudgetPerHour) : rawRent;
    const overBudget = effectiveRent > profile.maxBudgetPerHour;

    return {
      hasTenant: true,
      profile,
      rawRent,
      effectiveRent,
      maxBudget: profile.maxBudgetPerHour,
      overBudget,
      waiverActive: waiverValid,
      excess: Math.max(0, effectiveRent - profile.maxBudgetPerHour),
    };
  }

  function waiveExtraFees(lotId) {
    const status = getBudgetStatus(lotId);
    if (!status.hasTenant || !status.profile) return false;

    resData.feeWaivers[lotId] = {
      tenantId: status.profile.spriteId,
      capPerHour: status.profile.maxBudgetPerHour,
      rawRentAtWaiver: status.rawRent,
      at: Date.now(),
    };
    saveResidentStorage();

    // Cộng lại +2♥ cảm ơn chủ nhà tốt bụng giảm phụ phí
    const cur = global.CozyBridge?.getState?.();
    if (cur) {
      global.CozyBridge.updateState({ hearts: cur.hearts + 2 });
    }

    publishFeedPost({
      spriteId: status.profile.spriteId,
      roomId: getLotCode(lotId),
      mood: 'praise',
      text: `Thương chủ nhà quá trời! Biết mình còn eo hẹp nên đã giảm phụ phí giữ nguyên ${status.profile.maxBudgetPerHour} xu/h cho ${getLotCode(lotId)}. Mãi ủng hộ khu trọ này! 💖🏡`,
    });

    global.CozyBridge?.toast(
      `Đã giảm phụ phí giữ ${status.profile.name} ở mức ${status.profile.maxBudgetPerHour} xu/h (+2♥)!`,
      'sage'
    );
    refreshHouseCardTenantSection();
    return true;
  }

  function getLotCode(lotId) {
    const lot = getLots().find((l) => l.id === lotId);
    return lot ? lot.code : lotId;
  }

  // ==========================================================================
  // 4. LỊCH TRÌNH & THÓI QUEN SINH HOẠT TRÊN BẢN ĐỒ 2.5D (CHẠY BỘ GYM, GHÉ QUÁN, NGẮM CÂY)
  // ==========================================================================
  const scheduledActors = new Map(); // Map<lotId, Actor25D>
  const overBudgetNotified = new Set();
  let overBudgetHeartTimer = 0;
  let feedTimer = 14;
  let clockSaveTimer = 0;
  let bookBadgeTimer = 0;
  let animClock = 0;

  function getTimeInfo() {
    const mins = ((resData.gameMinutes % 1440) + 1440) % 1440;
    const hour = Math.floor(mins / 60);
    const minute = Math.floor(mins % 60);
    const hh = String(hour).padStart(2, '0');
    const mm = String(minute).padStart(2, '0');
    let period = 'Sáng';
    let icon = '☀';
    if (hour >= 22 || hour < 5) { period = 'Đêm'; icon = '🌙'; }
    else if (hour < 11) { period = 'Sáng'; icon = '☀'; }
    else if (hour < 14) { period = 'Trưa'; icon = '🌤'; }
    else if (hour < 18) { period = 'Chiều'; icon = '⛅'; }
    else { period = 'Tối'; icon = '🌆'; }
    return { hour, minute, text: `${hh}:${mm}`, period, icon };
  }

  function getLotDoorPoint(lot) {
    const midX = lot.gx + lot.w * 0.5;
    return lot.doorSide === 'north'
      ? { gx: midX, gy: lot.gy - 0.6 }
      : { gx: midX, gy: lot.gy + lot.d + 0.6 };
  }

  function getHouseSpot(lot, spot) {
    switch (spot) {
      case 'bed':     return { gx: lot.gx + 0.85, gy: lot.gy + 0.72 };
      case 'study':   return { gx: lot.gx + 2.25, gy: lot.gy + 0.92 };
      case 'kitchen': return { gx: lot.gx + lot.w - 0.65, gy: lot.gy + 1.85 };
      case 'bath':    return { gx: lot.gx + 0.58, gy: lot.gy + lot.d - 0.72 };
      default:        return { gx: lot.gx + lot.w * 0.5, gy: lot.gy + lot.d * 0.56 };
    }
  }

  function getFacilitySidewalkSpot(facId) {
    const facs = global.TOWN_MAP_CONFIG?.facilities || [];
    const f = facs.find((item) => item.id === facId);
    if (f) {
      const gx = f.walkwaySide === 'east' ? f.gx + f.w + 0.72 : f.gx - 0.72;
      const gy = f.gy + f.d * 0.55;
      return { gx, gy };
    }
    const fallback = {
      reception: { gx: 12.9, gy: 1.35 },
      laundry:   { gx: 12.9, gy: 15.1 },
      cafe:      { gx: 15.65, gy: 1.35 },
      gym:       { gx: 15.65, gy: 15.1 },
    };
    return fallback[facId] || { gx: 12.9, gy: 6.8 };
  }

  function pickSidewalkTreeSpot() {
    const spots = global.TOWN_MAP_CONFIG?.sidewalkTreeSpots;
    if (Array.isArray(spots) && spots.length) {
      const avenueTrees = spots.filter((s) => Math.abs(s.gy - 6.08) < 0.3 || Math.abs(s.gy - 10.12) < 0.3);
      const list = avenueTrees.length ? avenueTrees : spots;
      const pick = list[Math.floor(Math.random() * list.length)];
      return {
        gx: pick.gx,
        gy: pick.gy < 8 ? 6.72 : 9.45,
      };
    }
    return { gx: 4.5 + Math.random() * 7, gy: 6.75 };
  }

  /**
   * Tạo lộ trình 2.5D tự nhiên theo đường phố & vỉa hè (không đi xuyên qua các nhà khác)
   */
  function buildTownWaypoints(actor, destGx, destGy, homeLot, isInsideHomeDest) {
    const waypoints = [];
    const curInside =
      actor.gx >= homeLot.gx &&
      actor.gx <= homeLot.gx + homeLot.w &&
      actor.gy >= homeLot.gy &&
      actor.gy <= homeLot.gy + homeLot.d;

    const door = getLotDoorPoint(homeLot);
    const homeSidewalkY = homeLot.doorSide === 'north' ? 9.42 : 6.78;
    const destSidewalkY = destGy < 8.1 ? 6.78 : 9.42;

    if (curInside && !isInsideHomeDest) {
      waypoints.push({ gx: door.gx, gy: door.gy });
      waypoints.push({ gx: door.gx, gy: homeSidewalkY });
    }

    if (!isInsideHomeDest) {
      const needCrossRoadBranch = Math.abs(destGy - 6.78) > 1.2 && Math.abs(destGy - 9.42) > 1.2;
      if (needCrossRoadBranch) {
        const branchX = destGx > 14.3 ? 15.55 : 13.05;
        waypoints.push({ gx: branchX, gy: homeSidewalkY });
        waypoints.push({ gx: branchX, gy: destGy });
      } else {
        if (Math.abs(destSidewalkY - homeSidewalkY) > 0.5) {
          waypoints.push({ gx: 13.05, gy: homeSidewalkY });
          waypoints.push({ gx: 13.05, gy: destSidewalkY });
        }
      }
      waypoints.push({ gx: destGx, gy: destGy });
      return waypoints;
    }

    // Đích nằm bên trong nhà
    if (!curInside) {
      const curBranch = Math.abs(actor.gy - 6.78) > 1.4 && Math.abs(actor.gy - 9.42) > 1.4;
      if (curBranch) {
        const branchX = actor.gx > 14.3 ? 15.55 : 13.05;
        waypoints.push({ gx: branchX, gy: homeSidewalkY });
      }
      waypoints.push({ gx: door.gx, gy: homeSidewalkY });
      waypoints.push({ gx: door.gx, gy: door.gy });
    }
    waypoints.push({ gx: destGx, gy: destGy });
    return waypoints;
  }

  function pickHabitGoal(lot, profile) {
    const { hour } = getTimeInfo();

    // 22:00 – 06:00: Về giường ngủ ngon
    if (hour >= 22 || hour < 6) {
      const p = getHouseSpot(lot, 'bed');
      return {
        ...p,
        insideHome: true,
        pose: 'sleep',
        icon: '💤',
        jogging: false,
        label: 'Đang ngủ ngon trên giường',
        duration: 9 + Math.random() * 6,
      };
    }

    // 58% thời gian ban ngày thực hiện THÓI QUEN ĐẶC TRƯNG ngoài bản đồ thị trấn
    if (Math.random() < 0.58) {
      const habit = profile.habit || 'admireTrees';

      if (habit === 'jogToGym') {
        if (isTownFacilityAvailable('gym', 1)) {
          const gymPt = getFacilitySidewalkSpot('gym');
          return {
            ...gymPt,
            insideHome: false,
            pose: 'idle',
            icon: '🏋️',
            jogging: true,
            label: 'Chạy bộ tới Phòng Tập Gym & Yoga',
            duration: 7 + Math.random() * 5,
          };
        }
        return {
          gx: 2.0 + Math.random() * 10,
          gy: Math.random() < 0.5 ? 6.78 : 9.42,
          insideHome: false,
          pose: 'idle',
          icon: '🏃',
          jogging: true,
          label: 'Đang chạy bộ rèn thể lực dọc vỉa hè',
          duration: 4 + Math.random() * 3,
        };
      }

      if (habit === 'visitCafe') {
        const targetFac = isTownFacilityAvailable('cafe', 1) ? 'cafe' : 'reception';
        const pt = getFacilitySidewalkSpot(targetFac);
        return {
          ...pt,
          insideHome: false,
          pose: 'idle',
          icon: targetFac === 'cafe' ? '☕' : '🥐',
          jogging: false,
          label: targetFac === 'cafe'
            ? 'Đang ghé Khu Ăn Uống & Cà Phê thưởng thức đồ uống'
            : 'Ghé góc ăn sáng bình dân gần Quầy Lễ Tân',
          duration: 8 + Math.random() * 5,
        };
      }

      if (habit === 'visitLaundry') {
        const targetFac = isTownFacilityAvailable('laundry', 1) ? 'laundry' : 'reception';
        const pt = getFacilitySidewalkSpot(targetFac);
        return {
          ...pt,
          insideHome: false,
          pose: 'idle',
          icon: targetFac === 'laundry' ? '🫧' : '📦',
          jogging: false,
          label: targetFac === 'laundry'
            ? 'Đang ghé Tiệm Giặt Sấy Tự Động lấy đồ thơm tho'
            : 'Đi dạo ghé Quầy Lễ Tân & Trạm Giao Hàng',
          duration: 7 + Math.random() * 5,
        };
      }

      if (habit === 'visitReception') {
        const pt = getFacilitySidewalkSpot('reception');
        return {
          ...pt,
          insideHome: false,
          pose: 'idle',
          icon: '📦',
          jogging: false,
          label: 'Ghé Quầy Lễ Tân & Trạm Giao Hàng nhận bưu kiện',
          duration: 7 + Math.random() * 4,
        };
      }

      const treePt = pickSidewalkTreeSpot();
      const treeIcons = { pine: '🌲', sakura: '🌸', pastelCream: '🍦', flowerBush: '🌼' };
      const curTree = global.TownMapEngine?.getTreeStyle?.() || 'pine';
      return {
        ...treePt,
        insideHome: false,
        pose: 'idle',
        icon: treeIcons[curTree] || '🌿',
        jogging: false,
        label: 'Đang đứng ngắm hàng cây cảnh dọc vỉa hè',
        duration: 7 + Math.random() * 5,
      };
    }

    // 42% thời gian còn lại: sinh hoạt ấm cúng bên trong căn nhà
    const roomActivities = [
      { spot: 'study', pose: 'sit', icon: '📖', label: 'Đang đọc sách & làm việc tại bàn học' },
      { spot: 'kitchen', pose: 'idle', icon: '🍳', label: 'Đang chuẩn bị bữa ăn ở góc bếp' },
      { spot: 'bath', pose: 'idle', icon: '🛁', label: 'Đang thư giãn ở phòng tắm' },
      { spot: 'center', pose: 'idle', icon: '✨', label: 'Đang thư giãn trong căn nhà' },
    ];
    const pick = roomActivities[Math.floor(Math.random() * roomActivities.length)];
    const pt = getHouseSpot(lot, pick.spot);
    return {
      ...pt,
      insideHome: true,
      pose: pick.pose,
      icon: pick.icon,
      jogging: false,
      label: pick.label,
      duration: 7 + Math.random() * 5,
    };
  }

  function ensureActorForLot(lot) {
    const tenantId = getHouseTenantId(lot.id);
    if (!tenantId) {
      scheduledActors.delete(lot.id);
      return null;
    }

    let actor = scheduledActors.get(lot.id);
    if (!actor || actor.spriteId !== tenantId) {
      const start = getHouseSpot(lot, 'center');
      const wp = isoToWorld(start.gx, start.gy);
      const profile = PROFILE_MAP.get(tenantId) || HIREABLE_PROFILES[0];
      actor = {
        lotId: lot.id,
        roomId: lot.code,
        spriteId: tenantId,
        gx: start.gx,
        gy: start.gy,
        x: wp.x,
        y: wp.y,
        floor: 0,
        inElevator: false,
        facingLeft: false,
        pose: 'idle',
        icon: '✨',
        jogging: false,
        activityLabel: 'Đang ổn định chỗ ở mới',
        queue: [],
        stayTimer: 1.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      };
      const firstGoal = pickHabitGoal(lot, profile);
      actor.pendingGoal = firstGoal;
      actor.jogging = Boolean(firstGoal.jogging);
      actor.queue = buildTownWaypoints(actor, firstGoal.gx, firstGoal.gy, lot, firstGoal.insideHome);
      scheduledActors.set(lot.id, actor);
    }
    return actor;
  }

  function updateResidents(dt) {
    // Cập nhật nhẹ chấm báo mở khóa Sổ Công Dân mỗi 2.5s
    bookBadgeTimer += dt;
    if (bookBadgeTimer >= 2.5) {
      bookBadgeTimer = 0;
      updateCitizenBookBadge();
    }

    const unlockedLots = getUnlockedLots();
    if (!unlockedLots.length) return;

    // 1. Đồng hồ khung giờ trong game
    resData.gameMinutes = (resData.gameMinutes + dt * RESIDENTS_CONFIG.gameMinutesPerRealSec) % 1440;
    clockSaveTimer += dt;
    if (clockSaveTimer >= 6) {
      clockSaveTimer = 0;
      saveResidentStorage();
    }
    updateClockPill();

    // 2. Phát hiện lô nhà mới tháo rào chắn -> để trống sẵn cho Chủ nhà tự tuyển ứng viên
    for (const lot of unlockedLots) {
      if (!resData.knownLotIds.includes(lot.id)) {
        resData.knownLotIds.push(lot.id);
        if (!Object.prototype.hasOwnProperty.call(resData.houseTenants, lot.id)) {
          resData.houseTenants[lot.id] = null;
        }
        saveResidentStorage();
      }
    }

    // 3. Cập nhật vị trí 2.5D & kiểm tra quá sức chi trả cho từng nhà
    let anyOverBudget = false;
    const activeLotIds = new Set();

    for (const lot of unlockedLots) {
      activeLotIds.add(lot.id);
      const tenantId = getHouseTenantId(lot.id);

      // Phòng trống: giữ tiền thuê chờ thu = 0
      if (!tenantId) {
        const upHouse = global.UpgradesEngine?.getState?.()?.houses?.[lot.id];
        if (upHouse && (upHouse.pendingRent > 0 || upHouse.pendingStacks > 0)) {
          upHouse.pendingRent = 0;
          upHouse.pendingStacks = 0;
          upHouse.rentTimer = 0;
        }
        scheduledActors.delete(lot.id);
        overBudgetNotified.delete(lot.id);
        continue;
      }

      const profile = PROFILE_MAP.get(tenantId);
      const budget = getBudgetStatus(lot.id);

      if (budget.overBudget) {
        anyOverBudget = true;
        if (!overBudgetNotified.has(lot.id)) {
          overBudgetNotified.add(lot.id);
          global.CozyBridge?.toast(
            `💸 Giá thuê ${lot.code} (${budget.effectiveRent} xu/h) đang vượt ngân sách của ${profile.name} (tối đa ${budget.maxBudget} xu/h)!`,
            'peach'
          );
          publishFeedPost({
            spriteId: profile.spriteId,
            roomId: lot.code,
            mood: 'feedback',
            text: `Phòng ${lot.code} nâng cấp đẹp lung linh thật, nhưng giá thuê ${budget.effectiveRent} xu/h đang vượt quá ngân sách ${budget.maxBudget} xu/h của mình rồi chủ nhà ơi 💸😅`,
          });
          refreshHouseCardTenantSection();
        }
      } else {
        overBudgetNotified.delete(lot.id);
      }

      const actor = ensureActorForLot(lot);
      if (!actor || !profile) continue;

      if (actor.queue.length > 0) {
        const wp = actor.queue[0];
        const dx = wp.gx - actor.gx;
        const dy = wp.gy - actor.gy;
        const dist = Math.hypot(dx, dy);
        const spd = actor.jogging ? RESIDENTS_CONFIG.jogSpeedTiles : RESIDENTS_CONFIG.walkSpeedTiles;

        if (dist <= spd * dt + 0.05) {
          actor.gx = wp.gx;
          actor.gy = wp.gy;
          actor.queue.shift();
          if (actor.queue.length === 0 && actor.pendingGoal) {
            actor.pose = actor.pendingGoal.pose;
            actor.icon = actor.pendingGoal.icon;
            actor.activityLabel = actor.pendingGoal.label;
            actor.stayTimer = actor.pendingGoal.duration;
            actor.jogging = false;
          }
        } else {
          const prevW = isoToWorld(actor.gx, actor.gy);
          actor.gx += (dx / dist) * spd * dt;
          actor.gy += (dy / dist) * spd * dt;
          const nextW = isoToWorld(actor.gx, actor.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.05) actor.facingLeft = nextW.x < prevW.x;
          actor.pose = 'walk';
          actor.icon = actor.jogging ? '🏃' : (actor.pendingGoal?.icon || '🚶');
        }
      } else {
        actor.stayTimer -= dt;
        if (actor.stayTimer <= 0) {
          const nextGoal = pickHabitGoal(lot, profile);
          actor.pendingGoal = nextGoal;
          actor.jogging = Boolean(nextGoal.jogging);
          actor.queue = buildTownWaypoints(actor, nextGoal.gx, nextGoal.gy, lot, nextGoal.insideHome);
        }
      }

      const curW = isoToWorld(actor.gx, actor.gy);
      actor.x = curW.x;
      actor.y = curW.y;
    }

    for (const id of scheduledActors.keys()) {
      if (!activeLotIds.has(id)) scheduledActors.delete(id);
    }

    // 4. Giảm dần độ hài lòng khi có cư dân bị quá sức chi trả
    if (anyOverBudget) {
      overBudgetHeartTimer += dt;
      if (overBudgetHeartTimer >= RESIDENTS_CONFIG.overBudgetTickSec) {
        overBudgetHeartTimer = 0;
        const bridge = global.CozyBridge?.getState?.();
        if (bridge && bridge.hearts > 15) {
          global.CozyBridge.updateState({ hearts: Math.max(15, bridge.hearts - 1) });
        }
      }
    } else {
      overBudgetHeartTimer = 0;
    }

    // 5. Định kỳ đăng tin đời thường lên Bảng Tin Phố Trọ
    feedTimer -= dt;
    if (feedTimer <= 0) {
      feedTimer = RESIDENTS_CONFIG.feedIntervalSec + Math.random() * 14;
      generateContextualPost(false);
    }
  }

  // ==========================================================================
  // 5. VẼ CƯ DÂN 2.5D, ICON CẢM XÚC & BONG BÓNG CẢNH BÁO "💸 Quá sức chi trả!"
  // ==========================================================================
  let origGetSprite = null;
  let emptySpriteCanvas = null;
  let resInRender = false;
  let resRendering = false;
  let resSaveDepth = 0;

  function getEmptySprite() {
    if (!emptySpriteCanvas && typeof document !== 'undefined') {
      emptySpriteCanvas = document.createElement('canvas');
      emptySpriteCanvas.width = 2;
      emptySpriteCanvas.height = 2;
    }
    return emptySpriteCanvas;
  }

  function getRealSprite(charId, frame = 'idle', opts = {}) {
    const getter = origGetSprite || global.ChibiSprites?.getSprite;
    if (typeof getter !== 'function') return null;
    try {
      return getter(charId, frame, opts);
    } catch {
      return null;
    }
  }

  function drawTinyEmotionBubble(ctx, x, y, iconChar, phase) {
    const bob = Math.sin(animClock * 2.8 + phase) * 2.4;
    const cy = y + bob;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
    ctx.strokeStyle = '#523B31';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(x, cy, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x - 2.5, cy + 13.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = '12px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconChar || '✨', x, cy + 0.6);
    ctx.restore();
  }

  function drawOverBudgetWarningBubble(ctx, x, y, phase) {
    const bob = Math.sin(animClock * 3.6 + phase) * 2.8;
    const cy = y + bob;
    const text = '💸 Quá sức chi trả!';

    ctx.save();
    ctx.font = '800 10.5px "Nunito", sans-serif';
    const w = Math.max(114, ctx.measureText(text).width + 16);
    const h = 23;

    ctx.fillStyle = '#FBEFEF';
    ctx.strokeStyle = '#C96868';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, cy - h / 2, w, h, 11.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FBEFEF';
    ctx.beginPath();
    ctx.moveTo(x - 4, cy + h / 2 - 1);
    ctx.lineTo(x, cy + h / 2 + 4.5);
    ctx.lineTo(x + 4, cy + h / 2 - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#963D3D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, cy + 0.5);
    ctx.restore();
  }

  function drawVacantHouseKey(ctx, lot) {
    const pt = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.55);
    const cy = pt.y - 26 + Math.sin(animClock * 2.4 + lot.gx) * 2.6;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 253, 249, 0.92)';
    ctx.strokeStyle = '#9DC095';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(pt.x, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '15px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔑', pt.x, cy + 1);
    ctx.restore();
  }

  function drawResidentsOverlay(ctx) {
    if (!origGetSprite) return;

    for (const lot of getUnlockedLots()) {
      if (!getHouseTenantId(lot.id)) {
        drawVacantHouseKey(ctx, lot);
      }
    }

    const sorted = Array.from(scheduledActors.values()).sort((a, b) => (a.gx + a.gy) - (b.gx + b.gy));
    const dispW = global.ChibiSprites?.DISPLAY_WIDTH || 64;
    const dispH = global.ChibiSprites?.DISPLAY_HEIGHT || 80;
    const scale = 0.80;
    const drawW = dispW * scale;
    const drawH = dispH * scale;

    for (const actor of sorted) {
      const budget = getBudgetStatus(actor.lotId);
      let frame = 'idle';
      if (actor.pose === 'walk') {
        const rate = actor.jogging ? 9.2 : 5.2;
        frame = Math.floor(animClock * rate + actor.phase) % 2 === 0 ? 'walk1' : 'walk2';
      } else if (actor.pose === 'sit') {
        frame = 'sit';
      } else if (actor.pose === 'sleep') {
        frame = 'sleep';
      } else {
        frame = Math.floor(animClock * 1.7 + actor.phase) % 2 === 0 ? 'idle' : 'idle2';
      }

      let sp = null;
      try {
        sp = origGetSprite(actor.spriteId, frame);
      } catch {
        continue;
      }
      if (!sp) continue;

      const drawX = actor.x;
      const drawY = actor.y + 4;

      if (actor.facingLeft) {
        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.scale(-1, 1);
        ctx.drawImage(sp, -drawW / 2, -drawH, drawW, drawH);
        ctx.restore();
      } else {
        ctx.drawImage(sp, drawX - drawW / 2, drawY - drawH, drawW, drawH);
      }

      if (budget.overBudget) {
        drawOverBudgetWarningBubble(ctx, drawX, drawY - drawH - 12, actor.phase);
      } else {
        drawTinyEmotionBubble(ctx, drawX, drawY - drawH - 10, actor.icon, actor.phase);
      }
    }
  }

  function installCanvasAndSpriteHooks() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    if (!ctx || ctx._residents25dHooked) return Boolean(ctx?._residents25dHooked);
    ctx._residents25dHooked = true;

    // 1. Hook ChibiSprites.getSprite (giữ nguyên tham số opts cho chế độ sticker viền trắng 3px)
    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function' && !global.ChibiSprites._res25dSpriteHooked) {
      origGetSprite = global.ChibiSprites.getSprite.bind(global.ChibiSprites);
      global.ChibiSprites._res25dSpriteHooked = true;
      global.ChibiSprites.getSprite = function (charId, frame, opts) {
        if (resInRender && !resRendering && charId !== 'landlord') {
          return getEmptySprite() || origGetSprite(charId, frame, opts);
        }
        return origGetSprite(charId, frame, opts);
      };
    }

    // 2. Hook ctx.setTransform / save / restore sau upgrades.js & town-map.js để vẽ cư dân theo đúng ma trận camera 2.5D
    const prevSetTransform = ctx.setTransform.bind(ctx);
    const prevSave = ctx.save.bind(ctx);
    const prevRestore = ctx.restore.bind(ctx);

    ctx.setTransform = function (...args) {
      if (!resRendering) {
        resInRender = true;
        resSaveDepth = 0;
      }
      return prevSetTransform(...args);
    };

    ctx.save = function () {
      if (resInRender && !resRendering) resSaveDepth += 1;
      return prevSave();
    };

    ctx.restore = function () {
      if (resInRender && !resRendering && resSaveDepth === 1) {
        let camMatrix = null;
        try {
          camMatrix = ctx.getTransform();
        } catch {
          camMatrix = null;
        }
        resInRender = false;
        resSaveDepth = 0;

        const ret = prevRestore();

        if (camMatrix) {
          resRendering = true;
          try {
            prevSave();
            prevSetTransform(camMatrix);
            drawResidentsOverlay(ctx);
            prevRestore();
          } finally {
            resRendering = false;
          }
        }
        return ret;
      }

      if (resInRender && !resRendering && resSaveDepth > 0) resSaveDepth -= 1;
      return prevRestore();
    };

    return true;
  }

  // Vẽ ảnh chân dung 2x sắc nét cho thẻ ứng viên & avatar Bảng Tin
  function renderAvatarCanvas(spriteId, size = 46) {
    const c = document.createElement('canvas');
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    c.className = 'res-avatar-canvas';

    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, c.width, c.height);

    const sp = getRealSprite(spriteId, 'idle', { sticker: false });
    if (sp && sp.width > 10) {
      ctx.drawImage(sp, 14, 14, 100, 100, 0, 2, c.width, c.height);
    }
    return c;
  }

  // ==========================================================================
  // 5B. BỘ VẼ STICKER VIỀN TRẮNG 3PX & BÓNG XÁM/TÍM PASTEL CHO SỔ CÔNG DÂN
  // ==========================================================================
  const silhouetteCache = new Map();

  function getSilhouetteSprite(spriteId) {
    if (silhouetteCache.has(spriteId)) return silhouetteCache.get(spriteId);
    const sp = getRealSprite(spriteId, 'idle', { sticker: false });
    if (!sp || sp.width < 10) return null;

    const w = sp.width;
    const h = sp.height;

    // 1. Tạo lớp bóng xám/tím pastel đúng theo dáng nhân vật
    const sil = document.createElement('canvas');
    sil.width = w;
    sil.height = h;
    const sCtx = sil.getContext('2d');
    sCtx.drawImage(sp, 0, 0);
    sCtx.globalCompositeOperation = 'source-in';
    const grad = sCtx.createLinearGradient(0, 12, 0, h - 10);
    grad.addColorStop(0, '#C5BBD4');
    grad.addColorStop(0.55, '#ACA0BF');
    grad.addColorStop(1, '#988CAD');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, w, h);

    // 2. Tạo viền kem pastel mảnh 2.5px bao quanh bóng để giữ chất sticker đồng bộ
    const ring = document.createElement('canvas');
    ring.width = w;
    ring.height = h;
    const rCtx = ring.getContext('2d');
    rCtx.drawImage(sp, 0, 0);
    rCtx.globalCompositeOperation = 'source-in';
    rCtx.fillStyle = '#F7F2FA';
    rCtx.fillRect(0, 0, w, h);

    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const oCtx = out.getContext('2d');
    const pad = 2.6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      oCtx.drawImage(ring, Math.cos(a) * pad, Math.sin(a) * pad);
    }
    oCtx.drawImage(sil, 0, 0);

    silhouetteCache.set(spriteId, out);
    return out;
  }

  /**
   * Vẽ toàn thân nhân vật (Sticker viền trắng 3px hoặc Bóng ẩn danh) chuẩn tỉ lệ 128x160
   * Không bao giờ bị méo hay cắt đỉnh đầu / mũ / phụ kiện.
   */
  function renderBookSpriteCanvas(spriteId, { locked = false, cssW = 92, cssH = 108 } = {}) {
    const dpr = 2;
    const c = document.createElement('canvas');
    c.width = Math.round(cssW * dpr);
    c.height = Math.round(cssH * dpr);
    c.style.width = `${cssW}px`;
    c.style.height = `${cssH}px`;
    c.className = locked ? 'cb-sprite-canvas is-locked' : 'cb-sprite-canvas';

    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const sp = locked
      ? getSilhouetteSprite(spriteId)
      : getRealSprite(spriteId, 'idle', { sticker: true });

    if (!sp || sp.width < 10) return c;

    // Nguồn sprite 128x160: nội dung nhân vật + mũ + sticker 3px nằm gọn từ y=10..150, x=8..120
    const sx = 6;
    const sy = 6;
    const sw = sp.width - 12;   // 116
    const sh = sp.height - 12;  // 148

    const padX = 4 * dpr;
    const padY = 3 * dpr;
    const availW = c.width - padX * 2;
    const availH = c.height - padY * 2;

    // Giữ đúng tỉ lệ gốc (contain) -> tuyệt đối không méo & không cắt đầu
    const scale = Math.min(availW / sw, availH / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = (c.width - dw) / 2;
    const dy = (c.height - dh) / 2 + 1 * dpr;

    if (!locked) {
      // Đổ bóng mềm dưới chân sticker giúp nổi bật viền trắng 3px trên nền kem
      ctx.save();
      ctx.fillStyle = 'rgba(82, 59, 49, 0.12)';
      ctx.beginPath();
      ctx.ellipse(c.width / 2, dy + dh - 6 * dpr, dw * 0.28, 4.5 * dpr, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.drawImage(sp, sx, sy, sw, sh, dx, dy, dw, dh);
    return c;
  }

  // Tạo SVG Sao vàng bo viền nâu #523B31 sắc nét (1–5 sao)
  function buildStarsRowHTML(stars, maxStars = 5, muted = false) {
    let html = '<div class="cb-stars-row" aria-label="' + (muted ? 'Chưa mở khóa' : `${stars} sao`) + '">';
    for (let i = 1; i <= maxStars; i++) {
      const filled = !muted && i <= stars;
      const fill = muted ? '#DDD4E4' : (filled ? '#FFD058' : '#EFE5D6');
      const stroke = muted ? '#9A8DA6' : (filled ? '#523B31' : '#B7A497');
      html += `
        <svg class="cb-star-svg ${filled ? 'is-filled' : ''}" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.4l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 16.96 6.3 19.96l1.09-6.35-4.62-4.5 6.38-.93L12 2.4z"
                fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        </svg>
      `;
    }
    html += '</div>';
    return html;
  }

  // Icon 2 nhân vật chibi pastel nhỏ bên trái thanh tiến trình Sổ Công Dân
  const DUAL_CITIZEN_ICON_SVG = `
    <svg class="cb-dual-icon" viewBox="0 0 56 44" aria-hidden="true">
      <!-- Nhân vật trái (tông hồng pastel) -->
      <g transform="translate(2, 3)">
        <ellipse cx="17" cy="34" rx="10" ry="7" fill="#F3B8C8" stroke="#523B31" stroke-width="2.2"/>
        <circle cx="17" cy="17" r="10.5" fill="#FFECE0" stroke="#523B31" stroke-width="2.2"/>
        <path d="M6.8 16 C7 7, 27 7, 27.2 16 C23 12, 11 12, 6.8 16 Z" fill="#9B6B52" stroke="#523B31" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="13.5" cy="18.2" r="1.4" fill="#523B31"/>
        <circle cx="20.5" cy="18.2" r="1.4" fill="#523B31"/>
        <ellipse cx="11.4" cy="20.6" rx="2" ry="1" fill="#F49A9E" opacity="0.7"/>
        <ellipse cx="22.6" cy="20.6" rx="2" ry="1" fill="#F49A9E" opacity="0.7"/>
        <path d="M15.8 21.4 Q17 22.5 18.2 21.4" fill="none" stroke="#523B31" stroke-width="1.4" stroke-linecap="round"/>
      </g>
      <!-- Nhân vật phải (tông xanh sage pastel) -->
      <g transform="translate(22, 5)">
        <ellipse cx="17" cy="33" rx="10.5" ry="7" fill="#9BCBB3" stroke="#523B31" stroke-width="2.2"/>
        <circle cx="17" cy="16" r="10.5" fill="#FFE6D8" stroke="#523B31" stroke-width="2.2"/>
        <path d="M6.8 15 C7 6, 27 6, 27.2 15 C24 11.5, 19 13.5, 17 10.5 C15 13.5, 10 11.5, 6.8 15 Z" fill="#6E5245" stroke="#523B31" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="13.5" cy="17.2" r="1.4" fill="#523B31"/>
        <circle cx="20.5" cy="17.2" r="1.4" fill="#523B31"/>
        <ellipse cx="11.4" cy="19.6" rx="2" ry="1" fill="#F49A9E" opacity="0.7"/>
        <ellipse cx="22.6" cy="19.6" rx="2" ry="1" fill="#F49A9E" opacity="0.7"/>
        <path d="M15.8 20.4 Q17 21.5 18.2 20.4" fill="none" stroke="#523B31" stroke-width="1.4" stroke-linecap="round"/>
      </g>
    </svg>
  `;

  // Icon ổ khóa nhỏ cho thẻ chưa mở khóa
  const LOCK_ICON_SVG = `
    <svg class="cb-lock-svg" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.5 10.5V7.8a4.5 4.5 0 0 1 9 0v2.7" fill="none" stroke="#523B31" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="5" y="10.5" width="14" height="10.5" rx="3.2" fill="#F5DF99" stroke="#523B31" stroke-width="2.1"/>
      <circle cx="12" cy="15.2" r="1.5" fill="#523B31"/>
      <path d="M12 16.5v1.8" stroke="#523B31" stroke-width="1.8" stroke-linecap="round"/>
    </svg>
  `;

  // ==========================================================================
  // 6. HỆ THỐNG TUYỂN CHỌN ỨNG VIÊN (3 NHÓM THU NHẬP) & MỜI TRẢ PHÒNG LỊCH SỰ
  // ==========================================================================
  function getOccupiedSpriteIds() {
    const set = new Set();
    for (const lot of getUnlockedLots()) {
      const tid = getHouseTenantId(lot.id);
      if (tid) set.add(tid);
    }
    return set;
  }

  function generateCandidatesForHouse(lotId, forceRefresh = false) {
    if (!forceRefresh && Array.isArray(resData.candidatePools[lotId]) && resData.candidatePools[lotId].length >= 3) {
      const valid = resData.candidatePools[lotId].filter((id) => PROFILE_MAP.has(id) && id !== 'landlord');
      if (valid.length >= 3) return valid;
    }

    const occupied = getOccupiedSpriteIds();
    const available = HIREABLE_PROFILES.filter((p) => !occupied.has(p.spriteId));
    const pool = available.length >= 4 ? available : [...HIREABLE_PROFILES];

    const eligible = pool.filter((p) => checkCandidateEligibility(p, lotId).ok).sort(() => Math.random() - 0.5);
    const aspirational = pool.filter((p) => !checkCandidateEligibility(p, lotId).ok).sort(() => Math.random() - 0.5);

    const chosen = [];
    for (const p of eligible.slice(0, 2)) chosen.push(p.spriteId);
    for (const p of aspirational.slice(0, 2)) {
      if (chosen.length < RESIDENTS_CONFIG.candidatesPerRoom) chosen.push(p.spriteId);
    }
    for (const p of [...eligible.slice(2), ...aspirational.slice(2)]) {
      if (chosen.length < RESIDENTS_CONFIG.candidatesPerRoom) chosen.push(p.spriteId);
    }

    resData.candidatePools[lotId] = chosen;
    saveResidentStorage();
    return chosen;
  }

  function hireCandidateForHouse(lotId, spriteId) {
    const lot = getLots().find((l) => l.id === lotId);
    const profile = PROFILE_MAP.get(spriteId);
    if (!lot || !profile || !profile.hireable) return;

    const elig = checkCandidateEligibility(profile, lotId);
    if (!elig.ok) {
      global.CozyBridge?.toast(`${profile.name} cần thêm: ${elig.missing.join(' & ')}.`, 'peach');
      return;
    }

    resData.houseTenants[lotId] = spriteId;
    if (!Array.isArray(resData.recruitedIds)) resData.recruitedIds = [];
    if (!resData.recruitedIds.includes(spriteId)) {
      resData.recruitedIds.push(spriteId);
    }
    delete resData.feeWaivers[lotId];
    delete resData.candidatePools[lotId];
    resData.moveInMap[lotId] = Date.now();
    overBudgetNotified.delete(lotId);
    saveResidentStorage();
    updateCitizenBookBadge();

    ensureActorForLot(lot);
    closeCandidatesModal();

    const cur = global.CozyBridge?.getState?.();
    if (cur) {
      global.CozyBridge.updateState({ hearts: cur.hearts + 3 });
    }

    publishFeedPost({
      spriteId: profile.spriteId,
      roomId: lot.code,
      mood: 'praise',
      text: `Xin chào cả phố trọ! Mình là ${profile.name} (${profile.job} · nhóm ${profile.tierLabel}), vừa dọn vào ${lot.code}. Rất vui được làm hàng xóm cùng mọi người! 🏡✨`,
    });

    global.CozyBridge?.toast(`Chào đón ${profile.name} chuyển vào ${lot.code} (+3♥)!`, 'sage');
    global.UpgradesEngine?.openHouseUpgradeCard?.(lotId);
    refreshHouseCardTenantSection();
  }

  function evictResidentPolitely(lotId) {
    const lot = getLots().find((l) => l.id === lotId);
    const oldId = getHouseTenantId(lotId);
    if (!lot || !oldId) return;

    const oldProfile = PROFILE_MAP.get(oldId);
    const oldName = oldProfile ? oldProfile.name : 'Cư dân';

    if (oldProfile) {
      publishFeedPost({
        spriteId: oldProfile.spriteId,
        roomId: lot.code,
        mood: 'life',
        text: `Cảm ơn chủ nhà đã hỗ trợ thanh lý hợp đồng ${lot.code} thật nhẹ nhàng. Chúc khu phố ngày càng sầm uất và đón thêm nhiều cư dân mới nhé! 💐`,
      });
    }

    resData.houseTenants[lotId] = null;
    delete resData.feeWaivers[lotId];
    delete resData.moveInMap[lotId];
    overBudgetNotified.delete(lotId);
    scheduledActors.delete(lotId);
    saveResidentStorage();

    global.CozyBridge?.toast(`Đã mời ${oldName} trả phòng lịch sự. ${lot.code} sẵn sàng đón khách thu nhập cao hơn!`, '');
    refreshHouseCardTenantSection();
    openCandidatesModal(lotId, true);
  }

  // ==========================================================================
  // 7. BẢNG TIN PHỐ TRỌ — TỰ ĐỘNG SINH BÌNH LUẬN HÀI HƯỚC TỪ TRẠNG THÁI THẬT
  // ==========================================================================
  function generateContextualPost(showToast = false) {
    const occupied = getUnlockedLots().filter((l) => Boolean(getHouseTenantId(l.id)));
    if (!occupied.length) return null;

    const lot = occupied[Math.floor(Math.random() * occupied.length)];
    const tenantId = getHouseTenantId(lot.id);
    const profile = PROFILE_MAP.get(tenantId);
    if (!profile) return null;

    const budget = getBudgetStatus(lot.id);
    const furn = getHouseFurnitureLevels(lot.id);
    const candidates = [];

    if (budget.overBudget) {
      candidates.push({
        mood: 'feedback',
        text: `Cứu ví tiền mình với! Giá thuê ${lot.code} (${budget.effectiveRent} xu/h) vượt ngân sách ${budget.maxBudget} xu/h rồi, chủ nhà xem giảm phụ phí giúp nhé 💸😭`,
      });
    } else if (budget.waiverActive) {
      candidates.push({
        mood: 'praise',
        text: `Chủ nhà tốt bụng giảm bớt phụ phí cho ${lot.code}, tháng này vẫn dư tiền mua thêm ly cà phê sáng rồi! 💖`,
      });
    }

    if (furn.bed >= 3) {
      candidates.push({
        mood: 'praise',
        text: `Giường Luxury có rèm canopy ở ${lot.code} êm quá mức quy định, sáng nay tắt báo thức 3 lần mới chịu dậy! 🛏️💤`,
      });
    } else if (furn.bed === 2) {
      candidates.push({
        mood: 'praise',
        text: `Giường gỗ chăn mây mới ở ${lot.code} nằm êm ru, chấm chủ nhà 10 điểm! 🛏️✨`,
      });
    }

    if (furn.bath === 3) {
      candidates.push({
        mood: 'praise',
        text: `Chú vịt vàng trong bồn tắm bọt phòng ${lot.code} dễ thương xỉu, ngâm mình xong hết sạch mệt mỏi! 🛁🐥`,
      });
    }

    if (isTownFacilityAvailable('gym', 1) && profile.habit === 'jogToGym') {
      candidates.push({
        mood: 'praise',
        text: 'Sáng chạy bộ ra Phòng Tập Gym & Yoga ngay góc ngã tư tiện hết sảy, không khí khu phố này chuẩn sống khỏe! 🏋️✨',
      });
    }

    if (isTownFacilityAvailable('cafe', 1)) {
      candidates.push({
        mood: 'praise',
        text: 'Ngồi bàn ngoài trời dưới ô pastel ở Khu Ăn Uống & Cà Phê uống ly cà phê sáng, ngắm người qua lại chill hết nấc! ☕🥐',
      });
    }

    if (isTownFacilityAvailable('laundry', 1)) {
      candidates.push({
        mood: 'praise',
        text: 'Tiệm Giặt Sấy Tự Động quay êm ru, quần áo thơm phức mùi nắng sớm. Quá tiện cho dân văn phòng luôn! 🫧',
      });
    } else {
      candidates.push({
        mood: 'feedback',
        text: 'Ước gì khu phố sớm lên Lv.2 mở Tiệm Giặt Sấy Tự Động để đỡ phải vắt quần áo bằng tay nhỉ 🫧😅',
      });
    }

    const treeNames = {
      pine: 'hàng thông xanh mát',
      sakura: 'hàng hoa anh đào hồng rơi cánh đẹp như phim',
      pastelCream: 'mấy cây kem pastel ngọt ngào',
      flowerBush: 'mấy bụi hoa nhỏ xinh dọc lối đi',
    };
    const treeStyle = global.TownMapEngine?.getTreeStyle?.() || 'pine';
    candidates.push({
      mood: 'life',
      text: `Chiều nay đi dạo vỉa hè ngắm ${treeNames[treeStyle] || 'hàng cây xanh'} mà thấy yêu khu phố Cozy Town này ghê! 🌿`,
    });

    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    return publishFeedPost({
      spriteId: profile.spriteId,
      roomId: lot.code,
      mood: pick.mood,
      text: pick.text,
    }, showToast);
  }

  function publishFeedPost({ spriteId, roomId, mood = 'life', text }, showMiniToast = false) {
    const profile = PROFILE_MAP.get(spriteId);
    const post = {
      id: `post_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      spriteId,
      name: profile ? profile.name : 'Cư dân',
      handle: profile ? profile.handle : '@cudan',
      job: profile ? profile.job : 'Cư dân phố trọ',
      roomId,
      mood,
      text,
      createdAt: Date.now(),
      gameTime: getTimeInfo().text,
      liked: false,
    };

    resData.feedPosts.unshift(post);
    if (resData.feedPosts.length > RESIDENTS_CONFIG.maxFeedPosts) {
      resData.feedPosts.length = RESIDENTS_CONFIG.maxFeedPosts;
    }

    const feedModal = document.getElementById('resFeedModal');
    if (!feedModal || feedModal.hidden) {
      resData.unreadCount = Math.min(99, (resData.unreadCount || 0) + 1);
    } else {
      renderFeedModal();
    }

    saveResidentStorage();
    updateFeedBadge();

    if (showMiniToast) {
      global.CozyBridge?.toast(`💬 ${post.name} vừa đăng tin mới trên Phố Trọ`, '');
    }
    return post;
  }

  // ==========================================================================
  // 8. GIAO DIỆN COZY PASTEL: ĐỒNG HỒ, SỔ CÔNG DÂN, BẢNG TIN & HỒ SƠ ỨNG VIÊN
  // ==========================================================================
  let currentCandidateLotId = null;
  let currentFeedFilter = 'all';
  let currentBookFilter = 'all';
  let activeDetailSpriteId = null;
  let lastAutoOpenedVacantLot = null;

  function injectUIAndStyles() {
    if (document.getElementById('residentsDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'residentsDynamicStyles';
    style.textContent = `
      .res-top-bar {
        position: fixed;
        top: 58px;
        left: 18px;
        z-index: 23;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .res-top-bar {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(-10px);
      }
      .res-clock-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 999px;
        background: rgba(250, 246, 240, 0.96);
        border: 1.5px solid #523B31;
        color: #523B31;
        font: 700 12.5px/1 'Nunito', sans-serif;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.14);
      }
      .res-clock-period { color: #8B776D; font-weight: 700; }
      .res-feed-btn,
      .cb-open-btn {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 6px 13px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.5px solid #523B31;
        color: #523B31;
        font: 800 12.5px/1 'Nunito', sans-serif;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.15);
        cursor: pointer;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .res-feed-btn:hover { background: #FBEFEF; transform: translateY(-1px); }
      .cb-open-btn { background: #FFF8EC; }
      .cb-open-btn:hover { background: #FCEFD5; transform: translateY(-1px); }
      .cb-open-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 7px;
        border-radius: 999px;
        background: #EBF4E8;
        border: 1.2px solid #523B31;
        color: #41653C;
        font-size: 11px;
        font-weight: 900;
      }
      .cb-ready-dot {
        position: absolute;
        top: -4px;
        right: -3px;
        width: 11px;
        height: 11px;
        border-radius: 50%;
        background: #F49354;
        border: 1.8px solid #523B31;
        box-shadow: 0 0 0 2px #FAF6F0;
        animation: cbPulseDot 1.6s infinite;
      }
      .cb-ready-dot[hidden] { display: none; }
      @keyframes cbPulseDot {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.22); }
      }

      .res-unread-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 19px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: #F3C6C6;
        color: #523B31;
        font-size: 11px;
        font-weight: 800;
      }
      .res-unread-badge.is-zero { display: none; }

      /* ======================================================================
         SỔ DANH SÁCH CÔNG DÂN (HAPPY CITIZENS & RENT PLEASE! COLLECTIBLE UI)
         Bảng màu kem ấm #FAF6F0 & viền nâu #523B31
         ====================================================================== */
      .cb-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: grid;
        place-items: center;
        padding: 14px;
        background: rgba(82, 59, 49, 0.34);
        backdrop-filter: blur(4px);
      }
      .cb-modal-backdrop[hidden] { display: none; }

      .cb-book-shell {
        position: relative;
        width: min(760px, 100%);
        max-height: min(90vh, 780px);
        display: flex;
        flex-direction: column;
        background: #FAF6F0;
        border: 2.5px solid #523B31;
        border-radius: 26px;
        box-shadow: 0 12px 0 rgba(82, 59, 49, 0.16), 0 22px 44px rgba(82, 59, 49, 0.22);
        color: #523B31;
        overflow: hidden;
        font-family: 'Nunito', -apple-system, BlinkMacSystemFont, sans-serif;
        user-select: none;
      }

      /* Thanh tiêu đề Sổ Công Dân */
      .cb-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 14px 20px 12px;
        background: linear-gradient(180deg, #F5E9D6 0%, #EFE1CA 100%);
        border-bottom: 2px solid #523B31;
      }
      .cb-title-group {
        display: flex;
        align-items: center;
        gap: 11px;
        min-width: 0;
      }
      .cb-title-emblem {
        width: 40px;
        height: 40px;
        border-radius: 13px;
        background: #FFFDF9;
        border: 2px solid #523B31;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.18);
        display: grid;
        place-items: center;
        font-size: 20px;
        flex-shrink: 0;
      }
      .cb-title-group h2 {
        margin: 0;
        font-size: 19px;
        font-weight: 900;
        color: #523B31;
        letter-spacing: -0.01em;
      }
      .cb-title-sub {
        margin: 2px 0 0;
        font-size: 12px;
        font-weight: 700;
        color: #7E6559;
      }
      .cb-close-btn {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 2px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        font: 900 15px/1 'Nunito', sans-serif;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.16);
        cursor: pointer;
        flex-shrink: 0;
        transition: transform 0.12s ease, background 0.12s ease;
      }
      .cb-close-btn:hover { background: #F7D4D4; transform: translateY(-1px); }

      /* Khu thanh tiến trình sưu tầm + icon hai nhân vật nhỏ bên trái */
      .cb-progress-banner {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 12px 20px;
        background: #FFFDF9;
        border-bottom: 1.5px solid rgba(82, 59, 49, 0.18);
      }
      .cb-dual-badge {
        width: 64px;
        height: 50px;
        border-radius: 16px;
        background: linear-gradient(180deg, #FBF2E3 0%, #F4E6D1 100%);
        border: 2px solid #523B31;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.14);
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }
      .cb-dual-icon { width: 54px; height: 42px; display: block; }
      .cb-progress-col { flex: 1; min-width: 0; }
      .cb-progress-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
        flex-wrap: wrap;
      }
      .cb-progress-label {
        font-size: 13.5px;
        font-weight: 900;
        color: #523B31;
      }
      .cb-progress-label strong {
        color: #467841;
        font-weight: 900;
      }
      .cb-meta-pills {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .cb-meta-pill {
        font-size: 11px;
        font-weight: 800;
        padding: 3px 9px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.4px solid #523B31;
        color: #523B31;
      }
      .cb-meta-pill.srs { background: #EFEAF8; color: #58437A; }
      .cb-meta-pill.star { background: #FDF1CE; color: #7C5818; }

      .cb-progress-track {
        position: relative;
        height: 18px;
        border-radius: 999px;
        background: #EFE7DB;
        border: 2px solid #523B31;
        overflow: hidden;
        box-shadow: inset 0 2px 4px rgba(82, 59, 49, 0.12);
      }
      .cb-progress-fill {
        height: 100%;
        width: 0%;
        border-radius: 999px;
        background: linear-gradient(90deg, #97C790 0%, #B8D98E 55%, #F6D87B 100%);
        transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1);
        position: relative;
      }
      .cb-progress-fill::after {
        content: '';
        position: absolute;
        left: 6px;
        right: 6px;
        top: 2px;
        height: 4px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.48);
      }
      .cb-progress-pct {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        font-size: 10.5px;
        font-weight: 900;
        color: #523B31;
        text-shadow: 0 1px 0 rgba(255, 253, 249, 0.85);
      }

      /* Bộ lọc nhỏ gọn trong Sổ Công Dân */
      .cb-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 20px 8px;
        flex-wrap: wrap;
      }
      .cb-filter-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .cb-filter-pill {
        border: 1.6px solid rgba(82, 59, 49, 0.35);
        background: #FFFDF9;
        color: #523B31;
        border-radius: 999px;
        padding: 4px 11px;
        font: 800 11.5px/1.1 'Nunito', sans-serif;
        cursor: pointer;
        transition: all 0.14s ease;
      }
      .cb-filter-pill:hover { border-color: #523B31; background: #F5ECE0; }
      .cb-filter-pill.active {
        background: #523B31;
        border-color: #523B31;
        color: #FAF6F0;
      }
      .cb-tip-text {
        font-size: 11.5px;
        font-weight: 700;
        color: #886F63;
      }

      /* Lưới 4 thẻ nhân vật mỗi hàng */
      .cb-grid-scroll {
        flex: 1;
        overflow-y: auto;
        padding: 6px 20px 20px;
      }
      .cb-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 13px;
      }

      /* Thẻ Công Dân */
      .cb-card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 8px 8px 9px;
        border-radius: 18px;
        background: #FFFDF9;
        border: 2px solid #523B31;
        box-shadow: 0 4px 0 rgba(82, 59, 49, 0.16);
        cursor: pointer;
        text-align: center;
        transition: transform 0.15s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.15s ease, background 0.15s ease;
      }
      .cb-card:hover {
        transform: translateY(-3px);
        box-shadow: 0 7px 0 rgba(82, 59, 49, 0.18);
      }
      .cb-card:active {
        transform: translateY(0);
        box-shadow: 0 2px 0 rgba(82, 59, 49, 0.16);
      }

      /* Phân nền dịu nhẹ theo hạng cho thẻ đã mở khóa */
      .cb-card.is-unlocked.rank-D { background: linear-gradient(180deg, #FFFDF9 0%, #F5F2EC 100%); }
      .cb-card.is-unlocked.rank-C { background: linear-gradient(180deg, #FFFDF9 0%, #EFF6EC 100%); }
      .cb-card.is-unlocked.rank-B { background: linear-gradient(180deg, #FFFDF9 0%, #EDF4FA 100%); }
      .cb-card.is-unlocked.rank-A { background: linear-gradient(180deg, #FFFDF9 0%, #FDF2E4 60%, #FCEBF0 100%); }

      /* Hàng sao vàng bo viền nâu phía trên thẻ */
      .cb-stars-row {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 2px;
        padding: 2px 7px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.4px solid rgba(82, 59, 49, 0.28);
        margin-bottom: 5px;
      }
      .cb-star-svg {
        width: 14px;
        height: 14px;
        display: block;
      }

      /* Khung trưng bày nhân vật chính giữa */
      .cb-stage {
        position: relative;
        width: 100%;
        height: 112px;
        border-radius: 13px;
        background: radial-gradient(circle at 50% 56%, #F4E9DA 0%, #FAF6F0 72%);
        border: 1.4px solid rgba(82, 59, 49, 0.14);
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .cb-card.is-unlocked.rank-A .cb-stage {
        background: radial-gradient(circle at 50% 55%, #FCE6C4 0%, #FAF3EE 74%);
      }
      .cb-card.is-unlocked.rank-B .cb-stage {
        background: radial-gradient(circle at 50% 55%, #DCEBFA 0%, #F4F8FC 74%);
      }
      .cb-card.is-unlocked.rank-C .cb-stage {
        background: radial-gradient(circle at 50% 55%, #DFF0DA 0%, #F5FAF3 74%);
      }
      .cb-sprite-canvas {
        display: block;
        max-width: 100%;
        max-height: 100%;
        pointer-events: none;
      }

      /* Huy hiệu đang cư trú (nhỏ gọn góc trên trái sân khấu) */
      .cb-living-tag {
        position: absolute;
        top: 5px;
        left: 5px;
        padding: 1px 6px;
        border-radius: 999px;
        background: #9DC095;
        border: 1.3px solid #523B31;
        color: #FFFDF9;
        font-size: 9.5px;
        font-weight: 900;
        line-height: 1.35;
        letter-spacing: 0.01em;
      }

      .cb-card-name {
        width: 100%;
        margin: 6px 0 6px;
        font-size: 12.5px;
        font-weight: 900;
        color: #523B31;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* Chân thẻ: Góc dưới trái (Hạng D/C/B/A) + Góc dưới phải (Icon nghề + Buff) */
      .cb-card-footer {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-top: auto;
      }

      .cb-rank-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 26px;
        height: 24px;
        padding: 0 7px;
        border-radius: 9px;
        border: 1.8px solid #523B31;
        box-shadow: 0 2px 0 rgba(82, 59, 49, 0.22);
        font-size: 12.5px;
        font-weight: 900;
        line-height: 1;
        color: #FFFDF9;
        text-shadow: 0 1px 0 rgba(82, 59, 49, 0.45);
      }
      .cb-rank-badge.rank-D {
        background: linear-gradient(180deg, #98AEBD 0%, #7B92A3 100%);
      }
      .cb-rank-badge.rank-C {
        background: linear-gradient(180deg, #8BC67F 0%, #6AA95F 100%);
      }
      .cb-rank-badge.rank-B {
        background: linear-gradient(180deg, #6EB2EB 0%, #4E92CF 100%);
      }
      .cb-rank-badge.rank-A {
        background: linear-gradient(135deg, #FBB64C 0%, #F4838E 100%);
      }

      .cb-buff-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 24px;
        padding: 0 7px;
        border-radius: 9px;
        background: #FAF6F0;
        border: 1.6px solid #523B31;
        color: #523B31;
        font-size: 11.5px;
        font-weight: 900;
        line-height: 1;
        white-space: nowrap;
      }
      .cb-buff-pill .cb-job-ic { font-size: 12.5px; line-height: 1; }
      .cb-buff-pill .cb-buff-val { color: #9C5332; }

      /* Thẻ CHƯA MỞ KHÓA (Bóng xám/tím pastel + ??? + ổ khóa góc trên) */
      .cb-card.is-locked {
        background: linear-gradient(180deg, #F4EFF7 0%, #EAE3F0 100%);
        border-color: #6B5650;
      }
      .cb-card.is-locked .cb-stage {
        background: radial-gradient(circle at 50% 55%, #E3DBEC 0%, #F1ECF6 74%);
        border-style: dashed;
        border-color: rgba(114, 96, 134, 0.35);
      }
      .cb-card.is-locked.is-ready {
        border-color: #523B31;
        background: linear-gradient(180deg, #FFFDF5 0%, #F9EDDA 100%);
        box-shadow: 0 4px 0 rgba(217, 151, 69, 0.32);
      }

      .cb-lock-corner {
        position: absolute;
        top: 6px;
        right: 6px;
        width: 24px;
        height: 24px;
        border-radius: 9px;
        background: #FFFDF9;
        border: 1.6px solid #523B31;
        box-shadow: 0 2px 0 rgba(82, 59, 49, 0.16);
        display: grid;
        place-items: center;
        z-index: 3;
      }
      .cb-lock-svg { width: 14px; height: 14px; display: block; }

      .cb-mystery-q {
        position: absolute;
        left: 50%;
        top: 52%;
        transform: translate(-50%, -50%);
        padding: 3px 11px;
        border-radius: 999px;
        background: rgba(255, 253, 249, 0.94);
        border: 2px solid #523B31;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.22);
        font-size: 16px;
        font-weight: 900;
        letter-spacing: 0.08em;
        color: #523B31;
        z-index: 2;
        pointer-events: none;
      }
      .cb-card.is-locked .cb-card-name {
        color: #796B85;
      }
      .cb-locked-hint {
        width: 100%;
        padding: 3px 6px;
        border-radius: 9px;
        background: rgba(255, 253, 249, 0.78);
        border: 1.3px dashed rgba(82, 59, 49, 0.32);
        font-size: 10.5px;
        font-weight: 800;
        color: #766482;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .cb-card.is-locked.is-ready .cb-locked-hint {
        background: #EBF4E8;
        border-style: solid;
        border-color: #523B31;
        color: #3E6939;
      }

      /* ======================================================================
         KHUNG CHI TIẾT GỌN KHI CLICK THẺ (CẢ ĐÃ MỞ KHÓA & BỊ KHÓA)
         ====================================================================== */
      .cb-detail-overlay {
        position: absolute;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
        padding: 18px;
        background: rgba(82, 59, 49, 0.36);
        backdrop-filter: blur(2px);
      }
      .cb-detail-overlay[hidden] { display: none; }

      .cb-detail-card {
        width: min(520px, 100%);
        background: #FAF6F0;
        border: 2.5px solid #523B31;
        border-radius: 22px;
        padding: 18px 20px;
        box-shadow: 0 10px 0 rgba(82, 59, 49, 0.18), 0 18px 34px rgba(82, 59, 49, 0.25);
        color: #523B31;
        animation: cbPopIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes cbPopIn {
        from { opacity: 0; transform: scale(0.94) translateY(8px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .cb-detail-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .cb-detail-body {
        display: grid;
        grid-template-columns: 136px minmax(0, 1fr);
        gap: 16px;
        align-items: start;
      }
      .cb-detail-portrait {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 7px;
        padding: 10px 8px;
        border-radius: 16px;
        background: #FFFDF9;
        border: 2px solid #523B31;
      }
      .cb-detail-portrait.is-locked {
        background: #F1ECF6;
      }
      .cb-detail-stage {
        position: relative;
        width: 112px;
        height: 126px;
        border-radius: 12px;
        background: radial-gradient(circle at 50% 56%, #F3E7D7 0%, #FAF6F0 74%);
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .cb-detail-portrait.is-locked .cb-detail-stage {
        background: radial-gradient(circle at 50% 56%, #E2D9EC 0%, #F1ECF6 74%);
      }
      .cb-detail-badges {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        flex-wrap: wrap;
      }

      .cb-detail-info h3 {
        margin: 0;
        font-size: 18px;
        font-weight: 900;
        color: #523B31;
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
      }
      .cb-detail-job {
        margin: 3px 0 10px;
        font-size: 13px;
        font-weight: 800;
        color: #7D6457;
      }
      .cb-detail-rows {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .cb-detail-row {
        padding: 7px 10px;
        border-radius: 12px;
        background: #FFFDF9;
        border: 1.5px solid rgba(82, 59, 49, 0.2);
        font-size: 12.5px;
        line-height: 1.45;
      }
      .cb-detail-row-label {
        display: block;
        font-size: 10.5px;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: #8C7366;
        margin-bottom: 2px;
      }
      .cb-detail-row-val {
        font-weight: 800;
        color: #523B31;
      }
      .cb-detail-fac-list {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 4px;
      }
      .cb-fac-chip {
        font-size: 11px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.3px solid rgba(82, 59, 49, 0.28);
        color: #523B31;
      }
      .cb-fac-chip.ok { background: #EBF4E8; border-color: #6EA167; color: #3D6538; }
      .cb-fac-chip.lock { background: #FBEFEF; border-color: #D29494; color: #8F4A4A; }

      .cb-detail-bio {
        margin: 11px 0 0;
        padding: 8px 11px;
        border-radius: 12px;
        background: #F4ECDF;
        border: 1.4px dashed rgba(82, 59, 49, 0.28);
        font-size: 12px;
        font-style: italic;
        color: #6B554A;
        line-height: 1.45;
      }

      /* Ghi chú điều kiện mở khóa trong khung chi tiết thẻ bị khóa */
      .cb-unlock-cond-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 6px;
      }
      .cb-cond-box {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 11px;
        border-radius: 12px;
        background: #FFFDF9;
        border: 1.6px solid rgba(82, 59, 49, 0.26);
        font-size: 12.5px;
        font-weight: 800;
      }
      .cb-cond-box.met {
        background: #EBF4E8;
        border-color: #523B31;
        color: #3B6336;
      }
      .cb-cond-stat {
        padding: 2px 8px;
        border-radius: 999px;
        background: #FAF6F0;
        border: 1.3px solid rgba(82, 59, 49, 0.25);
        font-size: 11.5px;
        font-weight: 900;
        white-space: nowrap;
      }
      .cb-cond-box.met .cb-cond-stat {
        background: #9DC095;
        border-color: #523B31;
        color: #FFFDF9;
      }
      .cb-unlock-action-btn {
        width: 100%;
        margin-top: 12px;
        padding: 9px 14px;
        border-radius: 13px;
        border: 2px solid #523B31;
        background: linear-gradient(180deg, #A4CE9A 0%, #86B87B 100%);
        color: #FFFDF9;
        font: 900 13.5px/1.2 'Nunito', sans-serif;
        box-shadow: 0 3px 0 rgba(82, 59, 49, 0.22);
        cursor: pointer;
        text-shadow: 0 1px 0 rgba(82, 59, 49, 0.35);
      }
      .cb-unlock-action-btn:hover { filter: brightness(1.04); transform: translateY(-1px); }

      /* Khối Hồ Sơ Cư Dân tiêm vào thẻ #upHouseCard của upgrades.js */
      .res-tenant-box {
        margin: 0 0 12px;
        padding: 11px 12px;
        border-radius: 15px;
        background: #FAF6F0;
        border: 1.5px solid rgba(82, 59, 49, 0.24);
      }
      .res-tenant-box.is-overbudget {
        background: #FFF7F5;
        border-color: #D47A7A;
      }
      .res-tenant-top {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .res-avatar-canvas {
        border-radius: 12px;
        border: 1.5px solid #523B31;
        background: #FAF6F0;
        flex-shrink: 0;
      }
      .res-tenant-name {
        font-size: 14px;
        font-weight: 800;
        color: #523B31;
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .res-tier-tag {
        font-size: 10.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
        border: 1px solid rgba(82, 59, 49, 0.25);
        background: #FFFDF9;
      }
      .res-tier-tag.t1 { background: #F5EFE6; }
      .res-tier-tag.t2 { background: #EBF4E8; color: #4A6F43; }
      .res-tier-tag.t3 { background: #FAF0CE; color: #7C5C1D; }
      .res-tenant-sub {
        font-size: 12px;
        color: #8B776D;
        margin-top: 2px;
      }
      .res-tenant-activity {
        margin-top: 8px;
        padding: 6px 9px;
        border-radius: 10px;
        background: #FFFDF9;
        font-size: 12px;
        color: #523B31;
        border: 1px solid rgba(82, 59, 49, 0.14);
      }

      /* Hộp cảnh báo "Giá thuê vượt quá khả năng chi trả" + 2 lựa chọn gọn gàng */
      .res-budget-alert {
        margin-top: 9px;
        padding: 10px 11px;
        border-radius: 13px;
        background: #FBEFEF;
        border: 1.5px solid #C96868;
        color: #7D3636;
        font-size: 12px;
        line-height: 1.48;
      }
      .res-budget-alert strong { font-weight: 800; }
      .res-budget-actions {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 8px;
      }
      .res-waive-btn {
        width: 100%;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1.5px solid #523B31;
        background: #EBF4E8;
        color: #41653C;
        font: 800 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-waive-btn:hover { background: #9DC095; color: #FFFDF9; }
      .res-evict-btn {
        width: 100%;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1.5px dashed rgba(82, 59, 49, 0.45);
        background: #FFFDF9;
        color: #7D5852;
        font: 700 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-evict-btn:hover { background: #F3C6C6; border-style: solid; border-color: #523B31; color: #523B31; }
      .res-evict-btn.solid {
        border-style: solid;
        border-color: #523B31;
        background: #F3C6C6;
        color: #523B31;
        font-weight: 800;
      }
      .res-waiver-note {
        margin-top: 7px;
        padding: 5px 9px;
        border-radius: 9px;
        background: #EBF4E8;
        border: 1px solid #9DC095;
        font-size: 11.5px;
        font-weight: 700;
        color: #466B41;
      }

      .res-vacant-box {
        text-align: center;
        padding: 13px 12px;
        background: #EBF4E8;
        border: 1.5px dashed #523B31;
        border-radius: 14px;
        margin-bottom: 12px;
      }
      .res-vacant-box p { margin: 0 0 9px; font-size: 12.5px; color: #523B31; }

      /* Modal Hồ Sơ Ứng Viên & Bảng Tin Phố Trọ */
      .res-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 48;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(82, 59, 49, 0.26);
        backdrop-filter: blur(4px);
      }
      .res-modal-backdrop[hidden] { display: none; }
      .res-modal-card {
        width: min(700px, 100%);
        max-height: min(86vh, 710px);
        display: flex;
        flex-direction: column;
        background: #FFFDF9;
        border: 1.5px solid #523B31;
        border-radius: 22px;
        padding: 20px 22px;
        box-shadow: 0 12px 32px rgba(82, 59, 49, 0.14);
        color: #523B31;
        user-select: text;
      }
      .res-modal-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .res-modal-head h2 { margin: 0; font-size: 19px; font-weight: 800; }
      .res-modal-sub { margin: 3px 0 0; font-size: 12.5px; color: #8B776D; }
      .res-modal-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 12px;
        flex-wrap: wrap;
      }
      .res-filter-pills { display: flex; gap: 6px; flex-wrap: wrap; }
      .res-pill {
        border: 1.5px solid rgba(82, 59, 49, 0.24);
        background: #FAF6F0;
        color: #523B31;
        border-radius: 999px;
        padding: 5px 12px;
        font: 700 12px/1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-pill.active { background: #EBF4E8; border-color: #523B31; }

      .res-cand-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 11px;
        overflow-y: auto;
        padding-right: 3px;
      }
      .res-cand-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
        background: #FAF6F0;
        border: 1.5px solid rgba(82, 59, 49, 0.24);
        border-radius: 16px;
        padding: 13px;
      }
      .res-cand-bio { margin: 0; font-size: 12px; line-height: 1.45; color: #6F5D54; }
      .res-cand-stats { display: flex; flex-wrap: wrap; gap: 6px; }
      .res-chip {
        font-size: 11.5px;
        font-weight: 800;
        padding: 3px 9px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1px solid rgba(82, 59, 49, 0.22);
      }
      .res-chip.butter { background: #FAF0CE; }
      .res-chip.sage { background: #EBF4E8; color: #4A6F43; }
      .res-chip.peach { background: #FBEFEF; color: #9C5A5A; }
      .res-req-pill {
        display: inline-block;
        font-size: 11.5px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
        border: 1px solid rgba(82, 59, 49, 0.2);
      }
      .res-req-pill.ok { background: #EBF4E8; color: #4A6F43; }
      .res-req-pill.warn { background: #FBEFEF; color: #9C5A5A; }

      .res-hire-btn {
        width: 100%;
        padding: 8px 12px;
        border-radius: 11px;
        border: 1.5px solid #523B31;
        background: #9DC095;
        color: #523B31;
        font: 800 12.5px/1.2 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-hire-btn:hover:not(:disabled) { background: #7FA777; color: #FFFDF9; }
      .res-hire-btn:disabled {
        background: #EAE2D7;
        color: #8B776D;
        border-color: rgba(82, 59, 49, 0.28);
        cursor: not-allowed;
      }

      /* Bảng Tin Phố Trọ */
      .res-feed-list { display: flex; flex-direction: column; gap: 10px; overflow-y: auto; padding-right: 4px; }
      .res-post-card {
        background: #FAF6F0;
        border: 1.5px solid rgba(82, 59, 49, 0.18);
        border-radius: 16px;
        padding: 13px 14px;
        display: flex;
        gap: 11px;
      }
      .res-post-body { flex: 1; min-width: 0; }
      .res-post-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .res-post-author { font-size: 13.5px; font-weight: 800; }
      .res-post-handle { font-size: 11.5px; font-weight: 600; color: #8B776D; margin-left: 5px; }
      .res-post-time { font-size: 11px; color: #8B776D; }
      .res-post-text { margin: 6px 0 9px; font-size: 13.5px; line-height: 1.5; color: #523B31; }
      .res-post-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .res-mood-tag {
        font-size: 11px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1px solid rgba(82, 59, 49, 0.2);
      }
      .res-mood-tag.praise { background: #EBF4E8; color: #4A6F43; }
      .res-mood-tag.feedback { background: #FBEFEF; color: #9C5A5A; }
      .res-like-btn {
        border: 1.5px solid rgba(82, 59, 49, 0.25);
        background: #FFFDF9;
        color: #523B31;
        border-radius: 999px;
        padding: 4px 10px;
        font: 700 12px/1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-like-btn.liked { background: #FBEFEF; border-color: #523B31; color: #B95D5D; }

      .res-mini-btn {
        padding: 5px 10px;
        border-radius: 9px;
        border: 1.5px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        font: 800 11.5px/1.1 'Nunito', sans-serif;
        cursor: pointer;
      }
      .res-mini-btn.danger { background: #F3C6C6; }

      @media (max-width: 720px) {
        .cb-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
      }
      @media (max-width: 640px) {
        .res-top-bar { top: 52px; left: 10px; gap: 6px; }
        .res-cand-grid { grid-template-columns: 1fr; }
        .cb-progress-banner { padding: 10px 14px; gap: 10px; }
        .cb-header { padding: 12px 14px; }
        .cb-toolbar { padding: 8px 14px; }
        .cb-grid-scroll { padding: 6px 14px 16px; }
        .cb-detail-body { grid-template-columns: 1fr; }
      }
      @media (max-width: 520px) {
        .cb-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      }
    `;
    document.head.appendChild(style);

    // Thanh công cụ gọn gàng phía trên trái: Đồng hồ + Nút mở Sổ Công Dân + Bảng Tin Phố Trọ
    const topBar = document.createElement('div');
    topBar.className = 'res-top-bar';
    topBar.id = 'resTopBar';
    topBar.innerHTML = `
      <div class="res-clock-pill" id="resClockPill" title="Khung giờ sinh hoạt của cư dân">
        <span id="resClockIcon">☀</span>
        <span id="resClockText">08:45</span>
        <span class="res-clock-period" id="resClockPeriod">· Sáng</span>
      </div>
      <button class="cb-open-btn" id="btnOpenCitizenBook" type="button" title="Mở Sổ Danh Sách Công Dân">
        <span>📖 Sổ Công Dân</span>
        <span class="cb-open-count" id="cbOpenCount">3/18</span>
        <span class="cb-ready-dot" id="cbReadyDot" hidden></span>
      </button>
      <button class="res-feed-btn" id="btnOpenFeed" type="button" title="Xem bình luận đời thường của cư dân">
        <span>💬 Phố Trọ</span>
        <span class="res-unread-badge is-zero" id="resUnreadBadge">0</span>
      </button>
    `;
    document.body.appendChild(topBar);

    // Modal Sổ "Danh Sách Công Dân" (4 thẻ / hàng + thanh tiến trình + khung chi tiết)
    const bookModal = document.createElement('div');
    bookModal.id = 'resCitizenBookModal';
    bookModal.className = 'cb-modal-backdrop';
    bookModal.hidden = true;
    bookModal.setAttribute('role', 'dialog');
    bookModal.setAttribute('aria-modal', 'true');
    bookModal.setAttribute('aria-labelledby', 'cbBookTitle');
    bookModal.innerHTML = `
      <div class="cb-book-shell">
        <div class="cb-header">
          <div class="cb-title-group">
            <div class="cb-title-emblem" aria-hidden="true">📒</div>
            <div>
              <h2 id="cbBookTitle">Danh Sách Công Dân</h2>
              <p class="cb-title-sub">Bộ sưu tập cư dân thị trấn Cozy Town · Bấm vào từng thẻ để xem hồ sơ</p>
            </div>
          </div>
          <button class="cb-close-btn" id="btnCloseCitizenBook" type="button" aria-label="Đóng Sổ Công Dân">✕</button>
        </div>

        <div class="cb-progress-banner">
          <div class="cb-dual-badge" aria-hidden="true">${DUAL_CITIZEN_ICON_SVG}</div>
          <div class="cb-progress-col">
            <div class="cb-progress-top">
              <div class="cb-progress-label" id="cbProgressLabel">
                Số lượng công dân đã tuyển dụng: <strong>3/18</strong>
              </div>
              <div class="cb-meta-pills">
                <span class="cb-meta-pill star" id="cbMetaTownStar">★ Thành phố Lv.1</span>
                <span class="cb-meta-pill srs" id="cbMetaSrsCount">📚 SRS Cấp 2+: 0 từ</span>
              </div>
            </div>
            <div class="cb-progress-track">
              <div class="cb-progress-fill" id="cbProgressFill" style="width: 17%;"></div>
              <span class="cb-progress-pct" id="cbProgressPct">3 / 18 (17%)</span>
            </div>
          </div>
        </div>

        <div class="cb-toolbar">
          <div class="cb-filter-row" id="cbFilterRow">
            <button class="cb-filter-pill active" data-cbf="all" type="button">Tất cả</button>
            <button class="cb-filter-pill" data-cbf="unlocked" type="button">Đã mở</button>
            <button class="cb-filter-pill" data-cbf="locked" type="button">Chưa mở</button>
            <button class="cb-filter-pill" data-cbf="D" type="button">Hạng D</button>
            <button class="cb-filter-pill" data-cbf="C" type="button">Hạng C</button>
            <button class="cb-filter-pill" data-cbf="B" type="button">Hạng B</button>
            <button class="cb-filter-pill" data-cbf="A" type="button">Hạng A</button>
          </div>
          <span class="cb-tip-text">✨ Học từ vựng SRS Cấp 2+ hoặc lên Cấp sao để mở khóa</span>
        </div>

        <div class="cb-grid-scroll">
          <div class="cb-grid" id="cbCitizenGrid"></div>
        </div>

        <!-- Khung chi tiết thẻ gọn bên trong Sổ Công Dân -->
        <div class="cb-detail-overlay" id="cbDetailOverlay" hidden>
          <div class="cb-detail-card" id="cbDetailCard" role="dialog" aria-modal="true"></div>
        </div>
      </div>
    `;
    document.body.appendChild(bookModal);

    // Modal Hồ Sơ Ứng Viên
    const candModal = document.createElement('div');
    candModal.id = 'resCandidateModal';
    candModal.className = 'res-modal-backdrop';
    candModal.hidden = true;
    candModal.setAttribute('role', 'dialog');
    candModal.setAttribute('aria-modal', 'true');
    candModal.innerHTML = `
      <div class="res-modal-card">
        <div class="res-modal-head">
          <div>
            <h2 id="resCandTitle">Hồ Sơ Ứng Viên</h2>
            <p class="res-modal-sub" id="resCandSub">Chọn khách thuê có ngân sách và yêu cầu phù hợp với nội thất phòng & tiện ích khu phố.</p>
          </div>
          <button class="icon-close" id="btnCloseCandModal" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="res-modal-toolbar">
          <div id="resCandSummary" class="res-filter-pills"></div>
          <button class="btn-soft" id="btnRefreshCandidates" type="button" style="padding:6px 12px;font-size:12.5px;">
            ↻ Đổi nhóm ứng viên
          </button>
        </div>
        <div class="res-cand-grid" id="resCandGrid"></div>
      </div>
    `;
    document.body.appendChild(candModal);

    // Modal Bảng Tin Phố Trọ
    const feedModal = document.createElement('div');
    feedModal.id = 'resFeedModal';
    feedModal.className = 'res-modal-backdrop';
    feedModal.hidden = true;
    feedModal.setAttribute('role', 'dialog');
    feedModal.setAttribute('aria-modal', 'true');
    feedModal.innerHTML = `
      <div class="res-modal-card" style="width:min(560px,100%);">
        <div class="res-modal-head">
          <div>
            <h2>💬 Bảng Tin Phố Trọ</h2>
            <p class="res-modal-sub">Nhịp sống đời thường & phản hồi thật từ cư dân khu phố Cozy Town.</p>
          </div>
          <button class="icon-close" id="btnCloseFeedModal" type="button" aria-label="Đóng">✕</button>
        </div>
        <div class="res-modal-toolbar">
          <div class="res-filter-pills" id="resFeedFilters">
            <button class="res-pill active" data-ff="all" type="button">Tất cả</button>
            <button class="res-pill" data-ff="praise" type="button">Khen ngợi</button>
            <button class="res-pill" data-ff="feedback" type="button">Góp ý</button>
          </div>
          <button class="btn-soft" id="btnNewFeedPost" type="button" style="padding:6px 12px;font-size:12.5px;">
            ↻ Nghe ngóng tin mới
          </button>
        </div>
        <div class="res-feed-list" id="resFeedList"></div>
      </div>
    `;
    document.body.appendChild(feedModal);

    // Gắn sự kiện cho các nút
    document.getElementById('btnOpenCitizenBook')?.addEventListener('click', openCitizenBookModal);
    document.getElementById('btnCloseCitizenBook')?.addEventListener('click', closeCitizenBookModal);
    document.getElementById('btnOpenFeed')?.addEventListener('click', openFeedModal);
    document.getElementById('btnCloseFeedModal')?.addEventListener('click', closeFeedModal);
    document.getElementById('btnCloseCandModal')?.addEventListener('click', closeCandidatesModal);

    document.querySelectorAll('#cbFilterRow .cb-filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentBookFilter = btn.dataset.cbf || 'all';
        document.querySelectorAll('#cbFilterRow .cb-filter-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderCitizenBookModal();
      });
    });

    document.getElementById('cbDetailOverlay')?.addEventListener('click', (e) => {
      if (e.target && e.target.id === 'cbDetailOverlay') closeCitizenDetailCard();
    });

    bookModal.addEventListener('click', (e) => {
      if (e.target === bookModal) closeCitizenBookModal();
    });

    document.getElementById('btnRefreshCandidates')?.addEventListener('click', () => {
      if (!currentCandidateLotId) return;
      generateCandidatesForHouse(currentCandidateLotId, true);
      renderCandidatesModal();
    });

    document.getElementById('btnNewFeedPost')?.addEventListener('click', () => {
      generateContextualPost(false);
      renderFeedModal();
    });

    document.querySelectorAll('#resFeedFilters .res-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentFeedFilter = btn.dataset.ff;
        document.querySelectorAll('#resFeedFilters .res-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        renderFeedModal();
      });
    });

    candModal.addEventListener('click', (e) => {
      if (e.target === candModal) closeCandidatesModal();
    });
    feedModal.addEventListener('click', (e) => {
      if (e.target === feedModal) closeFeedModal();
    });

    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const detailOverlay = document.getElementById('cbDetailOverlay');
        if (detailOverlay && !detailOverlay.hidden) {
          closeCitizenDetailCard();
        } else if (!bookModal.hidden) {
          closeCitizenBookModal();
        } else if (!candModal.hidden) {
          closeCandidatesModal();
        } else if (!feedModal.hidden) {
          closeFeedModal();
        }
      }
    });
  }

  function updateClockPill() {
    const t = getTimeInfo();
    const iconEl = document.getElementById('resClockIcon');
    const textEl = document.getElementById('resClockText');
    const periodEl = document.getElementById('resClockPeriod');
    if (iconEl && iconEl.textContent !== t.icon) iconEl.textContent = t.icon;
    if (textEl && textEl.textContent !== t.text) textEl.textContent = t.text;
    if (periodEl && periodEl.textContent !== `· ${t.period}`) periodEl.textContent = `· ${t.period}`;
  }

  function updateFeedBadge() {
    const badge = document.getElementById('resUnreadBadge');
    if (!badge) return;
    const count = resData.unreadCount || 0;
    badge.textContent = count;
    badge.classList.toggle('is-zero', count <= 0);
  }

  function updateCitizenBookBadge() {
    const prog = getCollectionProgress();
    const countEl = document.getElementById('cbOpenCount');
    const dotEl = document.getElementById('cbReadyDot');
    if (countEl) countEl.textContent = `${prog.unlocked}/${prog.total}`;
    if (dotEl) dotEl.hidden = prog.readyCount <= 0;
  }

  // ==========================================================================
  // 8B. RENDER SỔ "DANH SÁCH CÔNG DÂN" & KHUNG CHI TIẾT THẺ (MỞ KHÓA / BỊ KHÓA)
  // ==========================================================================
  function openCitizenBookModal() {
    const modal = document.getElementById('resCitizenBookModal');
    if (!modal) return;
    closeCitizenDetailCard();
    renderCitizenBookModal();
    modal.hidden = false;
  }

  function closeCitizenBookModal() {
    closeCitizenDetailCard();
    const modal = document.getElementById('resCitizenBookModal');
    if (modal) modal.hidden = true;
  }

  function closeCitizenDetailCard() {
    activeDetailSpriteId = null;
    const overlay = document.getElementById('cbDetailOverlay');
    if (overlay) overlay.hidden = true;
  }

  function renderCitizenBookModal() {
    const prog = getCollectionProgress();
    const curTown = getTownLevel();
    const curSrs = getSrsLevel2Count();

    // 1. Cập nhật thanh tiến trình pastel & số liệu sống
    const labelEl = document.getElementById('cbProgressLabel');
    const fillEl = document.getElementById('cbProgressFill');
    const pctEl = document.getElementById('cbProgressPct');
    const starEl = document.getElementById('cbMetaTownStar');
    const srsEl = document.getElementById('cbMetaSrsCount');

    if (labelEl) {
      labelEl.innerHTML = `Số lượng công dân đã tuyển dụng: <strong>${prog.unlocked}/${prog.total}</strong>`;
    }
    if (fillEl) fillEl.style.width = `${Math.max(4, prog.pct)}%`;
    if (pctEl) pctEl.textContent = `${prog.unlocked} / ${prog.total} (${prog.pct}%)`;
    if (starEl) starEl.textContent = `★ Thành phố Lv.${curTown}`;
    if (srsEl) srsEl.textContent = `📚 SRS Cấp 2+: ${curSrs} từ`;
    updateCitizenBookBadge();

    // 2. Lọc & sắp xếp danh sách (ưu tiên hiển thị theo thứ tự sưu tầm từ D -> A, đã mở khóa rõ nét)
    const gridEl = document.getElementById('cbCitizenGrid');
    if (!gridEl) return;
    gridEl.innerHTML = '';

    const list = RESIDENT_PROFILES.filter((p) => {
      const unlocked = isCitizenUnlocked(p.spriteId);
      if (currentBookFilter === 'unlocked') return unlocked;
      if (currentBookFilter === 'locked') return !unlocked;
      if (['D', 'C', 'B', 'A'].includes(currentBookFilter)) return p.rank === currentBookFilter;
      return true;
    });

    if (!list.length) {
      gridEl.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:30px 10px;font-size:13px;font-weight:700;color:#886F63;">
          Chưa có công dân nào ở bộ lọc này.
        </div>
      `;
      return;
    }

    for (const profile of list) {
      const unlocked = isCitizenUnlocked(profile.spriteId);
      const unlockInfo = checkCitizenUnlockProgress(profile);
      const livingLot = unlocked ? findLotByTenant(profile.spriteId) : null;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = unlocked
        ? `cb-card is-unlocked rank-${profile.rank}`
        : `cb-card is-locked ${unlockInfo.readyToUnlock ? 'is-ready' : ''}`;

      if (unlocked) {
        // --- THẺ ĐÃ MỞ KHÓA ---
        const starsWrap = document.createElement('div');
        starsWrap.innerHTML = buildStarsRowHTML(profile.stars || 1, 5, false);

        const stage = document.createElement('div');
        stage.className = 'cb-stage';
        if (livingLot) {
          const homeTag = document.createElement('span');
          homeTag.className = 'cb-living-tag';
          homeTag.textContent = livingLot.code;
          stage.appendChild(homeTag);
        }
        stage.appendChild(renderBookSpriteCanvas(profile.spriteId, { locked: false, cssW: 96, cssH: 108 }));

        const nameEl = document.createElement('div');
        nameEl.className = 'cb-card-name';
        nameEl.textContent = profile.name;

        const footer = document.createElement('div');
        footer.className = 'cb-card-footer';
        footer.innerHTML = `
          <span class="cb-rank-badge rank-${profile.rank}" title="Hạng ${profile.rank}">${profile.rank}</span>
          <span class="cb-buff-pill" title="${profile.job} · Hiệu ứng ${profile.buffLabel}">
            <span class="cb-job-ic">${profile.jobIcon || '✨'}</span>
            <span class="cb-buff-val">${profile.buffLabel || '1.0x'}</span>
          </span>
        `;

        card.append(starsWrap.firstElementChild, stage, nameEl, footer);
      } else {
        // --- THẺ CHƯA MỞ KHÓA ---
        const lockCorner = document.createElement('span');
        lockCorner.className = 'cb-lock-corner';
        lockCorner.title = 'Công dân chưa mở khóa';
        lockCorner.innerHTML = LOCK_ICON_SVG;

        const starsWrap = document.createElement('div');
        starsWrap.innerHTML = buildStarsRowHTML(0, 5, true);

        const stage = document.createElement('div');
        stage.className = 'cb-stage';
        stage.appendChild(renderBookSpriteCanvas(profile.spriteId, { locked: true, cssW: 96, cssH: 108 }));

        const qBadge = document.createElement('span');
        qBadge.className = 'cb-mystery-q';
        qBadge.textContent = '???';
        stage.appendChild(qBadge);

        const nameEl = document.createElement('div');
        nameEl.className = 'cb-card-name';
        nameEl.textContent = `Công dân Hạng ${profile.rank}`;

        const hint = document.createElement('div');
        hint.className = 'cb-locked-hint';
        hint.textContent = unlockInfo.readyToUnlock
          ? '✨ Đủ điều kiện! Bấm mở khóa'
          : `★ Lv.${unlockInfo.reqTown} · ${unlockInfo.reqSrs} từ SRS 2+`;

        card.append(lockCorner, starsWrap.firstElementChild, stage, nameEl, hint);
      }

      card.addEventListener('click', () => openCitizenDetailCard(profile.spriteId));
      gridEl.appendChild(card);
    }
  }

  function openCitizenDetailCard(spriteId) {
    const profile = PROFILE_MAP.get(spriteId);
    const overlay = document.getElementById('cbDetailOverlay');
    const cardEl = document.getElementById('cbDetailCard');
    if (!profile || !overlay || !cardEl) return;

    activeDetailSpriteId = spriteId;
    const unlocked = isCitizenUnlocked(spriteId);
    const unlockInfo = checkCitizenUnlockProgress(profile);

    cardEl.innerHTML = '';

    // Header của khung chi tiết
    const top = document.createElement('div');
    top.className = 'cb-detail-top';
    top.innerHTML = `
      <div>
        <div style="font-size:11.5px;font-weight:900;color:#8C7366;text-transform:uppercase;letter-spacing:0.04em;">
          ${unlocked ? 'Hồ Sơ Công Dân Đã Mở Khóa' : '🔒 Hồ Sơ Bí Ẩn · Chưa Mở Khóa'}
        </div>
      </div>
      <button class="cb-close-btn" id="btnCloseDetailCard" type="button" aria-label="Đóng hồ sơ" style="width:30px;height:30px;font-size:13px;">✕</button>
    `;

    const body = document.createElement('div');
    body.className = 'cb-detail-body';

    // Cột trái: Khung ảnh sticker hoặc bóng ẩn danh
    const portraitBox = document.createElement('div');
    portraitBox.className = `cb-detail-portrait ${unlocked ? '' : 'is-locked'}`;

    const starsWrap = document.createElement('div');
    starsWrap.innerHTML = buildStarsRowHTML(unlocked ? profile.stars : 0, 5, !unlocked);

    const stage = document.createElement('div');
    stage.className = 'cb-detail-stage';
    stage.appendChild(renderBookSpriteCanvas(profile.spriteId, { locked: !unlocked, cssW: 108, cssH: 122 }));
    if (!unlocked) {
      const q = document.createElement('span');
      q.className = 'cb-mystery-q';
      q.textContent = '???';
      stage.appendChild(q);

      const lockB = document.createElement('span');
      lockB.className = 'cb-lock-corner';
      lockB.innerHTML = LOCK_ICON_SVG;
      stage.appendChild(lockB);
    }

    const badges = document.createElement('div');
    badges.className = 'cb-detail-badges';
    if (unlocked) {
      badges.innerHTML = `
        <span class="cb-rank-badge rank-${profile.rank}">${profile.rank}</span>
        <span class="cb-buff-pill">
          <span class="cb-job-ic">${profile.jobIcon || '✨'}</span>
          <span class="cb-buff-val">${profile.buffLabel || '1.0x'}</span>
        </span>
      `;
    } else {
      badges.innerHTML = `<span class="cb-rank-badge rank-${profile.rank}">Hạng ${profile.rank}</span>`;
    }

    portraitBox.append(starsWrap.firstElementChild, stage, badges);

    // Cột phải: Nội dung chi tiết
    const infoBox = document.createElement('div');
    infoBox.className = 'cb-detail-info';

    if (unlocked) {
      const livingLot = findLotByTenant(profile.spriteId);
      const budgetText = profile.isPlayer
        ? 'Chủ sở hữu khu phố Cozy Town'
        : `${profile.maxBudgetPerHour.toLocaleString('vi-VN')} xu/giờ`;

      // Tạo danh sách tiện ích mong muốn kèm trạng thái đã mở / chưa mở
      const facChips = [];
      for (const req of profile.requiredFacilities || []) {
        const hasFac = isTownFacilityAvailable(req.id, req.minLevel || 1);
        facChips.push(`<span class="cb-fac-chip ${hasFac ? 'ok' : 'lock'}">${hasFac ? '✓' : '🔒'} ${req.label}</span>`);
      }
      if (profile.minFurnitureLevel >= 2) {
        facChips.push(`<span class="cb-fac-chip">🛋️ Nội thất phòng Lv.${profile.minFurnitureLevel}+</span>`);
      }
      for (const extra of profile.desiredFacilities || []) {
        const already = (profile.requiredFacilities || []).some((r) => extra.includes(r.label) || r.label.includes(extra));
        if (!already && !extra.includes('Nội thất')) {
          facChips.push(`<span class="cb-fac-chip">✨ ${extra}</span>`);
        }
      }

      infoBox.innerHTML = `
        <h3>
          <span>${profile.name}</span>
          ${livingLot ? `<span class="res-tier-tag t2">🏡 Đang ở ${livingLot.code}</span>` : `<span class="res-tier-tag t${profile.tier}">${profile.tierLabel}</span>`}
        </h3>
        <div class="cb-detail-job">${profile.jobIcon || '✨'} ${profile.job} · ${profile.handle}</div>
        <div class="cb-detail-rows">
          <div class="cb-detail-row">
            <span class="cb-detail-row-label">Mức chi trả tối đa / giờ & Buff</span>
            <span class="cb-detail-row-val">💰 ${budgetText} · ⚡ ${profile.buffLabel} (${profile.buffDesc})</span>
          </div>
          <div class="cb-detail-row">
            <span class="cb-detail-row-label">Thói quen yêu thích</span>
            <span class="cb-detail-row-val">🌿 ${profile.habitLabel}</span>
          </div>
          <div class="cb-detail-row">
            <span class="cb-detail-row-label">Tiện ích mong muốn</span>
            <div class="cb-detail-fac-list">${facChips.join('')}</div>
          </div>
        </div>
        <p class="cb-detail-bio">“${profile.bio}”</p>
      `;
    } else {
      // Khung ghi chú ngắn gọn điều kiện mở khóa cho thẻ bị khóa
      infoBox.innerHTML = `
        <h3>
          <span>Công dân bí ẩn ???</span>
          <span class="res-tier-tag t${profile.tier}">${profile.tierLabel}</span>
        </h3>
        <div class="cb-detail-job">🔒 Hoàn thành 1 trong 2 điều kiện dưới đây để mở khóa hồ sơ:</div>
        <div class="cb-unlock-cond-list">
          <div class="cb-cond-box ${unlockInfo.townMet ? 'met' : ''}">
            <span>⭐ Đạt Cấp sao thành phố <strong>Lv.${unlockInfo.reqTown}</strong></span>
            <span class="cb-cond-stat">${unlockInfo.townMet ? '✓ Đã đạt' : `${unlockInfo.curTown}/${unlockInfo.reqTown} ★`}</span>
          </div>
          <div class="cb-cond-box ${unlockInfo.srsMet ? 'met' : ''}">
            <span>📚 Có <strong>${unlockInfo.reqSrs} từ vựng</strong> đạt <code>SRS Cấp 2+</code></span>
            <span class="cb-cond-stat">${unlockInfo.srsMet ? '✓ Đã đạt' : `${unlockInfo.curSrs}/${unlockInfo.reqSrs} từ`}</span>
          </div>
        </div>
        <p class="cb-detail-bio">
          💡 Mẹo: Học ôn từ vựng trong mục Flashcard/SRS để nâng từ lên <strong>SRS Cấp 2+</strong>, nâng Cấp sao thị trấn hoặc ký hợp đồng trực tiếp khi mở khóa phòng mới!
        </p>
      `;

      if (unlockInfo.readyToUnlock) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cb-unlock-action-btn';
        btn.textContent = '✨ Đủ điều kiện! Mở khóa hồ sơ công dân ngay';
        btn.addEventListener('click', () => {
          unlockCitizenInBook(profile.spriteId, false);
          renderCitizenBookModal();
          openCitizenDetailCard(profile.spriteId);
        });
        infoBox.appendChild(btn);
      }
    }

    body.append(portraitBox, infoBox);
    cardEl.append(top, body);

    cardEl.querySelector('#btnCloseDetailCard')?.addEventListener('click', closeCitizenDetailCard);
    overlay.hidden = false;
  }

  // ==========================================================================
  // 9. RENDER MODAL HỒ SƠ ỨNG VIÊN & BẢNG TIN PHỐ TRỌ
  // ==========================================================================
  function openCandidatesModal(lotId, forceRefresh = false) {
    currentCandidateLotId = lotId;
    generateCandidatesForHouse(lotId, forceRefresh);
    renderCandidatesModal();
    const modal = document.getElementById('resCandidateModal');
    if (modal) modal.hidden = false;
  }

  function closeCandidatesModal() {
    const modal = document.getElementById('resCandidateModal');
    if (modal) modal.hidden = true;
    currentCandidateLotId = null;
  }

  function renderCandidatesModal() {
    const lotId = currentCandidateLotId;
    if (!lotId) return;

    const titleEl = document.getElementById('resCandTitle');
    const sumEl = document.getElementById('resCandSummary');
    const gridEl = document.getElementById('resCandGrid');
    if (!gridEl) return;

    const lotCode = getLotCode(lotId);
    const rawRent = getRawHouseRentPerHour(lotId);
    const avgFurn = getHouseAvgFurnitureLevel(lotId).toFixed(1);

    if (titleEl) titleEl.textContent = `🔑 Hồ Sơ Ứng Viên · ${lotCode}`;
    if (sumEl) {
      sumEl.innerHTML = `
        <span class="res-chip butter">Giá thuê phòng: ${rawRent} xu/h</span>
        <span class="res-chip">Nội thất TB: Lv.${avgFurn}</span>
        <span class="res-chip ${isTownFacilityAvailable('laundry') ? 'sage' : ''}">🫧 Giặt Sấy ${isTownFacilityAvailable('laundry') ? '✓' : '🔒'}</span>
        <span class="res-chip ${isTownFacilityAvailable('cafe') ? 'sage' : ''}">☕ Ăn Uống ${isTownFacilityAvailable('cafe') ? '✓' : '🔒'}</span>
        <span class="res-chip ${isTownFacilityAvailable('gym') ? 'sage' : ''}">🏋️ Gym ${isTownFacilityAvailable('gym') ? '✓' : '🔒'}</span>
      `;
    }

    const candIds = generateCandidatesForHouse(lotId, false);
    gridEl.innerHTML = '';

    candIds.forEach((spriteId) => {
      const p = PROFILE_MAP.get(spriteId);
      if (!p) return;
      const elig = checkCandidateEligibility(p, lotId);
      const canAffordRoom = p.maxBudgetPerHour >= rawRent;

      const card = document.createElement('article');
      card.className = 'res-cand-card';

      const top = document.createElement('div');
      top.className = 'res-tenant-top';
      top.appendChild(renderAvatarCanvas(p.spriteId, 48));

      const meta = document.createElement('div');
      meta.innerHTML = `
        <div class="res-tenant-name">
          <span>${p.name}</span>
          <span class="cb-rank-badge rank-${p.rank}" style="min-width:20px;height:19px;font-size:10.5px;padding:0 5px;border-radius:7px;">${p.rank}</span>
          <span class="res-tier-tag t${p.tier}">${p.tierLabel}</span>
        </div>
        <div class="res-tenant-sub">${p.jobIcon || ''} ${p.job} · ${p.buffLabel || '1.0x'}</div>
      `;
      top.appendChild(meta);

      const stats = document.createElement('div');
      stats.className = 'res-cand-stats';
      stats.innerHTML = `
        <span class="res-chip ${canAffordRoom ? 'butter' : 'peach'}">Ngân sách: tối đa ${p.maxBudgetPerHour.toLocaleString('vi-VN')} xu/h</span>
        <span class="res-chip">${p.habitLabel}</span>
      `;

      const bio = document.createElement('p');
      bio.className = 'res-cand-bio';
      bio.textContent = p.bio;

      const req = document.createElement('div');
      if (elig.ok) {
        req.innerHTML = `<span class="res-req-pill ok">${canAffordRoom ? '✓ Phù hợp hoàn toàn với phòng này' : '⚠ Phòng đang cao hơn ngân sách tối đa'}</span>`;
      } else {
        req.innerHTML = `<span class="res-req-pill warn">✕ Yêu cầu: ${elig.missing.join(' · ')}</span>`;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'res-hire-btn';
      btn.disabled = !elig.ok;
      btn.textContent = elig.ok ? `Ký hợp đồng đón ${p.name}` : 'Chưa đủ điều kiện đón khách này';
      btn.addEventListener('click', () => hireCandidateForHouse(lotId, p.spriteId));

      card.append(top, stats, bio, req, btn);
      gridEl.appendChild(card);
    });
  }

  function openFeedModal() {
    const modal = document.getElementById('resFeedModal');
    if (!modal) return;
    resData.unreadCount = 0;
    saveResidentStorage();
    updateFeedBadge();

    if (resData.feedPosts.length === 0) {
      generateContextualPost(false);
      generateContextualPost(false);
    }

    renderFeedModal();
    modal.hidden = false;
  }

  function closeFeedModal() {
    const modal = document.getElementById('resFeedModal');
    if (modal) modal.hidden = true;
  }

  function formatRelativeTime(ts) {
    const sec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
    if (sec < 30) return 'Vừa xong';
    if (sec < 60) return `${sec} giây trước`;
    const mins = Math.floor(sec / 60);
    if (mins < 60) return `${mins} phút trước`;
    return `${Math.floor(mins / 60)} giờ trước`;
  }

  function renderFeedModal() {
    const listEl = document.getElementById('resFeedList');
    if (!listEl) return;

    const posts = resData.feedPosts.filter((p) => currentFeedFilter === 'all' || p.mood === currentFeedFilter);
    if (!posts.length) {
      listEl.innerHTML = `<div class="res-modal-sub" style="text-align:center;padding:24px 0;">Chưa có tin mới ở mục này. Bấm "Nghe ngóng tin mới" nhé!</div>`;
      return;
    }

    listEl.innerHTML = '';
    const moodText = { praise: 'Khen ngợi', feedback: 'Góp ý', life: 'Đời thường' };

    for (const post of posts) {
      const card = document.createElement('article');
      card.className = 'res-post-card';
      card.appendChild(renderAvatarCanvas(post.spriteId, 42));

      const body = document.createElement('div');
      body.className = 'res-post-body';
      body.innerHTML = `
        <div class="res-post-meta">
          <div>
            <span class="res-post-author">${post.name}</span>
            <span class="res-post-handle">${post.handle} · ${post.roomId}</span>
          </div>
          <span class="res-post-time">${post.gameTime || ''} · ${formatRelativeTime(post.createdAt)}</span>
        </div>
        <p class="res-post-text">${post.text}</p>
        <div class="res-post-actions">
          <span class="res-mood-tag ${post.mood}">${moodText[post.mood] || 'Đời thường'}</span>
          <button class="res-like-btn ${post.liked ? 'liked' : ''}" type="button">
            ${post.liked ? '♥ Đã thả tim' : '♡ Thả tim (+1♥)'}
          </button>
        </div>
      `;

      body.querySelector('.res-like-btn')?.addEventListener('click', () => {
        if (!post.liked) {
          post.liked = true;
          saveResidentStorage();
          const cur = global.CozyBridge?.getState?.();
          if (cur) global.CozyBridge.updateState({ hearts: cur.hearts + 1 });
          global.CozyBridge?.toast(`Bạn đã thả tim cho ${post.name} (+1♥)`, 'sage');
          renderFeedModal();
        }
      });

      card.appendChild(body);
      listEl.appendChild(card);
    }
  }

  // ==========================================================================
  // 10. TIÊM HỒ SƠ CƯ DÂN & CẢNH BÁO NGÂN SÁCH VÀO THẺ NHÀ CỦA UPGRADES.JS (#upHouseCard)
  // ==========================================================================
  function detectLotFromCard(cardEl) {
    const titleEl = cardEl.querySelector('.up-card-title, .bld-insp-title');
    if (!titleEl) return null;
    const text = titleEl.textContent || '';
    for (const lot of getLots()) {
      if (text.includes(lot.code) || text.includes(lot.name)) {
        return lot;
      }
    }
    return null;
  }

  function enhanceHouseCard() {
    const cardEl = document.getElementById('upHouseCard') || document.getElementById('bldInspector');
    if (!cardEl || cardEl.hidden) {
      lastAutoOpenedVacantLot = null;
      return;
    }

    if (cardEl.querySelector('[data-res-enhanced="1"]')) return;

    const lot = detectLotFromCard(cardEl);
    if (!lot || !isLotUnlocked(lot)) return;

    const anchorEl = cardEl.querySelector('.up-summary, .bld-summary-bar') || cardEl.querySelector('.up-card-head');
    const tenantId = getHouseTenantId(lot.id);

    // TRƯỜNG HỢP A: NHÀ ĐANG TRỐNG -> MỞ HỒ SƠ ỨNG VIÊN
    if (!tenantId) {
      const box = document.createElement('div');
      box.className = 'res-vacant-box';
      box.dataset.resEnhanced = '1';
      box.innerHTML = `
        <p><strong>${lot.code}</strong> đang trống. Hãy chọn ứng viên có ngân sách phù hợp với nội thất & tiện ích khu phố!</p>
        <button class="res-hire-btn" type="button">🔑 Mở Hồ Sơ Ứng Viên (4 khách)</button>
      `;
      box.querySelector('button')?.addEventListener('click', () => openCandidatesModal(lot.id, false));
      anchorEl?.insertAdjacentElement('afterend', box);

      if (lastAutoOpenedVacantLot !== lot.id) {
        lastAutoOpenedVacantLot = lot.id;
        openCandidatesModal(lot.id, false);
      }
      return;
    }

    // TRƯỜNG HỢP B: NHÀ CÓ CƯ DÂN -> HIỆN HỒ SƠ + CẢNH BÁO QUÁ SỨC CHI TRẢ (NẾU CÓ)
    lastAutoOpenedVacantLot = null;
    const budget = getBudgetStatus(lot.id);
    const profile = budget.profile;
    if (!profile) return;

    const actor = scheduledActors.get(lot.id);
    const box = document.createElement('div');
    box.className = `res-tenant-box ${budget.overBudget ? 'is-overbudget' : ''}`;
    box.dataset.resEnhanced = '1';

    const top = document.createElement('div');
    top.className = 'res-tenant-top';
    top.appendChild(renderAvatarCanvas(profile.spriteId, 44));

    const info = document.createElement('div');
    info.innerHTML = `
      <div class="res-tenant-name">
        <span>${profile.name}</span>
        <span class="cb-rank-badge rank-${profile.rank}" style="min-width:19px;height:18px;font-size:10px;padding:0 5px;border-radius:6px;">${profile.rank}</span>
        <span class="res-tier-tag t${profile.tier}">${profile.tierLabel}</span>
      </div>
      <div class="res-tenant-sub">${profile.jobIcon || ''} ${profile.job} · Ngân sách tối đa ${profile.maxBudgetPerHour.toLocaleString('vi-VN')} xu/h</div>
    `;
    top.appendChild(info);

    const act = document.createElement('div');
    act.className = 'res-tenant-activity';
    act.textContent = `${actor?.icon || '✨'} ${actor?.activityLabel || profile.habitLabel}`;

    box.append(top, act);

    if (budget.overBudget) {
      const alertEl = document.createElement('div');
      alertEl.className = 'res-budget-alert';
      alertEl.innerHTML = `
        <div>
          💸 <strong>Giá thuê (${budget.effectiveRent.toLocaleString('vi-VN')} xu/h)</strong> đang vượt ngân sách của
          <strong>${profile.name}</strong> (tối đa ${budget.maxBudget.toLocaleString('vi-VN')} xu/h). Độ hài lòng đang giảm dần!
        </div>
        <div class="res-budget-actions">
          <button class="res-waive-btn" data-act="waive" type="button">
            🤝 Giảm bớt phụ phí giữ khách (${budget.maxBudget} xu/h)
          </button>
          <button class="res-evict-btn solid" data-act="evict" type="button">
            💐 Mời trả phòng lịch sự (tuyển khách giàu hơn)
          </button>
        </div>
      `;
      alertEl.querySelector('[data-act="waive"]')?.addEventListener('click', () => waiveExtraFees(lot.id));
      alertEl.querySelector('[data-act="evict"]')?.addEventListener('click', () => evictResidentPolitely(lot.id));
      box.appendChild(alertEl);
    } else {
      if (budget.waiverActive) {
        const note = document.createElement('div');
        note.className = 'res-waiver-note';
        note.textContent = `✓ Đã giảm phụ phí giữ khách (${budget.effectiveRent} xu/h thay vì ${budget.rawRent} xu/h)`;
        box.appendChild(note);
      }

      const evictWrap = document.createElement('div');
      evictWrap.style.marginTop = '8px';
      const evictBtn = document.createElement('button');
      evictBtn.type = 'button';
      evictBtn.className = 'res-evict-btn';
      evictBtn.textContent = 'Mời trả phòng lịch sự (Thanh lý hợp đồng)';
      evictBtn.addEventListener('click', () => {
        evictWrap.innerHTML = `
          <div class="res-budget-alert" style="margin-top:0;background:#FAF6F0;border-color:#523B31;color:#523B31;">
            Gửi lời cảm ơn và mời <strong>${profile.name}</strong> trả phòng để tuyển khách thu nhập cao hơn?
            <div style="display:flex;gap:7px;justify-content:flex-end;margin-top:7px;">
              <button class="res-mini-btn" data-c="no" type="button">Giữ lại</button>
              <button class="res-mini-btn danger" data-c="yes" type="button">Xác nhận</button>
            </div>
          </div>
        `;
        evictWrap.querySelector('[data-c="no"]')?.addEventListener('click', () => {
          evictWrap.innerHTML = '';
          evictWrap.appendChild(evictBtn);
        });
        evictWrap.querySelector('[data-c="yes"]')?.addEventListener('click', () => evictResidentPolitely(lot.id));
      });
      evictWrap.appendChild(evictBtn);
      box.appendChild(evictWrap);
    }

    anchorEl?.insertAdjacentElement('afterend', box);
  }

  function refreshHouseCardTenantSection() {
    const old = document.querySelector('#upHouseCard [data-res-enhanced="1"], #bldInspector [data-res-enhanced="1"]');
    if (old) old.remove();
    enhanceHouseCard();
  }

  function observeHouseCards() {
    for (const id of ['upHouseCard', 'bldInspector']) {
      const el = document.getElementById(id);
      if (!el || el._resObserved) continue;
      el._resObserved = true;
      const obs = new MutationObserver(() => enhanceHouseCard());
      obs.observe(el, { childList: true, attributes: true, attributeFilter: ['hidden'] });
    }
  }

  function hookModalOpenCheck() {
    if (!global.CozyBridge || typeof global.CozyBridge.isAnyModalOpen !== 'function') return;
    if (global.CozyBridge._resModalHooked) return;
    const orig = global.CozyBridge.isAnyModalOpen.bind(global.CozyBridge);
    global.CozyBridge._resModalHooked = true;
    global.CozyBridge.isAnyModalOpen = function () {
      const book = document.getElementById('resCitizenBookModal');
      const cand = document.getElementById('resCandidateModal');
      const feed = document.getElementById('resFeedModal');
      if ((book && !book.hidden) || (cand && !cand.hidden) || (feed && !feed.hidden)) return true;
      return orig();
    };
  }

  // ==========================================================================
  // 11. VÒNG LẶP CẬP NHẬT & KHỞI TẠO MODULE
  // ==========================================================================
  let lastTs = 0;

  function residentLoop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animClock += dt;

    updateResidents(dt);
    requestAnimationFrame(residentLoop);
  }

  function initResidents() {
    injectUIAndStyles();
    hookModalOpenCheck();
    updateClockPill();
    updateFeedBadge();
    updateCitizenBookBadge();

    const waitReady = (tries = 0) => {
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas?.getContext?.('2d');
      // Đợi upgrades.js & town-map.js gắn xong hook canvas trước để thứ tự vẽ chuẩn 100%
      const upReady = !global.UpgradesEngine || Boolean(ctx?._upgradesHooked) || tries > 22;

      if (canvas && global.BuildingEngine && upReady) {
        installCanvasAndSpriteHooks();
        observeHouseCards();
        enhanceHouseCard();
        updateCitizenBookBadge();
        if (resData.feedPosts.length === 0) {
          generateContextualPost(false);
        }
      } else if (tries < 60) {
        setTimeout(() => waitReady(tries + 1), 50);
      }
    };
    waitReady();

    requestAnimationFrame(residentLoop);
  }

  // Xuất API sạch ra global (giữ nguyên 100% tên biến & hàm cũ để không lỗi building.js, events.js)
  global.RESIDENT_PROFILES = RESIDENT_PROFILES;
  global.ResidentsEngine = {
    PROFILES: RESIDENT_PROFILES,
    HIREABLE_PROFILES,
    CONFIG: RESIDENTS_CONFIG,
    getProfile: (id) => PROFILE_MAP.get(id) || null,
    getTimeInfo,
    getActors: () => scheduledActors,
    getHouseTenant: getHouseTenantId,
    getBudgetStatus,
    waiveExtraFees,
    openCandidatesModal,
    closeCandidatesModal,
    openFeedModal,
    closeFeedModal,
    evictResidentPolitely,
    generatePostNow: () => generateContextualPost(true),
    // API mới cho Sổ Danh Sách Công Dân (Bước C1)
    openCitizenBookModal,
    closeCitizenBookModal,
    getCollectionProgress,
    isCitizenUnlocked,
    unlockCitizenInBook,
    getSrsLevel2Count,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResidents);
  } else {
    initResidents();
  }
})(window);
