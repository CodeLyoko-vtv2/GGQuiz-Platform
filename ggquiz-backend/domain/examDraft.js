// Bản nháp bí kíp do Siêu thú soạn: dựng câu hỏi đúng định dạng POST /exams, và trích đề dài theo cụm.
// Thuần, không I/O: controller gọi Gemini rồi đưa JSON vào đây.
const { plainText: clean } = require("./studySetContent");

// Soạn mới trong một lượt gọi
const MAX_QUESTIONS = 100;
// Trích đề có sẵn: mỗi cụm một lượt gọi nên câu trả lời của model luôn ngắn, không bị cắt giữa chừng
const CHUNK_SIZE = 20;
const MAX_EXTRACT_QUESTIONS = 200;
// Một cụm trả về ít hơn tỉ lệ này thì coi như hỏng, thử model khác
const MIN_CHUNK_COVERAGE = 0.5;

// "listening" và "listening_tf": máy trả về lời thoại, trình duyệt đọc thành âm thanh khi lưu đề
const CHOICE_TYPES = new Set(["mcq", "pronunciation", "cloze", "reading", "listening"]);
const LISTENING_TYPES = new Set(["listening", "listening_tf"]);
const TRUE_FALSE = [
  { key: "A", text: "True" },
  { key: "B", text: "False" },
];
const OPEN_TYPES = new Set(["word_form", "sentence_rewrite", "writing", "speaking"]);
const PASSAGE_TYPES = new Set(["cloze", "reading"]);

/** Một câu hỏi đúng định dạng mà POST /exams chấp nhận, hoặc null nếu thiếu dữ liệu. */
function buildQuestion(raw, type) {
  const prompt = clean(raw?.prompt);
  if (!prompt) return null;

  let options = [];
  let correctKey = clean(raw?.answer, 500);
  if (type === "listening_tf") {
    // Nhận "A"/"B" hoặc "True"/"False" (kể cả "Đúng"/"Sai")
    const answer = correctKey.toLowerCase();
    if (/^(a|true|t|đúng|dung)$/.test(answer)) correctKey = "A";
    else if (/^(b|false|f|sai)$/.test(answer)) correctKey = "B";
    else return null;
    options = TRUE_FALSE.map((option) => ({ ...option }));
  } else if (CHOICE_TYPES.has(type)) {
    const texts = (Array.isArray(raw?.options) ? raw.options : []).map((option) =>
      clean(typeof option === "string" ? option : option?.text, 1000).replace(/^[A-D][.)]\s+/, "")
    );
    correctKey = correctKey.charAt(0).toUpperCase();
    if (texts.length !== 4 || texts.some((text) => !text) || !/^[A-D]$/.test(correctKey)) return null;
    options = texts.map((text, index) => ({ key: "ABCD"[index], text }));
  } else if (type === "word_form" && !correctKey) {
    return null;
  }

  return { prompt, options, correctKey, explanation: clean(raw?.explanation) };
}

const readSeq = (value) => {
  const seq = Number(value);
  return Number.isInteger(seq) && seq > 0 ? seq : null;
};

/**
 * Các câu hỏi hợp lệ trong JSON của model, theo thứ tự xuất hiện.
 * `range` ({ from, to }) bỏ các câu có số thứ tự (seq) nằm ngoài cụm đang trích.
 */
function collectExamQuestions(data, { limit = MAX_QUESTIONS, stamp = "", range = null } = {}) {
  const questions = [];
  (Array.isArray(data?.sections) ? data.sections : []).forEach((section, sectionIndex) => {
    const sectionTitle = clean(section?.title, 200) || `Phần ${sectionIndex + 1}`;
    (Array.isArray(section?.tasks) ? section.tasks : []).forEach((task, taskIndex) => {
      const rawType = String(task?.type || "").toLowerCase();
      const type = CHOICE_TYPES.has(rawType) || OPEN_TYPES.has(rawType) || LISTENING_TYPES.has(rawType) ? rawType : "mcq";
      const instruction = clean(task?.instruction, 1000);
      const passage = PASSAGE_TYPES.has(type) ? clean(task?.passage, 12000) : "";
      const script = LISTENING_TYPES.has(type) ? clean(task?.script, 1500) : "";
      // Không có lời thoại thì không tạo được âm thanh, bỏ cả đề bài nghe này
      if (LISTENING_TYPES.has(type) && !script) return;
      const rawLang = String(task?.scriptLang || "").trim();
      const scriptLang = /^[a-z]{2}(-[A-Za-z]{2})?$/.test(rawLang) ? rawLang : "auto";

      for (const raw of Array.isArray(task?.questions) ? task.questions : []) {
        if (questions.length >= limit) return;
        const seq = readSeq(raw?.seq);
        if (range && seq && (seq < range.from || seq > range.to)) continue;
        const question = buildQuestion(raw, type);
        if (!question) continue;
        questions.push({
          ...question,
          type: type === "listening" ? "listening_mcq" : type,
          passage: passage || null,
          audioUrl: null,
          ...(script ? { script, scriptLang } : {}),
          // sectionId/taskId để trang đề gom đúng phần giống đề tạo thủ công
          meta: {
            sectionId: `sec-${stamp}-${sectionIndex}`,
            taskId: `task-${stamp}-${sectionIndex}-${taskIndex}`,
            sectionTitle,
            instruction,
            starter: "",
            expectedAnswer: CHOICE_TYPES.has(type) || type === "listening_tf" ? "" : question.correctKey,
          },
          ...(seq ? { seq } : {}),
        });
      }
    });
  });
  return questions;
}

