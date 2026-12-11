/** Hàm thuần túy cho câu trả lời của thí sinh. */

/** Đưa mọi dạng câu trả lời gửi lên về { [questionId]: { value } }. */
function normalizeAnswers(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const next = {};
  Object.entries(raw).forEach(([key, value]) => {
    if (value == null) return;
    if (typeof value === "object") {
      next[String(key)] = { value: String(value.value ?? value.dataUrl ?? "") };
      return;
    }
    next[String(key)] = { value: String(value) };
  });
  return next;
}

function hasRecording(answer) {
  return String(answer?.value || "").startsWith("data:audio");
}

// Câu Nói chỉ được thu âm một lần: bản ghi đã nhận không bị ghi đè hay xóa
function keepRecordedSpeech(questions, stored, incoming) {
  const saved = normalizeAnswers(stored);
  const next = { ...incoming };
  (questions || []).forEach((question) => {
    const key = String(question.id);
    if (question.type === "speaking" && hasRecording(saved[key])) next[key] = saved[key];
  });
  return next;
}

module.exports = { normalizeAnswers, hasRecording, keepRecordedSpeech };
