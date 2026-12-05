/**
 * ============================================================================
 * COZY APARTMENT — HAPPY CITIZENS 10-SLOT INTERIOR & UPGRADES (upgrades.js)
 * ============================================================================
 * Nâng cấp trải nghiệm xem sâu bên trong ngôi nhà & mua sắm nội thất:
 *  1. Click vào bất kỳ ngôi nhà nào (S. Villa A, S. Villa B...) -> tự động kích
 *     hoạt Camera Zoom cận cảnh nửa trên màn hình & trượt lên Bảng Quản Lý nửa
 *     dưới gồm 2 tab gọn gàng: [Tòa nhà] và [Cư dân].
 *  2. 10 vị trí nội thất độc lập trong mỗi căn nhà 2.5D:
 *     Giường ngủ, Bàn bếp mini, Bàn ăn/làm việc + ghế đẩu, Bồn cầu, Vòi sen tắm,
 *     Bồn tắm gỗ, Tủ đầu giường, Đèn ngủ treo tường (tỏa quầng sáng vàng ấm ban
 *     đêm), Chậu cây xương rồng/hoa và Thảm trải sàn.
 *  3. Lưới 10 ô món đồ (2x5) hiển thị icon vẽ sắc nét, cấp độ (0, 1, 2, 3),
 *     mức tăng tiền thuê (+X/H) & sao (++). Bấm chọn món nào lập tức hiện mũi
 *     tên màu vàng nhún nhảy trỏ đúng vị trí món đồ đó trong nhà ở nửa trên.
 *  4. Bấm Nâng cấp -> trừ Xu + mở 1 câu ôn từ vựng đến hạn trong srs.js. Trả
 *     lời đúng -> món đồ lập tức hiện ra hoặc biến hóa sang mẫu cao cấp hơn
 *     kèm hiệu ứng sao lấp lánh!
 *
 * Bảo toàn 100% localStorage cũ (tự động nâng cấp dữ liệu từ 4 món -> 10 món)
 * tại khóa: cozy_apt_upgrades_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. UPGRADES_CONFIG — 10 VỊ TRÍ NỘI THẤT ĐỘC LẬP & MỐC THĂNG CẤP THỊ TRẤN
  // ==========================================================================
  const UPGRADES_CONFIG = {
    storageKey: 'cozy_apt_upgrades_v1',

    palette: {
      outline: '#5C4B43',
      milk: '#FFFDF9',
      cream: '#FAF6F0',
      sage: '#8DB882',
      sageSoft: '#EBF4E8',
      peach: '#F3C6C6',
      peachSoft: '#FBEFEF',
      butter: '#F6DF9B',
      muted: '#8B776D',
    },

    economy: {
      baseRentPerHour: 30,
      payoutCycleSeconds: 20,
      maxPendingStacks: 4,
      srsMasteredReps: 2,
    },

    // 10 món đồ nội thất độc lập bố trí khớp sàn 2.5D (3.1 x 3.1) của building.js
    furniture: [
      {
        id: 'bed',
        name: 'Giường ngủ',
        maxLevel: 3,
        starterLevel: 1,
        newHouseLevel: 1,
        upgradeCosts: [40, 65, 145],        // [Lv0->1, Lv1->2, Lv2->3]
        rentPerHour: [0, 16, 42, 78],       // [Lv0, Lv1, Lv2, Lv3]
        heartBonus: [2, 4, 8],
        stars: ['+', '++', '+++'],
        slot: { rx: 1.14, ry: 0.18, w: 0.98, d: 1.14, arrowElev: 34, sortOffset: 0.02 },
        levelNames: ['Chưa đặt giường', 'Giường gỗ thường', 'Giường đệm hồng pastel', 'Giường Canopy Luxury'],
        levelDesc: [
          'Chưa có giường ngủ trong phòng.',
          'Giường khung gỗ mộc đơn giản, gọn gàng.',
          'Giường đệm hồng pastel có gối êm ái cực chill.',
          'Giường 4 cột có rèm voan pastel & dây đèn sao ấm.',
        ],
      },
      {
        id: 'kitchen',
        name: 'Bàn bếp mini',
        maxLevel: 3,
        starterLevel: 1,
        newHouseLevel: 0,
        upgradeCosts: [45, 70, 155],
        rentPerHour: [0, 14, 40, 74],
        heartBonus: [2, 4, 8],
        stars: ['+', '++', '+++'],
        slot: { rx: 0.14, ry: 0.20, w: 0.82, d: 0.78, arrowElev: 30, sortOffset: 0.02 },
        levelNames: ['Góc bếp trống', 'Kệ bếp mini gỗ mộc', 'Bếp Pastel ấm nước', 'Bếp Chef & Lò nướng'],
        levelDesc: [
          'Đặt bàn bếp mini để cư dân nấu ăn tại nhà.',
          'Bàn bếp gỗ nhỏ có bồn rửa và bếp nấu cơ bản.',
          'Tủ bếp xanh xô thơm & ấm đun bốc khói ấm áp.',
          'Bếp cao cấp tích hợp lò nướng vàng & máy pha cà phê.',
        ],
      },
      {
        id: 'table',
        name: 'Bàn ăn & Ghế đẩu',
        maxLevel: 3,
        starterLevel: 1,
        newHouseLevel: 1,
        upgradeCosts: [38, 60, 135],
        rentPerHour: [0, 12, 34, 64],
        heartBonus: [2, 3, 7],
        stars: ['+', '++', '+++'],
        slot: { rx: 2.08, ry: 1.66, w: 0.84, d: 0.78, arrowElev: 28, sortOffset: 0.04 },
        levelNames: ['Góc bàn trống', 'Bàn gỗ & 2 ghế đẩu', 'Bàn học ăn Pastel', 'Bàn Bistro hoa & bánh'],
        levelDesc: [
          'Đặt bàn ăn / bàn làm việc kèm ghế đẩu tiện lợi.',
          'Bàn gỗ vuông mộc mạc kèm 2 ghế đẩu tròn xinh.',
          'Bàn kem có khăn trải pastel, tách trà & ghế đệm êm.',
          'Bàn Bistro tinh tế có lọ hoa nhỏ và bánh ngọt thơm.',
        ],
      },
      {
        id: 'toilet',
        name: 'Bồn cầu',
        maxLevel: 3,
        starterLevel: 1,
        newHouseLevel: 1,
        upgradeCosts: [32, 52, 115],
        rentPerHour: [0, 10, 26, 48],
        heartBonus: [1, 3, 6],
        stars: ['+', '++', '+++'],
        slot: { rx: 0.14, ry: 2.36, w: 0.44, d: 0.44, arrowElev: 26, sortOffset: 0.02 },
        levelNames: ['Chưa lắp bồn cầu', 'Bồn cầu sứ trắng', 'Bồn cầu nắp hồng', 'Bồn cầu thông minh'],
        levelDesc: [
          'Lắp bồn cầu sạch sẽ cho khu phòng tắm.',
          'Bồn cầu sứ men trắng gọn gàng tiêu chuẩn.',
          'Bồn cầu bo tròn pastel nắp hồng kèm hộp giấy.',
          'Bồn cầu thông minh tự động có đèn báo xanh dịu.',
        ],
      },
      {
        id: 'shower',
        name: 'Vòi sen tắm',
        maxLevel: 3,
        starterLevel: 1,
        newHouseLevel: 0,
        upgradeCosts: [36, 58, 128],
        rentPerHour: [0, 12, 30, 56],
        heartBonus: [2, 3, 6],
        stars: ['+', '++', '+++'],
        slot: { rx: 0.10, ry: 1.46, w: 0.42, d: 0.42, arrowElev: 38, sortOffset: 0.02 },
        levelNames: ['Chưa lắp vòi sen', 'Vòi sen inox cơ bản', 'Vòi sen đồng vàng', 'Vòi sen Spa mưa rơi'],
        levelDesc: [
          'Lắp vòi sen gắn tường cho khu phòng tắm.',
          'Vòi sen inox cổ cong gọn gàng tiện dụng.',
          'Vòi sen đồng vàng sang trọng kèm kệ xà phòng thơm.',
          'Vòi sen mưa rơi Spa có vách kính & tia nước lấp lánh.',
        ],
      },
      {
        id: 'tub',
        name: 'Bồn tắm gỗ',
        maxLevel: 3,
        starterLevel: 1,
        newHouseLevel: 0,
        upgradeCosts: [48, 75, 165],
        rentPerHour: [0, 18, 46, 86],
        heartBonus: [3, 5, 9],
        stars: ['+', '++', '+++'],
        slot: { rx: 0.62, ry: 1.88, w: 0.64, d: 0.66, arrowElev: 30, sortOffset: 0.03 },
        levelNames: ['Chưa đặt bồn tắm', 'Bồn tắm gỗ tròn', 'Bồn gỗ Hinoki đầy bọt', 'Bồn Onsen Hoa Anh Đào'],
        levelDesc: [
          'Đặt bồn tắm gỗ để cư dân ngâm mình thư giãn.',
          'Bồn tắm thùng gỗ ấm áp đầy nước trong mát.',
          'Bồn tắm gỗ Hinoki ngập bọt trắng bồng bềnh & vịt vàng.',
          'Bồn tắm Onsen cao cấp có cánh hoa đào & nến thơm.',
        ],
      },
      {
        id: 'nightstand',
        name: 'Tủ đầu giường',
        maxLevel: 3,
        starterLevel: 0,
        newHouseLevel: 0,
        upgradeCosts: [35, 55, 120],
        rentPerHour: [0, 12, 30, 54],
        heartBonus: [2, 3, 6],
        stars: ['+', '++', '+++'],
        slot: { rx: 2.24, ry: 0.20, w: 0.50, d: 0.48, arrowElev: 28, sortOffset: 0.02 },
        levelNames: ['Chưa đặt tủ', 'Tủ gỗ 1 ngăn', 'Tủ Pastel đồng hồ', 'Tủ Vintage đèn pha lê'],
        levelDesc: [
          'Bấm mua để đặt tủ đầu giường xinh xắn cạnh giường.',
          'Tủ gỗ nhỏ 1 ngăn kéo có tay nắm đồng xinh.',
          'Tủ hồng pastel 2 ngăn kèm đồng hồ báo thức nhỏ.',
          'Tủ Vintage chạm khắc kem kèm khung ảnh & đèn pha lê.',
        ],
      },
      {
        id: 'wallLamp',
        name: 'Đèn ngủ treo tường',
        maxLevel: 3,
        starterLevel: 1,
        newHouseLevel: 0,
        upgradeCosts: [34, 56, 124],
        rentPerHour: [0, 11, 28, 52],
        heartBonus: [2, 4, 7],
        stars: ['+', '++', '+++'],
        slot: { rx: 1.56, ry: 0.04, w: 0.34, d: 0.20, arrowElev: 52, sortOffset: -0.05 },
        levelNames: ['Chưa gắn đèn ngủ', 'Đèn tường tròn ấm', 'Đèn chụp hoa Tulip', 'Đèn Trăng Sao cổ tích'],
        levelDesc: [
          'Gắn đèn ngủ treo tường tỏa quầng sáng vàng ấm ban đêm.',
          'Đèn cầu thủy tinh ấm áp tỏa sáng dịu vào ban đêm.',
          'Đèn tường chụp hoa tulip đào tỏa quầng sáng rộng.',
          'Đèn trăng sao ánh vàng cổ tích sưởi ấm cả căn phòng đêm.',
        ],
      },
      {
        id: 'plant',
        name: 'Chậu cây / Hoa',
        maxLevel: 3,
        starterLevel: 0,
        newHouseLevel: 0,
        upgradeCosts: [30, 48, 108],
        rentPerHour: [0, 10, 25, 46],
        heartBonus: [2, 4, 7],
        stars: ['+', '++', '+++'],
        slot: { rx: 2.52, ry: 0.88, w: 0.42, d: 0.42, arrowElev: 30, sortOffset: 0.02 },
        levelNames: ['Góc cửa sổ trống', 'Chậu xương rồng mini', 'Chậu hoa Pastel nở', 'Cây Monstera & hoa'],
        levelDesc: [
          'Thêm mảng xanh dễ thương bên góc cửa sổ nắng.',
          'Chậu đất nung trồng cây xương rồng 2 tay nở hoa hồng.',
          'Chậu gốm kem trồng khóm hoa hồng vàng tươi tắn.',
          'Chậu gốm sọc mint trồng cây xanh lớn & hoa thơm.',
        ],
      },
      {
        id: 'rug',
        name: 'Thảm trải sàn',
        maxLevel: 3,
        starterLevel: 0,
        newHouseLevel: 0,
        upgradeCosts: [32, 54, 118],
        rentPerHour: [0, 11, 28, 52],
        heartBonus: [2, 3, 6],
        stars: ['+', '++', '+++'],
        slot: { rx: 1.28, ry: 1.48, w: 0.84, d: 0.74, arrowElev: 18, sortOffset: -0.6 },
        levelNames: ['Sàn gỗ trơn', 'Thảm dệt kem mộc', 'Thảm Xô Thơm mềm', 'Thảm hoa Pastel nhung'],
        levelDesc: [
          'Trải tấm thảm êm giữa phòng giúp tăng ấm cúng.',
          'Thảm dệt sợi tự nhiên màu kem cát dịu mắt.',
          'Thảm lông xù xanh xô thơm có họa tiết quả trám kem.',
          'Thảm nhung viền sò pastel hồng kem sang trọng.',
        ],
      },
    ],

    // 9 mốc thăng cấp Thị trấn Lv.1 -> Lv.10 (cân chỉnh theo hệ 10 món nội thất)
    milestones: [
      {
        targetLevel: 2,
        title: 'Phố Trọ Khởi Sắc',
        reqFurnitureLevels: 25,
        reqFacilityLevels: 2,
        reqSrsLv2: 2,
        bonusCoins: 140,
        bonusHearts: 10,
        unlockedLotText: 'Mở ô đất trống (+) cho S. Villa E (Biệt Thự Sân Vườn)',
        unlockedFacilityText: 'Mở cửa & sáng đèn: Tiệm Giặt Sấy Tự Động (Lv.2)',
        unlockedTenants: [
          { spriteId: 'baker', name: 'Thợ làm bánh', note: 'Thích bếp ấm & bánh thơm' },
          { spriteId: 'officeLady', name: 'Cô nàng công sở', note: 'Cần phòng gọn & cà phê sáng' },
        ],
      },
      {
        targetLevel: 3,
        title: 'Góc Phố Thơm Cà Phê',
        reqFurnitureLevels: 34,
        reqFacilityLevels: 4,
        reqSrsLv2: 4,
        bonusCoins: 200,
        bonusHearts: 12,
        unlockedLotText: 'Nâng chuẩn khu phố — Tăng +10% trần tiền thuê toàn khu',
        unlockedFacilityText: 'Mở cửa & sáng đèn: Khu Ăn Uống & Cà Phê ngoài trời (Lv.3)',
        unlockedTenants: [
          { spriteId: 'foodCritic', name: 'Nhà phê bình ẩm thực', note: 'Đam mê quán cà phê & góc bếp xịn' },
          { spriteId: 'grandma', name: 'Bà cụ đan len', note: 'Yêu không gian yên bình' },
        ],
      },
      {
        targetLevel: 4,
        title: 'Khu Trọ Sân Vườn',
        reqFurnitureLevels: 45,
        reqFacilityLevels: 6,
        reqSrsLv2: 6,
        bonusCoins: 260,
        bonusHearts: 15,
        unlockedLotText: 'Mở ô đất trống (+) cho S. Villa F (Biệt Thự Phố Nắng)',
        unlockedFacilityText: 'Mở rộng dịch vụ phố trọ — Tăng tốc tích lũy tiền thuê',
        unlockedTenants: [
          { spriteId: 'musician', name: 'Nhạc công indie', note: 'Ưa đèn ngủ ấm & tiệm giặt ủi nhanh' },
          { spriteId: 'milkTeaLady', name: 'Tiểu thư trà sữa', note: 'Yêu giường đệm hồng pastel' },
        ],
      },
      {
        targetLevel: 5,
        title: 'Phố Trọ Năng Động',
        reqFurnitureLevels: 56,
        reqFacilityLevels: 7,
        reqSrsLv2: 8,
        bonusCoins: 340,
        bonusHearts: 18,
        unlockedLotText: 'Quy hoạch mở rộng đại lộ Đông — chuẩn bị cho biệt thự mới',
        unlockedFacilityText: 'Mở cửa & sáng đèn: Phòng Tập Gym & Yoga (Lv.5)',
        unlockedTenants: [
          { spriteId: 'gymCoach', name: 'HLV Gym', note: 'Khách ruột của Phòng Gym & Yoga' },
          { spriteId: 'handyman', name: 'Thợ sửa chữa', note: 'Nhiệt tình giúp đỡ cả khu phố' },
        ],
      },
      {
        targetLevel: 6,
        title: 'Phố Nắng Thanh Bình',
        reqFurnitureLevels: 68,
        reqFacilityLevels: 8,
        reqSrsLv2: 10,
        bonusCoins: 440,
        bonusHearts: 20,
        unlockedLotText: 'Mở ô đất trống (+) cho S. Villa G (Biệt Thự Pastel Đông)',
        unlockedFacilityText: 'Toàn bộ 4 khu tiện ích đạt trạng thái sáng đèn sôi động',
        unlockedTenants: [
          { spriteId: 'lady', name: 'Tiểu thư hoa', note: 'Trả giá thuê cao cho nội thất Lv.2+' },
          { spriteId: 'streamer', name: 'Nữ Streamer', note: 'Cần bàn làm việc & đèn ngủ xịn' },
        ],
      },
      {
        targetLevel: 7,
        title: 'Khu Dân Cư Kiểu Mẫu',
        reqFurnitureLevels: 82,
        reqFacilityLevels: 9,
        reqSrsLv2: 12,
        bonusCoins: 540,
        bonusHearts: 22,
        unlockedLotText: 'Nâng cấp cảnh quan vỉa hè — Thưởng danh hiệu Phố Sạch Đẹp',
        unlockedFacilityText: 'Tăng hiệu suất thưởng giá thuê từ các tiện ích Lv.3',
        unlockedTenants: [
          { spriteId: 'cozyguy', name: 'Chàng trai Hoodie', note: 'Yêu căn phòng ấm áp & cacao nóng' },
          { spriteId: 'developer', name: 'Lập trình viên', note: 'Khách thuê lâu dài, trả thuê đều' },
        ],
      },
      {
        targetLevel: 8,
        title: 'Khu Biệt Thự Pastel Đông',
        reqFurnitureLevels: 96,
        reqFacilityLevels: 10,
        reqSrsLv2: 14,
        bonusCoins: 700,
        bonusHearts: 26,
        unlockedLotText: 'Mở ô đất trống (+) cho S. Villa H (Dinh Thự Phố Trọ VIP)',
        unlockedFacilityText: 'Dịch vụ chăm sóc cư dân VIP hoạt động toàn thời gian',
        unlockedTenants: [
          { spriteId: 'idol', name: 'Ca sĩ Idol', note: 'Khách hạng sang yêu bồn tắm Onsen Lv.3' },
          { spriteId: 'streamer', name: 'Nữ Streamer VIP', note: 'Sẵn sàng thuê căn hộ cao cấp' },
        ],
      },
      {
        targetLevel: 9,
        title: 'Thị Trấn Đáng Sống',
        reqFurnitureLevels: 112,
        reqFacilityLevels: 11,
        reqSrsLv2: 16,
        bonusCoins: 880,
        bonusHearts: 30,
        unlockedLotText: 'Hoàn thiện hạ tầng cao cấp toàn khu phố Cozy Town',
        unlockedFacilityText: 'Hệ sinh thái tiện ích đạt chuẩn 5 sao Cozy Town',
        unlockedTenants: [
          { spriteId: 'manager', name: 'Chú quản lý cấp cao', note: 'Trả tiền thuê cao & thưởng thêm tim' },
          { spriteId: 'milkTeaLady', name: 'Tiểu thư trà sữa VIP', note: 'Yêu thích mọi góc phố pastel' },
        ],
      },
      {
        targetLevel: 10,
        title: 'Dinh Thự Phố Trọ Đỉnh Cao',
        reqFurnitureLevels: 130,
        reqFacilityLevels: 12,
        reqSrsLv2: 18,
        bonusCoins: 1250,
        bonusHearts: 40,
        unlockedLotText: 'Hoàn thiện trọn vẹn 8/8 biệt thự phố trọ Cozy Town!',
        unlockedFacilityText: 'Mở khóa danh hiệu Thị Trấn Hoàn Mỹ Lv.10 (+25% thưởng thu nhập)',
        unlockedTenants: [
          { spriteId: 'vipBusinessman', name: 'Doanh nhân VIP', note: 'Khách thuê đỉnh cao trả giá thuê cực lớn' },
          { spriteId: 'idol', name: 'Ngôi sao phòng trà', note: 'Cư dân danh dự của Cozy Town' },
        ],
      },
    ],
  };

  // ==========================================================================
  // 2. QUẢN LÝ TRẠNG THÁI 10 MÓN NỘI THẤT & TƯƠNG THÍCH NGƯỢC LOCALSTORAGE
  // ==========================================================================
  function createDefaultHouseUpgrade(isStarter = true) {
    const furn = {};
    for (const ft of UPGRADES_CONFIG.furniture) {
      furn[ft.id] = isStarter ? ft.starterLevel : ft.newHouseLevel;
    }
    return {
      furniture: furn,
      pendingRent: isStarter ? 18 : 0,
      pendingStacks: isStarter ? 1 : 0,
      rentTimer: 4,
    };
  }

  function loadUpgradeState() {
    const merged = { houses: {} };
    let parsed = null;
    try {
      const raw = localStorage.getItem(UPGRADES_CONFIG.storageKey);
      if (raw) parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }

    const lots = global.BUILDING_CONFIG?.lotTemplates || [];
    for (const lot of lots) {
      const isStarter = Boolean(lot.startsBuilt);
      const saved = parsed?.houses?.[lot.id];
      if (!saved) {
        merged.houses[lot.id] = createDefaultHouseUpgrade(isStarter);
      } else {
        const oldFurn = saved.furniture || {};
        const furn = {};
        for (const ft of UPGRADES_CONFIG.furniture) {
          let rawVal = oldFurn[ft.id];
          // Di trú dữ liệu cũ (4 món: bed, kitchen, study, bath -> 10 món)
          if (rawVal === undefined && ft.id === 'table' && oldFurn.study !== undefined) {
            rawVal = oldFurn.study;
          }
          if (rawVal === undefined && ft.id === 'tub' && oldFurn.bath !== undefined) {
            rawVal = oldFurn.bath;
          }
          const fallbackLv = isStarter ? ft.starterLevel : ft.newHouseLevel;
          const lv = Number(rawVal);
          furn[ft.id] = Number.isFinite(lv) ? Math.max(0, Math.min(ft.maxLevel, lv)) : fallbackLv;
        }
        merged.houses[lot.id] = {
          furniture: furn,
          pendingRent: Number.isFinite(saved.pendingRent) ? Math.max(0, saved.pendingRent) : 0,
          pendingStacks: Number.isFinite(saved.pendingStacks) ? Math.max(0, saved.pendingStacks) : 0,
          rentTimer: Number.isFinite(saved.rentTimer) ? Math.max(0, saved.rentTimer) : 0,
        };
      }
    }
    return merged;
  }

  let upState = null;

  function ensureHouseEntry(lotId) {
    if (!upState) upState = loadUpgradeState();
    if (!upState.houses[lotId]) {
      const lot = getLots().find((l) => l.id === lotId);
      upState.houses[lotId] = createDefaultHouseUpgrade(Boolean(lot?.startsBuilt));
    }
    return upState.houses[lotId];
  }

  function saveUpgradeState() {
    if (!upState) return;
    try {
      localStorage.setItem(UPGRADES_CONFIG.storageKey, JSON.stringify(upState));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. TÍNH TOÁN KINH TẾ, CẤP ĐỘ NGÔI NHÀ & MỐC THỊ TRẤN
  // ==========================================================================
  function getLots() {
    return global.BUILDING_CONFIG?.lotTemplates || [];
  }

  function getTownLevel() {
    return global.TOWN_STATE?.level || global.BuildingEngine?.getTownState?.()?.level || 1;
  }

  function isLotBuilt(lot) {
    if (global.TownEngine && typeof global.TownEngine.isLotBuilt === 'function') {
      return global.TownEngine.isLotBuilt(lot);
    }
    const ts = global.TOWN_STATE || global.BuildingEngine?.getTownState?.();
    if (!ts) return Boolean(lot.startsBuilt);
    if (Array.isArray(ts.builtLots)) return ts.builtLots.includes(lot.id);
    return Array.isArray(ts.unlockedLots) && ts.unlockedLots.includes(lot.id);
  }

  function getBuiltLots() {
    return getLots().filter(isLotBuilt);
  }

  function getFacilityRentBoostPct() {
    if (global.TownMapEngine && typeof global.TownMapEngine.getTotalRentBoostPct === 'function') {
      return global.TownMapEngine.getTotalRentBoostPct();
    }
    return 0;
  }

  function getTownBonusMultiplier() {
    const lv = getTownLevel();
    let mult = 1;
    if (lv >= 3) mult += 0.10;
    if (lv >= 10) mult += 0.25;
    return mult;
  }

  function getFurnitureLevel(lotId, furnId) {
    const entry = ensureHouseEntry(lotId);
    return entry.furniture[furnId] || 0;
  }

  function getHouseProgress(lotId) {
    const entry = ensureHouseEntry(lotId);
    let total = 0;
    let maxTotal = 0;
    for (const ft of UPGRADES_CONFIG.furniture) {
      total += entry.furniture[ft.id] || 0;
      maxTotal += ft.maxLevel;
    }
    // Quy đổi thành cấp ngôi nhà Lv.1 -> Lv.10 + % thanh tiến độ giống Happy Citizens
    const houseLevel = Math.min(10, 1 + Math.floor(total / 3));
    const stepBase = (houseLevel - 1) * 3;
    const pct = houseLevel >= 10 ? 100 : Math.min(100, Math.round(((total - stepBase) / 3) * 100));
    return { total, maxTotal, houseLevel, pct };
  }

  function getHouseRentPerHour(lotId) {
    const entry = ensureHouseEntry(lotId);
    let base = UPGRADES_CONFIG.economy.baseRentPerHour;
    for (const ft of UPGRADES_CONFIG.furniture) {
      const lv = Math.min(ft.maxLevel, Math.max(0, entry.furniture[ft.id] || 0));
      base += ft.rentPerHour[lv] || 0;
    }
    const facBoost = 1 + getFacilityRentBoostPct() / 100;
    return Math.round(base * facBoost * getTownBonusMultiplier());
  }

  function getItemNextRentDelta(ft, curLv) {
    if (curLv >= ft.maxLevel) return 0;
    const facBoost = 1 + getFacilityRentBoostPct() / 100;
    const townMult = getTownBonusMultiplier();
    const rawDelta = (ft.rentPerHour[curLv + 1] || 0) - (ft.rentPerHour[curLv] || 0);
    return Math.max(1, Math.round(rawDelta * facBoost * townMult));
  }

  function getHouseRentPerCycle(lotId) {
    return Math.max(10, Math.round(getHouseRentPerHour(lotId) / 4.5));
  }

  function getTotalFurnitureLevels() {
    let total = 0;
    for (const lot of getBuiltLots()) {
      const entry = ensureHouseEntry(lot.id);
      for (const ft of UPGRADES_CONFIG.furniture) {
        total += entry.furniture[ft.id] || 0;
      }
    }
    return total;
  }

  function getTotalFacilityLevels() {
    if (global.TOWN_MAP_CONFIG && global.TownMapEngine) {
      const tmState = global.TownMapEngine.getState();
      let sum = 0;
      for (const fac of global.TOWN_MAP_CONFIG.facilities) {
        if (global.TownMapEngine.isFacilityUnlocked(fac)) {
          sum += tmState.facilities?.[fac.id]?.level || 1;
        }
      }
      return sum;
    }
    return 1;
  }

  function getSrsLv2Count() {
    if (!global.SRS || typeof global.SRS.getAllWords !== 'function') return 0;
    const minReps = UPGRADES_CONFIG.economy.srsMasteredReps;
    return global.SRS.getAllWords().filter((w) => (w.reps || 0) >= minReps).length;
  }

  function getNextMilestoneStatus() {
    const curLv = getTownLevel();
    if (curLv >= 10) return { isMax: true, curLv, ready: false };
    const ms = UPGRADES_CONFIG.milestones.find((m) => m.targetLevel === curLv + 1);
    if (!ms) return { isMax: true, curLv, ready: false };

    const furnNow = getTotalFurnitureLevels();
    const facNow = getTotalFacilityLevels();
    const srsNow = getSrsLv2Count();

    const furnOk = furnNow >= ms.reqFurnitureLevels;
    const facOk = facNow >= ms.reqFacilityLevels;
    const srsOk = srsNow >= ms.reqSrsLv2;

    return {
      isMax: false,
      curLv,
      milestone: ms,
      furnNow,
      facNow,
      srsNow,
      furnOk,
      facOk,
      srsOk,
      ready: furnOk && facOk && srsOk,
    };
  }

  function syncOfflineEarningsRate() {
    if (!global.CozyBridge || typeof global.CozyBridge.setCoinsPerMinute !== 'function') return;
    let totalHourly = 0;
    for (const lot of getBuiltLots()) {
      totalHourly += getHouseRentPerHour(lot.id);
    }
    const perMin = Math.max(4, Math.round(totalHourly / 15));
    global.CozyBridge.setCoinsPerMinute(perMin);
  }

  // ==========================================================================
  // 4. TIỆN ÍCH VẼ 2.5D ISOMETRIC CHO 10 MÓN ĐỒ NỘI THẤT × 3 CẤP ĐỘ
  // ==========================================================================
  let animTime = 0;

  function getDeckH() {
    return Number.isFinite(global.TownEngine?.DECK_H) ? global.TownEngine.DECK_H : 10;
  }

  function isoToWorld(gx, gy) {
    if (global.TownEngine && typeof global.TownEngine.isoToWorld === 'function') {
      return global.TownEngine.isoToWorld(gx, gy);
    }
    return { x: (gx - gy) * 46, y: (gx + gy) * 23 };
  }

  function worldToIso(wx, wy) {
    if (global.TownEngine && typeof global.TownEngine.worldToIso === 'function') {
      return global.TownEngine.worldToIso(wx, wy);
    }
    const a = wx / 46;
    const b = wy / 23;
    return { gx: (a + b) / 2, gy: (b - a) / 2 };
  }

  function setOutline(ctx, w = 1.35) {
    ctx.strokeStyle = UPGRADES_CONFIG.palette.outline;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  function fillPoly(ctx, pts, fill, strokeW = 0) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (strokeW > 0) {
      setOutline(ctx, strokeW);
      ctx.stroke();
    }
  }

  function drawIsoQuad(ctx, gx, gy, w, d, fill, strokeW = 0, elev = 0) {
    const p0 = isoToWorld(gx, gy);
    const p1 = isoToWorld(gx + w, gy);
    const p2 = isoToWorld(gx + w, gy + d);
    const p3 = isoToWorld(gx, gy + d);
    if (elev !== 0) {
      p0.y -= elev; p1.y -= elev; p2.y -= elev; p3.y -= elev;
    }
    fillPoly(ctx, [p0, p1, p2, p3], fill, strokeW);
  }

  function drawIsoBox(ctx, gx, gy, w, d, h, colors, strokeW = 1.25, baseElev = 0) {
    const t0 = isoToWorld(gx, gy);
    const t1 = isoToWorld(gx + w, gy);
    const t2 = isoToWorld(gx + w, gy + d);
    const t3 = isoToWorld(gx, gy + d);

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

    fillPoly(ctx, leftFace, colors.left, strokeW);
    fillPoly(ctx, rightFace, colors.right, strokeW);
    fillPoly(ctx, top, colors.top, strokeW);
  }

  function drawIsoFace(ctx, gx1, gy1, gx2, gy2, h, fill, strokeW = 1.15, baseElev = 0) {
    const a = isoToWorld(gx1, gy1);
    const b = isoToWorld(gx2, gy2);
    fillPoly(
      ctx,
      [
        { x: a.x, y: a.y - baseElev - h },
        { x: b.x, y: b.y - baseElev - h },
        { x: b.x, y: b.y - baseElev },
        { x: a.x, y: a.y - baseElev },
      ],
      fill,
      strokeW
    );
  }

  // Khung nét đứt sáng dịu cho vị trí Lv.0 khi người chơi đang chọn để mua mới
  function drawEmptySlotPreview(ctx, lot, ft) {
    const deckH = getDeckH();
    const s = ft.slot;
    const pulse = 0.45 + Math.sin(animTime * 4.5) * 0.2;
    drawIsoQuad(ctx, lot.gx + s.rx, lot.gy + s.ry, s.w, s.d, `rgba(255, 229, 130, ${pulse * 0.42})`, 0, deckH + 0.5);

    const p0 = isoToWorld(lot.gx + s.rx, lot.gy + s.ry);
    const p1 = isoToWorld(lot.gx + s.rx + s.w, lot.gy + s.ry);
    const p2 = isoToWorld(lot.gx + s.rx + s.w, lot.gy + s.ry + s.d);
    const p3 = isoToWorld(lot.gx + s.rx, lot.gy + s.ry + s.d);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#E6A82E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y - deckH - 0.5);
    ctx.lineTo(p1.x, p1.y - deckH - 0.5);
    ctx.lineTo(p2.x, p2.y - deckH - 0.5);
    ctx.lineTo(p3.x, p3.y - deckH - 0.5);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // --- 1. GIƯỜNG NGỦ (Lv.1 gỗ thường -> Lv.2 đệm hồng pastel gối êm -> Lv.3 Canopy Luxury) ---
  function drawFurnitureBed(ctx, lot, lv) {
    const deckH = getDeckH();
    const bx = lot.gx + 1.14;
    const by = lot.gy + 0.18;

    if (lv === 1) {
      // Giường gỗ thường gọn gàng
      drawIsoBox(ctx, bx, by, 0.98, 1.12, 10, { top: '#FFFDF9', left: '#D4A87E', right: '#BA8D64' }, 1.25, deckH);
      drawIsoBox(ctx, bx, by, 0.98, 0.15, 21, { top: '#DFB68E', left: '#C99B70', right: '#B18359' }, 1.25, deckH);
      drawIsoBox(ctx, bx + 0.14, by + 0.18, 0.70, 0.24, 4.2, { top: '#FFFDF9', left: '#EFE7DC', right: '#E0D5C7' }, 1.0, deckH + 10);
      drawIsoBox(ctx, bx + 0.04, by + 0.44, 0.90, 0.64, 4.5, { top: '#E8D9B5', left: '#D5C39C', right: '#C2AE86' }, 1.15, deckH + 10);
    } else if (lv === 2) {
      // Giường đệm hồng pastel có 2 gối êm & chăn bồng bềnh
      drawIsoBox(ctx, bx, by, 0.98, 1.14, 12, { top: '#FFFDF9', left: '#F1DFD2', right: '#DEC9BA' }, 1.3, deckH);
      drawIsoBox(ctx, bx, by, 0.98, 0.16, 25, { top: '#F9D6DC', left: '#E9BAC3', right: '#D6A4AE' }, 1.3, deckH);
      // 2 gối êm pastel
      drawIsoBox(ctx, bx + 0.10, by + 0.18, 0.36, 0.26, 5.2, { top: '#FFFDF9', left: '#F3EAE0', right: '#E4D8CA' }, 1.0, deckH + 12);
      drawIsoBox(ctx, bx + 0.52, by + 0.18, 0.36, 0.26, 5.2, { top: '#FFF3CE', left: '#F0E1B4', right: '#DECFA0' }, 1.0, deckH + 12);
      // Chăn đệm hồng pastel chần bông
      drawIsoBox(ctx, bx + 0.03, by + 0.45, 0.92, 0.68, 6.0, { top: '#F7C6D0', left: '#E6AEBA', right: '#D498A5' }, 1.2, deckH + 12);
      const puff = isoToWorld(bx + 0.49, by + 0.80);
      ctx.fillStyle = 'rgba(255, 253, 249, 0.52)';
      ctx.beginPath();
      ctx.ellipse(puff.x - 5, puff.y - deckH - 19, 9, 4.2, 0.25, 0, Math.PI * 2);
      ctx.ellipse(puff.x + 7, puff.y - deckH - 16, 8, 3.8, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Lv.3: Giường Canopy Luxury 4 cột rèm voan pastel + đèn dây vàng
      drawIsoBox(ctx, bx, by, 1.0, 1.16, 13, { top: '#FFFDF9', left: '#D4A57B', right: '#BA8B61' }, 1.35, deckH);
      drawIsoBox(ctx, bx, by, 1.0, 0.16, 27, { top: '#E8C299', left: '#CFA47A', right: '#B88C62' }, 1.3, deckH);
      drawIsoBox(ctx, bx + 0.10, by + 0.18, 0.36, 0.26, 5.5, { top: '#FFFDF9', left: '#EFE7DD', right: '#E0D6C9' }, 1.0, deckH + 13);
      drawIsoBox(ctx, bx + 0.54, by + 0.18, 0.36, 0.26, 5.5, { top: '#F6CCD5', left: '#E5B4BF', right: '#D29EA9' }, 1.0, deckH + 13);
      drawIsoBox(ctx, bx + 0.03, by + 0.46, 0.94, 0.68, 6.2, { top: '#9DC095', left: '#85AB7D', right: '#72976A' }, 1.25, deckH + 13);
      drawIsoQuad(ctx, bx + 0.05, by + 0.48, 0.90, 0.16, '#FAF0CE', 0, deckH + 19.2);

      const postH = 42;
      const cs = [
        isoToWorld(bx + 0.04, by + 0.04),
        isoToWorld(bx + 0.96, by + 0.04),
        isoToWorld(bx + 0.96, by + 1.12),
        isoToWorld(bx + 0.04, by + 1.12),
      ];
      setOutline(ctx, 1.8);
      for (const c of cs) {
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - deckH - 12);
        ctx.lineTo(c.x, c.y - deckH - postH);
        ctx.stroke();
      }
      const topPts = cs.map((c) => ({ x: c.x, y: c.y - deckH - postH }));
      fillPoly(ctx, topPts, 'rgba(255, 250, 244, 0.78)', 1.35);

      ctx.fillStyle = 'rgba(243, 198, 198, 0.58)';
      for (const idx of [0, 1, 2, 3]) {
        const c = cs[idx];
        ctx.beginPath();
        ctx.moveTo(c.x, c.y - deckH - postH);
        ctx.quadraticCurveTo(c.x + (idx % 2 === 0 ? -5 : 5), c.y - deckH - postH + 14, c.x, c.y - deckH - 15);
        ctx.lineTo(c.x + (idx % 2 === 0 ? 3.5 : -3.5), c.y - deckH - 15);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 4; i++) {
        const t = (i + 0.5) / 4;
        const lx = topPts[3].x + (topPts[2].x - topPts[3].x) * t;
        const ly = topPts[3].y + (topPts[2].y - topPts[3].y) * t + Math.sin(t * Math.PI) * 3;
        ctx.fillStyle = '#FFE48E';
        ctx.beginPath();
        ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // --- 2. BÀN BẾP MINI ---
  function drawFurnitureKitchen(ctx, lot, lv) {
    const deckH = getDeckH();
    const kx = lot.gx + 0.14;
    const ky = lot.gy + 0.20;

    if (lv === 1) {
      drawIsoBox(ctx, kx, ky, 0.52, 0.78, 15, { top: '#F5EAD9', left: '#DFC5A6', right: '#C9AC8B' }, 1.25, deckH);
      // Bồn rửa inox nhỏ + bếp đơn
      drawIsoQuad(ctx, kx + 0.08, ky + 0.08, 0.34, 0.28, '#C8D8E0', 1.0, deckH + 15.2);
      const burner = isoToWorld(kx + 0.26, ky + 0.56);
      ctx.fillStyle = '#6D625B';
      ctx.beginPath();
      ctx.ellipse(burner.x, burner.y - deckH - 15.5, 6.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (lv === 2) {
      drawIsoBox(ctx, kx, ky, 0.56, 0.82, 16.5, { top: '#FFFDF9', left: '#B6D4AE', right: '#9DBF94' }, 1.3, deckH);
      drawIsoQuad(ctx, kx + 0.10, ky + 0.08, 0.34, 0.26, '#BCE0EC', 1.0, deckH + 16.7);
      // Ấm đun pastel hồng bốc khói ấm
      drawIsoBox(ctx, kx + 0.14, ky + 0.48, 0.26, 0.24, 7.5, { top: '#F5C4CE', left: '#E4AEBA', right: '#D199A5' }, 1.1, deckH + 16.5);
      const st = isoToWorld(kx + 0.27, ky + 0.60);
      ctx.save();
      ctx.strokeStyle = 'rgba(180, 160, 148, 0.75)';
      ctx.lineWidth = 1.4;
      const wv = Math.sin(animTime * 3.0 + lot.gx) * 2.5;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y - deckH - 25);
      ctx.quadraticCurveTo(st.x + wv, st.y - deckH - 31, st.x - wv * 0.5, st.y - deckH - 38);
      ctx.stroke();
      ctx.restore();
    } else {
      // Lv.3: Bếp Chef Mini + lò nướng vàng ấm + kệ gia vị treo tường
      drawIsoBox(ctx, kx, ky - 0.02, 0.60, 0.84, 18, { top: '#FFFDF9', left: '#8DB882', right: '#76A26C' }, 1.35, deckH);
      drawIsoFace(ctx, kx + 0.61, ky + 0.14, kx + 0.61, ky + 0.58, 10, '#F7CE82', 1.1, deckH + 3.5);
      // Máy pha cà phê hồng pastel trên mặt bàn
      drawIsoBox(ctx, kx + 0.12, ky + 0.08, 0.28, 0.24, 10, { top: '#F3C6C6', left: '#E0AFAF', right: '#CE9A9A' }, 1.05, deckH + 18);
      // Kệ treo gia vị trên tường trái-sau
      drawIsoBox(ctx, kx - 0.02, ky + 0.10, 0.16, 0.62, 3.5, { top: '#E8CCA8', left: '#D4B28A', right: '#BE9B73' }, 1.0, deckH + 32);
    }
  }

  // --- 3. BÀN ĂN / BÀN LÀM VIỆC + GHẾ ĐẨU ---
  function drawFurnitureTable(ctx, lot, lv) {
    const deckH = getDeckH();
    const tx = lot.gx + 2.16;
    const ty = lot.gy + 1.72;

    // 2 ghế đẩu xinh hai bên bàn
    const stoolTop = lv === 1 ? '#E6C6A0' : (lv === 2 ? '#A5CEB6' : '#F3C6C6');
    const stoolLeft = lv === 1 ? '#CCA67E' : (lv === 2 ? '#8CB89F' : '#DFACAC');
    const stoolRight = lv === 1 ? '#B58F68' : (lv === 2 ? '#78A38A' : '#CA9595');

    drawIsoBox(ctx, tx - 0.24, ty + 0.14, 0.26, 0.26, 8.5, { top: stoolTop, left: stoolLeft, right: stoolRight }, 1.1, deckH);
    drawIsoBox(ctx, tx + 0.22, ty + 0.56, 0.26, 0.26, 8.5, { top: stoolTop, left: stoolLeft, right: stoolRight }, 1.1, deckH);

    if (lv === 1) {
      // Bàn gỗ mộc & tách trà nhỏ
      drawIsoBox(ctx, tx + 0.06, ty + 0.06, 0.58, 0.44, 14, { top: '#F0D7B4', left: '#D4B38B', right: '#BD9B73' }, 1.25, deckH);
      drawIsoBox(ctx, tx + 0.24, ty + 0.18, 0.16, 0.16, 4, { top: '#FFFDF9', left: '#E5DDD2', right: '#D4C9BC' }, 0.9, deckH + 14);
    } else if (lv === 2) {
      // Bàn học & ăn pastel xanh kem có laptop & sách
      drawIsoBox(ctx, tx + 0.04, ty + 0.04, 0.64, 0.48, 15, { top: '#FFFDF9', left: '#E3C8A8', right: '#CCA984' }, 1.3, deckH);
      drawIsoQuad(ctx, tx + 0.12, ty + 0.08, 0.48, 0.40, '#DCEEF5', 0, deckH + 15.2);
      drawIsoBox(ctx, tx + 0.18, ty + 0.14, 0.28, 0.20, 2.5, { top: '#9DC095', left: '#85AB7D', right: '#72976A' }, 0.95, deckH + 15);
    } else {
      // Lv.3: Bàn Bistro cao cấp có đĩa bánh kem & bình hoa nhỏ + tựa lưng ghế
      drawIsoBox(ctx, tx + 0.02, ty + 0.02, 0.68, 0.52, 16, { top: '#FFFDF9', left: '#E5C4A0', right: '#CEAA84' }, 1.35, deckH);
      drawIsoQuad(ctx, tx + 0.10, ty + 0.06, 0.52, 0.44, '#FBEFEF', 0, deckH + 16.2);
      const cake = isoToWorld(tx + 0.34, ty + 0.28);
      ctx.fillStyle = '#F6DF9B';
      setOutline(ctx, 1.0);
      ctx.beginPath();
      ctx.ellipse(cake.x, cake.y - deckH - 18, 6.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F28CA0';
      ctx.beginPath();
      ctx.arc(cake.x, cake.y - deckH - 20, 2.2, 0, Math.PI * 2);
      ctx.fill();
      // Lọ hoa nhỏ
      const fl = isoToWorld(tx + 0.54, ty + 0.16);
      ctx.fillStyle = '#A5C7DC';
      ctx.beginPath();
      ctx.arc(fl.x, fl.y - deckH - 19, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F3C6C6';
      ctx.beginPath();
      ctx.arc(fl.x, fl.y - deckH - 23.5, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- 4. BỒN CẦU ---
  function drawFurnitureToilet(ctx, lot, lv) {
    const deckH = getDeckH();
    const x = lot.gx + 0.16;
    const y = lot.gy + 2.38;
    const seatCol = lv === 1 ? '#FFFDF9' : (lv === 2 ? '#F7C6D0' : '#E2F3F7');

    // Két nước sau
    drawIsoBox(ctx, x, y, 0.18, 0.36, lv === 3 ? 17 : 19, {
      top: '#FFFDF9', left: '#EDE8E2', right: '#DCD5CC',
    }, 1.2, deckH);
    // Thân bồn sứ
    drawIsoBox(ctx, x + 0.16, y + 0.04, 0.24, 0.28, 10, {
      top: seatCol, left: '#F3EEE8', right: '#E2DBD2',
    }, 1.2, deckH);

    // Đèn LED xanh nhỏ cho Lv.3 thông minh hoặc nút gạt sáng bóng
    const led = isoToWorld(x + 0.14, y + 0.34);
    if (lv === 3) {
      ctx.fillStyle = '#7CE0C3';
      ctx.beginPath();
      ctx.arc(led.x, led.y - deckH - 13, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (lv === 2) {
      ctx.fillStyle = '#FFFDF9';
      setOutline(ctx, 0.9);
      ctx.beginPath();
      ctx.arc(led.x - 4, led.y - deckH - 10, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // --- 5. VÒI SEN TẮM ---
  function drawFurnitureShower(ctx, lot, lv) {
    const deckH = getDeckH();
    const x = lot.gx + 0.10;
    const y = lot.gy + 1.50;

    // Đế thoát nước trên sàn gạch tắm
    drawIsoBox(ctx, x + 0.04, y + 0.02, 0.34, 0.34, 2.2, {
      top: '#EFF8FA', left: '#CEE2E8', right: '#B9D1D9',
    }, 1.0, deckH);

    const p = isoToWorld(x + 0.06, y + 0.18);
    const pipeColor = lv === 1 ? '#B8C2CC' : (lv === 2 ? '#E8BF6A' : '#F2CA6B');

    ctx.save();
    // Vách kính Spa cho Lv.3
    if (lv === 3) {
      drawIsoFace(ctx, x + 0.04, y + 0.38, x + 0.40, y + 0.38, 28, 'rgba(216, 242, 250, 0.45)', 1.1, deckH + 2);
    }

    // Ống vòi sen gắn tường
    ctx.strokeStyle = pipeColor;
    ctx.lineWidth = lv === 3 ? 3.2 : 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - deckH - 4);
    ctx.lineTo(p.x, p.y - deckH - 32);
    ctx.quadraticCurveTo(p.x, p.y - deckH - 36, p.x + 10, p.y - deckH - 33);
    ctx.stroke();

    // Đầu vòi sen
    ctx.fillStyle = pipeColor;
    setOutline(ctx, 1.15);
    ctx.beginPath();
    ctx.ellipse(p.x + 11, p.y - deckH - 32, lv === 3 ? 6.5 : 4.8, 3.0, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hạt nước lấp lánh nhẹ ở Lv.3
    if (lv >= 2) {
      ctx.strokeStyle = 'rgba(130, 206, 232, 0.72)';
      ctx.lineWidth = 1.2;
      const dropShift = (animTime * 22) % 10;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(p.x + 11 + i * 3.5, p.y - deckH - 26 + dropShift * 0.5);
        ctx.lineTo(p.x + 11 + i * 3.5, p.y - deckH - 20 + dropShift * 0.5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // --- 6. BỒN TẮM GỖ (Lv.1 gỗ tròn -> Lv.2 Hinoki bọt + vịt vàng -> Lv.3 Onsen hoa đào & nến) ---
  function drawFurnitureTub(ctx, lot, lv) {
    const deckH = getDeckH();
    const cx = lot.gx + 0.94;
    const cy = lot.gy + 2.20;
    const pt = isoToWorld(cx, cy);
    const by = pt.y - deckH;

    ctx.save();
    // Bóng mềm dưới đáy bồn gỗ
    ctx.fillStyle = 'rgba(62, 54, 72, 0.16)';
    ctx.beginPath();
    ctx.ellipse(pt.x + 2, by + 3, 25, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Thân thùng bồn tắm gỗ tròn 2.5D
    const woodBody = lv === 1 ? '#C79263' : (lv === 2 ? '#D9A574' : '#B97F52');
    const woodRim = lv === 1 ? '#E3BA91' : (lv === 2 ? '#F0CCA2' : '#DFB182');
    const hoopCol = lv === 3 ? '#E5BC64' : '#7D573B';

    setOutline(ctx, 1.4);
    ctx.fillStyle = woodBody;
    ctx.beginPath();
    ctx.ellipse(pt.x, by - 1, 22, 11, 0, 0, Math.PI);
    ctx.lineTo(pt.x - 24, by - 16);
    ctx.ellipse(pt.x, by - 16, 24, 12, 0, Math.PI, 0, true);
    ctx.lineTo(pt.x + 22, by - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Đai sắt / đai đồng ôm quanh thùng gỗ
    ctx.strokeStyle = hoopCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(pt.x, by - 6, 22.5, 11, 0, 0.08, Math.PI - 0.08);
    ctx.stroke();

    // Miệng bồn gỗ & nước ấm bên trong
    ctx.fillStyle = woodRim;
    setOutline(ctx, 1.35);
    ctx.beginPath();
    ctx.ellipse(pt.x, by - 16, 24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = lv === 1 ? '#A7DCE8' : '#C5EEF5';
    ctx.beginPath();
    ctx.ellipse(pt.x, by - 16, 20, 9.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bọt trắng bồng bềnh
    const bubbleList = lv === 1
      ? [[-8, -16, 4.2], [4, -18, 4.6], [10, -15, 3.8]]
      : [[-12, -17, 5.8], [-4, -20, 6.8], [5, -19, 6.5], [12, -16, 5.4], [-2, -14, 5.8], [7, -14, 5.0]];

    setOutline(ctx, 0.95);
    for (let i = 0; i < bubbleList.length; i++) {
      const [ox, oy, r] = bubbleList[i];
      const puff = Math.sin(animTime * 2.4 + i) * 1.0;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(pt.x + ox, by + oy + puff, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Vịt cao su vàng xinh ở Lv.2+
    if (lv >= 2) {
      ctx.fillStyle = '#FFE066';
      setOutline(ctx, 0.95);
      ctx.beginPath();
      ctx.arc(pt.x + 8, by - 21 + Math.sin(animTime * 3) * 0.8, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Cánh hoa anh đào & nến thơm ở Lv.3
    if (lv === 3) {
      ctx.fillStyle = '#F7B2C4';
      ctx.beginPath();
      ctx.ellipse(pt.x - 10, by - 20, 3.2, 1.8, 0.5, 0, Math.PI * 2);
      ctx.ellipse(pt.x + 1, by - 22, 2.8, 1.6, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // Nến nhỏ bên thành bồn
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(pt.x - 21, by - 23, 5, 7);
      ctx.fillStyle = '#FFE37A';
      ctx.beginPath();
      ctx.arc(pt.x - 18.5, by - 25, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- 7. TỦ ĐẦU GIƯỜNG ---
  function drawFurnitureNightstand(ctx, lot, lv) {
    const deckH = getDeckH();
    const nx = lot.gx + 2.24;
    const ny = lot.gy + 0.20;

    if (lv === 1) {
      drawIsoBox(ctx, nx, ny, 0.46, 0.44, 13, { top: '#E9CFAF', left: '#CFA983', right: '#B9946E' }, 1.2, deckH);
    } else if (lv === 2) {
      drawIsoBox(ctx, nx, ny, 0.48, 0.46, 14, { top: '#FFFDF9', left: '#F3C6C6', right: '#DFAFAF' }, 1.25, deckH);
      // Đồng hồ báo thức nhỏ trên mặt tủ
      const clk = isoToWorld(nx + 0.24, ny + 0.22);
      ctx.fillStyle = '#F6DF9B';
      setOutline(ctx, 1.0);
      ctx.beginPath();
      ctx.arc(clk.x, clk.y - deckH - 18, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      drawIsoBox(ctx, nx, ny, 0.50, 0.48, 15, { top: '#FFFDF9', left: '#EBD7BC', right: '#D6BE9E' }, 1.3, deckH);
      // Đèn pha lê mini trên tủ
      const lp = isoToWorld(nx + 0.24, ny + 0.22);
      ctx.fillStyle = '#FFE79A';
      setOutline(ctx, 1.05);
      ctx.beginPath();
      ctx.arc(lp.x, lp.y - deckH - 20, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // --- 8. ĐÈN NGỦ TREO TƯỜNG (tỏa quầng sáng vàng ấm vào ban đêm) ---
  function drawFurnitureWallLamp(ctx, lot, lv, lightPhase) {
    const deckH = getDeckH();
    const pt = isoToWorld(lot.gx + 1.62, lot.gy + 0.04);
    const ly = pt.y - deckH - 36;
    const isLit = (lightPhase?.nightAlpha || 0) > 0.15 || (lightPhase?.duskAlpha || 0) > 0.35;

    ctx.save();
    setOutline(ctx, 1.2);
    // Đế gắn tường
    ctx.fillStyle = lv === 1 ? '#D6B892' : '#E8BF6A';
    ctx.beginPath();
    ctx.roundRect(pt.x - 4, ly - 5, 8, 10, 3);
    ctx.fill();
    ctx.stroke();

    if (lv === 1) {
      ctx.fillStyle = isLit ? '#FFE994' : '#FFF7DA';
      ctx.beginPath();
      ctx.arc(pt.x, ly + 4, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (lv === 2) {
      // Đèn chụp hoa tulip pastel
      ctx.fillStyle = isLit ? '#FFE58A' : '#FAD0C4';
      ctx.beginPath();
      ctx.moveTo(pt.x - 6, ly + 7);
      ctx.quadraticCurveTo(pt.x, ly - 5, pt.x + 6, ly + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Lv.3: Đèn trăng sao cổ tích
      ctx.fillStyle = '#FFE47A';
      ctx.beginPath();
      ctx.arc(pt.x, ly + 3, 6.6, 0.3, Math.PI * 1.75);
      ctx.quadraticCurveTo(pt.x - 1, ly + 3, pt.x + 5, ly + 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- 9. CHẬU CÂY XƯƠNG RỒNG / HOA ---
  function drawFurniturePlant(ctx, lot, lv) {
    const deckH = getDeckH();
    const px = lot.gx + 2.54;
    const py = lot.gy + 0.90;
    const potColors = lv === 1
      ? { top: '#A67858', left: '#D99B7B', right: '#C08263' }
      : (lv === 2
        ? { top: '#A67858', left: '#FFFDF9', right: '#E8DFD2' }
        : { top: '#8E674C', left: '#B8DEC8', right: '#9BC7AE' });

    drawIsoBox(ctx, px, py, 0.36, 0.36, 10, potColors, 1.15, deckH);
    const top = isoToWorld(px + 0.18, py + 0.18);
    const ty = top.y - deckH - 11;

    ctx.save();
    setOutline(ctx, 1.2);
    if (lv === 1) {
      // Xương rồng mini 2 tay + bông hoa hồng nhỏ trên đỉnh
      ctx.fillStyle = '#79BC6E';
      ctx.beginPath();
      ctx.roundRect(top.x - 4.5, ty - 14, 9, 15, 4.5);
      ctx.roundRect(top.x - 10, ty - 9, 6, 5, 2.5);
      ctx.roundRect(top.x + 4, ty - 11, 6, 5, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5A3B8';
      ctx.beginPath();
      ctx.arc(top.x, ty - 15.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (lv === 2) {
      // Khóm hoa pastel nở rộ
      ctx.fillStyle = '#74B568';
      ctx.beginPath();
      ctx.arc(top.x, ty - 8, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const [ox, oy, c] of [[-5, -11, '#F6B4C4'], [4, -12, '#FFE48E'], [0, -6, '#FFFDF9']]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(top.x + ox, ty + oy, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Cây Monstera & hoa thơm sum suê
      ctx.fillStyle = '#5F9E58';
      ctx.beginPath();
      ctx.ellipse(top.x - 7, ty - 11, 7, 4.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(top.x + 7, ty - 12, 7, 4.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#82C476';
      ctx.beginPath();
      ctx.ellipse(top.x, ty - 17, 7.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F7BACB';
      ctx.beginPath();
      ctx.arc(top.x - 3, ty - 19, 3.0, 0, Math.PI * 2);
      ctx.arc(top.x + 4, ty - 16, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // --- 10. THẢM TRẢI SÀN ---
  function drawFurnitureRug(ctx, lot, lv) {
    const deckH = getDeckH();
    const rx = lot.gx + 1.28;
    const ry = lot.gy + 1.48;
    const w = 0.84;
    const d = 0.74;

    if (lv === 1) {
      drawIsoQuad(ctx, rx, ry, w, d, '#F2E4CC', 1.1, deckH + 0.3);
      drawIsoQuad(ctx, rx + 0.10, ry + 0.10, w - 0.20, d - 0.20, '#E7D4B4', 0, deckH + 0.3);
    } else if (lv === 2) {
      drawIsoQuad(ctx, rx - 0.04, ry - 0.04, w + 0.08, d + 0.08, '#A9CE9F', 1.2, deckH + 0.3);
      drawIsoQuad(ctx, rx + 0.08, ry + 0.08, w - 0.16, d - 0.16, '#EBF4E8', 0, deckH + 0.3);
    } else {
      drawIsoQuad(ctx, rx - 0.08, ry - 0.06, w + 0.16, d + 0.12, '#F5C4CE', 1.3, deckH + 0.3);
      drawIsoQuad(ctx, rx + 0.06, ry + 0.06, w - 0.12, d - 0.12, '#FFF5F7', 0, deckH + 0.3);
      const mid = isoToWorld(rx + w * 0.5, ry + d * 0.5);
      ctx.fillStyle = '#F6DF9B';
      ctx.beginPath();
      ctx.ellipse(mid.x, mid.y - deckH - 0.5, 7, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSingleFurniture(ctx, lot, ft, lv, lightPhase) {
    if (lv <= 0) {
      // Nếu người chơi đang chọn đúng ô đồ Lv.0 này -> hiện khung nét đứt vàng dịu
      if (selectedHouseId === lot.id && selectedFurnId === ft.id) {
        drawEmptySlotPreview(ctx, lot, ft);
      }
      return;
    }
    switch (ft.id) {
      case 'bed':        drawFurnitureBed(ctx, lot, lv); break;
      case 'kitchen':    drawFurnitureKitchen(ctx, lot, lv); break;
      case 'table':      drawFurnitureTable(ctx, lot, lv); break;
      case 'toilet':     drawFurnitureToilet(ctx, lot, lv); break;
      case 'shower':     drawFurnitureShower(ctx, lot, lv); break;
      case 'tub':        drawFurnitureTub(ctx, lot, lv); break;
      case 'nightstand': drawFurnitureNightstand(ctx, lot, lv); break;
      case 'wallLamp':   drawFurnitureWallLamp(ctx, lot, lv, lightPhase); break;
      case 'plant':      drawFurniturePlant(ctx, lot, lv); break;
      case 'rug':        drawFurnitureRug(ctx, lot, lv); break;
    }
  }

  // --- MŨI TÊN MÀU VÀNG NHÚN NHẢY TRỎ CHÍNH XÁC VÀO MÓN ĐỒ ĐANG CHỌN ---
  function drawBouncingSelectArrow(ctx, lot, ft) {
    const deckH = getDeckH();
    const s = ft.slot;
    const center = isoToWorld(lot.gx + s.rx + s.w * 0.5, lot.gy + s.ry + s.d * 0.5);
    const bounce = Math.abs(Math.sin(animTime * 5.2)) * 10;
    const tipX = center.x;
    const tipY = center.y - deckH - (s.arrowElev || 30) - bounce;

    ctx.save();
    // Vòng hào quang sáng tròn dưới mũi tên
    const glow = ctx.createRadialGradient(tipX, tipY - 10, 2, tipX, tipY - 10, 22);
    glow.addColorStop(0, 'rgba(255, 228, 92, 0.65)');
    glow.addColorStop(1, 'rgba(255, 228, 92, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tipX, tipY - 10, 22, 0, Math.PI * 2);
    ctx.fill();

    // Hình mũi tên màu vàng sáng đậm kiểu Happy Citizens (bo tròn, có viền nâu & highlight trắng)
    ctx.translate(tipX, tipY);
    ctx.fillStyle = '#FFE047';
    setOutline(ctx, 2.2);
    ctx.beginPath();
    ctx.moveTo(0, 0);               // Đỉnh mũi tên chỉ thẳng xuống món đồ
    ctx.lineTo(-12, -13);
    ctx.lineTo(-5.5, -13);
    ctx.lineTo(-5.5, -24);
    ctx.quadraticCurveTo(-5.5, -27, -2.5, -27);
    ctx.lineTo(2.5, -27);
    ctx.quadraticCurveTo(5.5, -27, 5.5, -24);
    ctx.lineTo(5.5, -13);
    ctx.lineTo(12, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Điểm bắt sáng bóng bẩy trên thân mũi tên
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.roundRect(-2.5, -23.5, 3.2, 10, 1.5);
    ctx.fill();
    ctx.restore();
  }

  // --- QUẦNG SÁNG VÀNG ẤM CỦA ĐÈN NGỦ TREO TƯỜNG VÀO BAN ĐÊM ---
  function drawWallLampNightGlow(ctx, lot, lv, lightPhase) {
    if (lv <= 0) return;
    const strength = Math.max(lightPhase?.nightAlpha || 0, (lightPhase?.duskAlpha || 0) * 0.55);
    if (strength <= 0.05) return;

    const deckH = getDeckH();
    const pt = isoToWorld(lot.gx + 1.62, lot.gy + 0.04);
    const ly = pt.y - deckH - 32;
    const radius = lv === 1 ? 58 : (lv === 2 ? 78 : 98);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = strength;
    const g = ctx.createRadialGradient(pt.x, ly, 4, pt.x, ly, radius);
    g.addColorStop(0, 'rgba(255, 238, 158, 0.88)');
    g.addColorStop(0.45, 'rgba(255, 215, 118, 0.36)');
    g.addColorStop(1, 'rgba(255, 204, 102, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pt.x, ly, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Bong bóng tiền thuê (+X xu) nổi trên mái khi không ở chế độ zoom cận cảnh
  function drawRentBubble(ctx, lot, amount) {
    if (amount <= 0) return;
    if (selectedHouseId === lot.id) return;
    const bob = Math.sin(animTime * 3.0 + lot.gx) * 3.0;
    const pt = isoToWorld(lot.gx + lot.w * 0.5, lot.gy + lot.d * 0.5);
    const bx = pt.x;
    const by = pt.y - 96 + bob;
    const label = `● +${amount} xu`;

    ctx.save();
    ctx.font = '800 11.5px "Nunito", sans-serif';
    const bw = Math.max(66, ctx.measureText(label).width + 18);
    const bh = 23;
    ctx.fillStyle = '#FAF0CE';
    setOutline(ctx, 1.5);
    ctx.beginPath();
    ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = UPGRADES_CONFIG.palette.outline;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 0.5);
    ctx.restore();
  }

  // ==========================================================================
  // 5. HIỆU ỨNG SAO LẤP LÁNH & CHỮ NỔI KHI NÂNG CẤP NỘI THẤT
  // ==========================================================================
  const sparkles = [];
  const floatTexts = [];

  function spawnSparkles(gx, gy, count = 24) {
    const pt = isoToWorld(gx, gy);
    const cols = ['#FFE45E', '#F6DF9B', '#9DC095', '#F3C6C6', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 24 + Math.random() * 64;
      sparkles.push({
        x: pt.x + (Math.random() - 0.5) * 24,
        y: pt.y - 26 + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 28,
        size: 3.8 + Math.random() * 4.5,
        life: 0.8 + Math.random() * 0.45,
        maxLife: 1.25,
        color: cols[i % cols.length],
        rot: Math.random() * Math.PI,
      });
    }
  }

  function spawnFloatText(gx, gy, text, bg = '#EBF4E8') {
    const pt = isoToWorld(gx, gy);
    floatTexts.push({
      x: pt.x,
      y: pt.y - 52,
      text,
      bg,
      life: 1.55,
      maxLife: 1.55,
    });
  }

  function drawEffects(ctx) {
    for (const s of sparkles) {
      const alpha = Math.max(0, Math.min(1, s.life / s.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? s.size : s.size * 0.36;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const ft of floatTexts) {
      const alpha = Math.max(0, Math.min(1, ft.life / ft.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 12px "Nunito", sans-serif';
      const w = ctx.measureText(ft.text).width + 20;
      ctx.fillStyle = ft.bg;
      setOutline(ctx, 1.4);
      ctx.beginPath();
      ctx.roundRect(ft.x - w / 2, ft.y - 12, w, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = UPGRADES_CONFIG.palette.outline;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ft.text, ft.x, ft.y + 0.5);
      ctx.restore();
    }
  }

  // ==========================================================================
  // 6. VẼ ICON MINI SẮC NÉT CHO TỪNG MÓN ĐỒ TRONG LƯỚI 2×5 BÊN DƯỚI
  // ==========================================================================
  function createFurnitureIconCanvas(furnId, lv, size = 46) {
    const c = document.createElement('canvas');
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    const g = c.getContext('2d');
    g.scale(size / 48, size / 48);
    g.strokeStyle = '#5C4B43';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    const showLv = Math.max(1, lv);
    if (lv === 0) g.globalAlpha = 0.72;

    if (furnId === 'bed') {
      const blanket = showLv === 1 ? '#E8D9B5' : (showLv === 2 ? '#F7C6D0' : '#9DC095');
      g.fillStyle = '#D9B189';
      g.beginPath(); g.roundRect(10, 22, 76, 46, 8); g.fill(); g.stroke();
      g.fillStyle = '#FFFDF9';
      g.beginPath(); g.roundRect(16, 26, 28, 16, 6); g.roundRect(50, 26, 28, 16, 6); g.fill(); g.stroke();
      g.fillStyle = blanket;
      g.beginPath(); g.roundRect(12, 42, 72, 26, 7); g.fill(); g.stroke();
      if (showLv === 3) {
        g.fillStyle = '#FFE48E';
        g.beginPath(); g.arc(24, 16, 4, 0, Math.PI * 2); g.arc(48, 13, 4, 0, Math.PI * 2); g.arc(72, 16, 4, 0, Math.PI * 2); g.fill();
      }
    } else if (furnId === 'kitchen') {
      g.fillStyle = showLv === 1 ? '#E2C5A3' : (showLv === 2 ? '#B6D4AE' : '#8DB882');
      g.beginPath(); g.roundRect(14, 34, 68, 42, 7); g.fill(); g.stroke();
      g.fillStyle = '#FFFDF9';
      g.beginPath(); g.roundRect(12, 28, 72, 12, 5); g.fill(); g.stroke();
      g.fillStyle = showLv === 3 ? '#F7CE82' : '#C8E1EA';
      g.beginPath(); g.roundRect(24, 46, 22, 20, 4); g.fill(); g.stroke();
      g.fillStyle = '#F5C4CE';
      g.beginPath(); g.arc(64, 24, 9, 0, Math.PI * 2); g.fill(); g.stroke();
    } else if (furnId === 'table') {
      g.fillStyle = showLv === 1 ? '#E5C39C' : '#FFFDF9';
      g.beginPath(); g.roundRect(18, 28, 60, 24, 6); g.fill(); g.stroke();
      g.fillStyle = '#CCA67E';
      g.fillRect(24, 52, 8, 22); g.strokeRect(24, 52, 8, 22);
      g.fillRect(64, 52, 8, 22); g.strokeRect(64, 52, 8, 22);
      g.fillStyle = showLv === 1 ? '#D6B086' : (showLv === 2 ? '#A5CEB6' : '#F3C6C6');
      g.beginPath(); g.arc(14, 64, 9, 0, Math.PI * 2); g.arc(82, 64, 9, 0, Math.PI * 2); g.fill(); g.stroke();
      if (showLv === 3) {
        g.fillStyle = '#F6DF9B';
        g.beginPath(); g.arc(48, 24, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    } else if (furnId === 'toilet') {
      g.fillStyle = '#FFFDF9';
      g.beginPath(); g.roundRect(22, 16, 22, 34, 5); g.fill(); g.stroke();
      g.fillStyle = showLv === 2 ? '#F7C6D0' : (showLv === 3 ? '#DDF3F7' : '#FFFDF9');
      g.beginPath(); g.ellipse(54, 48, 20, 12, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#EFE9E1';
      g.beginPath(); g.roundRect(38, 56, 28, 20, 6); g.fill(); g.stroke();
    } else if (furnId === 'shower') {
      const col = showLv === 1 ? '#B8C2CC' : '#E8BF6A';
      g.strokeStyle = col;
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(32, 76); g.lineTo(32, 28); g.quadraticCurveTo(32, 16, 54, 22); g.stroke();
      g.strokeStyle = '#5C4B43';
      g.lineWidth = 2.4;
      g.fillStyle = col;
      g.beginPath(); g.ellipse(60, 26, 12, 7, 0.3, 0, Math.PI * 2); g.fill(); g.stroke();
      g.strokeStyle = '#89CBE0';
      g.beginPath();
      g.moveTo(54, 38); g.lineTo(52, 48);
      g.moveTo(62, 40); g.lineTo(62, 52);
      g.moveTo(70, 38); g.lineTo(72, 48);
      g.stroke();
    } else if (furnId === 'tub') {
      g.fillStyle = showLv === 1 ? '#C79263' : (showLv === 2 ? '#D9A574' : '#B97F52');
      g.beginPath(); g.roundRect(14, 36, 68, 38, 14); g.fill(); g.stroke();
      g.fillStyle = '#C5EEF5';
      g.beginPath(); g.ellipse(48, 38, 30, 10, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#FFFFFF';
      for (const [bx, by, r] of [[32, 34, 9], [46, 30, 10], [60, 34, 9]]) {
        g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      if (showLv >= 2) {
        g.fillStyle = '#FFE066';
        g.beginPath(); g.arc(62, 24, 6, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    } else if (furnId === 'nightstand') {
      g.fillStyle = showLv === 1 ? '#DFBC94' : (showLv === 2 ? '#F3C6C6' : '#EFE0C9');
      g.beginPath(); g.roundRect(22, 32, 52, 44, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(22, 54); g.lineTo(74, 54); g.stroke();
      g.fillStyle = '#F6DF9B';
      g.beginPath(); g.arc(48, 43, 3.5, 0, Math.PI * 2); g.arc(48, 65, 3.5, 0, Math.PI * 2); g.fill();
      if (showLv >= 2) {
        g.fillStyle = showLv === 3 ? '#FFE79A' : '#F6DF9B';
        g.beginPath(); g.arc(48, 22, 8, 0, Math.PI * 2); g.fill(); g.stroke();
      }
    } else if (furnId === 'wallLamp') {
      g.fillStyle = '#E8BF6A';
      g.beginPath(); g.roundRect(24, 24, 14, 26, 5); g.fill(); g.stroke();
      g.fillStyle = '#FFE88A';
      g.beginPath(); g.arc(54, 44, 18, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255, 255, 255, 0.7)';
      g.beginPath(); g.arc(48, 38, 5, 0, Math.PI * 2); g.fill();
    } else if (furnId === 'plant') {
      g.fillStyle = showLv === 1 ? '#D99B7B' : (showLv === 2 ? '#FFFDF9' : '#B8DEC8');
      g.beginPath(); g.moveTo(28, 52); g.lineTo(68, 52); g.lineTo(62, 78); g.lineTo(34, 78); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#79BC6E';
      g.beginPath();
      g.roundRect(40, 20, 16, 34, 8);
      g.roundRect(26, 30, 14, 10, 5);
      g.roundRect(56, 26, 14, 10, 5);
      g.fill(); g.stroke();
      g.fillStyle = '#F6B4C4';
      g.beginPath(); g.arc(48, 17, 6, 0, Math.PI * 2); g.fill(); g.stroke();
    } else if (furnId === 'rug') {
      const c1 = showLv === 1 ? '#F2E4CC' : (showLv === 2 ? '#A9CE9F' : '#F5C4CE');
      const c2 = showLv === 1 ? '#E7D4B4' : (showLv === 2 ? '#EBF4E8' : '#FFF5F7');
      g.fillStyle = c1;
      g.beginPath(); g.roundRect(12, 26, 72, 44, 10); g.fill(); g.stroke();
      g.fillStyle = c2;
      g.beginPath(); g.roundRect(22, 34, 52, 28, 6); g.fill(); g.stroke();
    }

    return c;
  }

  // ==========================================================================
  // 7. ĐĂNG KÝ LỚP VẼ 10 MÓN ĐỒ, QUẦNG ĐÈN ĐÊM & MŨI TÊN VÀNG QUA TOWNENGINE
  // ==========================================================================
  let upgradesRegistered = false;

  function installCanvasHook() {
    if (upgradesRegistered) return true;
    const canvas = document.getElementById('gameCanvas');
    const engine = global.TownEngine;
    if (!canvas || !engine || typeof engine.registerDrawables !== 'function') return false;

    const ctx = canvas.getContext('2d');
    if (ctx) ctx._upgradesHooked = true;
    upgradesRegistered = true;

    engine.registerDrawables((drawables, lightPhase) => {
      for (const lot of getBuiltLots()) {
        const entry = ensureHouseEntry(lot.id);
        for (const ft of UPGRADES_CONFIG.furniture) {
          const lv = entry.furniture[ft.id] || 0;
          const s = ft.slot;
          const sortKey = lot.gx + s.rx + s.w * 0.5 + lot.gy + s.ry + s.d * 0.5 + (s.sortOffset || 0);
          drawables.push({
            sortKey,
            draw: (c) => drawSingleFurniture(c, lot, ft, lv, lightPhase),
          });
        }
      }
    });

    engine.registerPostAtmosphere((c, lightPhase) => {
      for (const lot of getBuiltLots()) {
        const entry = ensureHouseEntry(lot.id);
        // Quầng sáng vàng ấm từ Đèn ngủ treo tường vào ban đêm
        drawWallLampNightGlow(c, lot, entry.furniture.wallLamp || 0, lightPhase);

        if (entry.pendingRent > 0) {
          drawRentBubble(c, lot, entry.pendingRent);
        }
      }

      // Vẽ mũi tên màu vàng nhún nhảy trỏ đúng món đồ đang chọn trong căn nhà đang xem
      if (selectedHouseId && selectedFurnId && activeSheetTab === 'building') {
        const lot = getLots().find((l) => l.id === selectedHouseId);
        const ft = UPGRADES_CONFIG.furniture.find((f) => f.id === selectedFurnId);
        if (lot && ft && isLotBuilt(lot)) {
          drawBouncingSelectArrow(c, lot, ft);
        }
      }

      drawEffects(c);
    });

    return true;
  }

  // ==========================================================================
  // 8. CHỌN NHÀ, CLICK TRỰC TIẾP MÓN ĐỒ TRONG NHÀ & THU TIỀN THUÊ
  // ==========================================================================
  let selectedHouseId = null;
  let selectedFurnId = 'bed';
  let activeSheetTab = 'building'; // 'building' | 'residents'

  function collectHouseRent(lot, multiplier = 1) {
    const entry = ensureHouseEntry(lot.id);
    if (entry.pendingRent <= 0) return 0;
    const gain = Math.round(entry.pendingRent * multiplier);
    entry.pendingRent = 0;
    entry.pendingStacks = 0;
    saveUpgradeState();

    const cx = lot.gx + lot.w * 0.5;
    const cy = lot.gy + lot.d * 0.5;
    spawnSparkles(cx, cy, 14);
    spawnFloatText(cx, cy, `+${gain} xu${multiplier > 1 ? ' (x2!)' : ''}`, '#FAF0CE');
    global.CozyBridge?.addCoins(gain);

    if (selectedHouseId === lot.id) renderBottomSheet();
    return gain;
  }

  function handleCollectAllX2() {
    let total = 0;
    const built = getBuiltLots();
    for (const lot of built) {
      total += ensureHouseEntry(lot.id).pendingRent || 0;
    }
    if (total <= 0) return;

    const doCollect = (mult) => {
      for (const lot of built) {
        if (ensureHouseEntry(lot.id).pendingRent > 0) {
          collectHouseRent(lot, mult);
        }
      }
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Giải 1 từ thu tiền thuê toàn khu x2 (+${(total * 2).toLocaleString('vi-VN')} xu)`,
        count: 1,
        onSuccess: () => {
          doCollect(2);
          global.CozyBridge?.toast('Thu trọn tiền thuê x2 thành công!', 'sage');
        },
        onCancel: () => doCollect(1),
      });
    } else {
      doCollect(2);
    }
  }

  function hitTestBuiltHouse(clientX, clientY) {
    if (!global.TownEngine || typeof global.TownEngine.screenToWorld !== 'function') return null;
    const worldPt = global.TownEngine.screenToWorld(clientX, clientY);
    if (!worldPt) return null;

    const deckH = getDeckH();
    const candidates = [
      worldToIso(worldPt.x, worldPt.y + deckH),
      worldToIso(worldPt.x, worldPt.y + deckH + 30),
    ];

    for (const lot of getBuiltLots()) {
      for (const iso of candidates) {
        if (
          iso.gx >= lot.gx - 0.06 &&
          iso.gx <= lot.gx + lot.w + 0.06 &&
          iso.gy >= lot.gy - 0.06 &&
          iso.gy <= lot.gy + lot.d + 0.06
        ) {
          return { lot, iso, worldPt };
        }
      }
    }
    return null;
  }

  // Cho phép click trực tiếp vào từng món đồ bên trong ngôi nhà đang zoom cận cảnh!
  function hitTestFurnitureInFocusedHouse(lot, clientX, clientY) {
    const worldPt = global.TownEngine?.screenToWorld?.(clientX, clientY);
    if (!worldPt) return null;
    const deckH = getDeckH();

    let bestId = null;
    let bestDist = 44; // bán kính chạm trong world space
    for (const ft of UPGRADES_CONFIG.furniture) {
      const s = ft.slot;
      const center = isoToWorld(lot.gx + s.rx + s.w * 0.5, lot.gy + s.ry + s.d * 0.5);
      const cy = center.y - deckH - (ft.id === 'wallLamp' ? 34 : 12);
      const dist = Math.hypot(worldPt.x - center.x, worldPt.y - cy);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = ft.id;
      }
    }
    return bestId;
  }

  function bindHouseClickListener() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._upgradesClickBound) return;
    canvas._upgradesClickBound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    });

    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;

      const hit = hitTestBuiltHouse(e.clientX, e.clientY);
      if (!hit) return;

      const { lot } = hit;

      // Nếu đang zoom cận cảnh đúng ngôi nhà này -> cho chọn nhanh món đồ bằng cách chạm trực tiếp vào nhà
      if (selectedHouseId === lot.id) {
        const furnHit = hitTestFurnitureInFocusedHouse(lot, e.clientX, e.clientY);
        if (furnHit) {
          activeSheetTab = 'building';
          selectedFurnId = furnHit;
          renderBottomSheet();
        }
        return;
      }

      const entry = ensureHouseEntry(lot.id);
      if (entry.pendingRent > 0) {
        collectHouseRent(lot, 1);
      }
      openHouseUpgradeCard(lot.id);
    });
  }

  function checkLandlordHouseCollect() {
    if (global.CozyBridge?.isAnyModalOpen?.()) return;
    const curHouseId = global.TOWN_STATE?.landlord?.currentHouseId || null;
    if (!curHouseId) return;
    const lot = getLots().find((l) => l.id === curHouseId);
    if (lot && isLotBuilt(lot) && ensureHouseEntry(lot.id).pendingRent > 0) {
      collectHouseRent(lot, 1);
    }
  }

  // ==========================================================================
  // 9. GIAO DIỆN NỬA DƯỚI MÀN HÌNH KIỂU HAPPY CITIZENS (2 TAB: TÒA NHÀ / CƯ DÂN)
  // ==========================================================================
  function renderPortraitCanvas(spriteId, size = 46) {
    const c = document.createElement('canvas');
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    c.className = 'up-avatar-canvas';

    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FAF6F0';
    ctx.fillRect(0, 0, c.width, c.height);

    if (global.ChibiSprites && typeof global.ChibiSprites.getSprite === 'function' && spriteId) {
      try {
        const sp = global.ChibiSprites.getSprite(spriteId, 'idle');
        ctx.drawImage(sp, 14, 14, 100, 100, 0, 2, c.width, c.height);
      } catch {
        /* ignore */
      }
    }
    return c;
  }

  function injectStylesAndUI() {
    if (document.getElementById('upgradesDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'upgradesDynamicStyles';
    style.textContent = `
      .up-hud {
        position: fixed;
        z-index: 25;
        transition: opacity 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      body.hud-hidden .up-hud,
      body.house-focused .up-level-dock {
        opacity: 0;
        pointer-events: none !important;
        transform: translateY(12px);
      }

      /* Nút Thăng Cấp Khu Phố */
      .up-level-dock {
        left: 16px;
        bottom: 132px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .up-level-btn {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 13px;
        border-radius: 15px;
        border: 1.5px solid #5C4B43;
        background: rgba(255, 253, 249, 0.94);
        color: #5C4B43;
        font: 800 12.5px/1.2 'Nunito', sans-serif;
        box-shadow: 0 6px 16px rgba(92, 75, 67, 0.09);
        cursor: pointer;
        transition: background 0.16s ease, transform 0.12s ease;
      }
      .up-level-btn:hover { background: #EBF4E8; transform: translateY(-1px); }
      .up-level-btn.is-ready { background: #F6DF9B; box-shadow: 0 6px 20px rgba(214, 174, 72, 0.32); }
      .up-level-btn.is-ready:hover { background: #8DB882; color: #FFFDF9; }
      .up-level-sub { font-size: 11px; font-weight: 700; color: #8B776D; }
      .up-level-btn.is-ready .up-level-sub { color: #5C4B43; }

      /* =====================================================================
         BẢNG QUẢN LÝ NỬA DƯỚI MÀN HÌNH (HAPPY CITIZENS COZY PASTEL DRAWER)
         ===================================================================== */
      .hc-sheet-wrap {
        position: fixed;
        left: 50%;
        bottom: 0;
        transform: translate(-50%, 104%);
        width: min(560px, 100vw);
        max-height: 49vh;
        z-index: 44;
        display: flex;
        flex-direction: column;
        pointer-events: none;
        transition: transform 0.34s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .hc-sheet-wrap.is-open {
        transform: translate(-50%, 0);
        pointer-events: auto;
      }

      /* Thanh Tab 2 mục [Tòa nhà] [Cư dân] + Nút Đóng X */
      .hc-sheet-tabs {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        padding: 0 14px;
        gap: 8px;
      }
      .hc-tab-group {
        display: flex;
        gap: 6px;
      }
      .hc-tab-btn {
        border: 1.8px solid #5C4B43;
        border-bottom: none;
        border-radius: 15px 15px 0 0;
        padding: 8px 20px 7px;
        background: #DFD5C8;
        color: #7A675D;
        font: 800 13.5px/1.1 'Nunito', sans-serif;
        cursor: pointer;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .hc-tab-btn.is-active {
        background: #FFFDF9;
        color: #5C4B43;
        padding-bottom: 10px;
        margin-bottom: -2px;
        position: relative;
        z-index: 2;
      }
      .hc-close-x {
        width: 34px;
        height: 34px;
        margin-bottom: 6px;
        border-radius: 50%;
        border: 1.8px solid #5C4B43;
        background: #FFFDF9;
        color: #5C4B43;
        font: 900 15px/1 'Nunito', sans-serif;
        cursor: pointer;
        box-shadow: 0 4px 10px rgba(92, 75, 67, 0.14);
        transition: background 0.14s ease, transform 0.1s ease;
      }
      .hc-close-x:hover { background: #F3C6C6; transform: scale(1.06); }

      /* Thân bảng trượt phía dưới */
      .hc-sheet-body {
        background: linear-gradient(180deg, #FFFDF9 0%, #FAF6F0 100%);
        border: 2px solid #5C4B43;
        border-bottom: none;
        border-radius: 22px 22px 0 0;
        padding: 12px 14px 14px;
        box-shadow: 0 -10px 30px rgba(92, 75, 67, 0.18);
        color: #5C4B43;
        overflow-y: auto;
        user-select: none;
      }

      /* Thanh Cấp nhà + Tên nhà + Tiền thuê/giờ */
      .hc-house-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 9px;
      }
      .hc-house-meta {
        flex: 1;
        min-width: 0;
      }
      .hc-lv-row {
        display: flex;
        align-items: center;
        gap: 7px;
        margin-bottom: 4px;
      }
      .hc-lv-badge {
        font: 900 11.5px/1 'Nunito', sans-serif;
        background: #FAF0CE;
        border: 1.3px solid #5C4B43;
        border-radius: 999px;
        padding: 3px 8px;
      }
      .hc-prog-track {
        flex: 1;
        height: 8px;
        background: #EAE2D7;
        border-radius: 999px;
        border: 1px solid rgba(92, 75, 67, 0.25);
        overflow: hidden;
      }
      .hc-prog-fill {
        height: 100%;
        background: linear-gradient(90deg, #F6CE5B 0%, #F4A940 100%);
        border-radius: 999px;
        transition: width 0.25s ease;
      }
      .hc-title-line {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .hc-house-title {
        margin: 0;
        font-size: 16px;
        font-weight: 900;
      }
      .hc-rent-pill {
        font-size: 12px;
        font-weight: 800;
        background: #EBF4E8;
        color: #426C3C;
        border: 1.2px solid #8DB882;
        padding: 2px 9px;
        border-radius: 999px;
      }
      .hc-collect-chip {
        border: 1.4px solid #5C4B43;
        background: #F6DF9B;
        color: #5C4B43;
        font: 800 11.5px/1 'Nunito', sans-serif;
        padding: 6px 10px;
        border-radius: 12px;
        cursor: pointer;
        white-space: nowrap;
      }
      .hc-collect-chip:hover { background: #8DB882; color: #FFFDF9; }

      /* Thẻ chi tiết món đồ đang chọn */
      .hc-detail-box {
        display: flex;
        align-items: center;
        gap: 11px;
        background: #FFFDF9;
        border: 1.5px solid rgba(92, 75, 67, 0.24);
        border-radius: 16px;
        padding: 9px 11px;
        margin-bottom: 10px;
        box-shadow: 0 3px 10px rgba(92, 75, 67, 0.06);
      }
      .hc-detail-icon {
        position: relative;
        width: 56px;
        height: 56px;
        border-radius: 14px;
        background: #EBF4FA;
        border: 1.5px solid #9DC0D4;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }
      .hc-detail-lv {
        position: absolute;
        left: 3px;
        bottom: 3px;
        min-width: 18px;
        height: 17px;
        padding: 0 4px;
        border-radius: 6px;
        background: #5B89B5;
        color: #FFFDF9;
        font: 900 10.5px/17px 'Nunito', sans-serif;
        text-align: center;
      }
      .hc-detail-info {
        flex: 1;
        min-width: 0;
      }
      .hc-detail-name {
        font-size: 14px;
        font-weight: 900;
        margin: 0 0 2px;
      }
      .hc-detail-desc {
        font-size: 11.5px;
        color: #8B776D;
        margin: 0 0 4px;
        line-height: 1.3;
      }
      .hc-detail-stats {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 800;
      }
      .hc-stat-rent { color: #3D8040; }
      .hc-stat-star { color: #D48E1B; }

      .hc-upgrade-btn {
        border: 1.6px solid #5C4B43;
        border-radius: 14px;
        background: linear-gradient(180deg, #A9D39E 0%, #8DB882 100%);
        color: #FFFDF9;
        text-shadow: 0 1px 0 rgba(92, 75, 67, 0.35);
        padding: 8px 12px;
        min-width: 96px;
        font: 900 12px/1.25 'Nunito', sans-serif;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        box-shadow: 0 3px 0 #5C4B43;
        transition: transform 0.1s ease, filter 0.12s ease;
        flex-shrink: 0;
      }
      .hc-upgrade-btn:hover:not(:disabled) { filter: brightness(1.04); transform: translateY(-1px); }
      .hc-upgrade-btn:active:not(:disabled) { transform: translateY(1px); box-shadow: 0 1px 0 #5C4B43; }
      .hc-upgrade-btn:disabled {
        background: #E6DED4;
        color: #8B776D;
        text-shadow: none;
        box-shadow: none;
        border-color: rgba(92, 75, 67, 0.3);
        cursor: not-allowed;
      }
      .hc-upgrade-btn.is-max {
        background: #EBF4E8;
        color: #4A7444;
        text-shadow: none;
        box-shadow: none;
      }
      .hc-upgrade-sub {
        font-size: 10px;
        font-weight: 800;
        opacity: 0.94;
      }

      /* Lưới 10 ô món đồ (2 hàng x 5 cột) */
      .hc-furn-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 7px;
      }
      .hc-furn-tile {
        position: relative;
        background: #F4EFE7;
        border: 1.6px solid rgba(92, 75, 67, 0.22);
        border-radius: 13px;
        padding: 5px 4px 18px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: transform 0.12s ease, border-color 0.14s ease, background 0.14s ease;
      }
      .hc-furn-tile:hover {
        background: #FFFDF9;
        transform: translateY(-1px);
      }
      .hc-furn-tile.is-selected {
        background: #EBF6FF;
        border-color: #4D9BE6;
        box-shadow: 0 0 0 2px rgba(77, 155, 230, 0.28);
      }
      .hc-furn-tile.is-unbuilt {
        border-style: dashed;
        background: #FAF6F0;
      }
      .hc-tile-lv {
        position: absolute;
        left: 4px;
        top: 4px;
        min-width: 17px;
        height: 16px;
        padding: 0 4px;
        border-radius: 5px;
        background: #7A8FA6;
        color: #FFFDF9;
        font: 900 10px/16px 'Nunito', sans-serif;
        text-align: center;
      }
      .hc-furn-tile.is-selected .hc-tile-lv { background: #3E82C7; }
      .hc-furn-tile.is-unbuilt .hc-tile-lv { background: #B8A99D; }
      .hc-tile-bonus {
        position: absolute;
        left: 3px;
        right: 3px;
        bottom: 3px;
        font: 800 9.5px/1.1 'Nunito', sans-serif;
        color: #487542;
        text-align: center;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .hc-tile-star { color: #D48E1B; margin-left: 2px; }

      /* Tab Cư dân */
      .hc-res-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .hc-res-card {
        display: flex;
        align-items: center;
        gap: 11px;
        background: #FFFDF9;
        border: 1.5px solid rgba(92, 75, 67, 0.22);
        border-radius: 15px;
        padding: 10px 12px;
      }
      .hc-res-info {
        flex: 1;
        min-width: 0;
      }
      .hc-res-name {
        font-size: 14px;
        font-weight: 900;
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .hc-res-role {
        font-size: 11px;
        font-weight: 700;
        color: #8B776D;
        background: #FAF6F0;
        padding: 2px 7px;
        border-radius: 999px;
      }
      .hc-res-act {
        margin-top: 3px;
        font-size: 12px;
        font-weight: 800;
        color: #4A7444;
      }
      .hc-res-mood {
        margin-top: 2px;
        font-size: 11px;
        color: #8B776D;
      }
      .hc-act-btns {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-top: 6px;
      }
      .hc-act-chip {
        border: 1.2px solid rgba(92, 75, 67, 0.28);
        background: #FAF6F0;
        color: #5C4B43;
        border-radius: 999px;
        padding: 3px 8px;
        font: 800 10.5px/1.2 'Nunito', sans-serif;
        cursor: pointer;
      }
      .hc-act-chip:hover, .hc-act-chip.is-on {
        background: #EBF4E8;
        border-color: #8DB882;
        color: #3D6B37;
      }

      /* Modal Tiến Độ & Thiệp Chúc Mừng Thăng Cấp */
      .up-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 52;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(92, 75, 67, 0.28);
        backdrop-filter: blur(4px);
      }
      .up-modal-backdrop[hidden] { display: none; }
      .up-modal-card {
        width: min(500px, 100%);
        max-height: min(88vh, 660px);
        overflow-y: auto;
        background: linear-gradient(180deg, #FFFDF9 0%, #FAF6F0 100%);
        border: 1.5px solid #5C4B43;
        border-radius: 22px;
        padding: 22px 24px;
        box-shadow: 0 16px 38px rgba(92, 75, 67, 0.16);
        color: #5C4B43;
        user-select: text;
        animation: upSoftIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes upSoftIn {
        from { opacity: 0; transform: translateY(10px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .up-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
      .up-close-btn {
        width: 28px; height: 28px; border-radius: 50%; border: 1.5px solid #5C4B43;
        background: #FAF6F0; color: #5C4B43; font-weight: 800; cursor: pointer; flex-shrink: 0;
      }
      .up-close-btn:hover { background: #F3C6C6; }
      .up-stamp {
        width: 54px; height: 54px; margin: 0 auto 10px; display: grid; place-items: center;
        border-radius: 16px; background: #FAF0CE; border: 1.5px dashed #5C4B43; font-size: 26px;
      }
      .up-eyebrow { margin: 0 0 4px; font-size: 11.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; color: #8B776D; }
      .up-req-stack { display: flex; flex-direction: column; gap: 8px; margin: 14px 0 16px; }
      .up-req-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 9px 12px; border-radius: 13px; background: #FFFDF9;
        border: 1.5px solid rgba(92, 75, 67, 0.2); font-size: 13px; font-weight: 700;
      }
      .up-req-row.ok { background: #EBF4E8; border-color: #9DC095; }
      .up-btn {
        border: 1.5px solid #5C4B43; border-radius: 11px; background: #9DC095; color: #5C4B43;
        padding: 7px 10px; font: 800 11.5px/1.2 'Nunito', sans-serif; cursor: pointer;
      }
      .up-btn:disabled { background: #EAE2D7; color: #8B776D; cursor: not-allowed; }
      .up-unlock-list { display: flex; flex-direction: column; gap: 9px; margin: 14px 0 16px; text-align: left; }
      .up-unlock-item {
        display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px;
        border-radius: 14px; background: #FFFDF9; border: 1.5px solid rgba(92, 75, 67, 0.2); font-size: 13px; line-height: 1.45;
      }
      .up-unlock-num {
        width: 24px; height: 24px; border-radius: 8px; background: #EBF4E8; border: 1.5px solid #5C4B43;
        display: grid; place-items: center; font-size: 12px; font-weight: 800; flex-shrink: 0;
      }
      .up-tenant-strip { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 7px; }
      .up-tenant-pill {
        display: inline-flex; align-items: center; gap: 7px; padding: 4px 10px 4px 5px;
        border-radius: 12px; background: #FAF6F0; border: 1px solid rgba(92, 75, 67, 0.24); font-size: 12px; font-weight: 700;
      }
      .up-avatar-canvas { border-radius: 11px; border: 1.4px solid #5C4B43; background: #FAF6F0; flex-shrink: 0; }

      @media (max-width: 640px) {
        .up-level-dock { left: 10px; bottom: 158px; }
        .hc-sheet-wrap { max-height: 52vh; }
        .hc-sheet-body { padding: 10px 10px 12px; }
        .hc-furn-grid { gap: 5px; }
        .hc-detail-box { gap: 8px; padding: 8px 9px; }
        .hc-upgrade-btn { min-width: 82px; padding: 7px 8px; font-size: 11px; }
      }
    `;
    document.head.appendChild(style);

    // 1. Nút Thăng Cấp Khu Phố
    const levelDock = document.createElement('div');
    levelDock.id = 'upLevelDock';
    levelDock.className = 'up-hud up-level-dock';
    levelDock.innerHTML = `<button class="up-level-btn" id="btnTownLevelUp" type="button"></button>`;
    document.body.appendChild(levelDock);

    // 2. Bảng Quản Lý Nửa Dưới Màn Hình (Happy Citizens 2 Tab: Tòa nhà / Cư dân)
    const sheetWrap = document.createElement('section');
    sheetWrap.id = 'upHouseSheet';
    sheetWrap.className = 'hc-sheet-wrap';
    sheetWrap.setAttribute('aria-label', 'Bảng quản lý ngôi nhà');
    sheetWrap.innerHTML = `
      <div class="hc-sheet-tabs">
        <div class="hc-tab-group">
          <button class="hc-tab-btn is-active" id="hcTabBuilding" type="button">Tòa nhà</button>
          <button class="hc-tab-btn" id="hcTabResidents" type="button">Cư dân</button>
        </div>
        <button class="hc-close-x" id="hcCloseSheet" type="button" aria-label="Đóng">✕</button>
      </div>
      <div class="hc-sheet-body" id="hcSheetBody"></div>
    `;
    document.body.appendChild(sheetWrap);

    // 3. Modal Tiến Độ & Thiệp Chúc Mừng
    const progModal = document.createElement('div');
    progModal.id = 'upProgressModal';
    progModal.className = 'up-modal-backdrop';
    progModal.hidden = true;
    progModal.setAttribute('role', 'dialog');
    progModal.setAttribute('aria-modal', 'true');
    progModal.innerHTML = `<div class="up-modal-card" id="upProgressCard"></div>`;
    document.body.appendChild(progModal);

    const celebModal = document.createElement('div');
    celebModal.id = 'upLevelUpModal';
    celebModal.className = 'up-modal-backdrop';
    celebModal.hidden = true;
    celebModal.setAttribute('role', 'dialog');
    celebModal.setAttribute('aria-modal', 'true');
    celebModal.innerHTML = `<div class="up-modal-card" id="upLevelUpCard" style="text-align:center;"></div>`;
    document.body.appendChild(celebModal);

    document.getElementById('hcTabBuilding')?.addEventListener('click', () => {
      activeSheetTab = 'building';
      renderBottomSheet();
    });
    document.getElementById('hcTabResidents')?.addEventListener('click', () => {
      activeSheetTab = 'residents';
      renderBottomSheet();
    });
    document.getElementById('hcCloseSheet')?.addEventListener('click', () => {
      closeHouseUpgradeCard(true);
    });

    document.getElementById('btnTownLevelUp')?.addEventListener('click', () => {
      const status = getNextMilestoneStatus();
      if (status.ready) triggerTownLevelUp(status.milestone);
      else openProgressModal();
    });

    progModal.addEventListener('click', (e) => {
      if (e.target === progModal) closeProgressModal();
    });
    celebModal.addEventListener('click', (e) => {
      if (e.target === celebModal) closeCelebrationModal();
    });

    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!celebModal.hidden) closeCelebrationModal();
        else if (!progModal.hidden) closeProgressModal();
        else if (selectedHouseId) closeHouseUpgradeCard(true);
      } else if (e.key === 'Enter' && !celebModal.hidden) {
        e.preventDefault();
        closeCelebrationModal();
      }
    });

    renderLevelUpButton();
  }

  function renderLevelUpButton() {
    const btn = document.getElementById('btnTownLevelUp');
    if (!btn) return;
    const status = getNextMilestoneStatus();

    if (status.isMax) {
      btn.classList.remove('is-ready');
      btn.innerHTML = `<span>👑 Thị Trấn Hoàn Mỹ Lv.10</span>`;
      return;
    }

    if (status.ready) {
      btn.classList.add('is-ready');
      btn.innerHTML = `<span>✨ Thăng Cấp Khu Phố</span><span class="up-level-sub">→ Lv.${status.milestone.targetLevel}</span>`;
    } else {
      btn.classList.remove('is-ready');
      const metCount = (status.furnOk ? 1 : 0) + (status.facOk ? 1 : 0) + (status.srsOk ? 1 : 0);
      btn.innerHTML = `<span>🏡 Mốc Lv.${status.milestone.targetLevel}</span><span class="up-level-sub">${metCount}/3 mốc</span>`;
    }
  }

  function openHouseUpgradeCard(lotId) {
    const lot = getLots().find((l) => l.id === lotId);
    if (!lot || !isLotBuilt(lot)) return;

    global.TownMapEngine?.closeFacilityCard?.();
    selectedHouseId = lot.id;
    if (!selectedFurnId) selectedFurnId = 'bed';

    // Tự động zoom mượt sát vào ngôi nhà & đẩy lên nửa trên màn hình
    global.TownEngine?.enterHouseFocus?.(lot.id);

    renderBottomSheet();
    const wrap = document.getElementById('upHouseSheet');
    if (wrap) wrap.classList.add('is-open');
  }

  function closeHouseUpgradeCard() {
    selectedHouseId = null;
    const wrap = document.getElementById('upHouseSheet');
    if (wrap) wrap.classList.remove('is-open');
    if (global.TownEngine?.getFocusedHouseId?.()) {
      global.TownEngine.exitHouseFocus();
    }
  }

  function renderBottomSheet() {
    const body = document.getElementById('hcSheetBody');
    const tabBld = document.getElementById('hcTabBuilding');
    const tabRes = document.getElementById('hcTabResidents');
    if (!body || !selectedHouseId) return;

    const lot = getLots().find((l) => l.id === selectedHouseId);
    if (!lot || !isLotBuilt(lot)) {
      closeHouseUpgradeCard();
      return;
    }

    tabBld?.classList.toggle('is-active', activeSheetTab === 'building');
    tabRes?.classList.toggle('is-active', activeSheetTab === 'residents');

    const entry = ensureHouseEntry(lot.id);
    const prog = getHouseProgress(lot.id);
    const rentHr = getHouseRentPerHour(lot.id);

    // Phần đầu chung: thanh cấp độ nhà, tên nhà, tiền thuê/giờ
    const headerHtml = `
      <div class="hc-house-header">
        <div class="hc-house-meta">
          <div class="hc-lv-row">
            <span class="hc-lv-badge">Lv.${prog.houseLevel}</span>
            <div class="hc-prog-track"><div class="hc-prog-fill" style="width:${prog.pct}%"></div></div>
            <span style="font-size:13px;">⭐</span>
          </div>
          <div class="hc-title-line">
            <h3 class="hc-house-title">${lot.code} · ${lot.name}</h3>
            <span class="hc-rent-pill">💵 ${rentHr}/H</span>
          </div>
        </div>
        ${
          entry.pendingRent > 0
            ? `<button class="hc-collect-chip" id="hcQuickCollect" type="button">Thu +${entry.pendingRent} xu</button>`
            : ''
        }
      </div>
    `;

    if (activeSheetTab === 'residents') {
      const residents = global.TownEngine?.getHouseResidents?.(lot.id) || [];
      body.innerHTML = `${headerHtml}<div class="hc-res-list" id="hcResList"></div>`;
      body.querySelector('#hcQuickCollect')?.addEventListener('click', () => collectHouseRent(lot, 1));

      const listEl = body.querySelector('#hcResList');
      if (!residents.length) {
        listEl.innerHTML = `<div class="hc-res-card">Chưa có cư dân trong căn nhà này.</div>`;
        return;
      }

      const actChoices = [
        { key: 'sleep', label: '😴 Ngủ zZ', req: 'bed' },
        { key: 'bath',  label: '🛁 Tắm bọt', req: 'tub' },
        { key: 'eat',   label: '🍽️ Ăn bàn', req: 'table' },
        { key: 'phone', label: '📱 Lướt ĐT', req: null },
      ];

      for (const r of residents) {
        const card = document.createElement('div');
        card.className = 'hc-res-card';
        card.appendChild(renderPortraitCanvas(r.spriteId, 48));

        const info = document.createElement('div');
        info.className = 'hc-res-info';
        info.innerHTML = `
          <div class="hc-res-name">
            <span>${r.name}</span>
            <span class="hc-res-role">${r.role}</span>
          </div>
          <div class="hc-res-act">${r.activityLabel}</div>
          <div class="hc-res-mood">“${r.mood}”</div>
          <div class="hc-act-btns"></div>
        `;

        const btnWrap = info.querySelector('.hc-act-btns');
        for (const ch of actChoices) {
          const disabled = ch.req && (entry.furniture[ch.req] || 0) <= 0;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `hc-act-chip${r.activity === ch.key ? ' is-on' : ''}`;
          b.textContent = ch.label;
          b.disabled = Boolean(disabled);
          if (disabled) b.title = 'Hãy mua món nội thất tương ứng ở tab Tòa nhà trước nhé!';
          b.addEventListener('click', () => {
            global.TownEngine?.setResidentActivity?.(lot.id, r.id, ch.key);
            renderBottomSheet();
          });
          btnWrap.appendChild(b);
        }

        card.appendChild(info);
        listEl.appendChild(card);
      }
      return;
    }

    // --- TAB [TÒA NHÀ]: Thẻ chi tiết món đang chọn + Lưới 10 món nội thất (2x5) ---
    const selFt = UPGRADES_CONFIG.furniture.find((f) => f.id === selectedFurnId) || UPGRADES_CONFIG.furniture[0];
    selectedFurnId = selFt.id;
    const curLv = entry.furniture[selFt.id] || 0;
    const isMax = curLv >= selFt.maxLevel;
    const cost = isMax ? 0 : selFt.upgradeCosts[curLv];
    const bridge = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
    const canAfford = bridge.coins >= cost;
    const nextDelta = getItemNextRentDelta(selFt, curLv);
    const curRentItem = Math.round(
      (selFt.rentPerHour[curLv] || 0) * (1 + getFacilityRentBoostPct() / 100) * getTownBonusMultiplier()
    );
    const nextStars = isMax ? '★★★' : selFt.stars[curLv] || '++';

    body.innerHTML = `
      ${headerHtml}
      <div class="hc-detail-box">
        <div class="hc-detail-icon" id="hcDetailIconSlot">
          <span class="hc-detail-lv">${curLv}</span>
        </div>
        <div class="hc-detail-info">
          <h4 class="hc-detail-name">${selFt.levelNames[curLv]}</h4>
          <p class="hc-detail-desc">${selFt.levelDesc[curLv]}</p>
          <div class="hc-detail-stats">
            <span class="hc-stat-rent">💵 ${curRentItem}${!isMax ? ` +${nextDelta}/H` : '/H'}</span>
            <span class="hc-stat-star">⭐ ${nextStars}</span>
          </div>
        </div>
        ${
          isMax
            ? `<button class="hc-upgrade-btn is-max" type="button" disabled><span>Tối đa ✓</span><span class="hc-upgrade-sub">Lv.${selFt.maxLevel}</span></button>`
            : `<button class="hc-upgrade-btn" id="hcDoUpgradeBtn" type="button" ${canAfford ? '' : 'disabled'}>
                <span>🪙 ${cost} xu</span>
                <span class="hc-upgrade-sub">${curLv === 0 ? 'Mua mới' : `Lên Lv.${curLv + 1}`} · 1 từ</span>
              </button>`
        }
      </div>
      <div class="hc-furn-grid" id="hcFurnGrid"></div>
    `;

    body.querySelector('#hcQuickCollect')?.addEventListener('click', () => collectHouseRent(lot, 1));

    // Gắn icon lớn vào thẻ chi tiết
    const detailSlot = body.querySelector('#hcDetailIconSlot');
    if (detailSlot) {
      detailSlot.insertBefore(createFurnitureIconCanvas(selFt.id, curLv, 44), detailSlot.firstChild);
    }

    body.querySelector('#hcDoUpgradeBtn')?.addEventListener('click', () => {
      upgradeHouseFurniture(lot, selFt.id);
    });

    // Dựng lưới 10 ô món đồ (2 hàng x 5 cột)
    const grid = body.querySelector('#hcFurnGrid');
    for (const ft of UPGRADES_CONFIG.furniture) {
      const lv = entry.furniture[ft.id] || 0;
      const maxed = lv >= ft.maxLevel;
      const delta = getItemNextRentDelta(ft, lv);
      const starMark = maxed ? '★' : (ft.stars[lv] || '++');

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `hc-furn-tile${ft.id === selectedFurnId ? ' is-selected' : ''}${lv === 0 ? ' is-unbuilt' : ''}`;
      tile.title = `${ft.name} (Lv.${lv}/${ft.maxLevel})`;

      const lvBadge = document.createElement('span');
      lvBadge.className = 'hc-tile-lv';
      lvBadge.textContent = String(lv);
      tile.appendChild(lvBadge);

      tile.appendChild(createFurnitureIconCanvas(ft.id, lv, 38));

      const bonus = document.createElement('span');
      bonus.className = 'hc-tile-bonus';
      bonus.innerHTML = maxed
        ? `MAX<span class="hc-tile-star">★</span>`
        : `+${delta}/H<span class="hc-tile-star">${starMark}</span>`;
      tile.appendChild(bonus);

      tile.addEventListener('click', () => {
        selectedFurnId = ft.id;
        renderBottomSheet();
      });

      grid.appendChild(tile);
    }
  }

  function upgradeHouseFurniture(lot, furnId) {
    const ft = UPGRADES_CONFIG.furniture.find((f) => f.id === furnId);
    if (!ft) return;
    const entry = ensureHouseEntry(lot.id);
    const curLv = entry.furniture[furnId] || 0;
    if (curLv >= ft.maxLevel) return;

    const cost = ft.upgradeCosts[curLv];
    const st = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
    if (st.coins < cost) {
      global.CozyBridge?.toast(`Cần ${cost} xu để nâng ${ft.name} lên Lv.${curLv + 1}.`, 'peach');
      return;
    }

    const applyUpgrade = () => {
      const latest = global.CozyBridge?.getState?.() || { coins: 0, hearts: 0 };
      if (latest.coins < cost) return;
      const nextLv = curLv + 1;
      const heartAdd = ft.heartBonus[nextLv - 1] || 3;
      const delta = getItemNextRentDelta(ft, curLv);

      entry.furniture[furnId] = nextLv;
      saveUpgradeState();

      if (global.CozyBridge) {
        global.CozyBridge.updateState({
          coins: latest.coins - cost,
          hearts: latest.hearts + heartAdd,
        });
      }
      syncOfflineEarningsRate();

      const s = ft.slot;
      const fxX = lot.gx + s.rx + s.w * 0.5;
      const fxY = lot.gy + s.ry + s.d * 0.5;
      spawnSparkles(fxX, fxY, 28);
      spawnFloatText(fxX, fxY, `✨ ${ft.levelNames[nextLv]} (+${delta}/H!)`, '#FAF0CE');
      global.CozyBridge?.toast(
        `${lot.code}: ${ft.levelNames[nextLv]} (+${delta}/H · +${heartAdd}♥)`,
        'sage'
      );

      renderBottomSheet();
      renderLevelUpButton();
    };

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      const actionTxt = curLv === 0 ? `mua ${ft.name}` : `nâng ${ft.name} lên Lv.${curLv + 1}`;
      global.SRS.openQuickChallenge({
        title: `Giải 1 từ đến hạn để ${actionTxt} (${lot.code})`,
        count: 1,
        onSuccess: applyUpgrade,
      });
    } else {
      applyUpgrade();
    }
  }

  // ==========================================================================
  // 10. MODAL TIẾN ĐỘ & THIỆP CHÚC MỪNG THĂNG CẤP KHU PHỐ (LV.1 -> LV.10)
  // ==========================================================================
  function openProgressModal() {
    const modal = document.getElementById('upProgressModal');
    const card = document.getElementById('upProgressCard');
    if (!modal || !card) return;

    const status = getNextMilestoneStatus();
    if (status.isMax) {
      card.innerHTML = `
        <div class="up-card-head">
          <div>
            <p class="up-eyebrow">Thị Trấn Cozy Town</p>
            <h2 style="margin:0;font-size:20px;">👑 Đã đạt cấp tối đa Lv.10!</h2>
          </div>
          <button class="up-close-btn" id="upProgClose" type="button">✕</button>
        </div>
        <p style="font-size:13.5px;line-height:1.55;color:#6E5D54;">
          Toàn bộ 8 biệt thự, 10 món nội thất mỗi nhà và 4 khu tiện ích đã mở khóa trọn vẹn!
        </p>
      `;
      card.querySelector('#upProgClose')?.addEventListener('click', closeProgressModal);
      modal.hidden = false;
      return;
    }

    const ms = status.milestone;
    card.innerHTML = `
      <div class="up-card-head">
        <div>
          <p class="up-eyebrow">Lộ trình phát triển · Lv.${status.curLv} → Lv.${ms.targetLevel}</p>
          <h2 style="margin:0;font-size:19px;">Thăng Cấp Khu Phố: ${ms.title}</h2>
        </div>
        <button class="up-close-btn" id="upProgClose" type="button">✕</button>
      </div>
      <p style="margin:0;font-size:12.5px;color:#8B776D;line-height:1.5;">
        Hoàn thành đủ 3 mốc dưới đây để mở ô đất trống (+) xây biệt thự mới & tiện ích phố!
      </p>
      <div class="up-req-stack">
        <div class="up-req-row ${status.furnOk ? 'ok' : ''}">
          <span>🛏️ Tổng cấp nội thất các nhà</span>
          <span>${status.furnNow} / ${ms.reqFurnitureLevels} ${status.furnOk ? '✓' : ''}</span>
        </div>
        <div class="up-req-row ${status.facOk ? 'ok' : ''}">
          <span>🏪 Tổng cấp các khu tiện ích</span>
          <span>${status.facNow} / ${ms.reqFacilityLevels} ${status.facOk ? '✓' : ''}</span>
        </div>
        <div class="up-req-row ${status.srsOk ? 'ok' : ''}">
          <span>📚 Từ vựng đạt SRS Cấp 2+</span>
          <span>${status.srsNow} / ${ms.reqSrsLv2} từ ${status.srsOk ? '✓' : ''}</span>
        </div>
      </div>
      <div style="font-size:12px;color:#6E5D54;background:#FAF6F0;padding:10px 12px;border-radius:12px;border:1px dashed #5C4B43;margin-bottom:14px;">
        <strong>Quà mở khóa Lv.${ms.targetLevel}:</strong> ${ms.unlockedLotText} · ${ms.unlockedFacilityText}
      </div>
      <button class="up-btn" id="upDoLevelUpBtn" style="width:100%;padding:10px;font-size:13.5px;" type="button" ${status.ready ? '' : 'disabled'}>
        ${status.ready ? `✨ Thăng Cấp Khu Phố lên Lv.${ms.targetLevel}!` : 'Hãy tiếp tục nâng cấp & ôn từ vựng nhé'}
      </button>
    `;

    card.querySelector('#upProgClose')?.addEventListener('click', closeProgressModal);
    card.querySelector('#upDoLevelUpBtn')?.addEventListener('click', () => {
      closeProgressModal();
      triggerTownLevelUp(ms);
    });
    modal.hidden = false;
  }

  function closeProgressModal() {
    const modal = document.getElementById('upProgressModal');
    if (modal) modal.hidden = true;
  }

  function triggerTownLevelUp(ms) {
    if (!ms) return;
    if (global.BuildingEngine && typeof global.BuildingEngine.setTownLevel === 'function') {
      global.BuildingEngine.setTownLevel(ms.targetLevel);
    }

    const cur = global.CozyBridge?.getState?.();
    if (cur && global.CozyBridge) {
      global.CozyBridge.updateState({
        coins: cur.coins + (ms.bonusCoins || 120),
        hearts: cur.hearts + (ms.bonusHearts || 10),
        buildingLevel: ms.targetLevel,
      });
    }

    spawnSparkles(8.2, 7.2, 28);
    saveUpgradeState();
    syncOfflineEarningsRate();
    renderLevelUpButton();
    openCelebrationModal(ms);
  }

  function openCelebrationModal(ms) {
    const modal = document.getElementById('upLevelUpModal');
    const card = document.getElementById('upLevelUpCard');
    if (!modal || !card) return;

    card.innerHTML = `
      <div class="up-stamp" aria-hidden="true">🎉</div>
      <p class="up-eyebrow">Chúc mừng Thị Trấn đạt cấp độ mới</p>
      <h2 style="margin:0 0 6px;font-size:21px;">Thị Trấn Lv.${ms.targetLevel} · ${ms.title}</h2>
      <p style="margin:0 0 6px;font-size:13px;color:#8B776D;">
        Thưởng thăng cấp: <strong>+${ms.bonusCoins} xu</strong> · <strong>+${ms.bonusHearts} ♥</strong>
      </p>

      <div class="up-unlock-list">
        <div class="up-unlock-item">
          <span class="up-unlock-num">1</span>
          <div><strong>Lô đất xây dựng mới:</strong><br/><span>${ms.unlockedLotText}</span></div>
        </div>
        <div class="up-unlock-item">
          <span class="up-unlock-num">2</span>
          <div><strong>Tiện ích khu phố mới:</strong><br/><span>${ms.unlockedFacilityText}</span></div>
        </div>
        <div class="up-unlock-item">
          <span class="up-unlock-num">3</span>
          <div style="flex:1;">
            <strong>Nhóm khách thuê mới:</strong>
            <div class="up-tenant-strip" id="upCelebTenants"></div>
          </div>
        </div>
      </div>

      <button class="btn-primary" id="upCelebCloseBtn" type="button" style="min-width:190px;">
        Tuyệt vời! Khám phá ngay
      </button>
    `;

    const strip = card.querySelector('#upCelebTenants');
    if (strip && Array.isArray(ms.unlockedTenants)) {
      for (const t of ms.unlockedTenants) {
        const pill = document.createElement('div');
        pill.className = 'up-tenant-pill';
        pill.appendChild(renderPortraitCanvas(t.spriteId, 34));
        const txt = document.createElement('div');
        txt.innerHTML = `<div>${t.name}</div><div style="font-size:10.5px;color:#8B776D;font-weight:600;">${t.note}</div>`;
        pill.appendChild(txt);
        strip.appendChild(pill);
      }
    }

    card.querySelector('#upCelebCloseBtn')?.addEventListener('click', closeCelebrationModal);
    modal.hidden = false;
  }

  function closeCelebrationModal() {
    const modal = document.getElementById('upLevelUpModal');
    if (modal) modal.hidden = true;
  }

  function hookModalOpenCheck() {
    if (!global.CozyBridge || typeof global.CozyBridge.isAnyModalOpen !== 'function') return;
    if (global.CozyBridge._upgradesModalHooked) return;
    const orig = global.CozyBridge.isAnyModalOpen.bind(global.CozyBridge);
    global.CozyBridge._upgradesModalHooked = true;
    global.CozyBridge.isAnyModalOpen = function () {
      const pm = document.getElementById('upProgressModal');
      const cm = document.getElementById('upLevelUpModal');
      if ((pm && !pm.hidden) || (cm && !cm.hidden)) return true;
      return orig();
    };
  }

  // ==========================================================================
  // 11. VÒNG LẶP CẬP NHẬT KINH TẾ, LẤP LÁNH & TRẠNG THÁI TAB CƯ DÂN
  // ==========================================================================
  let lastTs = 0;
  let uiCheckAcc = 0;

  function upgradesLoop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animTime += dt;

    let dirty = false;
    for (const lot of getBuiltLots()) {
      const entry = ensureHouseEntry(lot.id);
      if (entry.pendingStacks < UPGRADES_CONFIG.economy.maxPendingStacks) {
        entry.rentTimer += dt;
        if (entry.rentTimer >= UPGRADES_CONFIG.economy.payoutCycleSeconds) {
          entry.rentTimer -= UPGRADES_CONFIG.economy.payoutCycleSeconds;
          entry.pendingRent += getHouseRentPerCycle(lot.id);
          entry.pendingStacks += 1;
          dirty = true;
          if (selectedHouseId === lot.id) renderBottomSheet();
        }
      }
    }
    if (dirty) saveUpgradeState();

    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.life -= dt;
      if (s.life <= 0) { sparkles.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 42 * dt;
      s.rot += 2.6 * dt;
    }

    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) { floatTexts.splice(i, 1); continue; }
      ft.y -= 24 * dt;
    }

    checkLandlordHouseCollect();

    uiCheckAcc += dt;
    if (uiCheckAcc >= 0.8) {
      uiCheckAcc = 0;
      renderLevelUpButton();
      // Làm mới nhẹ trạng thái sinh hoạt trực tiếp ở tab Cư dân
      if (selectedHouseId && activeSheetTab === 'residents') {
        renderBottomSheet();
      }
    }

    requestAnimationFrame(upgradesLoop);
  }

  function initUpgrades() {
    upState = loadUpgradeState();
    injectStylesAndUI();
    hookModalOpenCheck();

    const waitReady = (tries = 0) => {
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas?.getContext?.('2d');
      const townReady = !global.TownMapEngine || Boolean(ctx?._townMapHooked) || tries > 18;

      if (canvas && global.BuildingEngine && townReady) {
        installCanvasHook();
        bindHouseClickListener();
        syncOfflineEarningsRate();

        if (global.TownMapEngine && typeof global.TownMapEngine.openFacilityCard === 'function' && !global.TownMapEngine._upCoordHooked) {
          const origOpenFac = global.TownMapEngine.openFacilityCard;
          global.TownMapEngine._upCoordHooked = true;
          global.TownMapEngine.openFacilityCard = function (facId) {
            closeHouseUpgradeCard();
            return origOpenFac(facId);
          };
        }

        if (global.CozyBridge) {
          global.CozyBridge.on('upgrade', () => {
            const curHouse = global.TOWN_STATE?.landlord?.currentHouseId;
            if (curHouse) openHouseUpgradeCard(curHouse);
            else {
              const first = getBuiltLots()[0];
              if (first) openHouseUpgradeCard(first.id);
            }
          });
          global.CozyBridge.on('collect', handleCollectAllX2);
          global.CozyBridge.on('stateChange', () => {
            if (selectedHouseId) renderBottomSheet();
            renderLevelUpButton();
          });
        }
      } else if (tries < 60) {
        setTimeout(() => waitReady(tries + 1), 50);
      }
    };
    waitReady();

    requestAnimationFrame(upgradesLoop);
  }

  // Xuất API toàn cục tương thích 100% với building.js và các module khác
  global.UPGRADES_CONFIG = UPGRADES_CONFIG;
  global.UpgradesEngine = {
    CONFIG: UPGRADES_CONFIG,
    handlesFullInterior: true,
    getState: () => upState,
    getFurnitureLevel,
    getHouseRentPerHour,
    getTotalFurnitureLevels,
    getTotalFacilityLevels,
    getSrsLv2Count,
    getNextMilestoneStatus,
    openHouseUpgradeCard,
    closeHouseUpgradeCard,
    openProgressModal,
    onLotConstructed: (lotId) => {
      ensureHouseEntry(lotId);
      saveUpgradeState();
      syncOfflineEarningsRate();
      renderLevelUpButton();
    },
    previewLevelUpCard: (targetLv = 2) => {
      const ms = UPGRADES_CONFIG.milestones.find((m) => m.targetLevel === targetLv) || UPGRADES_CONFIG.milestones[0];
      openCelebrationModal(ms);
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUpgrades);
  } else {
    initUpgrades();
  }
})(window);
