// Biên soạn giáo trình (trang quản trị). Nghiệp vụ nằm ở services/curriculumService.js
const curriculum = require("../services/curriculumService");
const { sendError } = require("../services/httpError");

const handle = (action, fallback, status = 200) => async (req, res) => {
  try {
    return res.status(status).json(await action(req));
  } catch (error) {
    return sendError(res, error, fallback, `Curriculum ${req.method} ${req.path}`);
  }
};

exports.listTextbooks = handle(
  async (req) => ({ textbooks: await curriculum.listAll(req.query) }),
  "Không thể tải danh sách sách"
);
exports.getTextbook = handle(
  async (req) => ({ textbook: await curriculum.getTree(req.params.id) }),
  "Không thể tải sách"
);
exports.createTextbook = handle(
  async (req) => ({ textbook: await curriculum.createBook(req.body) }),
  "Không thể thêm sách",
  201
);
exports.updateTextbook = handle(
  async (req) => ({ textbook: await curriculum.updateBook(req.params.id, req.body) }),
  "Không thể lưu sách"
);
exports.deleteTextbook = handle(async (req) => {
  await curriculum.deleteBook(req.params.id);
  return { message: "Đã xóa sách" };
}, "Không thể xóa sách");

exports.createUnit = handle(
  async (req) => ({ unit: await curriculum.createUnit(req.params.id, req.body) }),
  "Không thể thêm Unit",
  201
);
exports.updateUnit = handle(
  async (req) => ({ unit: await curriculum.updateUnit(req.params.id, req.body) }),
  "Không thể lưu Unit"
);
exports.moveUnit = handle(async (req) => {
  await curriculum.moveUnit(req.params.id, req.body?.direction);
  return { message: "Đã đổi thứ tự" };
}, "Không thể đổi thứ tự");
exports.deleteUnit = handle(async (req) => {
  await curriculum.deleteUnit(req.params.id);
  return { message: "Đã xóa Unit" };
}, "Không thể xóa Unit");

exports.createLesson = handle(
  async (req) => ({ lesson: await curriculum.createLesson(req.params.id, req.body) }),
  "Không thể thêm mục",
  201
);
exports.getLesson = handle(
  async (req) => ({ lesson: await curriculum.getLesson(req.params.id) }),
  "Không thể tải bài học"
);
exports.updateLesson = handle(
  async (req) => ({ lesson: await curriculum.updateLesson(req.params.id, req.body) }),
  "Không thể lưu mục"
);
exports.moveLesson = handle(async (req) => {
  await curriculum.moveLesson(req.params.id, req.body?.direction);
  return { message: "Đã đổi thứ tự" };
}, "Không thể đổi thứ tự");
exports.deleteLesson = handle(async (req) => {
  await curriculum.deleteLesson(req.params.id);
  return { message: "Đã xóa mục" };
}, "Không thể xóa mục");

exports.createExercises = handle(
  async (req) => ({ exercises: await curriculum.createExercises(req.params.id, req.body) }),
  "Không thể thêm bài tập",
  201
);
exports.updateExercise = handle(
  async (req) => ({ exercise: await curriculum.updateExercise(req.params.id, req.body) }),
  "Không thể lưu bài tập"
);
exports.moveExercise = handle(async (req) => {
  await curriculum.moveExercise(req.params.id, req.body?.direction);
  return { message: "Đã đổi thứ tự" };
}, "Không thể đổi thứ tự");
exports.deleteExercise = handle(async (req) => {
  await curriculum.deleteExercise(req.params.id);
  return { message: "Đã xóa bài tập" };
}, "Không thể xóa bài tập");
