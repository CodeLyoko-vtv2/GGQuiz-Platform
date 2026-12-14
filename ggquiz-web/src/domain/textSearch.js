/** Lọc tại chỗ: không phân biệt hoa thường và dấu, gõ "tieng han" vẫn ra "Tiếng Hàn". */
export function fold(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/đ/gi, "d")
    .toLowerCase();
}

/**
 * Hàm kiểm tra cho một chuỗi tìm: mọi từ đã gõ đều có trong ít nhất một trường.
 * Chuỗi trống thì mục nào cũng khớp.
 */
export function matcher(query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return (...fields) => {
    if (!words.length) return true;
    const haystack = fold(fields.filter(Boolean).join(" "));
    return words.every((word) => haystack.includes(word));
  };
}

/** Các trường tên tác giả của một mục. */
export const authorFields = (user) => [user?.displayName, user?.username ? `@${user.username}` : ""];
