// Lý do cảnh báo gian lận trong phòng thi thật. Hàm thuần túy.
// Web đặt nhãn hiển thị ở ggquiz-web/src/domain/proctorGuard.js (PROCTOR_REASONS); thêm lý do thì sửa cả hai.

const PROCTOR_REASONS = Object.freeze([
  "fullscreen", // thoát toàn màn hình
  "tab", // chuyển tab / thu nhỏ cửa sổ
  "sidebar", // thanh bên AI hoặc công cụ hỗ trợ làm hẹp vùng hiển thị
  "focus", // cửa sổ mất tiêu điểm (bấm sang thanh bên, ứng dụng khác)
  "devtools", // công cụ nhà phát triển
  "translate", // trình duyệt dịch trang đề
  "framed", // đề bị nhúng trong khung của trang khác
]);

const LOCK_REASONS = new Set(["sidebar", "focus", "devtools", "translate", "framed"]);

/** Lý do hợp lệ, hoặc "tab" cho dữ liệu cũ / lạ (ứng dụng cũ chỉ báo khi rời tab hoặc toàn màn hình). */
function readProctorReason(raw) {
  const reason = String(raw || "").trim().toLowerCase();
  return PROCTOR_REASONS.includes(reason) ? reason : "tab";
}

/** Trạng thái khóa gửi kèm nhịp tim: một lý do khóa hợp lệ, hoặc null khi đề đang mở. */
function readLockReason(raw) {
  const reason = String(raw || "").trim().toLowerCase();
  return LOCK_REASONS.has(reason) ? reason : null;
}

module.exports = { PROCTOR_REASONS, readProctorReason, readLockReason };
