// Nội dung học phần 1:n: mỗi thuật ngữ có 1–4 định nghĩa theo thứ tự ngôn ngữ đích (hàm thuần túy)
const { languageName } = require("./languages");

const MAX_TARGET_LANGUAGES = 4;
const MAX_DRAFT_CARDS = 100;
// "vi", "en", "pt-br"...
const LANGUAGE_CODE = /^[a-z]{2,3}(-[a-z]{2,4})?$/;

const text = (value) => String(value ?? "").trim();

/** Chữ thuần, cắt bớt: bỏ thẻ HTML mà model có thể chèn vào. */
const plainText = (value, max = 4000) =>
  String(value ?? "")
    .replace(/<\/?[a-zA-Z][^>]*>/g, "")
    .trim()
    .slice(0, max);

/** Mã hợp lệ viết thường; "" nếu chưa chọn ("auto" của bản cũ cũng là chưa chọn). */
function languageCode(value) {
  const code = text(value).toLowerCase();
  return code !== "auto" && LANGUAGE_CODE.test(code) ? code : "";
}

/* ---------- Dữ liệu đọc ra ---------- */

/** Luôn có ít nhất một phần tử; [""] là học phần cũ chưa khai báo ngôn ngữ. */
function targetLanguagesOf(set) {
  if (set?.targetLanguages?.length) return set.targetLanguages;
  return [languageCode(set?.targetLanguage)];
}

const languagesOf = (set) => ({
  sourceLanguage: set?.sourceLanguage || null,
  targetLanguages: targetLanguagesOf(set),
});

/**
 * definitions và definitionImages dài đúng bằng số ngôn ngữ đích. Phần tử đầu luôn là trường definition / image,
 * nên thẻ cũ (chỉ có một ảnh ở định nghĩa 1) đọc ra y như trước.
 */
function presentCard(card, count) {
  const stored = card.definitions || [];
  const images = card.definitionImages || [];
  const definitions = Array.from({ length: count }, (_, i) => (i === 0 ? card.definition : stored[i] || ""));
  const definitionImages = Array.from({ length: count }, (_, i) => (i === 0 ? card.image : images[i]) || "");
  return { ...card, definitions, definitionImages };
}

/**
 * Ảnh của các định nghĩa trong yêu cầu lưu. Trình duyệt còn mở bản cũ chỉ gửi `image` (định nghĩa 1)
 * thì giữ nguyên ảnh của các định nghĩa còn lại đang lưu.
 */
function readDefinitionImages(card, saved, count) {
  const sent = Array.isArray(card.definitionImages)
    ? card.definitionImages
    : [card.image, ...(saved?.definitionImages || []).slice(1)];
  return Array.from({ length: count }, (_, i) => String(sent[i] || ""));
}

function presentStudySet(set) {
  const languages = languagesOf(set);
  const cards = set.cards?.map((card) => presentCard(card, languages.targetLanguages.length));
  return { ...set, ...languages, ...(cards ? { cards } : {}) };
}

/* ---------- Dữ liệu gửi lên ---------- */

/**
 * Ngôn ngữ của yêu cầu tạo / sửa. Trả về { sourceLanguage, targetLanguages } hoặc { error }.
 * Trình duyệt còn mở bản cũ chỉ gửi termLang / defLang thì không được ghi đè ngôn ngữ đã khai báo.
 */
function readLanguages(body = {}, current = {}) {
  const modern = body.sourceLanguage !== undefined || body.targetLanguages !== undefined;
  const saved = current.targetLanguages || [];
  const source = modern ? body.sourceLanguage : current.sourceLanguage || body.termLang;
  const targets = modern ? body.targetLanguages ?? saved : saved.length ? saved : [body.defLang];
  if (!Array.isArray(targets)) return { error: "Danh sách ngôn ngữ đích không hợp lệ" };

  const list = targets.map(languageCode);
  if (list.length > MAX_TARGET_LANGUAGES) {
    return { error: `Chỉ chọn tối đa ${MAX_TARGET_LANGUAGES} ngôn ngữ đích` };
  }
  if (list.length > 1) {
    if (list.some((code) => !code)) return { error: "Hãy chọn đủ ngôn ngữ cho từng cột định nghĩa" };
    if (new Set(list).size !== list.length) return { error: "Các ngôn ngữ đích không được trùng nhau" };
  }
  return {
    sourceLanguage: languageCode(source) || null,
    // Chưa khai báo thì lưu mảng rỗng
    targetLanguages: list.some(Boolean) ? list : [],
  };
}

/**
 * Làm sạch danh sách thẻ. Dòng không có thuật ngữ hoặc không có định nghĩa nào thì bỏ qua;
 * thẻ điền dở thì báo lỗi để không âm thầm mất dữ liệu.
 * `existing` (Map id -> thẻ đang lưu) giữ lại các định nghĩa phụ (và ảnh của chúng) khi chỉ gửi bản cũ.
 * Trả về { cards } hoặc { error }.
 */
