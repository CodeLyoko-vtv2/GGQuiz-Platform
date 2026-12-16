// Sách: sách PDF, mục lục (Unit -> tiểu mục) và bài tập kèm lời giải
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { EXERCISE_TYPES, sanitizeItems } = require("../domain/lessonExercise");
const { clean, requireText, mediaField } = require("./fields");
const { requireShelf } = require("./bookshelfService");
const { withSaved } = require("./librarySaveService");
const { readGrade, isPresetGrade } = require("../domain/bookGrades");
const { readBookType } = require("../domain/bookTypes");

const MAX_PAGE = 5000;
const MAX_BATCH = 50;

const BY_ORDER = [{ orderIndex: "asc" }, { id: "asc" }];

const TOC_INCLUDE = {
  units: {
    orderBy: BY_ORDER,
    include: {
      lessons: { orderBy: BY_ORDER, include: { _count: { select: { exercises: true } } } },
    },
  },
};

function pageNumber(value, label) {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    throw new HttpError(400, `${label} phải là số từ 1 đến ${MAX_PAGE}`);
  }
  return page;
}

/* ---------- Dữ liệu ghi xuống ---------- */

// partial = true khi sửa: chỉ đụng tới trường có gửi lên
function bookData(body = {}, { partial = false } = {}) {
  const data = {};
  const has = (key) => body[key] !== undefined;
  if (!partial || has("title")) data.title = requireText(body.title, 200, "Vui lòng nhập tên sách");
  if (has("subtitle")) data.subtitle = readBookType(body.subtitle);
  // Mục có sẵn hoặc tên khối lớp quản trị viên tự gõ (Thạc sĩ, Ôn thi THPTQG...), lưu nguyên văn làm `grade`
  if (has("grade")) data.grade = readGrade(body.grade);
  if (has("subject")) data.subject = requireText(body.subject, 80, "Vui lòng nhập môn học");
  if (has("coverUrl")) data.coverUrl = mediaField(body.coverUrl, "Ảnh bìa");
  if (has("pdfUrl")) data.pdfUrl = mediaField(body.pdfUrl, "Tệp PDF");
  if (has("totalPages")) {
    const total = Number(body.totalPages || 0);
    if (!Number.isInteger(total) || total < 0 || total > MAX_PAGE) {
      throw new HttpError(400, "Số trang không hợp lệ");
    }
    data.totalPages = total;
  }
  if (has("isPublished")) data.isPublished = Boolean(body.isPublished);
  // Sách luôn thuộc một kệ: bắt buộc khi thêm, và không được gỡ khỏi kệ khi sửa
  if (!partial || has("bookshelfId")) {
    const empty = body.bookshelfId === null || body.bookshelfId === undefined || body.bookshelfId === "";
    if (empty) throw new HttpError(400, "Chọn kệ sách");
    data.bookshelfId = parseId(body.bookshelfId, "Mã kệ sách");
  }
  return data;
}

function unitData(body = {}, { partial = false } = {}) {
  const data = {};
  const has = (key) => body[key] !== undefined;
  if (!partial || has("code")) data.code = requireText(body.code, 40, "Vui lòng nhập mã, ví dụ Unit 1");
  if (has("title")) data.title = clean(body.title, 200);
  if (has("startPage")) data.startPage = pageNumber(body.startPage, "Trang bắt đầu");
  return data;
}

function lessonData(body = {}, { partial = false } = {}) {
  const data = {};
  const has = (key) => body[key] !== undefined;
  if (!partial || has("title")) data.title = requireText(body.title, 200, "Vui lòng nhập tên mục");
  if (has("sectionTag")) data.sectionTag = clean(body.sectionTag, 60);
  if (has("pdfPage")) data.pdfPage = pageNumber(body.pdfPage, "Trang PDF");
  // Để trống (null) nghĩa là mục chỉ nằm gọn trong trang bắt đầu
  if (has("pdfEndPage")) {
    const empty = body.pdfEndPage === null || body.pdfEndPage === "";
    data.pdfEndPage = empty ? null : pageNumber(body.pdfEndPage, "Đến trang PDF");
  }
  return data;
}

