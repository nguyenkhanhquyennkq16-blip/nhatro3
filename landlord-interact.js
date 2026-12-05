/**
 * ============================================================================
 * COZY APARTMENT — HỆ THỐNG TƯƠNG TÁC TRỰC TIẾP CHỦ NHÀ (landlord-interact.js)
 * ============================================================================
 * Module độc lập cho phép Chủ nhà tương tác trực tiếp khi bước tới gần:
 *  1. Vòng ánh sáng pastel dịu nhẹ dưới chân + 1 thẻ gợi ý hành động gọn dưới đáy
 *  2. Trước cửa Căn hộ & Biệt thự: tự động hút xu lấp lánh, [Space] Thu x2 (SRS),
 *     [E] Nâng nội thất phòng
 *  3. Đứng cạnh Cư dân (trong phòng, hành lang, công viên, đường phố):
 *     [F] Trò chuyện & Tâm sự (kết nối SliceOfLifeData / events.js / srs.js),
 *     tăng điểm gắn kết & nhận quà kỷ niệm
 *  4. Toàn bộ 9 Khu Tiện Ích (Khu Phố Cũ + Chân Tòa Cao Tầng):
 *     Quán Ăn, Công Viên, Tiệm Giặt Sấy, Phòng Gym, Tòa Nhà Văn Phòng,
 *     Quán Cà Phê, Bến Xe Buýt, Ga Tàu, Siêu Thị — [E] Ghé thăm, xem buff,
 *     Mở khóa / Nâng cấp qua SRS, Mời dùng thử / Phát voucher tăng hài lòng
 *
 * Giao diện: Nền kem #FFFDF9 · Viền nâu #523B31 · Bo góc mềm · Tối giản
 * Lưu trữ độc lập: localStorage ('cozy_landlord_interact_v1')
 * Xuất ra global: window.LandlordInteract
 *
 * Cách tích hợp:
 *   <script src="landlord-interact.js"></script>
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cozy_landlord_interact_v1';
  const STYLE_ID = 'cozy-landlord-interact-style';
  const OVERLAY_CANVAS_ID = 'liOverlayCanvas';
  const ACTION_BAR_ID = 'liActionBar';
  const MODAL_ID = 'liModalBackdrop';

  // Bán kính nhận diện (theo đơn vị tọa độ thế giới)
  const DETECT_RADIUS = {
    room: 88,
    resident: 76,
    amenity: 112,
  };

  const DOUBLE_OFFER_WINDOW_MS = 45 * 1000; // Cửa sổ [Space] Thu x2 sau khi hút xu
  const VOUCHER_COOLDOWN_MS = 60 * 1000;    // Giãn cách phát voucher mỗi tiện ích

  // ==========================================================================
  // 1. DANH MỤC 9 KHU TIỆN ÍCH CÔNG CỘNG (KHU PHỐ CŨ + CHÂN TÒA CAO TẦNG)
  // ==========================================================================
  const PUBLIC_FACILITIES = [
    {
      id: 'restaurant',
      name: 'Quán Ăn',
      zone: 'Chân Tòa Cao Tầng',
      icon: '🍜',
      accent: '#F4C2C2',
      highriseAmenityId: 'restaurant',
      sliceFacilityKey: 'facility_eatery',
      aliases: ['restaurant', 'diner', 'eatery', 'quan_an', 'quanan', 'quan an', 'food', 'bistro', 'bbq'],
      defaultPos: { x: 1230, y: 565 },
      defaultUnlocked: true,
      defaultLevel: 1,
      voucherCost: 40,
      voucherHappiness: 6,
      voucherLabel: 'Mời cơm nóng & phát voucher ăn uống',
      voucherToast: 'Cư dân rủ nhau xuống Quán Ăn thưởng thức bữa cơm nóng ấm bụng!',
      levels: [
        { level: 0, title: 'Chưa khai trương', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Mở quán ăn bình dân phục vụ cư dân khu phố.' },
        { level: 1, title: 'Quán Cơm Nhà Ấm Cúng', cost: 260, vocab: 1, rentRate: 0.08, happiness: 4, comfort: 4, note: 'Tăng +8% tiền thuê, +4 Hài lòng, +4 Tiện nghi quanh khu vực.' },
        { level: 2, title: 'Bếp Gia Đình Hương Quê', cost: 520, vocab: 2, rentRate: 0.13, happiness: 7, comfort: 8, note: 'Mở rộng thực đơn đêm khuya, tăng +13% tiền thuê & +7 Hài lòng.' },
        { level: 3, title: 'Tiệm Ẩm Thực Pastel Nổi Tiếng', cost: 920, vocab: 3, rentRate: 0.18, happiness: 11, comfort: 12, note: 'Điểm hẹn ẩm thực cả khu phố, +18% tiền thuê & +11 Hài lòng.' },
      ],
    },
    {
      id: 'park',
      name: 'Công Viên',
      zone: 'Khu Phố Cũ',
      icon: '🌳',
      accent: '#A8C69F',
      highriseAmenityId: null,
      sliceFacilityKey: 'facility_park',
      aliases: ['park', 'cong_vien', 'congvien', 'cong vien', 'garden', 'green_park', 'plaza'],
      defaultPos: { x: 420, y: 540 },
      defaultUnlocked: true,
      defaultLevel: 1,
      voucherCost: 30,
      voucherHappiness: 7,
      voucherLabel: 'Tổ chức picnic & phát trà mát ngoài công viên',
      voucherToast: 'Cư dân dạo mát Công Viên nhận trà thảo mộc, không khí trong lành hẳn lên!',
      levels: [
        { level: 0, title: 'Bãi cỏ chưa cải tạo', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Trồng cây xanh và đặt ghế gỗ nghỉ chân cho cư dân.' },
        { level: 1, title: 'Công Viên Cây Xanh Nhỏ', cost: 220, vocab: 1, rentRate: 0.05, happiness: 6, comfort: 6, note: 'Không gian tập dưỡng sinh & đi bộ, +5% tiền thuê, +6 Hài lòng.' },
        { level: 2, title: 'Vườn Hoa & Hồ Cá Pastel', cost: 480, vocab: 2, rentRate: 0.09, happiness: 10, comfort: 11, note: 'Thêm lối chạy bộ ven hồ & đèn vàng ấm, +9% tiền thuê, +10 Hài lòng.' },
        { level: 3, title: 'Công Viên Sinh Thái Thư Giãn', cost: 840, vocab: 3, rentRate: 0.14, happiness: 15, comfort: 16, note: 'Lá phổi xanh của toàn khu phố, +14% tiền thuê & +15 Hài lòng.' },
      ],
    },
    {
      id: 'laundry',
      name: 'Tiệm Giặt Sấy',
      zone: 'Khu Phố Cũ',
      icon: '🧺',
      accent: '#B7D4E8',
      highriseAmenityId: null,
      sliceFacilityKey: null,
      aliases: ['laundry', 'laundromat', 'giat_say', 'giatsay', 'tiem_giat', 'tiem giat', 'wash'],
      defaultPos: { x: 640, y: 520 },
      defaultUnlocked: false,
      defaultLevel: 0,
      voucherCost: 35,
      voucherHappiness: 5,
      voucherLabel: 'Phát thẻ giặt sấy thơm tho miễn phí',
      voucherToast: 'Cả khu phố thơm mùi nước xả vải dịu nhẹ nhờ voucher Tiệm Giặt Sấy!',
      levels: [
        { level: 0, title: 'Mặt bằng trống', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Mở tiệm giặt sấy tự động giúp sinh viên & dân văn phòng tiết kiệm thời gian.' },
        { level: 1, title: 'Tiệm Giặt Sấy Tự Động 24/7', cost: 280, vocab: 1, rentRate: 0.06, happiness: 5, comfort: 7, note: 'Quần áo luôn khô thơm ngày mưa, +6% tiền thuê, +7 Tiện nghi.' },
        { level: 2, title: 'Tiệm Giặt Hấp & Ủi Nhanh', cost: 560, vocab: 2, rentRate: 0.11, happiness: 8, comfort: 12, note: 'Hỗ trợ ủi sơ mi công sở, +11% tiền thuê, +12 Tiện nghi.' },
        { level: 3, title: 'Boutique Giặt Sấy Hương Hoa', cost: 940, vocab: 3, rentRate: 0.16, happiness: 12, comfort: 18, note: 'Giao nhận tận cửa phòng, +16% tiền thuê & +18 Tiện nghi.' },
      ],
    },
    {
      id: 'gym',
      name: 'Phòng Gym',
      zone: 'Chân Tòa Cao Tầng',
      icon: '🏋️',
      accent: '#D7B9D5',
      highriseAmenityId: 'gym',
      sliceFacilityKey: null,
      aliases: ['gym', 'fitness', 'phong_gym', 'phonggym', 'phong gym', 'sport', 'yoga'],
      defaultPos: { x: 1760, y: 565 },
      defaultUnlocked: true,
      defaultLevel: 1,
      voucherCost: 45,
      voucherHappiness: 6,
      voucherLabel: 'Tặng vé tập thử & lớp giãn cơ cuối tuần',
      voucherToast: 'Cư dân hào hứng tới Phòng Gym vận động giải tỏa căng thẳng!',
      levels: [
        { level: 0, title: 'Chưa lắp thiết bị', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Xây phòng tập nâng cao sức khỏe & điểm tiện nghi khu chung cư.' },
        { level: 1, title: 'Phòng Gym & Yoga Cơ Bản', cost: 340, vocab: 1, rentRate: 0.09, happiness: 4, comfort: 10, note: 'Tăng +9% tiền thuê, +10 Tiện nghi hỗ trợ hút cư dân hạng B/A.' },
        { level: 2, title: 'Trung Tâm Fitness Sáng Kính', cost: 680, vocab: 2, rentRate: 0.14, happiness: 7, comfort: 16, note: 'Đầy đủ máy chạy bộ & phòng Yoga, +14% tiền thuê, +16 Tiện nghi.' },
        { level: 3, title: 'Wellness & Pilates Club Cao Cấp', cost: 1120, vocab: 3, rentRate: 0.2, happiness: 11, comfort: 24, note: 'Chuẩn câu lạc bộ cao cấp, +20% tiền thuê & +24 Tiện nghi.' },
      ],
    },
    {
      id: 'office',
      name: 'Tòa Nhà Văn Phòng',
      zone: 'Khu Phố Cũ',
      icon: '🏢',
      accent: '#A9C2D9',
      highriseAmenityId: null,
      sliceFacilityKey: null,
      aliases: ['office', 'office_building', 'office_tower', 'van_phong', 'vanphong', 'toa nha van phong', 'workplace', 'coworking'],
      defaultPos: { x: 860, y: 460 },
      defaultUnlocked: false,
      defaultLevel: 0,
      voucherCost: 55,
      voucherHappiness: 6,
      voucherLabel: 'Mời dùng phòng làm việc chung & wifi tốc độ cao',
      voucherToast: 'Dân công sở & freelancer rất ưng gói dùng thử tại Tòa Nhà Văn Phòng!',
      levels: [
        { level: 0, title: 'Khu đất thương mại', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Xây khu văn phòng giúp cư dân đi làm gần nhà, tăng sức hút hạng C/B/A.' },
        { level: 1, title: 'Không Gian Co-Working Yên Tĩnh', cost: 420, vocab: 1, rentRate: 0.08, happiness: 4, comfort: 9, note: 'Giảm thời gian di chuyển, +8% tiền thuê & +9 Tiện nghi.' },
        { level: 2, title: 'Cao Ốc Văn Phòng Sáng Tạo', cost: 820, vocab: 2, rentRate: 0.14, happiness: 7, comfort: 15, note: 'Thu hút chuyên gia làm việc gần khu phố, +14% tiền thuê.' },
        { level: 3, title: 'Trung Tâm Kinh Doanh Pastel Hub', cost: 1350, vocab: 3, rentRate: 0.21, happiness: 11, comfort: 22, note: 'Nâng tầm giá trị toàn khu vực, +21% tiền thuê & +22 Tiện nghi.' },
      ],
    },
    {
      id: 'cafe',
      name: 'Quán Cà Phê',
      zone: 'Khu Phố Cũ',
      icon: '☕',
      accent: '#E6C7A8',
      highriseAmenityId: null,
      sliceFacilityKey: 'facility_cafe',
      aliases: ['cafe', 'coffee', 'ca_phe', 'caphe', 'quan_ca_phe', 'quan ca phe', 'bakery', 'tea'],
      defaultPos: { x: 250, y: 520 },
      defaultUnlocked: true,
      defaultLevel: 1,
      voucherCost: 35,
      voucherHappiness: 7,
      voucherLabel: 'Mời cư dân cà phê kem trứng & bánh ngọt',
      voucherToast: 'Hương cà phê rang lan tỏa cả con phố, cư dân nhận voucher cười tít mắt!',
      levels: [
        { level: 0, title: 'Góc phố nhỏ chưa mở quán', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Mở tiệm cà phê ấm cúng cho sinh viên ôn bài và hàng xóm trò chuyện.' },
        { level: 1, title: 'Tiệm Cà Phê Nhỏ Góc Phố', cost: 240, vocab: 1, rentRate: 0.07, happiness: 6, comfort: 6, note: 'Thức uống sáng nhanh gọn & góc đọc sách, +7% tiền thuê, +6 Hài lòng.' },
        { level: 2, title: 'Cà Phê & Tiệm Bánh Nướng Ấm', cost: 500, vocab: 2, rentRate: 0.12, happiness: 10, comfort: 11, note: 'Nhạc lofi nhẹ nhàng & bánh mới ra lò, +12% tiền thuê, +10 Hài lòng.' },
        { level: 3, title: 'Roastery & Tea Lounge Healing', cost: 890, vocab: 3, rentRate: 0.18, happiness: 14, comfort: 17, note: 'Góc chữa lành yêu thích nhất khu phố, +18% tiền thuê & +14 Hài lòng.' },
      ],
    },
    {
      id: 'bus_stop',
      name: 'Bến Xe Buýt',
      zone: 'Khu Phố Cũ',
      icon: '🚌',
      accent: '#F0D399',
      highriseAmenityId: null,
      sliceFacilityKey: null,
      aliases: ['bus', 'bus_stop', 'busstop', 'ben_xe', 'ben_xe_buyt', 'ben xe buyt', 'tram_xe'],
      defaultPos: { x: 520, y: 635 },
      defaultUnlocked: true,
      defaultLevel: 1,
      voucherCost: 25,
      voucherHappiness: 5,
      voucherLabel: 'Tặng vé xe buýt tháng miễn phí cho cư dân',
      voucherToast: 'Cư dân đi học đi làm tiết kiệm hẳn chi phí nhờ vé Bến Xe Buýt!',
      levels: [
        { level: 0, title: 'Điểm dừng chưa có mái che', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Dựng trạm xe buýt kết nối trực tiếp tới trung tâm thành phố.' },
        { level: 1, title: 'Trạm Xe Buýt Có Mái Che', cost: 200, vocab: 1, rentRate: 0.05, happiness: 4, comfort: 5, note: 'Đi lại thuận tiện ngày nắng mưa, +5% tiền thuê & +4 Hài lòng.' },
        { level: 2, title: 'Bến Xe Buýt Điện Thông Minh', cost: 460, vocab: 2, rentRate: 0.09, happiness: 7, comfort: 9, note: 'Có bảng giờ điện tử & xe chạy êm, +9% tiền thuê & +7 Hài lòng.' },
        { level: 3, title: 'Trạm Trung Chuyển Xanh Tốc Hành', cost: 800, vocab: 3, rentRate: 0.14, happiness: 11, comfort: 14, note: 'Tuyến nhanh 5 phút/chuyến, +14% tiền thuê & +11 Hài lòng.' },
      ],
    },
    {
      id: 'train_station',
      name: 'Ga Tàu',
      zone: 'Khu Phố Cũ',
      icon: '🚆',
      accent: '#C7B8E0',
      highriseAmenityId: null,
      sliceFacilityKey: null,
      aliases: ['train', 'train_station', 'station', 'metro', 'subway', 'ga_tau', 'gatau', 'ga tau'],
      defaultPos: { x: 980, y: 645 },
      defaultUnlocked: false,
      defaultLevel: 0,
      voucherCost: 50,
      voucherHappiness: 7,
      voucherLabel: 'Phát thẻ tàu điện ưu đãi cho cả khu phố',
      voucherToast: 'Cư dân phấn khởi cầm thẻ ưu đãi Ga Tàu đi khắp thành phố không lo kẹt xe!',
      levels: [
        { level: 0, title: 'Tuyến ray chưa mở cổng ga', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Mở Ga Tàu kết nối liên vùng giúp tăng mạnh giá trị cho thuê.' },
        { level: 1, title: 'Ga Tàu Điện Ngoại Ô', cost: 520, vocab: 1, rentRate: 0.1, happiness: 5, comfort: 9, note: 'Di chuyển xuyên thành phố nhanh chóng, +10% tiền thuê.' },
        { level: 2, title: 'Nhà Ga Kính Vòm Pastel', cost: 960, vocab: 2, rentRate: 0.16, happiness: 9, comfort: 15, note: 'Kiến trúc đẹp mắt & nhiều tuyến nhanh, +16% tiền thuê, +9 Hài lòng.' },
        { level: 3, title: 'Ga Trung Tâm Tốc Hành Đô Thị', cost: 1550, vocab: 3, rentRate: 0.23, happiness: 13, comfort: 22, note: 'Cửa ngõ sầm uất nhất vùng, +23% tiền thuê & +22 Tiện nghi.' },
      ],
    },
    {
      id: 'supermarket',
      name: 'Siêu Thị',
      zone: 'Chân Tòa Cao Tầng',
      icon: '🛒',
      accent: '#B5D6B2',
      highriseAmenityId: 'supermarket',
      sliceFacilityKey: null,
      aliases: ['supermarket', 'mart', 'minimart', 'market', 'grocery', 'sieu_thi', 'sieuthi', 'sieu thi', 'shop'],
      defaultPos: { x: 1520, y: 570 },
      defaultUnlocked: true,
      defaultLevel: 1,
      voucherCost: 40,
      voucherHappiness: 6,
      voucherLabel: 'Phát phiếu mua rau củ tươi & nhu yếu phẩm',
      voucherToast: 'Cư dân tay xách nách mang đồ tươi ngon từ Siêu Thị về nấu cơm tối!',
      levels: [
        { level: 0, title: 'Mặt bằng siêu thị chưa mở', cost: 0, vocab: 0, rentRate: 0, happiness: 0, comfort: 0, note: 'Mở siêu thị ngay chân tòa nhà giúp cư dân mua sắm mỗi chiều.' },
        { level: 1, title: 'Siêu Thị Tiện Lợi 24/7', cost: 300, vocab: 1, rentRate: 0.1, happiness: 5, comfort: 6, note: 'Đầy đủ đồ tươi sống, +10% tiền thuê & tăng sức hút cư dân.' },
        { level: 2, title: 'Siêu Thị Nông Sản Sạch', cost: 620, vocab: 2, rentRate: 0.16, happiness: 8, comfort: 11, note: 'Rau củ hữu cơ & quầy bánh tươi, +16% tiền thuê & +8 Hài lòng.' },
        { level: 3, title: 'Đại Siêu Thị Gia Đình Pastel Mart', cost: 1040, vocab: 3, rentRate: 0.22, happiness: 12, comfort: 16, note: 'Tiện ích vàng cho mọi căn hộ, +22% tiền thuê & +12 Hài lòng.' },
      ],
    },
  ];

  // ==========================================================================
  // 2. KHO QUÀ KỶ NIỆM KHI LẮNG NGHE TÂM SỰ & GIẢI TỪ VỰNG CÙNG CƯ DÂN
  // ==========================================================================
  const KEEPSAKE_CATALOG = {
    student: [
      { id: 'ks_clover', icon: '🍀', name: 'Ép khô cỏ bốn lá', note: 'Kẹp trong cuốn vở ôn thi đêm khuya, mang lại may mắn.' },
      { id: 'ks_bookmark', icon: '🔖', name: 'Bookmark vẽ màu nước', note: 'Tự tay vẽ ánh đèn vàng hành lang tặng Chủ nhà.' },
      { id: 'ks_cookie', icon: '🍪', name: 'Hộp bánh quy mẹ gửi quê', note: 'Chia sẻ hương vị ngọt ngào từ thùng đồ gia đình.' },
    ],
    office_worker: [
      { id: 'ks_drip', icon: '☕', name: 'Gói cà phê phin rang mộc', note: 'Món quà nhỏ cho những buổi sáng tỉnh táo.' },
      { id: 'ks_mug', icon: '🍵', name: 'Chiếc cốc gốm màu kem', note: 'Giữ ấm tay trong những tối chạy deadline yên ả.' },
      { id: 'ks_postcard', icon: '🌃', name: 'Bưu thiếp phố lên đèn', note: 'Chụp từ khung cửa sổ căn hộ sau một ngày dài.' },
    ],
    retiree: [
      { id: 'ks_tea', icon: '🫖', name: 'Hũ trà nhài ướp hương', note: 'Thơm dịu nhẹ, uống buổi sáng thấy lòng an yên.' },
      { id: 'ks_plant', icon: '🪴', name: 'Chậu sen đá chiết cành', note: 'Chăm từ ban công đầy nắng, gửi tặng Chủ nhà.' },
      { id: 'ks_fan', icon: '🪭', name: 'Quạt giấy vẽ hoa mười giờ', note: 'Gói ghém sự thong thả của những chiều gió mát.' },
    ],
    young_couple: [
      { id: 'ks_candle', icon: '🕯️', name: 'Nến thơm hương vani ấm', note: 'Tỏa mùi dịu dàng cho góc làm việc buổi tối.' },
      { id: 'ks_frame', icon: '🖼️', name: 'Khung ảnh hoàng hôn nhỏ', note: 'Kỷ niệm chuyến đi dạo cuối tuần của cả khu phố.' },
      { id: 'ks_jam', icon: '🍓', name: 'Lọ mứt dâu tự nấu', note: 'Ngọt thanh vừa miệng, ăn kèm bánh mì sáng rất hợp.' },
    ],
  };

  // ==========================================================================
  // 3. QUẢN LÝ LƯU TRỮ ĐỘC LẬP (`cozy_landlord_interact_v1`)
  // ==========================================================================
  function createDefaultStore() {
    const facilities = {};
    PUBLIC_FACILITIES.forEach((f) => {
      facilities[f.id] = {
        unlocked: Boolean(f.defaultUnlocked),
        level: f.defaultUnlocked ? Math.max(1, f.defaultLevel) : 0,
        lastVoucherAt: 0,
        vouchersIssued: 0,
      };
    });

    return {
      version: 1,
      facilities,
      bonds: {}, // { [residentId]: { points, level, talksCount, lastTalkAt, keepsakes: [] } }
      keepsakes: [], // [{ id, icon, name, note, fromResident, receivedAt }]
      stats: {
        autoCollectedCoins: 0,
        doubleBonusCoins: 0,
        totalVouchers: 0,
        totalTalks: 0,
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

      if (parsed.facilities && typeof parsed.facilities === 'object') {
        PUBLIC_FACILITIES.forEach((f) => {
          const saved = parsed.facilities[f.id];
          if (!saved) return;
          base.facilities[f.id] = {
            unlocked: Boolean(saved.unlocked),
            level: clamp(Number(saved.level) || 0, 0, f.levels.length - 1),
            lastVoucherAt: Number(saved.lastVoucherAt) || 0,
            vouchersIssued: Number(saved.vouchersIssued) || 0,
          };
        });
      }

      if (parsed.bonds && typeof parsed.bonds === 'object') {
        base.bonds = parsed.bonds;
      }
      if (Array.isArray(parsed.keepsakes)) {
        base.keepsakes = parsed.keepsakes.slice(0, 80);
      }
      if (parsed.stats && typeof parsed.stats === 'object') {
        base.stats = { ...base.stats, ...parsed.stats };
      }
      return base;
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
  // 4. TIỆN ÍCH CHUNG & CẦU NỐI AN TOÀN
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

  function normalizeText(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function dist2D(a, b) {
    if (!a || !b) return Infinity;
    return Math.hypot((Number(a.x) || 0) - (Number(b.x) || 0), (Number(a.y) || 0) - (Number(b.y) || 0));
  }

  function getCoins() {
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      return Number(global.CozyBridge.getState().coins) || 0;
    }
    return 0;
  }

  function addCoins(amount, reason = '') {
    const val = Math.round(Number(amount) || 0);
    if (!val) return;
    if (global.CozyBridge && typeof global.CozyBridge.addCoins === 'function') {
      global.CozyBridge.addCoins(val, reason);
    }
  }

  function addHappiness(delta) {
    const inc = Math.round(Number(delta) || 0);
    if (!inc) return;
    if (global.CozyBridge && typeof global.CozyBridge.getState === 'function') {
      const cur = global.CozyBridge.getState();
      const nextHearts = clamp((Number(cur.hearts) || 85) + inc, 0, 100);
      global.CozyBridge.updateState({ hearts: nextHearts });
    }
    // Đồng bộ độ hài lòng sang cư dân trong TownEngine nếu có
    const engine = global.TownEngine;
    if (engine && Array.isArray(engine.residents)) {
      engine.residents.forEach((r) => {
        if (r && Number.isFinite(r.happiness)) {
          r.happiness = clamp(r.happiness + inc, 0, 100);
        }
      });
    }
  }

  function toast(msg, tone = '') {
    if (global.CozyBridge && typeof global.CozyBridge.toast === 'function') {
      global.CozyBridge.toast(msg, tone);
    }
  }

  function getBondRecord(residentId) {
    const key = String(residentId || 'resident_unknown');
    if (!store.bonds[key]) {
      store.bonds[key] = {
        points: 0,
        level: 1,
        talksCount: 0,
        lastTalkAt: 0,
        keepsakes: [],
      };
    }
    return store.bonds[key];
  }

  function calcBondLevel(points) {
    if (points >= 120) return 5;
    if (points >= 75) return 4;
    if (points >= 40) return 3;
    if (points >= 15) return 2;
    return 1;
  }

  function getNextBondThreshold(level) {
    const thresholds = { 1: 15, 2: 40, 3: 75, 4: 120, 5: 120 };
    return thresholds[level] || 120;
  }

  // ==========================================================================
  // 5. ĐỒNG BỘ TỌA ĐỘ CHỦ NHÀ, CAMERA & PHÁT HIỆN ĐỐI TƯỢNG TỰ ĐỘNG
  // ==========================================================================
  const customProviders = {
    landlordPos: null,
    worldToScreen: null,
    rooms: [],
    residents: [],
    amenities: [],
  };

  let mainCanvasCache = null;

  function findMainCanvas() {
    if (mainCanvasCache && document.body.contains(mainCanvasCache)) {
      return mainCanvasCache;
    }
    const engineCanvas = global.TownEngine?.canvas || global.HighriseRender?.canvas;
    if (engineCanvas && engineCanvas.tagName === 'CANVAS') {
      mainCanvasCache = engineCanvas;
      return mainCanvasCache;
    }
    const candidates = Array.from(document.querySelectorAll('canvas')).filter(
      (c) => c.id !== OVERLAY_CANVAS_ID && c.offsetWidth > 120 && c.offsetHeight > 120
    );
    candidates.sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight);
    mainCanvasCache = candidates[0] || null;
    return mainCanvasCache;
  }

  function getLandlordPose() {
    if (typeof customProviders.landlordPos === 'function') {
      const custom = customProviders.landlordPos();
      if (custom && Number.isFinite(custom.x) && Number.isFinite(custom.y)) {
        return custom;
      }
    }

    // Ưu tiên LandlordRoam (module đi dạo xuyên khu phố & tầng cao)
    const roam = global.LandlordRoam;
    if (roam) {
      const st =
        (typeof roam.getState === 'function' && roam.getState()) ||
        (typeof roam.getPose === 'function' && roam.getPose()) ||
        roam.state ||
        roam.landlord;
      if (st) {
        const x = Number.isFinite(st.worldX) ? st.worldX : Number.isFinite(st.x) ? st.x : null;
        const y = Number.isFinite(st.worldY) ? st.worldY : Number.isFinite(st.y) ? st.y : null;
        if (x !== null && y !== null) {
          return {
            x,
            y,
            screenX: Number.isFinite(st.screenX) ? st.screenX : null,
            screenY: Number.isFinite(st.screenY) ? st.screenY : null,
            buildingId: st.buildingId || st.currentBuildingId || null,
            floor: Number.isFinite(st.floor) ? st.floor : null,
            unitId: st.unitId || st.roomId || null,
            indoor: Boolean(st.indoor || st.mode === 'indoor' || st.buildingId),
          };
        }
      }
    }

    // Kiểm tra TownEngine.landlord / player / hero
    const engine = global.TownEngine;
    if (engine && typeof engine === 'object') {
      const actor =
        engine.landlord ||
        engine.player ||
        engine.character ||
        engine.state?.landlord ||
        engine.state?.player;
      if (actor) {
        const x = Number.isFinite(actor.worldX)
          ? actor.worldX
          : Number.isFinite(actor.wx)
            ? actor.wx
            : Number.isFinite(actor.x)
              ? actor.x
              : null;
        const y = Number.isFinite(actor.worldY)
          ? actor.worldY
          : Number.isFinite(actor.wy)
            ? actor.wy
            : Number.isFinite(actor.y)
              ? actor.y
              : null;
        if (x !== null && y !== null) {
          return {
            x,
            y,
            screenX: Number.isFinite(actor.screenX) ? actor.screenX : null,
            screenY: Number.isFinite(actor.screenY) ? actor.screenY : null,
            buildingId: actor.buildingId || actor.currentBuildingId || null,
            floor: Number.isFinite(actor.floor) ? actor.floor : null,
            unitId: actor.unitId || actor.roomId || null,
            indoor: Boolean(actor.indoor || actor.mode === 'indoor' || actor.buildingId),
          };
        }
      }
    }

    // Fallback global landlord nếu building.js khai báo trực tiếp
    const fallbackActor = global.landlord || global.Landlord;
    if (fallbackActor && Number.isFinite(fallbackActor.x) && Number.isFinite(fallbackActor.y)) {
      return {
        x: fallbackActor.x,
        y: fallbackActor.y,
        screenX: Number.isFinite(fallbackActor.screenX) ? fallbackActor.screenX : null,
        screenY: Number.isFinite(fallbackActor.screenY) ? fallbackActor.screenY : null,
        buildingId: fallbackActor.buildingId || null,
        floor: Number.isFinite(fallbackActor.floor) ? fallbackActor.floor : null,
        unitId: fallbackActor.unitId || fallbackActor.roomId || null,
        indoor: Boolean(fallbackActor.indoor || fallbackActor.buildingId),
      };
    }

    return null;
  }

  function worldToScreen(wx, wy) {
    if (typeof customProviders.worldToScreen === 'function') {
      const p = customProviders.worldToScreen(wx, wy);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }

    const engine = global.TownEngine;
    if (engine) {
      if (typeof engine.worldToScreen === 'function') {
        const p = engine.worldToScreen(wx, wy);
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
      }
      if (typeof engine.toScreen === 'function') {
        const p = engine.toScreen(wx, wy);
        if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
      }
    }

    if (global.HighriseRender && typeof global.HighriseRender.worldToScreen === 'function') {
      const p = global.HighriseRender.worldToScreen(wx, wy);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }

    const canvas = findMainCanvas();
    const w = canvas ? canvas.clientWidth : global.innerWidth;
    const h = canvas ? canvas.clientHeight : global.innerHeight;
    const cam = engine?.camera || global.camera || null;

    if (cam && typeof cam === 'object') {
      const zoom = Number.isFinite(cam.zoom) ? cam.zoom : Number.isFinite(cam.scale) ? cam.scale : 1;
      const cx = Number.isFinite(cam.x) ? cam.x : 0;
      const cy = Number.isFinite(cam.y) ? cam.y : 0;

      // Nhận diện quy ước camera center-origin vs top-left offset
      if (cam.mode === 'offset' || Number.isFinite(cam.offsetX)) {
        const ox = Number.isFinite(cam.offsetX) ? cam.offsetX : cx;
        const oy = Number.isFinite(cam.offsetY) ? cam.offsetY : cy;
        return { x: wx * zoom + ox, y: wy * zoom + oy, zoom };
      }
      return {
        x: (wx - cx) * zoom + w * 0.5,
        y: (wy - cy) * zoom + h * 0.5,
        zoom,
      };
    }

    return { x: wx, y: wy, zoom: 1 };
  }

  // ==========================================================================
  // 6. QUÉT TẤT CẢ CĂN HỘ, BIỆT THỰ, CƯ DÂN & 9 KHU TIỆN ÍCH
  // ==========================================================================
  function estimateHighriseUnitDoorPos(building, unit) {
    // Ưu tiên tọa độ chính xác từ HighriseRender / LandlordRoam nếu có
    if (global.HighriseRender && typeof global.HighriseRender.getUnitDoorPos === 'function') {
      const p = global.HighriseRender.getUnitDoorPos(building.id, unit.unitId || unit.id);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }
    if (global.LandlordRoam && typeof global.LandlordRoam.getUnitDoorPos === 'function') {
      const p = global.LandlordRoam.getUnitDoorPos(building.id, unit.unitId || unit.id);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return p;
    }

    const base = building.plot?.worldPos || { x: 1200, y: 420 };
    const fpWidth = building.plot?.footprint?.width || 240;
    const floorHeight = 68;
    const sameFloorUnits = (building.units || []).filter((u) => u.floor === unit.floor);
    const idx = Math.max(0, sameFloorUnits.findIndex((u) => (u.unitId || u.id) === (unit.unitId || unit.id)));
    const count = Math.max(1, sameFloorUnits.length);

    const spread = fpWidth * 0.62;
    const offsetX = count === 1 ? 0 : (idx / (count - 1) - 0.5) * spread;
    const offsetY = -(unit.floor * floorHeight);

    return {
      x: base.x + offsetX,
      y: base.y + offsetY,
    };
  }

  function scanRoomTargets() {
    const targets = [];

    // A. Toàn bộ căn hộ từ HighriseCore (3 tòa chung cư cao tầng)
    if (global.HighriseCore && typeof global.HighriseCore.getAllBuildings === 'function') {
      const buildings = global.HighriseCore.getAllBuildings();
      buildings.forEach((b) => {
        if (!b.unlocked) return;
        (b.units || []).forEach((u) => {
          const pos = estimateHighriseUnitDoorPos(b, u);
          targets.push({
            kind: 'room',
            source: 'highrise',
            id: `hr:${b.id}:${u.unitId}`,
            buildingId: b.id,
            buildingName: b.shortName || b.name,
            unitId: u.unitId,
            roomCode: u.roomCode,
            label: `${u.roomCode} · ${b.shortName || b.name}`,
            floor: u.floor,
            x: pos.x,
            y: pos.y,
            pendingCoins: Math.floor(u.pendingCoins || 0),
            comfortScore: u.comfortScore || 0,
            hourlyRent: u.actualHourlyRent || u.listedHourlyRent || 0,
            tenantCount: u.tenantCount || 0,
            maxTenants: u.maxTenants || 1,
            raw: u,
          });
        });
      });
    }

    // B. Biệt thự & Căn phòng Khu Phố Cũ từ TownEngine / building.js
    const engine = global.TownEngine;
    const oldPools = [
      engine?.villas,
      engine?.rooms,
      engine?.houses,
      engine?.apartments,
      engine?.state?.villas,
      engine?.state?.rooms,
      global.BuildingState?.rooms,
    ];

    const seenOld = new Set();
    oldPools.forEach((pool) => {
      if (!pool) return;
      const list = Array.isArray(pool) ? pool : Object.values(pool);
      list.forEach((item, idx) => {
        if (!item || typeof item !== 'object') return;
        const id = String(item.id || item.roomId || item.code || `villa_${idx}`);
        if (seenOld.has(id)) return;

        const door = item.doorPos || item.entrancePos || item.worldPos || item;
        const x = Number.isFinite(door.x) ? door.x : Number.isFinite(item.x) ? item.x : null;
        const y = Number.isFinite(door.y) ? door.y : Number.isFinite(item.y) ? item.y : null;
        if (x === null || y === null) return;

        seenOld.add(id);
        const pending = Math.floor(
          Number(item.pendingCoins ?? item.pendingRent ?? item.uncollectedRent ?? item.coinsReady ?? item.rentReady ?? 0)
        );
        const name = item.name || item.label || item.roomCode || `Biệt thự ${idx + 1}`;
        targets.push({
          kind: 'room',
          source: 'town_villa',
          id: `villa:${id}`,
          villaId: id,
          roomCode: item.roomCode || name,
          label: name,
          floor: Number.isFinite(item.floor) ? item.floor : 0,
          x,
          y,
          pendingCoins: Math.max(0, pending),
          comfortScore: Number(item.comfort || item.comfortScore || 0),
          hourlyRent: Number(item.rentPerHour || item.hourlyRent || item.rent || 0),
          tenantCount: Array.isArray(item.tenants) ? item.tenants.length : item.resident ? 1 : 0,
          maxTenants: Number(item.maxTenants) || 1,
          raw: item,
        });
      });
    });

    // C. Phòng đăng ký tùy chỉnh
    customProviders.rooms.forEach((r) => {
      if (r && Number.isFinite(r.x) && Number.isFinite(r.y)) {
        targets.push({ kind: 'room', source: 'custom', ...r });
      }
    });

    return targets;
  }

  function scanResidentTargets() {
    const targets = [];
    const seen = new Set();

    // A. Cư dân đang đi dạo ngoài đường phố, công viên, hành lang (TownEngine / ResidentLife / Residents)
    const pools = [
      global.TownEngine?.residents,
      global.TownEngine?.npcs,
      global.TownEngine?.walkers,
      global.TownEngine?.state?.residents,
      global.ResidentLife?.getWalkers?.(),
      global.ResidentLife?.residents,
      global.Residents?.getAll?.(),
      global.Residents?.list,
    ];

    pools.forEach((pool) => {
      if (!pool) return;
      const list = Array.isArray(pool) ? pool : Object.values(pool);
      list.forEach((r, idx) => {
        if (!r || typeof r !== 'object') return;
        const pos = r.worldPos || r.pos || r;
        const x = Number.isFinite(pos.x) ? pos.x : Number.isFinite(r.x) ? r.x : null;
        const y = Number.isFinite(pos.y) ? pos.y : Number.isFinite(r.y) ? r.y : null;
        if (x === null || y === null) return;

        const id = String(r.id || r.residentId || `town_res_${idx}`);
        if (seen.has(id)) return;
        seen.add(id);

        targets.push({
          kind: 'resident',
          source: 'town',
          id,
          name: r.name || r.displayName || `Cư dân ${idx + 1}`,
          job: r.job || r.role || r.occupation || '',
          rank: r.rank || 'D',
          roomId: r.roomId || r.unitId || null,
          buildingId: r.buildingId || null,
          floor: Number.isFinite(r.floor) ? r.floor : 0,
          archetypeId: r.archetypeId || null,
          happiness: Number.isFinite(r.happiness) ? r.happiness : 85,
          x,
          y,
          raw: r,
        });
      });
    });

    // B. Cư dân đang sinh hoạt trong các căn hộ cao tầng (HighriseCore)
    if (global.HighriseCore && typeof global.HighriseCore.getAllBuildings === 'function') {
      const buildings = global.HighriseCore.getAllBuildings();
      buildings.forEach((b) => {
        if (!b.unlocked) return;
        (b.units || []).forEach((u) => {
          const doorPos = estimateHighriseUnitDoorPos(b, u);
          (u.tenants || []).forEach((t, tIdx) => {
            const id = String(t.id || `${u.unitId}_t${tIdx}`);
            if (seen.has(id)) return;
            seen.add(id);
            targets.push({
              kind: 'resident',
              source: 'highrise',
              id,
              name: t.name || 'Cư dân',
              job: t.job || '',
              rank: t.rank || 'D',
              roomId: u.roomCode,
              unitId: u.unitId,
              buildingId: b.id,
              buildingName: b.shortName || b.name,
              floor: u.floor,
              isCouple: u.isCoupleOccupied,
              archetypeId: t.archetypeId || null,
              happiness: Number.isFinite(t.happiness) ? t.happiness : 85,
              x: doorPos.x + (tIdx === 0 ? 18 : -18),
              y: doorPos.y - 6,
              raw: t,
            });
          });
        });
      });
    }

    // C. Cư dân đăng ký tùy chỉnh
    customProviders.residents.forEach((r) => {
      if (r && Number.isFinite(r.x) && Number.isFinite(r.y) && !seen.has(r.id)) {
        seen.add(r.id);
        targets.push({ kind: 'resident', source: 'custom', ...r });
      }
    });

    return targets;
  }

  function matchFacilityDef(rawObjOrKey) {
    const rawStr =
      typeof rawObjOrKey === 'string'
        ? rawObjOrKey
        : [rawObjOrKey?.id, rawObjOrKey?.key, rawObjOrKey?.type, rawObjOrKey?.name, rawObjOrKey?.label]
            .filter(Boolean)
            .join(' ');
    const norm = normalizeText(rawStr);
    if (!norm) return null;

    for (const def of PUBLIC_FACILITIES) {
      if (def.id === norm || def.aliases.some((a) => norm.includes(normalizeText(a)))) {
        return def;
      }
    }
    return null;
  }

  function syncFacilityStatesFromGame() {
    const discoveredPositions = {};

    // 1. Đồng bộ từ HighriseCore (Quán Ăn, Siêu Thị, Phòng Gym)
    if (global.HighriseCore && typeof global.HighriseCore.getSummary === 'function') {
      const hrAmenities = global.HighriseCore.getSummary().amenities || {};
      PUBLIC_FACILITIES.forEach((def) => {
        if (!def.highriseAmenityId) return;
        const ha = hrAmenities[def.highriseAmenityId];
        if (!ha) return;
        if (ha.worldPos && Number.isFinite(ha.worldPos.x) && Number.isFinite(ha.worldPos.y)) {
          discoveredPositions[def.id] = { x: ha.worldPos.x, y: ha.worldPos.y };
        }
        const st = store.facilities[def.id];
        if (ha.unlocked && (!st.unlocked || ha.level > st.level)) {
          st.unlocked = true;
          st.level = clamp(Number(ha.level) || 1, 1, def.levels.length - 1);
        }
      });
    }

    // 2. Đồng bộ từ TownEngine / HighriseRender (cả Khu Phố Cũ lẫn Chân Tòa Cao Tầng)
    const engine = global.TownEngine;
    const pools = [
      engine?.publicBuildings,
      engine?.utilities,
      engine?.amenities,
      engine?.facilities,
      engine?.landmarks,
      engine?.buildings,
      engine?.state?.publicBuildings,
      engine?.state?.utilities,
      global.HighriseRender?.amenities,
      global.HighriseRender?.facilities,
    ];

    pools.forEach((pool) => {
      if (!pool) return;
      const items = Array.isArray(pool)
        ? pool
        : Object.entries(pool).map(([k, v]) => (v && typeof v === 'object' ? { key: k, ...v } : null));

      items.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const def = matchFacilityDef(item);
        if (!def) return;

        const pos = item.doorPos || item.entrancePos || item.worldPos || item;
        if (Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
          discoveredPositions[def.id] = { x: pos.x, y: pos.y };
        }

        const st = store.facilities[def.id];
        const extLevel = Number(item.level);
        const extUnlocked =
          item.unlocked !== undefined
            ? Boolean(item.unlocked)
            : item.built !== undefined
              ? Boolean(item.built)
              : Number.isFinite(extLevel) && extLevel > 0;

        if (extUnlocked && !st.unlocked) {
          st.unlocked = true;
          st.level = clamp(Number.isFinite(extLevel) && extLevel > 0 ? extLevel : 1, 1, def.levels.length - 1);
        } else if (Number.isFinite(extLevel) && extLevel > st.level) {
          st.level = clamp(extLevel, 0, def.levels.length - 1);
        }
      });
    });

    // 3. Tiện ích đăng ký tùy chỉnh
    customProviders.amenities.forEach((item) => {
      const def = matchFacilityDef(item);
      if (def && Number.isFinite(item.x) && Number.isFinite(item.y)) {
        discoveredPositions[def.id] = { x: item.x, y: item.y };
      }
    });

    return discoveredPositions;
  }

  function scanAmenityTargets() {
    const posMap = syncFacilityStatesFromGame();
    return PUBLIC_FACILITIES.map((def) => {
      const st = store.facilities[def.id];
      const pos = posMap[def.id] || def.defaultPos;
      const lv = st.unlocked ? clamp(st.level || 1, 1, def.levels.length - 1) : 0;
      const curCfg = def.levels[lv] || def.levels[0];
      return {
        kind: 'amenity',
        id: def.id,
        name: def.name,
        zone: def.zone,
        icon: def.icon,
        accent: def.accent,
        unlocked: Boolean(st.unlocked),
        level: lv,
        maxLevel: def.levels.length - 1,
        tierTitle: curCfg.title,
        x: pos.x,
        y: pos.y,
        floor: 0,
        def,
        runtime: st,
      };
    });
  }

  // ==========================================================================
  // 7. TRẠNG THÁI TƯƠNG TÁC HIỆN TẠI & CỬA SỔ HÚT XU / X2
  // ==========================================================================
  const interactState = {
    landlord: null,
    activeTarget: null,      // Đối tượng gần nhất hiện tại (room | resident | amenity)
    secondaryResident: null, // Cư dân đứng cùng phòng nếu Chủ nhà đang ở ngay cửa phòng
    recentDoubleOffers: new Map(), // roomId -> { baseCoins, expiresAt, claimed, label }
    activeModal: null,       // null | { type: 'room'|'resident'|'amenity', payload }
    lastHudActionAt: 0,
    externalRenderUsed: false,
  };

  function getValidDoubleOffer(roomId) {
    const offer = interactState.recentDoubleOffers.get(roomId);
    if (!offer) return null;
    if (offer.claimed || Date.now() > offer.expiresAt) {
      interactState.recentDoubleOffers.delete(roomId);
      return null;
    }
    return offer;
  }

  // ==========================================================================
  // 8. HỆ THỐNG HIỆU ỨNG CANVAS: VÒNG ÁNH SÁNG PASTEL & ĐỒNG XU BAY LẤP LÁNH
  // ==========================================================================
  const fxCoins = [];
  const fxSparkles = [];
  const fxFloatTexts = [];
  let overlayCanvas = null;
  let overlayCtx = null;

  function ensureOverlayCanvas() {
    if (overlayCanvas && document.body.contains(overlayCanvas)) return overlayCanvas;
    overlayCanvas = document.createElement('canvas');
    overlayCanvas.id = OVERLAY_CANVAS_ID;
    overlayCanvas.className = 'li-overlay-canvas';
    document.body.appendChild(overlayCanvas);
    overlayCtx = overlayCanvas.getContext('2d');
    return overlayCanvas;
  }

  function spawnCoinMagnetBurst(fromWorld, amount) {
    const count = clamp(Math.ceil(amount / 12) + 4, 5, 11);
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      fxCoins.push({
        startX: fromWorld.x + Math.cos(angle) * (10 + Math.random() * 14),
        startY: fromWorld.y - 12 + Math.sin(angle) * 8,
        ctrlOffsetX: (Math.random() - 0.5) * 65,
        ctrlOffsetY: -36 - Math.random() * 34,
        progress: -i * 0.06,
        speed: 0.036 + Math.random() * 0.012,
        size: 6 + Math.random() * 2.5,
      });
    }
    spawnSparkles(fromWorld.x, fromWorld.y - 10, '#F5D08A', 10);
  }

  function spawnSparkles(wx, wy, color = '#F5D08A', count = 8) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 1.8;
      fxSparkles.push({
        x: wx + (Math.random() - 0.5) * 18,
        y: wy + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.6,
        life: 1,
        decay: 0.025 + Math.random() * 0.018,
        size: 3 + Math.random() * 3.5,
        color,
      });
    }
  }

  function spawnFloatingText(wx, wy, text, color = '#523B31', bg = '#FFFDF9') {
    fxFloatTexts.push({
      x: wx,
      y: wy - 26,
      vy: -0.75,
      life: 1,
      text,
      color,
      bg,
    });
  }

  function getRingTheme(target) {
    if (!target) {
      return {
        inner: 'rgba(250, 246, 240, 0.52)',
        outer: 'rgba(168, 198, 159, 0.14)',
        stroke: 'rgba(168, 198, 159, 0.72)',
      };
    }
    if (target.kind === 'room') {
      return {
        inner: 'rgba(255, 244, 214, 0.62)',
        outer: 'rgba(230, 184, 115, 0.16)',
        stroke: 'rgba(224, 169, 88, 0.85)',
      };
    }
    if (target.kind === 'resident') {
      return {
        inner: 'rgba(255, 232, 235, 0.62)',
        outer: 'rgba(244, 194, 194, 0.16)',
        stroke: 'rgba(222, 138, 154, 0.85)',
      };
    }
    return {
      inner: 'rgba(233, 245, 230, 0.62)',
      outer: 'rgba(168, 198, 159, 0.18)',
      stroke: 'rgba(128, 174, 119, 0.85)',
    };
  }

  function drawFourPointStar(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const rad = i % 2 === 0 ? r : r * 0.35;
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

  function renderEffectsToContext(ctx, now) {
    const landlord = interactState.landlord;

    // 1. Vòng tròn ánh sáng pastel dịu nhẹ dưới chân Chủ nhà
    if (landlord) {
      const screenPos =
        Number.isFinite(landlord.screenX) && Number.isFinite(landlord.screenY)
          ? { x: landlord.screenX, y: landlord.screenY, zoom: 1 }
          : worldToScreen(landlord.x, landlord.y);

      const z = clamp(screenPos.zoom || 1, 0.55, 2.2);
      const pulse = 1 + Math.sin(now * 0.0045) * 0.06;
      const rx = 25 * z * pulse;
      const ry = 13.5 * z * pulse;
      const theme = getRingTheme(interactState.activeTarget);

      ctx.save();
      ctx.translate(screenPos.x, screenPos.y + 4 * z);

      // Quầng sáng tỏa mềm (ellipse isometric dịu mắt)
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      grad.addColorStop(0, theme.inner);
      grad.addColorStop(0.68, theme.outer);
      grad.addColorStop(1, 'rgba(255, 253, 249, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();

      // Vòng viền nét pastel mảnh xoay nhẹ khi phát hiện đối tượng
      ctx.strokeStyle = theme.stroke;
      ctx.lineWidth = interactState.activeTarget ? 2.1 : 1.5;
      if (interactState.activeTarget) {
        ctx.setLineDash([5, 4]);
        ctx.lineDashOffset = -(now * 0.015);
      }
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.78, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Đồng xu hút bay vào Chủ nhà theo đường cong mượt
    for (let i = fxCoins.length - 1; i >= 0; i -= 1) {
      const c = fxCoins[i];
      c.progress += c.speed;
      if (c.progress < 0) continue;

      if (c.progress >= 1) {
        if (landlord) {
          spawnSparkles(landlord.x, landlord.y - 16, '#F4C97A', 3);
        }
        fxCoins.splice(i, 1);
        continue;
      }

      const targetW = landlord || { x: c.startX, y: c.startY - 30 };
      const t = c.progress;
      const inv = 1 - t;
      const midX = (c.startX + targetW.x) * 0.5 + c.ctrlOffsetX;
      const midY = (c.startY + targetW.y) * 0.5 + c.ctrlOffsetY;
      const wx = inv * inv * c.startX + 2 * inv * t * midX + t * t * targetW.x;
      const wy = inv * inv * c.startY + 2 * inv * t * midY + t * t * (targetW.y - 16);

      const sp = worldToScreen(wx, wy);
      const r = c.size * (0.9 + 0.25 * Math.sin(t * Math.PI));

      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.fillStyle = '#F6D383';
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ánh sáng lấp lánh trên đồng xu
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.arc(-r * 0.28, -r * 0.28, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Hạt sao lấp lánh nhẹ
    for (let i = fxSparkles.length - 1; i >= 0; i -= 1) {
      const s = fxSparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= s.decay;
      if (s.life <= 0) {
        fxSparkles.splice(i, 1);
        continue;
      }
      const sp = worldToScreen(s.x, s.y);
      drawFourPointStar(ctx, sp.x, sp.y, s.size * s.life, s.color, s.life);
    }

    // 4. Nhãn nổi nhẹ (+Xu / +Tim)
    for (let i = fxFloatTexts.length - 1; i >= 0; i -= 1) {
      const f = fxFloatTexts[i];
      f.y += f.vy;
      f.life -= 0.018;
      if (f.life <= 0) {
        fxFloatTexts.splice(i, 1);
        continue;
      }
      const sp = worldToScreen(f.x, f.y);
      ctx.save();
      ctx.globalAlpha = clamp(f.life * 1.4, 0, 1);
      ctx.font = '700 12px "Nunito", "Quicksand", system-ui, sans-serif';
      const tw = ctx.measureText(f.text).width;
      const padX = 8;
      const boxW = tw + padX * 2;
      const boxH = 22;

      ctx.fillStyle = f.bg;
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, sp.x - boxW / 2, sp.y - boxH / 2, boxW, boxH, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = f.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, sp.x, sp.y + 0.5);
      ctx.restore();
    }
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

  function syncOverlayCanvasBounds() {
    const canvas = ensureOverlayCanvas();
    const main = findMainCanvas();
    const rect = main
      ? main.getBoundingClientRect()
      : { left: 0, top: 0, width: global.innerWidth, height: global.innerHeight };

    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));

    canvas.style.left = `${rect.left}px`;
    canvas.style.top = `${rect.top}px`;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    if (overlayCtx) {
      overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      overlayCtx.clearRect(0, 0, w, h);
    }
  }

  // ==========================================================================
  // 9. TƯƠNG TÁC 1: TỰ ĐỘNG HÚT XU TRƯỚC CỬA PHÒNG / BIỆT THỰ & THU X2 / NÂNG CẤP
  // ==========================================================================
  function autoCollectRoomRent(roomTarget) {
    if (!roomTarget || roomTarget.pendingCoins <= 0) return 0;

    let collected = 0;

    if (roomTarget.source === 'highrise' && global.HighriseCore) {
      const res = global.HighriseCore.collectUnitRent(roomTarget.buildingId, roomTarget.unitId, {
        multiplier: 1,
      });
      if (res && res.ok) {
        collected = res.amount;
      }
    } else if (roomTarget.source === 'town_villa' && roomTarget.raw) {
      const raw = roomTarget.raw;
      const amt = Math.floor(
        Number(raw.pendingCoins ?? raw.pendingRent ?? raw.uncollectedRent ?? raw.coinsReady ?? raw.rentReady ?? 0)
      );
      if (amt > 0) {
        if (global.TownEngine && typeof global.TownEngine.collectRoomRent === 'function') {
          global.TownEngine.collectRoomRent(roomTarget.villaId);
        } else {
          if ('pendingCoins' in raw) raw.pendingCoins = 0;
          if ('pendingRent' in raw) raw.pendingRent = 0;
          if ('uncollectedRent' in raw) raw.uncollectedRent = 0;
          if ('coinsReady' in raw) raw.coinsReady = 0;
          if ('rentReady' in raw) raw.rentReady = 0;
          addCoins(amt, `Thu tiền ${roomTarget.roomCode}`);
        }
        collected = amt;
      }
    } else if (typeof roomTarget.onCollect === 'function') {
      collected = Number(roomTarget.onCollect(1)) || 0;
    }

    if (collected > 0) {
      roomTarget.pendingCoins = 0;
      store.stats.autoCollectedCoins += collected;
      saveStore();

      // Lưu cửa sổ cho phép bấm [Space] giải 1 từ SRS để nhận thêm phần x2
      interactState.recentDoubleOffers.set(roomTarget.id, {
        baseCoins: collected,
        expiresAt: Date.now() + DOUBLE_OFFER_WINDOW_MS,
        claimed: false,
        label: roomTarget.roomCode,
      });

      spawnCoinMagnetBurst({ x: roomTarget.x, y: roomTarget.y }, collected);
      spawnFloatingText(roomTarget.x, roomTarget.y, `+${collected.toLocaleString('vi-VN')} xu`, '#523B31', '#FFF6DC');
    }

    return collected;
  }

  function triggerDoubleRentSRS(roomTarget) {
    if (!roomTarget) return;

    // Nếu phòng vẫn còn xu chưa hút, hút trước rồi mở x2
    if (roomTarget.pendingCoins > 0) {
      autoCollectRoomRent(roomTarget);
    }

    const offer = getValidDoubleOffer(roomTarget.id);
    if (!offer) {
      toast(`${roomTarget.roomCode} chưa có tiền thuê mới để nhân đôi.`, '');
      return;
    }

    const bonusCoins = offer.baseCoins;
    if (!global.SRS || typeof global.SRS.openQuickChallenge !== 'function') {
      offer.claimed = true;
      addCoins(bonusCoins, `Thu x2 ${roomTarget.roomCode}`);
      renderBottomActionBar(true);
      return;
    }

    global.SRS.openQuickChallenge({
      title: `Giải 1 từ SRS để Thu x2 tiền thuê ${roomTarget.roomCode} (+${bonusCoins.toLocaleString('vi-VN')} xu)`,
      count: 1,
      onSuccess: () => {
        offer.claimed = true;
        store.stats.doubleBonusCoins += bonusCoins;
        saveStore();
        addCoins(bonusCoins, `Thưởng x2 tiền thuê ${roomTarget.roomCode}`);
        const p = interactState.landlord || { x: roomTarget.x, y: roomTarget.y };
        spawnSparkles(p.x, p.y - 14, '#E6B873', 14);
        spawnFloatingText(p.x, p.y - 8, `x2 +${bonusCoins.toLocaleString('vi-VN')} xu!`, '#523B31', '#EBF5E6');
        renderBottomActionBar(true);
      },
      onCancel: () => {
        toast('Bạn có thể bấm [Space] lại bất cứ lúc nào khi còn đứng trước cửa nhé.');
      },
    });
  }

  function openRoomUpgradeModal(roomTarget) {
    if (!roomTarget) return;

    // Căn hộ thuộc 3 Tòa Chung Cư Cao Tầng (HighriseCore)
    if (roomTarget.source === 'highrise' && global.HighriseCore) {
      const snap = global.HighriseCore.getUnitSnapshot(roomTarget.buildingId, roomTarget.unitId);
      if (!snap) return;

      interactState.activeModal = { type: 'room', payload: roomTarget };
      const rankBadges = ['D', 'C', 'B', 'A']
        .map((rk) => {
          const ok = snap.rankEligibility?.[rk]?.unlocked;
          return `<span class="li-chip ${ok ? 'is-sage' : 'is-muted'}">Hạng ${rk} ${ok ? '✓' : '·'}</span>`;
        })
        .join('');

      const slotsHtml = snap.slots
        .map((slot) => {
          const next = slot.nextTier;
          const discountCost = next ? Math.round(next.cost * 0.75) : 0;
          return `
            <div class="li-row-card">
              <div class="li-row-head">
                <div class="li-row-title">
                  <span class="li-icon-badge">${slot.icon}</span>
                  <div>
                    <div class="li-item-name">${escapeHtml(slot.name)} <span class="li-lv-tag">Lv.${slot.level}/${slot.maxLevel}</span></div>
                    <div class="li-item-sub">${escapeHtml(slot.currentTier.tierName)}</div>
                  </div>
                </div>
                ${
                  slot.isMaxed
                    ? `<span class="li-chip is-sage">Tối đa ★</span>`
                    : `<div class="li-delta-pill">+${slot.deltaComfort} Tiện nghi · +${slot.deltaRentPerHour} xu/h</div>`
                }
              </div>
              ${
                next
                  ? `
                <div class="li-row-actions">
                  <button class="li-btn li-btn-soft" type="button" data-hr-upg="normal" data-slot="${slot.id}">
                    Nâng Lv.${next.level} (${next.cost.toLocaleString('vi-VN')} xu)
                  </button>
                  <button class="li-btn li-btn-sage" type="button" data-hr-upg="srs" data-slot="${slot.id}">
                    Giải ${next.vocabCount} từ SRS (-25% · ${discountCost.toLocaleString('vi-VN')} xu)
                  </button>
                </div>
              `
                  : ''
              }
            </div>
          `;
        })
        .join('');

      openModalShell({
        icon: '🏠',
        title: `${snap.roomCode} · ${snap.buildingName}`,
        subtitle: `${snap.unitTypeLabel} · Tiện nghi ${snap.comfortScore} · ${snap.actualHourlyRent || snap.listedHourlyRent} xu/giờ`,
        bodyHtml: `
          <div class="li-stat-strip">
            <div class="li-stat-box"><span>Hoàn thiện</span><strong>${snap.completionPercent}%</strong></div>
            <div class="li-stat-box"><span>Cư dân</span><strong>${snap.tenantCount}/${snap.maxTenants}</strong></div>
            <div class="li-stat-box"><span>Xu hiện có</span><strong>${getCoins().toLocaleString('vi-VN')}</strong></div>
          </div>
          <div class="li-rank-line">
            <span class="li-muted-label">Hạng cư dân đón được:</span>
            <div class="li-chip-row">${rankBadges}</div>
          </div>
          <div class="li-scroll-list">${slotsHtml}</div>
        `,
        onBind: (bodyEl) => {
          bodyEl.querySelectorAll('[data-hr-upg]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const mode = btn.dataset.hrUpg;
              const slotId = btn.dataset.slot;
              const onAfterUpgrade = (res) => {
                if (!res || !res.ok) {
                  if (res && !res.cancelled && res.reason) toast(res.reason, 'peach');
                  return;
                }
                toast(`Đã nâng cấp nội thất ${snap.roomCode} lên Lv.${res.newLevel}!`, 'sage');
                // Gửi ngữ cảnh cho SliceOfLifeData nếu nâng Điều hòa / Giường / Bếp / Bàn
                if (global.SliceOfLifeData && typeof global.SliceOfLifeData.recordUpgradeContext === 'function') {
                  global.SliceOfLifeData.recordUpgradeContext({
                    roomId: snap.roomCode,
                    itemType: slotId,
                    level: res.newLevel,
                    resident: snap.tenants?.[0] || undefined,
                  });
                }
                spawnSparkles(roomTarget.x, roomTarget.y - 12, '#A8C69F', 12);
                openRoomUpgradeModal(roomTarget);
              };

              if (mode === 'srs') {
                const initRes = global.HighriseCore.upgradeFurnitureWithVocab(
                  roomTarget.buildingId,
                  roomTarget.unitId,
                  slotId,
                  onAfterUpgrade
                );
                if (initRes && !initRes.ok && initRes.reason) toast(initRes.reason, 'peach');
              } else {
                const res = global.HighriseCore.upgradeFurniture(roomTarget.buildingId, roomTarget.unitId, slotId);
                onAfterUpgrade(res);
              }
            });
          });
        },
      });
      return;
    }

    // Biệt thự / Phòng Khu Phố Cũ
    if (global.TownEngine && typeof global.TownEngine.openRoomUpgrade === 'function') {
      global.TownEngine.openRoomUpgrade(roomTarget.villaId || roomTarget.raw);
      return;
    }

    const raw = roomTarget.raw || {};
    const curLv = clamp(Number(raw.level || raw.furnitureLevel || 1), 1, 10);
    const nextCost = Math.round(120 * Math.pow(1.45, curLv - 1));
    const discountCost = Math.round(nextCost * 0.75);

    interactState.activeModal = { type: 'room', payload: roomTarget };
    openModalShell({
      icon: '🏡',
      title: `${roomTarget.label}`,
      subtitle: `Nội thất hiện tại Lv.${curLv} · Tiền thuê ${roomTarget.hourlyRent || 20} xu/giờ`,
      bodyHtml: `
        <div class="li-stat-strip">
          <div class="li-stat-box"><span>Cấp phòng</span><strong>Lv.${curLv}</strong></div>
          <div class="li-stat-box"><span>Xu hiện có</span><strong>${getCoins().toLocaleString('vi-VN')}</strong></div>
          <div class="li-stat-box"><span>Thưởng thuê</span><strong>+15% / cấp</strong></div>
        </div>
        <div class="li-row-card">
          <div class="li-item-name">Nâng cấp nội thất lên Lv.${curLv + 1}</div>
          <div class="li-item-sub" style="margin-top:4px;">Làm mới không gian phòng ấm cúng hơn, tăng ngay tiền thuê và độ hài lòng cư dân.</div>
          <div class="li-row-actions" style="margin-top:12px;">
            <button class="li-btn li-btn-soft" type="button" id="liVillaUpgNormal">Nâng thường (${nextCost.toLocaleString('vi-VN')} xu)</button>
            <button class="li-btn li-btn-sage" type="button" id="liVillaUpgSrs">Giải 1 từ SRS (-25% · ${discountCost.toLocaleString('vi-VN')} xu)</button>
          </div>
        </div>
      `,
      onBind: (bodyEl) => {
        const applyVillaUpgrade = (cost) => {
          if (getCoins() < cost) {
            toast(`Cần ${cost.toLocaleString('vi-VN')} xu để nâng cấp phòng.`, 'peach');
            return;
          }
          addCoins(-cost, `Nâng nội thất ${roomTarget.label} Lv.${curLv + 1}`);
          raw.level = curLv + 1;
          if (Number.isFinite(raw.rentPerHour)) raw.rentPerHour = Math.round(raw.rentPerHour * 1.15);
          if (Number.isFinite(raw.hourlyRent)) raw.hourlyRent = Math.round(raw.hourlyRent * 1.15);
          if (global.CozyBridge) global.CozyBridge.emit('upgrade', { target: roomTarget, level: curLv + 1 });
          spawnSparkles(roomTarget.x, roomTarget.y - 12, '#A8C69F', 12);
          openRoomUpgradeModal(roomTarget);
        };

        bodyEl.querySelector('#liVillaUpgNormal')?.addEventListener('click', () => applyVillaUpgrade(nextCost));
        bodyEl.querySelector('#liVillaUpgSrs')?.addEventListener('click', () => {
          if (getCoins() < discountCost) {
            toast(`Cần ít nhất ${discountCost.toLocaleString('vi-VN')} xu sau giảm giá.`, 'peach');
            return;
          }
          if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
            global.SRS.openQuickChallenge({
              title: `Giải 1 từ SRS để nâng nội thất ${roomTarget.label} (-25%)`,
              count: 1,
              onSuccess: () => applyVillaUpgrade(discountCost),
            });
          } else {
            applyVillaUpgrade(discountCost);
          }
        });
      },
    });
  }

  // ==========================================================================
  // 10. TƯƠNG TÁC 2: ĐỨNG CẠNH CƯ DÂN — THẺ TÂM SỰ / LƯU BÚT + QUÀ KỶ NIỆM
  // ==========================================================================
  function pickKeepsakeForResident(archetypeId, bondRecord) {
    const pool = KEEPSAKE_CATALOG[archetypeId] || KEEPSAKE_CATALOG.student;
    const ownedIds = new Set(bondRecord.keepsakes || []);
    const unowned = pool.filter((k) => !ownedIds.has(k.id));
    const source = unowned.length ? unowned : pool;
    return source[Math.floor(Math.random() * source.length)];
  }

  function getExternalStorySnippet(resident) {
    // Kết nối events.js (nếu game có nạp module cốt truyện chương 1-3)
    const ev = global.Events || global.ResidentEvents || global.StoryEvents;
    if (ev) {
      if (typeof ev.getResidentStory === 'function') {
        const s = ev.getResidentStory(resident.id, resident);
        if (s) return s;
      }
      if (typeof ev.getConfession === 'function') {
        const s = ev.getConfession(resident.id);
        if (s) return s;
      }
    }
    return null;
  }

  function openResidentConfessionModal(resident) {
    if (!resident) return;

    interactState.activeModal = { type: 'resident', payload: resident };

    // Lấy lịch trình 24h & nhật ký tâm sự từ SliceOfLifeData
    const sol = global.SliceOfLifeData;
    const activity = sol
      ? sol.getResidentActivity({
          id: resident.id,
          name: resident.name,
          job: resident.job,
          roomId: resident.roomId,
          isCouple: resident.isCouple,
          archetypeId: resident.archetypeId,
        })
      : {
          archetypeId: 'student',
          shortLabel: 'Cư dân',
          badgeIcon: '🌿',
          icon: '💬',
          label: 'Đang thư giãn quanh khu phố',
          timeFormatted: new Date().toTimeString().slice(0, 5),
          dialogue: 'Hôm nay thời tiết dịu mát quá, cảm ơn Chủ nhà đã ghé thăm trò chuyện nhé!',
        };

    const reviews = sol ? sol.getResidentReviews(resident.id, 3) : [];
    const unreadIds = reviews.filter((r) => !r.read).map((r) => r.id);
    if (sol && unreadIds.length) {
      sol.markReviewsRead(unreadIds);
    }

    const externalStory = getExternalStorySnippet(resident);
    const storyQuote =
      (externalStory && (externalStory.text || externalStory.content)) ||
      (reviews[0] && reviews[0].text) ||
      activity.dialogue;
    const storyTitle =
      (externalStory && externalStory.title) ||
      (reviews[0] && reviews[0].title) ||
      'Lời tâm sự hôm nay';

    const bond = getBondRecord(resident.id);
    const nextGoal = getNextBondThreshold(bond.level);
    const pct = bond.level >= 5 ? 100 : clamp(Math.round((bond.points / nextGoal) * 100), 0, 100);
    const dueCount = global.SRS && typeof global.SRS.getDueWords === 'function' ? global.SRS.getDueWords().length : 0;

    const recentNotesHtml = reviews.length
      ? `
        <div class="li-section-label">Lưu bút gần đây của ${escapeHtml(resident.name)}</div>
        <div class="li-note-list">
          ${reviews
            .map(
              (r) => `
            <div class="li-mini-note">
              <div class="li-mini-note-head">
                <span>${r.icon || '📝'} <strong>${escapeHtml(r.title)}</strong></span>
                <span class="li-muted-time">${escapeHtml(r.gameTimeLabel || '')}</span>
              </div>
              <p>${escapeHtml(r.text)}</p>
            </div>
          `
            )
            .join('')}
        </div>
      `
      : '';

    const residentKeepsakes = store.keepsakes.filter((k) => k.fromResidentId === resident.id);
    const keepsakeHtml = residentKeepsakes.length
      ? `
        <div class="li-keepsake-row">
          <span class="li-muted-label">Quà kỷ niệm đã nhận:</span>
          <div class="li-chip-row">
            ${residentKeepsakes
              .slice(0, 4)
              .map((k) => `<span class="li-chip is-cream" title="${escapeHtml(k.note)}">${k.icon} ${escapeHtml(k.name)}</span>`)
              .join('')}
          </div>
        </div>
      `
      : '';

    const hasExternalUi = Boolean(
      global.SliceOfLifeUI && typeof global.SliceOfLifeUI.openFeed === 'function'
    );

    openModalShell({
      icon: activity.badgeIcon || '💬',
      title: `${resident.name}`,
      subtitle: `${activity.shortLabel || 'Cư dân'}${resident.roomId ? ` · ${resident.roomId}` : ''} · ${activity.icon} ${activity.label}`,
      bodyHtml: `
        <div class="li-bond-card">
          <div class="li-bond-top">
            <span>💖 Gắn kết <strong>Lv.${bond.level}</strong></span>
            <span>${bond.points}${bond.level < 5 ? ` / ${nextGoal}` : ' (Tối đa)'} điểm</span>
          </div>
          <div class="li-progress-track">
            <div class="li-progress-fill" style="width:${pct}%"></div>
          </div>
        </div>

        <div class="li-confession-box">
          <div class="li-confession-title">✨ ${escapeHtml(storyTitle)}</div>
          <blockquote class="li-confession-quote">“${escapeHtml(storyQuote)}”</blockquote>
        </div>

        ${keepsakeHtml}
        ${recentNotesHtml}

        <div class="li-action-footer">
          <button class="li-btn li-btn-pink" type="button" id="liListenSrsBtn">
            📖 Lắng nghe & Giải 1 từ SRS ${dueCount > 0 ? `(${dueCount} từ đến hạn)` : '(Ôn tập)'}
          </button>
          ${
            hasExternalUi
              ? `<button class="li-btn li-btn-soft" type="button" id="liOpenFullDiaryBtn">Mở sổ Lưu bút</button>`
              : ''
          }
        </div>
      `,
      onBind: (bodyEl) => {
        bodyEl.querySelector('#liOpenFullDiaryBtn')?.addEventListener('click', () => {
          closeModal();
          global.SliceOfLifeUI.openFeed({ residentId: resident.id });
        });

        bodyEl.querySelector('#liListenSrsBtn')?.addEventListener('click', () => {
          const rewardAfterListen = () => {
            const gainPoints = 15;
            const prevLv = bond.level;
            bond.points += gainPoints;
            bond.level = calcBondLevel(bond.points);
            bond.talksCount += 1;
            bond.lastTalkAt = Date.now();

            const gift = pickKeepsakeForResident(activity.archetypeId, bond);
            const isNewGift = !bond.keepsakes.includes(gift.id);
            if (isNewGift) {
              bond.keepsakes.push(gift.id);
              store.keepsakes.unshift({
                id: gift.id,
                icon: gift.icon,
                name: gift.name,
                note: gift.note,
                fromResidentId: resident.id,
                fromResidentName: resident.name,
                receivedAt: Date.now(),
              });
            }

            const coinGift = 25 + bond.level * 10;
            store.stats.totalTalks += 1;
            saveStore();

            addCoins(coinGift, `Tâm sự cùng ${resident.name}`);
            addHappiness(4);

            const p = interactState.landlord || { x: resident.x, y: resident.y };
            spawnSparkles(p.x, p.y - 16, '#F4C2C2', 14);
            spawnFloatingText(resident.x, resident.y, `+${gainPoints} Gắn kết · ${gift.icon}`, '#523B31', '#FFF0F2');

            const levelUpMsg = bond.level > prevLv ? ` · Lên Gắn kết Lv.${bond.level}!` : '';
            toast(
              `${resident.name} tặng bạn ${gift.icon} ${gift.name} (+${gainPoints} gắn kết${levelUpMsg})`,
              'sage'
            );

            // Ghi nhận tương tác vào events.js nếu có hook
            const ev = global.Events || global.ResidentEvents;
            if (ev && typeof ev.onResidentTalked === 'function') {
              try {
                ev.onResidentTalked(resident.id, { bondLevel: bond.level, gift });
              } catch {
                /* An toàn */
              }
            }

            openResidentConfessionModal(resident);
          };

          if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
            global.SRS.openQuickChallenge({
              title: `Giải 1 từ vựng đến hạn để lắng nghe tâm sự của ${resident.name}`,
              count: 1,
              onSuccess: rewardAfterListen,
            });
          } else {
            rewardAfterListen();
          }
        });
      },
    });
  }

  // ==========================================================================
  // 11. TƯƠNG TÁC 3: TOÀN BỘ 9 KHU TIỆN ÍCH (XEM BUFF, NÂNG CẤP SRS, PHÁT VOUCHER)
  // ==========================================================================
  function syncFacilityUpgradeBackToGame(def, nextLevel) {
    // 1. Đồng bộ ngược về HighriseCore nếu là Quán Ăn / Siêu Thị / Phòng Gym
    if (def.highriseAmenityId && global.HighriseCore && typeof global.HighriseCore.configureAmenity === 'function') {
      global.HighriseCore.configureAmenity(def.highriseAmenityId, {
        unlocked: true,
        level: nextLevel,
      });
    }

    // 2. Đồng bộ ngược về TownEngine nếu có đối tượng tiện ích tương ứng
    const engine = global.TownEngine;
    if (engine) {
      const pools = [engine.publicBuildings, engine.utilities, engine.amenities, engine.facilities];
      pools.forEach((pool) => {
        if (!pool) return;
        const list = Array.isArray(pool) ? pool : Object.values(pool);
        list.forEach((item) => {
          if (item && matchFacilityDef(item)?.id === def.id) {
            item.unlocked = true;
            item.built = true;
            item.level = nextLevel;
          }
        });
      });
    }

    // 3. Kích hoạt nhật ký cảm xúc SliceOfLifeData (Quán Ăn / Quán Cà Phê / Công Viên)
    if (def.sliceFacilityKey && global.SliceOfLifeData && typeof global.SliceOfLifeData.recordFacilityContext === 'function') {
      global.SliceOfLifeData.recordFacilityContext({
        facilityType: def.sliceFacilityKey,
        level: nextLevel,
      });
    }

    // 4. Phát sự kiện cho các module khác lắng nghe
    if (global.CozyBridge && typeof global.CozyBridge.emit === 'function') {
      global.CozyBridge.emit('facilityUnlocked', {
        id: def.id,
        facilityType: def.sliceFacilityKey || def.id,
        name: def.name,
        level: nextLevel,
      });
    }
  }

  function getTripleComboStatus() {
    const req = ['restaurant', 'supermarket', 'gym'];
    const activeCount = req.filter((id) => store.facilities[id]?.unlocked && store.facilities[id]?.level >= 1).length;
    return { activeCount, total: 3, unlocked: activeCount === 3 };
  }

  function openAmenityModal(amenityTarget) {
    if (!amenityTarget) return;
    const def = amenityTarget.def;
    const st = store.facilities[def.id];
    const lv = st.unlocked ? clamp(st.level || 1, 1, def.levels.length - 1) : 0;
    const curCfg = def.levels[lv] || def.levels[0];
    const nextCfg = lv < def.levels.length - 1 ? def.levels[lv + 1] : null;
    const isMax = !nextCfg;

    interactState.activeModal = { type: 'amenity', payload: amenityTarget };

    const remainingCooldownSec = Math.max(
      0,
      Math.ceil((VOUCHER_COOLDOWN_MS - (Date.now() - (st.lastVoucherAt || 0))) / 1000)
    );

    const isHighriseComboPart = Boolean(def.highriseAmenityId);
    const combo = getTripleComboStatus();

    const comboHtml = isHighriseComboPart
      ? `
        <div class="li-combo-banner ${combo.unlocked ? 'is-active' : ''}">
          <span>✨ Cộng hưởng Khu Phố Đáng Sống (Quán Ăn + Siêu Thị + Gym)</span>
          <strong>${combo.unlocked ? 'Đã kích hoạt (+10% Thuê · +8 Tim)' : `${combo.activeCount}/3 tiện ích`}</strong>
        </div>
      `
      : '';

    openModalShell({
      icon: def.icon,
      title: `${def.name}`,
      subtitle: `${def.zone} · ${st.unlocked ? `Lv.${lv}/${def.levels.length - 1} — ${curCfg.title}` : 'Chưa mở khóa'}`,
      bodyHtml: `
        <div class="li-stat-strip">
          <div class="li-stat-box"><span>Tiền thuê</span><strong>+${Math.round(curCfg.rentRate * 100)}%</strong></div>
          <div class="li-stat-box"><span>Hài lòng</span><strong>+${curCfg.happiness} Tim</strong></div>
          <div class="li-stat-box"><span>Tiện nghi</span><strong>+${curCfg.comfort}</strong></div>
        </div>

        <p class="li-desc-line">${escapeHtml(curCfg.note)}</p>
        ${comboHtml}

        <div class="li-row-card">
          <div class="li-row-head">
            <div>
              <div class="li-item-name">
                ${isMax ? '★ Tiện ích đã đạt cấp tối đa' : `${st.unlocked ? 'Nâng cấp lên' : 'Mở khóa'}: ${escapeHtml(nextCfg.title)}`}
              </div>
              <div class="li-item-sub">
                ${
                  isMax
                    ? 'Đang phát huy tối đa hiệu quả cho toàn khu phố.'
                    : `Buff mới: +${Math.round(nextCfg.rentRate * 100)}% thuê · +${nextCfg.happiness} Tim · +${nextCfg.comfort} Tiện nghi`
                }
              </div>
            </div>
          </div>
          ${
            !isMax
              ? `
            <div class="li-row-actions">
              <button class="li-btn li-btn-sage" type="button" id="liAmenityUpgradeBtn">
                📖 ${st.unlocked ? `Nâng cấp Lv.${nextCfg.level}` : 'Mở khóa ngay'} (${nextCfg.cost.toLocaleString('vi-VN')} xu · Giải ${nextCfg.vocab} từ SRS)
              </button>
            </div>
          `
              : ''
          }
        </div>

        <div class="li-row-card">
          <div class="li-row-head">
            <div>
              <div class="li-item-name">🎟️ Mời cư dân dùng thử / Phát voucher</div>
              <div class="li-item-sub">${escapeHtml(def.voucherLabel)} (+${def.voucherHappiness} Tim toàn khu phố)</div>
            </div>
            <span class="li-chip is-cream">Đã phát: ${st.vouchersIssued || 0}</span>
          </div>
          <div class="li-row-actions">
            <button
              class="li-btn li-btn-pink"
              type="button"
              id="liAmenityVoucherBtn"
              ${!st.unlocked || remainingCooldownSec > 0 ? 'disabled' : ''}
            >
              ${
                !st.unlocked
                  ? 'Cần mở khóa tiện ích trước'
                  : remainingCooldownSec > 0
                    ? `Đợi ${remainingCooldownSec}s để phát đợt tiếp theo`
                    : `Phát voucher ngay (${def.voucherCost} xu → +${def.voucherHappiness} Tim)`
              }
            </button>
          </div>
        </div>
      `,
      onBind: (bodyEl) => {
        // Nâng cấp / Mở khóa qua thử thách SRS
        bodyEl.querySelector('#liAmenityUpgradeBtn')?.addEventListener('click', () => {
          if (!nextCfg) return;
          if (getCoins() < nextCfg.cost) {
            toast(`Cần ${nextCfg.cost.toLocaleString('vi-VN')} xu để ${st.unlocked ? 'nâng cấp' : 'mở khóa'} ${def.name}.`, 'peach');
            return;
          }

          const finishUpgrade = () => {
            if (getCoins() < nextCfg.cost) {
              toast('Không đủ xu để hoàn tất.', 'peach');
              return;
            }
            addCoins(-nextCfg.cost, `${st.unlocked ? 'Nâng cấp' : 'Mở khóa'} ${def.name} Lv.${nextCfg.level}`);
            st.unlocked = true;
            st.level = nextCfg.level;
            saveStore();
            syncFacilityUpgradeBackToGame(def, nextCfg.level);

            spawnSparkles(amenityTarget.x, amenityTarget.y - 14, '#A8C69F', 14);
            spawnFloatingText(amenityTarget.x, amenityTarget.y, `${def.icon} Lv.${nextCfg.level}!`, '#523B31', '#EBF5E6');
            toast(`${def.name} đã đạt Lv.${nextCfg.level}: ${nextCfg.title}!`, 'sage');

            // Refresh đối tượng & vẽ lại bảng
            amenityTarget.unlocked = true;
            amenityTarget.level = nextCfg.level;
            openAmenityModal(amenityTarget);
            renderBottomActionBar(true);
          };

          if (global.SRS && typeof global.SRS.openQuickChallenge === 'function') {
            global.SRS.openQuickChallenge({
              title: `Giải ${nextCfg.vocab} từ SRS để ${st.unlocked ? 'nâng cấp' : 'mở khóa'} ${def.name} Lv.${nextCfg.level}`,
              count: nextCfg.vocab || 1,
              onSuccess: finishUpgrade,
            });
          } else {
            finishUpgrade();
          }
        });

        // Mời dùng thử / Phát voucher
        bodyEl.querySelector('#liAmenityVoucherBtn')?.addEventListener('click', () => {
          if (!st.unlocked) return;
          if (Date.now() - (st.lastVoucherAt || 0) < VOUCHER_COOLDOWN_MS) return;
          if (getCoins() < def.voucherCost) {
            toast(`Cần ${def.voucherCost} xu để phát voucher tại ${def.name}.`, 'peach');
            return;
          }

          addCoins(-def.voucherCost, `Phát voucher ${def.name}`);
          addHappiness(def.voucherHappiness);
          st.lastVoucherAt = Date.now();
          st.vouchersIssued = (st.vouchersIssued || 0) + 1;
          store.stats.totalVouchers += 1;
          saveStore();

          spawnSparkles(amenityTarget.x, amenityTarget.y - 12, '#F4C2C2', 14);
          spawnFloatingText(amenityTarget.x, amenityTarget.y, `+${def.voucherHappiness} Tim 💖`, '#523B31', '#FFF0F2');
          toast(`${def.voucherToast} (+${def.voucherHappiness} Tim)`, 'sage');
          openAmenityModal(amenityTarget);
        });
      },
    });
  }

  // ==========================================================================
  // 12. GIAO DIỆN NỀN KEM #FFFDF9 · VIỀN NÂU #523B31 (THẺ DƯỚI ĐÁY & MODAL GỌN)
  // ==========================================================================
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .li-overlay-canvas {
        position: fixed;
        pointer-events: none;
        z-index: 32;
      }

      /* 1 thẻ hành động nhỏ gọn ở cạnh dưới màn hình */
      .li-action-bar {
        position: fixed;
        left: 50%;
        bottom: 18px;
        transform: translateX(-50%) translateY(18px);
        opacity: 0;
        pointer-events: none;
        z-index: 48;
        display: flex;
        align-items: center;
        gap: 10px;
        max-width: min(94vw, 720px);
        padding: 9px 14px;
        background: #FFFDF9;
        color: #523B31;
        border: 2px solid #523B31;
        border-radius: 20px;
        box-shadow: 0 6px 0 rgba(82, 59, 49, 0.14), 0 12px 24px rgba(82, 59, 49, 0.12);
        font-family: "Nunito", "Quicksand", "Segoe UI", system-ui, sans-serif;
        transition: opacity 0.2s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .li-action-bar.is-visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
        pointer-events: auto;
      }

      .li-bar-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        padding-right: 4px;
        min-width: 0;
      }

      .li-bar-icon {
        width: 34px;
        height: 34px;
        border-radius: 12px;
        background: #FAF6F0;
        border: 1.5px solid #523B31;
        display: grid;
        place-items: center;
        font-size: 17px;
        flex-shrink: 0;
      }

      .li-bar-text {
        display: flex;
        flex-direction: column;
        line-height: 1.2;
        min-width: 0;
      }

      .li-bar-title {
        font-size: 13.5px;
        font-weight: 800;
        color: #523B31;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .li-bar-sub {
        font-size: 11.5px;
        font-weight: 600;
        color: #846B5E;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .li-bar-btns {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
        justify-content: flex-end;
      }

      .li-pill-btn {
        appearance: none;
        border: 1.8px solid #523B31;
        border-radius: 14px;
        padding: 6px 11px;
        background: #FAF6F0;
        color: #523B31;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        white-space: nowrap;
        transition: transform 0.12s ease, background 0.15s ease;
      }

      .li-pill-btn:hover {
        transform: translateY(-1px);
      }

      .li-pill-btn:active {
        transform: translateY(1px);
      }

      .li-pill-btn.is-gold {
        background: #FDF1D6;
      }

      .li-pill-btn.is-sage {
        background: #E7F2E4;
      }

      .li-pill-btn.is-pink {
        background: #FDECEF;
      }

      .li-kbd {
        display: inline-block;
        padding: 1px 6px;
        border-radius: 7px;
        background: #FFFDF9;
        border: 1.5px solid #523B31;
        font-size: 11px;
        font-weight: 900;
        line-height: 1.3;
        color: #523B31;
      }

      /* Modal tương tác gọn đẹp */
      .li-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 68;
        background: rgba(82, 59, 49, 0.28);
        backdrop-filter: blur(2px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        font-family: "Nunito", "Quicksand", "Segoe UI", system-ui, sans-serif;
      }

      .li-modal-backdrop[hidden] {
        display: none;
      }

      .li-modal-card {
        width: min(500px, 95vw);
        max-height: 86vh;
        display: flex;
        flex-direction: column;
        background: #FFFDF9;
        color: #523B31;
        border: 2.2px solid #523B31;
        border-radius: 22px;
        box-shadow: 0 10px 0 rgba(82, 59, 49, 0.14), 0 18px 40px rgba(82, 59, 49, 0.18);
        overflow: hidden;
        animation: liPopIn 0.18s ease-out;
      }

      @keyframes liPopIn {
        from { opacity: 0; transform: translateY(10px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      .li-modal-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 16px;
        background: #FAF6F0;
        border-bottom: 1.8px solid #523B31;
      }

      .li-modal-title-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }

      .li-modal-icon {
        width: 38px;
        height: 38px;
        border-radius: 13px;
        background: #FFFDF9;
        border: 1.8px solid #523B31;
        display: grid;
        place-items: center;
        font-size: 20px;
        flex-shrink: 0;
      }

      .li-modal-title {
        font-size: 16px;
        font-weight: 900;
        margin: 0;
        color: #523B31;
      }

      .li-modal-sub {
        font-size: 12px;
        font-weight: 600;
        color: #846B5E;
        margin-top: 2px;
      }

      .li-close-btn {
        appearance: none;
        border: 1.8px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        border-radius: 12px;
        padding: 5px 10px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        flex-shrink: 0;
      }

      .li-close-btn:hover {
        background: #FDECEF;
      }

      .li-modal-body {
        padding: 14px 16px 16px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }

      .li-stat-strip {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
      }

      .li-stat-box {
        background: #FAF6F0;
        border: 1.5px solid #523B31;
        border-radius: 14px;
        padding: 8px 10px;
        text-align: center;
      }

      .li-stat-box span {
        display: block;
        font-size: 11px;
        font-weight: 700;
        color: #846B5E;
      }

      .li-stat-box strong {
        display: block;
        font-size: 14.5px;
        font-weight: 900;
        color: #523B31;
        margin-top: 2px;
      }

      .li-rank-line, .li-keepsake-row {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .li-muted-label {
        font-size: 11.5px;
        font-weight: 700;
        color: #846B5E;
      }

      .li-chip-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .li-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 9px;
        border-radius: 999px;
        border: 1.4px solid #523B31;
        font-size: 11.5px;
        font-weight: 800;
        background: #FAF6F0;
        color: #523B31;
      }

      .li-chip.is-sage { background: #E7F2E4; }
      .li-chip.is-cream { background: #FDF4E2; }
      .li-chip.is-muted { opacity: 0.55; }

      .li-scroll-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-height: 44vh;
        overflow-y: auto;
        padding-right: 2px;
      }

      .li-row-card {
        background: #FAF6F0;
        border: 1.6px solid #523B31;
        border-radius: 16px;
        padding: 10px 12px;
      }

      .li-row-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .li-row-title {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .li-icon-badge {
        width: 30px;
        height: 30px;
        border-radius: 10px;
        background: #FFFDF9;
        border: 1.4px solid #523B31;
        display: grid;
        place-items: center;
        font-size: 15px;
        flex-shrink: 0;
      }

      .li-item-name {
        font-size: 13.5px;
        font-weight: 800;
        color: #523B31;
      }

      .li-lv-tag {
        font-size: 11px;
        padding: 1px 6px;
        border-radius: 8px;
        background: #FFFDF9;
        border: 1.2px solid #523B31;
        margin-left: 4px;
      }

      .li-item-sub {
        font-size: 11.5px;
        font-weight: 600;
        color: #7D6457;
      }

      .li-delta-pill {
        font-size: 11px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 10px;
        background: #FFFDF9;
        border: 1.2px solid #523B31;
        white-space: nowrap;
      }

      .li-row-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        margin-top: 9px;
      }

      .li-btn {
        appearance: none;
        border: 1.8px solid #523B31;
        border-radius: 13px;
        padding: 7px 12px;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 800;
        color: #523B31;
        cursor: pointer;
        transition: transform 0.12s ease, filter 0.15s ease;
      }

      .li-btn:hover:not(:disabled) {
        transform: translateY(-1px);
      }

      .li-btn:disabled {
        opacity: 0.52;
        cursor: not-allowed;
      }

      .li-btn-soft { background: #FFFDF9; }
      .li-btn-sage { background: #DCECD7; }
      .li-btn-pink { background: #FADCE1; }

      .li-bond-card {
        background: #FAF6F0;
        border: 1.6px solid #523B31;
        border-radius: 15px;
        padding: 9px 12px;
      }

      .li-bond-top {
        display: flex;
        justify-content: space-between;
        font-size: 12.5px;
        font-weight: 700;
        margin-bottom: 6px;
      }

      .li-progress-track {
        height: 9px;
        background: #FFFDF9;
        border: 1.4px solid #523B31;
        border-radius: 999px;
        overflow: hidden;
      }

      .li-progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #F4C2C2, #E6B873);
        border-radius: 999px;
        transition: width 0.25s ease;
      }

      .li-confession-box {
        background: #FFFDF9;
        border: 1.6px dashed #523B31;
        border-radius: 16px;
        padding: 11px 13px;
      }

      .li-confession-title {
        font-size: 12.5px;
        font-weight: 800;
        color: #846B5E;
        margin-bottom: 5px;
      }

      .li-confession-quote {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.5;
        font-weight: 700;
        color: #523B31;
      }

      .li-section-label {
        font-size: 11.5px;
        font-weight: 800;
        color: #846B5E;
        margin-top: 2px;
      }

      .li-note-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .li-mini-note {
        background: #FAF6F0;
        border: 1.4px solid #523B31;
        border-radius: 13px;
        padding: 8px 10px;
      }

      .li-mini-note-head {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        margin-bottom: 3px;
      }

      .li-mini-note p {
        margin: 0;
        font-size: 12px;
        line-height: 1.45;
        color: #6B5347;
      }

      .li-muted-time {
        font-size: 11px;
        color: #937A6D;
      }

      .li-desc-line {
        margin: 0;
        font-size: 12.5px;
        line-height: 1.45;
        color: #6D5447;
        font-weight: 600;
      }

      .li-combo-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 11px;
        border-radius: 13px;
        border: 1.5px solid #523B31;
        background: #FAF6F0;
        font-size: 12px;
        font-weight: 700;
      }

      .li-combo-banner.is-active {
        background: #E7F2E4;
      }

      .li-action-footer {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: flex-end;
        padding-top: 2px;
      }
    `;
    document.head.appendChild(style);
  }

  let actionBarEl = null;
  let modalBackdropEl = null;
  let lastActionBarSig = '';

  function ensureActionBar() {
    if (actionBarEl && document.body.contains(actionBarEl)) return actionBarEl;
    actionBarEl = document.createElement('div');
    actionBarEl.id = ACTION_BAR_ID;
    actionBarEl.className = 'li-action-bar';
    document.body.appendChild(actionBarEl);
    return actionBarEl;
  }

  function ensureModalShell() {
    if (modalBackdropEl && document.body.contains(modalBackdropEl)) return modalBackdropEl;
    modalBackdropEl = document.createElement('div');
    modalBackdropEl.id = MODAL_ID;
    modalBackdropEl.className = 'li-modal-backdrop';
    modalBackdropEl.hidden = true;
    modalBackdropEl.innerHTML = `
      <div class="li-modal-card" role="dialog" aria-modal="true">
        <div class="li-modal-head">
          <div class="li-modal-title-wrap">
            <div class="li-modal-icon" id="liModalIcon">🏠</div>
            <div>
              <h3 class="li-modal-title" id="liModalTitle">Tương tác</h3>
              <div class="li-modal-sub" id="liModalSub"></div>
            </div>
          </div>
          <button class="li-close-btn" type="button" id="liModalCloseBtn">Esc · Đóng</button>
        </div>
        <div class="li-modal-body" id="liModalBody"></div>
      </div>
    `;
    modalBackdropEl.addEventListener('click', (e) => {
      if (e.target === modalBackdropEl) closeModal();
    });
    modalBackdropEl.querySelector('#liModalCloseBtn')?.addEventListener('click', closeModal);
    document.body.appendChild(modalBackdropEl);
    return modalBackdropEl;
  }

  function openModalShell({ icon, title, subtitle, bodyHtml, onBind }) {
    const shell = ensureModalShell();
    shell.querySelector('#liModalIcon').textContent = icon || '✨';
    shell.querySelector('#liModalTitle').textContent = title || '';
    shell.querySelector('#liModalSub').textContent = subtitle || '';
    const bodyEl = shell.querySelector('#liModalBody');
    bodyEl.innerHTML = bodyHtml || '';
    shell.hidden = false;
    if (typeof onBind === 'function') onBind(bodyEl);
    renderBottomActionBar(true);
  }

  function closeModal() {
    if (modalBackdropEl) modalBackdropEl.hidden = true;
    interactState.activeModal = null;
    renderBottomActionBar(true);
  }

  function isOwnModalOpen() {
    return Boolean(modalBackdropEl && !modalBackdropEl.hidden);
  }

  function isExternalModalOpen() {
    const ids = ['idleModal', 'vocabModal', 'challengeModal'];
    return ids.some((id) => {
      const el = document.getElementById(id);
      return el && !el.hidden;
    });
  }

  function renderBottomActionBar(force = false) {
    const bar = ensureActionBar();
    const target = interactState.activeTarget;

    if (!target || isOwnModalOpen() || isExternalModalOpen()) {
      if (lastActionBarSig !== 'HIDDEN' || force) {
        bar.classList.remove('is-visible');
        lastActionBarSig = 'HIDDEN';
      }
      return;
    }

    let sig = '';
    let icon = '✨';
    let title = '';
    let sub = '';
    let buttonsHtml = '';

    if (target.kind === 'room') {
      const offer = getValidDoubleOffer(target.id);
      const hasDouble = Boolean(offer || target.pendingCoins > 0);
      const doubleAmt = offer ? offer.baseCoins : target.pendingCoins;
      const secRes = interactState.secondaryResident;

      sig = `room:${target.id}:${hasDouble ? doubleAmt : 0}:${secRes ? secRes.id : ''}`;
      if (!force && sig === lastActionBarSig) return;

      icon = target.source === 'town_villa' ? '🏡' : '🚪';
      title = target.label;
      sub = hasDouble
        ? `Vừa thu tiền thuê · Có thể nhận x2 (+${doubleAmt.toLocaleString('vi-VN')} xu)`
        : `Tiện nghi ${target.comfortScore} · ${target.hourlyRent} xu/giờ`;

      buttonsHtml = `
        ${
          hasDouble
            ? `<button class="li-pill-btn is-gold" type="button" data-li-act="double">
                 <span class="li-kbd">Space</span> Thu x2 (Giải 1 từ SRS)
               </button>`
            : ''
        }
        <button class="li-pill-btn is-sage" type="button" data-li-act="upgrade-room">
          <span class="li-kbd">E</span> Nâng nội thất phòng
        </button>
        ${
          secRes
            ? `<button class="li-pill-btn is-pink" type="button" data-li-act="talk-sec">
                 <span class="li-kbd">F</span> Tâm sự ${escapeHtml(secRes.name)}
               </button>`
            : ''
        }
      `;
    } else if (target.kind === 'resident') {
      const bond = getBondRecord(target.id);
      const act = global.SliceOfLifeData ? global.SliceOfLifeData.getResidentActivity(target) : null;

      sig = `res:${target.id}:${bond.level}:${act?.state || ''}`;
      if (!force && sig === lastActionBarSig) return;

      icon = act?.badgeIcon || '💬';
      title = target.name;
      sub = act ? `${act.icon} ${act.label} · Gắn kết Lv.${bond.level}` : `Gắn kết Lv.${bond.level}`;
      buttonsHtml = `
        <button class="li-pill-btn is-pink" type="button" data-li-act="talk">
          <span class="li-kbd">F</span> Trò chuyện & Tâm sự với ${escapeHtml(target.name)}
        </button>
      `;
    } else if (target.kind === 'amenity') {
      sig = `am:${target.id}:${target.unlocked ? target.level : 0}`;
      if (!force && sig === lastActionBarSig) return;

      icon = target.icon;
      title = target.name;
      sub = target.unlocked
        ? `${target.zone} · Lv.${target.level} (${target.tierTitle})`
        : `${target.zone} · Chưa mở khóa`;
      buttonsHtml = `
        <button class="li-pill-btn is-sage" type="button" data-li-act="visit-amenity">
          <span class="li-kbd">E</span> Ghé thăm ${escapeHtml(target.name)}
        </button>
      `;
    }

    lastActionBarSig = sig;
    bar.innerHTML = `
      <div class="li-bar-meta">
        <div class="li-bar-icon">${icon}</div>
        <div class="li-bar-text">
          <div class="li-bar-title">${escapeHtml(title)}</div>
          <div class="li-bar-sub">${escapeHtml(sub)}</div>
        </div>
      </div>
      <div class="li-bar-btns">${buttonsHtml}</div>
    `;
    bar.classList.add('is-visible');

    bar.querySelector('[data-li-act="double"]')?.addEventListener('click', () => triggerDoubleRentSRS(target));
    bar.querySelector('[data-li-act="upgrade-room"]')?.addEventListener('click', () => openRoomUpgradeModal(target));
    bar.querySelector('[data-li-act="talk"]')?.addEventListener('click', () => openResidentConfessionModal(target));
    bar.querySelector('[data-li-act="talk-sec"]')?.addEventListener('click', () => {
      if (interactState.secondaryResident) openResidentConfessionModal(interactState.secondaryResident);
    });
    bar.querySelector('[data-li-act="visit-amenity"]')?.addEventListener('click', () => openAmenityModal(target));
  }

  // ==========================================================================
  // 13. BỘ DÒ VỊ TRÍ GẦN NHẤT & VÒNG LẶP CẬP NHẬT 60FPS
  // ==========================================================================
  let lastScanAt = 0;

  function updateProximity(now) {
    const landlord = getLandlordPose();
    interactState.landlord = landlord;
    if (!landlord) {
      interactState.activeTarget = null;
      interactState.secondaryResident = null;
      renderBottomActionBar();
      return;
    }

    // Quét danh sách đối tượng mỗi ~110ms để siêu nhẹ CPU
    if (now - lastScanAt < 110) return;
    lastScanAt = now;

    const rooms = scanRoomTargets();
    const residents = scanResidentTargets();
    const amenities = scanAmenityTargets();

    const sameFloor = (obj) => {
      if (!landlord.indoor || !Number.isFinite(landlord.floor)) {
        // Khi ở ngoài phố, ưu tiên đối tượng tầng trệt (floor 0) hoặc phòng biệt thự
        return !Number.isFinite(obj.floor) || obj.floor === 0;
      }
      if (obj.buildingId && landlord.buildingId && obj.buildingId !== landlord.buildingId) {
        return false;
      }
      return !Number.isFinite(obj.floor) || obj.floor === landlord.floor;
    };

    let bestRoom = null;
    let bestRoomDist = DETECT_RADIUS.room;
    rooms.forEach((r) => {
      if (!sameFloor(r)) return;
      const d = dist2D(landlord, r);
      if (d <= bestRoomDist) {
        bestRoomDist = d;
        bestRoom = r;
      }
    });

    // Tự động hút đồng xu ngay khi bước tới cửa phòng/biệt thự đang có tiền thuê
    if (bestRoom && bestRoom.pendingCoins > 0) {
      autoCollectRoomRent(bestRoom);
    }

    let bestResident = null;
    let bestResidentDist = DETECT_RADIUS.resident;
    residents.forEach((res) => {
      if (!sameFloor(res)) return;
      const d = dist2D(landlord, res);
      if (d <= bestResidentDist) {
        bestResidentDist = d;
        bestResident = res;
      }
    });

    let bestAmenity = null;
    let bestAmenityDist = DETECT_RADIUS.amenity;
    if (!landlord.indoor || landlord.floor === 0) {
      amenities.forEach((am) => {
        const d = dist2D(landlord, am);
        if (d <= bestAmenityDist) {
          bestAmenityDist = d;
          bestAmenity = am;
        }
      });
    }

    // Chọn 1 đối tượng chính gần nhất để hiện duy nhất 1 thẻ gọn dưới đáy
    const candidates = [];
    if (bestRoom) candidates.push({ target: bestRoom, score: bestRoomDist / DETECT_RADIUS.room });
    if (bestResident) candidates.push({ target: bestResident, score: bestResidentDist / DETECT_RADIUS.resident });
    if (bestAmenity) candidates.push({ target: bestAmenity, score: bestAmenityDist / DETECT_RADIUS.amenity });

    candidates.sort((a, b) => a.score - b.score);

    interactState.activeTarget = candidates[0] ? candidates[0].target : null;
    interactState.secondaryResident =
      interactState.activeTarget?.kind === 'room' && bestResident ? bestResident : null;

    renderBottomActionBar();
  }

  let rafId = null;

  function frameLoop(now) {
    updateProximity(now);

    if (!interactState.externalRenderUsed) {
      syncOverlayCanvasBounds();
      if (overlayCtx) {
        renderEffectsToContext(overlayCtx, now);
      }
    }

    rafId = global.requestAnimationFrame(frameLoop);
  }

  // ==========================================================================
  // 14. PHÍM TẮT [Space], [E], [F], [Esc] & BẢO VỆ MODAL
  // ==========================================================================
  function patchCozyBridgeModalCheck() {
    const bridge = global.CozyBridge;
    if (!bridge || typeof bridge.isAnyModalOpen !== 'function' || bridge.__liPatched) return;

    const origIsAnyModalOpen = bridge.isAnyModalOpen.bind(bridge);
    bridge.isAnyModalOpen = function () {
      return origIsAnyModalOpen() || isOwnModalOpen();
    };
    bridge.__liPatched = true;

    // Cho phép nút HUD Thu tiền / Nâng cấp cũng phối hợp mượt
    bridge.on('collect', () => {
      if (Date.now() - interactState.lastHudActionAt < 180) return;
      if (interactState.activeTarget?.kind === 'room') {
        triggerDoubleRentSRS(interactState.activeTarget);
      }
    });

    bridge.on('upgrade', () => {
      if (Date.now() - interactState.lastHudActionAt < 180) return;
      if (interactState.activeTarget?.kind === 'room') {
        openRoomUpgradeModal(interactState.activeTarget);
      } else if (interactState.activeTarget?.kind === 'amenity') {
        openAmenityModal(interactState.activeTarget);
      }
    });
  }

  function bindKeyboard() {
    global.addEventListener(
      'keydown',
      (e) => {
        const tag = document.activeElement?.tagName;
        const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

        // Đóng bảng tương tác bằng phím Esc
        if (e.key === 'Escape' && isOwnModalOpen() && !isExternalModalOpen()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          closeModal();
          return;
        }

        if (isTyping || isOwnModalOpen() || isExternalModalOpen()) return;

        const target = interactState.activeTarget;
        if (!target) return;

        // [Space] Thu x2 (Giải 1 từ SRS) khi đứng trước cửa phòng / biệt thự
        if (e.code === 'Space' && target.kind === 'room') {
          const offer = getValidDoubleOffer(target.id);
          if (offer || target.pendingCoins > 0) {
            e.preventDefault();
            e.stopImmediatePropagation();
            interactState.lastHudActionAt = Date.now();
            triggerDoubleRentSRS(target);
          }
          return;
        }

        // [E] Nâng nội thất phòng HOẶC Ghé thăm khu tiện ích
        if (e.key === 'e' || e.key === 'E') {
          if (target.kind === 'room') {
            e.preventDefault();
            e.stopImmediatePropagation();
            interactState.lastHudActionAt = Date.now();
            openRoomUpgradeModal(target);
            return;
          }
          if (target.kind === 'amenity') {
            e.preventDefault();
            e.stopImmediatePropagation();
            interactState.lastHudActionAt = Date.now();
            openAmenityModal(target);
            return;
          }
        }

        // [F] Trò chuyện & Tâm sự với Cư dân
        if (e.key === 'f' || e.key === 'F') {
          const resTarget =
            target.kind === 'resident'
              ? target
              : interactState.secondaryResident || null;
          if (resTarget) {
            e.preventDefault();
            e.stopImmediatePropagation();
            openResidentConfessionModal(resTarget);
          }
        }
      },
      true
    );
  }

  // ==========================================================================
  // 15. KHỞI TẠO & XUẤT GLOBAL API (`window.LandlordInteract`)
  // ==========================================================================
  function init() {
    injectStyles();
    ensureOverlayCanvas();
    ensureActionBar();
    ensureModalShell();
    patchCozyBridgeModalCheck();
    bindKeyboard();
    syncFacilityStatesFromGame();

    if (!rafId) {
      rafId = global.requestAnimationFrame(frameLoop);
    }
  }

  const LandlordInteract = {
    STORAGE_KEY,
    PUBLIC_FACILITIES: PUBLIC_FACILITIES.map((f) => ({ ...f })),
    DETECT_RADIUS: { ...DETECT_RADIUS },

    // Truy vấn trạng thái
    getActiveTarget: () => interactState.activeTarget,
    getFacilities: () => scanAmenityTargets(),
    getBond: (residentId) => ({ ...getBondRecord(residentId) }),
    getKeepsakes: () => [...store.keepsakes],
    getStats: () => ({ ...store.stats }),

    // Mở trực tiếp từng loại tương tác (hữu ích khi click canvas hoặc test)
    openRoomUpgrade: openRoomUpgradeModal,
    triggerDoubleRent: triggerDoubleRentSRS,
    openResidentConfession: openResidentConfessionModal,
    openAmenity: (amenityIdOrTarget) => {
      if (typeof amenityIdOrTarget === 'string') {
        const found = scanAmenityTargets().find((a) => a.id === amenityIdOrTarget);
        if (found) openAmenityModal(found);
      } else if (amenityIdOrTarget) {
        openAmenityModal(amenityIdOrTarget);
      }
    },
    closeModal,

    // Đăng ký tùy chọn tọa độ / cầu nối từ module bản đồ khác
    setLandlordProvider: (fn) => {
      customProviders.landlordPos = typeof fn === 'function' ? fn : null;
    },
    setWorldToScreen: (fn) => {
      customProviders.worldToScreen = typeof fn === 'function' ? fn : null;
    },
    registerRoom: (roomObj) => {
      if (roomObj) customProviders.rooms.push(roomObj);
    },
    registerResident: (resObj) => {
      if (resObj) customProviders.residents.push(resObj);
    },
    registerAmenity: (amObj) => {
      if (amObj) customProviders.amenities.push(amObj);
    },

    // Cho phép renderer chính gọi vẽ trực tiếp nếu muốn gộp chung 1 canvas
    renderOverlay: (ctx, now = performance.now()) => {
      interactState.externalRenderUsed = true;
      if (overlayCanvas) overlayCanvas.style.display = 'none';
      if (ctx) renderEffectsToContext(ctx, now);
    },

    // Hiệu ứng thủ công
    spawnCoinBurst: spawnCoinMagnetBurst,
    spawnSparkles,
    save: saveStore,
  };

  global.LandlordInteract = LandlordInteract;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
