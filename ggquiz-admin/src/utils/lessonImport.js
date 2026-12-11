/**
 * Đọc nội dung "Nhập nhanh" thành danh sách bài tập. Nhận hai dạng:
 *  - JSON: [ {...} ], { "exercises": [ ... ] } hoặc một bài tập
 *  - Văn bản: mỗi bài mở đầu bằng "# LOẠI | yêu cầu đề"
 * Trả về { exercises, errors }; máy chủ vẫn kiểm tra lại khi lưu.
 */
import { EXERCISE_TYPES, LETTERS } from "../domain/textbook";

export const IMPORT_EXAMPLE = `# HỘI THOẠI | Listen and read.
Nam: Hi, Mai. How are you? | Chào Mai, bạn khỏe không?
Mai: I'm fine, thank you. | Mình khỏe, cảm ơn bạn.

# ĐIỀN TỪ | Fill in each blank.
1. I ___ to school every day.
= go
> Thì hiện tại đơn, chủ ngữ "I" nên động từ giữ nguyên.

# TRẮC NGHIỆM | Choose the best answer.
1. He ___ a doctor.
A. am
B. is
C. are
= B
> "He" đi với "is".

# VIẾT LẠI | Rewrite the sentence.
1. I started learning English three years ago.
~ I have...
= I have learned English for three years.
> Dùng thì hiện tại hoàn thành với "for + khoảng thời gian".
`;

const TYPE_ALIASES = {
  DIALOGUE_READING: ["dialogue_reading", "dialogue", "reading", "hội thoại", "bài đọc", "đọc"],
  FILL_BLANK: ["fill_blank", "fill", "điền từ", "điền chỗ trống", "điền khuyết"],
  MULTIPLE_CHOICE: ["multiple_choice", "choice", "trắc nghiệm"],
  REWRITE_ESSAY: ["rewrite_essay", "rewrite", "essay", "viết lại", "viết lại câu", "tự luận"],
};

const typeFromText = (value) => {
  const key = String(value || "").normalize("NFC").trim().toLowerCase();
  return EXERCISE_TYPES.find(({ value: type }) => TYPE_ALIASES[type].includes(key))?.value || "";
};

const QUESTION = /^\d+\s*[.)]\s*(.*)$/;
const OPTION = /^([A-Ha-h])\s*[.)]\s*(.*)$/;
const ANSWER = /^(?:=|(?:đáp án|answer)\s*:)\s*(.*)$/i;
const EXPLAIN = /^(?:>|(?:giải thích|explanation)\s*:)\s*(.*)$/i;
const HINT = /^(?:~|(?:gợi ý|hint)\s*:)\s*(.*)$/i;
const AUDIO = /^(?:audio|âm thanh)\s*:\s*(\S+)$/i;

const append = (current, extra) => (current ? `${current}\n${extra}` : extra);

// "Nam: Hi" là lời thoại; "There are three things: ..." là câu văn
function splitSpeaker(line) {
  const match = line.match(/^([^:|]{1,30}):\s+(.+)$/);
  if (!match) return { speaker: "", rest: line };
  const speaker = match[1].trim();
  if (speaker.split(/\s+/).length > 3 || /[!?,;]/.test(speaker)) return { speaker: "", rest: line };
  return { speaker, rest: match[2] };
}

function addDialogueLine(exercise, line, report) {
  const translation = line.match(EXPLAIN);
  const last = exercise.items[exercise.items.length - 1];
  if (translation) {
    if (!last) return report('dòng dịch ">" phải đứng sau một câu');
    last.translation = append(last.translation, translation[1]);
    return undefined;
  }
  const { speaker, rest } = splitSpeaker(line);
  const [text, ...translated] = rest.split("|");
  exercise.items.push({
    speaker,
    text: text.trim(),
    translation: translated.join("|").trim(),
    audioUrl: "",
  });
  return undefined;
}