function checkPageRange(start, end) {
  if (end != null && end < start) {
    throw new HttpError(400, "“Đến trang PDF” không được nhỏ hơn “Từ trang PDF”");
  }
}

function exerciseData(body = {}) {
  const exerciseType = clean(body?.exerciseType, 40);
  if (!EXERCISE_TYPES.includes(exerciseType)) throw new HttpError(400, "Loại bài tập không hợp lệ");
  const { items, error } = sanitizeItems(exerciseType, body.items);
  if (error) throw new HttpError(400, error);
  return {
    exerciseType,
    instruction: clean(body.instruction, 1000),
    audioUrl: mediaField(body.audioUrl, "Liên kết âm thanh"),
    itemsJson: items,
  };
}

/* ---------- Định dạng trả về ---------- */

function formatBook({ _count, ...book }) {
  return _count ? { ...book, unitCount: _count.units } : book;
}

function formatTree({ units, ...book }) {
  return {
    ...book,
    units: units.map(({ lessons, ...unit }) => ({
      ...unit,
      lessons: lessons.map(({ _count, ...lesson }) => ({ ...lesson, exerciseCount: _count.exercises })),
    })),
  };
}

function formatExercise({ itemsJson, ...exercise }) {
  return { ...exercise, items: Array.isArray(itemsJson) ? itemsJson : [] };
}

function formatLesson({ exercises, ...lesson }) {
  return { ...lesson, exercises: exercises.map(formatExercise) };
}

/* ---------- Tiện ích truy vấn ---------- */

async function requireRow(model, rawId, notFound) {
  const row = await model.findUnique({ where: { id: parseId(rawId) } });
  if (!row) throw new HttpError(404, notFound);
  return row;
}

async function nextOrder(model, where) {
  const last = await model.aggregate({ where, _max: { orderIndex: true } });
  return (last._max.orderIndex ?? -1) + 1;
}

/** Đổi chỗ một mục với mục đứng ngay trên/dưới nó trong cùng cha. */
async function move(model, parentKey, row, direction) {
  if (direction !== "up" && direction !== "down") {
    throw new HttpError(400, "Hướng di chuyển không hợp lệ");
  }
  const siblings = await model.findMany({
    where: { [parentKey]: row[parentKey] },
    orderBy: BY_ORDER,
    select: { id: true },
  });
  const ids = siblings.map((item) => item.id);
  const from = ids.indexOf(row.id);
  const to = from + (direction === "up" ? -1 : 1);
  if (to < 0 || to >= ids.length) return;
  [ids[from], ids[to]] = [ids[to], ids[from]];
  await prisma.$transaction(
    ids.map((id, orderIndex) => model.update({ where: { id }, data: { orderIndex } }))
  );
}

/* ---------- Người học: chỉ thấy sách đã công bố ---------- */

async function listPublished() {
  const books = await prisma.textbook.findMany({
    // Sách trên kệ đang ẩn thì ẩn theo kệ, như ở Hầm ngục cổ ngữ
    where: { isPublished: true, OR: [{ bookshelfId: null }, { bookshelf: { isPublished: true } }] },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { units: true } } },
  });
  return books.map(formatBook);
}

async function getPublished(bookId, viewerId) {
  const book = await prisma.textbook.findFirst({
    where: { id: parseId(bookId, "Mã sách"), isPublished: true },
    include: TOC_INCLUDE,
  });
  if (!book) throw new HttpError(404, "Không tìm thấy sách");
  const [present] = await withSaved(viewerId, "textbook", [formatTree(book)]);
  return present;
}

async function getPublishedLesson(bookId, lessonId) {
  const lesson = await prisma.textbookLesson.findFirst({
    where: {
      id: parseId(lessonId, "Mã bài học"),
      unit: { textbookId: parseId(bookId, "Mã sách"), textbook: { isPublished: true } },
    },
    include: { exercises: { orderBy: BY_ORDER } },
  });
  if (!lesson) throw new HttpError(404, "Không tìm thấy bài học");
  return formatLesson(lesson);
}

