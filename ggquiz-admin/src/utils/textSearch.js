/** Chữ để so khi tìm: bỏ dấu tiếng Việt, đ → d, chữ thường, gộp khoảng trắng. */
export const fold = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** `text` có chứa `query` không, bỏ qua dấu và chữ hoa / thường. Từ khóa rỗng thì luôn đúng. */
export const matchesText = (text, query) => !fold(query) || fold(text).includes(fold(query));
