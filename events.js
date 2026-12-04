/**
 * ============================================================================
 * COZY APARTMENT — GÓC TÂM SỰ & TƯ VẤN ĐỜI SỐNG CƯ DÂN (events.js)
 * ============================================================================
 * Module độc lập, gắn thêm vào cuối index.html mà không sửa bất kỳ file cũ nào:
 *   - sprites.js   (window.ChibiSprites)
 *   - srs.js       (window.SRS, window.CozyBridge)
 *   - building.js  (window.BUILDING_CONFIG, window.BuildingEngine)
 *   - residents.js (window.RESIDENT_PROFILES, window.ResidentsEngine)
 *
 * Bảo toàn 100% các khóa localStorage cũ.
 * Dữ liệu riêng của câu chuyện & quà kỷ niệm được lưu tách biệt tại: cozy_apt_events_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH NHỊP KÍCH HOẠT ÊM DỊU (5–8 PHÚT, TỐI ĐA 1–2 PHONG BÌ)
  // ==========================================================================
  const EVENTS_CONFIG = {
    storageKey: 'cozy_apt_events_v1',
    spawnMinMs: 5 * 60 * 1000,   // Tối thiểu 5 phút giữa các đợt gửi thư
    spawnMaxMs: 8 * 60 * 1000,   // Tối đa 8 phút giữa các đợt gửi thư
    firstLaunchDelayMs: 14 * 1000, // Lần đầu mở game chờ 14s gửi 1 lá thư mở màn êm dịu
    maxActiveEnvelopes: 2,       // Tối đa chỉ 1–2 cư dân hiện phong bì cùng lúc
    proximityDistance: 52,       // Khoảng cách Chủ nhà bước tới để tự mở thẻ tâm sự (px)
    reopenCooldownMs: 8000,      // Tránh tự mở lại liên tục ngay sau khi bấm Esc
    heartPctChoice1: 0.10,       // [1] Lời khuyên sâu sắc: +10% độ hài lòng
    heartPctChoice2: 0.05,       // [2] Động viên chân thành: +5% độ hài lòng
    heartPctChoice3: 0.01,       // [3] Hỏi thăm nhẹ nhàng: +1% độ hài lòng
  };

  // ==========================================================================
  // 2. RESIDENT_STORIES — KỊCH BẢN 3 CHƯƠNG ĐỜI THỰC CHO TỪNG CƯ DÂN
  //    Dễ chỉnh sửa / thêm nhân vật mới chỉ bằng cách bổ sung 1 object vào mảng.
  // ==========================================================================
  const RESIDENT_STORIES = [
    // 1. MINH ANH — Sinh viên thực tập (student)
    {
      spriteId: 'student',
      chapters: [
        {
          chapter: 1,
          title: 'Buổi thuyết trình tiếng Anh đầu tiên',
          situation: 'Chủ nhà ơi, tuần sau mình phải thuyết trình báo cáo thực tập hoàn toàn bằng tiếng Anh. Học thuộc slide mãi mà cứ sợ lên trước sếp lại run quên sạch chữ...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý chia bài nói thành 3 ý chính, tập nói chậm kèm từ nối tự nhiên.' },
            { label: 'Động viên chân thành', detail: 'Cứ tự tin lên, mọi người luôn quý sự chân thành hơn là nói thật nhanh.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Tối nay nhớ ngủ sớm giữ giọng cho buổi tập nhé.' },
          ],
          replies: [
            'Ồ, chia 3 ý chính và giữ nhịp thở chậm đúng là dễ nhớ hơn hẳn! Mình vừa ghi lại luôn, tặng chủ nhà chiếc đèn sao nhỏ này làm kỷ niệm nhé!',
            'Nghe chủ nhà nói tự dưng thấy nhẹ cả lòng. Mình sẽ hít thở sâu và tập lại thêm hai lượt nữa!',
            'Cảm ơn chủ nhà đã quan tâm, mình pha cốc nước ấm rồi đi nghỉ sớm đây ạ.',
          ],
          keepsake: { id: 'student_k1', name: 'Đèn sao nhỏ để bàn', icon: '🌟', drawType: 'lamp', color: '#F6DF9B' },
        },
        {
          chapter: 2,
          title: 'Ngã rẽ sau kỳ thực tập',
          situation: 'Buổi thuyết trình hôm trước trôi chảy bất ngờ luôn! Giờ công ty ngỏ lời giữ lại làm part-time, nhưng mình hơi lo không cân bằng được giữa đi làm và ôn thi cuối kỳ.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên lập lịch khối giờ cố định: sáng học sâu, chiều làm việc và giữ trọn 1 ngày nghỉ.' },
            { label: 'Động viên chân thành', detail: 'Được giữ lại là tín hiệu rất tốt, cứ mạnh dạn thử sức một học kỳ xem sao!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chúc mừng Minh Anh nhé, có tin vui nhớ kể khu trọ nghe với.' },
          ],
          replies: [
            'Lịch chia khối giờ quá hợp lý luôn, vừa không bị quá tải mà vẫn có kinh nghiệm thực tế! Tặng phòng mình cuốn sổ tay bìa pastel này nhé.',
            'Vâng, cơ hội tốt thế này mình sẽ nhận lời và sắp xếp thời gian thật khoa học!',
            'Cảm ơn chủ nhà nhiều lắm, tối nay mình tự thưởng một ly trà sữa ăn mừng nhẹ!',
          ],
          keepsake: { id: 'student_k2', name: 'Sổ tay bìa xô thơm', icon: '📓', drawType: 'book', color: '#9DC095' },
        },
        {
          chapter: 3,
          title: 'Tháng lương thực tập đầu đời',
          situation: 'Hôm nay mình vừa nhận tháng lương đầu tiên trong đời! Cảm giác cầm số tiền tự làm ra lạ lắm, chỉ muốn gửi chút quà về cho bố mẹ mà không biết chọn gì cho ý nghĩa.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý kèm một bức thư viết tay kể chuyện cuộc sống ở khu trọ cùng hộp trà ngon.' },
            { label: 'Động viên chân thành', detail: 'Bố mẹ chỉ cần thấy bạn trưởng thành và vui khỏe là đã hạnh phúc nhất rồi.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Thật đáng tự hào, chúc mừng cột mốc mới của Minh Anh nhé!' },
          ],
          replies: [
            'Một bức thư viết tay kể chuyện phố trọ chắc chắn mẹ sẽ đọc đi đọc lại mãi! Mình gửi tặng phòng quả cầu tuyết nhỏ này để nhớ mãi ngày hôm nay.',
            'Đúng rồi ạ, mình sẽ gọi điện khoe bố mẹ ngay tối nay. Cảm ơn chủ nhà luôn đồng hành cùng mình!',
            'Cảm ơn chủ nhà ạ, sống ở đây mình thấy như có thêm một gia đình nhỏ vậy.',
          ],
          keepsake: { id: 'student_k3', name: 'Quả cầu tuyết kỷ niệm', icon: '🔮', drawType: 'jar', color: '#A5C7DC' },
        },
      ],
    },

    // 2. HÀ MY — Họa sĩ tự do (artist)
    {
      spriteId: 'artist',
      chapters: [
        {
          chapter: 1,
          title: 'Cơn bí ý tưởng lúc nửa đêm',
          situation: 'Chủ nhà ơi, tuần này mình nhận vẽ bìa sách mà nhìn tờ giấy trắng hai ngày nay vẫn chưa đặt được nét nào. Càng cố vẽ đẹp lại càng thấy gượng gạo...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên gấp bản nháp lại, xuống sân phác nhanh 3 góc nhỏ đời thường không cần hoàn hảo.' },
            { label: 'Động viên chân thành', detail: 'Nghệ sĩ nào cũng có lúc cạn pin, cứ nghỉ một buổi rồi cảm hứng sẽ tự quay về.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Uống ngụm nước mát rồi thả lỏng vai một chút nhé Hà My.' },
          ],
          replies: [
            'Ý tưởng vẽ nhanh góc phố trọ không áp lực hay quá! Mình vừa thấy nắng chiếu qua ban công đẹp xỉu, tặng phòng bức tranh mini này liền!',
            'Nghe chủ nhà nói mình hết cảm giác tự trách hẳn. Hôm nay mình sẽ đi dạo một vòng cho thoáng đầu.',
            'Cảm ơn chủ nhà, ngồi lâu quá đúng là cổ vai mình hơi mỏi thật.',
          ],
          keepsake: { id: 'artist_k1', name: 'Tranh màu nước mini', icon: '🖼️', drawType: 'frame', color: '#F3C6C6' },
        },
        {
          chapter: 2,
          title: 'Khách hàng đổi ý phút chót',
          situation: 'Bản vẽ bìa sách mình tâm đắc nhất vừa bị khách yêu cầu đổi sang tông màu khác hoàn toàn. Buồn nhẹ một chút, nhưng không biết có nên bảo vệ phương án cũ không.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý gửi cả 2 phương án kèm lý giải cảm xúc bảng màu để khách thấy giá trị bản gốc.' },
            { label: 'Động viên chân thành', detail: 'Tay nghề bạn rất vững, cứ bình tĩnh trao đổi nhẹ nhàng là khách sẽ hiểu thôi.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Làm nghề sáng tạo đúng là cần nhiều kiên nhẫn thật đấy.' },
          ],
          replies: [
            'Cách trình bày song song kèm lý do ánh sáng quá tinh tế! Mình tin khách sẽ gật gù ngay, tặng phòng lọ cọ vẽ pastel này để lấy hên nha!',
            'Cảm ơn chủ nhà đã tiếp thêm sự tự tin cho mình. Mình viết email phản hồi thật khéo ngay đây!',
            'Dạ đúng rồi, coi như luyện thêm độ điềm tĩnh vậy haha.',
          ],
          keepsake: { id: 'artist_k2', name: 'Lọ cọ vẽ pastel', icon: '🎨', drawType: 'mug', color: '#E8B89A' },
        },
        {
          chapter: 3,
          title: 'Góc triển lãm nhỏ đầu tiên',
          situation: 'Tin siêu vui luôn! Một tiệm sách gần đây mời mình trưng bày 10 bức tranh màu nước về nhịp sống khu căn hộ mình. Mình đang phân vân nên đặt tên triển lãm là gì.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Đề xuất tên "Những Ô Cửa Sáng Đèn" — kể câu chuyện ấm áp của từng căn phòng.' },
            { label: 'Động viên chân thành', detail: 'Tên nào xuất phát từ trái tim bạn cũng đều chạm tới người xem cả!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Hôm khai trương nhớ báo để cả khu trọ sang ngắm tranh nhé!' },
          ],
          replies: [
            '"Những Ô Cửa Sáng Đèn" nghe ấm áp muốn rơi nước mắt luôn! Mình treo bức phác họa khu trọ có chữ ký tặng riêng căn phòng này nhé!',
            'Cảm ơn chủ nhà, có người cổ vũ thế này mình có thêm động lực vẽ nốt hai bức cuối rồi!',
            'Chắc chắn rồi ạ, cả khu trọ là khách VIP hàng ghế đầu luôn!',
          ],
          keepsake: { id: 'artist_k3', name: 'Khung tranh Ô Cửa Sáng', icon: '✨', drawType: 'frame', color: '#F6DF9B' },
        },
      ],
    },

    // 3. KHÁNH DUY — Người đang tìm việc (cozyguy)
    {
      spriteId: 'cozyguy',
      chapters: [
        {
          chapter: 1,
          title: 'Hộp thư đến toàn lời từ chối',
          situation: 'Chủ nhà ơi, tuần này mình gửi gần 15 bộ hồ sơ mà mới nhận được 3 thư cảm ơn... Cảm giác chờ điện thoại phỏng vấn mà máy cứ im lìm hơi nản thật.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý thu gọn CV vào 1 trang nổi bật con số thành tích và chỉnh theo từng vị trí.' },
            { label: 'Động viên chân thành', detail: 'Chưa gặp nơi phù hợp thôi, mỗi lần nộp hồ sơ là bạn đã tiến gần cơ hội hơn một bước.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Làm một cốc cacao nóng cho ấm người trước đã nhé Duy.' },
          ],
          replies: [
            'Đúng thật, CV cũ của mình viết hơi dàn trải quá! Tối nay mình sửa lại gọn gàng sắc nét ngay. Tặng phòng chú gấu bông nhỏ này lấy may nha!',
            'Cảm ơn chủ nhà, nghe câu này thấy đỡ tủi thân hẳn. Mình không bỏ cuộc đâu!',
            'Haha cảm ơn chủ nhà, cacao nóng đúng là liều thuốc hồi phục tốt nhất!',
          ],
          keepsake: { id: 'cozy_k1', name: 'Gấu len đội mũ', icon: '🧸', drawType: 'plush', color: '#D9AE8B' },
        },
        {
          chapter: 2,
          title: 'Cuộc gọi phỏng vấn bất ngờ',
          situation: 'Sửa CV xong hiệu quả thật! Có một công ty mình rất thích vừa hẹn phỏng vấn sáng mai. Mình hồi hộp quá, sợ lúc bị hỏi điểm yếu lại trả lời vụng về.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Mách cách nêu 1 điểm yếu thật kèm giải pháp bạn đang chủ động cải thiện mỗi ngày.' },
            { label: 'Động viên chân thành', detail: 'Cứ nói chuyện cởi mở như đang trao đổi với đồng nghiệp tương lai, bạn làm được mà!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Nhớ là phẳng chiếc áo sơ mi đẹp nhất từ tối nay nhé!' },
          ],
          replies: [
            'Mẹo biến điểm yếu thành hành trình tiến bộ quá hay luôn! Mình tự tin hơn 200% rồi, gửi tặng phòng chiếc cốc gốm thủ công này nhé.',
            'Cảm ơn chủ nhà nhiều lắm, sáng mai mình sẽ bước vào phòng phỏng vấn với nụ cười thật tươi!',
            'Vâng, mình vừa mang xuống tiệm giặt ủi tầng trệt cho thơm tho rồi ạ!',
          ],
          keepsake: { id: 'cozy_k2', name: 'Cốc cacao gốm kem', icon: '☕', drawType: 'mug', color: '#EEA993' },
        },
        {
          chapter: 3,
          title: 'Thư mời nhận việc chính thức',
          situation: 'Mình đậu rồi chủ nhà ơi!! Công ty vừa gửi Offer Letter chính thức luôn! Muốn hét lên vì vui mà sợ làm ồn cả tầng quá haha.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Chúc mừng và khuyên ghi lại 3 mục tiêu nhỏ cho tháng thử việc đầu tiên để khởi đầu vững vàng.' },
            { label: 'Động viên chân thành', detail: 'Xứng đáng lắm Duy ơi! Mọi nỗ lực bền bỉ của bạn cuối cùng đã nở hoa rồi.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chúc mừng nhé, tối nay ăn một bữa thật ngon để kỷ niệm nào!' },
          ],
          replies: [
            'Lời dặn quá chuẩn chỉnh, mình sẽ viết 3 mục tiêu đầu tiên vào sổ ngay! Tặng phòng chiếc đồng hồ cát vàng này để nhớ quãng thời gian cố gắng!',
            'Cảm ơn chủ nhà đã luôn kiên nhẫn và động viên mình suốt thời gian khó khăn vừa rồi!',
            'Dạ tối nay mình mua bánh ở tầng trệt ăn mừng luôn ạ!',
          ],
          keepsake: { id: 'cozy_k3', name: 'Đồng hồ cát may mắn', icon: '⏳', drawType: 'clock', color: '#F6DF9B' },
        },
      ],
    },

    // 4. TUẤN KIỆT — Thợ sửa chữa đa năng (handyman)
    {
      spriteId: 'handyman',
      chapters: [
        {
          chapter: 1,
          title: 'Chiếc radio cổ của người khách lớn tuổi',
          situation: 'Hôm nay có bác hàng xóm nhờ sửa chiếc radio cũ từ thời trẻ, nhưng linh kiện hiếm quá tìm khắp chợ chưa ra. Bỏ cuộc thì thương bác cứ trông mãi...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý tìm hội sưu tầm đồ điện tử cũ online để đặt đúng tụ điện tương thích.' },
            { label: 'Động viên chân thành', detail: 'Sự tận tâm của anh thật đáng quý, chắc chắn rồi sẽ tìm được cách hồi sinh nó!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Cứ từ từ tìm thôi anh Kiệt, đừng thức khuya quá hại mắt nhé.' },
          ],
          replies: [
            'Chuẩn quá, lên diễn đàn đồ cổ là tìm ra ngay linh kiện zin! Cảm ơn chủ nhà gợi ý, mình đóng tặng phòng chiếc kệ gỗ mini này nhé!',
            'Nghe chủ nhà nói có thêm lửa nghề liền, mình quyết làm chiếc radio hát vang trở lại!',
            'Haha cảm ơn chủ nhà, làm xong nốt mối hàn này mình đi nghỉ liền.',
          ],
          keepsake: { id: 'handy_k1', name: 'Hộp nhạc gỗ thủ công', icon: '🪵', drawType: 'clock', color: '#C99E76' },
        },
        {
          chapter: 2,
          title: 'Mở xưởng sửa chữa nhỏ tại nhà',
          situation: 'Chiếc radio kêu ro ro rồi hát trong trẻo khiến bác khách mừng rơi nước mắt! Giờ nhiều người giới thiệu nhau tìm tới mình sửa đồ gia dụng, mình tính làm bảng nhận sửa gọn gàng.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên lập sổ nhận đồ rõ ngày hẹn và phân loại ngăn ốc vít để không bao giờ thất lạc.' },
            { label: 'Động viên chân thành', detail: 'Hữu xạ tự nhiên hương, làm có tâm thì khách cứ tự tìm tới thôi!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Khu trọ mình có anh thợ mát tay thế này yên tâm quá rồi.' },
          ],
          replies: [
            'Ghi sổ hẹn rõ ràng đúng là chuyên nghiệp hẳn! Mình làm tặng phòng chiếc đèn lồng đồng nhỏ này, bật tối lên ấm lắm!',
            'Cảm ơn chủ nhà, có khách tin tưởng là niềm vui lớn nhất của dân kỹ thuật rồi!',
            'Khi nào khu trọ cần vặn ốc hay sửa bản lề cứ ới mình một tiếng nhé!',
          ],
          keepsake: { id: 'handy_k2', name: 'Đèn bàn cổ điển mini', icon: '💡', drawType: 'lamp', color: '#EAA866' },
        },
        {
          chapter: 3,
          title: 'Lớp hướng dẫn sửa đồ cuối tuần',
          situation: 'Mấy bạn sinh viên trong khu hay hỏi mình cách tự thay phích cắm và vá đồ gỗ. Mình định cuối tuần mở một buổi chia sẻ nhỏ miễn phí ở sảnh tầng trệt, chủ nhà thấy ổn không?',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Ủng hộ hết mình và gợi ý chuẩn bị 3 bài thực hành an toàn cơ bản ai cũng áp dụng được.' },
            { label: 'Động viên chân thành', detail: 'Quá tuyệt vời luôn, cả khu trọ sẽ gắn kết và vui hơn nhiều đấy!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Ý tưởng hay lắm anh Kiệt, hôm đó nhớ chừa mình một chỗ nhé.' },
          ],
          replies: [
            '3 bài thực hành an toàn cơ bản quá thiết thực! Tặng phòng mô hình ngôi nhà gỗ mình tự tiện tay làm kỷ niệm buổi workshop nhé!',
            'Nhất trí luôn, cuối tuần này khu trọ mình rộn ràng lắm đây!',
            'Chủ nhà là khách danh dự luôn, cứ chuẩn bị sổ ghi chép nhé haha!',
          ],
          keepsake: { id: 'handy_k3', name: 'Mô hình nhà gỗ mini', icon: '🏡', drawType: 'frame', color: '#9DC095' },
        },
      ],
    },

    // 5. BÀ TƯ LAN — Nghệ nhân đan len về hưu (grandma)
    {
      spriteId: 'grandma',
      chapters: [
        {
          chapter: 1,
          title: 'Chiếc khăn len màu nắng cho cháu ngoại',
          situation: 'Cháu chủ nhà ơi, bà đang đan chiếc khăn len tặng cháu ngoại sắp đi học xa mà phân vân mãi không biết phối màu nào cho vừa trẻ trung vừa ấm áp.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý phối kem sữa với sọc xanh xô thơm dịu nhẹ, dễ mặc với mọi kiểu áo.' },
            { label: 'Động viên chân thành', detail: 'Khăn do chính tay bà đan thì màu nào cũng chứa đầy tình thương cả ạ.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Bà đan một lúc nhớ nghỉ tay nhìn ra cây xanh cho đỡ mỏi mắt nhé.' },
          ],
          replies: [
            'Kem sữa phối xanh xô thơm nghe tao nhã quá cháu ạ! Bà móc tặng phòng mình tấm lót ly len hoa cúc này để đặt ấm trà nhé.',
            'Cháu nói ngọt quá làm bà vui hết cả buổi chiều, bà đan tiếp ngay đây.',
            'Ừ, bà uống ngụm trà hoa cúc rồi nghỉ mắt một lát cháu nhé.',
          ],
          keepsake: { id: 'grandma_k1', name: 'Hoa len móc thủ công', icon: '🌼', drawType: 'flower', color: '#F6DF9B' },
        },
        {
          chapter: 2,
          title: 'Hộp trà hoa cúc hương cũ',
          situation: 'Hôm nay dọn tủ bà tìm thấy cuốn sổ chép tay các bài trà thảo mộc ngày xưa ông để lại. Tự dưng thấy nhớ khu vườn nhỏ ở quê quá...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý trồng một chậu hương thảo và cúc nhỏ ngay ban công để mỗi sáng lại ngửi thấy mùi quê.' },
            { label: 'Động viên chân thành', detail: 'Những kỷ niệm đẹp luôn ở lại trong từng tách trà ấm bà pha mỗi ngày ạ.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Hôm nào rảnh cháu sang nghe bà kể chuyện ngày xưa nhé.' },
          ],
          replies: [
            'Trồng chậu cúc với hương thảo ngoài ban công thật là ý hay! Bà tặng phòng hũ trà hoa cúc thơm dịu này, tối pha uống ngủ ngon lắm.',
            'Cảm ơn cháu, có cháu trò chuyện bà thấy căn phòng ấm hẳn lên.',
            'Lúc nào cháu ghé bà cũng sẵn ấm trà nóng và đĩa bánh mè đón cháu nhé.',
          ],
          keepsake: { id: 'grandma_k2', name: 'Hũ trà hoa cúc khô', icon: '🫖', drawType: 'jar', color: '#DFB985' },
        },
        {
          chapter: 3,
          title: 'Câu lạc bộ đan len chiều Chủ nhật',
          situation: 'Mấy cô bé hàng xóm thấy bà đan khăn thích quá, cứ đòi cuối tuần sang học móc móc khóa len. Bà vui lắm nhưng sợ mình già rồi hướng dẫn hơi chậm.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên bắt đầu bằng mũi móc đơn làm chiếc lót ly tròn nhỏ để ai cũng hoàn thành trong 1 buổi.' },
            { label: 'Động viên chân thành', detail: 'Bà dạy chậm rãi dịu dàng mới dễ hiểu nhất, tụi nhỏ chắc chắn mê tít luôn!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chủ nhật này khu trọ lại thêm một góc thật ấm cúng rồi ạ.' },
          ],
          replies: [
            'Đúng rồi, làm chiếc lót ly nhỏ xinh xong ngay trong buổi là ai cũng phấn khởi! Bà tặng phòng giỏ len mini nhiều màu này cho thêm sinh động nhé.',
            'Nghe cháu cổ vũ bà tự tin hẳn, bà đi soạn mấy cuộn len màu pastel ngay đây!',
            'Cháu nhớ ghé uống trà ngắm tụi nhỏ đan len cho vui nhé.',
          ],
          keepsake: { id: 'grandma_k3', name: 'Giỏ len pastel nhỏ', icon: '🧶', drawType: 'plush', color: '#D9A4A4' },
        },
      ],
    },

    // 6. GIA BẢO — Thợ làm bánh (baker)
    {
      spriteId: 'baker',
      chapters: [
        {
          chapter: 1,
          title: 'Mẻ bánh sừng bò chưa đủ giòn',
          situation: 'Chủ nhà ơi, sáng nay mình thử công thức croissant bơ mới mà vỏ bánh vẫn hơi mềm chứ chưa xốp ngàn lớp như ý. Đứng canh lò từ 5 giờ sáng hơi tiếc quá...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý ủ lạnh bột thêm 20 phút giữa các lần cán để bơ không bị chảy hòa vào bột.' },
            { label: 'Động viên chân thành', detail: 'Mùi bánh sáng nay đã thơm nức cả tầng rồi, thêm một mẻ nữa chắc chắn hoàn hảo!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Dậy từ 5 giờ vất vả quá, nhớ ăn sáng đầy đủ nhé Gia Bảo.' },
          ],
          replies: [
            'Trời ơi đúng rồi, mình cán hơi vội khi bơ bắt đầu ấm! Cảm ơn bí kíp vàng, tặng phòng hũ mứt cam nhà làm này phết bánh mì siêu hợp!',
            'Nghe cả tầng khen thơm là mình có động lực làm tiếp mẻ chiều nay rồi!',
            'Cảm ơn chủ nhà, mình vừa làm một ổ bánh mì bơ tỏi lót dạ rồi ạ!',
          ],
          keepsake: { id: 'baker_k1', name: 'Hũ mứt cam mật ong', icon: '🍯', drawType: 'jar', color: '#EEB565' },
        },
        {
          chapter: 2,
          title: 'Thực đơn bánh theo mùa cho tầng trệt',
          situation: 'Mẻ croissant mới giòn rụm ngàn lớp luôn! Quán cà phê tầng trệt muốn đặt bánh của mình mỗi sáng, nhưng mình đang phân vân nên thêm vị trà xanh hay vị dâu tây.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên bán luân phiên: thứ 2-4-6 vị trà xanh dịu, thứ 3-5-7 vị dâu tây để khách luôn háo hức.' },
            { label: 'Động viên chân thành', detail: 'Tay nghề bạn làm vị nào cũng ngon, cứ chọn hương vị bạn yêu thích nhất trước nhé!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Thế này là sáng nào khu trọ cũng có bánh nóng ăn rồi!' },
          ],
          replies: [
            'Lịch bánh luân phiên theo ngày nghe cứ như tiệm bánh nhỏ ở Paris vậy! Tặng phòng chiếc đĩa sứ vẽ bánh croissant này nhé.',
            'Cảm ơn chủ nhà, mình sẽ nướng thử mẻ dâu tây kem tươi ngay chiều nay!',
            'Chắc chắn rồi, chủ nhà luôn có suất bánh nóng đầu tiên trong lò nhé!',
          ],
          keepsake: { id: 'baker_k2', name: 'Đĩa sứ bánh ngọt', icon: '🥐', drawType: 'mug', color: '#F3C6C6' },
        },
        {
          chapter: 3,
          title: 'Chiếc bánh sinh nhật đặc biệt',
          situation: 'Cuối tuần này là sinh nhật em gái mình ở xa, mình muốn tự làm một chiếc bánh quy hộp thiếc gửi chuyển phát nhanh mà sợ đi đường dài bị vỡ.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Mách lót giấy nến gấp nếp giữa từng lớp bánh và chèn túi chống ẩm cho giòn lâu.' },
            { label: 'Động viên chân thành', detail: 'Em gái nhận được hộp bánh tự tay anh làm chắc chắn sẽ xúc động lắm luôn.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chúc em gái Gia Bảo sinh nhật thật vui vẻ nhé!' },
          ],
          replies: [
            'Lót giấy nến gấp nếp vừa chắc chắn vừa mở hộp ra siêu xinh! Tặng phòng hộp thiếc bánh quy bơ thơm lừng này để nhâm nhi lúc học từ vựng nha!',
            'Cảm ơn chủ nhà, mình gói kèm thêm tấm thiệp nhỏ nữa là trọn vẹn rồi!',
            'Cảm ơn lời chúc của chủ nhà nhiều lắm ạ!',
          ],
          keepsake: { id: 'baker_k3', name: 'Hộp thiếc bánh quy bơ', icon: '🍪', drawType: 'jar', color: '#E89286' },
        },
      ],
    },

    // 7. HOÀNG NAM — Nhạc công indie (musician)
    {
      spriteId: 'musician',
      chapters: [
        {
          chapter: 1,
          title: 'Giai điệu còn dang dở đoạn điệp khúc',
          situation: 'Chủ nhà ơi, mình đang viết một bản nhạc acoustic nhẹ về buổi chiều mưa mà viết tới điệp khúc cứ bị khựng lại, nghe chưa đủ cảm giác bình yên...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý giữ hợp âm mộc mạc lặp nhẹ như tiếng mưa rơi trên mái hiên thay vì cố làm cầu kỳ.' },
            { label: 'Động viên chân thành', detail: 'Nhạc của Nam lúc nào cũng rất tình cảm, cứ thả hồn theo nhịp tự nhiên là hay nhất!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Nghỉ tai một chút rồi tối mở cửa sổ đón gió nhé Nam.' },
          ],
          replies: [
            'Trời ơi hợp âm lặp đều như tiếng mưa rơi đúng là mảnh ghép mình tìm cả tuần nay! Tặng phòng chiếc đĩa than mini trang trí này nhé!',
            'Cảm ơn chủ nhà, mình thử ôm đàn ukulele ngân nga chậm lại xem sao!',
            'Vâng, để mình tháo tai nghe ra uống ngụm trà cho đỡ mỏi tai ạ.',
          ],
          keepsake: { id: 'music_k1', name: 'Đĩa than cổ điển mini', icon: '💿', drawType: 'music', color: '#A3C4DF' },
        },
        {
          chapter: 2,
          title: 'Đêm nhạc acoustic quán cà phê nhỏ',
          situation: 'Bản nhạc hoàn thiện rồi và một quán nhỏ mời mình chơi 30 phút tối thứ Bảy! Lâu rồi mới hát trước đám đông nên tay bấm hợp âm tự dưng hơi run.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên mở màn bằng 1 bài quen thuộc nhất để làm ấm tay, sau đó mới giới thiệu bài tự sáng tác.' },
            { label: 'Động viên chân thành', detail: 'Cứ xem khán giả như mấy người bạn ngồi nghe nhạc bên ban công thôi, tự nhiên lắm!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chúc Nam có một đêm diễn thật trọn vẹn và đáng nhớ nhé.' },
          ],
          replies: [
            'Mở màn bài tủ để làm ấm tay đúng là kinh nghiệm sân khấu quá đỉnh! Tặng phòng hộp nhạc lên dây cót này, xoay là vang giai điệu dịu êm lắm!',
            'Nghe nhẹ nhõm hẳn luôn! Thứ Bảy này mình sẽ chơi hết mình!',
            'Cảm ơn chủ nhà, về mình sẽ kể lại cảm giác đứng trên sân khấu cho nghe!',
          ],
          keepsake: { id: 'music_k2', name: 'Hộp nhạc ukulele', icon: '🎵', drawType: 'music', color: '#F1CA78' },
        },
        {
          chapter: 3,
          title: 'Bản thu âm đầu tiên tặng khu trọ',
          situation: 'Đêm diễn thành công ngoài mong đợi, mọi người còn xin link nghe lại bài hát về khu căn hộ nữa! Mình vừa thu bản lo-fi êm dịu để mọi người bật lúc học bài.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý thêm chút tiếng gió nhẹ và tiếng lật trang sách nền để nghe học tập cực tập trung.' },
            { label: 'Động viên chân thành', detail: 'Tuyệt quá Nam ơi, âm nhạc của bạn làm cả tòa nhà dịu dàng hẳn lên!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Nhớ gửi mình nghe thử bản đầu tiên nhé!' },
          ],
          replies: [
            'Thêm tiếng lật trang sách với tiếng gió ban công quá chill luôn! Tặng phòng chiếc máy hát đĩa mini này làm kỷ niệm album đầu tay của mình!',
            'Cảm ơn chủ nhà đã luôn ủng hộ từ lúc bài hát chỉ mới có mấy nốt nháp!',
            'Dạ chắc chắn rồi, chủ nhà là thính giả đầu tiên luôn ạ!',
          ],
          keepsake: { id: 'music_k3', name: 'Máy hát mini pastel', icon: '📻', drawType: 'music', color: '#9DC095' },
        },
      ],
    },

    // 8. QUỐC MINH — Kỹ sư phần mềm (developer)
    {
      spriteId: 'developer',
      chapters: [
        {
          chapter: 1,
          title: 'Con bug trốn kỹ suốt hai ngày',
          situation: 'Chủ nhà ơi, hai hôm nay mình dí một lỗi code nhỏ xíu mà đọc tới đọc lui trăm dòng vẫn không thấy sai ở đâu. Đầu óc quay cuồng như máy giặt tầng trệt luôn...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý giải thích từng dòng code cho chú vịt cao su hoặc viết nhỏ ra giấy, lỗi sẽ tự lộ diện.' },
            { label: 'Động viên chân thành', detail: 'Tạm rời màn hình 15 phút uống cốc cà phê, quay lại nhìn bằng mắt mới là ra ngay!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Nhớ chớp mắt và giãn lưng một chút nhé Quốc Minh.' },
          ],
          replies: [
            'Rubber duck debugging huyền thoại! Vừa viết từng bước ra giấy mình phát hiện ngay thiếu một dấu điều kiện. Tặng phòng chú vịt lập trình nhỏ này nhé!',
            'Đúng thật, ngồi nhìn màn hình lâu quá bị mờ mắt luôn. Mình xuống tầng trệt hít thở 10 phút đây!',
            'Cảm ơn chủ nhà nhắc nhở, cổ mình nãy giờ cứng đờ thật.',
          ],
          keepsake: { id: 'dev_k1', name: 'Vịt vàng debug may mắn', icon: '🐥', drawType: 'plush', color: '#F6DF9B' },
        },
        {
          chapter: 2,
          title: 'Dự án nhỏ học ngoại ngữ lúc rảnh',
          situation: 'Giải quyết xong dự án công ty, tối rảnh mình đang muốn tự làm một tiện ích web nhỏ ghi chú từ vựng nhưng sợ ôm đồm nhiều tính năng quá lại bỏ dở giữa chừng.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên làm thật gọn 1 tính năng cốt lõi chạy mượt trước, rồi mỗi tuần nâng thêm 1 miếng nhỏ.' },
            { label: 'Động viên chân thành', detail: 'Ý tưởng hay quá, vừa luyện tay nghề vừa giúp ích cho việc học mỗi ngày!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Khi nào hoàn thiện nhớ khoe thành quả nhé Minh!' },
          ],
          replies: [
            'Tư duy chia nhỏ từng module chạy mượt trước quá chuẩn kỹ sư luôn! Tặng phòng chậu sen đá đặt cạnh màn hình giúp dịu mắt nha.',
            'Nghe chủ nhà hào hứng mình cũng có thêm động lực code ngay tối nay!',
            'Nhất định rồi, chủ nhà làm người trải nghiệm đầu tiên nhé!',
          ],
          keepsake: { id: 'dev_k2', name: 'Chậu sen đá để bàn', icon: '🌵', drawType: 'plant', color: '#92B9AE' },
        },
        {
          chapter: 3,
          title: 'Cân bằng nhịp sống làm việc từ xa',
          situation: 'Làm việc tại nhà tiện thật nhưng đôi lúc mình quên mất ranh giới giữa giờ làm và giờ nghỉ, 10 giờ tối vẫn mở laptop kiểm tra tin nhắn.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý tạo nghi thức "tan làm" lúc 6 giờ chiều: gập máy, thay áo thoải mái và đi dạo 15 phút.' },
            { label: 'Động viên chân thành', detail: 'Nghỉ ngơi tốt cũng là một phần của năng suất cao đấy Minh ạ!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Tối nay thử đóng máy sớm đọc vài trang sách giấy xem sao nhé.' },
          ],
          replies: [
            'Nghi thức gập máy đi dạo 15 phút hay quá, não bộ nhận tín hiệu tan làm rõ ràng luôn! Tặng phòng chiếc đồng hồ để bàn tối giản này nhắc giờ nghỉ nhé!',
            'Cảm ơn chủ nhà, mình sẽ tập tôn trọng thời gian nghỉ ngơi của chính mình hơn.',
            'Ý hay đó ạ, tối nay mình sẽ tắt thông báo lúc 6 giờ!',
          ],
          keepsake: { id: 'dev_k3', name: 'Đồng hồ bàn tối giản', icon: '⏰', drawType: 'clock', color: '#A5C7DC' },
        },
      ],
    },

    // 9. THẢO NHI — Nhà thiết kế hoa (lady)
    {
      spriteId: 'lady',
      chapters: [
        {
          chapter: 1,
          title: 'Bó hoa cưới tông pastel mùa gió',
          situation: 'Chủ nhà ơi, tuần này mình nhận cắm hoa cưới ngoài trời nhưng trời hơi gió, sợ mấy cành hoa mỏng manh bị dập trước giờ làm lễ quá...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý dùng cành khuynh diệp và hoa bi làm khung nâng đỡ tự nhiên vừa chắc chắn vừa bay bổng.' },
            { label: 'Động viên chân thành', detail: 'Đôi tay khéo léo của Thảo Nhi chắc chắn sẽ làm cô dâu vỡ òa vì đẹp!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Cắm hoa đứng lâu nhớ mang đôi giày thật êm nhé Nhi.' },
          ],
          replies: [
            'Lá khuynh diệp vừa thơm dịu vừa giữ dáng hoa trong gió quá tuyệt! Mình cắm tặng phòng bình hoa khô pastel này để thơm quanh năm nhé!',
            'Cảm ơn chủ nhà đã luôn tin tưởng gu thẩm mỹ của mình ạ!',
            'Vâng, mình chuẩn bị sẵn đôi giày bệt êm chân cho ngày mai rồi!',
          ],
          keepsake: { id: 'lady_k1', name: 'Bình hoa khô pastel', icon: '💐', drawType: 'flower', color: '#F9D3C2' },
        },
        {
          chapter: 2,
          title: 'Mùa hoa sớm nở muộn',
          situation: 'Lô hoa mẫu đơn mình đặt cho sự kiện cuối tuần bất ngờ nở sớm hơn dự kiến một ngày. Phải xử lý sao để giữ hoa tươi lâu mà vẫn đúng tinh thần thanh lịch đây...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên cắt vát gốc, giữ nơi mát mẻ và xen thêm hoa cẩm tú cầu tươi làm điểm nhấn bền dáng.' },
            { label: 'Động viên chân thành', detail: 'Hoa nở rộ đúng độ có khi lại tạo vẻ rực rỡ mềm mại đầy bất ngờ đấy!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Bình tĩnh xử lý từng bó một nhé, đừng cuống quá.' },
          ],
          replies: [
            'Phối thêm cẩm tú cầu giữ dáng và tạo chiều sâu quá tinh tế luôn! Tặng phòng khung ép hoa thật này, ngắm mỗi ngày dịu mắt lắm!',
            'Đúng rồi, vẻ đẹp mềm mại tự nhiên đôi khi còn cuốn hút hơn hoa nụ nữa!',
            'Cảm ơn chủ nhà, hít thở sâu một nhịp thấy mọi thứ gọn gàng hơn hẳn.',
          ],
          keepsake: { id: 'lady_k2', name: 'Khung kính ép hoa', icon: '🌸', drawType: 'frame', color: '#F3C6C6' },
        },
        {
          chapter: 3,
          title: 'Góc hoa nhỏ cho sảnh chung cư',
          situation: 'Mỗi lần đi ngang sảnh tầng trệt thấy mọi người vui vẻ, mình muốn mỗi tuần tặng khu trọ một bình hoa tươi theo mùa để ai đi làm về cũng thấy thư thái.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý gắn thêm một tấm thẻ nhỏ ghi tên loài hoa bằng tiếng Anh để mọi người học thêm từ mới.' },
            { label: 'Động viên chân thành', detail: 'Tấm lòng của Thảo Nhi làm cả tòa nhà trở nên đáng yêu hơn bao giờ hết!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Cả khu trọ chắc chắn sẽ rất thích món quà tinh tế này.' },
          ],
          replies: [
            'Thẻ tên hoa bằng tiếng Anh vừa sang vừa giúp cả khu trọ nhớ thêm từ vựng, quá hợp gu chủ nhà luôn! Tặng phòng nến thơm hương mẫu đơn này nhé!',
            'Thấy mọi người mỉm cười khi ngắm hoa là niềm hạnh phúc lớn nhất của mình rồi!',
            'Mình sẽ bắt đầu từ sáng thứ Hai tuần tới với bình hoa hướng dương nha!',
          ],
          keepsake: { id: 'lady_k3', name: 'Nến thơm hương hoa', icon: '🕯️', drawType: 'lamp', color: '#F7D774' },
        },
      ],
    },

    // 10. YẾN VY — Ca sĩ phòng trà (idol)
    {
      spriteId: 'idol',
      chapters: [
        {
          chapter: 1,
          title: 'Giữ giọng trước đêm diễn cuối tuần',
          situation: 'Chủ nhà ơi, tuần này lịch hát dày quá mà thời tiết lại se lạnh nên cổ họng mình hơi khàn nhẹ. Lo quá, sợ tối thứ Bảy lên nốt cao không được mượt...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên uống trà gừng mật ong ấm, xông hơi nước nóng 10 phút và tránh nói thầm vì dễ căng dây thanh.' },
            { label: 'Động viên chân thành', detail: 'Giọng hát giàu cảm xúc của Vy luôn chạm tới khán giả, cứ nghỉ ngơi thật tốt nhé!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Nhớ quàng khăn giữ ấm cổ khi ra ban công buổi tối nha Vy.' },
          ],
          replies: [
            'Ôi giờ mình mới biết nói thầm lại làm căng dây thanh hơn nói nhẹ! Cảm ơn bí quyết quý giá, tặng phòng chiếc cốc sứ in nốt nhạc này nhé!',
            'Cảm ơn chủ nhà, hôm nay mình sẽ cho giọng nghỉ ngơi trọn vẹn một ngày.',
            'Vâng, mình vừa quàng ngay chiếc khăn len mềm rồi ạ!',
          ],
          keepsake: { id: 'idol_k1', name: 'Cốc trà mật ong ngôi sao', icon: '⭐', drawType: 'mug', color: '#F5C2D7' },
        },
        {
          chapter: 2,
          title: 'Chọn ca khúc mới phá cách',
          situation: 'Khán giả quen nghe mình hát ballad buồn rồi, nhưng tuần tới mình muốn thử một bài pop jazz vui tươi hơn chút. Hơi phân vân không biết mọi người có đón nhận không...',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý hát 1 bản ballad quen trước rồi kể câu chuyện chuyển nhịp tự nhiên sang bài jazz mới.' },
            { label: 'Động viên chân thành', detail: 'Khán giả yêu chính năng lượng tươi sáng của Vy, cứ tự tin làm mới mình nhé!' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Thử điều mới lúc nào cũng thú vị lắm, chúc Vy tập luyện thật vui!' },
          ],
          replies: [
            'Dẫn chuyện mềm mại chuyển từ ballad sang jazz chắc chắn khán giả sẽ vỗ tay rần rần! Tặng phòng tấm poster pastel có chữ ký của Vy nè!',
            'Có chủ nhà ủng hộ là mình mạnh dạn đưa bài mới vào danh sách diễn ngay!',
            'Cảm ơn chủ nhà nhiều lắm, mình đi luyện nhịp ngay đây!',
          ],
          keepsake: { id: 'idol_k2', name: 'Poster pastel có chữ ký', icon: '🎀', drawType: 'frame', color: '#D2C3E8' },
        },
        {
          chapter: 3,
          title: 'Khoảnh khắc bình yên sau ánh đèn',
          situation: 'Sau mỗi đêm diễn rực rỡ ánh đèn, khoảnh khắc mình thích nhất lại là bước về căn phòng nhỏ êm ái này, tẩy trang và nghe tiếng gió ngoài cửa sổ.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Khuyên dành 5 phút viết lại 1 điều khiến mình biết ơn mỗi tối để giữ tâm trí luôn trong trẻo.' },
            { label: 'Động viên chân thành', detail: 'Căn hộ này sẽ luôn là chốn nghỉ chân dịu dàng nhất đón Vy trở về.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chúc Vy luôn giữ được niềm vui thuần khiết với âm nhạc nhé.' },
          ],
          replies: [
            'Viết 1 điều biết ơn mỗi tối nghe dịu dàng quá, tối nay mình ghi dòng đầu tiên là cảm ơn chủ nhà luôn! Tặng phòng đèn ngủ ánh trăng này nha!',
            'Nghe ấm áp quá trời, sống ở đây mình thấy bình yên thật sự!',
            'Cảm ơn chủ nhà, hẹn gặp lại vào một buổi chiều trà bánh tầng trệt nhé!',
          ],
          keepsake: { id: 'idol_k3', name: 'Đèn ngủ ánh trăng', icon: '🌙', drawType: 'lamp', color: '#F8DC92' },
        },
      ],
    },

    // 11. CHÚ THÀNH — Quản lý dự án cấp cao (manager)
    {
      spriteId: 'manager',
      chapters: [
        {
          chapter: 1,
          title: 'Nhóm trẻ mới vào nghề hay căng thẳng',
          situation: 'Chào chủ nhà, nhóm dự án của chú mới nhận mấy bạn nhân viên trẻ rất nhiệt huyết nhưng hễ gặp lỗi nhỏ là các bạn lại cuống quýt mất bình tĩnh. Chú đang nghĩ cách hướng dẫn sao cho nhẹ nhàng.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý họp tổng kết ngắn cuối tuần theo kiểu "2 điều làm tốt — 1 điều cần cải thiện" để các bạn bớt sợ sai.' },
            { label: 'Động viên chân thành', detail: 'Có người quản lý tâm lý như chú thì các bạn trẻ chắc chắn sẽ trưởng thành rất nhanh ạ.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chú làm việc nhiều cũng nhớ dành thời gian nghỉ trưa nhé.' },
          ],
          replies: [
            'Công thức "2 điểm tốt — 1 điểm cải thiện" vừa giữ chuẩn công việc vừa nâng tinh thần đội nhóm, xuất sắc! Chú tặng phòng bộ cờ gỗ nhỏ này để thư giãn trí óc nhé.',
            'Cảm ơn cháu, hồi trẻ chú cũng từng bối rối thế nên rất thương mấy bạn mới vào nghề.',
            'Cảm ơn cháu, trưa nay chú sẽ xuống quán tầng trệt làm tách cà phê cho thư thả.',
          ],
          keepsake: { id: 'mgr_k1', name: 'Hộp cờ gỗ mini', icon: '♟️', drawType: 'book', color: '#B8835A' },
        },
        {
          chapter: 2,
          title: 'Quyết định chậm lại một nhịp',
          situation: 'Dự án lớn vừa bàn giao thành công rực rỡ! Công ty đề nghị chú nhận thêm một mảng mới, thu nhập rất tốt nhưng sẽ phải đi công tác liên tục ít thời gian chăm sóc sức khỏe.',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Gợi ý đề xuất cơ chế đào tạo một phó nhóm đồng hành để vừa mở rộng công việc vừa giữ cân bằng.' },
            { label: 'Động viên chân thành', detail: 'Sức khỏe và sự bình yên mới là tài sản quý nhất, chú cứ chọn phương án khiến mình nhẹ lòng.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Chúc mừng dự án thành công, chú nhớ tự thưởng cho mình một ngày nghỉ trọn vẹn nhé.' },
          ],
          replies: [
            'Đào tạo lớp kế cận đồng hành đúng là nước cờ đường dài thông minh! Chú gửi tặng phòng chậu bonsai mini này biểu trưng cho sự bền bỉ nhé.',
            'Cháu nói rất đúng, ở tuổi này sự thanh thản mỗi tối quan trọng hơn mọi con số.',
            'Cuối tuần này chú sẽ gác điện thoại lại, ngồi ban công đọc hết cuốn tiểu thuyết đang dang dở.',
          ],
          keepsake: { id: 'mgr_k2', name: 'Chậu bonsai để bàn', icon: '🪴', drawType: 'plant', color: '#8DB882' },
        },
        {
          chapter: 3,
          title: 'Lời khen cho khu căn hộ kiểu mẫu',
          situation: 'Sống ở nhiều nơi rồi nhưng chú thật sự ấn tượng với cách cháu quản lý khu trọ: gọn gàng, ấm cúng mà cư dân ai cũng quý mến nhau. Cháu có dự định mở rộng thêm nhiều tầng nữa không?',
          choices: [
            { label: 'Lời khuyên sâu sắc', detail: 'Chia sẻ mục tiêu phát triển từng tầng vững chắc song song với việc nâng chất lượng tiện ích và học mỗi ngày.' },
            { label: 'Động viên chân thành', detail: 'Cảm ơn chú, chỉ cần mỗi cư dân sống ở đây đều thấy vui là cháu hạnh phúc nhất rồi.' },
            { label: 'Hỏi thăm nhẹ nhàng', detail: 'Có lời khen của chú Thành làm cháu có thêm động lực nhiều lắm ạ!' },
          ],
          replies: [
            'Tầm nhìn phát triển bền vững mà không đánh mất sự ấm cúng đáng nể thật! Chú tặng phòng chiếc cúp lưu niệm "Khu Trọ Đáng Sống" nhỏ xinh này nhé!',
            'Chính cái tâm đó mới tạo nên linh hồn cho cả tòa nhà này đấy cháu ạ.',
            'Cứ giữ vững phong độ nhé, chú chắc chắn sẽ gắn bó lâu dài với căn hộ này!',
          ],
          keepsake: { id: 'mgr_k3', name: 'Kỷ niệm chương Phố Trọ', icon: '🏆', drawType: 'trophy', color: '#F4CC64' },
        },
      ],
    },
  ];

  const STORY_MAP = new Map(RESIDENT_STORIES.map((s) => [s.spriteId, s]));

  // ==========================================================================
  // 3. LƯU TRỮ RIÊNG (cozy_apt_events_v1) — KHÔNG ĐỤNG CÁC KEY CŨ
  // ==========================================================================
  function createDefaultEventData() {
    return {
      // progress[spriteId] = { unlocked: 0..3, records: { 1: { choiceIdx, keepsakeEarned, at }, ... } }
      progress: {},
      // activeEnvelopes: [{ spriteId, roomId, chapter, spawnedAt }]
      activeEnvelopes: [],
      nextSpawnAt: Date.now() + EVENTS_CONFIG.firstLaunchDelayMs,
      hasSpawnedOnce: false,
    };
  }

  function loadEventData() {
    try {
      const raw = localStorage.getItem(EVENTS_CONFIG.storageKey);
      if (!raw) return createDefaultEventData();
      const p = JSON.parse(raw);
      return {
        progress: p.progress && typeof p.progress === 'object' ? p.progress : {},
        activeEnvelopes: Array.isArray(p.activeEnvelopes) ? p.activeEnvelopes : [],
        nextSpawnAt: Number.isFinite(p.nextSpawnAt) ? p.nextSpawnAt : Date.now() + EVENTS_CONFIG.firstLaunchDelayMs,
        hasSpawnedOnce: Boolean(p.hasSpawnedOnce),
      };
    } catch {
      return createDefaultEventData();
    }
  }

  let evtData = loadEventData();

  function saveEventData() {
    try {
      localStorage.setItem(EVENTS_CONFIG.storageKey, JSON.stringify(evtData));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  function getResidentProgress(spriteId) {
    if (!evtData.progress[spriteId]) {
      evtData.progress[spriteId] = { unlocked: 0, records: {} };
    }
    if (!evtData.progress[spriteId].records) {
      evtData.progress[spriteId].records = {};
    }
    return evtData.progress[spriteId];
  }

  function getResidentKeepsakes(spriteId) {
    const story = STORY_MAP.get(spriteId);
    const prog = evtData.progress[spriteId];
    if (!story || !prog || !prog.records) return [];
    const list = [];
    for (const ch of story.chapters) {
      if (prog.records[ch.chapter]?.keepsakeEarned && ch.keepsake) {
        list.push({ ...ch.keepsake, chapter: ch.chapter });
      }
    }
    return list;
  }

  function randomSpawnIntervalMs() {
    const min = EVENTS_CONFIG.spawnMinMs;
    const max = EVENTS_CONFIG.spawnMaxMs;
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  // ==========================================================================
  // 4. LỰA CHỌN TỪ VỰNG YẾU TRONG SRS.JS
  // ==========================================================================
  function pickWeakWordFromSRS() {
    if (!global.SRS || typeof global.SRS.getAllWords !== 'function') return null;
    const words = global.SRS.getAllWords();
    if (!words.length) return null;

    const now = Date.now();
    // Ưu tiên từ yếu nhất: reps thấp nhất -> ease thấp nhất -> đang đến hạn ôn -> interval nhỏ nhất
    const ranked = [...words].sort((a, b) => {
      const aReps = a.reps || 0;
      const bReps = b.reps || 0;
      if (aReps !== bReps) return aReps - bReps;
      const aEase = Number.isFinite(a.ease) ? a.ease : 2.5;
      const bEase = Number.isFinite(b.ease) ? b.ease : 2.5;
      if (Math.abs(aEase - bEase) > 0.05) return aEase - bEase;
      const aDue = (a.nextReview || 0) <= now ? 0 : 1;
      const bDue = (b.nextReview || 0) <= now ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      return (a.interval || 0) - (b.interval || 0);
    });

    // Chọn ngẫu nhiên trong nhóm 3 từ yếu nhất để đỡ lặp 1 từ duy nhất nếu người chơi ôn liên tiếp
    const topPool = ranked.slice(0, Math.min(3, ranked.length));
    return topPool[Math.floor(Math.random() * topPool.length)];
  }

  function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeText(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function formatWordHint(word) {
    if (!word) return '';
    if (word.length <= 2) return `${word[0]}_`;
    return `${word[0]}${'·'.repeat(Math.max(1, word.length - 2))}${word[word.length - 1]} (${word.length} chữ cái)`;
  }

  // ==========================================================================
  // 5. CƠ CHẾ KÍCH HOẠT PHONG BÌ ÊM DỊU (5–8 PHÚT, TỐI ĐA 1–2 CƯ DÂN)
  // ==========================================================================
  const proximityCooldown = new Map(); // spriteId -> timestamp
  let lastWorldTransform = null;
  let animClock = 0;

  function pruneInvalidEnvelopes() {
    const st = global.BuildingEngine?.getState?.();
    if (!st || !Array.isArray(st.rooms)) return;
    const activeTenants = new Map();
    for (const r of st.rooms) {
      if (r.tenantId) activeTenants.set(r.tenantId, r.id);
    }

    let changed = false;
    evtData.activeEnvelopes = evtData.activeEnvelopes.filter((env) => {
      const roomId = activeTenants.get(env.spriteId);
      const story = STORY_MAP.get(env.spriteId);
      const prog = getResidentProgress(env.spriteId);
      if (!roomId || !story || prog.unlocked >= story.chapters.length) {
        changed = true;
        return false;
      }
      env.roomId = roomId;
      env.chapter = Math.min(story.chapters.length, prog.unlocked + 1);
      return true;
    });

    if (evtData.activeEnvelopes.length > EVENTS_CONFIG.maxActiveEnvelopes) {
      evtData.activeEnvelopes.length = EVENTS_CONFIG.maxActiveEnvelopes;
      changed = true;
    }

    if (changed) saveEventData();
  }

  function trySpawnEnvelope(forceCount = null) {
    const st = global.BuildingEngine?.getState?.();
    if (!st || !Array.isArray(st.rooms)) return null;

    pruneInvalidEnvelopes();
    const maxAllowed = EVENTS_CONFIG.maxActiveEnvelopes;
    if (evtData.activeEnvelopes.length >= maxAllowed) return null;

    const activeIds = new Set(evtData.activeEnvelopes.map((e) => e.spriteId));
    const eligible = [];

    for (const room of st.rooms) {
      if (!room.tenantId || activeIds.has(room.tenantId)) continue;
      const story = STORY_MAP.get(room.tenantId);
      if (!story) continue;
      const prog = getResidentProgress(room.tenantId);
      if (prog.unlocked < story.chapters.length) {
        eligible.push({ spriteId: room.tenantId, roomId: room.id, chapter: prog.unlocked + 1 });
      }
    }

    if (!eligible.length) return null;

    // Mỗi đợt chỉ kích hoạt 1 cư dân (hoặc tối đa 2 nếu khu trọ đông và còn chỗ trống)
    const slotsLeft = maxAllowed - evtData.activeEnvelopes.length;
    const want = forceCount !== null
      ? Math.min(slotsLeft, forceCount)
      : (eligible.length >= 3 && slotsLeft >= 2 && Math.random() < 0.35 ? 2 : 1);

    const shuffled = eligible.sort(() => Math.random() - 0.5);
    const spawned = [];
    for (let i = 0; i < Math.min(want, shuffled.length); i++) {
      const pick = shuffled[i];
      const entry = {
        spriteId: pick.spriteId,
        roomId: pick.roomId,
        chapter: pick.chapter,
        spawnedAt: Date.now(),
      };
      evtData.activeEnvelopes.push(entry);
      spawned.push(entry);
    }

    evtData.hasSpawnedOnce = true;
    evtData.nextSpawnAt = Date.now() + randomSpawnIntervalMs();
    saveEventData();
    return spawned;
  }

  function getActorPosition(spriteId, roomId) {
    const actors = global.ResidentsEngine?.getActors?.();
    if (actors && actors.has(roomId)) {
      const a = actors.get(roomId);
      if (a && a.spriteId === spriteId) {
        return { x: a.x, y: a.y, floor: a.floor, inElevator: Boolean(a.inElevator) };
      }
    }
    // Dự phòng nếu chưa lấy được actor từ residents.js
    const st = global.BuildingEngine?.getState?.();
    const room = st?.rooms?.find((r) => r.id === roomId);
    if (!room) return null;
    const L = global.BUILDING_CONFIG?.layout || {};
    const halfW = (L.buildingWidth || 920) / 2;
    const halfElev = (L.elevatorWidth || 76) / 2;
    const wingW = halfW - halfElev;
    const floorH = L.floorHeight || 176;
    const x = room.side === 0 ? -halfW + wingW * 0.5 : halfElev + wingW * 0.5;
    const y = (L.groundY || 0) - room.floor * floorH;
    return { x, y, floor: room.floor, inElevator: false };
  }

  function checkLandlordProximity() {
    if (!evtData.activeEnvelopes.length) return;
    if (global.CozyBridge?.isAnyModalOpen?.()) return;

    const landlord = global.BuildingEngine?.getLandlord?.();
    if (!landlord || landlord.inElevator) return;

    const now = Date.now();
    for (const env of evtData.activeEnvelopes) {
      const cd = proximityCooldown.get(env.spriteId) || 0;
      if (now < cd) continue;

      const pos = getActorPosition(env.spriteId, env.roomId);
      if (!pos || pos.inElevator) continue;

      if (landlord.floor === pos.floor && Math.abs(landlord.x - pos.x) <= EVENTS_CONFIG.proximityDistance) {
        proximityCooldown.set(env.spriteId, now + EVENTS_CONFIG.reopenCooldownMs);
        openStoryModal(env.spriteId, env.roomId, env.chapter);
        break;
      }
    }
  }

  // ==========================================================================
  // 6. VẼ QUÀ KỶ NIỆM TRONG PHÒNG & PHONG BÌ THƯ NHỎ TRÊN ĐẦU CƯ DÂN
  // ==========================================================================
  function drawRoomKeepsakes(ctx) {
    const st = global.BuildingEngine?.getState?.();
    if (!st || !Array.isArray(st.rooms)) return;

    const L = global.BUILDING_CONFIG?.layout || {};
    const halfW = (L.buildingWidth || 920) / 2;
    const halfElev = (L.elevatorWidth || 76) / 2;
    const wingW = halfW - halfElev;
    const floorH = L.floorHeight || 176;
    const groundY = L.groundY || 0;

    for (const room of st.rooms) {
      if (!room.tenantId) continue;
      const keepsakes = getResidentKeepsakes(room.tenantId);
      if (!keepsakes.length) continue;

      const floorY = groundY - room.floor * floorH;
      const roomY = floorY - floorH;
      const roomX = room.side === 0 ? -halfW : halfElev;
      const isLeft = room.side === 0;

      // Đặt kệ gỗ treo tường gọn gàng ở mảng tường trống phía trên (không đụng cửa sổ hay biển phòng)
      const shelfW = 86;
      const shelfX = isLeft ? roomX + 16 : roomX + wingW - shelfW - 16;
      const shelfY = roomY + 46;

      ctx.save();
      ctx.strokeStyle = '#5C4B43';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Thanh kệ gỗ pastel nhỏ xinh
      ctx.fillStyle = '#DFC3A1';
      ctx.beginPath();
      ctx.roundRect(shelfX, shelfY, shelfW, 5.5, 2.5);
      ctx.fill();
      ctx.stroke();

      // Vẽ tối đa 3 món quà kỷ niệm (tương ứng 3 chương câu chuyện) đặt trên kệ
      keepsakes.slice(0, 3).forEach((ks, idx) => {
        const kx = shelfX + 16 + idx * 27;
        const ky = shelfY;
        drawMiniKeepsakeObject(ctx, kx, ky, ks.drawType, ks.color || '#F6DF9B');
      });

      ctx.restore();
    }
  }

  function drawMiniKeepsakeObject(ctx, cx, baseY, type, color) {
    ctx.save();
    ctx.strokeStyle = '#5C4B43';
    ctx.lineWidth = 1.3;

    switch (type) {
      case 'frame': {
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.roundRect(cx - 8, baseY - 19, 16, 18, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.fillRect(cx - 5.5, baseY - 16.5, 11, 10.5);
        break;
      }
      case 'lamp': {
        ctx.fillStyle = '#E8D2B5';
        ctx.fillRect(cx - 4, baseY - 5, 8, 5);
        ctx.strokeRect(cx - 4, baseY - 5, 8, 5);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, baseY - 11, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'plant':
      case 'flower': {
        ctx.fillStyle = '#DCA282';
        ctx.beginPath();
        ctx.roundRect(cx - 6, baseY - 8, 12, 8, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = type === 'flower' ? color : '#9DC095';
        ctx.beginPath();
        ctx.arc(cx, baseY - 13, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (type === 'flower') {
          ctx.fillStyle = '#FFFDF9';
          ctx.beginPath();
          ctx.arc(cx, baseY - 13, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'plush': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx - 4.5, baseY - 16, 2.8, 0, Math.PI * 2);
        ctx.arc(cx + 4.5, baseY - 16, 2.8, 0, Math.PI * 2);
        ctx.arc(cx, baseY - 11, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#5C4B43';
        ctx.beginPath();
        ctx.arc(cx - 2, baseY - 11.5, 1, 0, Math.PI * 2);
        ctx.arc(cx + 2, baseY - 11.5, 1, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'music': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(cx - 8, baseY - 15, 16, 15, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.arc(cx, baseY - 7.5, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'trophy': {
        ctx.fillStyle = '#B8835A';
        ctx.fillRect(cx - 5, baseY - 4, 10, 4);
        ctx.strokeRect(cx - 5, baseY - 4, 10, 4);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, baseY - 12, 6, 0, Math.PI);
        ctx.lineTo(cx - 6, baseY - 17);
        ctx.lineTo(cx + 6, baseY - 17);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
      case 'book': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(cx - 8, baseY - 13, 16, 13, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF9';
        ctx.fillRect(cx - 5, baseY - 10, 10, 3);
        break;
      }
      case 'clock': {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, baseY - 9, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, baseY - 9);
        ctx.lineTo(cx, baseY - 13.5);
        ctx.moveTo(cx, baseY - 9);
        ctx.lineTo(cx + 3.5, baseY - 9);
        ctx.stroke();
        break;
      }
      case 'mug':
      case 'jar':
      default: {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(cx - 6, baseY - 14, 12, 14, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF9';
        ctx.fillRect(cx - 4.5, baseY - 16, 9, 3);
        ctx.strokeRect(cx - 4.5, baseY - 16, 9, 3);
        break;
      }
    }
    ctx.restore();
  }

  function drawActiveEnvelopes(ctx) {
    if (!evtData.activeEnvelopes.length) return;

    for (let i = 0; i < evtData.activeEnvelopes.length; i++) {
      const env = evtData.activeEnvelopes[i];
      const pos = getActorPosition(env.spriteId, env.roomId);
      if (!pos || pos.inElevator) continue;

      const bob = Math.sin(animClock * 3.1 + i * 1.7) * 3.2;
      const ex = pos.x;
      const ey = pos.y - 90 + bob;

      ctx.save();
      // Vầng sáng kem ấm rất dịu giúp dễ nhận ra phong bì thư mà không nhấp nháy gắt
      ctx.fillStyle = 'rgba(246, 223, 155, 0.34)';
      ctx.beginPath();
      ctx.arc(ex, ey, 20.5, 0, Math.PI * 2);
      ctx.fill();

      // Bong bóng tròn nền trắng sữa che gọn icon sinh hoạt phía dưới
      ctx.fillStyle = '#FFFDF9';
      ctx.strokeStyle = '#5C4B43';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(ex, ey, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Đuôi bong bóng nhỏ
      ctx.beginPath();
      ctx.arc(ex - 3.5, ey + 17.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Phong bì thư vẽ nét vector sắc nét (không phụ thuộc font emoji, không chữ)
      ctx.fillStyle = '#FFF5DE';
      ctx.beginPath();
      ctx.roundRect(ex - 9, ey - 6.2, 18, 12.4, 2.4);
      ctx.fill();
      ctx.stroke();

      // Nắp tam giác phong bì
      ctx.beginPath();
      ctx.moveTo(ex - 8.5, ey - 5.5);
      ctx.lineTo(ex, ey + 1.2);
      ctx.lineTo(ex + 8.5, ey - 5.5);
      ctx.stroke();

      // Dấu sáp trái tim hồng đào nhỏ ở giữa phong bì
      ctx.fillStyle = '#E69B9B';
      ctx.beginPath();
      ctx.arc(ex, ey + 0.8, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function installDrawHook() {
    if (!global.ChibiSprites || typeof global.ChibiSprites.draw !== 'function') return;
    if (global.ChibiSprites._eventsHooked) return;

    const prevDraw = global.ChibiSprites.draw;
    global.ChibiSprites._eventsHooked = true;

    global.ChibiSprites.draw = function eventsHookedDraw(ctx, charId, frame, x, y, opts) {
      if (charId === 'landlord') {
        try {
          lastWorldTransform = ctx.getTransform();
        } catch {
          /* ignore */
        }
        drawRoomKeepsakes(ctx);
        const result = prevDraw.call(this, ctx, charId, frame, x, y, opts);
        drawActiveEnvelopes(ctx);
        return result;
      }
      return prevDraw.call(this, ctx, charId, frame, x, y, opts);
    };
  }

  // ==========================================================================
  // 7. BẮT CLICK TRỰC TIẾP VÀO PHONG BÌ THƯ TRÊN CANVAS
  // ==========================================================================
  function bindCanvasEnvelopeClick() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._evtClickBound) return;
    canvas._evtClickBound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener('pointerdown', (e) => {
      downX = e.clientX;
      downY = e.clientY;
    }, true);

    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
      if (!evtData.activeEnvelopes.length || !lastWorldTransform) return;
      if (global.CozyBridge?.isAnyModalOpen?.()) return;

      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (canvas.width / rect.width);
      const py = (e.clientY - rect.top) * (canvas.height / rect.height);

      let worldPt;
      try {
        worldPt = lastWorldTransform.inverse().transformPoint(new DOMPoint(px, py));
      } catch {
        return;
      }

      for (const env of evtData.activeEnvelopes) {
        const pos = getActorPosition(env.spriteId, env.roomId);
        if (!pos || pos.inElevator) continue;

        const envHit = Math.hypot(worldPt.x - pos.x, worldPt.y - (pos.y - 90)) <= 32;
        const bodyHit = Math.hypot(worldPt.x - pos.x, worldPt.y - (pos.y - 46)) <= 34;

        if (envHit || bodyHit) {
          e.stopImmediatePropagation();
          e.preventDefault();
          proximityCooldown.set(env.spriteId, Date.now() + EVENTS_CONFIG.reopenCooldownMs);
          openStoryModal(env.spriteId, env.roomId, env.chapter);
          return;
        }
      }
    }, true);
  }

  // ==========================================================================
  // 8. GIAO DIỆN THẺ TÂM SỰ (PHÍM TẮT 1, 2, 3, ESC) & NHẬT KÝ CÂU CHUYỆN
  // ==========================================================================
  let activeStorySession = null;

  function renderPortraitCanvas(spriteId, size = 54) {
    const c = document.createElement('canvas');
    c.width = size * 2;
    c.height = size * 2;
    c.style.width = `${size}px`;
    c.style.height = `${size}px`;
    c.className = 'evt-portrait';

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

  function injectStylesAndModals() {
    if (document.getElementById('eventsDynamicStyles')) return;

    const style = document.createElement('style');
    style.id = 'eventsDynamicStyles';
    style.textContent = `
      .evt-backdrop {
        position: fixed;
        inset: 0;
        z-index: 50;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(92, 75, 67, 0.28);
        backdrop-filter: blur(4px);
      }
      .evt-backdrop[hidden] {
        display: none;
      }
      .evt-card {
        width: min(560px, 100%);
        max-height: min(88vh, 700px);
        overflow-y: auto;
        background: #FFFDF9;
        border: 1.5px solid #5C4B43;
        border-radius: 22px;
        padding: 20px 22px;
        box-shadow: 0 14px 36px rgba(92, 75, 67, 0.15);
        color: #5C4B43;
        user-select: text;
        animation: evtSoftPop 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes evtSoftPop {
        from { opacity: 0; transform: translateY(8px) scale(0.985); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .evt-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
      }
      .evt-head-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .evt-portrait {
        border-radius: 15px;
        border: 1.5px solid #5C4B43;
        background: #FAF6F0;
        flex-shrink: 0;
      }
      .evt-eyebrow {
        margin: 0 0 3px;
        font-size: 11.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: #8B776D;
      }
      .evt-title {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
        line-height: 1.3;
      }
      .evt-sub {
        margin: 3px 0 0;
        font-size: 12.5px;
        color: #8B776D;
      }

      /* Khung lời tâm sự */
      .evt-letter-box {
        background: #FAF6F0;
        border: 1.5px solid rgba(92, 75, 67, 0.24);
        border-radius: 16px;
        padding: 14px 16px;
        margin-bottom: 14px;
        font-size: 14.5px;
        line-height: 1.6;
        position: relative;
      }
      .evt-letter-box::before {
        content: '✉️';
        position: absolute;
        top: -12px;
        right: 14px;
        background: #FFFDF9;
        border: 1.5px solid #5C4B43;
        border-radius: 999px;
        padding: 2px 8px;
        font-size: 12px;
      }

      /* 3 lựa chọn phản hồi */
      .evt-choice-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .evt-choice-btn {
        width: 100%;
        text-align: left;
        border: 1.5px solid #5C4B43;
        border-radius: 15px;
        background: #FFFDF9;
        color: #5C4B43;
        padding: 11px 13px;
        cursor: pointer;
        display: flex;
        align-items: flex-start;
        gap: 11px;
        font-family: 'Nunito', sans-serif;
        transition: background 0.15s ease, transform 0.12s ease;
      }
      .evt-choice-btn:hover {
        transform: translateY(-1px);
      }
      .evt-choice-btn.c1 { background: #EBF4E8; }
      .evt-choice-btn.c1:hover { background: #DCECD7; }
      .evt-choice-btn.c2 { background: #FAF6F0; }
      .evt-choice-btn.c2:hover { background: #F3EAD9; }
      .evt-choice-btn.c3 { background: #FFFDF9; }
      .evt-choice-btn.c3:hover { background: #FBEFEF; }

      .evt-choice-key {
        display: inline-grid;
        place-items: center;
        width: 24px;
        height: 24px;
        border-radius: 8px;
        border: 1.5px solid #5C4B43;
        background: #FFFDF9;
        font-size: 12.5px;
        font-weight: 800;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .evt-choice-body {
        flex: 1;
        min-width: 0;
      }
      .evt-choice-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 13.5px;
        font-weight: 800;
      }
      .evt-choice-reward {
        font-size: 11px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: #FFFDF9;
        border: 1px solid rgba(92, 75, 67, 0.25);
        color: #5C4B43;
      }
      .evt-choice-desc {
        margin: 4px 0 0;
        font-size: 12.5px;
        line-height: 1.45;
        color: #6E5D54;
      }

      /* Hộp giải 1 từ vựng yếu inline cho lựa chọn [1] */
      .evt-vocab-box {
        background: #FAF6F0;
        border: 1.5px solid #5C4B43;
        border-radius: 16px;
        padding: 15px 16px;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .evt-vocab-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .evt-weak-tag {
        font-size: 11.5px;
        font-weight: 800;
        padding: 3px 9px;
        border-radius: 999px;
        background: #FBEFEF;
        border: 1px solid rgba(92, 75, 67, 0.25);
      }
      .evt-vocab-meaning {
        font-size: 19px;
        font-weight: 800;
        text-align: center;
        padding: 6px 0 2px;
      }
      .evt-vocab-hint {
        text-align: center;
        font-size: 12.5px;
        color: #8B776D;
      }
      .evt-vocab-row {
        display: flex;
        gap: 8px;
      }
      .evt-vocab-error {
        font-size: 12.5px;
        font-weight: 700;
        color: #A05252;
        background: #FBEFEF;
        border: 1px solid rgba(160, 82, 82, 0.35);
        border-radius: 10px;
        padding: 7px 10px;
      }

      /* Khung phản hồi kết quả & quà kỷ niệm */
      .evt-result-box {
        background: #EBF4E8;
        border: 1.5px solid #5C4B43;
        border-radius: 16px;
        padding: 15px 16px;
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .evt-result-reply {
        margin: 0;
        font-size: 14px;
        line-height: 1.58;
      }
      .evt-reward-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }
      .evt-keepsake-banner {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 13px;
        background: #FFFDF9;
        border: 1.5px dashed #5C4B43;
        font-size: 13px;
      }
      .evt-keepsake-icon {
        font-size: 22px;
      }
      .evt-foot-shortcuts {
        margin-top: 12px;
        display: flex;
        justify-content: center;
        gap: 12px;
        flex-wrap: wrap;
        font-size: 11.5px;
        color: #8B776D;
      }

      /* Hàng Nhật Ký Câu Chuyện trong thẻ Hồ Sơ Cư Dân (building.js + residents.js) */
      .evt-diary-strip {
        margin-top: 8px;
        padding-top: 8px;
        border-top: 1px dashed rgba(92, 75, 67, 0.22);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .evt-diary-actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .evt-diary-btn {
        flex: 1;
        min-width: 140px;
        padding: 7px 10px;
        border-radius: 11px;
        border: 1.5px solid #5C4B43;
        background: #FFFDF9;
        color: #5C4B43;
        font: 800 12px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        transition: background 0.14s ease;
      }
      .evt-diary-btn:hover {
        background: #EBF4E8;
      }
      .evt-diary-btn.is-letter {
        background: #FAF0CE;
      }
      .evt-diary-btn.is-letter:hover {
        background: #F6DF9B;
      }
      .evt-ks-mini-row {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        font-size: 11.5px;
        color: #8B776D;
      }
      .evt-ks-chip {
        background: #FFFDF9;
        border: 1px solid rgba(92, 75, 67, 0.22);
        border-radius: 999px;
        padding: 2px 7px;
        font-size: 11px;
        font-weight: 700;
        color: #5C4B43;
      }

      /* Modal Nhật Ký Câu Chuyện (📖 1/3 -> 3/3) */
      .evt-diary-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 10px;
      }
      .evt-ch-card {
        border-radius: 15px;
        border: 1.5px solid rgba(92, 75, 67, 0.24);
        background: #FAF6F0;
        padding: 13px 14px;
      }
      .evt-ch-card.locked {
        background: #F5EFE6;
        border-style: dashed;
        opacity: 0.78;
      }
      .evt-ch-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .evt-ch-title {
        font-size: 14px;
        font-weight: 800;
      }
      .evt-ch-text {
        margin: 0 0 8px;
        font-size: 13px;
        line-height: 1.5;
        color: #5C4B43;
      }
      .evt-ch-reply {
        margin: 0;
        padding: 8px 10px;
        border-radius: 10px;
        background: #FFFDF9;
        border-left: 3px solid #9DC095;
        font-size: 12.5px;
        line-height: 1.45;
      }
      .evt-ch-foot {
        margin-top: 8px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        font-size: 11.5px;
      }
    `;
    document.head.appendChild(style);

    // 1. Modal Thẻ Tâm Sự
    const storyModal = document.createElement('div');
    storyModal.id = 'evtStoryModal';
    storyModal.className = 'evt-backdrop';
    storyModal.hidden = true;
    storyModal.setAttribute('role', 'dialog');
    storyModal.setAttribute('aria-modal', 'true');
    storyModal.innerHTML = `<div class="evt-card" id="evtStoryCard"></div>`;
    document.body.appendChild(storyModal);

    // 2. Modal Nhật Ký Câu Chuyện
    const diaryModal = document.createElement('div');
    diaryModal.id = 'evtDiaryModal';
    diaryModal.className = 'evt-backdrop';
    diaryModal.hidden = true;
    diaryModal.setAttribute('role', 'dialog');
    diaryModal.setAttribute('aria-modal', 'true');
    diaryModal.innerHTML = `<div class="evt-card" id="evtDiaryCard"></div>`;
    document.body.appendChild(diaryModal);

    storyModal.addEventListener('click', (e) => {
      if (e.target === storyModal) closeStoryModal();
    });
    diaryModal.addEventListener('click', (e) => {
      if (e.target === diaryModal) closeDiaryModal();
    });

    // Phím tắt toàn cục: 1, 2, 3, Esc, Shift (đọc lại từ yếu)
    let shiftSolo = false;
    global.addEventListener('keydown', (e) => {
      if (e.key === 'Shift') {
        shiftSolo = true;
        return;
      }
      shiftSolo = false;

      if (e.key === 'Escape') {
        if (!storyModal.hidden) {
          e.preventDefault();
          closeStoryModal();
        } else if (!diaryModal.hidden) {
          e.preventDefault();
          closeDiaryModal();
        }
        return;
      }

      if (storyModal.hidden || !activeStorySession) return;
      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

      if (activeStorySession.step === 'choose' && !isTyping) {
        if (['1', '2', '3'].includes(e.key)) {
          e.preventDefault();
          handleStoryChoice(Number(e.key) - 1);
        }
      } else if (activeStorySession.step === 'done' && !isTyping && e.key === 'Enter') {
        e.preventDefault();
        closeStoryModal();
      }
    });

    global.addEventListener('keyup', (e) => {
      if (e.key === 'Shift' && shiftSolo) {
        shiftSolo = false;
        if (!storyModal.hidden && activeStorySession?.step === 'vocab' && activeStorySession.weakWord) {
          global.SRS?.speak?.(activeStorySession.weakWord.word);
        }
      }
    });
  }

  function openStoryModal(spriteId, roomId, chapterNum, opts = {}) {
    const story = STORY_MAP.get(spriteId);
    if (!story) return;
    const ch = story.chapters.find((c) => c.chapter === chapterNum) || story.chapters[0];
    const profile = global.ResidentsEngine?.getProfile?.(spriteId);

    activeStorySession = {
      spriteId,
      roomId,
      chapterObj: ch,
      totalChapters: story.chapters.length,
      name: profile ? profile.name : spriteId,
      job: profile ? profile.job : 'Cư dân',
      step: opts.directVocabForKeepsake ? 'vocab' : 'choose', // 'choose' | 'vocab' | 'done'
      weakWord: opts.directVocabForKeepsake ? pickWeakWordFromSRS() : null,
      hintShown: false,
      errorMsg: '',
      result: null,
      keepsakeRecoveryOnly: Boolean(opts.directVocabForKeepsake),
    };

    const modal = document.getElementById('evtStoryModal');
    if (modal) modal.hidden = false;
    renderStoryModal();
  }

  function closeStoryModal() {
    const modal = document.getElementById('evtStoryModal');
    if (modal) modal.hidden = true;
    activeStorySession = null;
  }

  function handleStoryChoice(choiceIndex) {
    if (!activeStorySession || activeStorySession.step !== 'choose') return;

    // Lựa chọn [1]: Lời khuyên sâu sắc -> Giải 1 từ vựng yếu trong srs.js
    if (choiceIndex === 0) {
      const weak = pickWeakWordFromSRS();
      if (!weak) {
        // Nếu kho từ hoàn toàn trống, vẫn hoàn thành nhẹ nhàng
        completeStoryChoice(0, null);
        return;
      }
      activeStorySession.step = 'vocab';
      activeStorySession.weakWord = weak;
      activeStorySession.hintShown = false;
      activeStorySession.errorMsg = '';
      renderStoryModal();
      global.SRS?.speak?.(weak.word);
      return;
    }

    // Lựa chọn [2] hoặc [3]: Áp dụng ngay lập tức
    completeStoryChoice(choiceIndex, null);
  }

  function completeStoryChoice(choiceIndex, solvedWord) {
    if (!activeStorySession) return;
    const s = activeStorySession;
    const ch = s.chapterObj;

    const bridge = global.CozyBridge?.getState?.() || { hearts: 85 };
    const curHearts = Math.max(10, bridge.hearts || 85);

    let pct = EVENTS_CONFIG.heartPctChoice3;
    let unlocksNext = false;
    let earnKeepsake = false;

    if (choiceIndex === 0) {
      pct = EVENTS_CONFIG.heartPctChoice1; // +10%
      unlocksNext = true;
      earnKeepsake = true;
    } else if (choiceIndex === 1) {
      pct = EVENTS_CONFIG.heartPctChoice2; // +5%
      unlocksNext = true;
      earnKeepsake = false;
    } else {
      pct = EVENTS_CONFIG.heartPctChoice3; // +1%
      unlocksNext = false;
      earnKeepsake = false;
    }

    const heartAdd = s.keepsakeRecoveryOnly
      ? Math.max(1, Math.round(curHearts * 0.05))
      : Math.max(1, Math.round(curHearts * pct));

    if (global.CozyBridge) {
      global.CozyBridge.updateState({ hearts: bridge.hearts + heartAdd });
    }

    // Lưu tiến độ chương & quà kỷ niệm
    const prog = getResidentProgress(s.spriteId);
    if (unlocksNext) {
      prog.unlocked = Math.max(prog.unlocked, ch.chapter);
      const prevRec = prog.records[ch.chapter] || {};
      prog.records[ch.chapter] = {
        choiceIdx: s.keepsakeRecoveryOnly ? 0 : choiceIndex,
        keepsakeEarned: Boolean(prevRec.keepsakeEarned || earnKeepsake),
        at: Date.now(),
      };
    }

    // Gỡ phong bì thư hiện tại của cư dân này và hẹn nhịp 5–8 phút tiếp theo
    evtData.activeEnvelopes = evtData.activeEnvelopes.filter((e) => e.spriteId !== s.spriteId);
    if (evtData.activeEnvelopes.length === 0) {
      evtData.nextSpawnAt = Date.now() + randomSpawnIntervalMs();
    }
    saveEventData();

    s.step = 'done';
    s.result = {
      choiceIndex,
      pctLabel: s.keepsakeRecoveryOnly ? '+5%' : `+${Math.round(pct * 100)}%`,
      heartAdd,
      unlocksNext,
      earnKeepsake,
      solvedWord,
      replyText: ch.replies[choiceIndex] || ch.replies[0],
      newUnlocked: prog.unlocked,
    };

    renderStoryModal();
    refreshInspectorDiaryStrip();

    const toastMsg = earnKeepsake
      ? `${s.name} tặng quà "${ch.keepsake.name}" · +${heartAdd}♥!`
      : unlocksNext
        ? `Mở khóa Nhật Ký ${s.name} (${prog.unlocked}/${s.totalChapters}) · +${heartAdd}♥`
        : `Đã hỏi thăm ${s.name} · +${heartAdd}♥`;
    global.CozyBridge?.toast(toastMsg, 'sage');
  }

  function renderStoryModal() {
    const card = document.getElementById('evtStoryCard');
    if (!card || !activeStorySession) return;

    const s = activeStorySession;
    const ch = s.chapterObj;
    card.innerHTML = '';

    // Header
    const head = document.createElement('div');
    head.className = 'evt-head';

    const headLeft = document.createElement('div');
    headLeft.className = 'evt-head-left';
    headLeft.appendChild(renderPortraitCanvas(s.spriteId, 52));

    const headInfo = document.createElement('div');
    headInfo.innerHTML = `
      <p class="evt-eyebrow">Góc Tâm Sự · Chương ${ch.chapter}/${s.totalChapters}</p>
      <h2 class="evt-title">${ch.title}</h2>
      <p class="evt-sub">${s.name} (${s.job}) · ${s.roomId || ''}</p>
    `;
    headLeft.appendChild(headInfo);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-close';
    closeBtn.setAttribute('aria-label', 'Đóng');
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', closeStoryModal);

    head.append(headLeft, closeBtn);
    card.appendChild(head);

    // Nội dung tâm sự
    const letter = document.createElement('div');
    letter.className = 'evt-letter-box';
    letter.textContent = `"${ch.situation}"`;
    card.appendChild(letter);

    // --- BƯỚC 1: CHỌN 1 TRONG 3 PHẢN HỒI ---
    if (s.step === 'choose') {
      const list = document.createElement('div');
      list.className = 'evt-choice-list';

      const rewards = [
        '+10% ♥ · Mở chương · Quà phòng (1 từ yếu)',
        '+5% ♥ · Mở chương tiếp theo',
        '+1% ♥ · Trò chuyện nhẹ nhàng',
      ];

      ch.choices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `evt-choice-btn c${idx + 1}`;
        btn.innerHTML = `
          <span class="evt-choice-key">${idx + 1}</span>
          <div class="evt-choice-body">
            <div class="evt-choice-top">
              <span>${choice.label}</span>
              <span class="evt-choice-reward">${rewards[idx]}</span>
            </div>
            <p class="evt-choice-desc">${choice.detail}</p>
          </div>
        `;
        btn.addEventListener('click', () => handleStoryChoice(idx));
        list.appendChild(btn);
      });

      card.appendChild(list);

      const foot = document.createElement('div');
      foot.className = 'evt-foot-shortcuts';
      foot.innerHTML = `
        <span><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> Chọn lời khuyên</span>
        <span><kbd>Esc</kbd> Đóng nhẹ</span>
      `;
      card.appendChild(foot);
      return;
    }

    // --- BƯỚC 2: GIẢI 1 TỪ VỰNG YẾU TRONG SRS.JS ---
    if (s.step === 'vocab' && s.weakWord) {
      const w = s.weakWord;
      const box = document.createElement('div');
      box.className = 'evt-vocab-box';

      box.innerHTML = `
        <div class="evt-vocab-top">
          <span class="evt-weak-tag">🌱 Từ vựng yếu cần củng cố (SRS Cấp ${w.reps || 0})</span>
          <button class="btn-audio" type="button" data-act="speak" title="Nghe phát âm (Shift)">🔊 Nghe phát âm</button>
        </div>
        <div class="evt-vocab-meaning">${escapeHtml(w.meaning)}</div>
        <div class="evt-vocab-hint">
          ${s.hintShown ? `Gợi ý: <strong>${escapeHtml(formatWordHint(w.word))}</strong>` : 'Gõ từ tiếng Anh tương ứng để gửi lời khuyên sâu sắc'}
          ${w.example && s.hintShown ? `<div style="margin-top:4px;font-style:italic;">"${escapeHtml(w.example).replace(new RegExp(`\\b${escapeRegExp(escapeHtml(w.word))}[a-z]*\\b`, 'i'), '_____')}"</div>` : ''}
        </div>
        ${s.errorMsg ? `<div class="evt-vocab-error">${escapeHtml(s.errorMsg)}</div>` : ''}
        <div class="evt-vocab-row">
          <input type="text" class="soft-input" id="evtWeakInput" placeholder="Gõ từ tiếng Anh rồi nhấn Enter..." autocomplete="off" spellcheck="false" />
          <button class="btn-soft" type="button" data-act="hint">Gợi ý</button>
          <button class="btn-primary" type="button" data-act="submit">Gửi lời khuyên</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#8B776D;">
          <span><kbd>Shift</kbd> Nghe lại · <kbd>Enter</kbd> Xác nhận</span>
          ${!s.keepsakeRecoveryOnly ? `<button class="res-mini-btn" type="button" data-act="back">← Chọn cách khác</button>` : ''}
        </div>
      `;

      card.appendChild(box);

      const input = box.querySelector('#evtWeakInput');
      const submitWeak = () => {
        const typed = normalizeText(input?.value);
        if (!typed) {
          input?.focus();
          return;
        }
        if (typed === normalizeText(w.word)) {
          global.SRS?.speak?.(w.word);
          global.SRS?.applyRating?.(w.id, 3);
          completeStoryChoice(0, w);
        } else {
          global.SRS?.applyRating?.(w.id, 1);
          global.SRS?.speak?.(w.word);
          s.hintShown = true;
          s.errorMsg = `Chưa khớp rồi, hãy nghe lại hoặc xem gợi ý (${formatWordHint(w.word)}) nhé!`;
          renderStoryModal();
        }
      };

      box.querySelector('[data-act="speak"]')?.addEventListener('click', () => global.SRS?.speak?.(w.word));
      box.querySelector('[data-act="hint"]')?.addEventListener('click', () => {
        s.hintShown = true;
        renderStoryModal();
      });
      box.querySelector('[data-act="submit"]')?.addEventListener('click', submitWeak);
      box.querySelector('[data-act="back"]')?.addEventListener('click', () => {
        s.step = 'choose';
        s.errorMsg = '';
        renderStoryModal();
      });

      if (input) {
        input.focus();
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submitWeak();
          }
        });
      }
      return;
    }

    // --- BƯỚC 3: PHẢN HỒI CỦA CƯ DÂN & QUÀ KỶ NIỆM ---
    if (s.step === 'done' && s.result) {
      const r = s.result;
      const resBox = document.createElement('div');
      resBox.className = 'evt-result-box';

      resBox.innerHTML = `
        <p class="evt-result-reply"><strong>${s.name}:</strong> "${r.replyText}"</p>
        <div class="evt-reward-pills">
          <span class="bld-chip sage">♥ ${r.pctLabel} độ hài lòng (+${r.heartAdd}♥)</span>
          ${r.unlocksNext ? `<span class="bld-chip butter">📖 Nhật Ký: ${r.newUnlocked}/${s.totalChapters} chương</span>` : ''}
          ${r.solvedWord ? `<span class="bld-chip">✓ Đã củng cố từ "${r.solvedWord.word}"</span>` : ''}
        </div>
        ${
          r.earnKeepsake && ch.keepsake
            ? `
              <div class="evt-keepsake-banner">
                <span class="evt-keepsake-icon">${ch.keepsake.icon}</span>
                <div>
                  <strong>Quà kỷ niệm mới: ${ch.keepsake.name}</strong>
                  <div style="font-size:12px;color:#8B776D;">Đã được bày trang trí ngay trên kệ gỗ trong phòng ${s.roomId || ''}!</div>
                </div>
              </div>
            `
            : ''
        }
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
          <button class="btn-soft" type="button" data-act="openDiary">📖 Xem Nhật Ký</button>
          <button class="btn-primary" type="button" data-act="finish">Hoàn tất (Enter)</button>
        </div>
      `;

      resBox.querySelector('[data-act="finish"]')?.addEventListener('click', closeStoryModal);
      resBox.querySelector('[data-act="openDiary"]')?.addEventListener('click', () => {
        const sid = s.spriteId;
        const rid = s.roomId;
        closeStoryModal();
        openDiaryModal(sid, rid);
      });

      card.appendChild(resBox);
    }
  }

  // ==========================================================================
  // 9. MODAL NHẬT KÝ CÂU CHUYỆN (📖 1/3 -> 3/3) & TÍCH HỢP THẺ HỒ SƠ CƯ DÂN
  // ==========================================================================
  function openDiaryModal(spriteId, roomId = '') {
    const story = STORY_MAP.get(spriteId);
    const card = document.getElementById('evtDiaryCard');
    const modal = document.getElementById('evtDiaryModal');
    if (!story || !card || !modal) return;

    const profile = global.ResidentsEngine?.getProfile?.(spriteId);
    const prog = getResidentProgress(spriteId);
    const keepsakes = getResidentKeepsakes(spriteId);
    const activeEnv = evtData.activeEnvelopes.find((e) => e.spriteId === spriteId);

    card.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'evt-head';

    const headLeft = document.createElement('div');
    headLeft.className = 'evt-head-left';
    headLeft.appendChild(renderPortraitCanvas(spriteId, 52));

    const headInfo = document.createElement('div');
    headInfo.innerHTML = `
      <p class="evt-eyebrow">📖 Nhật Ký Câu Chuyện · ${prog.unlocked}/${story.chapters.length}</p>
      <h2 class="evt-title">${profile ? profile.name : spriteId}</h2>
      <p class="evt-sub">${profile ? profile.job : 'Cư dân'}${roomId ? ` · ${roomId}` : ''}</p>
    `;
    headLeft.appendChild(headInfo);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', closeDiaryModal);

    head.append(headLeft, closeBtn);
    card.appendChild(head);

    // Kệ quà kỷ niệm đã sưu tầm
    const ksBar = document.createElement('div');
    ksBar.className = 'evt-ks-mini-row';
    ksBar.style.marginBottom = '10px';
    if (keepsakes.length) {
      ksBar.innerHTML = `<span>Quà trang trí phòng:</span>` +
        keepsakes.map((k) => `<span class="evt-ks-chip">${k.icon} ${k.name}</span>`).join('');
    } else {
      ksBar.innerHTML = `<span>Chọn lời khuyên <strong>[1]</strong> khi trò chuyện để nhận quà kỷ niệm trang trí lên kệ gỗ trong phòng.</span>`;
    }
    card.appendChild(ksBar);

    if (activeEnv) {
      const openNow = document.createElement('button');
      openNow.type = 'button';
      openNow.className = 'evt-diary-btn is-letter';
      openNow.style.width = '100%';
      openNow.style.marginBottom = '10px';
      openNow.textContent = `✉️ ${profile ? profile.name : 'Cư dân'} đang có thư tâm sự mới (Chương ${activeEnv.chapter}) — Mở đọc ngay`;
      openNow.addEventListener('click', () => {
        closeDiaryModal();
        openStoryModal(activeEnv.spriteId, activeEnv.roomId, activeEnv.chapter);
      });
      card.appendChild(openNow);
    }

    // Danh sách 3 chương
    const list = document.createElement('div');
    list.className = 'evt-diary-list';

    story.chapters.forEach((ch) => {
      const isUnlocked = prog.unlocked >= ch.chapter;
      const rec = prog.records[ch.chapter];

      const chCard = document.createElement('article');
      chCard.className = `evt-ch-card ${isUnlocked ? '' : 'locked'}`;

      if (!isUnlocked) {
        chCard.innerHTML = `
          <div class="evt-ch-head">
            <span class="evt-ch-title">🔒 Chương ${ch.chapter}: ${ch.title}</span>
            <span class="bld-chip">Chưa mở khóa</span>
          </div>
          <p class="evt-ch-text" style="margin:0;color:#8B776D;">
            Chờ biểu tượng phong bì ✉️ xuất hiện trên đầu ${profile ? profile.name : 'cư dân'} để lắng nghe câu chuyện này nhé.
          </p>
        `;
      } else {
        const replyText = ch.replies[rec?.choiceIdx ?? 0] || ch.replies[0];
        const hasGift = Boolean(rec?.keepsakeEarned);
        chCard.innerHTML = `
          <div class="evt-ch-head">
            <span class="evt-ch-title">📖 Chương ${ch.chapter}: ${ch.title}</span>
            <span class="bld-chip sage">Đã mở khóa</span>
          </div>
          <p class="evt-ch-text">"${ch.situation}"</p>
          <p class="evt-ch-reply"><strong>Phản hồi:</strong> "${replyText}"</p>
          <div class="evt-ch-foot">
            ${
              hasGift
                ? `<span class="evt-ks-chip">${ch.keepsake.icon} Đã nhận: ${ch.keepsake.name}</span>`
                : `<button class="res-mini-btn sage" type="button" data-earn-ks="${ch.chapter}">🎁 Giải 1 từ yếu để nhận quà "${ch.keepsake.name}"</button>`
            }
          </div>
        `;
        chCard.querySelector('[data-earn-ks]')?.addEventListener('click', () => {
          closeDiaryModal();
          openStoryModal(spriteId, roomId, ch.chapter, { directVocabForKeepsake: true });
        });
      }

      list.appendChild(chCard);
    });

    card.appendChild(list);
    modal.hidden = false;
  }

  function closeDiaryModal() {
    const modal = document.getElementById('evtDiaryModal');
    if (modal) modal.hidden = true;
  }

  // Tiêm mục Nhật Ký Câu Chuyện (📖 X/3) vào trong .res-tenant-box của thẻ hồ sơ cư dân
  function enhanceInspectorWithDiary() {
    const insp = document.getElementById('bldInspector');
    if (!insp || insp.hidden) return;

    const tenantBox = insp.querySelector('.res-tenant-box');
    if (!tenantBox) return;
    if (tenantBox.querySelector('[data-evt-diary="1"]')) return;

    const titleEl = insp.querySelector('.bld-insp-title');
    const match = titleEl?.textContent?.match(/P\.\d+/);
    if (!match) return;

    const roomId = match[0];
    const st = global.BuildingEngine?.getState?.();
    const room = st?.rooms?.find((r) => r.id === roomId);
    if (!room || !room.tenantId) return;

    const story = STORY_MAP.get(room.tenantId);
    if (!story) return;

    const prog = getResidentProgress(room.tenantId);
    const keepsakes = getResidentKeepsakes(room.tenantId);
    const activeEnv = evtData.activeEnvelopes.find((e) => e.spriteId === room.tenantId);

    const strip = document.createElement('div');
    strip.className = 'evt-diary-strip';
    strip.dataset.evtDiary = '1';

    const btnRow = document.createElement('div');
    btnRow.className = 'evt-diary-actions';

    const diaryBtn = document.createElement('button');
    diaryBtn.type = 'button';
    diaryBtn.className = 'evt-diary-btn';
    diaryBtn.textContent = `📖 Nhật Ký Câu Chuyện (${prog.unlocked}/${story.chapters.length})`;
    diaryBtn.addEventListener('click', () => openDiaryModal(room.tenantId, room.id));
    btnRow.appendChild(diaryBtn);

    if (activeEnv) {
      const letterBtn = document.createElement('button');
      letterBtn.type = 'button';
      letterBtn.className = 'evt-diary-btn is-letter';
      letterBtn.textContent = `✉️ Đọc thư`;
      letterBtn.style.flex = '0 0 auto';
      letterBtn.style.minWidth = 'auto';
      letterBtn.addEventListener('click', () => openStoryModal(activeEnv.spriteId, activeEnv.roomId, activeEnv.chapter));
      btnRow.appendChild(letterBtn);
    }

    strip.appendChild(btnRow);

    if (keepsakes.length) {
      const ksRow = document.createElement('div');
      ksRow.className = 'evt-ks-mini-row';
      ksRow.innerHTML = keepsakes.map((k) => `<span class="evt-ks-chip">${k.icon} ${k.name}</span>`).join('');
      strip.appendChild(ksRow);
    }

    // Đặt gọn ngay phía trên nút Thanh lý hợp đồng
    const evictBtn = tenantBox.querySelector('.res-evict-btn');
    if (evictBtn && evictBtn.parentElement) {
      evictBtn.parentElement.insertAdjacentElement('beforebegin', strip);
    } else {
      tenantBox.appendChild(strip);
    }
  }

  function refreshInspectorDiaryStrip() {
    const old = document.querySelector('#bldInspector [data-evt-diary="1"]');
    if (old) old.remove();
    enhanceInspectorWithDiary();
  }

  function observeInspector() {
    const insp = document.getElementById('bldInspector');
    if (!insp || insp._evtObserved) return;
    insp._evtObserved = true;
    const obs = new MutationObserver(() => enhanceInspectorWithDiary());
    obs.observe(insp, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }

  function hookModalCheck() {
    if (!global.CozyBridge || typeof global.CozyBridge.isAnyModalOpen !== 'function') return;
    if (global.CozyBridge._evtModalHooked) return;
    const orig = global.CozyBridge.isAnyModalOpen.bind(global.CozyBridge);
    global.CozyBridge._evtModalHooked = true;
    global.CozyBridge.isAnyModalOpen = function () {
      const sm = document.getElementById('evtStoryModal');
      const dm = document.getElementById('evtDiaryModal');
      if ((sm && !sm.hidden) || (dm && !dm.hidden)) return true;
      return orig();
    };
  }

  // ==========================================================================
  // 10. VÒNG LẶP ÊM DỊU & KHỞI CHẠY MODULE
  // ==========================================================================
  let lastTs = 0;
  let spawnCheckAcc = 0;

  function eventsLoop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animClock += dt;
    spawnCheckAcc += dt;

    // Kiểm tra hẹn giờ gửi phong bì thư mỗi 1 giây (cực nhẹ)
    if (spawnCheckAcc >= 1) {
      spawnCheckAcc = 0;
      pruneInvalidEnvelopes();
      if (Date.now() >= evtData.nextSpawnAt) {
        const spawned = trySpawnEnvelope();
        if (!spawned) {
          evtData.nextSpawnAt = Date.now() + randomSpawnIntervalMs();
          saveEventData();
        } else {
          refreshInspectorDiaryStrip();
        }
      }
    }

    // Kiểm tra Chủ nhà bước tới gần cư dân có phong bì
    checkLandlordProximity();

    requestAnimationFrame(eventsLoop);
  }

  function initEvents() {
    installDrawHook();
    injectStylesAndModals();
    hookModalCheck();

    const waitReady = (tries = 0) => {
      if (document.getElementById('gameCanvas') && document.getElementById('bldInspector') && global.BuildingEngine) {
        bindCanvasEnvelopeClick();
        observeInspector();
        pruneInvalidEnvelopes();
        enhanceInspectorWithDiary();
      } else if (tries < 50) {
        setTimeout(() => waitReady(tries + 1), 60);
      }
    };
    waitReady();

    requestAnimationFrame(eventsLoop);
  }

  // Gắn hook vẽ ngay sau khi tải script
  installDrawHook();

  // Xuất API sạch để dễ mở rộng hoặc test nhanh trong Console
  global.RESIDENT_STORIES = RESIDENT_STORIES;
  global.EventsEngine = {
    CONFIG: EVENTS_CONFIG,
    STORIES: RESIDENT_STORIES,
    getProgress: (spriteId) => getResidentProgress(spriteId),
    getActiveEnvelopes: () => [...evtData.activeEnvelopes],
    openStoryModal,
    openDiaryModal,
    /** Tiện ích test nhanh trong DevTools Console: EventsEngine.triggerNow() */
    triggerNow: (count = 1) => {
      const res = trySpawnEnvelope(count);
      refreshInspectorDiaryStrip();
      return res;
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEvents);
  } else {
    initEvents();
  }
})(window);
