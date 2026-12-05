/**
 * ============================================================================
 * COZY APARTMENT — HỆ THỐNG CHUNG CƯ CAO TẦNG (highrise_core.js)
 * ============================================================================
 * Phong cách: Rent Please! Landlord Sim (Cozy Pastel)
 * Lưu trữ an toàn: localStorage ('cozy_highrise_v1') — tương thích ngược 100%
 *
 * Xuất ra global:
 *  - window.HighriseCore : Quản lý dữ liệu & logic 6 tòa chung cư cao tầng
 *                          quy hoạch thoáng rộng dọc đại lộ mở rộng (gx: 25..95),
 *                          nội thất khởi đầu Lv.0 trống đồ hoàn toàn để người
 *                          chơi tự học từ vựng sắm dần (Lv.1 -> Lv.3), điểm tiện
 *                          nghi, tiền thuê/giờ, mở khóa cư dân hạng D/C/B/A,
 *                          sảnh trệt T0 thông vỉa hè & buff cộng hưởng tiện ích.
 *
 * Tương thích tự động (không cần sửa file cũ):
 *  - window.CozyBridge & window.SRS (từ srs.js)
 *  - window.TownEngine & window.HighriseRender
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cozy_highrise_v1';
  const SCHEMA_VERSION = 3; // v3: Quy hoạch lại tọa độ 6 tòa thoáng rộng dọc đại lộ mở rộng
  const HOUR_MS = 60 * 60 * 1000;
  const MAX_PENDING_HOURS = 8; // Đồng bộ trần tích lũy 8 tiếng của game

  // ==========================================================================
  // 1. HẰNG SỐ PHÂN HẠNG CƯ DÂN (D / C / B / A) & CHỈ SỐ TIỆN NGHI
  // ==========================================================================
  const ALL_UNIT_TYPES = [
    'single_studio',
    'couple_apartment',
    'artist_studio',
    'youth_loft',
    'ritzy_luxury',
    'skyline_vip',
  ];

  const RESIDENT_RANKS = {
    D: {
      rank: 'D',
      label: 'Hạng D — Sinh viên / Mới đi làm',
      minComfort: 10,
      minInstalledRatio: 0.12,
      minAvgFurnitureLevel: 0.12,
      allowedUnitTypes: [...ALL_UNIT_TYPES],
      rentMultiplier: 1.0,
      color: '#A9B8A3',
    },
    C: {
      rank: 'C',
      label: 'Hạng C — Nhân viên văn phòng',
      minComfort: 42,
      minInstalledRatio: 0.5,
      minAvgFurnitureLevel: 0.9,
      allowedUnitTypes: [...ALL_UNIT_TYPES],
      rentMultiplier: 1.15,
      color: '#93B7D5',
    },
    B: {
      rank: 'B',
      label: 'Hạng B — Chuyên gia / Freelancer cao cấp',
      minComfort: 88,
      minInstalledRatio: 0.78,
      minAvgFurnitureLevel: 1.7,
      allowedUnitTypes: [...ALL_UNIT_TYPES],
      rentMultiplier: 1.35,
      color: '#D7A4C4',
    },
    A: {
      rank: 'A',
      label: 'Hạng A — Doanh nhân / VIP Thượng lưu',
      minComfort: 145,
      minInstalledRatio: 0.9,
      minAvgFurnitureLevel: 2.3,
      allowedUnitTypes: ['couple_apartment', 'youth_loft', 'ritzy_luxury', 'skyline_vip'],
      rentMultiplier: 1.65,
      color: '#E6B873',
    },
  };

  const RANK_ORDER = ['D', 'C', 'B', 'A'];

  // ==========================================================================
  // 2. BẢNG GÓI NỘI THẤT CỐ ĐỊNH THEO TỪNG LOẠI CĂN HỘ (Lv.0 -> Lv.3)
  //    QUY TẮC BẮT BUỘC: Tất cả phòng mới mở đều bắt đầu ở Lv.0 (trống đồ)
  //    để người chơi tự học từ vựng và sắm dần từng món.
  // ==========================================================================
  function makeTierCurve(slotMeta, lv1, lv2, lv3) {
    return {
      ...slotMeta,
      maxLevel: 3,
      levels: [
        {
          level: 0,
          tierName: 'Chưa lắp đặt',
          cost: 0,
          comfort: 0,
          rentPerHour: 0,
          vocabCount: 0,
          styleTag: 'empty',
        },
        {
          level: 1,
          tierName: lv1.name,
          cost: lv1.cost,
          comfort: lv1.comfort,
          rentPerHour: lv1.rent,
          vocabCount: lv1.vocab || 1,
          styleTag: 'standard',
        },
        {
          level: 2,
          tierName: lv2.name,
          cost: lv2.cost,
          comfort: lv2.comfort,
          rentPerHour: lv2.rent,
          vocabCount: lv2.vocab || 2,
          styleTag: 'cozy_plus',
        },
        {
          level: 3,
          tierName: lv3.name,
          cost: lv3.cost,
          comfort: lv3.comfort,
          rentPerHour: lv3.rent,
          vocabCount: lv3.vocab || 3,
          styleTag: 'luxury',
        },
      ],
    };
  }

  const UNIT_BLUEPRINTS = {
    // ------------------------------------------------------------------------
    // LOẠI 1: CĂN HỘ ĐƠN (SINGLE STUDIO — NẮNG MAI MINI)
    // ------------------------------------------------------------------------
    single_studio: {
      type: 'single_studio',
      label: 'Căn hộ đơn (Single Studio)',
      shortLabel: 'Studio Đơn',
      maxTenants: 1,
      coupleBonusRate: 0,
      baseRentPerHour: 18,
      baseComfort: 6,
      requiredEssentialSlots: ['bed'],
      zones: [
        {
          id: 'studio_main',
          name: 'Không gian tích hợp',
          areaRatio: 1.0,
          floorTint: '#FAF3E6',
        },
      ],
      fixedSlots: [
        makeTierCurve(
          {
            id: 'bed',
            name: 'Giường ngủ',
            zoneId: 'studio_main',
            essential: true,
            icon: '🛏️',
            anchor: { x: 0.22, y: 0.62 },
          },
          { name: 'Giường đơn gỗ thông', cost: 80, comfort: 12, rent: 8, vocab: 1 },
          { name: 'Giường nệm kem êm ái', cost: 180, comfort: 22, rent: 16, vocab: 2 },
          { name: 'Giường bọc nỉ Pastel Cao cấp', cost: 340, comfort: 34, rent: 28, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'mini_sofa',
            name: 'Sofa mini',
            zoneId: 'studio_main',
            essential: false,
            icon: '🛋️',
            anchor: { x: 0.46, y: 0.68 },
          },
          { name: 'Sofa đơn bọc vải kem', cost: 75, comfort: 9, rent: 7, vocab: 1 },
          { name: 'Sofa đôi kèm bàn trà tròn', cost: 165, comfort: 17, rent: 14, vocab: 2 },
          { name: 'Bộ Sofa nhung pastel & Thảm ấm', cost: 310, comfort: 27, rent: 24, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'study_desk',
            name: 'Bàn học & Ghế',
            zoneId: 'studio_main',
            essential: false,
            icon: '🪑',
            anchor: { x: 0.52, y: 0.44 },
          },
          { name: 'Bàn gỗ gấp & Ghế tựa', cost: 65, comfort: 9, rent: 6, vocab: 1 },
          { name: 'Bàn học có kệ sách & Đèn vàng', cost: 150, comfort: 17, rent: 13, vocab: 2 },
          { name: 'Góc làm việc công thái học', cost: 280, comfort: 26, rent: 23, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'mini_fridge',
            name: 'Tủ lạnh mini',
            zoneId: 'studio_main',
            essential: false,
            icon: '🧊',
            anchor: { x: 0.78, y: 0.34 },
          },
          { name: 'Tủ lạnh mini cơ bản', cost: 70, comfort: 8, rent: 6, vocab: 1 },
          { name: 'Tủ lạnh retro màu kem', cost: 155, comfort: 15, rent: 13, vocab: 2 },
          { name: 'Tủ lạnh Inverter thông minh', cost: 290, comfort: 24, rent: 22, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'mini_kitchen',
            name: 'Bếp mini',
            zoneId: 'studio_main',
            essential: false,
            icon: '🍳',
            anchor: { x: 0.80, y: 0.52 },
          },
          { name: 'Kệ bếp đơn & Ấm đun nước', cost: 75, comfort: 9, rent: 7, vocab: 1 },
          { name: 'Bếp từ đơn & Chậu rửa inox', cost: 165, comfort: 17, rent: 14, vocab: 2 },
          { name: 'Góc bếp pastel đầy đủ tiện nghi', cost: 300, comfort: 26, rent: 24, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'ac',
            name: 'Điều hòa',
            zoneId: 'studio_main',
            essential: false,
            icon: '❄️',
            anchor: { x: 0.48, y: 0.16 },
          },
          { name: 'Điều hòa 1 chiều tiết kiệm', cost: 110, comfort: 12, rent: 10, vocab: 1 },
          { name: 'Điều hòa Inverter êm dịu', cost: 230, comfort: 21, rent: 19, vocab: 2 },
          { name: 'Điều hòa lọc khí ion cao cấp', cost: 400, comfort: 32, rent: 31, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'wall_art',
            name: 'Tranh treo tường',
            zoneId: 'studio_main',
            essential: false,
            icon: '🖼️',
            anchor: { x: 0.16, y: 0.34 },
          },
          { name: 'Tranh khung gỗ tối giản', cost: 40, comfort: 5, rent: 4, vocab: 1 },
          { name: 'Bộ tranh phong cảnh pastel', cost: 95, comfort: 11, rent: 8, vocab: 1 },
          { name: 'Bộ tranh nghệ thuật viền đồng', cost: 190, comfort: 19, rent: 15, vocab: 2 }
        ),
        makeTierCurve(
          {
            id: 'balcony_plant',
            name: 'Cây xanh',
            zoneId: 'studio_main',
            essential: false,
            icon: '🪴',
            anchor: { x: 0.25, y: 0.88 },
          },
          { name: 'Chậu xương rồng nhỏ xinh', cost: 45, comfort: 6, rent: 4, vocab: 1 },
          { name: 'Chậu cây lá xanh & Sen đá', cost: 110, comfort: 13, rent: 9, vocab: 1 },
          { name: 'Tiểu cảnh cây xanh thư giãn', cost: 220, comfort: 22, rent: 17, vocab: 2 }
        ),
      ],
    },

    // ------------------------------------------------------------------------
    // LOẠI 2: CĂN HỘ ĐÔI (COUPLE APARTMENT — HOA GIẤY COUPLE)
    // ------------------------------------------------------------------------
    couple_apartment: {
      type: 'couple_apartment',
      label: 'Căn hộ đôi (Couple Apartment)',
      shortLabel: 'Căn Hộ Đôi',
      maxTenants: 2,
      coupleBonusRate: 0.2,
      baseRentPerHour: 36,
      baseComfort: 12,
      requiredEssentialSlots: ['double_bed'],
      zones: [
        {
          id: 'bedroom',
          name: 'Phòng ngủ',
          areaRatio: 0.46,
          floorTint: '#FBF0EC',
        },
        {
          id: 'kitchen_living',
          name: 'Bếp – Khách',
          areaRatio: 0.54,
          floorTint: '#F6F4EC',
        },
      ],
      fixedSlots: [
        makeTierCurve(
          {
            id: 'double_bed',
            name: 'Giường đôi',
            zoneId: 'bedroom',
            essential: true,
            icon: '🛏️',
            anchor: { x: 0.22, y: 0.62 },
          },
          { name: 'Giường đôi gỗ sồi sáng', cost: 140, comfort: 15, rent: 14, vocab: 1 },
          { name: 'Giường Queen bọc vải linen', cost: 300, comfort: 27, rent: 26, vocab: 2 },
          { name: 'Giường đôi Boutique đèn hắt ấm', cost: 540, comfort: 42, rent: 42, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'living_sofa',
            name: 'Sofa phòng khách',
            zoneId: 'kitchen_living',
            essential: false,
            icon: '🛋️',
            anchor: { x: 0.54, y: 0.66 },
          },
          { name: 'Sofa băng 2 chỗ màu kem', cost: 130, comfort: 13, rent: 12, vocab: 1 },
          { name: 'Sofa chữ L kèm bàn trà tròn', cost: 280, comfort: 24, rent: 23, vocab: 2 },
          { name: 'Bộ Sofa nhung pastel & Thảm dệt', cost: 500, comfort: 38, rent: 38, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'study_desk',
            name: 'Bàn học & Làm việc',
            zoneId: 'kitchen_living',
            essential: false,
            icon: '🪑',
            anchor: { x: 0.55, y: 0.38 },
          },
          { name: 'Bàn học đôi gọn gàng', cost: 115, comfort: 12, rent: 11, vocab: 1 },
          { name: 'Bàn làm việc gỗ sồi & Đèn ấm', cost: 245, comfort: 22, rent: 21, vocab: 2 },
          { name: 'Góc học tập & Laptop chuẩn Studio', cost: 430, comfort: 34, rent: 34, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'double_fridge',
            name: 'Tủ lạnh 2 cánh',
            zoneId: 'kitchen_living',
            essential: false,
            icon: '🧊',
            anchor: { x: 0.78, y: 0.34 },
          },
          { name: 'Tủ lạnh 2 cánh ngăn đá trên', cost: 135, comfort: 12, rent: 12, vocab: 1 },
          { name: 'Tủ lạnh 2 cánh mặt gương mờ', cost: 275, comfort: 22, rent: 22, vocab: 2 },
          { name: 'Tủ lạnh 2 cánh kháng khuẩn cao cấp', cost: 490, comfort: 34, rent: 36, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'stove_dining',
            name: 'Bếp từ & Bàn ăn',
            zoneId: 'kitchen_living',
            essential: false,
            icon: '🍳',
            anchor: { x: 0.80, y: 0.52 },
          },
          { name: 'Bếp từ đơn & Bàn ăn 2 ghế', cost: 125, comfort: 13, rent: 12, vocab: 1 },
          { name: 'Bếp từ đôi & Bộ bàn ăn gỗ ấm', cost: 270, comfort: 24, rent: 24, vocab: 2 },
          { name: 'Quầy bếp ốp gạch pastel & Bàn đôi', cost: 480, comfort: 37, rent: 39, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'ac',
            name: 'Điều hòa',
            zoneId: 'bedroom',
            essential: false,
            icon: '❄️',
            anchor: { x: 0.25, y: 0.16 },
          },
          { name: 'Điều hòa 1.5HP mát nhanh', cost: 150, comfort: 14, rent: 14, vocab: 1 },
          { name: 'Điều hòa 2 chiều ngủ đêm siêu êm', cost: 310, comfort: 25, rent: 26, vocab: 2 },
          { name: 'Hệ điều hòa lọc bụi mịn toàn căn', cost: 550, comfort: 39, rent: 42, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'wall_art',
            name: 'Tranh treo tường',
            zoneId: 'bedroom',
            essential: false,
            icon: '🖼️',
            anchor: { x: 0.16, y: 0.34 },
          },
          { name: 'Tranh hoa giấy màu nước', cost: 75, comfort: 8, rent: 7, vocab: 1 },
          { name: 'Bộ đôi tranh treo tường pastel', cost: 175, comfort: 16, rent: 15, vocab: 2 },
          { name: 'Gallery nghệ thuật khung đồng', cost: 330, comfort: 26, rent: 25, vocab: 2 }
        ),
        makeTierCurve(
          {
            id: 'flower_balcony',
            name: 'Cây xanh & Ban công hoa',
            zoneId: 'kitchen_living',
            essential: false,
            icon: '🌸',
            anchor: { x: 0.26, y: 0.88 },
          },
          { name: 'Giàn chậu hoa giấy pastel', cost: 90, comfort: 10, rent: 9, vocab: 1 },
          { name: 'Ban công hoa & Bộ bàn trà sáng', cost: 210, comfort: 20, rent: 19, vocab: 2 },
          { name: 'Ban công vườn treo đèn dây lung linh', cost: 390, comfort: 33, rent: 32, vocab: 3 }
        ),
      ],
    },

    // ------------------------------------------------------------------------
    // LOẠI 3: CĂN HỘ NGHỆ SĨ / SINH VIÊN (ARTIST STUDIO — GIÓ BIỂN STUDIO)
    // ------------------------------------------------------------------------
    artist_studio: {
      type: 'artist_studio',
      label: 'Căn hộ nghệ sĩ / sinh viên (Artist Studio)',
      shortLabel: 'Gió Biển Studio',
      maxTenants: 1,
      coupleBonusRate: 0,
      baseRentPerHour: 44,
      baseComfort: 15,
      requiredEssentialSlots: ['bed'],
      zones: [
        {
          id: 'creative_corner',
          name: 'Góc sáng tác & Nghỉ ngơi',
          areaRatio: 0.55,
          floorTint: '#F2F8FA',
        },
        {
          id: 'coastal_pantry',
          name: 'Bếp mở & Ban công gió biển',
          areaRatio: 0.45,
          floorTint: '#FAF5EC',
        },
      ],
      fixedSlots: [
        makeTierCurve(
          {
            id: 'bed',
            name: 'Giường Studio',
            zoneId: 'creative_corner',
            essential: true,
            icon: '🛏️',
            anchor: { x: 0.22, y: 0.62 },
          },
          { name: 'Giường gỗ pallet phong cách biển', cost: 150, comfort: 16, rent: 15, vocab: 1 },
          { name: 'Giường nệm linen xanh bạc hà', cost: 320, comfort: 28, rent: 28, vocab: 2 },
          { name: 'Giường Daybed nghệ sĩ cao cấp', cost: 560, comfort: 44, rent: 45, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'living_sofa',
            name: 'Sofa thư giãn',
            zoneId: 'creative_corner',
            essential: false,
            icon: '🛋️',
            anchor: { x: 0.52, y: 0.66 },
          },
          { name: 'Ghế lười & Sofa vải bố', cost: 140, comfort: 14, rent: 13, vocab: 1 },
          { name: 'Sofa màu cát kèm bàn gỗ tròn', cost: 295, comfort: 25, rent: 25, vocab: 2 },
          { name: 'Sofa Coastal Lounge & Thảm đan', cost: 520, comfort: 39, rent: 40, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'study_desk',
            name: 'Bàn vẽ & Bàn học',
            zoneId: 'creative_corner',
            essential: false,
            icon: '🎨',
            anchor: { x: 0.55, y: 0.38 },
          },
          { name: 'Bàn học sinh viên & Giá sách nhỏ', cost: 135, comfort: 15, rent: 14, vocab: 1 },
          { name: 'Bàn sáng tác có đèn rọi & Laptop', cost: 290, comfort: 27, rent: 26, vocab: 2 },
          { name: 'Góc Studio chuyên nghiệp 2 màn hình', cost: 510, comfort: 42, rent: 42, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'mini_fridge',
            name: 'Tủ lạnh Retro',
            zoneId: 'coastal_pantry',
            essential: false,
            icon: '🧊',
            anchor: { x: 0.78, y: 0.34 },
          },
          { name: 'Tủ lạnh mini xanh pastel', cost: 135, comfort: 13, rent: 13, vocab: 1 },
          { name: 'Tủ lạnh Retro bo góc kem sữa', cost: 280, comfort: 23, rent: 24, vocab: 2 },
          { name: 'Tủ lạnh 2 cánh tiết kiệm điện', cost: 495, comfort: 36, rent: 38, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'mini_kitchen',
            name: 'Bếp mở & Quầy pha trà',
            zoneId: 'coastal_pantry',
            essential: false,
            icon: '🍳',
            anchor: { x: 0.80, y: 0.52 },
          },
          { name: 'Bếp mini & Máy pha cà phê phin', cost: 130, comfort: 13, rent: 13, vocab: 1 },
          { name: 'Kệ bếp gỗ biển & Bếp từ đôi', cost: 275, comfort: 24, rent: 25, vocab: 2 },
          { name: 'Quầy bếp bar sáng tạo & Espresso', cost: 485, comfort: 38, rent: 40, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'ac',
            name: 'Điều hòa',
            zoneId: 'creative_corner',
            essential: false,
            icon: '❄️',
            anchor: { x: 0.34, y: 0.16 },
          },
          { name: 'Điều hòa gió mát tự nhiên', cost: 160, comfort: 15, rent: 15, vocab: 1 },
          { name: 'Điều hòa Inverter siêu tĩnh lặng', cost: 330, comfort: 26, rent: 27, vocab: 2 },
          { name: 'Điều hòa lọc ẩm chống hơi muối', cost: 580, comfort: 41, rent: 44, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'wall_art',
            name: 'Tranh treo tường',
            zoneId: 'creative_corner',
            essential: false,
            icon: '🖼️',
            anchor: { x: 0.16, y: 0.34 },
          },
          { name: 'Tranh sóng biển màu nước', cost: 85, comfort: 10, rent: 9, vocab: 1 },
          { name: 'Bộ khung tranh triển lãm mini', cost: 195, comfort: 19, rent: 18, vocab: 2 },
          { name: 'Bộ sưu tập tranh sơn dầu nghệ sĩ', cost: 360, comfort: 31, rent: 30, vocab: 2 }
        ),
        makeTierCurve(
          {
            id: 'balcony_plant',
            name: 'Cây xanh gió biển',
            zoneId: 'coastal_pantry',
            essential: false,
            icon: '🪴',
            anchor: { x: 0.25, y: 0.88 },
          },
          { name: 'Chậu xương rồng nắng biển', cost: 95, comfort: 11, rent: 10, vocab: 1 },
          { name: 'Cây bàng Singapore & Trầu bà', cost: 215, comfort: 21, rent: 20, vocab: 2 },
          { name: 'Góc vườn nhiệt đới ban công', cost: 400, comfort: 34, rent: 33, vocab: 3 }
        ),
      ],
    },

    // ------------------------------------------------------------------------
    // LOẠI 4: CĂN HỘ GÁC LỬNG TRẺ TRUNG (YOUTH LOFT — MÂY TRẮNG LOFT)
    // ------------------------------------------------------------------------
    youth_loft: {
      type: 'youth_loft',
      label: 'Căn hộ gác lửng trẻ trung (Youth Loft)',
      shortLabel: 'Mây Trắng Loft',
      maxTenants: 2,
      coupleBonusRate: 0.22,
      baseRentPerHour: 58,
      baseComfort: 18,
      requiredEssentialSlots: ['double_bed'],
      zones: [
        {
          id: 'loft_mezzanine',
          name: 'Gác lửng nghỉ ngơi',
          areaRatio: 0.44,
          floorTint: '#FAF6F1',
        },
        {
          id: 'loft_living',
          name: 'Phòng khách thông tầng & Bếp',
          areaRatio: 0.56,
          floorTint: '#F4F6FA',
        },
      ],
      fixedSlots: [
        makeTierCurve(
          {
            id: 'double_bed',
            name: 'Giường gác lửng',
            zoneId: 'loft_mezzanine',
            essential: true,
            icon: '🛏️',
            anchor: { x: 0.22, y: 0.62 },
          },
          { name: 'Giường đôi tối giản kiểu Bắc Âu', cost: 195, comfort: 18, rent: 19, vocab: 1 },
          { name: 'Giường Loft đệm cao su & Đèn LED', cost: 410, comfort: 32, rent: 36, vocab: 2 },
          { name: 'Giường Mây Trắng Boutique 5 sao', cost: 720, comfort: 50, rent: 58, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'living_sofa',
            name: 'Sofa thông tầng',
            zoneId: 'loft_living',
            essential: false,
            icon: '🛋️',
            anchor: { x: 0.52, y: 0.66 },
          },
          { name: 'Sofa băng trẻ trung & Gối màu', cost: 185, comfort: 16, rent: 17, vocab: 1 },
          { name: 'Sofa góc chữ L kèm bàn trà kính', cost: 390, comfort: 29, rent: 33, vocab: 2 },
          { name: 'Bộ Sofa Cloud mây trắng cao cấp', cost: 690, comfort: 46, rent: 54, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'study_desk',
            name: 'Bàn học & Work-from-home',
            zoneId: 'loft_living',
            essential: false,
            icon: '💻',
            anchor: { x: 0.55, y: 0.38 },
          },
          { name: 'Bàn làm việc dài phong cách Loft', cost: 175, comfort: 16, rent: 17, vocab: 1 },
          { name: 'Bàn nâng hạ thông minh & Laptop', cost: 370, comfort: 28, rent: 32, vocab: 2 },
          { name: 'Trạm làm việc sáng tạo cao cấp', cost: 650, comfort: 44, rent: 52, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'double_fridge',
            name: 'Tủ lạnh thông minh',
            zoneId: 'loft_living',
            essential: false,
            icon: '🧊',
            anchor: { x: 0.78, y: 0.34 },
          },
          { name: 'Tủ lạnh 2 cánh màu trắng mây', cost: 185, comfort: 15, rent: 17, vocab: 1 },
          { name: 'Tủ lạnh mặt kính nhám ngăn đông mềm', cost: 380, comfort: 27, rent: 32, vocab: 2 },
          { name: 'Tủ lạnh Side-by-Side tối giản', cost: 670, comfort: 43, rent: 52, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'stove_dining',
            name: 'Bếp đảo nhỏ & Quầy bar',
            zoneId: 'loft_living',
            essential: false,
            icon: '🍳',
            anchor: { x: 0.80, y: 0.52 },
          },
          { name: 'Bếp từ đôi & Quầy bar gỗ sáng', cost: 180, comfort: 16, rent: 17, vocab: 1 },
          { name: 'Bếp chữ L kèm lò nướng & Bàn ăn', cost: 375, comfort: 28, rent: 33, vocab: 2 },
          { name: 'Quầy bếp Loft hiện đại chuẩn Âu', cost: 660, comfort: 45, rent: 53, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'ac',
            name: 'Điều hòa thông tầng',
            zoneId: 'loft_mezzanine',
            essential: false,
            icon: '❄️',
            anchor: { x: 0.34, y: 0.16 },
          },
          { name: 'Điều hòa công suất lớn cho Loft', cost: 205, comfort: 17, rent: 19, vocab: 1 },
          { name: 'Điều hòa 2 chiều lọc khí mịn', cost: 425, comfort: 30, rent: 36, vocab: 2 },
          { name: 'Hệ điều hòa đa vùng thông minh', cost: 740, comfort: 48, rent: 59, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'wall_art',
            name: 'Tranh treo tường',
            zoneId: 'loft_mezzanine',
            essential: false,
            icon: '🖼️',
            anchor: { x: 0.16, y: 0.34 },
          },
          { name: 'Tranh canvas trừu tượng trẻ trung', cost: 115, comfort: 11, rent: 11, vocab: 1 },
          { name: 'Bộ 3 tranh phong cách Nordic', cost: 255, comfort: 21, rent: 22, vocab: 2 },
          { name: 'Tranh khổ lớn kèm đèn hắt tường', cost: 465, comfort: 34, rent: 37, vocab: 2 }
        ),
        makeTierCurve(
          {
            id: 'balcony_plant',
            name: 'Cây xanh trang trí',
            zoneId: 'loft_living',
            essential: false,
            icon: '🌿',
            anchor: { x: 0.25, y: 0.88 },
          },
          { name: 'Chậu cây Monstera trẻ trung', cost: 125, comfort: 12, rent: 12, vocab: 1 },
          { name: 'Kệ cây xanh lọc không khí', cost: 270, comfort: 23, rent: 24, vocab: 2 },
          { name: 'Góc vườn trong nhà phong cách Loft', cost: 490, comfort: 37, rent: 40, vocab: 3 }
        ),
      ],
    },

    // ------------------------------------------------------------------------
    // LOẠI 5: CĂN HỘ SANG TRỌNG 4 PHÒNG (RITZY RESIDENCE)
    // ------------------------------------------------------------------------
    ritzy_luxury: {
      type: 'ritzy_luxury',
      label: 'Căn hộ sang trọng 4 phòng (Ritzy Residence)',
      shortLabel: 'Ritzy Luxury',
      maxTenants: 2,
      coupleBonusRate: 0.24,
      baseRentPerHour: 78,
      baseComfort: 24,
      requiredEssentialSlots: ['king_bed', 'bathtub_wc'],
      zones: [
        {
          id: 'master_bedroom',
          name: 'Phòng ngủ master',
          areaRatio: 0.28,
          floorTint: '#FAF1EC',
        },
        {
          id: 'living_room',
          name: 'Phòng khách',
          areaRatio: 0.30,
          floorTint: '#FBF7EE',
        },
        {
          id: 'kitchen_dining',
          name: 'Khu bếp & bàn ăn',
          areaRatio: 0.24,
          floorTint: '#F4F6EE',
        },
        {
          id: 'private_bathroom',
          name: 'Nhà vệ sinh riêng',
          areaRatio: 0.18,
          floorTint: '#EEF5F5',
        },
      ],
      fixedSlots: [
        makeTierCurve(
          {
            id: 'king_bed',
            name: 'Giường King-size',
            zoneId: 'master_bedroom',
            essential: true,
            icon: '👑',
            anchor: { x: 0.14, y: 0.62 },
          },
          { name: 'Giường King-size nệm lò xo túi', cost: 260, comfort: 22, rent: 25, vocab: 1 },
          { name: 'Giường King bọc da kem & Đèn ngủ đồng', cost: 540, comfort: 38, rent: 46, vocab: 2 },
          { name: 'Bộ Giường Master Suite chuẩn 5 sao', cost: 960, comfort: 58, rent: 78, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'sofa_tv',
            name: 'Bộ Sofa & TV',
            zoneId: 'living_room',
            essential: false,
            icon: '🛋️',
            anchor: { x: 0.42, y: 0.62 },
          },
          { name: 'Sofa phòng khách & Smart TV 50"', cost: 280, comfort: 21, rent: 24, vocab: 1 },
          { name: 'Bộ Sofa da lộn & TV OLED 65"', cost: 580, comfort: 37, rent: 45, vocab: 2 },
          { name: 'Phòng khách rạp phim gia đình cao cấp', cost: 1020, comfort: 56, rent: 76, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'study_desk',
            name: 'Bàn làm việc Executive',
            zoneId: 'living_room',
            essential: false,
            icon: '💻',
            anchor: { x: 0.54, y: 0.36 },
          },
          { name: 'Bàn làm việc gỗ óc chó', cost: 230, comfort: 18, rent: 21, vocab: 1 },
          { name: 'Bàn doanh nhân & Ghế da cao cấp', cost: 480, comfort: 32, rent: 39, vocab: 2 },
          { name: 'Phòng đọc & Làm việc chuẩn VIP', cost: 860, comfort: 50, rent: 66, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'side_by_side_fridge',
            name: 'Tủ lạnh Side-by-Side',
            zoneId: 'kitchen_dining',
            essential: false,
            icon: '🧊',
            anchor: { x: 0.65, y: 0.45 },
          },
          { name: 'Tủ lạnh Side-by-Side cơ bản', cost: 250, comfort: 18, rent: 22, vocab: 1 },
          { name: 'Tủ lạnh lấy nước ngoài & Đá tự động', cost: 520, comfort: 32, rent: 41, vocab: 2 },
          { name: 'Tủ lạnh Bespoke mặt kính pastel + Tủ rượu', cost: 920, comfort: 50, rent: 70, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'luxury_island',
            name: 'Đảo bếp sang trọng',
            zoneId: 'kitchen_dining',
            essential: false,
            icon: '🍽️',
            anchor: { x: 0.73, y: 0.64 },
          },
          { name: 'Đảo bếp đá trắng & Ghế bar', cost: 270, comfort: 20, rent: 24, vocab: 1 },
          { name: 'Đảo bếp đá Marble & Đèn thả pha lê', cost: 560, comfort: 35, rent: 44, vocab: 2 },
          { name: 'Bếp đảo Chef Châu Âu & Bàn ăn 6 chỗ', cost: 990, comfort: 54, rent: 75, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'bathtub_wc',
            name: 'Bồn tắm & Thiết bị WC',
            zoneId: 'private_bathroom',
            essential: true,
            icon: '🛁',
            anchor: { x: 0.89, y: 0.60 },
          },
          { name: 'Vách kính tắm đứng & Thiết bị sứ trắng', cost: 240, comfort: 19, rent: 22, vocab: 1 },
          { name: 'Bồn tắm gỗ Hinoki & Gương LED', cost: 510, comfort: 34, rent: 42, vocab: 2 },
          { name: 'Bồn tắm sục Spa & WC thông minh', cost: 940, comfort: 52, rent: 72, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'central_ac',
            name: 'Điều hòa trung tâm',
            zoneId: 'living_room',
            essential: false,
            icon: '❄️',
            anchor: { x: 0.44, y: 0.14 },
          },
          { name: 'Điều hòa âm trần đa vùng', cost: 290, comfort: 21, rent: 26, vocab: 1 },
          { name: 'Điều hòa trung tâm cảm biến nhiệt', cost: 600, comfort: 36, rent: 48, vocab: 2 },
          { name: 'Hệ thống kiểm soát khí hậu & Khí tươi', cost: 1050, comfort: 55, rent: 80, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'wall_art',
            name: 'Tranh nghệ thuật',
            zoneId: 'master_bedroom',
            essential: false,
            icon: '🖼️',
            anchor: { x: 0.16, y: 0.34 },
          },
          { name: 'Tranh sơn dầu khung vàng', cost: 180, comfort: 14, rent: 17, vocab: 1 },
          { name: 'Bộ tranh sưu tầm Boutique', cost: 390, comfort: 26, rent: 33, vocab: 2 },
          { name: 'Tác phẩm độc bản chiếu đèn phòng trưng bày', cost: 720, comfort: 42, rent: 56, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'balcony_garden',
            name: 'Vườn ban công',
            zoneId: 'master_bedroom',
            essential: false,
            icon: '🌿',
            anchor: { x: 0.05, y: 0.72 },
          },
          { name: 'Ban công lát gỗ & Cây cảnh xanh', cost: 200, comfort: 16, rent: 19, vocab: 1 },
          { name: 'Vườn ban công ghế mây ngắm hoàng hôn', cost: 440, comfort: 30, rent: 36, vocab: 2 },
          { name: 'Sky Garden tiểu cảnh nước & Xích đu', cost: 820, comfort: 48, rent: 64, vocab: 3 }
        ),
      ],
    },

    // ------------------------------------------------------------------------
    // LOẠI 6: CĂN HỘ VIP THÁP CHỌC TRỜI (SKYLINE TOWER — SÂN VƯỜN TRÊN MÁI)
    // ------------------------------------------------------------------------
    skyline_vip: {
      type: 'skyline_vip',
      label: 'Căn hộ VIP Skyline (Skyline Tower)',
      shortLabel: 'Skyline VIP',
      maxTenants: 2,
      coupleBonusRate: 0.28,
      baseRentPerHour: 112,
      baseComfort: 32,
      requiredEssentialSlots: ['king_bed', 'bathtub_wc'],
      zones: [
        {
          id: 'sky_suite',
          name: 'Phòng ngủ Panorama',
          areaRatio: 0.28,
          floorTint: '#FAF3EC',
        },
        {
          id: 'sky_lounge',
          name: 'Phòng khách Panorama',
          areaRatio: 0.30,
          floorTint: '#FBF8EF',
        },
        {
          id: 'chef_kitchen',
          name: 'Bếp Chef & Quầy rượu',
          areaRatio: 0.24,
          floorTint: '#F4F7F0',
        },
        {
          id: 'spa_bath',
          name: 'Phòng tắm Spa riêng',
          areaRatio: 0.18,
          floorTint: '#ECF5F7',
        },
      ],
      fixedSlots: [
        makeTierCurve(
          {
            id: 'king_bed',
            name: 'Giường Hoàng Gia VIP',
            zoneId: 'sky_suite',
            essential: true,
            icon: '👑',
            anchor: { x: 0.14, y: 0.62 },
          },
          { name: 'Giường King Panorama bọc nhung', cost: 360, comfort: 28, rent: 35, vocab: 1 },
          { name: 'Giường VIP khung đồng & Nệm cao cấp', cost: 760, comfort: 48, rent: 65, vocab: 2 },
          { name: 'Suite Hoàng Gia Skyline chuẩn 6 sao', cost: 1380, comfort: 74, rent: 112, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'sofa_tv',
            name: 'Sofa Lounge & Rạp phim',
            zoneId: 'sky_lounge',
            essential: false,
            icon: '🛋️',
            anchor: { x: 0.42, y: 0.62 },
          },
          { name: 'Bộ Sofa Ý & Smart TV 65"', cost: 380, comfort: 27, rent: 34, vocab: 1 },
          { name: 'Sofa góc da thật & Âm thanh vòm', cost: 790, comfort: 47, rent: 64, vocab: 2 },
          { name: 'Sky Lounge rạp chiếu phim riêng', cost: 1420, comfort: 72, rent: 108, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'study_desk',
            name: 'Bàn làm việc CEO',
            zoneId: 'sky_lounge',
            essential: false,
            icon: '💻',
            anchor: { x: 0.54, y: 0.36 },
          },
          { name: 'Bàn làm việc kính & Gỗ sồi', cost: 320, comfort: 24, rent: 30, vocab: 1 },
          { name: 'Góc làm việc CEO ngắm thành phố', cost: 680, comfort: 42, rent: 56, vocab: 2 },
          { name: 'Văn phòng riêng thông minh chuẩn VIP', cost: 1220, comfort: 65, rent: 95, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'side_by_side_fridge',
            name: 'Tủ lạnh & Tủ rượu VIP',
            zoneId: 'chef_kitchen',
            essential: false,
            icon: '🧊',
            anchor: { x: 0.65, y: 0.45 },
          },
          { name: 'Tủ lạnh Side-by-Side mặt kính', cost: 340, comfort: 24, rent: 31, vocab: 1 },
          { name: 'Tủ lạnh AI & Tủ ướp vang mini', cost: 720, comfort: 42, rent: 58, vocab: 2 },
          { name: 'Hệ tủ lạnh Bespoke & Hầm vang riêng', cost: 1280, comfort: 64, rent: 98, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'luxury_island',
            name: 'Bếp đảo Đá Cẩm Thạch',
            zoneId: 'chef_kitchen',
            essential: false,
            icon: '🍽️',
            anchor: { x: 0.73, y: 0.64 },
          },
          { name: 'Bếp đảo đá trắng & Quầy bar', cost: 360, comfort: 26, rent: 33, vocab: 1 },
          { name: 'Bếp Chef 4 vùng nấu & Đèn pha lê', cost: 760, comfort: 45, rent: 62, vocab: 2 },
          { name: 'Bếp Hoàng Gia chuẩn Michelin tại gia', cost: 1350, comfort: 68, rent: 105, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'bathtub_wc',
            name: 'Bồn tắm Spa & WC thông minh',
            zoneId: 'spa_bath',
            essential: true,
            icon: '🛁',
            anchor: { x: 0.89, y: 0.60 },
          },
          { name: 'Bồn tắm nằm ngắm phố & Sứ cao cấp', cost: 340, comfort: 25, rent: 31, vocab: 1 },
          { name: 'Bồn tắm sục Jacuzzi & Gương cảm ứng', cost: 720, comfort: 44, rent: 59, vocab: 2 },
          { name: 'Phòng tắm Spa xông hơi chuẩn Resort', cost: 1300, comfort: 67, rent: 102, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'central_ac',
            name: 'Hệ thống khí hậu thông minh',
            zoneId: 'sky_lounge',
            essential: false,
            icon: '❄️',
            anchor: { x: 0.44, y: 0.14 },
          },
          { name: 'Điều hòa trung tâm đa vùng', cost: 380, comfort: 26, rent: 35, vocab: 1 },
          { name: 'Hệ thống lọc khí tươi & Tạo hương', cost: 800, comfort: 46, rent: 66, vocab: 2 },
          { name: 'Khí hậu thông minh AI toàn căn VIP', cost: 1440, comfort: 70, rent: 112, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'wall_art',
            name: 'Tranh sưu tầm VIP',
            zoneId: 'sky_suite',
            essential: false,
            icon: '🖼️',
            anchor: { x: 0.16, y: 0.34 },
          },
          { name: 'Tranh nghệ thuật đương đại', cost: 240, comfort: 18, rent: 23, vocab: 1 },
          { name: 'Bộ tác phẩm khung mạ vàng', cost: 520, comfort: 34, rent: 45, vocab: 2 },
          { name: 'Phòng tranh tư nhân có đèn chiếu điểm', cost: 960, comfort: 54, rent: 78, vocab: 3 }
        ),
        makeTierCurve(
          {
            id: 'balcony_garden',
            name: 'Vườn treo & Cây xanh',
            zoneId: 'sky_suite',
            essential: false,
            icon: '🌿',
            anchor: { x: 0.05, y: 0.72 },
          },
          { name: 'Vườn cây ban công & Đèn lồng ấm', cost: 270, comfort: 20, rent: 26, vocab: 1 },
          { name: 'Vườn treo Bonsai & Bàn trà ngắm sao', cost: 590, comfort: 38, rent: 50, vocab: 2 },
          { name: 'Tiểu cảnh Sky Garden thác nước mini', cost: 1080, comfort: 60, rent: 88, vocab: 3 }
        ),
      ],
    },
  };

  // ==========================================================================
  // 3. CẤU HÌNH 6 TÒA CHUNG CƯ CAO TẦNG QUY HOẠCH THOÁNG RỘNG DỌC ĐẠI LỘ MỚI
  //    Tọa độ đồng bộ chuẩn Isometric 2.5D (tileW=92, tileH=46, gx=25..95)
  //    Giãn cách 11.2 -> 12.6 ô giữa các tòa để có sân riêng, hàng rào cây,
  //    lối đi lát đá và bảng tên hoàn toàn không bao giờ đè lên tòa bên cạnh.
  // ==========================================================================
  const BUILDING_BLUEPRINTS = [
    // (1) Nắng Mai Mini (3 tầng — căn hộ đơn)
    {
      id: 'mini_nang_mai',
      name: 'Chung Cư Mini Nắng Mai',
      shortName: 'Nắng Mai Mini',
      tier: 1,
      style: 'cozy_mini_studio',
      hasRooftopGarden: false,
      palette: {
        facade: '#FCEFD8',
        roof: '#E8A598',
        trim: '#523B31',
        accent: '#A8C69F',
      },
      unitType: 'single_studio',
      defaultUnlocked: true,
      unlockCost: 0,
      unlockRequirements: {
        cityLevel: 1,
        starLevel: 1,
        masteredVocab: 0,
      },
      baseTotalFloors: 3, // T0 Sảnh trệt + T1, T2
      maxTotalFloors: 3,
      expandableFloors: [],
      floorLayout: [
        { floor: 1, label: 'T1', units: 2 },
        { floor: 2, label: 'T2', units: 2 },
      ],
      plot: {
        plotId: 'street_east_plot_1',
        district: 'Đại Lộ Nắng Mai — Lô 01',
        streetSide: 'north_curb',
        isoPos: { gx: 28.0, gy: 3.75 },
        plaza: { gx: 25.4, gy: 1.55, w: 5.2, d: 4.82 },
        footprintIso: { gx: 26.75, gy: 2.70, w: 2.55, d: 2.05 },
        worldPos: { x: 1116, y: 730 },
        footprint: { width: 212, depth: 140 },
      },
      lobbyDefaults: {
        floorCode: 'T0',
        name: 'Sảnh Trệt Nắng Mai',
        level: 1,
        maxLevel: 3,
        sidewalkConnection: {
          connected: true,
          sidewalkNodeId: 'sidewalk_east_01',
          entrancePos: { x: 998, y: 790 },
          pedestrianAccess: 'direct_curb',
        },
        features: ['Quầy lễ tân mini', 'Hộp thư pastel', 'Cầu thang gỗ ấm'],
        levelConfigs: [
          null,
          { level: 1, name: 'Sảnh gỗ ấm áp', cost: 0, rentBonusRate: 0.03, happinessBonus: 2 },
          { level: 2, name: 'Sảnh có ghế chờ & tủ gửi đồ', cost: 240, rentBonusRate: 0.07, happinessBonus: 5 },
          { level: 3, name: 'Sảnh boutique có quán trà nhỏ', cost: 520, rentBonusRate: 0.12, happinessBonus: 9 },
        ],
      },
    },

    // (2) Hoa Giấy Couple (4 tầng — căn hộ đôi)
    {
      id: 'couple_hoa_giay',
      name: 'Couple Apartment Hoa Giấy',
      shortName: 'Hoa Giấy Couple',
      tier: 2,
      style: 'pastel_couple_block',
      hasRooftopGarden: false,
      palette: {
        facade: '#FBE8E7',
        roof: '#D88B9D',
        trim: '#523B31',
        accent: '#9EC5A8',
      },
      unitType: 'couple_apartment',
      defaultUnlocked: false,
      unlockCost: 950,
      unlockRequirements: {
        cityLevel: 2,
        starLevel: 2,
        masteredVocab: 5,
      },
      baseTotalFloors: 4, // T0 Sảnh trệt + T1..T3
      maxTotalFloors: 4,
      expandableFloors: [],
      floorLayout: [
        { floor: 1, label: 'T1', units: 2 },
        { floor: 2, label: 'T2', units: 2 },
        { floor: 3, label: 'T3', units: 2 },
      ],
      plot: {
        plotId: 'street_east_plot_2',
        district: 'Đại Lộ Hoa Giấy — Lô 02',
        streetSide: 'north_curb',
        isoPos: { gx: 39.2, gy: 3.70 },
        plaza: { gx: 36.4, gy: 1.40, w: 5.6, d: 4.97 },
        footprintIso: { gx: 37.80, gy: 2.55, w: 2.80, d: 2.15 },
        worldPos: { x: 1633, y: 987 },
        footprint: { width: 228, depth: 155 },
      },
      lobbyDefaults: {
        floorCode: 'T0',
        name: 'Sảnh Trệt Hoa Giấy',
        level: 1,
        maxLevel: 3,
        sidewalkConnection: {
          connected: true,
          sidewalkNodeId: 'sidewalk_east_02',
          entrancePos: { x: 1512, y: 1047 },
          pedestrianAccess: 'direct_curb',
        },
        features: ['Cổng vòm hoa giấy', 'Thang máy đôi', 'Góc đọc sách chờ xe'],
        levelConfigs: [
          null,
          { level: 1, name: 'Sảnh vòm hoa giấy', cost: 0, rentBonusRate: 0.05, happinessBonus: 3 },
          { level: 2, name: 'Sảnh Lounge đôi & Thang máy nhanh', cost: 480, rentBonusRate: 0.1, happinessBonus: 7 },
          { level: 3, name: 'Sảnh kính vườn hoa & Lễ tân 24/7', cost: 980, rentBonusRate: 0.16, happinessBonus: 12 },
        ],
      },
    },

    // (3) Gió Biển Studio (4 tầng — căn hộ nghệ sĩ/sinh viên)
    {
      id: 'studio_gio_bien',
      name: 'Gió Biển Studio',
      shortName: 'Gió Biển Studio',
      tier: 3,
      style: 'coastal_artist_studio',
      hasRooftopGarden: false,
      palette: {
        facade: '#EAF5F8',
        roof: '#7FB5C7',
        trim: '#523B31',
        accent: '#F2C69B',
      },
      unitType: 'artist_studio',
      defaultUnlocked: false,
      unlockCost: 1450,
      unlockRequirements: {
        cityLevel: 3,
        starLevel: 3,
        masteredVocab: 10,
      },
      baseTotalFloors: 4, // T0 Sảnh trệt + T1..T3
      maxTotalFloors: 4,
      expandableFloors: [],
      floorLayout: [
        { floor: 1, label: 'T1', units: 2 },
        { floor: 2, label: 'T2', units: 2 },
        { floor: 3, label: 'T3', units: 2 },
      ],
      plot: {
        plotId: 'street_avenue_plot_3',
        district: 'Đại Lộ Gió Biển — Lô 03',
        streetSide: 'north_curb',
        isoPos: { gx: 50.6, gy: 3.65 },
        plaza: { gx: 47.8, gy: 1.35, w: 5.6, d: 5.02 },
        footprintIso: { gx: 49.20, gy: 2.50, w: 2.85, d: 2.20 },
        worldPos: { x: 2160, y: 1248 },
        footprint: { width: 232, depth: 155 },
      },
      lobbyDefaults: {
        floorCode: 'T0',
        name: 'Sảnh Nghệ Thuật Gió Biển',
        level: 1,
        maxLevel: 3,
        sidewalkConnection: {
          connected: true,
          sidewalkNodeId: 'sidewalk_avenue_03',
          entrancePos: { x: 2038, y: 1310 },
          pedestrianAccess: 'direct_curb',
        },
        features: ['Góc triển lãm tranh sinh viên', 'Thang máy kính xanh biển', 'Quầy cà phê tự phục vụ'],
        levelConfigs: [
          null,
          { level: 1, name: 'Sảnh gió biển thoáng sáng', cost: 0, rentBonusRate: 0.06, happinessBonus: 4 },
          { level: 2, name: 'Sảnh Gallery & Bảng trưng bày', cost: 600, rentBonusRate: 0.11, happinessBonus: 8 },
          { level: 3, name: 'Sảnh Studio Acoustic & Quầy cà phê', cost: 1200, rentBonusRate: 0.17, happinessBonus: 13 },
        ],
      },
    },

    // (4) Mây Trắng Loft (5 tầng — căn hộ gác lửng trẻ trung)
    {
      id: 'loft_may_trang',
      name: 'Mây Trắng Loft',
      shortName: 'Mây Trắng Loft',
      tier: 4,
      style: 'modern_youth_loft',
      hasRooftopGarden: false,
      palette: {
        facade: '#F8F6F2',
        roof: '#A2B4C8',
        trim: '#523B31',
        accent: '#E8B78E',
      },
      unitType: 'youth_loft',
      defaultUnlocked: false,
      unlockCost: 2100,
      unlockRequirements: {
        cityLevel: 4,
        starLevel: 4,
        masteredVocab: 18,
      },
      baseTotalFloors: 5, // T0 Sảnh trệt + T1..T4
      maxTotalFloors: 5,
      expandableFloors: [],
      floorLayout: [
        { floor: 1, label: 'T1', units: 2 },
        { floor: 2, label: 'T2', units: 2 },
        { floor: 3, label: 'T3', units: 2 },
        { floor: 4, label: 'T4', units: 2, suiteTag: 'Cloud Duplex' },
      ],
      plot: {
        plotId: 'street_avenue_plot_4',
        district: 'Đại Lộ Mây Trắng — Lô 04',
        streetSide: 'north_curb',
        isoPos: { gx: 62.2, gy: 3.55 },
        plaza: { gx: 59.2, gy: 1.20, w: 6.0, d: 5.17 },
        footprintIso: { gx: 60.70, gy: 2.40, w: 3.00, d: 2.25 },
        worldPos: { x: 2698, y: 1512 },
        footprint: { width: 242, depth: 162 },
      },
      lobbyDefaults: {
        floorCode: 'T0',
        name: 'Sảnh Co-Working Mây Trắng',
        level: 1,
        maxLevel: 3,
        sidewalkConnection: {
          connected: true,
          sidewalkNodeId: 'sidewalk_avenue_04',
          entrancePos: { x: 2570, y: 1576 },
          pedestrianAccess: 'direct_boulevard',
        },
        features: ['Cửa kính thông tầng', 'Góc Co-Working sáng tạo', 'Tủ nhận bưu kiện thông minh'],
        levelConfigs: [
          null,
          { level: 1, name: 'Sảnh Loft tối giản sáng sủa', cost: 0, rentBonusRate: 0.07, happinessBonus: 4 },
          { level: 2, name: 'Sảnh Co-Working & Quầy Cold Brew', cost: 760, rentBonusRate: 0.12, happinessBonus: 9 },
          { level: 3, name: 'Sảnh kính Mây Trắng & Phòng họp mini', cost: 1520, rentBonusRate: 0.19, happinessBonus: 14 },
        ],
      },
    },

    // (5) Ritzy Residence (5 tầng — căn hộ sang trọng 4 phòng, giữ nguyên ID cũ)
    {
      id: 'ritzy_beverly',
      name: 'Ritzy Residence',
      shortName: 'Ritzy Residence',
      tier: 5,
      style: 'luxury_ritzy_tower',
      hasRooftopGarden: false,
      palette: {
        facade: '#F7F1E5',
        roof: '#7E9BB5',
        trim: '#523B31',
        accent: '#E4BD79',
      },
      unitType: 'ritzy_luxury',
      defaultUnlocked: false,
      unlockCost: 3200,
      unlockRequirements: {
        cityLevel: 5,
        starLevel: 5,
        masteredVocab: 28,
      },
      baseTotalFloors: 5, // T0 + T1..T4, hỗ trợ mở rộng lên T5, T6
      maxTotalFloors: 7,
      floorLayout: [
        { floor: 1, label: 'T1', units: 2 },
        { floor: 2, label: 'T2', units: 2 },
        { floor: 3, label: 'T3', units: 2 },
        { floor: 4, label: 'T4', units: 1, suiteTag: 'Sky Suite' },
      ],
      expandableFloors: [
        {
          floor: 5,
          label: 'T5',
          totalFloorsAfter: 6,
          units: 1,
          suiteTag: 'Ritzy Executive Floor',
          buildCost: 2200,
          vocabChallengeCount: 2,
          minComfortBuilding: 320,
        },
        {
          floor: 6,
          label: 'T6',
          totalFloorsAfter: 7,
          units: 1,
          suiteTag: 'Ritzy Crown Penthouse',
          buildCost: 3600,
          vocabChallengeCount: 3,
          minComfortBuilding: 520,
        },
      ],
      plot: {
        plotId: 'street_grand_avenue_5',
        district: 'Đại Lộ Beverly — Lô 05',
        streetSide: 'north_curb',
        isoPos: { gx: 74.2, gy: 3.45 },
        plaza: { gx: 71.0, gy: 1.05, w: 6.4, d: 5.32 },
        footprintIso: { gx: 72.55, gy: 2.25, w: 3.25, d: 2.38 },
        worldPos: { x: 3255, y: 1786 },
        footprint: { width: 259, depth: 172 },
      },
      lobbyDefaults: {
        floorCode: 'T0',
        name: 'Đại Sảnh Ritzy Residence',
        level: 1,
        maxLevel: 3,
        sidewalkConnection: {
          connected: true,
          sidewalkNodeId: 'sidewalk_grand_05',
          entrancePos: { x: 3121, y: 1851 },
          pedestrianAccess: 'direct_boulevard',
        },
        features: ['Cửa xoay kính vàng', 'Lễ tân Concierge', 'Thang máy riêng lên tầng'],
        levelConfigs: [
          null,
          { level: 1, name: 'Đại sảnh đá cẩm thạch kem', cost: 0, rentBonusRate: 0.08, happinessBonus: 5 },
          { level: 2, name: 'Sảnh Concierge & Đài phun nước nhỏ', cost: 920, rentBonusRate: 0.14, happinessBonus: 10 },
          { level: 3, name: 'Đại sảnh Hoàng Gia Ritzy 5 sao', cost: 1850, rentBonusRate: 0.22, happinessBonus: 16 },
        ],
      },
    },

    // (6) Skyline Tower (6 tầng — tòa tháp VIP có sân vườn trên mái)
    {
      id: 'skyline_tower',
      name: 'Skyline Tower',
      shortName: 'Skyline Tower',
      tier: 6,
      style: 'skyline_vip_tower',
      hasRooftopGarden: true,
      rooftopFeatures: ['Sân vườn Sky Garden trên mái', 'Khu trà chiều ngắm sao', 'Bể sục thư giãn ngoài trời'],
      palette: {
        facade: '#F5F0E6',
        roof: '#6E8FA8',
        trim: '#523B31',
        accent: '#E6C073',
      },
      unitType: 'skyline_vip',
      defaultUnlocked: false,
      unlockCost: 5200,
      unlockRequirements: {
        cityLevel: 6,
        starLevel: 6,
        masteredVocab: 45,
      },
      baseTotalFloors: 6, // T0 Sảnh VIP + T1..T5 + Sân vườn trên mái
      maxTotalFloors: 7,
      floorLayout: [
        { floor: 1, label: 'T1', units: 2 },
        { floor: 2, label: 'T2', units: 2 },
        { floor: 3, label: 'T3', units: 2 },
        { floor: 4, label: 'T4', units: 2 },
        { floor: 5, label: 'T5', units: 1, suiteTag: 'Skyline Garden Penthouse' },
      ],
      expandableFloors: [
        {
          floor: 6,
          label: 'T6',
          totalFloorsAfter: 7,
          units: 1,
          suiteTag: 'Crown Rooftop Villa',
          buildCost: 4800,
          vocabChallengeCount: 3,
          minComfortBuilding: 640,
        },
      ],
      plot: {
        plotId: 'street_skyline_avenue_6',
        district: 'Đại Lộ Skyline — Lô 06 (Sân Vườn Trên Mái)',
        streetSide: 'north_curb',
        isoPos: { gx: 86.8, gy: 3.35 },
        plaza: { gx: 83.4, gy: 0.90, w: 6.8, d: 5.47 },
        footprintIso: { gx: 85.05, gy: 2.10, w: 3.45, d: 2.48 },
        worldPos: { x: 3839, y: 2073 },
        footprint: { width: 273, depth: 180 },
      },
      lobbyDefaults: {
        floorCode: 'T0',
        name: 'Đại Sảnh VIP Skyline Tower',
        level: 1,
        maxLevel: 3,
        sidewalkConnection: {
          connected: true,
          sidewalkNodeId: 'sidewalk_skyline_06',
          entrancePos: { x: 3701, y: 2141 },
          pedestrianAccess: 'direct_boulevard',
        },
        features: ['Thảm đỏ đón khách VIP', 'Thang máy Panorama lên vườn mái', 'Quản gia 24/7'],
        levelConfigs: [
          null,
          { level: 1, name: 'Đại sảnh Panorama ánh vàng', cost: 0, rentBonusRate: 0.1, happinessBonus: 6 },
          { level: 2, name: 'Sảnh VIP Lounge & Vườn tiểu cảnh', cost: 1350, rentBonusRate: 0.17, happinessBonus: 12 },
          { level: 3, name: 'Đại sảnh Hoàng Kim kết nối Sky Garden', cost: 2650, rentBonusRate: 0.26, happinessBonus: 18 },
        ],
      },
    },
  ];

  // ==========================================================================
  // 4. HỆ THỐNG TIỆN ÍCH CÔNG CỘNG GẦN CHÂN TÒA NHÀ & BUFF CỘNG HƯỞNG
  //    Phân bổ đều dọc vỉa hè phía Nam đại lộ mở rộng (gx: 33.6, 56.4, 80.4)
  // ==========================================================================
  const PUBLIC_AMENITY_CATALOG = {
    restaurant: {
      id: 'restaurant',
      name: 'Quán ăn',
      aliases: ['restaurant', 'diner', 'quan_an', 'quanan', 'food', 'bistro', 'eatery'],
      icon: '🍜',
      synergyRadius: 3150,
      isoPos: { gx: 33.6, gy: 11.4 },
      defaultWorldPos: { x: 1021, y: 1035 },
      defaultUnlocked: true,
      defaultLevel: 1,
      effectsByLevel: [
        null,
        { rentRate: 0.08, happinessBonus: 4, comfortBonus: 4, recruitmentBonus: 0.05 },
        { rentRate: 0.13, happinessBonus: 7, comfortBonus: 8, recruitmentBonus: 0.1 },
        { rentRate: 0.18, happinessBonus: 11, comfortBonus: 12, recruitmentBonus: 0.15 },
      ],
      desc: 'Cư dân ăn uống tiện lợi ngay dưới sảnh trệt, tăng tiền thuê & độ hài lòng.',
    },
    supermarket: {
      id: 'supermarket',
      name: 'Siêu thị',
      aliases: ['supermarket', 'mart', 'sieu_thi', 'sieuthi', 'market', 'grocery', 'minimart', 'shop'],
      icon: '🛒',
      synergyRadius: 3150,
      isoPos: { gx: 56.4, gy: 11.4 },
      defaultWorldPos: { x: 2070, y: 1559 },
      defaultUnlocked: true,
      defaultLevel: 1,
      effectsByLevel: [
        null,
        { rentRate: 0.1, happinessBonus: 5, comfortBonus: 6, recruitmentBonus: 0.12 },
        { rentRate: 0.16, happinessBonus: 8, comfortBonus: 11, recruitmentBonus: 0.2 },
        { rentRate: 0.22, happinessBonus: 12, comfortBonus: 16, recruitmentBonus: 0.28 },
      ],
      desc: 'Mua sắm nhu yếu phẩm ngay vỉa hè, tăng mạnh sức hút tuyển cư dân & tiền thuê.',
    },
    gym: {
      id: 'gym',
      name: 'Phòng Gym',
      aliases: ['gym', 'fitness', 'phong_gym', 'phonggym', 'sport'],
      icon: '🏋️',
      synergyRadius: 3150,
      isoPos: { gx: 80.4, gy: 11.4 },
      defaultWorldPos: { x: 3174, y: 2111 },
      defaultUnlocked: true,
      defaultLevel: 1,
      effectsByLevel: [
        null,
        { rentRate: 0.09, happinessBonus: 4, comfortBonus: 10, recruitmentBonus: 0.08 },
        { rentRate: 0.14, happinessBonus: 7, comfortBonus: 16, recruitmentBonus: 0.14 },
        { rentRate: 0.2, happinessBonus: 11, comfortBonus: 24, recruitmentBonus: 0.22 },
      ],
      desc: 'Tăng điểm tiện nghi cộng hưởng, hỗ trợ mở khóa nhanh cư dân hạng B & A.',
    },
  };

  const TRIPLE_AMENITY_COMBO = {
    id: 'livable_avenue',
    name: 'Cộng hưởng Khu Phố Đáng Sống',
    requiredAmenities: ['restaurant', 'supermarket', 'gym'],
    extraRentRate: 0.1,
    extraHappiness: 8,
    extraComfort: 10,
  };

  // ==========================================================================
  // 5. SỰ KIỆN NỘI BỘ & TIỆN ÍCH CHUNG
  // ==========================================================================
  const listeners = new Map();

  function emit(eventName, payload) {
    listeners.get(eventName)?.forEach((fn) => {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[HighriseCore] Lỗi listener "${eventName}":`, err);
      }
    });
    if (global.CozyBridge && typeof global.CozyBridge.emit === 'function') {
      global.CozyBridge.emit(`highrise:${eventName}`, payload);
    }
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      global.dispatchEvent(new CustomEvent(`highrise:${eventName}`, { detail: payload }));
    }
  }

  function on(eventName, fn) {
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(fn);
    return () => listeners.get(eventName)?.delete(fn);
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function calcDistance(a, b) {
    if (!a || !b) return Infinity;
    const dx = (Number(a.x) || 0) - (Number(b.x) || 0);
    const dy = (Number(a.y) || 0) - (Number(b.y) || 0);
    return Math.hypot(dx, dy);
  }

  function getMasteredVocabCount() {
    if (global.SRS && typeof global.SRS.getAllWords === 'function') {
      const words = global.SRS.getAllWords();
      return words.filter((w) => (w.reps || 0) >= 2 || (w.interval || 0) >= 2).length;
    }
    return 0;
  }

  function getCityLevel() {
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      const st = global.CozyBridge.getState();
      return Number(st?.starLevel || st?.stars || st?.buildingLevel) || 1;
    }
    if (global.TownEngine) {
      if (Number.isFinite(global.TownEngine.starLevel)) return global.TownEngine.starLevel;
      if (Number.isFinite(global.TownEngine.cityLevel)) return global.TownEngine.cityLevel;
    }
    return 1;
  }

  function getPlayerCoins() {
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      return Number(global.CozyBridge.getState().coins) || 0;
    }
    return state.fallbackCoins || 0;
  }

  function spendPlayerCoins(amount, reason) {
    const cost = Math.max(0, Math.round(Number(amount) || 0));
    if (cost === 0) return true;
    const current = getPlayerCoins();
    if (current < cost) return false;
    if (global.CozyBridge && typeof global.CozyBridge.addCoins === 'function') {
      global.CozyBridge.addCoins(-cost, reason);
    } else {
      state.fallbackCoins = Math.max(0, current - cost);
    }
    return true;
  }

  function rewardPlayerCoins(amount, reason) {
    const gain = Math.max(0, Math.round(Number(amount) || 0));
    if (gain === 0) return;
    if (global.CozyBridge && typeof global.CozyBridge.addCoins === 'function') {
      global.CozyBridge.addCoins(gain, reason);
    } else {
      state.fallbackCoins = (state.fallbackCoins || 0) + gain;
    }
  }

  function toast(msg, tone = '') {
    if (global.CozyBridge && typeof global.CozyBridge.toast === 'function') {
      global.CozyBridge.toast(msg, tone);
    }
  }

  // ==========================================================================
  // 6. KHỞI TẠO & LƯU TRỮ TRẠNG THÁI (localStorage: cozy_highrise_v1)
  //    Phòng mới mở PHẢI TRỐNG hoàn toàn (mọi món nội thất đều bắt đầu Lv.0)
  // ==========================================================================
  function createUnitState(buildingBp, floorNum, indexOnFloor, opts = {}) {
    const unitBp = UNIT_BLUEPRINTS[buildingBp.unitType];
    const roomCode = `P.${floorNum}0${indexOnFloor + 1}`;
    const unitId = `${buildingBp.id}_f${floorNum}_u${indexOnFloor + 1}`;

    const furniture = {};
    unitBp.fixedSlots.forEach((slot) => {
      // Mọi phòng mới đều khởi đầu trống Lv.0 — người chơi tự học từ vựng sắm dần
      furniture[slot.id] = 0;
    });

    return {
      id: unitId,
      roomCode,
      floor: floorNum,
      indexOnFloor,
      unitType: buildingBp.unitType,
      suiteTag: opts.suiteTag || '',
      unlocked: opts.unlocked !== undefined ? opts.unlocked : true,
      furniture, // { [slotId]: 0..3 }
      tenants: [], // [{ id, name, rank, job, avatarKey, movedInAt, happiness }]
      pendingCoins: 0,
      lastAccruedAt: Date.now(),
    };
  }

  function createBuildingState(bp) {
    const units = [];
    bp.floorLayout.forEach((fl) => {
      for (let i = 0; i < fl.units; i += 1) {
        units.push(
          createUnitState(bp, fl.floor, i, {
            suiteTag: fl.suiteTag || '',
            unlocked: true,
          })
        );
      }
    });

    return {
      id: bp.id,
      unlocked: Boolean(bp.defaultUnlocked),
      unlockedAt: bp.defaultUnlocked ? Date.now() : null,
      currentTotalFloors: bp.baseTotalFloors, // Gồm cả T0 sảnh trệt
      lobby: {
        floorCode: bp.lobbyDefaults.floorCode,
        name: bp.lobbyDefaults.name,
        level: bp.lobbyDefaults.level,
        sidewalkConnection: deepClone(bp.lobbyDefaults.sidewalkConnection),
      },
      units,
    };
  }

  function createDefaultAmenitiesState() {
    const out = {};
    Object.values(PUBLIC_AMENITY_CATALOG).forEach((item) => {
      out[item.id] = {
        id: item.id,
        name: item.name,
        unlocked: item.defaultUnlocked,
        level: item.defaultLevel,
        worldPos: { ...item.defaultWorldPos },
        source: 'default_street_plan',
      };
    });
    return out;
  }

  function createInitialState() {
    const buildings = {};
    BUILDING_BLUEPRINTS.forEach((bp) => {
      buildings[bp.id] = createBuildingState(bp);
    });

    return {
      schemaVersion: SCHEMA_VERSION,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      fallbackCoins: 250,
      amenities: createDefaultAmenitiesState(),
      buildings,
      stats: {
        totalRentCollected: 0,
        totalUpgradesDone: 0,
        totalFloorsExpanded: 0,
      },
    };
  }

  function sanitizeLoadedState(raw) {
    const base = createInitialState();
    if (!raw || typeof raw !== 'object') return base;

    const prevSchemaVersion = Number(raw.schemaVersion) || 1;
    const needsLayoutMigration = prevSchemaVersion < SCHEMA_VERSION;

    base.createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : base.createdAt;
    base.updatedAt = Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now();
    base.fallbackCoins = Number.isFinite(raw.fallbackCoins) ? raw.fallbackCoins : base.fallbackCoins;

    if (raw.stats && typeof raw.stats === 'object') {
      base.stats = {
        totalRentCollected: Number(raw.stats.totalRentCollected) || 0,
        totalUpgradesDone: Number(raw.stats.totalUpgradesDone) || 0,
        totalFloorsExpanded: Number(raw.stats.totalFloorsExpanded) || 0,
      };
    }

    if (raw.amenities && typeof raw.amenities === 'object') {
      Object.keys(base.amenities).forEach((aid) => {
        const saved = raw.amenities[aid];
        if (!saved) return;
        const keepSavedPos =
          !needsLayoutMigration &&
          saved.source !== 'default_street_plan' &&
          saved.worldPos &&
          Number.isFinite(saved.worldPos.x) &&
          Number.isFinite(saved.worldPos.y);

        base.amenities[aid] = {
          ...base.amenities[aid],
          unlocked: Boolean(saved.unlocked),
          level: clamp(Number(saved.level) || 1, 1, 3),
          worldPos: keepSavedPos
            ? { x: saved.worldPos.x, y: saved.worldPos.y }
            : base.amenities[aid].worldPos,
          source: keepSavedPos ? saved.source : 'default_street_plan',
        };
      });
    }

    BUILDING_BLUEPRINTS.forEach((bp) => {
      const savedB = raw.buildings?.[bp.id];
      if (!savedB) return;

      const targetB = base.buildings[bp.id];
      targetB.unlocked = Boolean(savedB.unlocked);
      targetB.unlockedAt = savedB.unlockedAt || targetB.unlockedAt;
      targetB.currentTotalFloors = clamp(
        Number(savedB.currentTotalFloors) || bp.baseTotalFloors,
        bp.baseTotalFloors,
        bp.maxTotalFloors
      );

      if (savedB.lobby && typeof savedB.lobby === 'object') {
        targetB.lobby.level = clamp(
          Number(savedB.lobby.level) || 1,
          1,
          bp.lobbyDefaults.maxLevel
        );
        if (savedB.lobby.sidewalkConnection) {
          targetB.lobby.sidewalkConnection = {
            ...targetB.lobby.sidewalkConnection,
            ...savedB.lobby.sidewalkConnection,
            // Tự động đồng bộ lại tọa độ cửa sảnh theo quy hoạch đại lộ mới
            ...(needsLayoutMigration
              ? { entrancePos: { ...bp.lobbyDefaults.sidewalkConnection.entrancePos } }
              : {}),
          };
        }
      }

      // Xây lại danh sách căn hộ gồm cả các tầng đã mở rộng (nếu có)
      const expectedUnits = [...targetB.units];
      (bp.expandableFloors || []).forEach((ef) => {
        if (targetB.currentTotalFloors >= ef.totalFloorsAfter) {
          for (let i = 0; i < ef.units; i += 1) {
            expectedUnits.push(
              createUnitState(bp, ef.floor, i, {
                suiteTag: ef.suiteTag || '',
                unlocked: true,
              })
            );
          }
        }
      });

      const savedUnitsMap = new Map(
        Array.isArray(savedB.units) ? savedB.units.map((u) => [u.id, u]) : []
      );
      const unitBp = UNIT_BLUEPRINTS[bp.unitType];

      targetB.units = expectedUnits.map((unit) => {
        const su = savedUnitsMap.get(unit.id);
        if (!su) return unit;

        const cleanFurniture = {};
        unitBp.fixedSlots.forEach((slot) => {
          const lv = Number(su.furniture?.[slot.id]);
          cleanFurniture[slot.id] = Number.isFinite(lv) ? clamp(Math.floor(lv), 0, slot.maxLevel) : 0;
        });

        const cleanTenants = Array.isArray(su.tenants)
          ? su.tenants.slice(0, unitBp.maxTenants).map((t) => ({
              id: String(t.id || `res_${Math.random().toString(36).slice(2, 8)}`),
              name: String(t.name || 'Cư dân'),
              rank: RANK_ORDER.includes(t.rank) ? t.rank : 'D',
              job: String(t.job || 'Cư dân tự do'),
              avatarKey: t.avatarKey || null,
              movedInAt: Number(t.movedInAt) || Date.now(),
              happiness: clamp(Number(t.happiness) || 85, 0, 100),
            }))
          : [];

        return {
          ...unit,
          unlocked: su.unlocked !== undefined ? Boolean(su.unlocked) : true,
          furniture: cleanFurniture,
          tenants: cleanTenants,
          pendingCoins: Math.max(0, Number(su.pendingCoins) || 0),
          lastAccruedAt: Number(su.lastAccruedAt) || Date.now(),
        };
      });
    });

    return base;
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const init = createInitialState();
        saveState(init);
        return init;
      }
      const parsed = JSON.parse(raw);
      const clean = sanitizeLoadedState(parsed);
      if ((Number(parsed?.schemaVersion) || 1) < SCHEMA_VERSION) {
        saveState(clean);
      }
      return clean;
    } catch (err) {
      console.warn('[HighriseCore] Không đọc được dữ liệu cũ, khởi tạo mới:', err);
      const init = createInitialState();
      saveState(init);
      return init;
    }
  }

  function saveState(target = state) {
    try {
      target.updatedAt = Date.now();
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(target));
      return true;
    } catch (err) {
      console.warn('[HighriseCore] Không thể lưu localStorage:', err);
      return false;
    }
  }

  let state = loadState();

  // ==========================================================================
  // 7. ĐỒNG BỘ TỰ ĐỘNG TIỆN ÍCH CÔNG CỘNG (QUÁN ĂN, SIÊU THỊ, PHÒNG GYM)
  // ==========================================================================
  function matchAmenityKey(rawKeyOrName) {
    const text = String(rawKeyOrName || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '_');

    for (const [id, def] of Object.entries(PUBLIC_AMENITY_CATALOG)) {
      if (id === text || def.aliases.some((alias) => text.includes(alias))) {
        return id;
      }
    }
    return null;
  }

  function syncNearbyAmenities(externalList = null) {
    let changed = false;
    const candidates = [];

    if (Array.isArray(externalList)) {
      candidates.push(...externalList);
    }

    const engine = global.TownEngine;
    if (engine && typeof engine === 'object') {
      const pools = [
        engine.publicBuildings,
        engine.utilities,
        engine.amenities,
        engine.facilities,
        engine.state?.publicBuildings,
        engine.state?.utilities,
      ];
      pools.forEach((pool) => {
        if (Array.isArray(pool)) {
          candidates.push(...pool);
        } else if (pool && typeof pool === 'object') {
          Object.entries(pool).forEach(([k, v]) => {
            if (v && typeof v === 'object') candidates.push({ key: k, ...v });
          });
        }
      });
    }

    candidates.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const aid = matchAmenityKey(item.id || item.key || item.type || item.name || item.label);
      if (!aid || !state.amenities[aid]) return;

      const current = state.amenities[aid];
      const nextUnlocked =
        item.unlocked !== undefined
          ? Boolean(item.unlocked)
          : item.built !== undefined
            ? Boolean(item.built)
            : (Number(item.level) || 0) > 0
              ? true
              : current.unlocked;

      const nextLevel = clamp(Number(item.level) || current.level || 1, 1, 3);
      const nextPos =
        Number.isFinite(item.x) && Number.isFinite(item.y)
          ? { x: item.x, y: item.y }
          : item.worldPos && Number.isFinite(item.worldPos.x) && Number.isFinite(item.worldPos.y)
            ? { x: item.worldPos.x, y: item.worldPos.y }
            : current.worldPos;

      if (
        current.unlocked !== nextUnlocked ||
        current.level !== nextLevel ||
        current.worldPos.x !== nextPos.x ||
        current.worldPos.y !== nextPos.y
      ) {
        state.amenities[aid] = {
          ...current,
          unlocked: nextUnlocked,
          level: nextLevel,
          worldPos: nextPos,
          source: externalList ? 'manual_sync' : 'town_engine',
        };
        changed = true;
      }
    });

    if (changed) {
      saveState();
      emit('amenitiesSynced', { amenities: deepClone(state.amenities) });
    }
    return deepClone(state.amenities);
  }

  function configureAmenity(amenityId, patch = {}) {
    if (!state.amenities[amenityId]) return null;
    const prev = state.amenities[amenityId];
    state.amenities[amenityId] = {
      ...prev,
      unlocked: patch.unlocked !== undefined ? Boolean(patch.unlocked) : prev.unlocked,
      level: patch.level !== undefined ? clamp(Number(patch.level) || 1, 1, 3) : prev.level,
      worldPos:
        patch.worldPos && Number.isFinite(patch.worldPos.x) && Number.isFinite(patch.worldPos.y)
          ? { x: patch.worldPos.x, y: patch.worldPos.y }
          : prev.worldPos,
      source: 'custom_override',
    };
    saveState();
    emit('amenitiesSynced', { amenities: deepClone(state.amenities) });
    return deepClone(state.amenities[amenityId]);
  }

  function getBuildingLobbySynergy(buildingId) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return null;

    const lobbyCfg = bp.lobbyDefaults.levelConfigs[bState.lobby.level] || bp.lobbyDefaults.levelConfigs[1];
    const entrancePos = bState.lobby.sidewalkConnection?.entrancePos || bp.plot.worldPos;
    const isSidewalkConnected = Boolean(bState.lobby.sidewalkConnection?.connected);

    const activeAmenities = [];
    const outOfRangeAmenities = [];

    let amenityRentRate = 0;
    let amenityHappiness = 0;
    let amenityComfort = 0;
    let recruitmentBonus = 0;

    Object.values(PUBLIC_AMENITY_CATALOG).forEach((cat) => {
      const runtime = state.amenities[cat.id];
      const dist = Math.round(calcDistance(entrancePos, runtime.worldPos));
      const inRange = isSidewalkConnected && dist <= cat.synergyRadius;
      const eff = cat.effectsByLevel[clamp(runtime.level, 1, 3)] || cat.effectsByLevel[1];

      const info = {
        id: cat.id,
        name: cat.name,
        icon: cat.icon,
        level: runtime.level,
        unlocked: runtime.unlocked,
        distance: dist,
        synergyRadius: cat.synergyRadius,
        inRange,
        active: Boolean(runtime.unlocked && inRange),
        effect: eff,
        desc: cat.desc,
      };

      if (info.active) {
        activeAmenities.push(info);
        amenityRentRate += eff.rentRate;
        amenityHappiness += eff.happinessBonus;
        amenityComfort += eff.comfortBonus;
        recruitmentBonus += eff.recruitmentBonus;
      } else {
        outOfRangeAmenities.push(info);
      }
    });

    const activeIds = new Set(activeAmenities.map((a) => a.id));
    const hasTripleCombo = TRIPLE_AMENITY_COMBO.requiredAmenities.every((id) => activeIds.has(id));

    if (hasTripleCombo) {
      amenityRentRate += TRIPLE_AMENITY_COMBO.extraRentRate;
      amenityHappiness += TRIPLE_AMENITY_COMBO.extraHappiness;
      amenityComfort += TRIPLE_AMENITY_COMBO.extraComfort;
    }

    const totalRentBonusRate = Number((lobbyCfg.rentBonusRate + amenityRentRate).toFixed(4));
    const totalHappinessBonus = lobbyCfg.happinessBonus + amenityHappiness;
    const totalComfortBonus = amenityComfort;

    return {
      buildingId,
      floorCode: 'T0',
      lobbyName: bState.lobby.name,
      lobbyLevel: bState.lobby.level,
      lobbyMaxLevel: bp.lobbyDefaults.maxLevel,
      lobbyTierName: lobbyCfg.name,
      sidewalkConnected: isSidewalkConnected,
      sidewalkConnection: deepClone(bState.lobby.sidewalkConnection),
      lobbyRentBonusRate: lobbyCfg.rentBonusRate,
      lobbyHappinessBonus: lobbyCfg.happinessBonus,
      activeAmenities,
      outOfRangeAmenities,
      hasTripleCombo,
      comboInfo: hasTripleCombo ? { ...TRIPLE_AMENITY_COMBO } : null,
      totalRentBonusRate,
      totalRentMultiplier: Number((1 + totalRentBonusRate).toFixed(4)),
      totalHappinessBonus,
      totalComfortBonus,
      recruitmentBonus: Number(recruitmentBonus.toFixed(3)),
    };
  }

  // ==========================================================================
  // 8. TÍNH TOÁN ĐIỂM TIỆN NGHI, TIỀN THUÊ/GIỜ & ĐIỀU KIỆN TUYỂN HẠNG D/C/B/A
  // ==========================================================================
  function getBuildingBlueprint(buildingId) {
    return BUILDING_BLUEPRINTS.find((b) => b.id === buildingId) || null;
  }

  function findUnitRef(buildingId, unitId) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return null;
    const unit = bState.units.find((u) => u.id === unitId || u.roomCode === unitId);
    if (!unit) return null;
    const unitBp = UNIT_BLUEPRINTS[unit.unitType];
    return { bp, bState, unit, unitBp };
  }

  function evaluateUnitMetrics(buildingId, unitId) {
    const ref = findUnitRef(buildingId, unitId);
    if (!ref) return null;
    const { bp, bState, unit, unitBp } = ref;
    const synergy = getBuildingLobbySynergy(buildingId);

    let furnitureComfort = 0;
    let furnitureRentPerHour = 0;
    let installedCount = 0;
    let maxedCount = 0;
    let totalLevelPoints = 0;
    const maxLevelPoints = unitBp.fixedSlots.length * 3;

    const slotDetails = unitBp.fixedSlots.map((slot) => {
      const lv = clamp(Number(unit.furniture[slot.id]) || 0, 0, slot.maxLevel);
      const cur = slot.levels[lv];
      const next = lv < slot.maxLevel ? slot.levels[lv + 1] : null;

      furnitureComfort += cur.comfort;
      furnitureRentPerHour += cur.rentPerHour;
      totalLevelPoints += lv;
      if (lv >= 1) installedCount += 1;
      if (lv >= slot.maxLevel) maxedCount += 1;

      return {
        id: slot.id,
        name: slot.name,
        zoneId: slot.zoneId,
        zoneName: unitBp.zones.find((z) => z.id === slot.zoneId)?.name || '',
        essential: slot.essential,
        icon: slot.icon,
        anchor: { ...slot.anchor },
        level: lv,
        maxLevel: slot.maxLevel,
        currentTier: { ...cur },
        nextTier: next ? { ...next } : null,
        isMaxed: lv >= slot.maxLevel,
        deltaComfort: next ? next.comfort - cur.comfort : 0,
        deltaRentPerHour: next ? next.rentPerHour - cur.rentPerHour : 0,
      };
    });

    const totalSlots = unitBp.fixedSlots.length;
    const installedRatio = totalSlots > 0 ? installedCount / totalSlots : 0;
    const avgFurnitureLevel = totalSlots > 0 ? totalLevelPoints / totalSlots : 0;

    let setCompletionBonusComfort = 0;
    if (installedCount === totalSlots) setCompletionBonusComfort += 10;
    if (slotDetails.every((s) => s.level >= 2)) setCompletionBonusComfort += 16;
    if (maxedCount === totalSlots) setCompletionBonusComfort += 24;

    const missingEssentials = unitBp.requiredEssentialSlots
      .filter((slotId) => (unit.furniture[slotId] || 0) < 1)
      .map((slotId) => unitBp.fixedSlots.find((s) => s.id === slotId)?.name || slotId);

    const synergyComfortShare = Math.round((synergy?.totalComfortBonus || 0) * 0.6);
    const comfortScore =
      unitBp.baseComfort + furnitureComfort + setCompletionBonusComfort + synergyComfortShare;

    const rankEligibility = {};
    const eligibleRanks = [];

    RANK_ORDER.forEach((rankKey) => {
      const rule = RESIDENT_RANKS[rankKey];
      const reasons = [];

      if (missingEssentials.length > 0) {
        reasons.push(`Cần lắp tối thiểu Lv.1: ${missingEssentials.join(', ')}`);
      }
      if (!rule.allowedUnitTypes.includes(unit.unitType)) {
        reasons.push('Yêu cầu Căn hộ đôi, Loft hoặc Căn hộ sang trọng');
      }
      if (comfortScore < rule.minComfort) {
        reasons.push(`Thiếu ${rule.minComfort - comfortScore} điểm tiện nghi (${comfortScore}/${rule.minComfort})`);
      }
      if (installedRatio < rule.minInstalledRatio) {
        const reqSlots = Math.ceil(rule.minInstalledRatio * totalSlots);
        reasons.push(`Cần lắp ít nhất ${reqSlots}/${totalSlots} món nội thất`);
      }
      if (avgFurnitureLevel < rule.minAvgFurnitureLevel) {
        reasons.push(
          `Cấp nội thất TB cần ≥ ${rule.minAvgFurnitureLevel.toFixed(1)} (hiện ${avgFurnitureLevel.toFixed(1)})`
        );
      }

      const unlocked = reasons.length === 0;
      if (unlocked) eligibleRanks.push(rankKey);

      rankEligibility[rankKey] = {
        rank: rankKey,
        label: rule.label,
        unlocked,
        rentMultiplier: rule.rentMultiplier,
        reasons,
      };
    });

    const highestEligibleRank = eligibleRanks.length ? eligibleRanks[eligibleRanks.length - 1] : null;

    const baseSubTotal = unitBp.baseRentPerHour + furnitureRentPerHour;
    const isSuiteFloor = Boolean(unit.suiteTag);
    const suiteMultiplier = isSuiteFloor ? 1.25 : 1.0;

    const tenantCount = unit.tenants.length;
    const isCoupleOccupied = unitBp.maxTenants >= 2 && tenantCount >= 2;
    const coupleMultiplier = isCoupleOccupied ? 1 + unitBp.coupleBonusRate : 1.0;

    let tenantRankMultiplier = 1.0;
    if (tenantCount > 0) {
      const sumMult = unit.tenants.reduce((acc, t) => acc + (RESIDENT_RANKS[t.rank]?.rentMultiplier || 1), 0);
      tenantRankMultiplier = sumMult / tenantCount;
    }

    const lobbySynergyMultiplier = synergy ? synergy.totalRentMultiplier : 1.0;
    const listedHourlyRent = Math.round(baseSubTotal * suiteMultiplier * lobbySynergyMultiplier);
    const actualHourlyRent =
      tenantCount > 0
        ? Math.round(
            baseSubTotal *
              suiteMultiplier *
              coupleMultiplier *
              tenantRankMultiplier *
              lobbySynergyMultiplier
          )
        : 0;

    return {
      buildingId: bp.id,
      buildingName: bp.name,
      buildingUnlocked: bState.unlocked,
      unitId: unit.id,
      roomCode: unit.roomCode,
      floor: unit.floor,
      suiteTag: unit.suiteTag,
      unitType: unit.unitType,
      unitTypeLabel: unitBp.label,
      maxTenants: unitBp.maxTenants,
      zones: deepClone(unitBp.zones),
      furniture: { ...unit.furniture },
      slots: slotDetails,
      installedCount,
      totalSlots,
      maxedCount,
      isEmptyRoom: installedCount === 0,
      completionPercent: Math.round((totalLevelPoints / maxLevelPoints) * 100),
      avgFurnitureLevel: Number(avgFurnitureLevel.toFixed(2)),
      missingEssentials,
      comfortBreakdown: {
        base: unitBp.baseComfort,
        furniture: furnitureComfort,
        setCompletion: setCompletionBonusComfort,
        synergy: synergyComfortShare,
        total: comfortScore,
      },
      comfortScore,
      rankEligibility,
      eligibleRanks,
      highestEligibleRank,
      canMoveIn: missingEssentials.length === 0 && bState.unlocked && unit.unlocked,
      tenants: deepClone(unit.tenants),
      tenantCount,
      isCoupleOccupied,
      rentBreakdown: {
        baseRentPerHour: unitBp.baseRentPerHour,
        furnitureRentPerHour,
        suiteMultiplier,
        coupleMultiplier,
        tenantRankMultiplier: Number(tenantRankMultiplier.toFixed(3)),
        lobbySynergyMultiplier,
        listedHourlyRent,
        actualHourlyRent,
      },
      listedHourlyRent,
      actualHourlyRent,
      pendingCoins: Math.floor(unit.pendingCoins),
    };
  }

  // ==========================================================================
  // 9. TÍCH LŨY & THU TIỀN THUÊ THEO THỜI GIAN THỰC
  // ==========================================================================
  function accrueAllRent(now = Date.now()) {
    let totalAdded = 0;

    BUILDING_BLUEPRINTS.forEach((bp) => {
      const bState = state.buildings[bp.id];
      if (!bState || !bState.unlocked) return;

      bState.units.forEach((unit) => {
        if (!unit.unlocked || !unit.tenants.length) {
          unit.lastAccruedAt = now;
          return;
        }
        const elapsedMs = Math.max(0, Math.min(now - (unit.lastAccruedAt || now), MAX_PENDING_HOURS * HOUR_MS));
        if (elapsedMs < 5000) return;

        const metrics = evaluateUnitMetrics(bp.id, unit.id);
        const earned = (metrics.actualHourlyRent * elapsedMs) / HOUR_MS;
        if (earned > 0) {
          unit.pendingCoins = Math.min(
            metrics.actualHourlyRent * MAX_PENDING_HOURS,
            (unit.pendingCoins || 0) + earned
          );
          totalAdded += earned;
        }
        unit.lastAccruedAt = now;
      });
    });

    if (totalAdded >= 1) {
      saveState();
      emit('rentAccrued', { added: totalAdded, summary: getSummary() });
    }
    return totalAdded;
  }

  function collectUnitRent(buildingId, unitId, opts = {}) {
    accrueAllRent();
    const ref = findUnitRef(buildingId, unitId);
    if (!ref) return { ok: false, amount: 0, reason: 'Không tìm thấy căn hộ.' };

    const multiplier = Math.max(1, Number(opts.multiplier) || 1);
    const baseAmount = Math.floor(ref.unit.pendingCoins || 0);
    if (baseAmount <= 0) {
      return { ok: false, amount: 0, reason: 'Chưa có tiền thuê để thu.' };
    }

    const total = Math.round(baseAmount * multiplier);
    ref.unit.pendingCoins = 0;
    ref.unit.lastAccruedAt = Date.now();
    state.stats.totalRentCollected += total;
    saveState();

    rewardPlayerCoins(
      total,
      `Thu tiền ${ref.unit.roomCode} (${ref.bp.shortName})${multiplier > 1 ? ` x${multiplier}` : ''}`
    );
    emit('rentCollected', { buildingId, unitId, amount: total, multiplier });
    return { ok: true, amount: total, multiplier };
  }

  function collectBuildingRent(buildingId, opts = {}) {
    accrueAllRent();
    const bState = state.buildings[buildingId];
    const bp = getBuildingBlueprint(buildingId);
    if (!bState || !bp) return { ok: false, amount: 0, reason: 'Không tìm thấy tòa nhà.' };

    const multiplier = Math.max(1, Number(opts.multiplier) || 1);
    let baseTotal = 0;
    bState.units.forEach((u) => {
      const amt = Math.floor(u.pendingCoins || 0);
      if (amt > 0) {
        baseTotal += amt;
        u.pendingCoins = 0;
        u.lastAccruedAt = Date.now();
      }
    });

    if (baseTotal <= 0) return { ok: false, amount: 0, reason: 'Chưa có tiền thuê để thu.' };

    const total = Math.round(baseTotal * multiplier);
    state.stats.totalRentCollected += total;
    saveState();

    rewardPlayerCoins(
      total,
      `Thu tiền ${bp.shortName}${multiplier > 1 ? ` x${multiplier}` : ''}`
    );
    emit('rentCollected', { buildingId, amount: total, multiplier });
    return { ok: true, amount: total, multiplier };
  }

  function collectAllRent(opts = {}) {
    accrueAllRent();
    const multiplier = Math.max(1, Number(opts.multiplier) || 1);
    let baseTotal = 0;

    BUILDING_BLUEPRINTS.forEach((bp) => {
      const bState = state.buildings[bp.id];
      if (!bState || !bState.unlocked) return;
      bState.units.forEach((u) => {
        const amt = Math.floor(u.pendingCoins || 0);
        if (amt > 0) {
          baseTotal += amt;
          u.pendingCoins = 0;
          u.lastAccruedAt = Date.now();
        }
      });
    });

    if (baseTotal <= 0) return { ok: false, amount: 0, reason: 'Các tòa chung cư chưa có xu chờ thu.' };

    const total = Math.round(baseTotal * multiplier);
    state.stats.totalRentCollected += total;
    saveState();

    rewardPlayerCoins(total, `Thu tiền khu chung cư${multiplier > 1 ? ` x${multiplier}` : ''}`);
    emit('rentCollected', { buildingId: 'ALL', amount: total, multiplier });
    return { ok: true, amount: total, multiplier };
  }

  // ==========================================================================
  // 10. HÀNH ĐỘNG QUẢN LÝ: MỞ TÒA, MỞ TẦNG, NÂNG NỘI THẤT, SẢNH & TUYỂN CƯ DÂN
  // ==========================================================================
  function canUnlockBuilding(buildingId) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return { ok: false, reasons: ['Không tìm thấy tòa nhà.'] };
    if (bState.unlocked) return { ok: false, alreadyUnlocked: true, reasons: ['Tòa nhà đã được mở khóa.'] };

    const reasons = [];
    const curStar = getCityLevel();
    const reqStar = bp.unlockRequirements.starLevel || bp.unlockRequirements.cityLevel || 1;
    const mastered = getMasteredVocabCount();
    const coins = getPlayerCoins();

    if (curStar < reqStar) {
      reasons.push(`Cần Cấp sao ★${reqStar} (hiện ★${curStar})`);
    }
    if (mastered < bp.unlockRequirements.masteredVocab) {
      reasons.push(
        `Cần thuộc ${bp.unlockRequirements.masteredVocab} từ SRS (hiện ${mastered} từ)`
      );
    }
    if (coins < bp.unlockCost) {
      reasons.push(`Thiếu ${(bp.unlockCost - coins).toLocaleString('vi-VN')} xu`);
    }

    return {
      ok: reasons.length === 0,
      cost: bp.unlockCost,
      reasons,
    };
  }

  function unlockBuilding(buildingId, opts = {}) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return { ok: false, reason: 'Không tìm thấy tòa nhà.' };
    if (bState.unlocked) return { ok: true, alreadyUnlocked: true };

    if (!opts.forceFree) {
      const check = canUnlockBuilding(buildingId);
      if (!check.ok) {
        return { ok: false, reason: check.reasons[0], reasons: check.reasons };
      }
      if (!spendPlayerCoins(bp.unlockCost, `Xây ${bp.shortName}`)) {
        return { ok: false, reason: 'Không đủ xu.' };
      }
    }

    bState.unlocked = true;
    bState.unlockedAt = Date.now();
    saveState();

    toast(`Đã khai trương ${bp.name}!`, 'sage');
    emit('buildingUnlocked', { buildingId, building: getBuildingSnapshot(buildingId) });
    return { ok: true, building: getBuildingSnapshot(buildingId) };
  }

  function upgradeFurniture(buildingId, unitId, slotId, opts = {}) {
    const ref = findUnitRef(buildingId, unitId);
    if (!ref) return { ok: false, reason: 'Không tìm thấy căn hộ.' };
    const { bState, unit, unitBp } = ref;

    if (!bState.unlocked) return { ok: false, reason: 'Tòa nhà chưa được mở khóa.' };

    const slot = unitBp.fixedSlots.find((s) => s.id === slotId);
    if (!slot) return { ok: false, reason: 'Không tìm thấy vị trí nội thất.' };

    const currentLv = clamp(Number(unit.furniture[slotId]) || 0, 0, slot.maxLevel);
    if (currentLv >= slot.maxLevel) {
      return { ok: false, reason: `${slot.name} đã đạt cấp tối đa (Lv.${slot.maxLevel}).` };
    }

    const nextTier = slot.levels[currentLv + 1];
    const discountRate = clamp(Number(opts.discountRate) || 0, 0, 0.5);
    const finalCost = opts.free ? 0 : Math.round(nextTier.cost * (1 - discountRate));

    if (!opts.free && getPlayerCoins() < finalCost) {
      return {
        ok: false,
        reason: `Cần ${finalCost.toLocaleString('vi-VN')} xu để nâng ${slot.name} lên Lv.${nextTier.level}.`,
        neededCoins: finalCost,
      };
    }

    if (finalCost > 0) {
      spendPlayerCoins(finalCost, `Nâng ${slot.name} Lv.${nextTier.level} (${unit.roomCode})`);
    }

    unit.furniture[slotId] = nextTier.level;
    state.stats.totalUpgradesDone += 1;
    saveState();

    const snapshot = evaluateUnitMetrics(buildingId, unit.id);
    emit('furnitureUpgraded', {
      buildingId,
      unitId: unit.id,
      slotId,
      newLevel: nextTier.level,
      tierName: nextTier.tierName,
      cost: finalCost,
      unit: snapshot,
    });

    return {
      ok: true,
      slotId,
      newLevel: nextTier.level,
      tierName: nextTier.tierName,
      cost: finalCost,
      unit: snapshot,
    };
  }

  function upgradeFurnitureWithVocab(buildingId, unitId, slotId, onDone) {
    const ref = findUnitRef(buildingId, unitId);
    if (!ref) return { ok: false, reason: 'Không tìm thấy căn hộ.' };
    const slot = ref.unitBp.fixedSlots.find((s) => s.id === slotId);
    if (!slot) return { ok: false, reason: 'Không tìm thấy vị trí nội thất.' };

    const curLv = clamp(Number(ref.unit.furniture[slotId]) || 0, 0, slot.maxLevel);
    if (curLv >= slot.maxLevel) return { ok: false, reason: 'Đã đạt cấp tối đa.' };

    const nextTier = slot.levels[curLv + 1];
    const discountedCost = Math.round(nextTier.cost * 0.75);

    if (getPlayerCoins() < discountedCost) {
      return { ok: false, reason: `Ngay cả khi giảm 25% vẫn cần ${discountedCost.toLocaleString('vi-VN')} xu.` };
    }

    if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      global.SRS.openQuickChallenge({
        title: `Ôn ${nextTier.vocabCount} từ để giảm 25% khi lắp ${slot.name} Lv.${nextTier.level}`,
        count: nextTier.vocabCount || 1,
        onSuccess: () => {
          const res = upgradeFurniture(buildingId, unitId, slotId, { discountRate: 0.25 });
          if (typeof onDone === 'function') onDone(res);
        },
        onCancel: () => {
          if (typeof onDone === 'function') onDone({ ok: false, cancelled: true });
        },
      });
      return { ok: true, pendingChallenge: true };
    }

    const res = upgradeFurniture(buildingId, unitId, slotId, { discountRate: 0 });
    if (typeof onDone === 'function') onDone(res);
    return res;
  }

  function upgradeLobby(buildingId) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return { ok: false, reason: 'Không tìm thấy tòa nhà.' };
    if (!bState.unlocked) return { ok: false, reason: 'Tòa nhà chưa mở khóa.' };

    const curLv = bState.lobby.level;
    if (curLv >= bp.lobbyDefaults.maxLevel) {
      return { ok: false, reason: 'Sảnh trệt đã đạt cấp tối đa.' };
    }

    const nextCfg = bp.lobbyDefaults.levelConfigs[curLv + 1];
    if (!spendPlayerCoins(nextCfg.cost, `Nâng cấp ${bState.lobby.name} Lv.${nextCfg.level}`)) {
      return { ok: false, reason: `Cần ${nextCfg.cost.toLocaleString('vi-VN')} xu để nâng cấp sảnh.` };
    }

    bState.lobby.level = nextCfg.level;
    state.stats.totalUpgradesDone += 1;
    saveState();

    const synergy = getBuildingLobbySynergy(buildingId);
    emit('lobbyUpgraded', { buildingId, level: nextCfg.level, synergy });
    return { ok: true, level: nextCfg.level, tierName: nextCfg.name, synergy };
  }

  function getNextExpandableFloor(buildingId) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return null;
    return (
      (bp.expandableFloors || []).find((ef) => ef.totalFloorsAfter === bState.currentTotalFloors + 1) ||
      null
    );
  }

  function expandBuildingFloor(buildingId, opts = {}) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return { ok: false, reason: 'Không tìm thấy tòa nhà.' };
    if (!bState.unlocked) return { ok: false, reason: 'Tòa nhà chưa mở khóa.' };

    const nextFloor = getNextExpandableFloor(buildingId);
    if (!nextFloor) {
      return { ok: false, reason: `${bp.shortName} đã đạt chiều cao tối đa (${bp.maxTotalFloors} tầng).` };
    }

    const bSnap = getBuildingSnapshot(buildingId);
    if (!opts.bypassComfort && bSnap.totalComfort < nextFloor.minComfortBuilding) {
      return {
        ok: false,
        reason: `Cần tổng điểm tiện nghi tòa nhà đạt ${nextFloor.minComfortBuilding} (hiện ${bSnap.totalComfort}).`,
      };
    }

    const executeBuild = () => {
      if (!opts.free && !spendPlayerCoins(nextFloor.buildCost, `Xây tầng ${nextFloor.label} (${bp.shortName})`)) {
        return {
          ok: false,
          reason: `Cần ${nextFloor.buildCost.toLocaleString('vi-VN')} xu để xây mở rộng tầng ${nextFloor.label}.`,
        };
      }

      bState.currentTotalFloors = nextFloor.totalFloorsAfter;
      const addedUnits = [];
      for (let i = 0; i < nextFloor.units; i += 1) {
        const newUnit = createUnitState(bp, nextFloor.floor, i, {
          suiteTag: nextFloor.suiteTag || '',
          unlocked: true,
        });
        bState.units.push(newUnit);
        addedUnits.push(newUnit.id);
      }

      state.stats.totalFloorsExpanded += 1;
      saveState();

      toast(`Đã xây mở rộng tầng ${nextFloor.label} (${nextFloor.suiteTag}) cho ${bp.shortName}!`, 'sage');
      const updated = getBuildingSnapshot(buildingId);
      emit('floorExpanded', { buildingId, floor: nextFloor.floor, addedUnits, building: updated });
      return { ok: true, floor: nextFloor.floor, addedUnits, building: updated };
    };

    if (opts.withVocabChallenge && global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
      if (!opts.free && getPlayerCoins() < nextFloor.buildCost) {
        return {
          ok: false,
          reason: `Cần ${nextFloor.buildCost.toLocaleString('vi-VN')} xu trước khi thi cấp phép xây tầng.`,
        };
      }
      global.SRS.openQuickChallenge({
        title: `Thi cấp phép xây tầng ${nextFloor.label} — ${bp.shortName}`,
        count: nextFloor.vocabChallengeCount || 2,
        onSuccess: () => {
          const res = executeBuild();
          if (typeof opts.onDone === 'function') opts.onDone(res);
        },
        onCancel: () => {
          if (typeof opts.onDone === 'function') opts.onDone({ ok: false, cancelled: true });
        },
      });
      return { ok: true, pendingChallenge: true };
    }

    const res = executeBuild();
    if (typeof opts.onDone === 'function') opts.onDone(res);
    return res;
  }

  function assignResident(buildingId, unitId, resident = {}) {
    const ref = findUnitRef(buildingId, unitId);
    if (!ref) return { ok: false, reason: 'Không tìm thấy căn hộ.' };
    const { bState, unit, unitBp } = ref;

    if (!bState.unlocked) return { ok: false, reason: 'Tòa nhà chưa mở khóa.' };
    if (unit.tenants.length >= unitBp.maxTenants) {
      return {
        ok: false,
        reason: `Phòng ${unit.roomCode} đã đủ tối đa ${unitBp.maxTenants} cư dân.`,
      };
    }

    const rank = RANK_ORDER.includes(resident.rank) ? resident.rank : 'D';
    const metrics = evaluateUnitMetrics(buildingId, unit.id);
    const rankRule = metrics.rankEligibility[rank];

    if (!rankRule || !rankRule.unlocked) {
      return {
        ok: false,
        reason: `Phòng ${unit.roomCode} chưa đủ điều kiện đón cư dân hạng ${rank}: ${rankRule?.reasons.join('; ') || ''}`,
        missingConditions: rankRule?.reasons || [],
      };
    }

    const newTenant = {
      id: String(resident.id || `hr_res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`),
      name: String(resident.name || `Cư dân hạng ${rank}`),
      rank,
      job: String(resident.job || 'Nhân viên'),
      avatarKey: resident.avatarKey || null,
      movedInAt: Date.now(),
      happiness: clamp(
        (Number(resident.happiness) || 85) + (getBuildingLobbySynergy(buildingId)?.totalHappinessBonus || 0),
        0,
        100
      ),
    };

    if (unit.tenants.some((t) => t.id === newTenant.id)) {
      return { ok: false, reason: 'Cư dân này đã sống tại căn hộ này rồi.' };
    }

    accrueAllRent();
    unit.tenants.push(newTenant);
    unit.lastAccruedAt = Date.now();
    saveState();

    const updated = evaluateUnitMetrics(buildingId, unit.id);
    toast(
      `${newTenant.name} (Hạng ${rank}) đã dọn vào ${unit.roomCode}!${updated.isCoupleOccupied ? ` (+${Math.round(unitBp.coupleBonusRate * 100)}% thưởng cặp đôi)` : ''}`,
      'sage'
    );
    emit('residentAssigned', { buildingId, unitId: unit.id, resident: newTenant, unit: updated });
    return { ok: true, resident: newTenant, unit: updated };
  }

  function removeResident(buildingId, unitId, residentId) {
    const ref = findUnitRef(buildingId, unitId);
    if (!ref) return { ok: false, reason: 'Không tìm thấy căn hộ.' };

    accrueAllRent();
    const idx = ref.unit.tenants.findIndex((t) => t.id === residentId);
    if (idx === -1) return { ok: false, reason: 'Không tìm thấy cư dân trong căn hộ này.' };

    const [removed] = ref.unit.tenants.splice(idx, 1);
    saveState();

    const updated = evaluateUnitMetrics(buildingId, ref.unit.id);
    emit('residentRemoved', { buildingId, unitId: ref.unit.id, resident: removed, unit: updated });
    return { ok: true, resident: removed, unit: updated };
  }

  // ==========================================================================
  // 11. TRUY VẤN SNAPSHOT CHO GIAO DIỆN & CANVAS RENDERER
  // ==========================================================================
  function getBuildingSnapshot(buildingId) {
    const bp = getBuildingBlueprint(buildingId);
    const bState = state.buildings[buildingId];
    if (!bp || !bState) return null;

    const unitSnapshots = bState.units.map((u) => evaluateUnitMetrics(bp.id, u.id));
    const synergy = getBuildingLobbySynergy(bp.id);

    const totalComfort = unitSnapshots.reduce((s, u) => s + u.comfortScore, 0);
    const totalActualHourlyRent = unitSnapshots.reduce((s, u) => s + u.actualHourlyRent, 0);
    const totalListedHourlyRent = unitSnapshots.reduce((s, u) => s + u.listedHourlyRent, 0);
    const totalPendingCoins = unitSnapshots.reduce((s, u) => s + u.pendingCoins, 0);
    const totalTenants = unitSnapshots.reduce((s, u) => s + u.tenantCount, 0);
    const maxTenantCapacity = unitSnapshots.reduce((s, u) => s + u.maxTenants, 0);
    const nextFloor = getNextExpandableFloor(bp.id);

    return {
      id: bp.id,
      name: bp.name,
      shortName: bp.shortName,
      tier: bp.tier,
      style: bp.style,
      hasRooftopGarden: Boolean(bp.hasRooftopGarden),
      rooftopFeatures: Array.isArray(bp.rooftopFeatures) ? [...bp.rooftopFeatures] : [],
      palette: { ...bp.palette },
      unitType: bp.unitType,
      unitTypeLabel: UNIT_BLUEPRINTS[bp.unitType].label,
      plot: deepClone(bp.plot),
      unlocked: bState.unlocked,
      unlockCost: bp.unlockCost,
      unlockRequirements: { ...bp.unlockRequirements },
      unlockCheck: canUnlockBuilding(bp.id),
      currentTotalFloors: bState.currentTotalFloors,
      residentialFloors: bState.currentTotalFloors - 1,
      maxTotalFloors: bp.maxTotalFloors,
      canExpandFloor: Boolean(bState.unlocked && nextFloor),
      nextExpandableFloor: nextFloor ? { ...nextFloor } : null,
      lobby: synergy,
      units: unitSnapshots,
      totalUnits: unitSnapshots.length,
      occupiedUnits: unitSnapshots.filter((u) => u.tenantCount > 0).length,
      totalTenants,
      maxTenantCapacity,
      totalComfort,
      totalActualHourlyRent,
      totalListedHourlyRent,
      totalPendingCoins,
    };
  }

  function getAllBuildings() {
    return BUILDING_BLUEPRINTS.map((bp) => getBuildingSnapshot(bp.id));
  }

  function getSummary() {
    const all = getAllBuildings();
    const unlockedBuildings = all.filter((b) => b.unlocked);

    return {
      storageKey: STORAGE_KEY,
      totalBuildings: all.length,
      unlockedBuildingCount: unlockedBuildings.length,
      totalUnits: unlockedBuildings.reduce((s, b) => s + b.totalUnits, 0),
      occupiedUnits: unlockedBuildings.reduce((s, b) => s + b.occupiedUnits, 0),
      totalTenants: unlockedBuildings.reduce((s, b) => s + b.totalTenants, 0),
      maxTenantCapacity: unlockedBuildings.reduce((s, b) => s + b.maxTenantCapacity, 0),
      totalComfort: unlockedBuildings.reduce((s, b) => s + b.totalComfort, 0),
      totalActualHourlyRent: unlockedBuildings.reduce((s, b) => s + b.totalActualHourlyRent, 0),
      totalPendingCoins: unlockedBuildings.reduce((s, b) => s + b.totalPendingCoins, 0),
      amenities: deepClone(state.amenities),
      stats: { ...state.stats },
    };
  }

  function resetAllData() {
    state = createInitialState();
    saveState();
    emit('reset', { summary: getSummary() });
    return getSummary();
  }

  function exportSaveJson() {
    return JSON.stringify(state, null, 2);
  }

  function importSaveJson(jsonText) {
    try {
      const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
      state = sanitizeLoadedState(parsed);
      saveState();
      emit('imported', { summary: getSummary() });
      return { ok: true, summary: getSummary() };
    } catch (err) {
      return { ok: false, reason: 'Dữ liệu JSON không hợp lệ.' };
    }
  }

  // ==========================================================================
  // 12. VÒNG LẶP ĐỊNH KỲ & TỰ ĐỘNG KẾT NỐI HỆ SINH THÁI GAME
  // ==========================================================================
  let tickTimer = null;

  function startAutoLoop() {
    if (tickTimer) return;
    syncNearbyAmenities();
    accrueAllRent();

    tickTimer = global.setInterval(() => {
      syncNearbyAmenities();
      accrueAllRent();
    }, 15000);

    global.addEventListener('beforeunload', () => {
      accrueAllRent();
      saveState();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        accrueAllRent();
        saveState();
      } else {
        syncNearbyAmenities();
        accrueAllRent();
      }
    });
  }

  // ==========================================================================
  // 13. XUẤT GLOBAL API: window.HighriseCore
  // ==========================================================================
  const HighriseCore = {
    STORAGE_KEY,
    SCHEMA_VERSION,
    RESIDENT_RANKS: deepClone(RESIDENT_RANKS),
    UNIT_BLUEPRINTS: deepClone(UNIT_BLUEPRINTS),
    BUILDING_BLUEPRINTS: deepClone(BUILDING_BLUEPRINTS),
    PUBLIC_AMENITY_CATALOG: deepClone(PUBLIC_AMENITY_CATALOG),
    TRIPLE_AMENITY_COMBO: deepClone(TRIPLE_AMENITY_COMBO),

    // Truy vấn dữ liệu
    getSummary,
    getAllBuildings,
    getBuildingSnapshot,
    getUnitSnapshot: evaluateUnitMetrics,
    getBuildingLobbySynergy,
    getNextExpandableFloor,
    canUnlockBuilding,

    // Quản lý tòa nhà, tầng, sảnh & nội thất
    unlockBuilding,
    expandBuildingFloor,
    upgradeLobby,
    upgradeFurniture,
    upgradeFurnitureWithVocab,

    // Quản lý cư dân hạng D/C/B/A
    assignResident,
    removeResident,

    // Quản lý tiện ích xung quanh & cộng hưởng sảnh trệt T0
    syncNearbyAmenities,
    configureAmenity,

    // Tích lũy & thu tiền thuê
    accrueAllRent,
    collectUnitRent,
    collectBuildingRent,
    collectAllRent,

    // Lưu trữ & sự kiện
    save: () => saveState(),
    reset: resetAllData,
    exportSaveJson,
    importSaveJson,
    on,
  };

  global.HighriseCore = HighriseCore;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAutoLoop);
  } else {
    bootstrapFallback();
  }

  function bootstrapFallback() {
    startAutoLoop();
  }
})(window);