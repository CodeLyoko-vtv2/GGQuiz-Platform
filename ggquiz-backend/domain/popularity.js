// Thứ tự "phổ biến" ở Đại sảnh huyền thoại. Hàm thuần túy.

// Chỉ số của từng bảng theo thứ tự ưu tiên: so lần lượt từ trái sang, chỉ số trước bằng nhau mới xét
// chỉ số sau; bằng hết thì theo tên A→Z.
const PRIORITY = {
  studyset: ["completions", "views", "saves", "shares"],
  exam: ["attempts", "downloads", "views", "saves", "shares"],
  bookshelf: ["books", "views", "saves", "shares"],
  textbook: ["finished", "views", "saves", "shares"],
  folder: ["completions", "views", "saves", "shares"],
};

const collator = new Intl.Collator("vi", { sensitivity: "base", numeric: true });

/** `items`: [{ id, title, metrics }]. */
function rankResources(type, items, limit = 10) {
  const keys = PRIORITY[type];
  const compare = (a, b) => {
    for (const key of keys) {
      const difference = b.metrics[key] - a.metrics[key];
      if (difference) return difference;
    }
    return collator.compare(a.title, b.title) || a.id - b.id;
  };
  return [...items].sort(compare).slice(0, limit);
}

module.exports = { PRIORITY, rankResources };
