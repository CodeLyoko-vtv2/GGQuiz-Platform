// Chuẩn hóa phản hồi gợi ý của máy chủ / AI thành danh sách chuỗi hoặc { text, translation }.
// Hàm thuần túy (kiểm thử: test/editorHelpers.test.js).

/** Gợi ý thuật ngữ / định nghĩa trong trình soạn bộ thẻ: tối đa 3 chuỗi. */
export function normalizeSuggestions(payload) {
  if (payload == null) return [];
  const raw = Array.isArray(payload)
    ? payload
    : Array.isArray(payload.suggestions)
      ? payload.suggestions
      : Array.isArray(payload.data)
        ? payload.data
        : typeof payload === "string"
          ? (() => {
              try {
                const parsed = JSON.parse(payload);
                return Array.isArray(parsed) ? parsed : [];
              } catch {
                return payload
                  .split(/\r?\n|,/)
                  .map((line) => line.trim())
                  .filter(Boolean);
              }
            })()
          : [];

  return raw
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (item && typeof item === "object") {
        return String(
          item.text || item.word || item.suggestion || item.definition || item.meaning || ""
        ).trim();
      }
      return String(item || "").trim();
    })
    .filter(Boolean)
    .slice(0, 3);
}
