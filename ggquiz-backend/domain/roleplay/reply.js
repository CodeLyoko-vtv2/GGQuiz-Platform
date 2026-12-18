// Kiểm và chuẩn hóa JSON của AI. Thiếu phần phụ thì để trống; thiếu lời thoại thì trả null để thử lại.
const { LIMITS } = require("./config");

const VERDICTS = ["great", "fix", "unclear"];
const ISSUE_TYPES = ["grammar", "vocabulary", "term", "expression"];
const DEFAULT_SCORE = { great: 90, fix: 65, unclear: 0 };

const clean = (value, max = 600) =>
  typeof value === "string"
    ? value.replace(/<\/?[a-zA-Z][^>]*>/g, "").replace(/\*\*|`/g, "").trim().slice(0, max)
    : "";

const listOf = (value, max, map) =>
  (Array.isArray(value) ? value : [])
    .map((item) => (item && typeof item === "object" ? map(item) : null))
    .filter(Boolean)
    .slice(0, max);

function hintsOf(value) {
  return listOf(value, LIMITS.hints, (item) => {
    const text = clean(item.text, 300);
    return text ? { text, reading: clean(item.reading, 300), meaning: clean(item.meaning, 300) } : null;
  });
}

function phrasesOf(value) {
  return listOf(value, LIMITS.keyPhrases, (item) => {
    const term = clean(item.term, 120);
    const meaning = clean(item.meaning, 300);
    return term && meaning ? { term, meaning } : null;
  });
}

/** Lượt của Siêu thú; null nếu không có lời thoại. */
function readTutorTurn(data) {
  const text = clean(data?.reply, 900);
  if (!text) return null;
  return {
    role: "tutor",
    text,
    translation: clean(data.translation, 900),
    hints: hintsOf(data.hints),
    keyPhrases: phrasesOf(data.keyPhrases),
    done: data.done === true,
  };
}

/** Phân tích câu người học. Kết quả luôn nhất quán: "fix" thì có chỗ để sửa, "great" thì không. */
function readAnalysis(data, said) {
  const source = data && typeof data === "object" ? data : {};
  const issues = listOf(source.issues, LIMITS.issues, (item) => {
    const fix = clean(item.fix, 300);
    const explanation = clean(item.explanation, 400);
    if (!fix && !explanation) return null;
    return {
      type: ISSUE_TYPES.includes(item.type) ? item.type : "expression",
      original: clean(item.original, 300),
      fix,
      explanation,
    };
  });
  let suggestion = clean(source.suggestion, 600);
  if (suggestion.toLowerCase() === String(said).trim().toLowerCase()) suggestion = "";
  let verdict = VERDICTS.includes(source.verdict) ? source.verdict : null;
  if (verdict !== "unclear") verdict = issues.length || (verdict === "fix" && suggestion) ? "fix" : "great";
  const score = Number(source.score);
  return {
    verdict,
    praise: verdict === "great" ? clean(source.praise, 200) : "",
    issues: verdict === "fix" ? issues : [],
    suggestion: verdict === "fix" ? suggestion : "",
    suggestionMeaning: verdict === "fix" && suggestion ? clean(source.suggestionMeaning, 600) : "",
    score:
      verdict !== "unclear" && Number.isFinite(score) && source.score !== null
        ? Math.min(100, Math.max(0, Math.round(score)))
        : DEFAULT_SCORE[verdict],
  };
}

/** Câu trả lời cho câu hỏi nhanh; null nếu trống. */
function readAside(data) {
  const answer = clean(data?.answer, 1200);
  return answer ? { answer, backToRole: clean(data.backToRole, 300) } : null;
}

module.exports = { readTutorTurn, readAnalysis, readAside };
