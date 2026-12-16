/**
 * Nội dung ba trang pháp lý (/legal/terms, /legal/privacy, /legal/minors). Gọi lúc vẽ để t() theo ngôn ngữ.
 * Mô tả đúng những gì hệ thống đang làm (dữ liệu lưu, bên thứ ba, hạn mức nạp); đổi tính năng thì sửa cả ở đây.
 */
import { t } from "../../i18n";

export const LEGAL_UPDATED = "2026-12-16";

const section = (heading, ...paragraphs) => ({ heading, paragraphs });

const DOCS = {
  terms: () => ({
    title: t("Điều khoản sử dụng"),
    intro: t("Khi tạo tài khoản hoặc sử dụng GGQuiz, bạn đồng ý với các điều khoản dưới đây. Vui lòng đọc kỹ trước khi sử dụng."),
    sections: [
      section(
        t("1. Tài khoản"),
        t("Bạn đăng ký bằng email thật và xác nhận bằng mã OTP gửi về email đó. Mỗi người chịu trách nhiệm giữ bí mật mật khẩu và mọi hoạt động diễn ra trên tài khoản của mình."),
        t("Tên hiển thị và tên người dùng không được mạo danh người khác, chứa nội dung xúc phạm hay vi phạm pháp luật.")
      ),
      section(
        t("2. Nội dung bạn tạo"),
        t("Bộ thẻ, bí kíp, hành trang và các nội dung khác bạn tạo vẫn thuộc về bạn. Khi đặt chế độ Công khai hoặc chia sẻ liên kết, bạn cho phép người khác xem và học nội dung đó trên GGQuiz."),
        t("Không đăng nội dung vi phạm bản quyền, sai lệch có chủ đích, bạo lực, khiêu dâm hay xâm phạm quyền riêng tư của người khác. Quản trị viên có thể ẩn nội dung hoặc khóa tài khoản vi phạm.")
      ),
      section(
        t("3. Thi trực tuyến"),
        t("Phòng thi thật có cơ chế giám sát: chặn sao chép, khóa đề khi phát hiện thanh bên hay tiện ích lạ và ghi nhận cảnh báo gửi cho người tổ chức. Cố tình lách các cơ chế này là vi phạm điều khoản."),
        t("Kết quả và phúc khảo do người tổ chức phòng thi quyết định; GGQuiz chỉ cung cấp công cụ.")
      ),
      section(
        t("4. GGCoin và thanh toán"),
        t("GGCoin là đơn vị ảo chỉ dùng trong GGQuiz, không quy đổi ra tiền và không chuyển nhượng. Giao dịch nạp được xử lý qua cổng thanh toán; GGQuiz không lưu thông tin thẻ của bạn."),
        t("Vật phẩm đã mua bằng GGCoin không hoàn lại, trừ khi có lỗi hệ thống được xác nhận.")
      ),
      section(
        t("5. Siêu thú hộ mệnh và AI"),
        t("Câu trả lời của Siêu thú được tạo bởi mô hình AI và có thể chưa chính xác. Hãy kiểm tra lại thông tin quan trọng, nhất là trước kỳ thi.")
      ),
      section(
        t("6. Chấm dứt và thay đổi"),
        t("Bạn có thể xóa tài khoản trong Cài đặt; tài khoản bị xóa vĩnh viễn sau 7 ngày nếu bạn không đăng nhập lại. GGQuiz có thể cập nhật điều khoản và sẽ ghi rõ ngày cập nhật ở đầu trang này.")
      ),
    ],
  }),

  privacy: () => ({
    title: t("Chính sách bảo mật"),
    intro: t("Chính sách này giải thích GGQuiz thu thập dữ liệu gì, dùng vào việc gì và bạn kiểm soát dữ liệu của mình ra sao."),
    sections: [
      section(
        t("1. Dữ liệu chúng tôi lưu"),
        t("Thông tin tài khoản: email, tên hiển thị, tên người dùng, ngày sinh và mật khẩu đã mã hóa. Nội dung bạn tạo, tiến độ học, điểm thi thử, XP, GGCoin và lịch sử giao dịch nạp."),
        t("Lịch học của Đồng hồ thời không được lưu ngay trên trình duyệt của bạn, không gửi lên máy chủ.")
      ),
      section(
        t("2. Mục đích sử dụng"),
        t("Vận hành tính năng học tập, tính XP và rank, xếp hạng, gửi email xác nhận và đặt lại mật khẩu, chống gian lận trong phòng thi và xử lý báo cáo vi phạm.")
      ),
      section(
        t("3. Ai nhìn thấy dữ liệu của bạn"),
        t("Hồ sơ công khai chỉ gồm tên hiển thị, @username, agent, rank và các nội dung bạn đặt Công khai. Email không bao giờ hiển thị cho người khác. Ngày sinh chỉ hiện khi bạn bật công khai."),
        t("Người tổ chức phòng thi thấy bài làm, điểm và cảnh báo giám sát của thí sinh trong phòng đó.")
      ),
      section(
        t("4. Dịch vụ bên thứ ba"),
        t("Nội dung bạn gửi cho Siêu thú hộ mệnh, bản dịch và đề soạn tự động được xử lý bởi dịch vụ AI của Google (Gemini). Thanh toán qua cổng thanh toán đối tác. Ảnh minh họa tìm từ các kho ảnh mở như Openverse, Wikimedia Commons, Iconify; ảnh vẽ bằng AI tạo qua Pollinations.")
      ),
      section(
        t("5. Cookie và quảng cáo"),
        t("GGQuiz dùng bộ nhớ trình duyệt để giữ phiên đăng nhập và lựa chọn giao diện. Quảng cáo chỉ được cá nhân hóa khi bạn chọn Chấp nhận tất cả; bạn đổi lại bất cứ lúc nào bằng nút Thay đổi lựa chọn cookie ở chân trang. Thành viên VIP không thấy quảng cáo.")
      ),
      section(
        t("6. Quyền của bạn"),
        t("Bạn có thể sửa thông tin hồ sơ, đổi chế độ hiển thị của từng nội dung và xóa tài khoản trong Cài đặt. Cần hỗ trợ thêm về dữ liệu cá nhân, hãy gửi yêu cầu qua Trung tâm trợ giúp.")
      ),
    ],
  }),

  minors: () => ({
    title: t("Chính sách bảo vệ người học dưới 18 tuổi"),
    intro: t("GGQuiz phục vụ nhiều học sinh, vì vậy chúng tôi áp dụng thêm các biện pháp bảo vệ cho người dưới 18 tuổi."),
    sections: [
      section(
        t("1. Giới hạn nạp tiền"),
        t("Tài khoản dưới 18 tuổi (hoặc chưa có ngày sinh) chỉ được nạp tối đa 100.000đ mỗi ngày và 300.000đ mỗi tháng. Hệ thống tự chặn các gói vượt hạn mức."),
        t("Phụ huynh nên cùng con quyết định trước mỗi lần nạp và có thể yêu cầu hỗ trợ qua Trung tâm trợ giúp khi phát hiện giao dịch ngoài ý muốn.")
      ),
      section(
        t("2. Quyền riêng tư mặc định"),
        t("Ngày sinh được ẩn mặc định. Email không bao giờ hiển thị công khai. Học sinh có thể đặt bộ thẻ, bí kíp và hành trang ở chế độ Riêng tư.")
      ),
      section(
        t("3. Nội dung và hành vi an toàn"),
        t("Mọi người có thể báo cáo tên, ảnh, học liệu hay hành vi không phù hợp kèm ảnh minh chứng. Quản trị viên xem xét, ẩn nội dung, cảnh cáo hoặc khóa tài khoản vi phạm.")
      ),
      section(
        t("4. Học lành mạnh"),
        t("Phần thưởng XP có giới hạn mỗi ngày để khuyến khích học đều thay vì học dồn. Phụ huynh và thầy cô nên đồng hành, nhắc các em nghỉ ngơi hợp lý giữa các buổi học.")
      ),
    ],
  }),
};

export const LEGAL_DOC_IDS = Object.keys(DOCS);
export const legalDoc = (id) => (DOCS[id] ? DOCS[id]() : null);

/** Các liên kết pháp lý, dùng cả ở chân trang đầy đủ và chân trang gọn của ứng dụng. */
export const legalLinks = () => [
  { to: "/legal/terms", label: t("Điều khoản sử dụng") },
  { to: "/legal/privacy", label: t("Chính sách bảo mật") },
  { to: "/legal/minors", label: t("Chính sách bảo vệ người học dưới 18 tuổi") },
];
