/**
 * Nội dung "Hướng dẫn sử dụng": một nguồn cho hộp thoại hướng dẫn (GuideModal) và trang /help.
 * Gọi `guideSections()` lúc vẽ để t() theo ngôn ngữ đang chọn. Số liệu (XP, giá, hạn mức) phải khớp
 * backend domain/rewards.js, ranks.js, shop.js, companions.js; đổi luật thì sửa cả ở đây.
 */
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";

const item = (title, text) => ({ title, text });

export function guideSections() {
  return [
    {
      id: "start",
      title: t("Bắt đầu nhanh"),
      intro: t("GGQuiz là nền tảng học ngoại ngữ và luyện thi đa tiện ích dành cho mọi người học: học liệu là thẻ bài, đề là bí kíp, lộ trình là hành trang, và luôn có Siêu thú hộ mệnh bên cạnh."),
      items: [
        item(t("Tài khoản và mã OTP"), t("Đăng ký bằng email thật. GGQuiz gửi thư xác nhận gồm mã 6 chữ số và một liên kết (hiệu lực 24 giờ): nhập mã ở trang Xác nhận email hoặc bấm liên kết để kích hoạt tài khoản. Chưa nhận được thư thì kiểm tra mục Thư rác/Spam hoặc bấm Gửi lại.")),
        item(t("Thanh đầu trang"), t("Ô tìm kiếm, Nạp GGCoin, số dư, Cửa hàng, nút la bàn mở hướng dẫn, rồi cụm nút nhanh: Âm thanh, Sáng / Tối và Phong cách. Nút Phong cách chuyển lần lượt qua mọi phong cách rồi quay lại phong cách đầu.")),
        item(t("Âm thanh"), t("Nút loa mở bảng âm thanh: tắt / bật tất cả trong một chạm, hoặc chỉnh riêng tiếng hiệu ứng, giọng Siêu thú hộ mệnh và nhạc nền.")),
        item(t("Chế tạo nhanh"), t("Từ thanh bên, tạo bộ thẻ, bí kíp hay hành trang mới. Cả ba đều có thể tự soạn hoặc nhờ Siêu thú hộ mệnh tạo tự động từ chủ đề hay tài liệu.")),
      ],
    },
    {
      id: "hall",
      title: FEATURES.home.label,
      intro: t("Trang chủ sau khi đăng nhập: bảng xếp hạng người học và các bảng học liệu được yêu thích."),
      items: [
        item(t("Bục vinh quang và bảng xếp hạng"), t("Ba người dẫn đầu đứng trên bục, từ hạng 4 trở đi là danh sách cuộn. Chọn Mọi thời đại hoặc Tuần này (XP kiếm từ thứ Hai, giờ Việt Nam).")),
        item(t("Tìm người chơi"), t("Gõ chính xác @username để bay tới vị trí của người đó trong bảng.")),
        item(t("Bảng phổ biến"), t("Năm bảng tối đa 10 mục: bộ thẻ, bí kíp, kệ sách, sách và hành trang, xếp theo lượt hoàn thành, lượt xem, lượt lưu và chia sẻ. Đổi giữa Mọi thời đại và Thịnh hành 7 ngày.")),
      ],
    },
    {
      id: "decks",
      title: FEATURES.decks.label,
      intro: t("Mỗi bộ thẻ là một xấp bài: một thuật ngữ đi cùng 1 đến 4 định nghĩa, mỗi ô có thể kèm ảnh."),
      items: [
        item(t("Tạo bộ thẻ"), t("Chọn ngôn ngữ nguồn và tối đa 4 ngôn ngữ đích, rồi nhập tay, dán hàng loạt hay nhập kèm nhiều ảnh. Ảnh tìm theo phong cách (minh họa, ảnh thực tế, biểu tượng), tải lên, dán liên kết hoặc nhờ AI vẽ.")),
        item(t("Học bằng xấp bài"), t("Bấm vào xấp hoặc nhấn Space để xòe các lá: thuật ngữ và từng định nghĩa. Mũi tên trái / phải đổi thẻ, phím 1 đến 5 đọc to lá tương ứng.")),
        item(t("Phân loại"), t("Chọn chế độ Phân loại để quẹt từng thẻ sang Đã biết hoặc Đang học (phím mũi tên hoặc kéo), rồi học lại riêng những thẻ chưa thuộc.")),
        item(t("Bốn trò chơi kỹ năng"), t("Chiến Cơ Huyền Thoại luyện nói, Javalorant luyện nghe, Phong Thần Kiếm luyện viết, Đấu Trường Bài Ma Thuật luyện đọc. Mỗi trò mở khóa bằng một Chìa khóa hoặc gói VIP.")),
      ],
    },
    {
      id: "scrolls",
      title: FEATURES.scrolls.label,
      intro: t("Bí kíp là đề luyện tập. Rê chuột lên cuộn để mở, bấm vào để xem chi tiết."),
      items: [
        item(t("Tạo bí kíp"), t("Tự soạn với 10 dạng câu hỏi, hoặc nhờ Siêu thú hộ mệnh: dán tài liệu dài, tệp hay liên kết, Siêu thú nhận diện từng câu (kể cả đề trên 50 câu) và hiện tiến độ Đã nhận diện N/M câu.")),
        item(t("Thi thử"), t("Chấm điểm ngay sau khi nộp, không lưu bài làm. Đạt từ 50% số điểm thì nhận XP.")),
        item(t("Tổ chức thi"), t("Mở một bí kíp của bạn rồi bấm Tổ chức thi để có mã phòng. Chỉ bắt đầu khi đã có thí sinh; phòng tự kết thúc khi người cuối cùng nộp bài.")),
      ],
    },
    {
      id: "live",
      title: t("Quy định thi thật"),
      intro: t("Phòng thi thật có giám sát để kết quả công bằng. Thi thử không áp dụng các quy định này."),
      items: [
        item(t("Chống sao chép"), t("Trong phòng thi không chọn, sao chép, cắt, in hay mở menu chuột phải được; chỉ dán được chữ đã chép từ chính ô trả lời của bạn.")),
        item(t("Khóa thanh bên AI và tiện ích"), t("Mở thanh bên của trình duyệt hay tiện ích AI, dịch trang, rời khỏi bài thi quá 1,5 giây hoặc để khung lạ chèn vào trang sẽ khóa đề thi. Mỗi lần khóa là một cảnh báo gửi tới giám thị; đóng nguyên nhân là đề mở lại.")),
        item(t("Một phòng thi mỗi tài khoản"), t("Mỗi tài khoản chỉ tổ chức hoặc tham gia một phòng chưa kết thúc tại một thời điểm. Muốn vào phòng khác, hãy hoàn tất hoặc rời phòng hiện tại.")),
        item(t("Nộp bài và phúc khảo"), t("Trước khi nộp, GGQuiz liệt kê câu còn bỏ trống theo từng phần. Sau khi có kết quả, đánh dấu các câu cần phúc khảo kèm lý do rồi gửi một lần duy nhất cho cả bài.")),
      ],
    },
    {
      id: "library",
      title: FEATURES.library.label,
      intro: t("Kho sách giáo khoa và tài liệu số hóa, xếp trên các kệ sách."),
      items: [
        item(t("Kệ và sách"), t("Rê chuột lên tủ để sách nghiêng ra, bấm để vào trong kệ. Trong kệ lọc theo khối lớp và tìm theo tên.")),
        item(t("Đọc sách"), t("Sách mở như cuốn sách thật: hai trang trên màn hình rộng, một trang trên điện thoại. Gõ số trang để tới thẳng trang đó.")),
        item(t("Lời giải tương tác"), t("Đến trang có lời giải, bấm Xem lời giải mục này để làm bài tập, nghe và xem đáp án kèm giải thích.")),
        item(t("Lưu và tra từ"), t("Lưu kệ hoặc sách để mở nhanh ở Hiển thị: Đã lưu. Gặp từ lạ thì mở Bánh mì chuyển ngữ từ thanh bên.")),
      ],
    },
    {
      id: "inventory",
      title: FEATURES.inventory.label,
      intro: t("Mỗi hành trang là một chiếc balo gom học liệu thành bản đồ các chặng dẫn tới kho báu."),
      items: [
        item(t("Tạo và trang bị"), t("Tạo hành trang rồi bấm Trang bị để thêm bộ thẻ, trò chơi kỹ năng, bí kíp hay một khoảng trang sách. Mỗi món là một chặng.")),
        item(t("Tạo tự động"), t("Chọn Tạo tự động bằng Siêu thú: Siêu thú đề xuất tên, mô tả và các chặng từ dễ đến khó, dùng học liệu bạn có hoặc soạn mới. Chưa lưu gì cho tới khi bạn đồng ý.")),
        item(t("Khóa tuần tự"), t("Các chặng mở lần lượt: chặng đầu mở sẵn, chặng sau chỉ mở khi chặng trước hoàn thành.")),
        item(t("Hoàn thành thực tế"), t("Không có nút đánh dấu tay. Chặng được tính khi: học hết 100% bộ thẻ, chiến thắng trò chơi kỹ năng, đạt từ 8.0 điểm khi thi thử bí kíp, hoặc đọc tới trang đích của sách.")),
      ],
    },
    {
      id: "companion",
      title: FEATURES.assistant.label,
      intro: t("Linh thú AI đồng hành ở góc phải màn hình: trả lời câu hỏi, soạn học liệu và nhắc bạn học."),
      items: [
        item(t("Bong bóng hội thoại Manga"), t("Siêu thú nói bằng bong bóng kiểu truyện tranh, từ thì thầm tới la hét tùy nội dung. Gõ hoặc nói câu hỏi ngay ở bong bóng; bấm Xem đầy đủ để mở khung trò chuyện lớn.")),
        item(t("Năng lượng và chế độ Ngủ mơ"), t("Mỗi câu trả lời tốn 1 năng lượng, cứ 2 phút hồi 1. Hết năng lượng, Siêu thú ngủ và kể giấc mơ; chờ hồi lại hoặc dùng Cường hóa để thức dậy.")),
        item(t("Nâng cấp, Tăng sao, Cường hóa"), t("Nâng cấp (tối đa cấp 60) làm câu trả lời sâu hơn; Tăng sao (tối đa 10 sao) nâng sức chứa năng lượng; Cường hóa 24 giờ hoặc 7 ngày cho cấp tối đa và năng lượng không giới hạn.")),
        item(t("Hợp thể và Tách rời"), t("Ghép đúng 5 Siêu thú vào 5 vị trí Đầu, Tay phải, Tay trái, Chân phải, Chân trái để thành một Gattai: giữ mọi chuyên môn, thưởng học tập cao hơn, hồi năng lượng nhanh hơn. Tách rời bất cứ lúc nào để lấy lại 5 Siêu thú.")),
        item(t("Ấp trứng và luyện hội thoại"), t("Ấp trứng trong lồng ấp và chăm mỗi ngày để nở Siêu thú mới. Luyện hội thoại là cuộc gọi bằng giọng nói theo tình huống, có sửa câu và lưu thành bộ thẻ.")),
      ],
    },
    {
      id: "translator",
      title: FEATURES.translator.label,
      intro: t("Từ điển và máy dịch mở từ thanh bên."),
      items: [
        item(t("Bốn cách dịch"), t("Dịch văn bản, hình ảnh, tài liệu hoặc cả trang web. Mỗi bên có ba ô ngôn ngữ nhanh; chọn ngôn ngữ đích thì mới bắt đầu dịch.")),
      ],
    },
    {
      id: "planner",
      title: FEATURES.schedule.label,
      intro: t("Lịch học, nhắc việc và điểm danh hằng ngày."),
      items: [
        item(t("Lịch và múi giờ"), t("Tạo sự kiện, lặp lại theo tuần hay tháng và thêm học liệu vào lịch từ menu ⋯. Đổi múi giờ hiển thị trong Cài đặt lịch.")),
        item(t("Điểm danh và rương"), t("Điểm danh mỗi ngày (giờ Việt Nam) nhận 15 GGCoin. Chuỗi 21 ngày có rương ở ngày 5, 12 và 21; điểm danh đúng ngày sinh nhật được thêm rương sinh nhật. Tỉ lệ rơi đồ hiện công khai trên từng rương.")),
      ],
    },
    {
      id: "shop",
      title: t("Cửa hàng & Nạp GGCoin"),
      intro: t("GGCoin là tiền trong GGQuiz, kiếm được khi học hoặc nạp qua cổng thanh toán."),
      items: [
        item(t("Kiếm GGCoin"), t("Mỗi lần nhận XP bạn được thêm GGCoin bằng 40% số XP đó, cộng 15 GGCoin mỗi lần điểm danh và 50 GGCoin mỗi lần lên rank.")),
        item(t("Nạp GGCoin"), t("Nạp qua cổng thanh toán; lần nạp đầu được gấp đôi GGCoin. Người dưới 18 tuổi được nạp tối đa 100.000đ mỗi ngày và 300.000đ mỗi tháng. Gặp sự cố thì bấm Kiểm tra trạng thái giao dịch.")),
        item(t("Mua gì"), t("Chìa khóa (800 GGCoin) mở một trò chơi kỹ năng; Siêu thú, trứng, lồng ấp, Bùa Đóng Băng Trứng; khung avatar, hiệu ứng bệ đứng và phụ kiện ở tab Trang trí; gói VIP 1 đến 3 không quảng cáo và kèm quà.")),
      ],
    },
    {
      id: "ranks",
      title: t("Rank, khung avatar và XP"),
      intro: t("Học đều đặn để nhận XP, lên rank và mở khóa agent mới."),
      items: [
        item(t("Lộ trình rank"), t("10 rank: Sắt (0 XP), Đồng (300), Bạc (800), Vàng (1.600), Bạch Kim (2.800), Lục Bảo (4.500), Kim Cương (7.000), Cao Thủ (10.500), Đại Cao Thủ (15.000), Thách Đấu (21.000).")),
        item(t("Cách kiếm XP"), t("Tạo bộ thẻ 25 XP, học hết bộ thẻ 30, tạo bí kíp 35, thi thử đạt từ 50% 25, tạo hành trang 30, xong một chặng 15, hoàn thành hành trang 80, đọc hết sách 50, luyện hội thoại 25. Mỗi loại có giới hạn số lần trong ngày.")),
        item(t("Lượt lưu từ người khác"), t("Khi người khác lưu bộ thẻ, bí kíp hay hành trang của bạn, bạn nhận thêm XP ở các mốc 5, 15, 30, 50, 100 lượt lưu và mỗi 100 lượt sau đó.")),
        item(t("Khung avatar"), t("Ảnh đại diện là chân dung agent bạn chọn trong khung của rank hiện tại. Khung trang trí mua ở Cửa hàng sẽ thay khung rank khi bạn trang bị.")),
      ],
    },
    {
      id: "account",
      title: t("Tài khoản & hỗ trợ"),
      intro: t("Cài đặt, quyền riêng tư và cách liên hệ GGQuiz."),
      items: [
        item(t("Cài đặt"), t("Trong menu ảnh đại diện: hồ sơ, ngôn ngữ giao diện, giao diện, âm thanh, đổi mật khẩu và xóa tài khoản (khôi phục được nếu đăng nhập lại trong 7 ngày).")),
        item(t("Báo cáo và góp ý"), t("Trung tâm trợ giúp có biểu mẫu báo cáo vi phạm kèm ảnh minh chứng và biểu mẫu phản hồi, góp ý.")),
        item(t("Cookie và quảng cáo"), t("Bấm Thay đổi lựa chọn cookie ở chân trang để chọn lại giữa quảng cáo cá nhân hóa và chỉ cookie thiết yếu.")),
      ],
    },
  ];
}
