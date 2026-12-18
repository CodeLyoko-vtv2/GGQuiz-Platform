// Xóa tài khoản: từ khóa xác nhận và thời gian khôi phục. Khớp backend domain/accountDeletion.js.
export const DELETE_GRACE_DAYS = 7;
export const DELETE_CONFIRM_WORD = "XÓA TÀI KHOẢN";

const fold = (text) =>
  String(text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();

/** Gõ đúng từ khóa (không phân biệt hoa thường, dấu và khoảng trắng thừa). */
export const deleteConfirmMatches = (text) => fold(text) === fold(DELETE_CONFIRM_WORD);
