// Bộ lọc trạng thái công bố, dùng chung cho trang Kệ sách và Sách.
export const STATUS_OPTIONS = [
  { value: "", label: "Mọi trạng thái" },
  { value: "true", label: "Đang công bố" },
  { value: "false", label: "Bản nháp" },
];

/** Giá trị lọc "" (mọi trạng thái), "true" hoặc "false" có khớp với `isPublished` không. */
export const matchesStatus = (isPublished, status) => !status || String(Boolean(isPublished)) === status;
