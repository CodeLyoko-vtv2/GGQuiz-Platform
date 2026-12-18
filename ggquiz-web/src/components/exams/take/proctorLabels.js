import { t } from "../../../i18n";

/** Nhãn ngắn của từng lý do cảnh báo (backend domain/proctor.js PROCTOR_REASONS), cho giám thị. */
export function proctorReasonLabel(reason) {
  switch (reason) {
    case "fullscreen":
      return t("Thoát toàn màn hình");
    case "tab":
      return t("Rời tab / thu nhỏ cửa sổ");
    case "sidebar":
      return t("Thanh bên AI / công cụ ngoài");
    case "focus":
      return t("Cửa sổ mất tiêu điểm");
    case "devtools":
      return t("Công cụ nhà phát triển");
    case "translate":
      return t("Dịch trang đề");
    case "framed":
      return t("Đề bị nhúng trong trang lạ");
    default:
      return t("Vi phạm quy chế");
  }
}

/** Hướng dẫn mở khóa theo lý do, cho thí sinh. */
export function proctorUnlockHint(reason) {
  switch (reason) {
    case "focus":
      return t("Cửa sổ phòng thi mất tiêu điểm trong khi vẫn đang hiển thị (thường do bấm sang thanh bên hoặc ứng dụng khác). Đóng chúng rồi bấm lại vào phòng thi.");
    case "translate":
      return t("Trình duyệt đang dịch trang đề. Hãy tắt dịch và chọn hiển thị bản gốc.");
    case "framed":
      return t("Phòng thi đang bị mở bên trong khung của một trang khác. Hãy mở GGQuiz trực tiếp trong một thẻ riêng.");
    default:
      return t("Vùng hiển thị của phòng thi bị thu hẹp: hãy đóng thanh bên của trình duyệt hoặc tiện ích (Sider, Monica, Copilot...) và công cụ nhà phát triển.");
  }
}

/** Thông báo ngắn khi một thao tác bị chặn trong phòng thi thật. */
export function proctorBlockedMessage(kind) {
  switch (kind) {
    case "paste":
      return t("Phòng thi thật không cho dán nội dung từ bên ngoài vào bài làm.");
    case "print":
    case "save":
      return t("Phòng thi thật không cho in hoặc lưu trang đề.");
    case "devtools":
    case "source":
      return t("Phòng thi thật không cho mở mã nguồn hay công cụ nhà phát triển.");
    case "widget":
      return t("Đã vô hiệu hóa một tiện ích bên ngoài vừa chèn vào phòng thi.");
    default:
      return t("Phòng thi thật không cho bôi đen hay sao chép nội dung đề thi.");
  }
}
