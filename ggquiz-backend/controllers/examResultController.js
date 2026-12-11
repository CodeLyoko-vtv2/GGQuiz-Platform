// "Kết quả thi" của một đề. Nghiệp vụ nằm ở services/examResultService.js
const results = require("../services/examResultService");
const { sendError } = require("../services/httpError");

const listResults = async (req, res) => {
  try {
    return res.json(await results.listMine(req.params.examId, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải kết quả thi", "List exam results error");
  }
};

const getResult = async (req, res) => {
  try {
    return res.json(await results.getMine(req.params, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải kết quả thi", "Get exam result error");
  }
};

const requestReview = async (req, res) => {
  try {
    const payload = await results.createReviewRequest(req.params, req.user.id, req.body);
    return res.status(201).json(payload);
  } catch (error) {
    return sendError(res, error, "Không thể gửi yêu cầu phúc khảo", "Create review request error");
  }
};

module.exports = { listResults, getResult, requestReview };
