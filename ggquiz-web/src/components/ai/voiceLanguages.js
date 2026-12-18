// Ngôn ngữ nhập bằng giọng nói: lấy đúng danh sách của Từ điển, kèm mã vùng mà bộ nhận diện của
// trình duyệt cần.

import { ALL_LANGUAGES, LOCALES, POPULAR_LANGUAGES } from "../../data/languages";

const STORAGE_KEY = "ggquiz_ai_voice_lang";
export const DEFAULT_VOICE_LANG = "vi";

// Ngôn ngữ phổ biến đứng trước, giống ô chọn ngôn ngữ của Từ điển
export const VOICE_LANGUAGES = [
  ...POPULAR_LANGUAGES,
  ...ALL_LANGUAGES.filter((item) => !POPULAR_LANGUAGES.some((popular) => popular.code === item.code)),
].map((item) => ({
  code: item.code,
  locale: LOCALES[item.code] || item.code,
  // Không dùng {...item}: sẽ đóng băng tên theo ngôn ngữ lúc nạp module
  get name() {
    return item.name;
  },
}));

export function findVoiceLanguage(code) {
  return (
    VOICE_LANGUAGES.find((item) => item.code === code) ||
    VOICE_LANGUAGES.find((item) => item.code === DEFAULT_VOICE_LANG)
  );
}

export function savedVoiceLang() {
  try {
    // Bản trước lưu cả mã vùng ("en-US")
    const saved = String(localStorage.getItem(STORAGE_KEY) || "").split("-")[0];
    return findVoiceLanguage(saved).code;
  } catch {
    return DEFAULT_VOICE_LANG;
  }
}

export function saveVoiceLang(code) {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch (error) {
    console.warn("Không lưu được ngôn ngữ nhận giọng nói:", error);
  }
}
