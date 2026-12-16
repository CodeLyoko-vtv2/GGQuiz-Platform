// Điều kiện hoàn thành chặng của hành trang và khóa tuần tự. Thuần túy: nhận bằng chứng đã đọc sẵn
// (services/stageCompletionService.js đọc từ cơ sở dữ liệu), trả về đạt hay chưa.
// Mỗi loại chặng là một chiến lược { requirement, check(evidence, item) }; thêm loại mới thì thêm một mục ở đây
// và một bộ đọc bằng chứng cùng tên ở service. Người học không tự đánh dấu được nữa.

/** Điểm thi thử tối thiểu (thang 10) để qua chặng bí kíp. */
const EXAM_PASS_SCORE = 8;
/** Phần trang tối thiểu đã đọc trong phạm vi chặng sách, ngoài việc tới trang đích, để không nhảy thẳng tới cuối. */
const BOOK_MIN_COVERAGE = 0.5;
/** Một trận thắng hợp lệ kéo dài ít nhất chừng này (mili giây) và có ít nhất một câu đúng. */
const MIN_GAME_MS = 20000;

/** Phạm vi trang của chặng sách: { from, to }; `to` là trang đích. Chưa biết số trang thì to = null. */
function bookRange(item, totalPages = 0) {
  const from = item.pageFrom ?? 1;
  const to = item.pageTo ?? (totalPages || null);
  return { from, to };
}

const STRATEGIES = {
  STUDY_SET: {
    requirement: "Học hết 100% bộ thẻ (chế độ duyệt từ vựng hoặc phân loại cơ bản)",
    check: (evidence) => Boolean(evidence.setCompleted),
  },
  SET_GAME: {
    requirement: "Giành chiến thắng trong trò chơi này",
    check(evidence, item) {
      // Chặng "flashcards" cũ là tay bài của bộ thẻ: tính như học hết bộ thẻ
      if (item.variant === "flashcards") return Boolean(evidence.setCompleted);
      const game = evidence.game;
      return Boolean(
        game &&
          game.won === true &&
          game.gameId === item.variant &&
          Number(game.durationMs) >= MIN_GAME_MS &&
          Number(game.correct) >= 1
      );
    },
  },
  EXAM: {
    requirement: `Thi thử đạt từ ${EXAM_PASS_SCORE.toFixed(1)} điểm trở lên`,
    check: (evidence) => Number(evidence.bestScore) >= EXAM_PASS_SCORE,
  },
  TEXTBOOK: {
    requirement: "Đọc tới trang cuối cùng (đích) của chặng, lật qua ít nhất nửa số trang",
    check(evidence, item) {
      if (evidence.bookCompleted) return true;
      const { from, to } = bookRange(item, evidence.totalPages);
      if (!to) return false;
      const read = new Set(evidence.pages || []);
      if (!read.has(to)) return false;
      let inRange = 0;
      for (let page = from; page <= to; page += 1) if (read.has(page)) inRange += 1;
      return inRange >= Math.ceil((to - from + 1) * BOOK_MIN_COVERAGE);
    },
  },
  // Chặng kệ sách cũ (không còn trang bị mới được): đọc hết một cuốn bất kỳ trên kệ
  BOOKSHELF: {
    requirement: "Đọc hết một cuốn sách trên kệ",
    check: (evidence) => Number(evidence.finishedBooks) > 0,
  },
};

const strategyOf = (itemType) => STRATEGIES[itemType] || null;

/** Chặng đạt điều kiện chưa, với bằng chứng đã đọc. */
function meetsRequirement(item, evidence = {}) {
  const strategy = strategyOf(item.itemType);
  return Boolean(strategy && strategy.check(evidence, item));
}

/**
 * Trạng thái của các chặng theo đúng thứ tự lộ trình: chặng đầu luôn mở, chặng sau chỉ mở khi mọi chặng trước
 * đã hoàn thành. `doneIds`: Set mã chặng người học đã hoàn thành. Trả Map<id, { completed, locked }>.
 */
function stageStates(items, doneIds) {
  const states = new Map();
  let open = true;
  for (const item of items) {
    const completed = doneIds.has(item.id);
    states.set(item.id, { completed, locked: !open && !completed });
    if (!completed) open = false;
  }
  return states;
}

/** Mã chặng kế tiếp chưa hoàn thành sau `itemId` (null nếu hết). */
function nextOpenStage(items, doneIds) {
  return items.find((item) => !doneIds.has(item.id))?.id ?? null;
}

/** Khóa thưởng của một chặng: theo học liệu (không theo hành trang) để trang bị lại ở balo khác không thưởng lần nữa. */
const stageRewardKey = (item) => `${item.itemType}:${item.refId}:${item.variant || ""}`;

/** Đọc kết quả trận đấu trình duyệt gửi lên; thiếu hoặc sai kiểu thì null. */
function readGameClaim(raw) {
  if (!raw || typeof raw !== "object") return null;
  const number = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);
  return {
    gameId: String(raw.gameId || "").slice(0, 40),
    won: raw.won === true,
    durationMs: Math.max(0, number(raw.durationMs)),
    correct: Math.max(0, Math.floor(number(raw.correct))),
    total: Math.max(0, Math.floor(number(raw.total))),
  };
}

module.exports = {
  EXAM_PASS_SCORE,
  BOOK_MIN_COVERAGE,
  MIN_GAME_MS,
  STRATEGIES,
  strategyOf,
  bookRange,
  meetsRequirement,
  stageStates,
  nextOpenStage,
  stageRewardKey,
  readGameClaim,
};
