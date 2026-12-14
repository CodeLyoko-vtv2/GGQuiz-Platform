// Điểm xếp hạng "phổ biến" ở Đại sảnh huyền thoại. Hàm thuần túy.

const FORMULAS = {
  studyset: (m) => m.completions * 4 + m.saves * 3 + m.shares * 3 + m.views,
  exam: (m) => m.attempts * 3 + m.saves * 3 + m.downloads * 3 + m.shares * 3,
  bookshelf: (m) => m.books * 2 + m.shares * 4,
  textbook: (m) => m.finished * 4 + m.shares * 3 + m.views,
  folder: (m) => m.fullCompletions * 5 + m.stageCompletions * 2 + m.stages * 2,
};

const collator = new Intl.Collator("vi", { sensitivity: "base", numeric: true });

/** Điểm cao trước, bằng điểm thì theo tên A→Z. `items`: [{ id, title, metrics }]. */
function rankResources(type, items, limit = 10) {
  return items
    .map((item) => ({ ...item, score: FORMULAS[type](item.metrics) }))
    .sort((a, b) => b.score - a.score || collator.compare(a.title, b.title) || a.id - b.id)
    .slice(0, limit);
}

/** Bảng người học: XP cao trước (hạng suy ra từ XP nên cũng đúng thứ tự hạng), rồi tên A→Z. */
const comparePlayers = (a, b) => b.xp - a.xp || collator.compare(a.displayName, b.displayName) || a.id - b.id;

module.exports = { rankResources, comparePlayers };
