// Đếm lượt, điều chỉnh độ khó và tổng kết một cuộc hội thoại. Hàm thuần.
const { LIMITS, MIN_TURNS_TO_COUNT, MIN_WORDS_TO_COUNT, DIFFICULTY, HINT_PENALTY } = require("./config");

// Tiếng Nhật, Trung, Hàn không (hoặc ít) dùng dấu cách: khoảng hai chữ tính là một từ
const CJK = /[぀-ヿ㐀-鿿가-힯]/g;

function wordCount(text) {
  const value = String(text || "");
  const dense = value.match(CJK)?.length || 0;
  const spaced = value.replace(CJK, " ").split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return spaced + Math.ceil(dense / 2);
}

/** Các lượt nói được hiểu (câu nghe không rõ không tính là một lượt). */
const spokenTurns = (turns) => turns.filter((turn) => turn.role === "user" && turn.analysis.verdict !== "unclear");

const maxTurns = (session) => session.targetTurns + LIMITS.extraTurns;

/** Độ dễ mới (-1 dễ hơn, 0 như đã chọn, 1 khó hơn). `turns` đã gồm câu vừa nói. */
function nextEase(ease, turns) {
  const [previous, current] = [null, null, ...spokenTurns(turns)].slice(-2);
  if (!current) return ease;
  const struggled =
    wordCount(current.text) < DIFFICULTY.shortWords ||
    current.analysis.score < DIFFICULTY.lowScore ||
    current.analysis.issues.length >= DIFFICULTY.manyIssues ||
    current.hintUsed ||
    current.hesitationMs >= DIFFICULTY.hesitationMs;
  if (struggled) return Math.max(-1, ease - 1);
  const strong = (turn) =>
    turn &&
    turn.analysis.verdict === "great" &&
    turn.analysis.score >= DIFFICULTY.highScore &&
    wordCount(turn.text) >= DIFFICULTY.strongWords &&
    !turn.hintUsed;
  if (strong(previous) && strong(current)) return Math.min(1, ease + 1);
  // Đã nói ổn trở lại thì bỏ chế độ dễ
  return ease < 0 ? ease + 1 : ease;
}

/** Số câu khác nhau đủ dài để cuộc hội thoại được tính là một buổi luyện. */
function countedTurns(turns) {
  const texts = spokenTurns(turns)
    .filter((turn) => wordCount(turn.text) >= MIN_WORDS_TO_COUNT)
    .map((turn) => turn.text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim());
  return new Set(texts).size;
}

const counts = (turns) => countedTurns(turns) >= MIN_TURNS_TO_COUNT;

/** Mục có thể lưu thành thẻ: câu chuẩn từ lỗi đã sửa, rồi cụm từ hay Siêu thú đã dùng. */
function studyItems(turns) {
  const seen = new Set();
  const items = [];
  const add = (kind, term, meaning) => {
    const key = term.toLowerCase();
    if (!term || !meaning || seen.has(key)) return;
    seen.add(key);
    items.push({ id: items.length + 1, kind, term, meaning });
  };
  spokenTurns(turns).forEach(({ analysis }) => {
    add("sentence", analysis.suggestion, analysis.suggestionMeaning);
    analysis.issues.filter((issue) => issue.type === "term").forEach((issue) => add("term", issue.fix, issue.explanation));
  });
  turns.filter((turn) => turn.role === "tutor").forEach((turn) => turn.keyPhrases.forEach((phrase) => add("phrase", phrase.term, phrase.meaning)));
  return items;
}

function summaryOf(session) {
  const spoken = spokenTurns(session.turns);
  const points = spoken.map((turn) => Math.max(0, turn.analysis.score - (turn.hintUsed ? HINT_PENALTY : 0)));
  const waits = spoken.map((turn) => turn.hesitationMs).filter((value) => value > 0);
  const average = (values) => (values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0);
  const tutorDone = session.turns.some((turn) => turn.role === "tutor" && turn.done);
  return {
    score: average(points),
    completion: tutorDone ? 100 : Math.min(100, Math.round((spoken.length / session.targetTurns) * 100)),
    turns: spoken.length,
    greatTurns: spoken.filter((turn) => turn.analysis.verdict === "great").length,
    averageWaitSeconds: Math.round(average(waits) / 1000),
    counted: counts(session.turns),
    minTurns: MIN_TURNS_TO_COUNT,
    corrections: spoken
      .filter((turn) => turn.analysis.verdict === "fix")
      .map(({ text, analysis }) => ({
        said: text,
        suggestion: analysis.suggestion,
        meaning: analysis.suggestionMeaning,
        issues: analysis.issues,
      })),
    items: studyItems(session.turns),
  };
}

module.exports = { wordCount, spokenTurns, maxTurns, nextEase, countedTurns, counts, studyItems, summaryOf };
