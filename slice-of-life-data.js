/**
 * ============================================================================
 * COZY APARTMENT — LÁT CẮT CUỘC SỐNG & TÂM SỰ CƯ DÂN (slice-of-life-data.js)
 * ============================================================================
 * Module dữ liệu & logic độc lập cho hệ thống sinh hoạt 24 giờ và nhật ký
 * tâm sự theo ngữ cảnh thực tế của từng cư dân.
 *
 * Lưu trữ an toàn vào localStorage key: `cozy_slice_of_life_v1`
 * API toàn cục: `window.SliceOfLifeData`
 *
 * Cách tích hợp nhanh vào index.html:
 *   <script src="slice-of-life-data.js"></script>
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'cozy_slice_of_life_v1';
  const STORAGE_VERSION = 1;
  const MAX_REVIEW_HISTORY = 160;
  const MIDNIGHT_COOLDOWN_MS = 45 * 60 * 1000;

  // ==========================================================================
  // 1. PHÂN CHIA 4 NHÓM CƯ DÂN & LỊCH TRÌNH 24 GIỜ CHÂN THỰC
  // ==========================================================================
  const RESIDENT_ARCHETYPES = Object.freeze({
    student: Object.freeze({
      id: 'student',
      name: 'Học sinh, Sinh viên',
      shortLabel: 'Sinh viên',
      badgeIcon: '📚',
      accentColor: '#A8C69F',
      preferredUnitTypes: ['single', 'studio', 'dorm'],
      sleepWindow: { start: 2.25, end: 9.25 },
      summary: 'Ở căn hộ đơn nhỏ gọn, hay thức khuya ôn thi đến 01:30–02:30 sáng và ngủ nướng buổi sáng.',
      schedule: Object.freeze([
        {
          start: 0.0,
          end: 2.25,
          state: 'studying_late',
          location: 'desk',
          label: 'Cắm cúi ôn thi đêm khuya',
          icon: '📖',
          isAtHome: true,
          windowLit: true,
          moodTag: 'late_night',
        },
        {
          start: 2.25,
          end: 9.25,
          state: 'sleeping',
          location: 'bed',
          label: 'Ngủ vùi bù giấc sau đêm học khuya',
          icon: '💤',
          isAtHome: true,
          windowLit: false,
          moodTag: 'sleeping',
        },
        {
          start: 9.25,
          end: 10.5,
          state: 'morning_rush',
          location: 'room',
          label: 'Lồm cồm dậy muộn, pha vội gói mì',
          icon: '🍜',
          isAtHome: true,
          windowLit: false,
          moodTag: 'morning',
        },
        {
          start: 10.5,
          end: 16.5,
          state: 'school_away',
          location: 'outside',
          label: 'Lên giảng đường & ngồi thư viện',
          icon: '🎒',
          isAtHome: false,
          windowLit: false,
          moodTag: 'away',
        },
        {
          start: 16.5,
          end: 18.5,
          state: 'parttime_or_relax',
          location: 'cafe',
          label: 'Tạt qua quán ăn bình dân hoặc làm thêm',
          icon: '🧋',
          isAtHome: false,
          windowLit: false,
          moodTag: 'afternoon',
        },
        {
          start: 18.5,
          end: 20.0,
          state: 'dinner_rest',
          location: 'room',
          label: 'Ăn cơm hộp, lướt điện thoại xả hơi',
          icon: '🍱',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 20.0,
          end: 22.5,
          state: 'studying',
          location: 'desk',
          label: 'Mở vở ghi chép & chạy bài tập nhóm',
          icon: '✏️',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 22.5,
          end: 24.0,
          state: 'studying_late',
          location: 'desk',
          label: 'Bật đèn bàn học thuộc đề cương thi',
          icon: '💡',
          isAtHome: true,
          windowLit: true,
          moodTag: 'late_night',
        },
      ]),
      ambientDialogues: Object.freeze({
        morning: [
          'Ôi trễ tiết một rồi, may mà tối qua nhớ sạc đầy pin điện thoại...',
          'Sáng nay ngủ nướng thêm được hai mươi phút mà thấy đời dịu dàng hẳn.',
          'Trong ví còn đúng mấy tờ tiền lẻ tới cuối tháng, trưa nay ăn cơm trứng cho ấm bụng vậy.',
        ],
        afternoon: [
          'Góc bàn học sát cửa sổ đón nắng chiều đẹp ghê, ngồi chép bài đỡ buồn ngủ hẳn.',
          'Vừa nhận được thùng đồ quê mẹ gửi lên, mở ra toàn bánh trái làm mình rưng rưng.',
          'Ước gì kỳ thi cuối kỳ này qua êm ru để tối nay tự thưởng một ly trà sữa.',
        ],
        evening: [
          'Hôm nay mua được hộp cơm sườn nóng hổi, ăn xong thấy bao nhiêu áp lực tan biến một nửa.',
          'Đếm ngược còn 4 ngày nữa là hết tháng, cố gắng nấu ăn ở phòng để tiết kiệm chút tiền sách.',
          'Gọi điện về cho mẹ nghe giọng nhà mình mà thấy phòng trọ nhỏ này cũng ấm áp lạ thường.',
        ],
        late_night: [
          'Đã 1 giờ rưỡi sáng rồi mà còn tận ba chương đề cương chưa thuộc nổi...',
          'Cả khu nhà ngủ say hết rồi, chỉ còn chiếc đèn bàn nhỏ thức cùng mình ôn bài.',
          'Học xong phần từ vựng này mình sẽ đi ngủ ngay, cố lên một chút nữa thôi!',
        ],
        general: [
          'Phòng tuy nhỏ nhưng có góc học tập sáng sủa, mỗi lần ngồi vào bàn là có thêm động lực.',
          'Sống xa nhà mới thấy, chỉ cần bữa cơm ngon và căn phòng sạch sẽ là đủ vui cả ngày.',
        ],
      }),
    }),

    office_worker: Object.freeze({
      id: 'office_worker',
      name: 'Người đi làm Văn phòng',
      shortLabel: 'Công sở',
      badgeIcon: '💼',
      accentColor: '#9AB8D3',
      preferredUnitTypes: ['single', 'studio', 'ritzy'],
      sleepWindow: { start: 0.5, end: 6.75 },
      summary: 'Sáng 07:30 vội vã rời phòng đi làm, tối muộn 21:00–00:30 mới về, hay nằm dài hoặc thức đêm chạy deadline/OT.',
      schedule: Object.freeze([
        {
          start: 0.0,
          end: 0.5,
          state: 'ot_laptop',
          location: 'desk',
          label: 'Gõ nốt báo cáo OT trước khi chợp mắt',
          icon: '💻',
          isAtHome: true,
          windowLit: true,
          moodTag: 'late_night',
        },
        {
          start: 0.5,
          end: 6.75,
          state: 'sleeping',
          location: 'bed',
          label: 'Ngủ sâu hồi sức sau ngày dài công sở',
          icon: '💤',
          isAtHome: true,
          windowLit: false,
          moodTag: 'sleeping',
        },
        {
          start: 6.75,
          end: 7.5,
          state: 'getting_ready',
          location: 'room',
          label: 'Ủi sơ mi, pha cà phê gói chuẩn bị đi làm',
          icon: '☕',
          isAtHome: true,
          windowLit: false,
          moodTag: 'morning',
        },
        {
          start: 7.5,
          end: 19.5,
          state: 'working_away',
          location: 'outside',
          label: 'Vội vã tới văn phòng & họp hành cả ngày',
          icon: '🏢',
          isAtHome: false,
          windowLit: false,
          moodTag: 'away',
        },
        {
          start: 19.5,
          end: 21.0,
          state: 'commuting_overtime',
          location: 'outside',
          label: 'Tăng ca muộn & kẹt xe trên đường về',
          icon: '🛵',
          isAtHome: false,
          windowLit: false,
          moodTag: 'away',
        },
        {
          start: 21.0,
          end: 22.25,
          state: 'exhausted_rest',
          location: 'bed',
          label: 'Tháo giày, nằm dài trên giường thở phào',
          icon: '😮‍💨',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 22.25,
          end: 24.0,
          state: 'ot_laptop',
          location: 'desk',
          label: 'Mở laptop trả lời tin nhắn sếp & chạy deadline',
          icon: '⌨️',
          isAtHome: true,
          windowLit: true,
          moodTag: 'late_night',
        },
      ]),
      ambientDialogues: Object.freeze({
        morning: [
          '7 giờ 30 rồi, phải chạy nhanh kẻo lỡ chuyến xe buýt và trễ giờ chấm công mất!',
          'Cầm theo ly cà phê nóng, mong hôm nay sếp không đổi yêu cầu vào phút chót.',
          'Tự nhủ cố gắng thêm vài năm nữa để có khoản tiết kiệm đổi đời, mở một tiệm nhỏ của riêng mình.',
        ],
        afternoon: [
          'Ước gì buổi chiều trôi nhanh một chút để về nhà tắm nước ấm rồi nằm dài không nghĩ ngợi.',
          'Đồng nghiệp cùng nhóm hôm nay chia cho miếng bánh ngọt, tự nhiên thấy văn phòng bớt căng thẳng.',
        ],
        evening: [
          'Gần 10 giờ tối mới lết được về tới cửa phòng, nhìn thấy chiếc giường mà muốn ôm chầm lấy nó.',
          'Hôm nay lại tăng ca không báo trước, mỏi nhừ cả vai gáy nhưng về đến khu trọ yên tĩnh này thấy dịu lòng hẳn.',
          'Ngồi kiểm tra bảng chi tiêu cuối tháng, mỗi tháng dư thêm một chút là giấc mơ mua nhà gần thêm một bước.',
        ],
        late_night: [
          'Gõ nốt dòng email cuối cùng rồi tắt máy, ngoài hành lang ánh đèn vàng dịu mắt thật sự.',
          'Chạy xong deadline lúc nửa đêm, pha cốc nước ấm đứng nhìn phố ngủ yên thấy mình mạnh mẽ hơn một chút.',
          'Mệt thì có mệt, nhưng có chốn đi về bình yên thế này thì mai mình vẫn đủ sức chiến tiếp.',
        ],
        general: [
          'Đi làm cả ngày xoay như chong chóng, chỉ mong tối về có căn phòng gọn gàng để nạp lại năng lượng.',
          'Không biết bao giờ mới hết cảnh OT, nhưng cứ kiên trì từng ngày rồi tương lai sẽ khác thôi.',
        ],
      }),
    }),

    retiree: Object.freeze({
      id: 'retiree',
      name: 'Người nghỉ hưu / Lớn tuổi',
      shortLabel: 'Lớn tuổi',
      badgeIcon: '🍵',
      accentColor: '#E8C59B',
      preferredUnitTypes: ['single', 'ritzy', 'beverly'],
      sleepWindow: { start: 21.5, end: 5.5 },
      summary: 'Sống chậm rãi, dậy sớm từ 05:30 tập thể dục, đi dạo công viên, tưới cây ban công, uống trà và đọc báo.',
      schedule: Object.freeze([
        {
          start: 0.0,
          end: 5.5,
          state: 'sleeping',
          location: 'bed',
          label: 'Ngủ ngon giấc trong đêm yên tĩnh',
          icon: '🌙',
          isAtHome: true,
          windowLit: false,
          moodTag: 'sleeping',
        },
        {
          start: 5.5,
          end: 6.75,
          state: 'morning_exercise',
          location: 'park',
          label: 'Dậy sớm tập dưỡng sinh & đi dạo công viên',
          icon: '🌿',
          isAtHome: false,
          windowLit: false,
          moodTag: 'morning',
        },
        {
          start: 6.75,
          end: 8.0,
          state: 'watering_plants',
          location: 'balcony',
          label: 'Tưới mấy chậu hoa và tỉa lá ngoài ban công',
          icon: '🪴',
          isAtHome: true,
          windowLit: false,
          moodTag: 'morning',
        },
        {
          start: 8.0,
          end: 10.5,
          state: 'tea_reading',
          location: 'sofa',
          label: 'Pha ấm trà sen, thong thả đọc báo sáng',
          icon: '📰',
          isAtHome: true,
          windowLit: false,
          moodTag: 'morning',
        },
        {
          start: 10.5,
          end: 12.5,
          state: 'cooking_slow',
          location: 'kitchen',
          label: 'Nấu bữa cơm thanh đạm với canh rau nóng',
          icon: '🍲',
          isAtHome: true,
          windowLit: false,
          moodTag: 'afternoon',
        },
        {
          start: 12.5,
          end: 14.5,
          state: 'afternoon_nap',
          location: 'bed',
          label: 'Ngả lưng chợp mắt giấc trưa dịu mát',
          icon: '😴',
          isAtHome: true,
          windowLit: false,
          moodTag: 'afternoon',
        },
        {
          start: 14.5,
          end: 17.5,
          state: 'park_stroll',
          location: 'park',
          label: 'Xuống sân trò chuyện cùng hàng xóm & ngắm nắng chiều',
          icon: '☀️',
          isAtHome: false,
          windowLit: false,
          moodTag: 'afternoon',
        },
        {
          start: 17.5,
          end: 20.0,
          state: 'dinner_radio',
          location: 'room',
          label: 'Ăn tối sớm, nghe đài phát thanh kể chuyện xưa',
          icon: '📻',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 20.0,
          end: 21.5,
          state: 'tea_evening',
          location: 'balcony',
          label: 'Ngồi hóng gió tối, dặn lũ trẻ đi làm về nhớ ăn cơm',
          icon: '🫖',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 21.5,
          end: 24.0,
          state: 'sleeping',
          location: 'bed',
          label: 'Đi ngủ sớm giữ gìn sức khỏe',
          icon: '💤',
          isAtHome: true,
          windowLit: false,
          moodTag: 'sleeping',
        },
      ]),
      ambientDialogues: Object.freeze({
        morning: [
          'Sáng 5 giờ rưỡi ra công viên hít thở sương sớm, thấy xương khớp nhẹ nhõm hẳn ra.',
          'Chậu mười giờ ngoài ban công nay nở thêm ba bông mới, nhìn mà vui mắt cả buổi sáng.',
          'Ấm trà nhài nóng hổi kèm tờ báo giấy, sống chậm lại một nhịp mới thấy ngày dài thật đẹp.',
        ],
        afternoon: [
          'Trưa nay mát trời, bác nấu dư nồi canh bí đỏ, lát nữa mang sang biếu cô bé sinh viên phòng bên.',
          'Nhìn mấy cháu trẻ đi làm tất bật mà thương, mong khu nhà lúc nào cũng bình yên cho các cháu nghỉ ngơi.',
        ],
        evening: [
          'Chiều tà gió thổi qua hành lang mát rượi, tiếng nồi niêu leng keng nghe ấm cúng tình hàng xóm quá.',
          'Mấy đứa nhỏ tối về muộn cứ đi khẽ khàng, bác nghe tiếng mở cửa là biết cả nhà đã về an toàn rồi.',
        ],
        late_night: [
          'Đêm nay bác trở mình dậy uống ngụm nước, thấy đèn phòng đối diện vẫn sáng — thương mấy đứa thức khuya quá.',
          'Nghe tiếng dế kêu ngoài vườn yên ả, cầu cho cả tòa nhà ai nấy đều có một giấc ngủ thật sâu.',
        ],
        general: [
          'Tuổi già chẳng mong gì nhiều, chỉ cần ban công có nắng, hàng xóm hiền hòa là lòng an yên rồi.',
          'Cảm ơn chủ nhà lúc nào cũng giữ khu trọ sạch sẽ, trồng thêm cây xanh cho người già dễ thở.',
        ],
      }),
    }),

    young_couple: Object.freeze({
      id: 'young_couple',
      name: 'Cặp đôi & Gia đình trẻ',
      shortLabel: 'Cặp đôi',
      badgeIcon: '💕',
      accentColor: '#F4C2C2',
      preferredUnitTypes: ['couple', 'ritzy', 'beverly'],
      sleepWindow: { start: 23.5, end: 7.0 },
      summary: 'Cùng nhau nấu cơm tối, dọn dẹp nhà cửa, ngồi sofa tâm sự chuyện tương lai và nâng niu từng món đồ mới.',
      schedule: Object.freeze([
        {
          start: 0.0,
          end: 7.0,
          state: 'sleeping',
          location: 'bed',
          label: 'Ngủ ngon trong căn hộ chung ấm áp',
          icon: '💤',
          isAtHome: true,
          windowLit: false,
          moodTag: 'sleeping',
        },
        {
          start: 7.0,
          end: 8.25,
          state: 'morning_together',
          location: 'kitchen',
          label: 'Cùng nhau làm bánh mì ốp la và cà phê sáng',
          icon: '🍳',
          isAtHome: true,
          windowLit: false,
          moodTag: 'morning',
        },
        {
          start: 8.25,
          end: 17.75,
          state: 'working_away',
          location: 'outside',
          label: 'Đi làm ngoài thành phố, trưa nhắn tin hỏi thăm nhau',
          icon: '💼',
          isAtHome: false,
          windowLit: false,
          moodTag: 'away',
        },
        {
          start: 17.75,
          end: 19.0,
          state: 'grocery_stroll',
          location: 'lobby',
          label: 'Ghé siêu thị dưới sảnh mua rau củ tươi cho bữa tối',
          icon: '🛍️',
          isAtHome: false,
          windowLit: false,
          moodTag: 'evening',
        },
        {
          start: 19.0,
          end: 20.5,
          state: 'cooking_together',
          location: 'kitchen',
          label: 'Một người nấu canh, một người nhặt rau rộn rã tiếng cười',
          icon: '🥘',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 20.5,
          end: 21.5,
          state: 'tidying_home',
          location: 'room',
          label: 'Cùng rửa chén, lau bàn và sắp lại góc nội thất mới',
          icon: '✨',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 21.5,
          end: 23.5,
          state: 'sofa_heart_to_heart',
          location: 'sofa',
          label: 'Ngồi sofa đắp chăn mỏng tâm sự chuyện tương lai',
          icon: '🛋️',
          isAtHome: true,
          windowLit: true,
          moodTag: 'evening',
        },
        {
          start: 23.5,
          end: 24.0,
          state: 'sleeping',
          location: 'bed',
          label: 'Tắt đèn ngủ, chúc nhau ngủ ngon',
          icon: '🌙',
          isAtHome: true,
          windowLit: false,
          moodTag: 'sleeping',
        },
      ]),
      ambientDialogues: Object.freeze({
        morning: [
          'Sáng nào cũng có mùi bánh mì nướng với tiếng cười nhỏ trong bếp, đi làm cũng thấy phấn chấn hẳn.',
          'Hôm nay hai đứa hứa về sớm một chút để treo thêm khung ảnh kỷ niệm lên bức tường phòng khách.',
        ],
        afternoon: [
          'Vừa chọn mua được cái thảm màu kem hợp tông căn hộ lắm, nóng lòng tối về trải thử quá.',
          'Đi ngang tiệm cây cảnh mua thêm chậu trầu bà nhỏ, nhà có thêm chút xanh là thấy có sức sống liền.',
        ],
        evening: [
          'Hai đứa cùng đứng trong gian bếp nhỏ nấu nồi canh chua, đơn giản vậy mà thấy hạnh phúc tràn đầy.',
          'Ngồi tựa vai nhau trên sofa tính chuyện sang năm đi du lịch biển, chỉ cần bên nhau là đủ.',
          'Nhìn từng món đồ mới trong phòng được lau chùi cẩn thận, cảm giác đây thật sự là tổ ấm đầu tiên của tụi mình.',
        ],
        late_night: [
          'Nửa đêm cả hai vẫn chưa ngủ, rủ nhau ra cửa sổ ngắm ánh đèn vàng ngoài hành lang rồi thủ thỉ đủ chuyện.',
          'Ngoài kia thành phố đã lặng thinh, còn trong căn hộ nhỏ này vẫn ấm hơi trà và lời hứa cho ngày mai.',
        ],
        general: [
          'Mỗi lần chủ nhà nâng cấp thêm món nội thất mới, hai đứa lại vui như trẻ con được quà vậy.',
          'Không cần biệt thự sang trọng, chỉ cần một căn hộ ấm cúng để tối về cùng nhau nấu bữa cơm nóng.',
        ],
      }),
    }),
  });

  // ==========================================================================
  // 2. KHO TÂM SỰ & ĐÁNH GIÁ CẢM XÚC THEO NGỮ CẢNH (36 REVIEWS)
  // ==========================================================================
  // Trigger keys chuẩn hóa:
  //   - 'upgrade_ac'        : Nâng cấp Điều hòa
  //   - 'upgrade_bed'       : Nâng cấp Giường / Đệm
  //   - 'upgrade_kitchen'   : Nâng cấp Bếp trong phòng
  //   - 'facility_eatery'   : Mở / nâng cấp Quán Ăn dưới chân tòa nhà
  //   - 'facility_cafe'     : Mở / nâng cấp Quán Cà Phê dưới chân tòa nhà
  //   - 'midnight_moment'   : Khoảnh khắc nửa đêm (00:00–03:00)
  //   - 'upgrade_desk'      : Nâng cấp Bàn học / Góc làm việc
  //   - 'facility_park'     : Công viên / Không gian xanh quanh khu phố
  const CONTEXTUAL_REVIEWS = Object.freeze([
    // --- A. KHI NÂNG CẤP ĐIỀU HÒA (8 reviews) ---
    {
      id: 'rev_ac_01',
      trigger: 'upgrade_ac',
      archetypes: ['student'],
      title: 'Gió mát giữa mùa ôn thi',
      mood: 'happy',
      rating: 5,
      icon: '❄️',
      text: 'Trưa hè nắng đổ lửa mà mở điều hòa mới lên là cả phòng dịu mát ngay tức thì. Ngồi ôn bài không còn mồ hôi ướt vở nữa, cảm ơn chủ nhà nhiều lắm!',
    },
    {
      id: 'rev_ac_02',
      trigger: 'upgrade_ac',
      archetypes: ['office_worker'],
      title: 'Cứu cánh sau giờ tan tầm nắng gắt',
      mood: 'relieved',
      rating: 5,
      icon: '🌬️',
      text: 'Đi ngoài đường khói bụi nóng bức đến mệt lả, vừa mở cửa phòng đón luồng gió mát rượi từ chiếc điều hòa mới mà muốn tan chảy luôn.',
    },
    {
      id: 'rev_ac_03',
      trigger: 'upgrade_ac',
      archetypes: ['retiree'],
      title: 'Giấc ngủ trưa êm đềm hơn',
      mood: 'peaceful',
      rating: 5,
      icon: '🍃',
      text: 'Điều hòa mới chạy êm ru, không ồn ào mà hơi mát cứ thoang thoảng dễ chịu. Trưa hè oi ả mà bác vẫn chợp mắt ngon lành được cả tiếng.',
    },
    {
      id: 'rev_ac_04',
      trigger: 'upgrade_ac',
      archetypes: ['young_couple'],
      title: 'Bữa cơm trưa cuối tuần thật mát mẻ',
      mood: 'warm',
      rating: 5,
      icon: '❄️',
      text: 'Hôm nay trời nóng 38 độ nhưng hai đứa vẫn vui vẻ bày mâm cơm trong phòng mát lạnh. Đúng là khoản nâng cấp đáng giá nhất mùa hè này!',
    },
    {
      id: 'rev_ac_05',
      trigger: 'upgrade_ac',
      archetypes: ['student'],
      title: 'Chẳng còn phải trốn nắng ra quán nữa',
      mood: 'happy',
      rating: 5,
      icon: '🧊',
      text: 'Trước cứ trưa nắng là phải vác laptop chạy ra thư viện tránh nóng, giờ có điều hòa mới mát rượi ở phòng tiết kiệm được bao nhiêu tiền nước.',
    },
    {
      id: 'rev_ac_06',
      trigger: 'upgrade_ac',
      archetypes: ['office_worker'],
      title: 'Gió dịu và không khí trong lành',
      mood: 'relieved',
      rating: 5,
      icon: '💨',
      text: 'Chủ nhà lắp máy lạnh mới tinh, gió tỏa đều chứ không phả thẳng gây buốt đầu. Tối về bật 26 độ là thấy nhẹ hết cả người.',
    },
    {
      id: 'rev_ac_07',
      trigger: 'upgrade_ac',
      archetypes: ['young_couple'],
      title: 'Tổ ấm nhỏ tránh cái oi ả thành phố',
      mood: 'warm',
      rating: 5,
      icon: '🫧',
      text: 'Ngoài cửa sổ nắng chói chang mà trong nhà mát rượi như mùa thu. Hai đứa cứ nhìn nhau cười bảo may mắn thật khi thuê được phòng này.',
    },
    {
      id: 'rev_ac_08',
      trigger: 'upgrade_ac',
      archetypes: ['retiree'],
      title: 'Ấm lòng vì sự chu đáo của chủ nhà',
      mood: 'grateful',
      rating: 5,
      icon: '🌿',
      text: 'Mới chớm vào đợt nắng gắt mà chủ nhà đã kịp thay điều hòa mới cho phòng. Người già sợ nhất cái nóng hầm hập, giờ thì yên tâm lắm rồi.',
    },

    // --- B. KHI NÂNG CẤP GIƯỜNG / ĐỆM (8 reviews) ---
    {
      id: 'rev_bed_01',
      trigger: 'upgrade_bed',
      archetypes: ['office_worker'],
      title: 'Chiếc đệm cứu rỗi tấm lưng sau ngày OT',
      mood: 'relieved',
      rating: 5,
      icon: '🛏️',
      text: 'Tăng ca tới 11 giờ đêm ê ẩm cả sống lưng, vừa ngả người xuống chiếc đệm êm ái mới thay mà mọi mệt mỏi như được ôm ấp tan ra hết.',
    },
    {
      id: 'rev_bed_02',
      trigger: 'upgrade_bed',
      archetypes: ['student'],
      title: 'Ngủ sâu sau đêm cày đề cương',
      mood: 'happy',
      rating: 5,
      icon: '☁️',
      text: 'Học khuya đến hai giờ sáng rã rời cổ vai, đặt lưng lên chiếc đệm mới mềm như mây là ngủ một mạch tới sáng không hề đau lưng.',
    },
    {
      id: 'rev_bed_03',
      trigger: 'upgrade_bed',
      archetypes: ['retiree'],
      title: 'Sáng dậy xương khớp nhẹ nhõm',
      mood: 'peaceful',
      rating: 5,
      icon: '🌙',
      text: 'Đệm mới có độ nâng đỡ vừa vặn, không bị lún đau lưng như trước nữa. Sáng 5 giờ rưỡi dậy tập dưỡng sinh thấy bước chân khỏe khoắn hẳn.',
    },
    {
      id: 'rev_bed_04',
      trigger: 'upgrade_bed',
      archetypes: ['young_couple'],
      title: 'Góc bình yên sau một ngày bận rộn',
      mood: 'warm',
      rating: 5,
      icon: '🧸',
      text: 'Chiếc giường mới rộng rãi với bộ ga màu kem nhìn cưng xỉu. Tối nào hai đứa cũng tranh nhau kể chuyện ngày hôm nay trên chiếc đệm êm ru này.',
    },
    {
      id: 'rev_bed_05',
      trigger: 'upgrade_bed',
      archetypes: ['office_worker'],
      title: 'Sạc đầy năng lượng cho sáng thứ Hai',
      mood: 'grateful',
      rating: 5,
      icon: '✨',
      text: 'Hóa ra đi làm cả tuần chỉ cần một giấc ngủ thật ngon trên chiếc đệm tử tế là đủ lấy lại tinh thần. Cảm ơn chủ nhà đã tâm lý đến vậy.',
    },
    {
      id: 'rev_bed_06',
      trigger: 'upgrade_bed',
      archetypes: ['student'],
      title: 'Cẩn thận kẻo sáng mai lại ngủ nướng mất!',
      mood: 'playful',
      rating: 5,
      icon: '😴',
      text: 'Đệm mới êm quá mức cho phép rồi chủ nhà ơi, kiểu này phải đặt thêm hai cái báo thức mới đủ nghị lực rời khỏi giường đi học mất thôi.',
    },
    {
      id: 'rev_bed_07',
      trigger: 'upgrade_bed',
      archetypes: ['young_couple'],
      title: 'Thơm mùi vải mới và nắng sớm',
      mood: 'warm',
      rating: 5,
      icon: '🌼',
      text: 'Chủ nhật hai đứa chỉ muốn nằm nướng trên chiếc giường mới nghe tiếng chim ngoài ban công. Cảm giác như đang đi nghỉ dưỡng ngay tại nhà mình.',
    },
    {
      id: 'rev_bed_08',
      trigger: 'upgrade_bed',
      archetypes: ['retiree'],
      title: 'Trọn vẹn một giấc ngủ tuổi già',
      mood: 'grateful',
      rating: 5,
      icon: '💛',
      text: 'Có tuổi rồi chỉ quý nhất là giấc ngủ không bị chập chờn. Từ hôm có giường mới êm ái, đêm nào bác cũng ngủ một giấc thẳng tới tờ mờ sáng.',
    },

    // --- C. KHI NÂNG CẤP BẾP / MỞ QUÁN ĂN, QUÁN CÀ PHÊ DƯỚI CHÂN TÒA NHÀ (10 reviews) ---
    {
      id: 'rev_food_01',
      trigger: 'facility_eatery',
      archetypes: ['office_worker'],
      title: 'Bát canh nóng lúc 10 giờ đêm',
      mood: 'touched',
      rating: 5,
      icon: '🍲',
      text: 'Đi làm về muộn rã rời mà bước xuống chân tòa nhà vẫn còn quán ăn sáng đèn nghi ngút khói. Ăn bát cơm nóng mà thấy lòng ấm hẳn, bớt hẳn nỗi tủi thân xa nhà.',
    },
    {
      id: 'rev_food_02',
      trigger: 'facility_eatery',
      archetypes: ['student'],
      title: 'Mùi cơm nhà giữa lòng phố lạ',
      mood: 'touched',
      rating: 5,
      icon: '🍚',
      text: 'Cuối tháng ngán mì gói quá, may có quán ăn ngay dưới sảnh bán đĩa cơm canh bình dân ngon như mẹ nấu. Ăn xong thấy có sức học tiếp tới khuya.',
    },
    {
      id: 'rev_food_03',
      trigger: 'facility_cafe',
      archetypes: ['student'],
      title: 'Góc nhỏ thơm mùi cà phê cho ngày ôn bài',
      mood: 'happy',
      rating: 5,
      icon: '☕',
      text: 'Từ ngày dưới chân tòa nhà mở quán cà phê nhỏ xinh, hôm nào bí ý tưởng mình lại ôm vở xuống gọi ly bạc xỉu. Vừa gần phòng vừa yên tĩnh dễ chịu.',
    },
    {
      id: 'rev_food_04',
      trigger: 'facility_cafe',
      archetypes: ['office_worker'],
      title: 'Tiết kiệm được 15 phút buổi sáng',
      mood: 'happy',
      rating: 5,
      icon: '🥐',
      text: '7 giờ 30 vội đi làm chỉ cần tạt qua quán cà phê ngay dưới sảnh cầm ly cà phê sữa nóng với chiếc bánh mì. Một buổi sáng vội vã bỗng dưng dịu dàng hơn hẳn.',
    },
    {
      id: 'rev_food_05',
      trigger: 'upgrade_kitchen',
      archetypes: ['young_couple'],
      title: 'Gian bếp nhỏ thơm lừng mỗi tối',
      mood: 'warm',
      rating: 5,
      icon: '🥘',
      text: 'Từ khi nâng cấp góc bếp mới sạch bóng, tối nào hai đứa cũng hào hứng đi chợ về nấu ăn chung. Tiếng xèo xèo trong chảo nghe vui tai mà ấm cúng lạ kỳ.',
    },
    {
      id: 'rev_food_06',
      trigger: 'upgrade_kitchen',
      archetypes: ['student'],
      title: 'Tự nấu được bữa cơm tươm tất',
      mood: 'grateful',
      rating: 5,
      icon: '🍳',
      text: 'Có góc bếp mới gọn gàng nên mình tự nấu canh trứng với rau luộc ăn mỗi tối. Vừa đỡ tốn tiền cuối tháng, vừa đỡ nhớ mâm cơm ở quê.',
    },
    {
      id: 'rev_food_07',
      trigger: 'facility_eatery',
      archetypes: ['retiree'],
      title: 'Hôm nào mỏi chân cũng có bữa ngon',
      mood: 'peaceful',
      rating: 5,
      icon: '🍜',
      text: 'Những ngày trái gió trở trời ngại đứng bếp, bác chỉ cần đi bộ mấy bước xuống quán ăn dưới nhà là có tô phở nóng hổi, cô chủ quán lại niềm nở nữa.',
    },
    {
      id: 'rev_food_08',
      trigger: 'facility_cafe',
      archetypes: ['retiree'],
      title: 'Chỗ hẹn trà chiều của xóm mình',
      mood: 'peaceful',
      rating: 5,
      icon: '🫖',
      text: 'Chiều nào bác cũng xuống quán cà phê tầng trệt ngồi nghe nhạc nhẹ, nhìn mấy cháu trẻ đi học đi làm qua lại mà thấy khu phố mình có sức sống quá chừng.',
    },
    {
      id: 'rev_food_09',
      trigger: 'upgrade_kitchen',
      archetypes: ['office_worker'],
      title: 'Về nhà có nồi cháo nóng tự tay nấu',
      mood: 'relieved',
      rating: 5,
      icon: '🥣',
      text: 'Cuối tuần rảnh tay đứng trong căn bếp mới sáng sủa nấu nồi súp cho cả tuần. Sống một mình không còn thấy lạnh lẽo khi căn phòng có mùi thức ăn ấm áp.',
    },
    {
      id: 'rev_food_10',
      trigger: 'facility_cafe',
      archetypes: ['young_couple'],
      title: 'Buổi hẹn hò 5 phút ngay dưới nhà',
      mood: 'warm',
      rating: 5,
      icon: '🧁',
      text: 'Tối thứ Sáu không cần đi đâu xa, hai đứa chỉ cần mặc đồ ở nhà xuống quán cà phê dưới chân tòa nhà chia nhau miếng bánh ngọt là đủ lãng mạn rồi.',
    },

    // --- D. KHOẢNH KHẮC NỬA ĐÊM 00:00–03:00 (8 reviews) ---
    {
      id: 'rev_mid_01',
      trigger: 'midnight_moment',
      archetypes: ['student'],
      title: 'Ánh đèn vàng hành lang lúc 2 giờ sáng',
      mood: 'touched',
      rating: 5,
      icon: '🕯️',
      text: '1 giờ 45 phút sáng ra hành lang vươn vai sau mấy tiếng ôn thi, nhìn dãy đèn vàng vẫn sáng ấm áp mà bỗng thấy mình không hề đơn độc giữa thành phố rộng lớn này.',
    },
    {
      id: 'rev_mid_02',
      trigger: 'midnight_moment',
      archetypes: ['office_worker'],
      title: 'Ngọn đèn chờ người về muộn',
      mood: 'touched',
      rating: 5,
      icon: '🌙',
      text: 'Gần nửa đêm mới bước vào cổng khu trọ, ánh đèn hành lang hắt xuống bậc thềm dịu nhẹ như có ai đó vẫn thức đợi mình về. Tự nhiên sống mũi cay cay mà lòng nhẹ tênh.',
    },
    {
      id: 'rev_mid_03',
      trigger: 'midnight_moment',
      archetypes: ['office_worker'],
      title: 'Bình yên sau màn hình laptop lúc 00:20',
      mood: 'peaceful',
      rating: 5,
      icon: '✨',
      text: 'Gấp laptop lại sau khi gửi xong báo cáo lúc nửa đêm, hé rèm thấy vài khung cửa sổ hàng xóm cũng còn le lói đèn. Hóa ra giữa đêm khuya mình vẫn có những người bạn đồng hành thầm lặng.',
    },
    {
      id: 'rev_mid_04',
      trigger: 'midnight_moment',
      archetypes: ['student'],
      title: 'Đêm khuya nhưng không hề lạnh lẽo',
      mood: 'warm',
      rating: 5,
      icon: '🌟',
      text: 'Đang ôn bài lúc 2 giờ sáng thì thoáng nghe tiếng gió nhẹ ngoài ban công và nhìn ánh đèn vàng ấm dưới sân. Cảm giác được che chở trong căn phòng nhỏ này thật dễ chịu.',
    },
    {
      id: 'rev_mid_05',
      trigger: 'midnight_moment',
      archetypes: ['young_couple'],
      title: 'Phố ngủ say, nhà mình vẫn ấm',
      mood: 'warm',
      rating: 5,
      icon: '💛',
      text: '0 giờ 30 hai đứa vẫn chưa ngủ, đứng bên cửa sổ pha ly sữa ấm nhìn ánh đèn vàng ngoài hành lang. Thành phố có ồn ào đến đâu, về tới đây là mọi bão giông đều dừng lại ngoài cửa.',
    },
    {
      id: 'rev_mid_06',
      trigger: 'midnight_moment',
      archetypes: ['retiree'],
      title: 'Lời chúc ngủ ngon thầm lặng lúc 1 giờ sáng',
      mood: 'peaceful',
      rating: 5,
      icon: '🏮',
      text: 'Nửa đêm dậy uống ngụm nước, nhìn ánh đèn vàng ngoài hành lang hắt qua khe cửa mà thấy khu nhà an lành quá. Mong mấy cháu còn thức khuya học hành, làm việc sớm được nghỉ ngơi.',
    },
    {
      id: 'rev_mid_07',
      trigger: 'midnight_moment',
      archetypes: ['student'],
      title: 'Nhật ký 02:10 sáng gửi chủ nhà',
      mood: 'grateful',
      rating: 5,
      icon: '📝',
      text: 'Cảm ơn chủ nhà luôn bật đèn hành lang vàng dịu suốt đêm. Những hôm nhớ nhà hay áp lực thi cử, chỉ cần nhìn quầng sáng ấm ấy là thấy vững tâm hơn rất nhiều.',
    },
    {
      id: 'rev_mid_08',
      trigger: 'midnight_moment',
      archetypes: ['office_worker'],
      title: 'Một chốn nương náu dịu dàng',
      mood: 'touched',
      rating: 5,
      icon: '🌃',
      text: 'Có những đêm 1 giờ sáng ngồi lặng thinh nghe tiếng đồng hồ tích tắc, bỗng thấy biết ơn căn phòng nhỏ này vì đã ôm ấp những ước mơ còn dang dở của mình.',
    },

    // --- E. NGỮ CẢNH BỔ SUNG: GÓC HỌC TẬP & CÔNG VIÊN (2 reviews) ---
    {
      id: 'rev_desk_01',
      trigger: 'upgrade_desk',
      archetypes: ['student', 'office_worker'],
      title: 'Góc bàn mới sáng sủa có thêm cảm hứng',
      mood: 'happy',
      rating: 5,
      icon: '📚',
      text: 'Bàn học mới rộng rãi kèm ánh đèn vàng không chói mắt, đặt thêm chậu cây nhỏ lên là muốn ngồi vào học ngay cả khi trời mưa rả rích.',
    },
    {
      id: 'rev_park_01',
      trigger: 'facility_park',
      archetypes: ['retiree', 'young_couple'],
      title: 'Khoảng xanh bình yên ngay cạnh nhà',
      mood: 'peaceful',
      rating: 5,
      icon: '🌳',
      text: 'Sáng sớm hay chiều mát chỉ cần tản bộ vài bước ra công viên gần khu nhà là nghe chim hót líu lo, cảm giác sống ở đây thật sự rất đáng quý.',
    },
  ]);

  // ==========================================================================
  // 3. TIỆN ÍCH THỜI GIAN & CHUẨN HÓA NGỮ CẢNH
  // ==========================================================================
  function normalizeHour(hourInput) {
    if (hourInput instanceof Date) {
      return hourInput.getHours() + hourInput.getMinutes() / 60;
    }
    if (typeof hourInput === 'string' && hourInput.includes(':')) {
      const [h, m] = hourInput.split(':').map(Number);
      if (Number.isFinite(h)) {
        const total = h + (Number.isFinite(m) ? m / 60 : 0);
        return ((total % 24) + 24) % 24;
      }
    }
    if (Number.isFinite(Number(hourInput))) {
      const num = Number(hourInput);
      return ((num % 24) + 24) % 24;
    }
    const now = new Date();
    return now.getHours() + now.getMinutes() / 60;
  }

  function formatHourLabel(hourFloat) {
    const hVal = normalizeHour(hourFloat);
    const totalMinutes = Math.floor(hVal * 60) % (24 * 60);
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function isMidnightWindow(hourInput) {
    const h = normalizeHour(hourInput);
    return h >= 0 && h < 3;
  }

  function getTimeOfDayBucket(hourFloat) {
    const h = normalizeHour(hourFloat);
    if (h >= 0 && h < 4.5) return 'late_night';
    if (h >= 4.5 && h < 11.5) return 'morning';
    if (h >= 11.5 && h < 17.5) return 'afternoon';
    if (h >= 17.5 && h < 22.0) return 'evening';
    return 'late_night';
  }

  function normalizeTriggerKey(rawKey) {
    const key = String(rawKey || '').trim().toLowerCase();
    if (!key) return '';

    if (
      key === 'upgrade_ac' ||
      key.includes('ac') ||
      key.includes('aircon') ||
      key.includes('air_cond') ||
      key.includes('dieu_hoa') ||
      key.includes('điều hòa') ||
      key.includes('may_lanh') ||
      key.includes('máy lạnh')
    ) {
      return 'upgrade_ac';
    }

    if (
      key === 'upgrade_bed' ||
      key.includes('bed') ||
      key.includes('mattress') ||
      key.includes('giuong') ||
      key.includes('giường') ||
      key.includes('dem') ||
      key.includes('đệm') ||
      key.includes('nệm')
    ) {
      return 'upgrade_bed';
    }

    if (
      key === 'upgrade_kitchen' ||
      key.includes('kitchen') ||
      key.includes('stove') ||
      key.includes('bep') ||
      key.includes('bếp')
    ) {
      return 'upgrade_kitchen';
    }

    if (
      key === 'facility_eatery' ||
      key.includes('eatery') ||
      key.includes('restaurant') ||
      key.includes('diner') ||
      key.includes('food') ||
      key.includes('quan_an') ||
      key.includes('quán ăn') ||
      key.includes('bbq')
    ) {
      return 'facility_eatery';
    }

    if (
      key === 'facility_cafe' ||
      key.includes('cafe') ||
      key.includes('coffee') ||
      key.includes('ca_phe') ||
      key.includes('cà phê') ||
      key.includes('bakery')
    ) {
      return 'facility_cafe';
    }

    if (
      key === 'midnight_moment' ||
      key.includes('midnight') ||
      key.includes('nua_dem') ||
      key.includes('nửa đêm')
    ) {
      return 'midnight_moment';
    }

    if (
      key === 'upgrade_desk' ||
      key.includes('desk') ||
      key.includes('study') ||
      key.includes('ban_hoc') ||
      key.includes('bàn')
    ) {
      return 'upgrade_desk';
    }

    if (
      key === 'facility_park' ||
      key.includes('park') ||
      key.includes('garden') ||
      key.includes('cong_vien') ||
      key.includes('công viên')
    ) {
      return 'facility_park';
    }

    return key;
  }

  function hashString(str) {
    const s = String(str || '');
    let hash = 0;
    for (let i = 0; i < s.length; i += 1) {
      hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
    }
    return hash;
  }

  // ==========================================================================
  // 4. LƯU TRỮ AN TOÀN VÀO LOCALSTORAGE (`cozy_slice_of_life_v1`)
  // ==========================================================================
  function createDefaultStore() {
    return {
      version: STORAGE_VERSION,
      residentProfiles: {},
      worldContext: {
        roomUpgrades: {},
        facilities: {
          eatery: false,
          cafe: false,
          park: false,
        },
        lastMidnightReviewAt: 0,
      },
      reviews: [],
      triggeredKeys: {},
      updatedAt: Date.now(),
    };
  }

  function loadStore() {
    const fallback = createDefaultStore();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;

      return {
        version: STORAGE_VERSION,
        residentProfiles:
          parsed.residentProfiles && typeof parsed.residentProfiles === 'object'
            ? parsed.residentProfiles
            : {},
        worldContext: {
          roomUpgrades:
            parsed.worldContext &&
            parsed.worldContext.roomUpgrades &&
            typeof parsed.worldContext.roomUpgrades === 'object'
              ? parsed.worldContext.roomUpgrades
              : {},
          facilities: {
            eatery: Boolean(parsed.worldContext?.facilities?.eatery),
            cafe: Boolean(parsed.worldContext?.facilities?.cafe),
            park: Boolean(parsed.worldContext?.facilities?.park),
          },
          lastMidnightReviewAt: Number(parsed.worldContext?.lastMidnightReviewAt) || 0,
        },
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews.slice(0, MAX_REVIEW_HISTORY) : [],
        triggeredKeys:
          parsed.triggeredKeys && typeof parsed.triggeredKeys === 'object'
            ? parsed.triggeredKeys
            : {},
        updatedAt: Number(parsed.updatedAt) || Date.now(),
      };
    } catch {
      return fallback;
    }
  }

  let store = loadStore();
  const listeners = new Map();

  function saveStore() {
    store.updatedAt = Date.now();
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      return true;
    } catch {
      return false;
    }
  }

  function emit(eventName, payload) {
    listeners.get(eventName)?.forEach((fn) => {
      try {
        fn(payload);
      } catch {
        /* Giữ an toàn nếu listener bên ngoài lỗi */
      }
    });
    if (global.CozyBridge && typeof global.CozyBridge.emit === 'function') {
      try {
        global.CozyBridge.emit(`sliceOfLife:${eventName}`, payload);
      } catch {
        /* Bỏ qua */
      }
    }
  }

  // ==========================================================================
  // 5. NHẬN DIỆN & GÁN NHÓM CƯ DÂN (ARCHETYPE ASSIGNMENT)
  // ==========================================================================
  const ARCHETYPE_IDS = Object.keys(RESIDENT_ARCHETYPES);

  function inferArchetype(meta = {}) {
    if (typeof meta === 'string') {
      if (RESIDENT_ARCHETYPES[meta]) return meta;
      if (store.residentProfiles[meta]?.archetypeId) {
        return store.residentProfiles[meta].archetypeId;
      }
      return ARCHETYPE_IDS[hashString(meta) % ARCHETYPE_IDS.length];
    }

    if (meta.archetypeId && RESIDENT_ARCHETYPES[meta.archetypeId]) {
      return meta.archetypeId;
    }

    const joined = [
      meta.job,
      meta.role,
      meta.occupation,
      meta.tag,
      meta.bio,
      meta.roomType,
      meta.unitType,
      meta.name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (
      meta.isCouple ||
      meta.partnerId ||
      /couple|cặp đôi|vợ chồng|gia đình|family|tổ ấm/.test(joined)
    ) {
      return 'young_couple';
    }
    if (
      (Number.isFinite(meta.age) && meta.age >= 58) ||
      /hưu|retire|lớn tuổi|ông |bà |bác |cụ |elder|senior|giáo viên nghỉ/.test(joined)
    ) {
      return 'retiree';
    }
    if (
      (Number.isFinite(meta.age) && meta.age <= 22) ||
      /sinh viên|học sinh|student|ôn thi|đại học|intern|thực tập/.test(joined)
    ) {
      return 'student';
    }
    if (/văn phòng|công sở|office|nhân viên|kế toán|designer|dev|lập trình|marketing|manager|ot/.test(joined)) {
      return 'office_worker';
    }

    const seed = meta.id || meta.residentId || meta.name || 'resident';
    return ARCHETYPE_IDS[hashString(seed) % ARCHETYPE_IDS.length];
  }

  function assignArchetype(residentId, archetypeOrMeta = {}) {
    const id = String(residentId || '').trim();
    if (!id) return null;

    let archetypeId = '';
    let meta = {};

    if (typeof archetypeOrMeta === 'string' && RESIDENT_ARCHETYPES[archetypeOrMeta]) {
      archetypeId = archetypeOrMeta;
    } else if (archetypeOrMeta && typeof archetypeOrMeta === 'object') {
      meta = archetypeOrMeta;
      archetypeId = inferArchetype({ ...meta, id });
    } else {
      archetypeId = inferArchetype(id);
    }

    const existing = store.residentProfiles[id] || {};
    const profile = {
      residentId: id,
      name: meta.name || existing.name || `Cư dân ${id}`,
      roomId: meta.roomId || existing.roomId || null,
      archetypeId,
      assignedAt: existing.assignedAt || Date.now(),
    };

    store.residentProfiles[id] = profile;
    saveStore();
    return { ...profile };
  }

  function resolveResident(residentInput) {
    if (!residentInput) {
      return {
        residentId: 'guest',
        name: 'Cư dân khu trọ',
        roomId: null,
        archetypeId: 'student',
      };
    }

    if (typeof residentInput === 'string') {
      if (RESIDENT_ARCHETYPES[residentInput]) {
        return {
          residentId: residentInput,
          name: RESIDENT_ARCHETYPES[residentInput].name,
          roomId: null,
          archetypeId: residentInput,
        };
      }
      if (store.residentProfiles[residentInput]) {
        return { ...store.residentProfiles[residentInput] };
      }
      return assignArchetype(residentInput);
    }

    const id = String(residentInput.id || residentInput.residentId || residentInput.name || 'guest');
    if (store.residentProfiles[id]) {
      const merged = {
        ...store.residentProfiles[id],
        name: residentInput.name || store.residentProfiles[id].name,
        roomId: residentInput.roomId || store.residentProfiles[id].roomId,
      };
      if (residentInput.archetypeId && RESIDENT_ARCHETYPES[residentInput.archetypeId]) {
        merged.archetypeId = residentInput.archetypeId;
      }
      store.residentProfiles[id] = merged;
      saveStore();
      return { ...merged };
    }

    return assignArchetype(id, residentInput);
  }

  // ==========================================================================
  // 6. TRA CỨU HOẠT ĐỘNG 24 GIỜ & LỜI THOẠI ĐỜI THƯỜNG
  // ==========================================================================
  function getActivityByTime(archetypeId, hourInput) {
    const archetype = RESIDENT_ARCHETYPES[archetypeId] || RESIDENT_ARCHETYPES.student;
    const hour = normalizeHour(hourInput);

    let slot = archetype.schedule.find((s) => hour >= s.start && hour < s.end);
    if (!slot) {
      slot = archetype.schedule[archetype.schedule.length - 1];
    }

    return {
      archetypeId: archetype.id,
      archetypeName: archetype.name,
      shortLabel: archetype.shortLabel,
      badgeIcon: archetype.badgeIcon,
      accentColor: archetype.accentColor,
      hour,
      timeFormatted: formatHourLabel(hour),
      state: slot.state,
      location: slot.location,
      label: slot.label,
      icon: slot.icon,
      isAtHome: slot.isAtHome,
      windowLit: slot.windowLit,
      moodTag: slot.moodTag,
      isMidnight: isMidnightWindow(hour),
      slotStart: slot.start,
      slotEnd: slot.end,
      nextChangeHour: slot.end >= 24 ? 0 : slot.end,
    };
  }

  function pickAmbientDialogue(archetypeId, hourInput, seedKey = '') {
    const archetype = RESIDENT_ARCHETYPES[archetypeId] || RESIDENT_ARCHETYPES.student;
    const bucket = getTimeOfDayBucket(hourInput);
    const pool =
      (archetype.ambientDialogues[bucket] && archetype.ambientDialogues[bucket].length
        ? archetype.ambientDialogues[bucket]
        : null) ||
      archetype.ambientDialogues.general ||
      [];

    if (!pool.length) return '';
    const idx = seedKey
      ? hashString(`${seedKey}_${bucket}_${Math.floor(normalizeHour(hourInput))}`) % pool.length
      : Math.floor(Math.random() * pool.length);
    return pool[idx];
  }

  function getResidentActivity(residentInput, hourInput) {
    const profile = resolveResident(residentInput);
    const activity = getActivityByTime(profile.archetypeId, hourInput);
    const dialogue = pickAmbientDialogue(profile.archetypeId, activity.hour, profile.residentId);

    return {
      residentId: profile.residentId,
      residentName: profile.name,
      roomId: profile.roomId,
      ...activity,
      dialogue,
    };
  }

  // ==========================================================================
  // 7. KÍCH HOẠT TÂM SỰ & ĐÁNH GIÁ THEO NGỮ CẢNH THỰC TẾ
  // ==========================================================================
  function pickTemplateForTrigger(triggerKey, archetypeId, usedTemplateIds = new Set()) {
    const exactMatch = CONTEXTUAL_REVIEWS.filter(
      (r) => r.trigger === triggerKey && r.archetypes.includes(archetypeId)
    );
    const fallbackMatch = CONTEXTUAL_REVIEWS.filter((r) => r.trigger === triggerKey);

    const freshExact = exactMatch.filter((r) => !usedTemplateIds.has(r.id));
    if (freshExact.length) {
      return freshExact[Math.floor(Math.random() * freshExact.length)];
    }

    const freshFallback = fallbackMatch.filter((r) => !usedTemplateIds.has(r.id));
    if (freshFallback.length) {
      return freshFallback[Math.floor(Math.random() * freshFallback.length)];
    }

    const pool = exactMatch.length ? exactMatch : fallbackMatch;
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function createAndStoreReview({
    trigger,
    resident,
    roomId = null,
    hour = null,
    dedupeKey = null,
    meta = {},
  }) {
    const triggerKey = normalizeTriggerKey(trigger);
    if (!triggerKey) return null;

    if (dedupeKey && store.triggeredKeys[dedupeKey]) {
      return null;
    }

    const profile = resolveResident(resident);
    const usedIds = new Set(store.reviews.map((r) => r.templateId));
    const template = pickTemplateForTrigger(triggerKey, profile.archetypeId, usedIds);
    if (!template) return null;

    const archetype = RESIDENT_ARCHETYPES[profile.archetypeId] || RESIDENT_ARCHETYPES.student;
    const hVal = normalizeHour(hour);

    const entry = {
      id: `sol_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      templateId: template.id,
      trigger: triggerKey,
      residentId: profile.residentId,
      residentName: profile.name,
      roomId: roomId || profile.roomId || null,
      archetypeId: archetype.id,
      archetypeName: archetype.name,
      badgeIcon: archetype.badgeIcon,
      icon: template.icon,
      title: template.title,
      text: template.text,
      mood: template.mood,
      rating: template.rating,
      gameHour: hVal,
      gameTimeLabel: formatHourLabel(hVal),
      createdAt: Date.now(),
      read: false,
      meta: meta && typeof meta === 'object' ? { ...meta } : {},
    };

    store.reviews.unshift(entry);
    if (store.reviews.length > MAX_REVIEW_HISTORY) {
      store.reviews = store.reviews.slice(0, MAX_REVIEW_HISTORY);
    }

    if (dedupeKey) {
      store.triggeredKeys[dedupeKey] = entry.createdAt;
    }

    saveStore();
    emit('newReview', { ...entry });
    return { ...entry };
  }

  function recordUpgradeContext(options = {}) {
    const triggerKey = normalizeTriggerKey(options.itemType || options.upgradeType || options.trigger);
    if (!triggerKey) return null;

    const roomId = String(options.roomId || options.resident?.roomId || 'default_room');
    const level = Math.max(1, Number(options.level) || 1);

    if (!store.worldContext.roomUpgrades[roomId]) {
      store.worldContext.roomUpgrades[roomId] = {};
    }
    const prevLevel = Number(store.worldContext.roomUpgrades[roomId][triggerKey]) || 0;
    store.worldContext.roomUpgrades[roomId][triggerKey] = Math.max(prevLevel, level);
    saveStore();

    const residentInput =
      options.resident ||
      (options.residentId
        ? {
            id: options.residentId,
            name: options.residentName,
            roomId,
            archetypeId: options.archetypeId,
          }
        : options.archetypeId || 'student');

    const dedupeKey = options.force ? null : `upg:${roomId}:${triggerKey}:lv${level}`;
    return createAndStoreReview({
      trigger: triggerKey,
      resident: residentInput,
      roomId,
      hour: options.hour,
      dedupeKey,
      meta: { itemType: triggerKey, level },
    });
  }

  function recordFacilityContext(options = {}) {
    const raw = String(options.facilityType || options.type || options.trigger || '').toLowerCase();
    const triggerKey = normalizeTriggerKey(raw);
    if (!triggerKey) return null;

    if (triggerKey === 'facility_eatery') store.worldContext.facilities.eatery = true;
    if (triggerKey === 'facility_cafe') store.worldContext.facilities.cafe = true;
    if (triggerKey === 'facility_park') store.worldContext.facilities.park = true;
    saveStore();

    const level = Math.max(1, Number(options.level) || 1);
    const residents = Array.isArray(options.residents) && options.residents.length
      ? options.residents
      : options.resident
        ? [options.resident]
        : Object.values(store.residentProfiles);

    const chosenResident = residents.length
      ? residents[Math.floor(Math.random() * residents.length)]
      : triggerKey === 'facility_cafe'
        ? 'student'
        : 'office_worker';

    const dedupeKey = options.force ? null : `fac:${triggerKey}:lv${level}`;
    return createAndStoreReview({
      trigger: triggerKey,
      resident: chosenResident,
      hour: options.hour,
      dedupeKey,
      meta: { facilityType: triggerKey, level },
    });
  }

  function checkMidnightMoments(residents = [], hourInput = null, options = {}) {
    const hour = normalizeHour(hourInput);
    if (!isMidnightWindow(hour)) return null;

    const now = Date.now();
    const cooldownMs = Number.isFinite(options.cooldownMs)
      ? options.cooldownMs
      : MIDNIGHT_COOLDOWN_MS;

    if (!options.force && now - (store.worldContext.lastMidnightReviewAt || 0) < cooldownMs) {
      return null;
    }

    const pool =
      Array.isArray(residents) && residents.length
        ? residents
        : Object.values(store.residentProfiles);

    let candidate = null;
    if (pool.length) {
      const awakeAtMidnight = pool.filter((r) => {
        const act = getResidentActivity(r, hour);
        return act.isAtHome && act.windowLit;
      });
      const source = awakeAtMidnight.length ? awakeAtMidnight : pool;
      candidate = source[Math.floor(Math.random() * source.length)];
    } else {
      candidate = Math.random() < 0.55 ? 'student' : 'office_worker';
    }

    store.worldContext.lastMidnightReviewAt = now;
    saveStore();

    return createAndStoreReview({
      trigger: 'midnight_moment',
      resident: candidate,
      hour,
      dedupeKey: null,
      meta: { midnightWindow: true },
    });
  }

  /**
   * Đánh giá tổng hợp bối cảnh hiện tại của tòa nhà/khu phố để tự động kích hoạt
   * đánh giá phù hợp mà không tạo trùng lặp.
   */
  function evaluateContextAndTrigger(snapshot = {}) {
    const created = [];
    const hour = normalizeHour(snapshot.hour);
    const residents = Array.isArray(snapshot.residents) ? snapshot.residents : [];

    // Đồng bộ hồ sơ cư dân nếu truyền vào
    residents.forEach((r) => {
      if (r && (r.id || r.residentId)) {
        resolveResident(r);
      }
    });

    // 1. Kiểm tra nâng cấp phòng (AC, Giường/Đệm, Bếp, Bàn học)
    if (Array.isArray(snapshot.rooms)) {
      snapshot.rooms.forEach((room) => {
        if (!room || !room.id) return;
        const roomResident =
          residents.find((r) => r.roomId === room.id) ||
          room.resident ||
          null;
        const upgrades = room.upgrades || room.furniture || {};
        Object.entries(upgrades).forEach(([itemKey, lv]) => {
          const level = Number(lv) || 0;
          if (level <= 0) return;
          const trig = normalizeTriggerKey(itemKey);
          if (['upgrade_ac', 'upgrade_bed', 'upgrade_kitchen', 'upgrade_desk'].includes(trig)) {
            const rev = recordUpgradeContext({
              roomId: room.id,
              itemType: trig,
              level,
              resident: roomResident || undefined,
              hour,
            });
            if (rev) created.push(rev);
          }
        });
      });
    }

    // 2. Kiểm tra tiện ích khu phố (Quán Ăn, Quán Cà Phê, Công Viên)
    if (snapshot.facilities && typeof snapshot.facilities === 'object') {
      Object.entries(snapshot.facilities).forEach(([facKey, val]) => {
        const level = typeof val === 'boolean' ? (val ? 1 : 0) : Number(val) || 0;
        if (level <= 0) return;
        const rev = recordFacilityContext({
          facilityType: facKey,
          level,
          residents,
          hour,
        });
        if (rev) created.push(rev);
      });
    }

    // 3. Kiểm tra khoảnh khắc nửa đêm 00:00–03:00
    if (isMidnightWindow(hour)) {
      const midnightRev = checkMidnightMoments(residents, hour);
      if (midnightRev) created.push(midnightRev);
    }

    return created;
  }

  // ==========================================================================
  // 8. TRUY VẤN DANH SÁCH ĐÁNH GIÁ & QUẢN LÝ TRẠNG THÁI
  // ==========================================================================
  function getLatestReviews(options = {}) {
    const limit = Number.isFinite(options.limit) ? Math.max(1, options.limit) : 20;
    const residentId = options.residentId ? String(options.residentId) : null;
    const archetypeId = options.archetypeId ? String(options.archetypeId) : null;
    const trigger = options.trigger ? normalizeTriggerKey(options.trigger) : null;
    const unreadOnly = Boolean(options.unreadOnly);

    return store.reviews
      .filter((r) => {
        if (residentId && r.residentId !== residentId) return false;
        if (archetypeId && r.archetypeId !== archetypeId) return false;
        if (trigger && r.trigger !== trigger) return false;
        if (unreadOnly && r.read) return false;
        return true;
      })
      .slice(0, limit)
      .map((r) => ({ ...r }));
  }

  function getResidentReviews(residentId, limit = 10) {
    return getLatestReviews({ residentId, limit });
  }

  function getContextualTemplates(trigger = null, archetypeId = null) {
    const trig = trigger ? normalizeTriggerKey(trigger) : null;
    return CONTEXTUAL_REVIEWS.filter((r) => {
      if (trig && r.trigger !== trig) return false;
      if (archetypeId && !r.archetypes.includes(archetypeId)) return false;
      return true;
    }).map((r) => ({ ...r, archetypes: [...r.archetypes] }));
  }

  function markReviewsRead(reviewIds = null) {
    let changed = 0;
    const idSet = Array.isArray(reviewIds) ? new Set(reviewIds) : null;

    store.reviews.forEach((r) => {
      if (!r.read && (!idSet || idSet.has(r.id))) {
        r.read = true;
        changed += 1;
      }
    });

    if (changed > 0) {
      saveStore();
      emit('reviewsRead', { count: changed, unread: getUnreadCount() });
    }
    return changed;
  }

  function getUnreadCount() {
    return store.reviews.reduce((acc, r) => acc + (r.read ? 0 : 1), 0);
  }

  function on(eventName, callback) {
    if (typeof callback !== 'function') return () => {};
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(callback);
    return () => listeners.get(eventName)?.delete(callback);
  }

  function getState() {
    return {
      version: store.version,
      residentProfiles: { ...store.residentProfiles },
      worldContext: {
        roomUpgrades: JSON.parse(JSON.stringify(store.worldContext.roomUpgrades)),
        facilities: { ...store.worldContext.facilities },
        lastMidnightReviewAt: store.worldContext.lastMidnightReviewAt,
      },
      totalReviews: store.reviews.length,
      unreadReviews: getUnreadCount(),
      updatedAt: store.updatedAt,
    };
  }

  function reset() {
    store = createDefaultStore();
    saveStore();
    emit('reset', getState());
    return getState();
  }

  // ==========================================================================
  // 9. TÍCH HỢP NHẸ VỚI COZYBRIDGE (NẾU CÓ)
  // ==========================================================================
  function bindOptionalBridge() {
    if (!global.CozyBridge || typeof global.CozyBridge.on !== 'function') return;

    global.CozyBridge.on('furnitureUpgraded', (payload) => {
      if (payload) recordUpgradeContext(payload);
    });

    global.CozyBridge.on('facilityUnlocked', (payload) => {
      if (payload) recordFacilityContext(payload);
    });
  }

  if (global.document && global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', bindOptionalBridge);
  } else {
    bindOptionalBridge();
  }

  // ==========================================================================
  // 10. XUẤT API SẠCH RA GLOBAL (`window.SliceOfLifeData`)
  // ==========================================================================
  const SliceOfLifeData = {
    STORAGE_KEY,
    RESIDENT_ARCHETYPES,
    CONTEXTUAL_REVIEWS,

    // Tra cứu nhóm cư dân & lịch trình 24h
    getAllArchetypes: () => Object.values(RESIDENT_ARCHETYPES),
    getArchetype: (id) => RESIDENT_ARCHETYPES[id] || null,
    inferArchetype,
    assignArchetype,
    getResidentProfile: (residentId) =>
      store.residentProfiles[residentId] ? { ...store.residentProfiles[residentId] } : null,
    getActivityByTime,
    getResidentActivity,
    getDialogueForResident: (residentInput, hourInput) => {
      const profile = resolveResident(residentInput);
      return pickAmbientDialogue(profile.archetypeId, hourInput, profile.residentId);
    },

    // Kho tâm sự & kích hoạt theo ngữ cảnh
    getContextualTemplates,
    recordUpgradeContext,
    recordFacilityContext,
    checkMidnightMoments,
    evaluateContextAndTrigger,
    triggerCustomReview: createAndStoreReview,

    // Lấy danh sách đánh giá mới nhất cho UI
    getLatestReviews,
    getResidentReviews,
    markReviewsRead,
    getUnreadCount,

    // Tiện ích & sự kiện
    normalizeHour,
    formatHourLabel,
    isMidnightWindow,
    normalizeTriggerKey,
    on,
    subscribe: on,
    getState,
    save: saveStore,
    reset,
  };

  global.SliceOfLifeData = SliceOfLifeData;
})(typeof window !== 'undefined' ? window : globalThis);