function readCards(cards, targetLanguages, existing = new Map()) {
  const count = Math.max(1, targetLanguages.length);
  const result = [];
  for (const card of cards) {
    const id = card?.id ? Number(card.id) : null;
    const term = text(card?.term);
    const sent = Array.isArray(card?.definitions)
      ? card.definitions
      : [card?.definition, ...(existing.get(id)?.definitions || []).slice(1)];
    const definitions = Array.from({ length: count }, (_, i) => text(sent[i]));
    if (!term || definitions.every((value) => !value)) continue;

    const missing = definitions.indexOf("");
    if (missing >= 0) {
      const name = targetLanguages[missing] ? languageName(targetLanguages[missing]) : `số ${missing + 1}`;
      return { error: `Thẻ “${term}” còn thiếu định nghĩa ${name}` };
    }
    const definitionImages = readDefinitionImages(card, existing.get(id), count);
    result.push({
      id,
      term,
      definition: definitions[0],
      definitions,
      position: result.length,
      image: definitionImages[0] || null,
      definitionImages,
      termImage: card.termImage ? String(card.termImage) : null,
    });
  }
  return result.length ? { cards: result } : { error: "Mỗi thẻ cần có thuật ngữ và định nghĩa" };
}

/* ---------- Bản nháp do AI soạn ---------- */

/** Tùy chọn ngôn ngữ ở khung nhanh; phần bỏ trống để Siêu thú tự quyết. */
function readDraftLanguages(raw) {
  const count = Math.min(MAX_TARGET_LANGUAGES, Math.max(0, Math.trunc(Number(raw?.count)) || 0));
  const targets = (Array.isArray(raw?.targets) ? raw.targets : []).slice(0, count || 1).map(languageCode);
  return { source: languageCode(raw?.source), count, targets };
}

/** Câu dặn thêm cho model về những ngôn ngữ người dùng đã chọn; "" nếu không chọn gì. */
function draftLanguageRule({ source, count, targets }) {
  const lines = [];
  if (source) lines.push(`sourceLanguage là "${source}" (${languageName(source)}).`);
  if (count) lines.push(`targetLanguages có đúng ${count} phần tử và mỗi thẻ có đúng ${count} định nghĩa.`);
  targets.forEach((code, i) => {
    if (code) lines.push(`targetLanguages[${i}] là "${code}" (${languageName(code)}).`);
  });
  return lines.length ? `Ngôn ngữ người dùng đã chọn (bắt buộc):\n- ${lines.join("\n- ")}` : "";
}

// Khớp ggquiz-web/src/domain/imageSearch.js (IMAGE_STYLES)
const IMAGE_STYLES = new Set(["photo", "illustration", "icon"]);

/** Bản nháp học phần từ JSON của model, hoặc null nếu không dùng được. */
function buildStudySetDraft(data, requested = readDraftLanguages()) {
  const raw = Array.isArray(data.cards) ? data.cards : [];
  const stated = (Array.isArray(data.targetLanguages) ? data.targetLanguages : []).map(languageCode);
  const longest = Math.max(0, ...raw.map((card) => (Array.isArray(card?.definitions) ? card.definitions.length : 0)));
  const count = Math.min(MAX_TARGET_LANGUAGES, requested.count || stated.length || longest || 1);

  const targetLanguages = Array.from({ length: count }, (_, i) => requested.targets[i] || stated[i] || "");
  // Một cột mà không rõ ngôn ngữ: mặc định của Siêu thú là nghĩa tiếng Việt
  if (count === 1) targetLanguages[0] ||= "vi";
  if (count > 1 && (targetLanguages.includes("") || new Set(targetLanguages).size !== count)) return null;

  const seen = new Set();
  const cards = [];
  for (const card of raw) {
    const term = plainText(card?.term, 500);
    const sent = Array.isArray(card?.definitions) ? card.definitions : [card?.definition];
    const definitions = Array.from({ length: count }, (_, i) => plainText(sent[i], 1000));
    const key = term.toLowerCase();
    if (!term || definitions.includes("") || seen.has(key)) continue;
    seen.add(key);
    // Từ khóa và phong cách ảnh minh họa AI gợi ý; web tự tìm ảnh qua bộ tìm ảnh đa nguồn rồi bỏ hai trường này
    const imageQuery = plainText(card?.imageQuery, 80);
    const imageStyle = IMAGE_STYLES.has(card?.imageStyle) ? card.imageStyle : "";
    cards.push({ term, definition: definitions[0], definitions, ...(imageQuery ? { imageQuery, imageStyle } : {}) });
    if (cards.length >= MAX_DRAFT_CARDS) break;
  }
  if (!cards.length) return null;
  return {
    title: plainText(data.title, 200) || "Bộ thẻ mới",
    description: plainText(data.description, 500),
    sourceLanguage: requested.source || languageCode(data.sourceLanguage) || null,
    targetLanguages,
    cards,
  };
}

/** Bộ thẻ ở dạng thẻ ngoài danh sách (`set.cards` chỉ cần để đếm). */
function formatStudySet(set, { isSaved = false, viewedAt = null } = {}) {
  return {
    id: set.id,
    title: set.title,
    description: set.description,
    createdAt: set.createdAt,
    lastAccessedAt: set.lastAccessedAt,
    viewCount: set.viewCount ?? 0,
    saveCount: set.saveCount ?? 0,
    userId: set.userId,
    user: set.user,
    cardCount: set.cards.length,
    ...languagesOf(set),
    visibility: set.visibility,
    isSaved: Boolean(isSaved),
    viewedAt: viewedAt || null,
  };
}

module.exports = {
  formatStudySet,
  MAX_TARGET_LANGUAGES,
  plainText,
  languageCode,
  languagesOf,
  presentStudySet,
  readLanguages,
  readCards,
  readDraftLanguages,
  draftLanguageRule,
  buildStudySetDraft,
};
