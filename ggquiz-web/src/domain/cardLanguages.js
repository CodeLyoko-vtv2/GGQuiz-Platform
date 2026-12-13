/** Ngôn ngữ và định nghĩa của thẻ ghi nhớ 1:n (hàm thuần túy). */
import { getLanguageLabel, resolveBrowserLanguage } from "../data/languages";
import { t } from "../i18n";

export const MAX_TARGET_LANGUAGES = 4;
export const ALL_TARGETS = "all";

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

export const languageName = (code, fallback = "") =>
  code ? getLanguageLabel(code, { placeholder: fallback || code }) : fallback;

/** Nhãn ngắn của một cột định nghĩa: tên ngôn ngữ, hoặc "Định nghĩa". */
export const definitionName = (code, index, count) =>
  languageName(code, count > 1 ? t("Định nghĩa {value}", { value: index + 1 }) : t("Định nghĩa"));

/** Nhãn tiêu đề: "Định nghĩa · Tiếng Hàn". */
export const definitionLabel = (code, index, count) =>
  code ? t("Định nghĩa · {languageName}", { languageName: languageName(code) }) : definitionName(code, index, count);

/** Mã gửi cho bộ đọc; chưa khai báo thì để bộ đọc tự nhận diện. */
export const speechLang = (code) => code || "auto";

/**
 * Định nghĩa dùng khi luyện tập: một cột (`choice` là số thứ tự) hoặc tất cả (ALL_TARGETS),
 * mỗi ngôn ngữ một dòng. `labelled` thêm tên ngôn ngữ trước từng dòng.
 */
export function practiceDefinition(card, targets, choice, { labelled = false } = {}) {
  const definitions = definitionsOf(card);
  if (choice !== ALL_TARGETS) return definitions[choice] || "";
  return definitions
    .map((value, index) => {
      if (!value || !labelled || targets.length < 2) return value;
      return `${definitionName(targets[index], index, targets.length)}: ${value}`;
    })
    .filter(Boolean)
    .join("\n");
}

/** Cặp ngôn ngữ đề xuất khi tạo học phần mới: học tiếng Anh, nghĩa theo ngôn ngữ trình duyệt. */
export function defaultLanguages() {
  const browser = resolveBrowserLanguage("vi");
  return { sourceLanguage: "en", targetLanguages: [browser === "en" ? "vi" : browser] };
}