/** Tên đề, mô tả, khối lớp và thời gian làm bài đã chuẩn hóa. */
function examHeader(data) {
  const minutes = Math.round(Number(data?.durationMinutes));
  return {
    title: clean(data?.title, 200) || "Đề thi mới",
    description: clean(data?.description, 500),
    grade: clean(data?.grade, 50) || "Lớp 10",
    durationMinutes: Number.isFinite(minutes) ? Math.min(300, Math.max(5, minutes)) : 45,
  };
}

function buildExamDraft(data) {
  const questions = collectExamQuestions(data, { stamp: Date.now().toString(36) }).map(({ seq: _seq, ...question }) => question);
  return questions.length ? { ...examHeader(data), questions } : null;
}

/** Kết quả khảo sát tài liệu: có phải đề có sẵn cần trích theo cụm không, và bao nhiêu câu. */
function readScan(data) {
  if (!data || typeof data !== "object" || data.action !== "scan") return null;
  const total = Math.floor(Number(data.total));
  const extract = data.mode === "extract" && Number.isFinite(total) && total > 0;
  return {
    extract,
    total: extract ? Math.min(total, MAX_EXTRACT_QUESTIONS) : 0,
    found: extract ? total : 0,
    header: examHeader(data),
  };
}

/** Chia `total` câu thành các cụm liên tiếp { from, to } (đếm từ 1), mỗi cụm tối đa `size` câu. */
function planRanges(total, size = CHUNK_SIZE) {
  const count = Math.max(0, Math.floor(Number(total) || 0));
  const step = Math.max(1, Math.floor(size));
  const ranges = [];
  for (let from = 1; from <= count; from += step) {
    ranges.push({ from, to: Math.min(count, from + step - 1) });
  }
  return ranges;
}

/** Cụm trả về đủ nhiều câu để dùng; ít quá thường là model bỏ dở, nên thử model khác. */
const chunkIsUsable = (questions, range) =>
  questions.length >= Math.max(1, Math.ceil((range.to - range.from + 1) * MIN_CHUNK_COVERAGE));

const fold = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

const questionKey = (question) =>
  [question.type, question.prompt, ...question.options.map((option) => option.text), question.passage || ""]
    .map(fold)
    .join("|");

/**
 * Gộp các cụm (đúng thứ tự cụm) thành một danh sách: bỏ câu trùng (cùng seq, hoặc cùng nội dung khi
 * thiếu seq) do hai cụm cùng lấy câu ở ranh giới, rồi đánh lại id phần / đề bài để câu của một đề bài
 * bị chia đôi giữa hai cụm vẫn nằm chung một đề bài.
 */
function mergeChunkQuestions(chunks, stamp = Date.now().toString(36)) {
  const seenSeq = new Set();
  const seenKey = new Set();
  const ordered = [];
  chunks.forEach((questions) => {
    const sorted = (questions || [])
      .map((question, index) => ({ question, index }))
      .sort((a, b) => (a.question.seq && b.question.seq ? a.question.seq - b.question.seq : a.index - b.index))
      .map((entry) => entry.question);
    for (const question of sorted) {
      const key = questionKey(question);
      if (question.seq ? seenSeq.has(question.seq) : seenKey.has(key)) continue;
      if (question.seq) seenSeq.add(question.seq);
      seenKey.add(key);
      ordered.push(question);
    }
  });

  let section = -1;
  let task = -1;
  let previous = null;
  return ordered.slice(0, MAX_EXTRACT_QUESTIONS).map((question) => {
    const { seq: _seq, ...rest } = question;
    const sectionKey = fold(question.meta.sectionTitle);
    const taskKey = [question.type, question.meta.instruction, question.passage, question.script].map(fold).join("|");
    if (!previous || previous.sectionKey !== sectionKey) {
      section += 1;
      task = 0;
    } else if (previous.taskKey !== taskKey) {
      task += 1;
    }
    previous = { sectionKey, taskKey };
    return {
      ...rest,
      meta: { ...question.meta, sectionId: `sec-${stamp}-${section}`, taskId: `task-${stamp}-${section}-${task}` },
    };
  });
}

module.exports = {
  MAX_QUESTIONS,
  CHUNK_SIZE,
  MAX_EXTRACT_QUESTIONS,
  buildQuestion,
  collectExamQuestions,
  examHeader,
  buildExamDraft,
  readScan,
  planRanges,
  chunkIsUsable,
  mergeChunkQuestions,
};
