/**
 * Đọc dữ liệu một thẻ ghi nhớ 1:n (hàm thuần túy, không import gì: cả ggquiz-web lẫn ggquiz-mobile dùng).
 * `cardLanguages.js` giữ phần cần dịch / tên ngôn ngữ và export lại các hàm này nên đường import cũ vẫn chạy.
 */
export const MAX_TARGET_LANGUAGES = 4;

/** Định nghĩa theo thứ tự ngôn ngữ đích. Dữ liệu cũ chỉ có `definition`. */
export function definitionsOf(card) {
  const list = Array.isArray(card?.definitions) ? card.definitions : [];
  return list.length ? list : [card?.definition || ""];
}

/** Ảnh theo từng định nghĩa ("" là không có). Dữ liệu cũ chỉ có `image` của định nghĩa 1. */
export function definitionImagesOf(card) {
  const list = Array.isArray(card?.definitionImages) ? card.definitionImages : [];
  return list.length ? list : [card?.image || ""];
}

/** Mã ngôn ngữ đích của học phần; "" là học phần cũ chưa khai báo. */
export function targetLanguagesOf(studySet) {
  const list = Array.isArray(studySet?.targetLanguages) ? studySet.targetLanguages : [];
  return list.length ? list : [""];
}
