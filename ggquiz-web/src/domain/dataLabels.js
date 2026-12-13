/**
 * Giá trị tiếng Việt đã lưu trong cơ sở dữ liệu (khối lớp, môn, loại sách): giữ nguyên khi lưu
 * và so sánh, chỉ dịch lúc hiển thị. Giá trị người dùng tự nhập thì hiện đúng như đã nhập.
 */
import { msg, t } from "../i18n";

// Khai báo để từ điển có bản dịch cho các giá trị này
export const KNOWN_VALUES = [
  msg("Tất cả"),
  msg("Khác"),
  msg("Đại học"),
  msg("Tiếng Anh"),
  msg("Tiếng Pháp"),
  msg("Tiếng Đức"),
  msg("Tiếng Nga"),
  msg("Tiếng Trung"),
  msg("Tiếng Nhật"),
  msg("Tiếng Hàn"),
  msg("Tiếng Việt"),
  msg("Ngữ văn"),
  msg("Sách học sinh"),
  msg("Sách bài tập"),
  msg("Tài liệu"),
];

// Hạng đấu và huy hiệu là hằng số do backend trả về (controllers/userController.js)
export const RANK_VALUES = [
  msg("Sắt"),
  msg("Đồng"),
  msg("Bạc"),
  msg("Vàng"),
  msg("Bạch Kim"),
  msg("Kim Cương"),
  msg("Tân binh"),
  msg("Nhà sưu tập"),
  msg("Thí sinh"),
  msg("Xạ thủ"),
  msg("Cao thủ"),
  msg("Tạo tài khoản GGQuiz"),
  msg("Tạo 3 bộ thẻ"),
  msg("Tạo hoặc làm 1 bí kíp"),
  msg("Độ chính xác ≥ 80%"),
  msg("Đạt rank Vàng"),
];

export function gradeLabel(grade) {
  const number = /^Lớp (\d+)$/.exec(grade || "")?.[1];
  return number ? t("Lớp {number}", { number }) : t(grade);
}
