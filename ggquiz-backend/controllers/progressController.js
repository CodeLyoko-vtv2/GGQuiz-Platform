const progress = require("../services/progressService");
const { sendError } = require("../services/httpError");

exports.getProfileProgress = async (req, res) => {
  try {
    return res.json(await progress.getProfileProgress(req.params.username, req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải tiến độ học tập", "Profile progress error");
  }
};

exports.markRankSeen = async (req, res) => {
  try {
    return res.json(await progress.markRankSeen(req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể cập nhật hạng", "Rank seen error");
  }
};

exports.completeStudySet = async (req, res) => {
  try {
    const reward = await progress.completeSet(req.user.id, req.params.id, req.body?.cardIds);
    return res.json({ reward });
  } catch (error) {
    return sendError(res, error, "Không thể ghi nhận hoàn thành bộ thẻ", "Complete study set error");
  }
};

exports.recordBookPages = async (req, res) => {
  try {
    return res.json(await progress.recordBookPages(req.user.id, req.params.id, req.body));
  } catch (error) {
    return sendError(res, error, "Không thể ghi nhận trang đã đọc", "Book progress error");
  }
};
