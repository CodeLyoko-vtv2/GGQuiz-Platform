// Ô "Sắp xếp" của các trang danh sách. Danh sách được tải về đủ (không phân trang) nên sắp xếp
// ngay ở trình duyệt. Khóa không có trong COMPARATORS thì giữ nguyên thứ tự máy chủ trả về.
import { intlLocale, t } from "../i18n";
import { compareGrades } from "./bookGrades";

const time = (value) => Date.parse(value) || 0;
const most = (read) => (a, b) => read(b) - read(a);
const chain =
  (...comparators) =>
  (a, b) =>
    comparators.reduce((result, compare) => result || compare(a, b), 0);

const newest = most((item) => time(item.createdAt));
const byName = (a, b) =>
  String(a.title ?? a.name ?? "").localeCompare(String(b.title ?? b.name ?? ""), intlLocale(), {
    sensitivity: "base",
    numeric: true,
  });
const progress = (item) => (item.itemCount ? (item.completedCount || 0) / item.itemCount : 0);

const COMPARATORS = {
  newest,
  name: byName,
  views: chain(most((item) => item.viewCount || 0), most((item) => item.saveCount || 0), newest),
  saves: chain(most((item) => item.saveCount || 0), newest),
  attempts: chain(most((item) => item.attemptCount || 0), newest),
  books: chain(most((item) => item.bookCount || 0), byName),
  progress: chain(most(progress), most((item) => item.completedCount || 0), newest),
  // Sách: lớp nhỏ trước, "Đại học", rồi các khối lớp tự nhập theo A → Z; cùng khối thì theo tên
  grade: chain((a, b) => compareGrades(a.grade, b.grade), byName),
};

// Cách xếp cần dữ liệu đi kèm thay vì chỉ đọc từ mục: `context` là phần dữ liệu đó
const CONTEXT_COMPARATORS = {
  // `rank`: Map<id, vị trí trong lịch sử mở>; mục chưa mở lần nào đứng sau, mới tạo trước
  recent: ({ rank }) => {
    const place = (item) => rank?.get(item.id) ?? Number.MAX_SAFE_INTEGER;
    return chain((a, b) => place(a) - place(b), newest);
  },
};

export function sortItems(items, key, context) {
  const compare = CONTEXT_COMPARATORS[key]?.(context || {}) ?? COMPARATORS[key];
  return compare ? [...items].sort(compare) : items;
}

const NEWEST = { key: "newest", get label() { return t("Mới nhất"); } };
const RECENT = { key: "recent", get label() { return t("Gần đây"); } };
const NAME = { key: "name", get label() { return t("Tên A→Z"); } };
const VIEWS = { key: "views", get label() { return t("Xem nhiều nhất"); } };
const SAVES = { key: "saves", get label() { return t("Lưu nhiều nhất"); } };
const ATTEMPTS = { key: "attempts", get label() { return t("Thi nhiều nhất"); } };
const PROGRESS = { key: "progress", get label() { return t("Tiến độ cao nhất"); } };
const BOOKS = { key: "books", get label() { return t("Nhiều sách nhất"); } };

// Bộ lọc theo lịch sử có thứ tự riêng của nó, đứng đầu danh sách lựa chọn. Với bộ thẻ và bí kíp,
// "Gần đây" là một cách sắp xếp; ở kệ sách và hành trang nó là một lựa chọn của ô "Hiển thị"
const HISTORY = {
  saved: { key: "default", get label() { return t("Mới lưu"); } },
  recent: { key: "default", get label() { return t("Xem gần đây"); } },
  taken: { key: "default", get label() { return t("Thi gần đây"); } },
  hosted: { key: "default", get label() { return t("Mở phòng gần đây"); } },
};
const withHistory = (filter, options) => (HISTORY[filter] ? [HISTORY[filter], ...options] : options);

export const deckSortOptions = (filter) => withHistory(filter, [NEWEST, RECENT, VIEWS, SAVES, NAME]);
export const examSortOptions = (filter) => withHistory(filter, [NEWEST, RECENT, ATTEMPTS, SAVES, NAME]);

export const backpackSortOptions = (filter) => withHistory(filter, [NEWEST, PROGRESS, NAME]);

// Chỉ lưới đầy đủ mới xếp kệ theo số sách: mục đã lưu / gần đây lẫn cả sách lẻ
export const shelfSortOptions = (filter) =>
  filter === "all" ? [NEWEST, BOOKS, NAME] : withHistory(filter, [NEWEST, NAME]);

export const BOOK_SORT_OPTIONS = [
  { key: "grade", get label() { return t("Theo lớp"); } },
  NEWEST,
  NAME,
];

/** Sách ngoài một kệ cụ thể (cửa sổ "Trang bị"): "Tất cả" xếp theo lớp, lịch sử có thứ tự riêng. */
export const bookSortOptions = (filter) => (filter === "all" ? BOOK_SORT_OPTIONS : withHistory(filter, [NEWEST, NAME]));

/** Lựa chọn đang có hiệu lực: chưa chọn, hoặc bộ lọc này không có lựa chọn đó, thì lấy cái đầu. */
export const activeSort = (options, chosen) =>
  options.some((option) => option.key === chosen) ? chosen : options[0].key;
