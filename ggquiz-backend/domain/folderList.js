// Luật của danh sách hành trang theo bộ lọc "Hiển thị". Thuần túy, không đọc ghi cơ sở dữ liệu.
const { HttpError } = require("../services/httpError");

// all: của mình + công khai của người khác + đã lưu; created: của mình; saved: người khác đã lưu; recent: đã mở
const FILTERS = ["all", "created", "saved", "recent"];

function readFilter(raw) {
  const filter = String(raw || "all").toLowerCase();
  if (!FILTERS.includes(filter)) {
    throw new HttpError(400, `Bộ lọc không hợp lệ. Dùng: ${FILTERS.join(", ")}`);
  }
  return filter;
}

/**
 * Gộp hành trang với được xem trực tiếp (của mình, công khai) và hành trang đã lưu mà còn xem được,
 * mỗi hành trang một lần, mới sửa gần nhất đứng trước.
 */
function mergeFolders(reachable, saved, canOpen) {
  const unique = new Map(reachable.map((folder) => [folder.id, folder]));
  for (const folder of saved) if (canOpen(folder)) unique.set(folder.id, folder);
  return [...unique.values()].sort((a, b) => b.updatedAt - a.updatedAt || b.id - a.id);
}

module.exports = { FILTERS, readFilter, mergeFolders };
