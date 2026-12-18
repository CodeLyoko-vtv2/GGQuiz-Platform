// Luật nhỏ của trình soạn bộ thẻ (hàm thuần túy, kiểm thử: test/editorHelpers.test.js).

/** Bản sao `definitions` có đủ chỗ cho cột `column`, ô đó mang `value`, các ô còn lại giữ nguyên (thiếu thì ""). */
export const withDefinition = (definitions, column, value) =>
  Array.from({ length: Math.max(definitions.length, column + 1) }, (_, i) =>
    i === column ? value : definitions[i] || ""
  );

/** Thẻ có chữ hoặc ảnh nào chưa (thẻ trống hoàn toàn thì bỏ qua khi lưu). */
export const hasCardContent = (card) =>
  Boolean(
    card.term.trim() ||
      card.definitions.some((value) => value.trim()) ||
      card.definitionImages.some(Boolean) ||
      card.termImage
  );
