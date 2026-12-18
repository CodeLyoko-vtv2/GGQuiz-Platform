import { t } from "./index";
import type { FieldError } from "../domain/authForm";

/** Mã lỗi ô nhập (domain/authForm) thành câu đã dịch. */
export function fieldErrorText(code: FieldError): string {
  switch (code) {
    case "emailRequired": return t("Vui lòng nhập email.");
    case "emailInvalid": return t("Email không hợp lệ. Ví dụ đúng: ten@gmail.com");
    case "passwordRequired": return t("Vui lòng nhập mật khẩu.");
    case "passwordShort": return t("Mật khẩu phải có ít nhất 6 ký tự.");
    case "passwordLong": return t("Mật khẩu quá dài (tối đa 72 ký tự).");
    case "usernameRequired": return t("Vui lòng nhập tên người dùng.");
    case "usernameLength": return t("Tên người dùng phải từ 3 đến {USERNAME_MAX} ký tự.", { USERNAME_MAX: 30 });
    case "usernameChars": return t("Chỉ dùng chữ không dấu a-z, số, dấu _ và dấu chấm; bắt đầu và kết thúc bằng chữ hoặc số.");
    case "usernameDots": return t("Không được có hai dấu chấm liền nhau.");
    case "nameShort": return t("Tên hiển thị cần ít nhất 2 ký tự.");
    case "nameLong": return t("Tên hiển thị tối đa 80 ký tự.");
    case "dobRequired": return t("Vui lòng nhập ngày sinh.");
    case "dobInvalid": return t("Ngày sinh không hợp lệ. Nhập theo dạng năm-tháng-ngày, ví dụ 2005-08-21.");
    case "dobFuture": return t("Ngày sinh không thể ở tương lai.");
    case "codeInvalid": return t("Vui lòng nhập mã xác nhận gồm 6 chữ số.");
    default: return "";
  }
}
