/**
 * ============================================================================
 * COZY APARTMENT — STREET LIFE, COZY DIALOGUE & RENT AFFORDABILITY (resident-life.js)
 * ============================================================================
 * File mở rộng độc lập, tương thích 100% với:
 *   - building.js   (TownEngine, BUILDING_CONFIG, TOWN_STATE — vỉa hè, ghế đá, camera 2.5D)
 *   - residents.js  (RESIDENT_PROFILES, ResidentsEngine — Sổ Công Dân, thuê phòng, ngân sách)
 *   - sprites.js    (ChibiSprites — sprite 2x & sticker viền trắng 3px)
 *   - town-map.js   (TOWN_MAP_CONFIG, TownMapEngine — Quán Ăn, Phòng Gym, Giặt Sấy, Lễ Tân)
 *   - upgrades.js   (UpgradesEngine — giá thuê phòng & bảng thông tin nhà)
 *   - srs.js        (CozyBridge — xu, độ hài lòng ♥, thông báo toast)
 *
 * Bảo toàn 100% khóa localStorage cũ. Dữ liệu bổ sung lưu riêng tại: cozy_apt_resident_life_v1
 */
(function (global) {
  'use strict';

  // ==========================================================================
  // 1. CẤU HÌNH ĐỜI SỐNG PHỐ & NGÂN SÁCH THEO HẠNG (D / C / B / A)
  // ==========================================================================
  const LIFE_CONFIG = {
    storageKey: 'cozy_apt_resident_life_v1',
    walkSpeed: 1.48,             // Tốc độ đi dạo thư thả trên vỉa hè (ô/giây)
    jogSpeed: 2.38,              // Tốc độ chạy bộ tới Phòng Gym (ô/giây)
    satisfactionDrainPerSec: 1.6, // Độ hài lòng phòng giảm mỗi giây khi quá sức chi trả
    satisfactionHealPerSec: 2.4,  // Độ hài lòng hồi phục khi giá thuê hợp lý
    heartDrainIntervalSec: 14,    // Dự phòng trừ tim nếu residents.js không xử lý
    dialogueAutoCloseSec: 18,     // Tự ẩn khung thoại sau 18s không tương tác
    syncPollIntervalSec: 0.45,    // Quét cư dân mới mở khóa / dọn vào nhà mới
  };

  // Mức ngân sách tối đa/giờ tiêu chuẩn theo từng hạng cư dân (D, C, B, A)
  const RANK_BUDGET_CAPS = {
    D: { min: 145, max: 180, defaultCap: 180, label: 'Hạng D · Tiết Kiệm' },
    C: { min: 380, max: 450, defaultCap: 420, label: 'Hạng C · Trung Lưu' },
    B: { min: 450, max: 1100, defaultCap: 750, label: 'Hạng B · Khá Giả' },
    A: { min: 1150, max: 1500, defaultCap: 1300, label: 'Hạng A · Thượng Lưu' },
  };

  // Sở thích điểm đến ngoài phố của từng nhân vật (food | fitness | relax | errand)
  const CITIZEN_PREFS = {
    student:        { style: 'relax',   spots: ['bench', 'cafe', 'stroll'],       icons: ['🎵', '☕', 'zZ', '💖'] },
    cozyguy:        { style: 'food',    spots: ['cafe', 'bench', 'stroll'],       icons: ['☕', '🥐', '🎵', '💖'] },
    handyman:       { style: 'relax',   spots: ['reception', 'bench', 'stroll'],  icons: ['☕', '🎵', '💖', '✨'] },
    grandma:        { style: 'relax',   spots: ['bench', 'stroll', 'cafe'],       icons: ['💖', '🌸', '🎵', 'zZ'] },
    musician:       { style: 'relax',   spots: ['bench', 'stroll', 'cafe'],       icons: ['🎵', '💖', '☕', '🌸'] },
    milkTeaLady:    { style: 'food',    spots: ['cafe', 'stroll', 'bench'],       icons: ['🧋', '☕', '💖', '🎵'] },
    officeLady:     { style: 'food',    spots: ['cafe', 'laundry', 'bench'],      icons: ['☕', '💖', '🎵', '🫧'] },
    baker:          { style: 'food',    spots: ['cafe', 'stroll', 'bench'],       icons: ['🥐', '☕', '💖', '🎵'] },
    developer:      { style: 'fitness', spots: ['cafe', 'laundry', 'gym', 'bench'], icons: ['☕', '🎵', 'zZ', '💪'] },
    streamer:       { style: 'relax',   spots: ['cafe', 'laundry', 'bench'],      icons: ['🎵', '💖', '☕', '✨'] },
    foodCritic:     { style: 'food',    spots: ['cafe', 'stroll', 'bench'],       icons: ['🍜', '☕', '💖', '🥐'] },
    lady:           { style: 'relax',   spots: ['bench', 'cafe', 'stroll'],       icons: ['🌸', '💖', '☕', '🎵'] },
    gymCoach:       { style: 'fitness', spots: ['gym', 'stroll', 'cafe'],         icons: ['🏋️', '💪', '🏃', '💖'] },
    artist:         { style: 'relax',   spots: ['bench', 'cafe', 'stroll'],       icons: ['🎨', '🌸', '☕', '🎵'] },
    manager:        { style: 'fitness', spots: ['gym', 'cafe', 'bench'],          icons: ['☕', '🏋️', '💖', '🎵'] },
    idol:           { style: 'fitness', spots: ['gym', 'cafe', 'bench'],          icons: ['🎵', '💖', '🏋️', '🌸'] },
    vipBusinessman: { style: 'fitness', spots: ['gym', 'cafe', 'bench'],          icons: ['☕', '🏋️', '💖', '✨'] },
  };

  // Kho thoại đời thường ấm áp & hài hước cho đủ 17 cư dân
  const CITIZEN_DIALOGUES = {
    student: {
      welcome: [
        'Em chào chủ trọ ạ! Em là Bé Thảo, sinh viên năm 3. Mong phòng yên tĩnh để em cày từ vựng và săn học bổng nha!',
      ],
      daily: [
        'Hôm nay em ôn thêm được 20 từ mới, thưởng cho bản thân đi dạo công viên hít gió trời một xíu!',
        'Khu phố mình vỉa hè sạch đẹp ghê, đi bộ vừa nhẩm flashcard mà không sợ vấp cục gạch nào luôn.',
        'Mỗi lần nghe tiếng chim hót ngoài ghế đá là tự dưng nhớ bài nhanh gấp đôi á chủ trọ!',
      ],
      bench: [
        'Ghế đá công viên mát rượi luôn! Ngồi đây chợp mắt 5 phút xong về cày tiếp bài đọc hiểu.',
      ],
      cafe: [
        'Em làm một ly cacao ấm cho tỉnh táo, quán ăn khu phố mình mùi thơm nức mũi luôn á!',
      ],
      overBudget: [
        'Chủ trọ ơi phòng nâng cấp xịn quá mà ví sinh viên của em kêu cứu rồi! Giá {rent} xu/h vượt mức tối đa {max} xu/h của em mất tiêu...',
      ],
    },
    cozyguy: {
      welcome: [
        'Chào chủ nhà! Mình là Khánh Duy, thực tập sinh mới tới. Hy vọng khu phố có góc cà phê ấm để trú mưa chạy deadline!',
      ],
      daily: [
        'Thực tập lương vừa đủ sống nhưng được ở khu phố pastel dễ thương thế này là thấy giàu tinh thần rồi!',
        'Sáng nào ra vỉa hè cũng gặp hàng xóm gật đầu chào, cảm giác ấm áp như phim chữa lành vậy.',
      ],
      cafe: [
        'Một ly cà phê sữa đá ở Quán Ăn khu phố là đủ nạp 200% năng lượng làm báo cáo thực tập!',
      ],
      bench: [
        'Ngồi ghế đá nghe nhạc lo-fi ngắm cây đung đưa, quên luôn đống slide cần sửa tối nay.',
      ],
      overBudget: [
        'Ôi chủ trọ ơi, phòng đẹp lung linh nhưng {rent} xu/h thì vượt quá ngân sách {max} xu/h của thực tập sinh tụi mình rồi!',
      ],
    },
    handyman: {
      welcome: [
        'Xin chào chủ trọ! Tuấn Kiệt xin nhận chìa khóa. Đèn đóm hay vòi nước khu phố có trục trặc cứ gọi mình một tiếng nhé!',
      ],
      daily: [
        'Vừa đi một vòng kiểm tra mấy cái đèn đường cong, bóng nào cũng sáng trưng không cần vặn lại con ốc nào!',
        'Chiều đi dạo vỉa hè ngắm hàng rào bụi cây cắt tỉa tròn xoe, mát mắt thật sự.',
      ],
      bench: [
        'Làm việc cả buổi rồi, ngồi ghế đá nghỉ chân nghe một bản nhạc nhẹ là nhất!',
      ],
      reception: [
        'Ghé Quầy Lễ Tân lấy hộp tua-vít mới đặt ship, trạm giao hàng ở đây gọn gàng ghê.',
      ],
      overBudget: [
        'Chủ trọ nâng cấp phòng xịn thiệt, nhưng {rent} xu/h hơi căng so với ví tối đa {max} xu/h của mình đó nha!',
      ],
    },
    grandma: {
      welcome: [
        'Bà Tư Lan chào cháu chủ trọ nhé! Khu phố nhiều cây xanh thế này, bà ở đây đan len thích phải biết.',
      ],
      daily: [
        'Cháu thiết kế vỉa hè rộng rãi bằng phẳng, người già đi dạo buổi sáng thích lắm cháu ạ!',
        'Bà vừa đan xong chiếc khăn pastel tặng hàng xóm, phố mình ai cũng hiền lành dễ thương.',
      ],
      bench: [
        'Ngồi ghế đá công viên hứng nắng sớm, nhìn mấy đứa trẻ chạy qua chạy lại vui mắt quá chừng.',
      ],
      overBudget: [
        'Cháu ơi phòng sang quá mà lương hưu của bà chỉ lo được tối đa {max} xu/h thôi, {rent} xu/h bà hơi đuối sức rồi...',
      ],
    },
    musician: {
      welcome: [
        'Hello chủ nhà! Mình là Hoàng Nam. Phố này có nhịp điệu dịu êm quá, chắc chắn sẽ viết được khối bản acoustic hay!',
      ],
      daily: [
        'Tiếng bước chân trên vỉa hè cộng tiếng lá xào xạc tạo thành beat lo-fi tự nhiên cực cuốn luôn!',
        'Hôm nào cuối tuần cho mình mang ukulele ra góc công viên đàn tặng cả xóm nhé chủ trọ.',
      ],
      bench: [
        'Ngồi ghế đá công viên ngân nga vài nốt nhạc, cảm hứng sáng tác tuôn trào ào ào!',
      ],
      overBudget: [
        'Phòng nâng cấp chuẩn studio luôn, mỗi tội {rent} xu/h vượt quá mức {max} xu/h từ tiền đi diễn phòng trà của mình rồi!',
      ],
    },
    milkTeaLady: {
      welcome: [
        'Hế lô chủ trọ! Khả Hân tới rồi đây, tông màu kem pastel của khu phố hợp gu trà sữa của mình 100 điểm luôn!',
      ],
      daily: [
        'Đi dạo ngang hàng cây hoa đào chụp chục tấm hình đăng story, khách hỏi địa chỉ khu phố rần rần luôn á!',
        'Hôm nay chốt đơn trà sữa mỏi tay, ra ngoài hít thở không khí trong lành cái đã.',
      ],
      cafe: [
        'Ghé Quán Ăn khu phố khảo sát menu mới, đồ uống ở đây pha vừa miệng không bị ngọt gắt đâu nha!',
      ],
      overBudget: [
        'Ui chủ trọ ơi, phòng đẹp xỉu nhưng {rent} xu/h hơi vượt ngân sách {max} xu/h của mình, chắc phải bán thêm chục ly trà sữa quá!',
      ],
    },
    officeLady: {
      welcome: [
        'Chào chủ nhà! Mình là Ngọc Hân. Mong khu phố tiện nghi để đi làm về là được thư giãn ngay.',
      ],
      daily: [
        'Tan ca bước về con phố dịu mắt này là bao nhiêu căng thẳng văn phòng tan biến hết phân nửa!',
        'Hàng xóm ở đây văn minh, buổi tối yên tĩnh nên ngủ ngon hẳn ra.',
      ],
      cafe: [
        'Sáng không có ly cà phê ở Quán Ăn khu phố là không thể mở nổi file Excel luôn á chủ trọ!',
      ],
      laundry: [
        'Có Tiệm Giặt Sấy ngay góc phố đúng là cứu tinh cho hội công sở bận rộn tụi mình!',
      ],
      overBudget: [
        'Phòng nâng cấp rất ưng mắt nhưng {rent} xu/h đang cao hơn hạn mức {max} xu/h tháng này của mình rồi chủ nhà ơi.',
      ],
    },
    baker: {
      welcome: [
        'Xin chào chủ trọ! Gia Bảo đây, mới chuyển đồ làm bánh qua. Hôm nào mẻ croissant ra lò mình mời chủ trọ thử đầu tiên nhé!',
      ],
      daily: [
        'Đi dạo ngoài phố mà cứ nghĩ tối nay nên nướng bánh bơ tỏi hay bánh tart trứng cho cả xóm thơm lây.',
        'Ánh nắng chiều phủ lên mái ngói đỏ khu phố nhìn ngon mắt y như vỏ bánh nướng vàng ươm vậy!',
      ],
      cafe: [
        'Ghé Quán Ăn nếm thử món mới lấy ý tưởng công thức, bếp ở đây nêm nếm tinh tế phết!',
      ],
      overBudget: [
        'Chủ trọ ơi phòng đẹp quá trời nhưng giá {rent} xu/h vượt ngân sách {max} xu/h của tiệm bánh nhỏ mình rồi!',
      ],
    },
    developer: {
      welcome: [
        'Chào chủ nhà! Quốc Minh — kỹ sư phần mềm. Chỉ cần không gian yên tĩnh, Wi-Fi mượt và góc cà phê gần nhà là code xuyên đêm!',
      ],
      daily: [
        'Vừa fix xong một bug khó nhằn, ra vỉa hè đi bộ 10 phút cho mắt nghỉ ngơi kẻo hoa mắt.',
        'Khu phố quy hoạch đường bàn cờ thẳng tắp, nhìn đã mắt như code sạch không có warning vậy!',
      ],
      cafe: [
        'Đổi gió ra Quán Ăn gọi ly espresso, cà phê đậm vị giúp mình gõ bàn phím nhanh hẳn.',
      ],
      laundry: [
        'Bỏ đồ vào Tiệm Giặt Sấy tự động xong đi dạo một vòng, tối ưu hóa thời gian chuẩn dân công nghệ!',
      ],
      overBudget: [
        'Phòng nâng cấp mượt mà lắm nhưng {rent} xu/h đang tràn bộ nhớ ngân sách {max} xu/h của mình rồi chủ nhà ơi!',
      ],
    },
    streamer: {
      welcome: [
        'Hi cả nhà và chủ trọ! Linh Chi vừa dọn tới, góc phòng pastel ở đây lên sóng livestream đảm bảo view tăng vù vù!',
      ],
      daily: [
        'Mấy bạn viewer cứ khen khu phố bên ngoài cửa sổ nhà mình nhìn cứ như thị trấn hoạt hình vậy á!',
        'Tối nay live xong mình lại ra ghế đá hóng gió khuya, đèn đường vàng ấm chill xỉu.',
      ],
      cafe: [
        'Ghé Quán Ăn mua ít đồ ăn vặt mang về, ăn no mới có sức trò chuyện với fan 3 tiếng liền!',
      ],
      overBudget: [
        'Trời ơi phòng lên đồ xinh xỉu nhưng {rent} xu/h hơi quá mức {max} xu/h của mình rồi, chủ trọ thương tình nhé!',
      ],
    },
    foodCritic: {
      welcome: [
        'Chào chủ trọ! Chú Hải — nhà phê bình ẩm thực. Nghe đồn khu phố này không chỉ đẹp mà đồ ăn cũng rất có gu!',
      ],
      daily: [
        'Một khu phố đáng sống phải có vỉa hè thoáng để đi bộ tiêu cơm sau bữa tối. Ở đây chú chấm 9.5/10!',
        'Không khí trong lành thế này khiến vị giác cũng nhạy bén hơn hẳn.',
      ],
      cafe: [
        'Hương cà phê rang và món nóng ở Quán Ăn khu phố rất tròn vị, xứng đáng lên bài review 5 sao!',
      ],
      overBudget: [
        'Phòng ốc tiện nghi đáng khen lắm, nhưng {rent} xu/h vượt ngân sách {max} xu/h chú dự trù rồi cháu ơi.',
      ],
    },
    lady: {
      welcome: [
        'Chào chủ nhà tinh tế! Mình là Thảo Nhi. Hàng hoa anh đào và bồn hoa vỉa hè ở đây khiến mình xiêu lòng ngay từ cái nhìn đầu tiên!',
      ],
      daily: [
        'Mỗi sáng đi ngang bồn hoa trước phố là mình lại nảy ra thêm ý tưởng cắm hoa mới.',
        'Màu sắc ở Cozy Town dịu dàng thật đấy, đi dạo cả tiếng đồng hồ vẫn thấy thư thái.',
      ],
      bench: [
        'Ngồi ghế đá dưới bóng cây, hít hà hương hoa nhẹ nhàng — đúng chuẩn chiều trà thanh lịch!',
      ],
      overBudget: [
        'Căn phòng được chăm chút rất đẹp, tiếc là mức {rent} xu/h đang cao hơn ngân sách {max} xu/h của mình một chút.',
      ],
    },
    gymCoach: {
      welcome: [
        'Chào chủ trọ! Minh Quân — HLV thể hình báo danh. Phố rộng thoáng thế này chạy bộ buổi sáng cực đã luôn!',
      ],
      daily: [
        'Nhớ uống đủ nước và giãn cơ sau mỗi phiên học từ vựng nhé chủ trọ, khỏe người học mới vào!',
        'Vỉa hè thẳng tắp chạy 5km quanh khu phố không biết chán luôn!',
      ],
      gym: [
        'Phòng Gym khu phố đầy đủ máy tập lại thoáng sáng, tập xong một hiệp thấy người nhẹ tênh!',
      ],
      overBudget: [
        'Phòng nâng cấp xịn đấy chủ trọ, nhưng {rent} xu/h đang vượt ngân sách tối đa {max} xu/h của mình rồi!',
      ],
    },
    artist: {
      welcome: [
        'Chào chủ nhà! Mình là Hà My. Ánh sáng hoàng hôn và mái ngói đỏ ở đây là bảng màu trong mơ của dân hội họa đó!',
      ],
      daily: [
        'Vừa ký họa nhanh góc ngã tư có cột đèn cong, lát về tô màu nước chắc chắn đẹp lung linh!',
        'Mọi người trong phố đi lại thong thả dễ thương ghê, nhìn ai cũng muốn vẽ thành nhân vật chibi.',
      ],
      bench: [
        'Ngồi ghế đá công viên phác thảo mấy tán hoa anh đào rơi, bình yên đến lạ.',
      ],
      overBudget: [
        'Phòng đẹp như triển lãm luôn nhưng {rent} xu/h đang vượt hạn mức {max} xu/h của mình rồi chủ nhà ơi!',
      ],
    },
    manager: {
      welcome: [
        'Chào chủ trọ! Chú Thành rất ấn tượng với cách quy hoạch gọn gàng của thị trấn này. Hợp tác lâu dài nhé!',
      ],
      daily: [
        'Dòng tiền và tiện ích khu phố vận hành rất bài bản, chủ trọ có tố chất quản lý xuất sắc đấy!',
        'Đi bộ đều đặn mỗi ngày giúp đầu óc minh mẫn hơn hẳn cho các cuộc họp quan trọng.',
      ],
      gym: [
        'Có Phòng Gym ngay trong khu phố giúp chú duy trì lịch tập đều đặn không bỏ buổi nào.',
      ],
      overBudget: [
        'Chất lượng phòng rất tốt, tuy nhiên {rent} xu/h đã vượt trần ngân sách {max} xu/h chú đặt ra cho kỳ này.',
      ],
    },
    idol: {
      welcome: [
        'Xin chào chủ trọ dễ thương! Yến Vy đây~ Khu phố yên bình lại kín đáo thế này rất hợp để mình nghỉ ngơi sau lịch diễn!',
      ],
      daily: [
        'Đeo kính đi dạo vỉa hè hít thở gió mát mà không sợ kẹt xe, thích ơi là thích!',
        'Hàng xóm ở đây thân thiện mà vẫn tôn trọng sự riêng tư, chấm trọn 100 điểm luôn!',
      ],
      gym: [
        'Ghé Phòng Gym tập Yoga giữ dáng và luyện hơi trước đêm nhạc cuối tuần, phòng tập cực sạch sẽ!',
      ],
      overBudget: [
        'Phòng lộng lẫy quá trời nhưng {rent} xu/h đang vượt mức {max} xu/h quản lý duyệt cho tháng này rồi nè!',
      ],
    },
    vipBusinessman: {
      welcome: [
        'Chào chủ đầu tư tài ba! Đức Anh đây. Tôi rất sẵn lòng chi trả xứng đáng cho một khu phố đẳng cấp và đầy đủ tiện nghi!',
      ],
      daily: [
        'Nhìn khu phố ngày càng sầm uất và có nhiều cư dân hạng cao, tôi tin giá trị bất động sản ở đây sẽ còn tăng mạnh!',
        'Chủ trọ vừa học giỏi tiếng Anh vừa quản lý thị trấn khéo léo, quá ấn tượng.',
      ],
      gym: [
        'Buổi sáng rèn thể lực ở Phòng Gym, sau đó qua Quán Ăn làm ly cà phê — chuẩn phong cách sống thượng lưu!',
      ],
      overBudget: [
        'Nội thất rất ấn tượng, nhưng {rent} xu/h hiện vẫn hơi nhỉnh hơn mức trần {max} xu/h tôi dự chi cho căn này.',
      ],
    },
  };

  // ==========================================================================
  // 2. LƯU TRỮ DỮ LIỆU ĐỘC LẬP (cozy_apt_resident_life_v1)
  // ==========================================================================
  function loadLifeStorage() {
    const def = {
      satisfaction: {}, // { [lotId]: 0..100 }
      localWaivers: {}, // { [lotId]: { tenantId, capPerHour, rawRentAtWaiver } }
      welcomedIds: null, // null = lần đầu chạy, sẽ seed sẵn danh sách đang mở khóa
    };
    try {
      const raw = localStorage.getItem(LIFE_CONFIG.storageKey);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        satisfaction: p.satisfaction && typeof p.satisfaction === 'object' ? p.satisfaction : {},
        localWaivers: p.localWaivers && typeof p.localWaivers === 'object' ? p.localWaivers : {},
        welcomedIds: Array.isArray(p.welcomedIds) ? p.welcomedIds : null,
      };
    } catch {
      return def;
    }
  }

  let lifeData = loadLifeStorage();
  let saveTimer = 0;

  function saveLifeStorage() {
    try {
      localStorage.setItem(LIFE_CONFIG.storageKey, JSON.stringify(lifeData));
    } catch {
      /* Bỏ qua nếu bộ nhớ đầy */
    }
  }

  // ==========================================================================
  // 3. CẦU NỐI AN TOÀN VỚI BUILDING.JS, RESIDENTS.JS, TOWN-MAP.JS & UPGRADES.JS
  // ==========================================================================
  function getProfiles() {
    if (Array.isArray(global.RESIDENT_PROFILES) && global.RESIDENT_PROFILES.length) {
      return global.RESIDENT_PROFILES;
    }
    return [];
  }

  function getProfile(spriteId) {
    if (global.ResidentsEngine?.getProfile) {
      const p = global.ResidentsEngine.getProfile(spriteId);
      if (p) return p;
    }
    return getProfiles().find((p) => p.spriteId === spriteId) || null;
  }

  function getLots() {
    return global.BUILDING_CONFIG?.lotTemplates || [];
  }

  function getTownLevel() {
    return global.TOWN_STATE?.level || global.BuildingEngine?.getTownState?.()?.level || 1;
  }

  function isLotBuilt(lot) {
    if (!lot) return false;
    if (global.TownEngine?.isLotBuilt) return global.TownEngine.isLotBuilt(lot);
    if (global.BuildingEngine?.isLotBuilt) return global.BuildingEngine.isLotBuilt(lot);
    return lot.unlockLevel <= getTownLevel();
  }

  function getBuiltLots() {
    return getLots().filter(isLotBuilt);
  }

  function isoToWorld(gx, gy) {
    if (global.TownEngine?.isoToWorld) return global.TownEngine.isoToWorld(gx, gy);
    if (global.BuildingEngine?.isoToWorld) return global.BuildingEngine.isoToWorld(gx, gy);
    return { x: (gx - gy) * 46, y: (gx + gy) * 23 };
  }

  function getHouseTenantId(lotId) {
    if (global.ResidentsEngine?.getHouseTenant) {
      return global.ResidentsEngine.getHouseTenant(lotId);
    }
    const lot = getLots().find((l) => l.id === lotId);
    return lot?.defaultTenant || null;
  }

  function findTenantLot(spriteId) {
    for (const lot of getBuiltLots()) {
      if (getHouseTenantId(lot.id) === spriteId) return lot;
    }
    return null;
  }

  function getUnlockedCitizenIds() {
    const profiles = getProfiles().filter((p) => p.spriteId !== 'landlord' && p.hireable !== false);
    const unlocked = new Set();

    if (global.ResidentsEngine?.isCitizenUnlocked) {
      for (const p of profiles) {
        if (global.ResidentsEngine.isCitizenUnlocked(p.spriteId)) {
          unlocked.add(p.spriteId);
        }
      }
    }

    // Luôn bao gồm các cư dân đang thuê trong các căn nhà đã xây
    for (const lot of getBuiltLots()) {
      const tid = getHouseTenantId(lot.id);
      if (tid && tid !== 'landlord') unlocked.add(tid);
    }

    // Dự phòng nếu residents.js chưa tải
    if (unlocked.size === 0) {
      ['student', 'cozyguy', 'handyman'].forEach((id) => unlocked.add(id));
    }

    return Array.from(unlocked);
  }

  function isFacilityUnlocked(facId) {
    if (global.TOWN_MAP_CONFIG?.facilities && global.TownMapEngine?.isFacilityUnlocked) {
      const fac = global.TOWN_MAP_CONFIG.facilities.find((f) => f.id === facId);
      if (fac) return Boolean(global.TownMapEngine.isFacilityUnlocked(fac));
    }
    const fallbackLevels = { reception: 1, laundry: 2, cafe: 3, gym: 5 };
    return getTownLevel() >= (fallbackLevels[facId] || 1);
  }

  function getFacilityEntrance(facId) {
    const facs = global.TOWN_MAP_CONFIG?.facilities || [];
    const f = facs.find((item) => item.id === facId);
    if (f) {
      const gx = f.walkwaySide === 'east' ? f.gx + f.w + 0.58 : f.gx - 0.58;
      const gy = f.gy + f.d * 0.55;
      return { gx, gy, label: f.name || facId };
    }
    const fallback = {
      reception: { gx: 13.08, gy: 2.15, label: 'Quầy Lễ Tân & Quán ăn bình dân' },
      laundry:   { gx: 13.08, gy: 14.3, label: 'Tiệm Giặt Sấy Tự Động' },
      cafe:      { gx: 15.52, gy: 2.15, label: 'Quán Ăn & Cà Phê' },
      gym:       { gx: 15.52, gy: 14.3, label: 'Phòng Tập Gym & Yoga' },
    };
    return fallback[facId] || { gx: 13.08, gy: 6.76, label: 'Quảng trường phố' };
  }

  // ==========================================================================
  // 4. CƠ CHẾ "GIÁ THUÊ VƯỢT QUÁ KHẢ NĂNG CHI TRẢ" & MỨC NGÂN SÁCH THEO HẠNG
  // ==========================================================================
  function getMaxBudgetForProfile(profile) {
    if (!profile) return 180;
    if (Number.isFinite(profile.maxBudgetPerHour) && profile.maxBudgetPerHour > 0) {
      return profile.maxBudgetPerHour;
    }
    const rankInfo = RANK_BUDGET_CAPS[profile.rank] || RANK_BUDGET_CAPS.D;
    return rankInfo.defaultCap;
  }

  function getRawRoomRent(lotId) {
    if (global.UpgradesEngine?.getHouseRentPerHour) {
      const r = Number(global.UpgradesEngine.getHouseRentPerHour(lotId));
      if (Number.isFinite(r) && r > 0) return r;
    }
    if (global.ResidentsEngine?.getBudgetStatus) {
      const st = global.ResidentsEngine.getBudgetStatus(lotId);
      if (st && Number.isFinite(st.rawRent) && st.rawRent > 0) return st.rawRent;
    }
    // Dự phòng tính theo nội thất trong UpgradesEngine
    const furn = global.UpgradesEngine?.getState?.()?.houses?.[lotId]?.furniture;
    if (furn && typeof furn === 'object') {
      const sum = Object.values(furn).reduce((acc, v) => acc + (Number(v) || 0), 0);
      const boost = global.TownMapEngine?.getTotalRentBoostPct?.() || 0;
      return Math.round((40 + sum * 20) * (1 + boost / 100));
    }
    return 120;
  }

  function getRoomAffordability(lotId) {
    const tenantId = getHouseTenantId(lotId);
    const profile = tenantId ? getProfile(tenantId) : null;
    const rawRent = getRawRoomRent(lotId);

    if (!profile) {
      return {
        lotId,
        hasTenant: false,
        profile: null,
        rawRent,
        effectiveRent: 0,
        maxBudget: 0,
        overBudget: false,
        waiverActive: false,
        satisfaction: 100,
      };
    }

    const maxBudget = getMaxBudgetForProfile(profile);
    const resStatus = global.ResidentsEngine?.getBudgetStatus?.(lotId);
    const localWaiver = lifeData.localWaivers[lotId];
    const localWaiverValid = Boolean(
      localWaiver &&
      localWaiver.tenantId === tenantId &&
      rawRent <= localWaiver.rawRentAtWaiver
    );
    const waiverActive = Boolean(resStatus?.waiverActive || localWaiverValid);
    const effectiveRent = waiverActive ? Math.min(rawRent, maxBudget) : rawRent;
    const overBudget = effectiveRent > maxBudget;

    if (!Number.isFinite(lifeData.satisfaction[lotId])) {
      lifeData.satisfaction[lotId] = 100;
    }

    return {
      lotId,
      hasTenant: true,
      profile,
      rawRent,
      effectiveRent,
      maxBudget,
      overBudget,
      waiverActive,
      excess: Math.max(0, effectiveRent - maxBudget),
      satisfaction: Math.round(lifeData.satisfaction[lotId]),
      handledByResidentsJs: Boolean(resStatus?.overBudget),
    };
  }

  function applyFeeWaiver(lotId) {
    const info = getRoomAffordability(lotId);
    if (!info.hasTenant || !info.profile) return false;

    // Gọi API chính thức của residents.js nếu có
    let handled = false;
    if (global.ResidentsEngine?.waiveExtraFees) {
      handled = Boolean(global.ResidentsEngine.waiveExtraFees(lotId));
    }

    // Lưu đồng bộ ở resident-life.js để đảm bảo ổn định ngay cả khi giá thuê đổi
    lifeData.localWaivers[lotId] = {
      tenantId: info.profile.spriteId,
      capPerHour: info.maxBudget,
      rawRentAtWaiver: info.rawRent,
      at: Date.now(),
    };
    lifeData.satisfaction[lotId] = Math.min(100, (lifeData.satisfaction[lotId] || 75) + 25);
    saveLifeStorage();

    if (!handled) {
      const cur = global.CozyBridge?.getState?.();
      if (cur) global.CozyBridge.updateState({ hearts: cur.hearts + 2 });
      global.CozyBridge?.toast(
        `Đã giảm phụ phí giữ ${info.profile.name} ở mức ${info.maxBudget} xu/h (+2♥)!`,
        'sage'
      );
    }

    // Trượt lên khung thoại cảm ơn cực ấm áp từ cư dân
    showCozyDialogue(info.profile.spriteId, {
      mode: 'waived',
      customText: `Cảm ơn chủ trọ tốt bụng đã giảm phụ phí giữ mức ${info.maxBudget.toLocaleString('vi-VN')} xu/h cho mình nhé! Mình hứa sẽ giữ phòng thật sạch đẹp! 💖🏡`,
      tag: '💖 Cảm kích chủ trọ',
    });

    refreshRoomBudgetPanels();
    return true;
  }

  function applyPoliteEviction(lotId) {
    const info = getRoomAffordability(lotId);
    if (!info.hasTenant || !info.profile) return false;
    const oldProfile = info.profile;
    const lot = getLots().find((l) => l.id === lotId);
    const lotCode = lot?.code || lotId;

    delete lifeData.localWaivers[lotId];
    lifeData.satisfaction[lotId] = 100;
    saveLifeStorage();

    if (global.ResidentsEngine?.evictResidentPolitely) {
      global.ResidentsEngine.evictResidentPolitely(lotId);
    } else {
      global.CozyBridge?.toast(
        `Đã mời ${oldProfile.name} trả phòng ${lotCode} lịch sự để đón khách hạng B/A!`,
        ''
      );
    }

    showCozyDialogue(oldProfile.spriteId, {
      mode: 'farewell',
      customText: `Cảm ơn chủ trọ đã thanh lý hợp đồng ${lotCode} thật nhẹ nhàng. Mình vẫn sẽ hay ghé dạo công viên phố mình chơi, chúc phòng sớm đón khách hạng B, A nhé! 💐`,
      tag: '💐 Chia tay lịch sự',
    });

    refreshRoomBudgetPanels();
    return true;
  }

  // ==========================================================================
  // 5. BỘ CACHE SPRITE AN TOÀN (KHÔNG BỊ RESIDENTS.JS LÀM TRỐNG KHI VẼ 2.5D)
  // ==========================================================================
  const spriteCache = new Map();

  function getCachedSprite(charId, frame = 'idle', sticker = false) {
    const key = `${charId}|${frame}|${sticker ? '1' : '0'}`;
    if (spriteCache.has(key)) return spriteCache.get(key);
    return null;
  }

  function warmSpritesOutsideRender(charIds) {
    if (!global.ChibiSprites || typeof global.ChibiSprites.getSprite !== 'function') return;
    const frames = ['idle', 'idle2', 'walk1', 'walk2', 'sit'];
    for (const id of charIds) {
      for (const fr of frames) {
        const key = `${id}|${fr}|0`;
        if (!spriteCache.has(key)) {
          try {
            const sp = global.ChibiSprites.getSprite(id, fr, { sticker: false });
            if (sp && sp.width >= 32) spriteCache.set(key, sp);
          } catch { /* ignore */ }
        }
      }
      const stKey = `${id}|idle|1`;
      if (!spriteCache.has(stKey)) {
        try {
          const sp = global.ChibiSprites.getSprite(id, 'idle', { sticker: true });
          if (sp && sp.width >= 32) spriteCache.set(stKey, sp);
        } catch { /* ignore */ }
      }
    }
  }

  // ==========================================================================
  // 6. HỆ THỐNG ĐƯỜNG VỈA HÈ, GHẾ ĐÁ CÔNG VIÊN & AI ĐI DẠO NGOÀI PHỐ
  // ==========================================================================
  // Tọa độ trục vỉa hè chuẩn khớp 100% với BUILDING_CONFIG.roads trong building.js
  const LANE = {
    northY: 6.76,  // Vỉa hè Bắc (6.32 .. 7.20)
    southY: 9.44,  // Vỉa hè Nam (9.00 .. 9.88)
    westX:  13.08, // Vỉa hè Tây ngã tư (12.68 .. 13.50)
    eastX:  15.52, // Vỉa hè Đông ngã tư (15.10 .. 15.92)
  };

  // 4 nút giao vạch qua đường (crosswalks) giúp cư dân sang đường cực tự nhiên
  const JUNCTIONS = [
    { id: 'NW', gx: LANE.westX, gy: LANE.northY },
    { id: 'NE', gx: LANE.eastX, gy: LANE.northY },
    { id: 'SW', gx: LANE.westX, gy: LANE.southY },
    { id: 'SE', gx: LANE.eastX, gy: LANE.southY },
  ];

  // Lấy danh sách ghế đá công viên trên vỉa hè từ building.js
  function getParkBenches() {
    const raw = global.BUILDING_CONFIG?.benches || [
      { gx: 4.85, gy: 9.52, dir: 'h' },
      { gx: 8.65, gy: 9.52, dir: 'h' },
      { gx: 15.62, gy: 4.5, dir: 'v' },
      { gx: 12.98, gy: 12.1, dir: 'v' },
    ];
    // Giữ các ghế đá nằm sát trục vỉa hè đi bộ (loại ghế kẹt sau vườn nếu không có lối đi)
    return raw
      .map((b, idx) => ({ ...b, idx }))
      .filter((b) => b.gy > 2.2);
  }

  // Gắn bất kỳ điểm (gx, gy) vào điểm chiếu gần nhất trên hệ thống vỉa hè
  function snapToSidewalk(gx, gy) {
    const candidates = [
      { lane: 'N', gx: clamp(gx, 0.85, 20.6), gy: LANE.northY },
      { lane: 'S', gx: clamp(gx, 0.85, 20.6), gy: LANE.southY },
      { lane: 'W', gx: LANE.westX, gy: clamp(gy, 1.35, 15.2) },
      { lane: 'E', gx: LANE.eastX, gy: clamp(gy, 1.35, 15.2) },
    ];
    let best = candidates[0];
    let bestD = Infinity;
    for (const c of candidates) {
      const d = Math.hypot(c.gx - gx, c.gy - gy);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  // Tìm đường ngắn nhất theo trục vỉa hè & vạch sang đường (không đi xuyên qua nhà)
  function buildSidewalkRoute(fromGx, fromGy, toGx, toGy) {
    const startSnap = snapToSidewalk(fromGx, fromGy);
    const endSnap = snapToSidewalk(toGx, toGy);
    const pts = [];

    const pushIfFar = (gx, gy) => {
      const prev = pts.length ? pts[pts.length - 1] : { gx: fromGx, gy: fromGy };
      if (Math.hypot(gx - prev.gx, gy - prev.gy) > 0.12) {
        pts.push({ gx, gy });
      }
    };

    pushIfFar(startSnap.gx, startSnap.gy);

    // Nếu cùng 1 tuyến vỉa hè và không băng qua ngã tư bị đứt, đi thẳng luôn
    if (startSnap.lane === endSnap.lane) {
      pushIfFar(endSnap.gx, endSnap.gy);
      pushIfFar(toGx, toGy);
      return pts;
    }

    // Xây đồ thị nhỏ: START -> JUNCTIONS -> END
    const nodes = [
      { id: 'START', gx: startSnap.gx, gy: startSnap.gy, lane: startSnap.lane },
      ...JUNCTIONS.map((j) => ({ ...j })),
      { id: 'END', gx: endSnap.gx, gy: endSnap.gy, lane: endSnap.lane },
    ];

    const edges = new Map();
    nodes.forEach((n) => edges.set(n.id, []));

    const addEdge = (a, b) => {
      const d = Math.hypot(a.gx - b.gx, a.gy - b.gy);
      edges.get(a.id).push({ to: b.id, w: d });
      edges.get(b.id).push({ to: a.id, w: d });
    };

    // Nối 4 nút ngã tư thành hình vuông vạch qua đường
    addEdge(nodes[1], nodes[2]); // NW - NE
    addEdge(nodes[3], nodes[4]); // SW - SE
    addEdge(nodes[1], nodes[3]); // NW - SW
    addEdge(nodes[2], nodes[4]); // NE - SE

    // Nối START và END vào các nút cùng tuyến vỉa hè
    const connectToLaneJunctions = (node) => {
      if (node.lane === 'N') { addEdge(node, nodes[1]); addEdge(node, nodes[2]); }
      else if (node.lane === 'S') { addEdge(node, nodes[3]); addEdge(node, nodes[4]); }
      else if (node.lane === 'W') { addEdge(node, nodes[1]); addEdge(node, nodes[3]); }
      else if (node.lane === 'E') { addEdge(node, nodes[2]); addEdge(node, nodes[4]); }
    };
    connectToLaneJunctions(nodes[0]);
    connectToLaneJunctions(nodes[5]);

    // Dijkstra siêu gọn trên 6 đỉnh
    const dist = new Map(nodes.map((n) => [n.id, Infinity]));
    const prev = new Map();
    const visited = new Set();
    dist.set('START', 0);

    while (visited.size < nodes.length) {
      let curId = null;
      let curD = Infinity;
      for (const n of nodes) {
        if (!visited.has(n.id) && dist.get(n.id) < curD) {
          curD = dist.get(n.id);
          curId = n.id;
        }
      }
      if (!curId || curId === 'END') break;
      visited.add(curId);
      for (const e of edges.get(curId)) {
        const nd = curD + e.w;
        if (nd < dist.get(e.to)) {
          dist.set(e.to, nd);
          prev.set(e.to, curId);
        }
      }
    }

    const pathIds = [];
    let walkId = 'END';
    while (walkId && walkId !== 'START') {
      pathIds.unshift(walkId);
      walkId = prev.get(walkId);
    }
    const byId = new Map(nodes.map((n) => [n.id, n]));
    for (const id of pathIds) {
      const n = byId.get(id);
      if (n) pushIfFar(n.gx, n.gy);
    }
    pushIfFar(toGx, toGy);
    return pts;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // Danh sách các cư dân đang dạo phố: Map<spriteId, StreetActor>
  const streetActors = new Map();
  const benchOccupants = new Map(); // Map<benchIdx, spriteId>

  function releaseBench(spriteId) {
    for (const [idx, occ] of benchOccupants.entries()) {
      if (occ === spriteId) benchOccupants.delete(idx);
    }
  }

  function pickStreetDestination(actor) {
    releaseBench(actor.spriteId);
    const pref = CITIZEN_PREFS[actor.spriteId] || {
      style: 'relax',
      spots: ['bench', 'cafe', 'stroll'],
      icons: ['🎵', '☕', '💖', 'zZ'],
    };

    // Nếu cư dân đang ở phòng bị quá sức chi trả -> hay đi đi lại lại gần cửa nhà lo lắng
    const homeLot = findTenantLot(actor.spriteId);
    if (homeLot) {
      const aff = getRoomAffordability(homeLot.id);
      if (aff.overBudget && Math.random() < 0.65) {
        const doorX = clamp(homeLot.gx + homeLot.w * 0.5 + (Math.random() - 0.5) * 1.6, 1.0, 20.0);
        const doorY = homeLot.doorSide === 'north' ? LANE.southY : LANE.northY;
        return {
          kind: 'home_worry',
          gx: doorX,
          gy: doorY,
          pose: 'idle',
          jogging: false,
          icon: '💸',
          placeLabel: `Trước cửa ${homeLot.code}`,
          staySec: 5.5 + Math.random() * 4.0,
        };
      }
    }

    // Chọn điểm đến theo tính cách + công trình công cộng đã mở
    const weighted = [];
    for (const s of pref.spots) {
      if (s === 'cafe') {
        if (isFacilityUnlocked('cafe')) {
          weighted.push('cafe', 'cafe');
        } else if (isFacilityUnlocked('reception')) {
          weighted.push('reception');
        }
      } else if (s === 'gym') {
        if (isFacilityUnlocked('gym')) {
          weighted.push('gym', 'gym');
        } else {
          weighted.push('jog_stroll', 'jog_stroll');
        }
      } else if (s === 'laundry') {
        if (isFacilityUnlocked('laundry')) weighted.push('laundry');
      } else if (s === 'bench') {
        weighted.push('bench', 'bench');
      } else if (s === 'reception') {
        if (isFacilityUnlocked('reception')) weighted.push('reception');
      } else {
        weighted.push('stroll');
      }
    }
    weighted.push('stroll');

    const pick = weighted[Math.floor(Math.random() * weighted.length)] || 'stroll';

    // 1. Ghế đá Công Viên (ngồi thư giãn)
    if (pick === 'bench') {
      const benches = getParkBenches().filter((b) => !benchOccupants.has(b.idx));
      if (benches.length > 0) {
        const b = benches[Math.floor(Math.random() * benches.length)];
        benchOccupants.set(b.idx, actor.spriteId);
        const chillIcons = ['🎵', 'zZ', '💖', '☕'];
        return {
          kind: 'bench',
          benchIdx: b.idx,
          gx: b.gx,
          gy: b.gy,
          pose: 'sit',
          jogging: false,
          icon: chillIcons[Math.floor(Math.random() * chillIcons.length)],
          placeLabel: 'Đang ngồi ghế đá Công Viên',
          staySec: 8.5 + Math.random() * 6.5,
        };
      }
    }

    // 2. Quán Ăn & Cà Phê
    if (pick === 'cafe') {
      const pt = getFacilityEntrance('cafe');
      const jitterY = (Math.random() - 0.5) * 0.9;
      const foodIcons = ['☕', '🥐', '🍜', '💖'];
      return {
        kind: 'cafe',
        gx: pt.gx,
        gy: clamp(pt.gy + jitterY, 1.4, 5.8),
        pose: 'idle',
        jogging: false,
        icon: foodIcons[Math.floor(Math.random() * foodIcons.length)],
        placeLabel: 'Đang ghé Quán Ăn & Cà Phê',
        staySec: 7.5 + Math.random() * 5.5,
      };
    }

    // 3. Phòng Tập Gym & Yoga
    if (pick === 'gym') {
      const pt = getFacilityEntrance('gym');
      const jitterY = (Math.random() - 0.5) * 0.9;
      return {
        kind: 'gym',
        gx: pt.gx,
        gy: clamp(pt.gy + jitterY, 10.6, 15.2),
        pose: 'idle',
        jogging: true,
        icon: Math.random() < 0.6 ? '🏋️' : '💪',
        placeLabel: 'Đang tập ở Phòng Gym & Yoga',
        staySec: 7.5 + Math.random() * 5.0,
      };
    }

    // 4. Tiệm Giặt Sấy Tự Động
    if (pick === 'laundry') {
      const pt = getFacilityEntrance('laundry');
      return {
        kind: 'laundry',
        gx: pt.gx,
        gy: clamp(pt.gy + (Math.random() - 0.5) * 0.8, 10.6, 15.2),
        pose: 'idle',
        jogging: false,
        icon: '🫧',
        placeLabel: 'Đang ghé Tiệm Giặt Sấy',
        staySec: 6.5 + Math.random() * 4.5,
      };
    }

    // 5. Quầy Lễ Tân & Quán ăn bình dân
    if (pick === 'reception') {
      const pt = getFacilityEntrance('reception');
      return {
        kind: 'reception',
        gx: pt.gx,
        gy: clamp(pt.gy + (Math.random() - 0.5) * 0.8, 1.4, 5.8),
        pose: 'idle',
        jogging: false,
        icon: pref.style === 'food' ? '☕' : '📦',
        placeLabel: pref.style === 'food' ? 'Đang ghé Quán ăn bình dân' : 'Đang ghé Quầy Lễ Tân',
        staySec: 6.5 + Math.random() * 4.5,
      };
    }

    // 6. Chạy bộ / Đi dạo thư thả dọc vỉa hè
    const isJog = pick === 'jog_stroll';
    const lanePick = Math.random();
    let gx, gy;
    if (lanePick < 0.44) {
      gx = 1.2 + Math.random() * 18.6;
      gy = LANE.northY + (Math.random() - 0.5) * 0.16;
    } else if (lanePick < 0.84) {
      gx = 1.2 + Math.random() * 18.6;
      gy = LANE.southY + (Math.random() - 0.5) * 0.16;
    } else if (lanePick < 0.92) {
      gx = LANE.westX + (Math.random() - 0.5) * 0.12;
      gy = 2.0 + Math.random() * 12.2;
    } else {
      gx = LANE.eastX + (Math.random() - 0.5) * 0.12;
      gy = 2.0 + Math.random() * 12.2;
    }

    const icons = isJog ? ['🏃', '💪', '🎵'] : (pref.icons || ['🎵', '☕', '💖', 'zZ']);
    return {
      kind: isJog ? 'jog' : 'stroll',
      gx,
      gy,
      pose: 'idle',
      jogging: isJog,
      icon: icons[Math.floor(Math.random() * icons.length)],
      placeLabel: isJog ? 'Đang chạy bộ dọc vỉa hè' : 'Đang đi dạo phố',
      staySec: isJog ? (2.5 + Math.random() * 2.0) : (4.5 + Math.random() * 4.5),
    };
  }

  function spawnStreetActor(spriteId, index = 0) {
    const homeLot = findTenantLot(spriteId);
    let startGx, startGy;
    if (homeLot) {
      startGx = clamp(homeLot.gx + homeLot.w * 0.5, 1.0, 20.0);
      startGy = homeLot.doorSide === 'north' ? LANE.southY : LANE.northY;
    } else {
      const spreadX = 2.2 + ((index * 3.1) % 16.5);
      startGx = spreadX;
      startGy = index % 2 === 0 ? LANE.northY : LANE.southY;
    }

    const wp = isoToWorld(startGx, startGy);
    const actor = {
      spriteId,
      gx: startGx,
      gy: startGy,
      x: wp.x,
      y: wp.y,
      facingLeft: index % 2 === 1,
      pose: 'idle',
      jogging: false,
      icon: '🎵',
      placeKind: 'stroll',
      placeLabel: 'Đang đi dạo phố',
      waypoints: [],
      pendingGoal: null,
      stayTimer: 0.6 + Math.random() * 2.2,
      talkPauseTimer: 0,
      bounceTimer: 0,
      bubbleCycle: Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
    };

    const goal = pickStreetDestination(actor);
    actor.pendingGoal = goal;
    actor.jogging = Boolean(goal.jogging);
    actor.waypoints = buildSidewalkRoute(actor.gx, actor.gy, goal.gx, goal.gy);
    streetActors.set(spriteId, actor);
    return actor;
  }

  // Theo dõi cư dân mới mở khóa / mới chuyển vào nhà để trượt khung thoại chào mừng
  let prevTenantByLot = new Map();
  let hasInitialSynced = false;

  function syncUnlockedCitizensAndWelcome() {
    const unlockedIds = getUnlockedCitizenIds();
    warmSpritesOutsideRender(unlockedIds);

    // Lần đầu tiên chạy: ghi nhận danh sách sẵn có để không spam popup khi vừa mở game
    if (!hasInitialSynced) {
      hasInitialSynced = true;
      if (lifeData.welcomedIds === null) {
        lifeData.welcomedIds = [...unlockedIds];
        saveLifeStorage();
      }
      for (const lot of getBuiltLots()) {
        prevTenantByLot.set(lot.id, getHouseTenantId(lot.id));
      }
      unlockedIds.forEach((id, idx) => {
        if (!streetActors.has(id)) spawnStreetActor(id, idx);
      });
      return;
    }

    // 1. Spawn cư dân mới được mở khóa & hiện khung thoại chào đón
    let newlyWelcomed = null;
    unlockedIds.forEach((id, idx) => {
      if (!streetActors.has(id)) {
        spawnStreetActor(id, idx);
      }
      if (!lifeData.welcomedIds.includes(id)) {
        lifeData.welcomedIds.push(id);
        newlyWelcomed = { spriteId: id, lotCode: null };
        saveLifeStorage();
      }
    });

    // 2. Phát hiện cư dân vừa ký hợp đồng dọn vào một ngôi nhà
    for (const lot of getBuiltLots()) {
      const curTenant = getHouseTenantId(lot.id);
      const oldTenant = prevTenantByLot.get(lot.id);
      if (curTenant && curTenant !== oldTenant && curTenant !== 'landlord') {
        newlyWelcomed = { spriteId: curTenant, lotCode: lot.code };
        lifeData.satisfaction[lot.id] = 100;
        delete lifeData.localWaivers[lot.id];
        if (!lifeData.welcomedIds.includes(curTenant)) {
          lifeData.welcomedIds.push(curTenant);
        }
        saveLifeStorage();
      }
      prevTenantByLot.set(lot.id, curTenant);
    }

    if (newlyWelcomed && !global.CozyBridge?.isAnyModalOpen?.()) {
      showCozyDialogue(newlyWelcomed.spriteId, {
        mode: 'welcome',
        lotCode: newlyWelcomed.lotCode,
      });
    }
  }

  // ==========================================================================
  // 7. VÒNG LẶP CẬP NHẬT ĐI BỘ, ĐỘ HÀI LÒNG & NHẮC NHỞ NGÂN SÁCH
  // ==========================================================================
  let animClock = 0;
  let syncPollTimer = 0;
  let fallbackHeartTimer = 0;
  const alertedOverBudgetLots = new Set();

  function updateStreetLife(dt) {
    animClock += dt;

    syncPollTimer -= dt;
    if (syncPollTimer <= 0) {
      syncPollTimer = LIFE_CONFIG.syncPollIntervalSec;
      syncUnlockedCitizensAndWelcome();
    }

    // 1. Cập nhật di chuyển cho từng cư dân ngoài phố
    for (const actor of streetActors.values()) {
      actor.bubbleCycle += dt;
      if (actor.bounceTimer > 0) actor.bounceTimer = Math.max(0, actor.bounceTimer - dt);

      // Tạm đứng lại trò chuyện khi người chơi vừa click vào cư dân
      if (actor.talkPauseTimer > 0) {
        actor.talkPauseTimer = Math.max(0, actor.talkPauseTimer - dt);
        if (actor.pose === 'walk') actor.pose = 'idle';
        continue;
      }

      if (actor.waypoints.length > 0) {
        const wp = actor.waypoints[0];
        const dx = wp.gx - actor.gx;
        const dy = wp.gy - actor.gy;
        const dist = Math.hypot(dx, dy);
        const speed = actor.jogging ? LIFE_CONFIG.jogSpeed : LIFE_CONFIG.walkSpeed;

        if (dist <= speed * dt + 0.04) {
          actor.gx = wp.gx;
          actor.gy = wp.gy;
          actor.waypoints.shift();
          if (actor.waypoints.length === 0 && actor.pendingGoal) {
            actor.pose = actor.pendingGoal.pose || 'idle';
            actor.icon = actor.pendingGoal.icon || '🎵';
            actor.placeKind = actor.pendingGoal.kind || 'stroll';
            actor.placeLabel = actor.pendingGoal.placeLabel || 'Đang đi dạo phố';
            actor.stayTimer = actor.pendingGoal.staySec || 6;
            actor.jogging = false;
          }
        } else {
          const prevW = isoToWorld(actor.gx, actor.gy);
          actor.gx += (dx / dist) * speed * dt;
          actor.gy += (dy / dist) * speed * dt;
          const nextW = isoToWorld(actor.gx, actor.gy);
          if (Math.abs(nextW.x - prevW.x) > 0.04) {
            actor.facingLeft = nextW.x < prevW.x;
          }
          actor.pose = 'walk';
          actor.placeKind = actor.jogging ? 'jog' : 'stroll';
        }
      } else {
        actor.stayTimer -= dt;
        if (actor.stayTimer <= 0) {
          const nextGoal = pickStreetDestination(actor);
          actor.pendingGoal = nextGoal;
          actor.jogging = Boolean(nextGoal.jogging);
          actor.waypoints = buildSidewalkRoute(actor.gx, actor.gy, nextGoal.gx, nextGoal.gy);
        }
      }

      const curW = isoToWorld(actor.gx, actor.gy);
      actor.x = curW.x;
      actor.y = curW.y;
    }

    // 2. Cập nhật độ hài lòng cho từng căn nhà có cư dân (giảm dần khi quá sức chi trả)
    let anyUnhandledOverBudget = false;
    let needsPanelRefresh = false;

    for (const lot of getBuiltLots()) {
      const aff = getRoomAffordability(lot.id);
      if (!aff.hasTenant) {
        alertedOverBudgetLots.delete(lot.id);
        continue;
      }

      const prevSat = Math.round(lifeData.satisfaction[lot.id] ?? 100);
      if (aff.overBudget) {
        lifeData.satisfaction[lot.id] = Math.max(
          10,
          (lifeData.satisfaction[lot.id] ?? 100) - LIFE_CONFIG.satisfactionDrainPerSec * dt
        );
        if (!aff.handledByResidentsJs) anyUnhandledOverBudget = true;

        if (!alertedOverBudgetLots.has(lot.id)) {
          alertedOverBudgetLots.add(lot.id);
          needsPanelRefresh = true;
        }
      } else {
        lifeData.satisfaction[lot.id] = Math.min(
          100,
          (lifeData.satisfaction[lot.id] ?? 100) + LIFE_CONFIG.satisfactionHealPerSec * dt
        );
        if (alertedOverBudgetLots.has(lot.id)) {
          alertedOverBudgetLots.delete(lot.id);
          needsPanelRefresh = true;
        }
      }

      if (Math.round(lifeData.satisfaction[lot.id]) !== prevSat) {
        updateLiveSatisfactionMeter(lot.id, Math.round(lifeData.satisfaction[lot.id]));
      }
    }

    if (needsPanelRefresh) {
      refreshRoomBudgetPanels();
    }

    if (anyUnhandledOverBudget) {
      fallbackHeartTimer += dt;
      if (fallbackHeartTimer >= LIFE_CONFIG.heartDrainIntervalSec) {
        fallbackHeartTimer = 0;
        const cur = global.CozyBridge?.getState?.();
        if (cur && cur.hearts > 15) {
          global.CozyBridge.updateState({ hearts: Math.max(15, cur.hearts - 1) });
        }
      }
    } else {
      fallbackHeartTimer = 0;
    }

    // Tự ẩn khung thoại cozy sau khoảng thời gian rảnh
    if (dialogueState.open && dialogueState.autoHideTimer > 0) {
      dialogueState.autoHideTimer -= dt;
      if (dialogueState.autoHideTimer <= 0) {
        closeCozyDialogue();
      }
    }

    saveTimer += dt;
    if (saveTimer >= 5) {
      saveTimer = 0;
      saveLifeStorage();
    }
  }

  // ==========================================================================
  // 8. VẼ CƯ DÂN 2.5D DEPTH-SORTED & BONG BÓNG ICON NHỎ XINH (KHÔNG CHỮ DÀI)
  // ==========================================================================
  function drawIconOnlyBubble(ctx, x, y, icon, phase, isWarning = false) {
    const bob = Math.sin(animClock * (isWarning ? 3.8 : 2.5) + phase) * 2.4;
    const cy = y + bob;
    const radius = isWarning ? 13 : 11.5;

    ctx.save();
    // Vòng sáng rung nhẹ cho bong bóng cảnh báo ví tiền 💸
    if (isWarning) {
      const pulse = 1 + Math.sin(animClock * 5.2 + phase) * 0.14;
      ctx.fillStyle = 'rgba(214, 96, 96, 0.22)';
      ctx.beginPath();
      ctx.arc(x, cy, radius * 1.38 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Thân bong bóng tròn nhỏ gọn
    ctx.fillStyle = isWarning ? '#FBEFEF' : 'rgba(255, 253, 249, 0.96)';
    ctx.strokeStyle = isWarning ? '#C96868' : '#523B31';
    ctx.lineWidth = isWarning ? 1.8 : 1.45;
    ctx.beginPath();
    ctx.arc(x, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hai chấm nhỏ nối xuống đầu nhân vật kiểu truyện tranh cozy
    ctx.beginPath();
    ctx.arc(x - 2.2, cy + radius + 3.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x - 4.4, cy + radius + 7.2, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Chỉ vẽ icon nhỏ hoặc ký hiệu zZ (TUYỆT ĐỐI KHÔNG vẽ chữ dài trên bản đồ)
    if (icon === 'zZ') {
      ctx.fillStyle = '#523B31';
      ctx.font = '900 10.5px "Nunito", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('zZ', x, cy + 0.6);
    } else {
      ctx.font = `${isWarning ? 13.5 : 12}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(icon || '🎵', x, cy + 0.8);
    }
    ctx.restore();
  }

  function drawStreetActor(ctx, actor) {
    const isHovered = hoveredActorId === actor.spriteId;
    const isSpeaking = dialogueState.open && dialogueState.spriteId === actor.spriteId;

    // Chọn frame hoạt ảnh từ cache an toàn
    let frame = 'idle';
    if (actor.pose === 'walk') {
      const rate = actor.jogging ? 9.0 : 5.4;
      frame = Math.floor(animClock * rate + actor.phase) % 2 === 0 ? 'walk1' : 'walk2';
    } else if (actor.pose === 'sit') {
      frame = 'sit';
    } else {
      frame = Math.floor(animClock * 1.8 + actor.phase) % 2 === 0 ? 'idle' : 'idle2';
    }

    const sp = getCachedSprite(actor.spriteId, frame, false) || getCachedSprite(actor.spriteId, 'idle', false);
    if (!sp) return;

    const dispW = global.ChibiSprites?.DISPLAY_WIDTH || 64;
    const dispH = global.ChibiSprites?.DISPLAY_HEIGHT || 80;
    const scale = 0.80;
    const drawW = dispW * scale;
    const drawH = dispH * scale;

    const sitLift = actor.pose === 'sit' ? -7 : 0;
    const hop = actor.bounceTimer > 0 ? -Math.sin((actor.bounceTimer / 0.45) * Math.PI) * 9 : 0;
    const drawX = actor.x;
    const drawY = actor.y + 4 + sitLift + hop;

    // Bóng mềm dưới chân + vòng pastel nhỏ khi rê chuột / đang trò chuyện
    ctx.save();
    ctx.fillStyle = 'rgba(62, 54, 72, 0.16)';
    ctx.beginPath();
    ctx.ellipse(drawX, actor.y + 2, 12.5, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isHovered || isSpeaking) {
      ctx.fillStyle = isSpeaking ? 'rgba(243, 198, 198, 0.45)' : 'rgba(157, 192, 149, 0.42)';
      ctx.strokeStyle = '#523B31';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(drawX, actor.y + 2, 16.5, 7.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    if (actor.facingLeft) {
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(-1, 1);
      ctx.drawImage(sp, -drawW / 2, -drawH, drawW, drawH);
      ctx.restore();
    } else {
      ctx.drawImage(sp, drawX - drawW / 2, drawY - drawH, drawW, drawH);
    }

    // Kiểm tra quá sức chi trả để hiển thị bong bóng ví tiền 💸 (chỉ icon)
    const homeLot = findTenantLot(actor.spriteId);
    const overBudget = homeLot ? getRoomAffordability(homeLot.id).overBudget : false;

    if (overBudget) {
      drawIconOnlyBubble(ctx, drawX, drawY - drawH - 13, '💸', actor.phase, true);
    } else {
      // Hiện bong bóng icon nhỏ xinh theo nhịp tự nhiên (hoặc luôn hiện khi đang ngồi/ghé quán/đang nói)
      const showBubble =
        isSpeaking ||
        isHovered ||
        actor.pose === 'sit' ||
        actor.placeKind === 'cafe' ||
        actor.placeKind === 'gym' ||
        (actor.bubbleCycle % 9.5) < 5.6;

      if (showBubble) {
        const bubbleIcon = isSpeaking ? '💖' : (actor.pose === 'walk' && actor.jogging ? '🏃' : actor.icon);
        drawIconOnlyBubble(ctx, drawX, drawY - drawH - 12, bubbleIcon, actor.phase, false);
      }
    }
  }

  function registerWithTownEngine() {
    if (!global.TownEngine?.registerDrawables) return false;
    if (global.TownEngine._residentLifeRegistered) return true;
    global.TownEngine._residentLifeRegistered = true;

    global.TownEngine.registerDrawables((drawables) => {
      // Khi đang zoom cận cảnh bên trong 1 căn nhà, vẫn giữ phố ngoài mượt mà
      for (const actor of streetActors.values()) {
        drawables.push({
          sortKey: actor.gx + actor.gy + (actor.pose === 'sit' ? 0.09 : 0.11),
          draw: (c) => drawStreetActor(c, actor),
        });
      }
    });
    return true;
  }

  /**
   * Ẩn sạch lớp vẽ trùng lặp & bong bóng chữ dài cũ từ residents.js mà KHÔNG sửa residents.js:
   * Tạm cất scheduledActors trong tích tắc residents.js gọi drawResidentsOverlay,
   * sau đó khôi phục ngay lập tức để mọi logic khác của residents.js chạy nguyên vẹn 100%.
   */
  function installCleanOverlayDedupe() {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas?.getContext?.('2d');
    if (!ctx || ctx._residentLifeHooked) return Boolean(ctx?._residentLifeHooked);
    ctx._residentLifeHooked = true;

    const prevSetTransform = ctx.setTransform.bind(ctx);
    const prevSave = ctx.save.bind(ctx);
    const prevRestore = ctx.restore.bind(ctx);

    let inRender = false;
    let saveDepth = 0;

    ctx.setTransform = function (...args) {
      inRender = true;
      saveDepth = 0;
      return prevSetTransform(...args);
    };

    ctx.save = function () {
      if (inRender) saveDepth += 1;
      return prevSave();
    };

    ctx.restore = function () {
      if (inRender && saveDepth === 1) {
        inRender = false;
        saveDepth = 0;

        const actorsMap = global.ResidentsEngine?.getActors?.();
        let stashed = null;
        if (actorsMap && typeof actorsMap.entries === 'function' && actorsMap.size > 0) {
          stashed = Array.from(actorsMap.entries());
          actorsMap.clear();
        }
        try {
          return prevRestore();
        } finally {
          if (actorsMap && stashed) {
            for (const [k, v] of stashed) actorsMap.set(k, v);
          }
        }
      }

      if (inRender && saveDepth > 0) saveDepth -= 1;
      return prevRestore();
    };

    return true;
  }

  // ==========================================================================
  // 9. TƯƠNG TÁC CLICK CƯ DÂN TRÊN BẢN ĐỒ 2.5D
  // ==========================================================================
  let hoveredActorId = null;

  function hitTestStreetActor(clientX, clientY) {
    if (!global.TownEngine?.screenToWorld) return null;
    const w = global.TownEngine.screenToWorld(clientX, clientY);
    const sortedFrontToBack = Array.from(streetActors.values()).sort(
      (a, b) => (b.gx + b.gy) - (a.gx + a.gy)
    );

    for (const actor of sortedFrontToBack) {
      const sitLift = actor.pose === 'sit' ? -7 : 0;
      const topY = actor.y + 4 + sitLift - 64;
      const botY = actor.y + 10 + sitLift;
      if (Math.abs(w.x - actor.x) <= 27 && w.y >= topY && w.y <= botY) {
        return actor;
      }
    }
    return null;
  }

  function bindCanvasResidentClicks() {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas || canvas._residentLifeClicksBound) return false;
    canvas._residentLifeClicksBound = true;

    let downX = 0;
    let downY = 0;

    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0) return;
        downX = e.clientX;
        downY = e.clientY;
      },
      true
    );

    canvas.addEventListener('pointermove', (e) => {
      if (global.TownEngine?.getFocusedHouseId?.() || global.CozyBridge?.isAnyModalOpen?.()) {
        hoveredActorId = null;
        return;
      }
      if (global.TownEngine?.camera?.isDragging) return;
      const hit = hitTestStreetActor(e.clientX, e.clientY);
      hoveredActorId = hit ? hit.spriteId : null;
      if (hit) {
        canvas.style.cursor = 'pointer';
      }
    });

    // Dùng capture phase để chặn handleCanvasClick của building.js mà vẫn để building.js reset drag sạch sẽ
    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (e.button !== 0) return;
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7) return;
        if (global.CozyBridge?.isAnyModalOpen?.()) return;
        if (global.TownEngine?.getFocusedHouseId?.()) return;

        const hit = hitTestStreetActor(e.clientX, e.clientY);
        if (!hit) return;

        if (global.TownEngine?.camera) {
          global.TownEngine.camera.dragMoved = true;
        }
        hit.bounceTimer = 0.45;
        hit.talkPauseTimer = 6.0;
        showCozyDialogue(hit.spriteId, { mode: 'click', actor: hit });
      },
      true
    );

    return true;
  }

  // ==========================================================================
  // 10. KHUNG THOẠI COZY CẠNH DƯỚI MÀN HÌNH (STICKER SPRITES.JS + THOẠI + ESC)
  // ==========================================================================
  const dialogueState = {
    open: false,
    spriteId: null,
    lastLine: '',
    autoHideTimer: 0,
  };

  function pickDialogueLine(spriteId, opts = {}) {
    if (opts.customText) {
      return { text: opts.customText, tag: opts.tag || '💬 Tâm sự phố trọ' };
    }

    const profile = getProfile(spriteId);
    const bank = CITIZEN_DIALOGUES[spriteId] || {};
    const actor = opts.actor || streetActors.get(spriteId);
    const homeLot = findTenantLot(spriteId);
    const aff = homeLot ? getRoomAffordability(homeLot.id) : null;

    // 1. Chào đón cư dân mới vào phố / mới nhận phòng
    if (opts.mode === 'welcome') {
      const list = bank.welcome || [
        `Xin chào chủ trọ! Mình là ${profile?.name || 'Cư dân mới'}, rất vui được gia nhập khu phố Cozy Town ấm áp này!`,
      ];
      return {
        text: list[0],
        tag: opts.lotCode ? `🏡 Vừa chuyển vào ${opts.lotCode}` : '🎉 Cư dân mới vào phố',
      };
    }

    // 2. Nếu đang bị quá sức chi trả tiền thuê -> ưu tiên chia sẻ nỗi lo ví tiền
    if (aff && aff.overBudget && opts.mode !== 'daily_random') {
      const tplList = bank.overBudget || [
        'Chủ trọ ơi, phòng nâng cấp đẹp quá mà giá thuê {rent} xu/h đang vượt ngân sách tối đa {max} xu/h của mình rồi!',
      ];
      const tpl = tplList[Math.floor(Math.random() * tplList.length)];
      return {
        text: tpl
          .replace('{rent}', aff.effectiveRent.toLocaleString('vi-VN'))
          .replace('{max}', aff.maxBudget.toLocaleString('vi-VN')),
        tag: `💸 Quá ngân sách (${homeLot.code})`,
        overBudgetLotId: homeLot.id,
      };
    }

    // 3. Khen / góp ý dịch vụ công trình khu phố theo vị trí đang ghé thăm
    const pool = [];
    const kind = actor?.placeKind || 'stroll';

    if (kind === 'cafe' && bank.cafe) pool.push(...bank.cafe.map((t) => ({ text: t, tag: '☕ Quán Ăn & Cà Phê' })));
    if (kind === 'gym' && bank.gym) pool.push(...bank.gym.map((t) => ({ text: t, tag: '🏋️ Phòng Gym & Yoga' })));
    if (kind === 'bench' && bank.bench) pool.push(...bank.bench.map((t) => ({ text: t, tag: '🪑 Ghế đá Công Viên' })));
    if (kind === 'laundry' && bank.laundry) pool.push(...bank.laundry.map((t) => ({ text: t, tag: '🫧 Tiệm Giặt Sấy' })));
    if (kind === 'reception' && bank.reception) pool.push(...bank.reception.map((t) => ({ text: t, tag: '🛎️ Quầy Lễ Tân' })));

    // Nhận xét động về dịch vụ khu phố (khen công trình đã mở hoặc góp ý mở thêm)
    const pref = CITIZEN_PREFS[spriteId]?.style || 'relax';
    if (!isFacilityUnlocked('cafe') && pref === 'food') {
      pool.push({
        text: 'Khu phố mình dễ thương quá trời, giá mà sớm mở thêm Quán Ăn & Cà Phê thì sáng nào mình cũng ra ủng hộ đầu tiên!',
        tag: '🥐 Góp ý dịch vụ',
      });
    } else if (isFacilityUnlocked('cafe')) {
      pool.push({
        text: 'Từ hồi khu phố mở Quán Ăn & Cà Phê, sáng nào đi ngang cũng nghe mùi cà phê thơm phức, chấm 10/10 dịch vụ luôn!',
        tag: '☕ Khen dịch vụ phố',
      });
    }

    if (!isFacilityUnlocked('gym') && pref === 'fitness') {
      pool.push({
        text: 'Mình đang chạy bộ tạm ngoài vỉa hè đây, mong khu phố sớm lên cấp mở Phòng Tập Gym & Yoga để tập cho đã!',
        tag: '🏃 Góp ý dịch vụ',
      });
    } else if (isFacilityUnlocked('gym') && pref === 'fitness') {
      pool.push({
        text: 'Phòng Gym & Yoga ngay trong khu phố tiện hết nấc, đi bộ vài bước là tới nơi không có lý do gì để lười tập!',
        tag: '🏋️ Khen dịch vụ phố',
      });
    }

    if (bank.daily) {
      for (const t of bank.daily) {
        pool.push({ text: t, tag: actor?.placeLabel || '🌿 Đời thường khu phố' });
      }
    }

    if (!pool.length) {
      return {
        text: `Chào chủ trọ! Thời tiết hôm nay dịu ghê, đi dạo quanh phố thật là thư giãn.`,
        tag: actor?.placeLabel || '🌿 Đi dạo phố',
      };
    }

    // Tránh lặp lại câu vừa hiện
    const filtered = pool.filter((item) => item.text !== dialogueState.lastLine);
    const list = filtered.length ? filtered : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  function renderStickerPortrait(spriteId) {
    const cssW = 78;
    const cssH = 88;
    const dpr = 2;
    const c = document.createElement('canvas');
    c.width = cssW * dpr;
    c.height = cssH * dpr;
    c.style.width = `${cssW}px`;
    c.style.height = `${cssH}px`;
    c.className = 'rl-dlg-sticker-canvas';

    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    warmSpritesOutsideRender([spriteId]);
    let sp = getCachedSprite(spriteId, 'idle', true);
    if (!sp && global.ChibiSprites?.getSprite) {
      try {
        sp = global.ChibiSprites.getSprite(spriteId, 'idle', { sticker: true });
      } catch { /* ignore */ }
    }
    if (!sp) sp = getCachedSprite(spriteId, 'idle', false);

    if (sp && sp.width >= 32) {
      const sx = 6;
      const sy = 6;
      const sw = sp.width - 12;
      const sh = sp.height - 12;
      const scale = Math.min((c.width - 8) / sw, (c.height - 6) / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const dx = (c.width - dw) / 2;
      const dy = (c.height - dh) / 2 + 2;

      ctx.fillStyle = 'rgba(82, 59, 49, 0.12)';
      ctx.beginPath();
      ctx.ellipse(c.width / 2, dy + dh - 8, dw * 0.28, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.drawImage(sp, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    return c;
  }

  function showCozyDialogue(spriteId, opts = {}) {
    const drawer = document.getElementById('rlDialogueDrawer');
    if (!drawer) return;

    const profile = getProfile(spriteId) || {
      spriteId,
      name: 'Cư dân Cozy',
      job: 'Công dân khu phố',
      jobIcon: '✨',
      rank: 'D',
    };
    const picked = pickDialogueLine(spriteId, opts);

    dialogueState.open = true;
    dialogueState.spriteId = spriteId;
    dialogueState.lastLine = picked.text;
    dialogueState.autoHideTimer = LIFE_CONFIG.dialogueAutoCloseSec;

    const stickerWrap = drawer.querySelector('#rlDlgStickerWrap');
    const rankEl = drawer.querySelector('#rlDlgRank');
    const nameEl = drawer.querySelector('#rlDlgName');
    const jobEl = drawer.querySelector('#rlDlgJob');
    const tagEl = drawer.querySelector('#rlDlgTag');
    const textEl = drawer.querySelector('#rlDlgText');
    const roomBtn = drawer.querySelector('#rlDlgGoRoom');

    if (stickerWrap) {
      stickerWrap.innerHTML = '';
      stickerWrap.appendChild(renderStickerPortrait(spriteId));
    }
    if (rankEl) {
      rankEl.textContent = profile.rank || 'D';
      rankEl.className = `rl-rank-pill rank-${profile.rank || 'D'}`;
    }
    if (nameEl) nameEl.textContent = profile.name;
    if (jobEl) jobEl.textContent = `${profile.jobIcon || '✨'} ${profile.job || ''}`;
    if (tagEl) tagEl.textContent = picked.tag || '🌿 Đời thường khu phố';
    if (textEl) textEl.textContent = picked.text;

    if (roomBtn) {
      if (picked.overBudgetLotId) {
        roomBtn.hidden = false;
        roomBtn.dataset.lotId = picked.overBudgetLotId;
      } else {
        roomBtn.hidden = true;
        roomBtn.dataset.lotId = '';
      }
    }

    drawer.hidden = false;
    requestAnimationFrame(() => {
      drawer.classList.add('is-open');
    });
  }

  function closeCozyDialogue() {
    const drawer = document.getElementById('rlDialogueDrawer');
    dialogueState.open = false;
    dialogueState.autoHideTimer = 0;
    if (!drawer) return;
    drawer.classList.remove('is-open');
    setTimeout(() => {
      if (!dialogueState.open) drawer.hidden = true;
    }, 240);
  }

  // ==========================================================================
  // 11. CẢNH BÁO QUÁ NGÂN SÁCH TRONG BẢNG THÔNG TIN PHÒNG + 2 NÚT QUYẾT ĐỊNH
  // ==========================================================================
  function detectOpenRoomPanelAndLot() {
    // Ưu tiên lấy đúng ngôi nhà đang zoom cận cảnh từ building.js
    const focusedId = global.TownEngine?.getFocusedHouseId?.();
    const candidateEls = [
      document.getElementById('upHouseCard'),
      document.getElementById('bldInspector'),
      document.getElementById('upHouseSheet'),
      document.getElementById('upBottomSheet'),
      document.querySelector('.up-bottom-sheet:not([hidden])'),
      document.querySelector('.up-house-card:not([hidden])'),
    ].filter((el) => el && !el.hidden && el.offsetParent !== null);

    let panelEl = candidateEls[0] || null;
    let lot = focusedId ? getLots().find((l) => l.id === focusedId) : null;

    if (!lot && panelEl) {
      const titleText = (panelEl.querySelector('.up-card-title, .bld-insp-title, h2, h3')?.textContent || panelEl.textContent || '');
      for (const l of getLots()) {
        if (titleText.includes(l.code) || titleText.includes(l.name)) {
          lot = l;
          break;
        }
      }
    }

    return { panelEl, lot };
  }

  function buildBudgetWarningBannerHTML(lot, aff) {
    const p = aff.profile;
    const pct = clamp(aff.satisfaction, 0, 100);
    return `
      <div class="rl-budget-head">
        <span class="rl-budget-icon">💸</span>
        <div class="rl-budget-msg">
          <strong>Giá thuê ${aff.effectiveRent.toLocaleString('vi-VN')} xu/h vượt ngân sách của ${p.name}</strong>
          <span class="rl-rank-pill rank-${p.rank}" style="margin-left:4px;">Hạng ${p.rank}</span>
          — tối đa <strong>${aff.maxBudget.toLocaleString('vi-VN')} xu/h</strong>!
        </div>
      </div>
      <div class="rl-sat-row">
        <span class="rl-sat-label">❤️ Độ hài lòng đang giảm dần: <strong class="rl-sat-val" data-rl-sat="${lot.id}">${pct}%</strong></span>
        <div class="rl-sat-track">
          <div class="rl-sat-fill" data-rl-sat-bar="${lot.id}" style="width:${pct}%"></div>
        </div>
      </div>
      <div class="rl-budget-hint">
        Bạn có thể giảm phụ phí để giữ ${p.name} ở lại, hoặc mời trả phòng lịch sự để tuyển khách hạng cao hơn (<strong>B</strong>, <strong>A</strong>).
      </div>
      <div class="rl-budget-btns">
        <button type="button" class="rl-btn-waive" data-rl-act="waive">
          🤝 Giảm phụ phí giữ khách (${aff.maxBudget.toLocaleString('vi-VN')} xu/h)
        </button>
        <button type="button" class="rl-btn-evict" data-rl-act="evict">
          💐 Mời trả phòng lịch sự (tuyển hạng B, A)
        </button>
      </div>
    `;
  }

  function updateLiveSatisfactionMeter(lotId, pct) {
    document.querySelectorAll(`[data-rl-sat="${lotId}"]`).forEach((el) => {
      el.textContent = `${pct}%`;
    });
    document.querySelectorAll(`[data-rl-sat-bar="${lotId}"]`).forEach((el) => {
      el.style.width = `${pct}%`;
    });
  }

  function refreshRoomBudgetPanels() {
    const { panelEl, lot } = detectOpenRoomPanelAndLot();
    const floatDock = document.getElementById('rlFloatingBudgetAlert');

    // Dọn banner cũ trong panel nếu không còn overBudget
    document.querySelectorAll('.rl-room-budget-card').forEach((el) => el.remove());

    if (!lot) {
      if (floatDock) floatDock.hidden = true;
      return;
    }

    const aff = getRoomAffordability(lot.id);
    if (!aff.hasTenant || !aff.overBudget) {
      if (floatDock) floatDock.hidden = true;
      return;
    }

    const wireButtons = (container) => {
      container.querySelector('[data-rl-act="waive"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        applyFeeWaiver(lot.id);
      });
      container.querySelector('[data-rl-act="evict"]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        applyPoliteEviction(lot.id);
      });
    };

    // Nếu bảng thông tin phòng đã mở -> chèn cảnh báo rõ ràng (và ẩn bản trùng nếu có từ residents.js)
    if (panelEl) {
      panelEl.querySelectorAll('.res-budget-alert').forEach((oldAlert) => {
        oldAlert.style.display = 'none';
      });

      const card = document.createElement('div');
      card.className = 'rl-room-budget-card';
      card.dataset.lotId = lot.id;
      card.innerHTML = buildBudgetWarningBannerHTML(lot, aff);
      wireButtons(card);

      const resBox = panelEl.querySelector('.res-tenant-box');
      const anchor =
        panelEl.querySelector('.up-summary, .bld-summary-bar, .up-sheet-tabs, .up-card-head') ||
        panelEl.firstElementChild;

      if (resBox) {
        resBox.appendChild(card);
      } else if (anchor) {
        anchor.insertAdjacentElement('afterend', card);
      } else {
        panelEl.prepend(card);
      }
      if (floatDock) floatDock.hidden = true;
      return;
    }

    // Dự phòng nếu nhà đang được zoom cận cảnh mà dùng bảng tùy biến khác -> hiển thị thẻ nổi gọn đẹp
    if (floatDock) {
      floatDock.innerHTML = buildBudgetWarningBannerHTML(lot, aff);
      wireButtons(floatDock);
      floatDock.hidden = false;
    }
  }

  function observeRoomPanels() {
    const ids = ['upHouseCard', 'bldInspector', 'upHouseSheet', 'upBottomSheet'];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el || el._rlObserved) continue;
      el._rlObserved = true;
      const obs = new MutationObserver(() => {
        // Debounce nhẹ 1 frame để tránh vòng lặp observer
        if (el._rlRaf) return;
        el._rlRaf = requestAnimationFrame(() => {
          el._rlRaf = 0;
          refreshRoomBudgetPanels();
        });
      });
      obs.observe(el, { childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    }

    if (global.TownEngine?.onFocusChange && !global.TownEngine._rlFocusBound) {
      global.TownEngine._rlFocusBound = true;
      global.TownEngine.onFocusChange(() => {
        setTimeout(refreshRoomBudgetPanels, 60);
      });
    }
  }

  // ==========================================================================
  // 12. TIÊM CSS & DOM COZY PASTEL CHO KHUNG THOẠI + CẢNH BÁO PHÒNG
  // ==========================================================================
  function injectStylesAndUI() {
    if (document.getElementById('residentLifeStyles')) return;

    const style = document.createElement('style');
    style.id = 'residentLifeStyles';
    style.textContent = `
      /* --- KHUNG THOẠI COZY CẠNH DƯỚI MÀN HÌNH --- */
      .rl-dialogue-drawer {
        position: fixed;
        left: 50%;
        bottom: 18px;
        z-index: 46;
        width: min(560px, calc(100vw - 24px));
        transform: translate(-50%, 125%);
        opacity: 0;
        pointer-events: none;
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
        font-family: 'Nunito', -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .rl-dialogue-drawer.is-open {
        transform: translate(-50%, 0);
        opacity: 1;
        pointer-events: auto;
      }
      .rl-dialogue-drawer[hidden] { display: none; }

      .rl-dialogue-card {
        position: relative;
        display: grid;
        grid-template-columns: 92px minmax(0, 1fr);
        gap: 14px;
        align-items: center;
        padding: 12px 16px 12px 12px;
        border-radius: 22px;
        background: linear-gradient(180deg, #FFFDF9 0%, #FAF6F0 100%);
        border: 2.2px solid #523B31;
        box-shadow: 0 7px 0 rgba(82, 59, 49, 0.16), 0 16px 32px rgba(82, 59, 49, 0.20);
        color: #523B31;
      }

      .rl-dlg-portrait {
        position: relative;
        width: 90px;
        height: 94px;
        border-radius: 17px;
        background: radial-gradient(circle at 50% 56%, #F3E6D3 0%, #FAF6F0 76%);
        border: 1.8px solid #523B31;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .rl-dlg-sticker-canvas {
        display: block;
        pointer-events: none;
      }
      .rl-dlg-portrait .rl-rank-pill {
        position: absolute;
        bottom: -7px;
        left: 50%;
        transform: translateX(-50%);
      }

      .rl-rank-pill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 22px;
        height: 20px;
        padding: 0 7px;
        border-radius: 999px;
        border: 1.6px solid #523B31;
        font-size: 10.5px;
        font-weight: 900;
        color: #FFFDF9;
        text-shadow: 0 1px 0 rgba(82, 59, 49, 0.4);
        line-height: 1;
        vertical-align: middle;
      }
      .rl-rank-pill.rank-D { background: linear-gradient(180deg, #98AEBD 0%, #7B92A3 100%); }
      .rl-rank-pill.rank-C { background: linear-gradient(180deg, #8BC67F 0%, #6AA95F 100%); }
      .rl-rank-pill.rank-B { background: linear-gradient(180deg, #6EB2EB 0%, #4E92CF 100%); }
      .rl-rank-pill.rank-A { background: linear-gradient(135deg, #FBB64C 0%, #F4838E 100%); }

      .rl-dlg-content {
        min-width: 0;
        padding-right: 18px;
      }
      .rl-dlg-head {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-wrap: wrap;
        margin-bottom: 5px;
      }
      .rl-dlg-name {
        font-size: 15.5px;
        font-weight: 900;
        color: #523B31;
      }
      .rl-dlg-job {
        font-size: 11.5px;
        font-weight: 800;
        color: #846B5F;
      }
      .rl-dlg-tag {
        font-size: 10.5px;
        font-weight: 800;
        padding: 2px 8px;
        border-radius: 999px;
        background: #F4ECDF;
        border: 1.2px solid rgba(82, 59, 49, 0.25);
        color: #6B5246;
      }
      .rl-dlg-text {
        margin: 0;
        font-size: 13.5px;
        font-weight: 700;
        line-height: 1.48;
        color: #523B31;
      }
      .rl-dlg-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 8px;
        flex-wrap: wrap;
      }
      .rl-dlg-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .rl-dlg-chip-btn {
        border: 1.4px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        border-radius: 999px;
        padding: 3px 10px;
        font: 800 11.5px/1.2 'Nunito', sans-serif;
        cursor: pointer;
        transition: background 0.14s ease, transform 0.1s ease;
      }
      .rl-dlg-chip-btn:hover { background: #EBF4E8; transform: translateY(-1px); }
      .rl-dlg-chip-btn.warn { background: #FBEFEF; color: #8F3D3D; border-color: #C96868; }
      .rl-dlg-chip-btn.warn:hover { background: #F3C6C6; color: #523B31; }
      .rl-dlg-esc {
        font-size: 11px;
        font-weight: 700;
        color: #9A8478;
      }
      .rl-dlg-close {
        position: absolute;
        top: 9px;
        right: 9px;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 1.6px solid #523B31;
        background: #FFFDF9;
        color: #523B31;
        font: 900 12.5px/1 'Nunito', sans-serif;
        cursor: pointer;
        display: grid;
        place-items: center;
      }
      .rl-dlg-close:hover { background: #F3C6C6; }

      /* --- THẺ CẢNH BÁO GIÁ THUÊ VƯỢT NGÂN SÁCH TRONG BẢNG THÔNG TIN PHÒNG --- */
      .rl-room-budget-card {
        margin-top: 9px;
        padding: 11px 12px;
        border-radius: 15px;
        background: #FFF5F5;
        border: 1.8px solid #C96868;
        box-shadow: 0 3px 0 rgba(201, 104, 104, 0.16);
        color: #7A3232;
        font-family: 'Nunito', -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .rl-floating-budget {
        position: fixed;
        top: 66px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 42;
        width: min(440px, calc(100vw - 24px));
        background: #FFFDF9;
        border: 2px solid #C96868;
        border-radius: 18px;
        padding: 12px 14px;
        box-shadow: 0 8px 24px rgba(82, 59, 49, 0.18);
        color: #7A3232;
        font-family: 'Nunito', -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .rl-floating-budget[hidden] { display: none; }

      .rl-budget-head {
        display: flex;
        align-items: flex-start;
        gap: 8px;
      }
      .rl-budget-icon {
        font-size: 18px;
        line-height: 1.2;
        flex-shrink: 0;
      }
      .rl-budget-msg {
        font-size: 12.5px;
        line-height: 1.45;
      }
      .rl-sat-row {
        margin-top: 8px;
      }
      .rl-sat-label {
        display: block;
        font-size: 11.5px;
        font-weight: 800;
        color: #8F4242;
        margin-bottom: 4px;
      }
      .rl-sat-track {
        height: 8px;
        border-radius: 999px;
        background: #F4DFDF;
        border: 1.2px solid #C96868;
        overflow: hidden;
      }
      .rl-sat-fill {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #E27D7D 0%, #F4B084 100%);
        transition: width 0.35s ease;
      }
      .rl-budget-hint {
        margin-top: 7px;
        font-size: 11.5px;
        line-height: 1.4;
        color: #7E5952;
      }
      .rl-budget-btns {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 7px;
        margin-top: 9px;
      }
      .rl-btn-waive,
      .rl-btn-evict {
        padding: 8px 9px;
        border-radius: 11px;
        border: 1.6px solid #523B31;
        font: 800 11.5px/1.25 'Nunito', sans-serif;
        cursor: pointer;
        transition: transform 0.1s ease, filter 0.12s ease;
      }
      .rl-btn-waive {
        background: #EBF4E8;
        color: #3E6639;
      }
      .rl-btn-waive:hover { background: #9DC095; color: #FFFDF9; transform: translateY(-1px); }
      .rl-btn-evict {
        background: #F6D0D0;
        color: #523B31;
      }
      .rl-btn-evict:hover { background: #EAAFAF; transform: translateY(-1px); }

      @media (max-width: 560px) {
        .rl-dialogue-drawer { bottom: 12px; }
        .rl-dialogue-card {
          grid-template-columns: 76px minmax(0, 1fr);
          gap: 10px;
          padding: 10px 12px 10px 10px;
        }
        .rl-dlg-portrait { width: 74px; height: 82px; }
        .rl-dlg-text { font-size: 12.5px; }
        .rl-budget-btns { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);

    // Khung thoại cozy cạnh dưới màn hình
    const drawer = document.createElement('div');
    drawer.id = 'rlDialogueDrawer';
    drawer.className = 'rl-dialogue-drawer';
    drawer.hidden = true;
    drawer.setAttribute('role', 'status');
    drawer.setAttribute('aria-live', 'polite');
    drawer.innerHTML = `
      <div class="rl-dialogue-card">
        <div class="rl-dlg-portrait">
          <div id="rlDlgStickerWrap"></div>
          <span class="rl-rank-pill rank-D" id="rlDlgRank">D</span>
        </div>
        <div class="rl-dlg-content">
          <div class="rl-dlg-head">
            <span class="rl-dlg-name" id="rlDlgName">Bé Thảo</span>
            <span class="rl-dlg-job" id="rlDlgJob">🎓 Sinh viên</span>
            <span class="rl-dlg-tag" id="rlDlgTag">🌿 Đang đi dạo phố</span>
          </div>
          <p class="rl-dlg-text" id="rlDlgText"></p>
          <div class="rl-dlg-footer">
            <div class="rl-dlg-actions">
              <button type="button" class="rl-dlg-chip-btn" id="rlDlgNext">💬 Nói tiếp</button>
              <button type="button" class="rl-dlg-chip-btn warn" id="rlDlgGoRoom" hidden>🏡 Xem phòng</button>
            </div>
            <span class="rl-dlg-esc">Bấm Esc để đóng</span>
          </div>
        </div>
        <button type="button" class="rl-dlg-close" id="rlDlgClose" aria-label="Đóng khung thoại">✕</button>
      </div>
    `;
    document.body.appendChild(drawer);

    // Thẻ cảnh báo dự phòng khi xem cận cảnh nhà dùng panel tùy biến
    const floatAlert = document.createElement('div');
    floatAlert.id = 'rlFloatingBudgetAlert';
    floatAlert.className = 'rl-floating-budget';
    floatAlert.hidden = true;
    document.body.appendChild(floatAlert);

    drawer.querySelector('#rlDlgClose')?.addEventListener('click', closeCozyDialogue);
    drawer.querySelector('#rlDlgNext')?.addEventListener('click', () => {
      if (!dialogueState.spriteId) return;
      showCozyDialogue(dialogueState.spriteId, { mode: 'daily_random' });
    });
    drawer.querySelector('#rlDlgGoRoom')?.addEventListener('click', (e) => {
      const lotId = e.currentTarget.dataset.lotId;
      if (!lotId) return;
      closeCozyDialogue();
      if (global.UpgradesEngine?.openHouseUpgradeCard) {
        global.UpgradesEngine.openHouseUpgradeCard(lotId);
      } else if (global.TownEngine?.enterHouseFocus) {
        global.TownEngine.enterHouseFocus(lotId);
      }
      setTimeout(refreshRoomBudgetPanels, 80);
    });

    // Hỗ trợ bấm phím Esc để đóng khung thoại cozy
    global.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dialogueState.open) {
        closeCozyDialogue();
      }
    });
  }

  // ==========================================================================
  // 13. KHỞI TẠO & VÒNG LẶP CHÍNH
  // ==========================================================================
  let lastTs = 0;

  function lifeLoop(ts) {
    requestAnimationFrame(lifeLoop);
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    try {
      updateStreetLife(dt);
    } catch (err) {
      console.error('[ResidentLife] Lỗi vòng lặp:', err);
    }
  }

  function initResidentLife() {
    injectStylesAndUI();

    const waitReady = (tries = 0) => {
      const canvas = document.getElementById('gameCanvas');
      const ctx = canvas?.getContext?.('2d');
      // Đợi residents.js gắn hook xong (nếu có) để bọc khử trùng lặp chuẩn xác
      const resReady = !global.ResidentsEngine || Boolean(ctx?._residents25dHooked) || tries > 32;

      if (canvas && global.TownEngine && resReady) {
        registerWithTownEngine();
        installCleanOverlayDedupe();
        bindCanvasResidentClicks();
        observeRoomPanels();
        syncUnlockedCitizensAndWelcome();
        refreshRoomBudgetPanels();
      } else if (tries < 80) {
        setTimeout(() => waitReady(tries + 1), 60);
      }
    };
    waitReady();

    requestAnimationFrame(lifeLoop);
  }

  // Xuất API sạch ra global
  global.ResidentLifeEngine = {
    CONFIG: LIFE_CONFIG,
    RANK_BUDGET_CAPS,
    getStreetActors: () => streetActors,
    getRoomAffordability,
    applyFeeWaiver,
    applyPoliteEviction,
    showDialogue: showCozyDialogue,
    closeDialogue: closeCozyDialogue,
    refreshRoomBudgetPanels,
    syncNow: syncUnlockedCitizensAndWelcome,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResidentLife);
  } else {
    initResidentLife();
  }
})(window);
