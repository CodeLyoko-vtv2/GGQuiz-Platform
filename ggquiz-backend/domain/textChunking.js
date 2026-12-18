// Chia văn bản dài thành các đoạn không quá một số byte, cắt ở chỗ tự nhiên (hết câu, hết vế, khoảng trắng)
// để dịch từng đoạn rồi ghép lại đúng bố cục. Hàm thuần túy (test/aiPure.test.js).

/** Điểm cắt đẹp nhất trong `limit` ký tự đầu: hết câu, rồi hết vế, rồi khoảng trắng. */
function findBreakPoint(line, limit) {
  const head = line.slice(0, limit);
  const patterns = [/[.!?…]["'”’)\]]*\s+|[。！？]/g, /[,;:]\s+|[，、；：]/g, /\s+/g];
  for (const pattern of patterns) {
    let cut = 0;
    for (const match of head.matchAll(pattern)) cut = match.index + match[0].length;
    // Bỏ điểm cắt quá sát đầu đoạn, tránh vụn ra nhiều đoạn ngắn
    if (cut > limit / 3) return cut;
  }
  // Chữ viết liền không dấu câu: cắt cứng, không xẻ đôi ký tự ngoài BMP
  return /[\uD800-\uDBFF]/.test(head[limit - 1]) ? limit - 1 : limit;
}

const byteLength = (value) => Buffer.byteLength(value, "utf8");

/** Số ký tự đầu của `line` nằm gọn trong `maxBytes` byte, không xẻ đôi ký tự. */
function charsWithinBytes(line, maxBytes) {
  let bytes = 0;
  let count = 0;
  for (const char of line) {
    bytes += byteLength(char);
    if (bytes > maxBytes) break;
    count += char.length;
  }
  return count;
}

/**
 * Chia văn bản thành các đoạn không quá `maxBytes` byte. Mỗi đoạn kèm `joiner` (khoảng
 * trắng, xuống dòng đứng sau nó) để ghép bản dịch lại đúng bố cục ban đầu.
 */
function splitIntoChunks(text, maxBytes) {
  const pieces = [];
  const parts = String(text).split(/(\s*\n\s*)/);

  for (let i = 0; i < parts.length; i += 2) {
    let line = parts[i];
    while (byteLength(line) > maxBytes) {
      const head = line.slice(0, findBreakPoint(line, charsWithinBytes(line, maxBytes))).trimEnd();
      const rest = line.slice(head.length);
      const joiner = rest.match(/^\s*/)[0];
      pieces.push({ text: head, joiner });
      line = rest.slice(joiner.length);
    }
    pieces.push({ text: line, joiner: parts[i + 1] || "" });
  }

  const chunks = [];
  for (const piece of pieces) {
    const last = chunks[chunks.length - 1];
    if (last && byteLength(last.text + last.joiner + piece.text) <= maxBytes) {
      last.text += last.joiner + piece.text;
      last.joiner = piece.joiner;
    } else {
      chunks.push({ ...piece });
    }
  }
  return chunks;
}

module.exports = { findBreakPoint, charsWithinBytes, splitIntoChunks };
