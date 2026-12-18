// Mã ngôn ngữ của bộ thẻ (en, vi, zh...) thành mã BCP 47 cho bộ đọc của điện thoại (expo-speech).
const SPEECH_LOCALES: Record<string, string> = {
  en: "en-US", vi: "vi-VN", zh: "zh-CN", ko: "ko-KR", ja: "ja-JP", fr: "fr-FR", de: "de-DE", es: "es-ES",
  it: "it-IT", ru: "ru-RU", th: "th-TH", pt: "pt-PT", id: "id-ID", ar: "ar-SA", hi: "hi-IN", tr: "tr-TR",
};

/** Rỗng hoặc "auto": để điện thoại tự chọn giọng mặc định. */
export function speechLocaleOf(code?: string | null): string | undefined {
  const key = String(code || "").toLowerCase();
  if (!key || key === "auto") return undefined;
  return SPEECH_LOCALES[key] ?? SPEECH_LOCALES[key.split(/[-_]/)[0]] ?? key;
}
