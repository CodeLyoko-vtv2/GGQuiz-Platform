// "Chấm thi" của một đề. Nghiệp vụ nằm ở services/gradingService.js
const grading = require("../services/gradingService");
const { sendError } = require("../services/httpError");

const listSessions = async (req, res) => {
  try {
    return res.json(await grading.listHostedSessions(req.params.examId, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải danh sách đợt thi", "List grading sessions error");
  }
};

const getSession = async (req, res) => {
  try {
    return res.json(await grading.getSessionOverview(req.params, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải đợt thi", "Get grading session error");
  }
};

const getParticipant = async (req, res) => {
  try {
    return res.json(await grading.getParticipantSheet(req.params, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải bài làm", "Get participant sheet error");
  }
};

const saveGrade = async (req, res) => {
  try {
    return res.json(await grading.saveParticipantGrade(req.params, req.user.id, req.body));
  } catch (error) {
    return sendError(res, error, "Không thể lưu điểm", "Save participant grade error");
  }
};

const suggest = async (req, res) => {
  try {
    return res.json(await grading.suggestGrades(req.params, req.user.id));
  } catch (error) {
    return sendError(res, error, "Thần thú hộ mệnh chưa gợi ý được điểm", "Suggest grades error");
  }
};

const publish = async (req, res) => {
  try {
    return res.json(await grading.publishSession(req.params, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể công bố kết quả", "Publish session error");
  }
};

module.exports = { listSessions, getSession, getParticipant, saveGrade, suggest, publish };
