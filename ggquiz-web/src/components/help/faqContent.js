/** Câu hỏi thường gặp: dùng chung cho Landing (#faq) và trang /help. Gọi lúc vẽ để t() đổi theo ngôn ngữ. */
import { t } from "../../i18n";

export const faqItems = () => [
  {
    id: "free",
    question: t("GGQuiz có miễn phí không?"),
    answer: t("Có. Tạo tài khoản, tạo và học bộ thẻ, bí kíp, đọc sách trong Hầm ngục cổ ngữ, thi thử, tổ chức thi và trò chuyện với Siêu thú hộ mệnh đều miễn phí. GGCoin chỉ dùng cho phần thưởng thêm như mở trò chơi kỹ năng, Siêu thú mới và đồ trang trí."),
  },
  {
    id: "otp",
    question: t("Vì sao phải xác thực email bằng mã OTP?"),
    answer: t("Mã gồm 6 chữ số gửi về email giúp chắc chắn bạn là chủ hộp thư: không ai tạo tài khoản bằng email của bạn, và bạn luôn lấy lại được mật khẩu khi quên. Mã có hiệu lực 24 giờ và gửi lại được."),
  },
  {
    id: "coin",
    question: t("XP và GGCoin khác nhau thế nào?"),
    answer: t("XP đo công sức học tập và quyết định rank của bạn (Sắt tới Thách Đấu). Mỗi lần nhận XP bạn được thêm GGCoin bằng 40% số đó; GGCoin còn đến từ điểm danh, rương và lên rank. XP không bao giờ bị trừ khi tiêu GGCoin."),
  },
  {
    id: "companion",
    question: t("Siêu thú hộ mệnh làm được gì?"),
    answer: t("Siêu thú là trợ lý AI: giải thích từ vựng, ngữ pháp, soạn bộ thẻ và bí kíp từ tài liệu, tạo hành trang tự động và luyện hội thoại bằng giọng nói. Mỗi loài giỏi một chuyên môn; nâng cấp, tăng sao hoặc hợp thể 5 Siêu thú để mạnh hơn."),
  },
  {
    id: "live",
    question: t("Thi trực tuyến trên GGQuiz có công bằng không?"),
    answer: t("Phòng thi thật chặn sao chép, khóa đề khi mở thanh bên AI hay rời bài thi, báo từng cảnh báo cho giám thị và chỉ cho mỗi tài khoản ở một phòng tại một thời điểm. Sau khi có điểm, bạn gửi phúc khảo một lần cho cả bài."),
  },
];