/* ---------- Biên soạn ---------- */

// Khối lớp được lọc ở admin trên danh sách đã tải, để bộ lọc có cả các tên tự nhập
async function listAll({ q, published, bookshelfId } = {}) {
  const where = {};
  if (bookshelfId === "none") where.bookshelfId = null;
  else if (/^\d+$/.test(String(bookshelfId || ""))) where.bookshelfId = Number(bookshelfId);
  const keyword = clean(q, 100);
  if (keyword) where.title = { contains: keyword, mode: "insensitive" };
  if (published === "true" || published === "false") where.isPublished = published === "true";
  const books = await prisma.textbook.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { units: true } }, bookshelf: { select: { id: true, title: true } } },
  });
  return books.map(formatBook);
}

async function getTree(bookId) {
  const book = await prisma.textbook.findUnique({
    where: { id: parseId(bookId, "Mã sách") },
    include: TOC_INCLUDE,
  });
  if (!book) throw new HttpError(404, "Không tìm thấy sách");
  return formatTree(book);
}

// Báo lỗi rõ ràng thay vì để khóa ngoại của cơ sở dữ liệu từ chối
async function checkShelf(data) {
  if (data.bookshelfId) await requireShelf(data.bookshelfId);
  return data;
}

// Tên tự nhập chỉ khác hoa / thường với một khối lớp đã có ("thạc sĩ" và "Thạc sĩ") thì dùng lại tên đã có,
// để bộ lọc không hiện hai nút cho cùng một khối lớp
async function reuseGradeName(data) {
  if (!data.grade || isPresetGrade(data.grade)) return data;
  const same = await prisma.textbook.findFirst({
    where: { grade: { equals: data.grade, mode: "insensitive" } },
    select: { grade: true },
    orderBy: { id: "asc" },
  });
  if (same) data.grade = same.grade;
  return data;
}

const prepareBook = async (data) => reuseGradeName(await checkShelf(data));

async function createBook(body) {
  return prisma.textbook.create({ data: await prepareBook(bookData(body)) });
}

async function updateBook(bookId, body) {
  const book = await requireRow(prisma.textbook, bookId, "Không tìm thấy sách");
  const data = await prepareBook(bookData(body, { partial: true }));
  return prisma.textbook.update({ where: { id: book.id }, data });
}

async function deleteBook(bookId) {
  const book = await requireRow(prisma.textbook, bookId, "Không tìm thấy sách");
  await prisma.textbook.delete({ where: { id: book.id } });
}

async function createUnit(bookId, body) {
  const book = await requireRow(prisma.textbook, bookId, "Không tìm thấy sách");
  const data = unitData(body);
  const orderIndex = await nextOrder(prisma.textbookUnit, { textbookId: book.id });
  return prisma.textbookUnit.create({ data: { ...data, textbookId: book.id, orderIndex } });
}

async function updateUnit(unitId, body) {
  const unit = await requireRow(prisma.textbookUnit, unitId, "Không tìm thấy Unit");
  return prisma.textbookUnit.update({ where: { id: unit.id }, data: unitData(body, { partial: true }) });
}

async function moveUnit(unitId, direction) {
  const unit = await requireRow(prisma.textbookUnit, unitId, "Không tìm thấy Unit");
  await move(prisma.textbookUnit, "textbookId", unit, direction);
}

async function deleteUnit(unitId) {
  const unit = await requireRow(prisma.textbookUnit, unitId, "Không tìm thấy Unit");
  await prisma.textbookUnit.delete({ where: { id: unit.id } });
}

async function createLesson(unitId, body) {
  const unit = await requireRow(prisma.textbookUnit, unitId, "Không tìm thấy Unit");
  const data = lessonData(body);
  checkPageRange(data.pdfPage ?? 1, data.pdfEndPage);
  const orderIndex = await nextOrder(prisma.textbookLesson, { unitId: unit.id });
  return prisma.textbookLesson.create({ data: { ...data, unitId: unit.id, orderIndex } });
}

