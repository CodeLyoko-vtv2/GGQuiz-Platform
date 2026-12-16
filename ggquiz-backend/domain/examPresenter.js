// Dạng bí kíp gửi ra ngoài (thẻ ngoài danh sách và trang chi tiết). Hàm thuần túy.

const QUESTION_FORMATS = new Set([
  "mcq",
  "pronunciation",
  "cloze",
  "reading",
  "listening_tf",
  "listening_mcq",
  "word_form",
  "sentence_rewrite",
  "writing",
  "speaking",
]);

function resolveQuestionType(question) {
  const raw = String(question?.type || "").toLowerCase();
  if (raw === "standard") return "mcq";
  if (raw === "listening") return "listening_mcq";
  if (QUESTION_FORMATS.has(raw)) return raw;
  if (question?.audioUrl) return "listening_mcq";
  if (question?.passage) return "reading";
  return "mcq";
}

function formatQuestion(question) {
  return {
    id: question.id,
    prompt: question.prompt,
    type: resolveQuestionType(question),
    audioUrl: question.audioUrl,
    passage: question.passage,
    options: Array.isArray(question.options) ? question.options : [],
    correctKey: question.correctKey || "",
    explanation: question.explanation || "",
    meta: question.meta && typeof question.meta === "object" ? question.meta : {},
  };
}

function formatExam(exam, { includeQuestions = false, isSaved = false } = {}) {
  return {
    id: exam.id,
    title: exam.title,
    description: exam.description || "",
    subject: exam.subject || "",
    grade: exam.grade,
    durationMinutes: exam.durationMinutes,
    attemptCount: exam.attemptCount || 0,
    downloadCount: exam.downloadCount || 0,
    saveCount: exam.saveCount || 0,
    createdAt: exam.createdAt,
    lastAccessedAt: exam.lastAccessedAt,
    userId: exam.userId,
    user: exam.user || null,
    isSaved: Boolean(isSaved),
    visibility: exam.visibility || "public",
    questionCount: exam._count?.questions ?? exam.questions?.length ?? 0,
    questions: includeQuestions
      ? (exam.questions || []).map(formatQuestion)
      : undefined,
  };
}

module.exports = { resolveQuestionType, formatExam };