function addQuestionLine(exercise, line, report) {
  const choice = exercise.exerciseType === "MULTIPLE_CHOICE";
  const current = exercise.items[exercise.items.length - 1];
  const start = (question) => {
    const item = { question, answer: "", explanation: "" };
    if (choice) item.options = [];
    if (exercise.exerciseType === "REWRITE_ESSAY") item.hint = "";
    exercise.items.push(item);
  };

  const numbered = line.match(QUESTION);
  if (numbered) return start(numbered[1]);

  const answer = line.match(ANSWER);
  const explanation = line.match(EXPLAIN);
  const hint = line.match(HINT);
  const option = choice && line.match(OPTION);
  if (answer || explanation || hint || option) {
    if (!current) return report(`"${line.slice(0, 30)}" phải đứng sau một câu hỏi`);
    if (answer) current.answer = append(current.answer, answer[1]);
    else if (explanation) current.explanation = append(current.explanation, explanation[1]);
    else if (hint) current.hint = append(current.hint, hint[1]);
    else {
      const expected = LETTERS[current.options.length];
      if (option[1].toUpperCase() !== expected) {
        return report(`thiếu lựa chọn ${expected} trước "${line.slice(0, 30)}"`);
      }
      current.options.push(option[2]);
    }
    return undefined;
  }

  // Dòng thường: nối vào đề đang viết, hoặc là câu mới nếu câu trước đã có đáp án
  if (!current || current.answer || current.explanation) return start(line);
  current.question = append(current.question, line);
  return undefined;
}

function parseText(source) {
  const exercises = [];
  const errors = [];
  let exercise = null;

  source.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const report = (message) => {
      errors.push(`Dòng ${index + 1}: ${message}`);
    };

    if (line.startsWith("#")) {
      const [typeText, ...instruction] = line.replace(/^#+/, "").split("|");
      const exerciseType = typeFromText(typeText);
      if (!exerciseType) {
        report(`không hiểu loại bài "${typeText.trim()}"`);
        exercise = null;
        return;
      }
      exercise = { exerciseType, instruction: instruction.join("|").trim(), audioUrl: "", items: [] };
      exercises.push(exercise);
      return;
    }

    if (!exercise) {
      if (!errors.length) report('mỗi bài phải mở đầu bằng "# LOẠI | yêu cầu đề"');
      return;
    }
    const audio = line.match(AUDIO);
    if (audio) exercise.audioUrl = audio[1];
    else if (exercise.exerciseType === "DIALOGUE_READING") addDialogueLine(exercise, line, report);
    else addQuestionLine(exercise, line, report);
  });

  return { exercises, errors };
}

function parseJson(source) {
  let value;
  try {
    value = JSON.parse(source);
  } catch (error) {
    return { exercises: [], errors: [`JSON không hợp lệ: ${error.message}`] };
  }
  const list = Array.isArray(value) ? value : Array.isArray(value?.exercises) ? value.exercises : [value];
  const errors = [];
  const exercises = list.map((entry, index) => {
    const exerciseType = typeFromText(entry?.exerciseType || entry?.type);
    if (!exerciseType) errors.push(`Bài ${index + 1}: thiếu hoặc sai "exerciseType"`);
    return {
      exerciseType,
      instruction: String(entry?.instruction || ""),
      audioUrl: String(entry?.audioUrl || ""),
      items: Array.isArray(entry?.items) ? entry.items : [],
    };
  });
  return { exercises, errors };
}

/** Những lỗi thấy ngay được, để báo trước khi gửi lên máy chủ. */
function checkExercise(exercise, index) {
  const label = `Bài ${index + 1}`;
  if (!exercise.items.length) return [`${label}: chưa có câu nào`];
  if (exercise.exerciseType === "DIALOGUE_READING") return [];
  return exercise.items.flatMap((item, position) => {
    const prefix = `${label}, câu ${position + 1}`;
    if (!String(item?.answer ?? "").trim()) return [`${prefix}: chưa có đáp án (dòng bắt đầu bằng "=")`];
    if (exercise.exerciseType === "MULTIPLE_CHOICE" && !(item.options?.length >= 2)) {
      return [`${prefix}: cần ít nhất 2 lựa chọn A, B`];
    }
    return [];
  });
}

export function parseLesson(text) {
  const source = String(text || "").trim();
  if (!source) return { exercises: [], errors: [] };
  const parsed = source.startsWith("{") || source.startsWith("[") ? parseJson(source) : parseText(source);
  if (parsed.errors.length) return parsed;
  const errors = parsed.exercises.flatMap(checkExercise);
  return { exercises: parsed.exercises, errors };
}
