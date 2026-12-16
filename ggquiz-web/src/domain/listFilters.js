// Ô "Hiển thị" của các trang danh sách (bộ thẻ, bí kíp, kệ sách, sách, hành trang), một nơi duy nhất.
// Trang danh sách và cửa sổ "Trang bị" của hành trang cùng dùng các danh sách này.
import { t } from "../i18n";

export const LIBRARY_FILTERS = [
  { key: "all", get label() { return t("Tất cả"); } },
  { key: "created", get label() { return t("Đã tạo"); } },
  { key: "saved", get label() { return t("Đã lưu"); } },
];

/** Lịch sử đã mở: là một lựa chọn "Hiển thị" ở kệ sách và hành trang (bộ thẻ, bí kíp xếp ở ô "Sắp xếp"). */
export const RECENT_FILTER = { key: "recent", get label() { return t("Gần đây"); } };

const without = (key) => LIBRARY_FILTERS.filter((option) => option.key !== key);

export const DECK_FILTERS = LIBRARY_FILTERS;

// Hai bộ lọc cuối chỉ có ở trang bí kíp, các thư viện khác không dùng
export const EXAM_FILTERS = [
  ...LIBRARY_FILTERS,
  { key: "taken", get label() { return t("Đã thi thật"); } },
  { key: "hosted", get label() { return t("Đã tổ chức thi"); } },
];

// Kệ và sách do quản trị viên dựng nên không có "Đã tạo"
export const SHELF_FILTERS = [...without("created"), RECENT_FILTER];
export const BOOK_FILTERS = SHELF_FILTERS;

export const BACKPACK_FILTERS = [...LIBRARY_FILTERS, RECENT_FILTER];

export const filterKeys = (options) => options.map((option) => option.key);
