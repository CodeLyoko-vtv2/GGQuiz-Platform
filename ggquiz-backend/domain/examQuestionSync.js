// Sửa câu hỏi của một bí kíp đã có: giữ lại id của câu không đổi (hoặc chỉ sửa đáp án, lời giải) để bài làm
// và kết quả thi trước đó vẫn trỏ đúng câu. Hàm thuần túy: controller ghi kế hoạch trả về vào cơ sở dữ liệu.

// Chuỗi so sánh không phụ thuộc thứ tự khóa: cột Json (jsonb) của Postgres tự sắp lại khóa của meta
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]));
  }
  return value ?? null;
}

const stable = (value) => JSON.stringify(canonical(value));

// Mọi thứ người soạn nhìn thấy của một câu; trùng hết thì câu coi như không đổi
const contentKey = (question) =>
  stable([
    question.type,
    question.prompt,
    question.passage || null,
    question.audioUrl || null,
    question.options || [],
    question.correctKey || "",
    question.explanation || null,
    question.meta || {},
  ]);

// Cùng dạng, cùng đề bài: là câu cũ được sửa đáp án, lời giải hoặc chuyển phần
const promptKey = (question) => stable([question.type, question.prompt]);

const FIELDS = ["prompt", "type", "audioUrl", "passage", "options", "correctKey", "explanation", "meta", "sortOrder"];

function sameRow(before, after) {
  return FIELDS.every((field) => stable(before[field]) === stable(after[field]));
}

/** Lấy câu cũ đầu tiên chưa dùng có cùng khóa. */
function take(pool, key) {
  const list = pool.get(key);
  if (!list?.length) return null;
  return list.shift();
}

function poolBy(questions, keyOf) {
  const pool = new Map();
  questions.forEach((question) => {
    const key = keyOf(question);
    if (!pool.has(key)) pool.set(key, []);
    pool.get(key).push(question);
  });
  return pool;
}

/**
 * Kế hoạch đồng bộ từ câu hỏi đang lưu (`current`, có id) sang danh sách mới (`next`, đã chuẩn hóa, có sortOrder).
 * Trả về { creates, updates: [{ id, data }], deletes: [id], changed }.
 */
function planQuestionSync(current, next) {
  const remaining = new Set(current.map((question) => question.id));
  const exact = poolBy(current, contentKey);
  const matched = new Array(next.length).fill(null);

  // Lượt 1: câu giữ nguyên nội dung (có thể chỉ đổi vị trí)
  next.forEach((question, index) => {
    const found = take(exact, contentKey(question));
    if (found) {
      matched[index] = found;
      remaining.delete(found.id);
    }
  });

  // Lượt 2: câu cùng đề bài nhưng sửa đáp án / lời giải / phần thi
  const loose = poolBy(
    current.filter((question) => remaining.has(question.id)),
    promptKey
  );
  next.forEach((question, index) => {
    if (matched[index]) return;
    const found = take(loose, promptKey(question));
    if (found) {
      matched[index] = found;
      remaining.delete(found.id);
    }
  });

  const creates = [];
  const updates = [];
  next.forEach((question, index) => {
    const before = matched[index];
    if (!before) creates.push(question);
    else if (!sameRow(before, question)) updates.push({ id: before.id, data: question });
  });
  const deletes = [...remaining];

  return { creates, updates, deletes, changed: creates.length + updates.length + deletes.length > 0 };
}

module.exports = { planQuestionSync };
