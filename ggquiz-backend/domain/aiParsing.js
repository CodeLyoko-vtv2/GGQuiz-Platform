// Đọc và chuẩn hóa câu trả lời dạng chữ của AI (gợi ý từ, bản dịch, bố cục chữ trong ảnh). Hàm thuần túy:
// không gọi mạng, nên kiểm thử được bằng chuỗi mẫu (test/aiPure.test.js).

/** Chuẩn hóa mọi kiểu trả về của AI thành mảng tối đa 3 chuỗi. */
function normalizeSuggestionList(value) {
  if (value == null) return [];

  if (Array.isArray(value)) {
    return value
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

  if (typeof value === "object") {
    return normalizeSuggestionList(
      value.suggestions || value.data || value.items || value.results || value.meanings
    );
  }

  const text = String(value).trim();
  if (!text) return [];

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : text).trim();

  try {
    return normalizeSuggestionList(JSON.parse(candidate));
  } catch {
    // continue
  }

  const arrayMatch = candidate.match(/\[[\s\S]*\]/);
  if (arrayMatch) {
    try {
      return normalizeSuggestionList(JSON.parse(arrayMatch[0]));
    } catch {
      // continue
    }
  }

  // Plain text / bullet / numbered lines
  const lines = candidate
    .split(/\r?\n|,|;|\|/)
    .map((line) => line.replace(/^\s*[-*•\d]+[.)]\s*/, "").replace(/^["']|["']$/g, "").trim())
    .filter((line) => line && line.length < 120 && !/^[\[\{]/.test(line));

  return lines.slice(0, 3);
}

function extractJsonArray(text) {
  return normalizeSuggestionList(text);
}

/** Gộp nhiều danh sách gợi ý, bỏ trùng (không phân biệt hoa thường), tối đa 3. */
function mergeSuggestions(...lists) {
  const unique = new Map();
  for (const word of lists.flat()) {
    const key = word.toLowerCase();
    if (!unique.has(key)) unique.set(key, word);
  }
  return [...unique.values()].slice(0, 3);
}

function parseTranslateJson(text) {
  const raw = String(text || "").trim();
  if (!raw) return null;
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const tryParse = (value) => {
    try {
      const parsed = JSON.parse(value);
      if (!parsed || typeof parsed !== "object") return null;
      return {
        extractedText: String(parsed.extractedText || parsed.sourceText || "").trim(),
        translatedText: String(parsed.translatedText || parsed.translation || "").trim(),
        detectedSourceLang: parsed.detectedSourceLang
          ? String(parsed.detectedSourceLang).split("-")[0].toLowerCase()
          : null,
      };
    } catch {
      return null;
    }
  };
  return tryParse(candidate) || tryParse((candidate.match(/\{[\s\S]*\}/) || [])[0] || "");
}

/**
 * Đọc JSON bố cục chữ trong ảnh. Khung `box_2d` của Gemini là [ymin, xmin, ymax, xmax]
 * theo thang 0-1000; trả về tỉ lệ 0-1 để vẽ đè lên ảnh ở mọi kích thước. null: JSON hỏng.
 */
function parseImageLayout(raw) {
  const value = String(raw || "").trim();
  let parsed;
  try {
    parsed = JSON.parse(value.replace(/^```(?:json)?\s*|\s*```$/gi, ""));
  } catch {
    return null;
  }
  const list = Array.isArray(parsed) ? parsed : parsed?.blocks;
  if (!Array.isArray(list)) return null;

  const blocks = [];
  for (const item of list.slice(0, 300)) {
    const box = Array.isArray(item?.box_2d) ? item.box_2d.map(Number) : [];
    if (box.length !== 4 || !box.every(Number.isFinite)) continue;
    const [top, left, bottom, right] = box.map((v) => Math.min(1000, Math.max(0, v)) / 1000);
    const text = String(item.text || "").trim().slice(0, 3000);
    const translation = String(item.translation || "").trim().slice(0, 3000) || text;
    if (right <= left || bottom <= top || !translation) continue;
    blocks.push({
      box: { x: left, y: top, width: right - left, height: bottom - top },
      text,
      translation,
      lines: Math.max(1, Math.round(Number(item.lines)) || 1),
      align: ["center", "right"].includes(item.align) ? item.align : "left",
      bold: item.bold === true,
    });
  }
  // Có khối chữ mà không khối nào dùng được thì coi như hỏng, đừng báo "ảnh không có chữ"
  if (list.length && !blocks.length) return null;

  const detected = Array.isArray(parsed) ? null : parsed.detectedSourceLang;
  return {
    blocks,
    detectedSourceLang: detected ? String(detected).split("-")[0].toLowerCase() : null,
  };
}

module.exports = { normalizeSuggestionList, extractJsonArray, mergeSuggestions, parseTranslateJson, parseImageLayout };
