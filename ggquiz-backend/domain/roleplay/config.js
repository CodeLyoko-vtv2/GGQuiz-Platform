// Luyện hội thoại nhập vai: mọi giới hạn và ngưỡng nằm ở đây. Phần thưởng ở domain/rewards.js.

const LIMITS = {
  text: 600,
  customScenario: 300,
  deckTerms: 30,
  issues: 4,
  hints: 3,
  keyPhrases: 4,
  // Câu nói trước đó còn gửi lại cho AI
  history: 16,
  // Sau số lượt mục tiêu vẫn được nói thêm từng này lượt
  extraTurns: 4,
  // Trần số mục trong một cuộc hội thoại (lượt nói, câu hỏi nhanh, câu nghe không rõ)
  entries: 60,
};

const DEFAULT_TURNS = 6;
// Cần ít nhất từng này câu nói khác nhau, mỗi câu từ 2 từ, thì cuộc hội thoại mới được tính (chống cày ảo)
const MIN_TURNS_TO_COUNT = 4;
const MIN_WORDS_TO_COUNT = 2;

const LEVELS = ["basic", "intermediate", "advanced"];

/** Ngưỡng tự điều chỉnh độ khó theo câu vừa nói. */
const DIFFICULTY = {
  shortWords: 3,
  strongWords: 6,
  lowScore: 60,
  highScore: 85,
  manyIssues: 2,
  hesitationMs: 12000,
};

/** Trừ điểm phản xạ của lượt có xem gợi ý. */
const HINT_PENALTY = 5;

const AI = { attemptMs: 25000, budgetMs: 60000, temperature: 0.7, maxOutputTokens: 4096 };

module.exports = { LIMITS, DEFAULT_TURNS, MIN_TURNS_TO_COUNT, MIN_WORDS_TO_COUNT, LEVELS, DIFFICULTY, HINT_PENALTY, AI };
