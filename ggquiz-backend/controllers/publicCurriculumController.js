// Giáo trình cho người học (chỉ sách đã công bố). Nghiệp vụ nằm ở services/curriculumService.js
const curriculum = require("../services/curriculumService");
const { sendError } = require("../services/httpError");

exports.listTextbooks = async (req, res) => {
  try {
    return res.json({ textbooks: await curriculum.listPublished() });
  } catch (error) {
    return sendError(res, error, "Không thể tải Thư viện Hogwarts", "List textbooks error");
  }
};

exports.getTextbook = async (req, res) => {
  try {
    return res.json({ textbook: await curriculum.getPublished(req.params.id, req.user?.id) });
  } catch (error) {
    return sendError(res, error, "Không thể tải sách", "Get textbook error");
  }
};

exports.getLesson = async (req, res) => {
  try {
    const { id, lessonId } = req.params;
    return res.json({ lesson: await curriculum.getPublishedLesson(id, lessonId) });
  } catch (error) {
    return sendError(res, error, "Không thể tải lời giải", "Get textbook lesson error");
  }
};
