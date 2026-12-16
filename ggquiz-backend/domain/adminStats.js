// Quy tắc thuần cho bảng Top của trang tổng quan quản trị.

/** Gộp nhiều danh sách id theo thứ tự ưu tiên, bỏ trùng, tối đa `limit` id. */
function mergeTop(lists, limit) {
  const seen = new Set();
  for (const list of lists) {
    for (const id of list) {
      if (seen.size >= limit) return [...seen];
      seen.add(id);
    }
  }
  return [...seen];
}

module.exports = { mergeTop };