async function getLesson(lessonId) {
  const lesson = await prisma.textbookLesson.findUnique({
    where: { id: parseId(lessonId, "Mã bài học") },
    include: { exercises: { orderBy: BY_ORDER } },
  });
  if (!lesson) throw new HttpError(404, "Không tìm thấy bài học");
  return formatLesson(lesson);
}

async function updateLesson(lessonId, body) {
  const lesson = await requireRow(prisma.textbookLesson, lessonId, "Không tìm thấy bài học");
  const data = lessonData(body, { partial: true });
  // Khoảng trang sau khi sửa: trường không gửi lấy theo giá trị đang lưu
  checkPageRange(data.pdfPage ?? lesson.pdfPage, data.pdfEndPage === undefined ? lesson.pdfEndPage : data.pdfEndPage);
  return prisma.textbookLesson.update({ where: { id: lesson.id }, data });
}

async function moveLesson(lessonId, direction) {
  const lesson = await requireRow(prisma.textbookLesson, lessonId, "Không tìm thấy bài học");
  await move(prisma.textbookLesson, "unitId", lesson, direction);
}

async function deleteLesson(lessonId) {
  const lesson = await requireRow(prisma.textbookLesson, lessonId, "Không tìm thấy bài học");
  await prisma.textbookLesson.delete({ where: { id: lesson.id } });
}

/** Thêm một bài tập, hoặc cả loạt khi nhập nhanh ({ exercises: [...] }); sai một bài thì không ghi gì. */
async function createExercises(lessonId, body) {
  const lesson = await requireRow(prisma.textbookLesson, lessonId, "Không tìm thấy bài học");
  const list = Array.isArray(body?.exercises) ? body.exercises : [body];
  if (!list.length) throw new HttpError(400, "Chưa có bài tập nào để thêm");
  if (list.length > MAX_BATCH) throw new HttpError(400, `Mỗi lần thêm tối đa ${MAX_BATCH} bài tập`);

  const prepared = list.map((entry, index) => {
    try {
      return exerciseData(entry);
    } catch (error) {
      if (list.length > 1 && error instanceof HttpError) {
        throw new HttpError(error.status, `Bài ${index + 1}: ${error.message}`);
      }
      throw error;
    }
  });

  const start = await nextOrder(prisma.lessonExercise, { lessonId: lesson.id });
  const created = await prisma.$transaction(
    prepared.map((data, index) =>
      prisma.lessonExercise.create({ data: { ...data, lessonId: lesson.id, orderIndex: start + index } })
    )
  );
  return created.map(formatExercise);
}

async function updateExercise(exerciseId, body) {
  const exercise = await requireRow(prisma.lessonExercise, exerciseId, "Không tìm thấy bài tập");
  const row = await prisma.lessonExercise.update({
    where: { id: exercise.id },
    data: exerciseData(body),
  });
  return formatExercise(row);
}

async function moveExercise(exerciseId, direction) {
  const exercise = await requireRow(prisma.lessonExercise, exerciseId, "Không tìm thấy bài tập");
  await move(prisma.lessonExercise, "lessonId", exercise, direction);
}

async function deleteExercise(exerciseId) {
  const exercise = await requireRow(prisma.lessonExercise, exerciseId, "Không tìm thấy bài tập");
  await prisma.lessonExercise.delete({ where: { id: exercise.id } });
}

module.exports = {
  listPublished,
  getPublished,
  getPublishedLesson,
  listAll,
  getTree,
  createBook,
  updateBook,
  deleteBook,
  createUnit,
  updateUnit,
  moveUnit,
  deleteUnit,
  createLesson,
  getLesson,
  updateLesson,
  moveLesson,
  deleteLesson,
  createExercises,
  updateExercise,
  moveExercise,
  deleteExercise,
};
