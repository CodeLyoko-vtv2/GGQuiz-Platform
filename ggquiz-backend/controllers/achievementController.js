const achievements = require("../services/achievementService");
const { sendError } = require("../services/httpError");

exports.sync = async (req, res) => {
  try {
    return res.json(await achievements.syncMine(req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể cập nhật thành tựu", "Achievement sync error");
  }
};

exports.markSeen = async (req, res) => {
  try {
    return res.json(await achievements.markSeen(req.user.id, req.body?.keys));
  } catch (error) {
    return sendError(res, error, "Không thể cập nhật thành tựu", "Achievement seen error");
  }
};

exports.getByUsername = async (req, res) => {
  try {
    return res.json(await achievements.getByUsername(req.params.username, req.user?.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải thành tựu", "Achievements error");
  }
};

exports.calendar = async (req, res) => {
  try {
    const { username } = req.params;
    return res.json(await achievements.calendar(username, req.user?.id, req.query.month, req.timeZone));
  } catch (error) {
    return sendError(res, error, "Không thể tải lịch chuyên cần", "Study calendar error");
  }
};
