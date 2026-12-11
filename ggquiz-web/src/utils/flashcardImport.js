/**
 * Tách dữ liệu dán vào ô "Nhập": mỗi dòng (hoặc đoạn ngăn bởi ";") là một thẻ, gồm thuật ngữ
 * rồi tới `columns` định nghĩa, ngăn bởi Tab hoặc dấu phẩy. Cột cuối nhận hết phần còn lại,
 * nên dấu ngăn nằm trong định nghĩa cuối vẫn được giữ nguyên.
 */
export function parseImportText(text, termSeparator, cardSeparator, columns = 1) {
  const raw = String(text || "").trim();
  if (!raw) return [];

  const chunks = cardSeparator === "semicolon" ? raw.split(";") : raw.split(/\r?\n/);
  const separator = termSeparator === "comma" ? "," : "\t";

  return chunks
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const parts = chunk.split(separator);
      const definitions = Array.from({ length: columns }, (_, i) =>
        (i === columns - 1 ? parts.slice(i + 1).join(separator) : parts[i + 1] || "").trim()
      );
      return { term: parts[0].trim(), definitions };
    })
    .filter((card) => card.term || card.definitions.some(Boolean));
}
