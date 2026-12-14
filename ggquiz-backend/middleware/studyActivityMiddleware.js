// Ghi buổi học cho lịch chuyên cần sau khi thao tác học thành công.
const { recordActivity } = require("../services/achievementService");

/** `refIdOf(req)` trả về mã học liệu, hoặc giá trị không phải số để bỏ qua lần này. */
const trackStudy = (kind, refIdOf = (req) => req.params.id) => (req, res, next) => {
  res.on("finish", () => {
    if (res.statusCode < 300 && req.user?.id) {
      recordActivity(req.user.id, kind, Number(refIdOf(req)), req.timeZone);
    }
  });
  next();
};

module.exports = trackStudy;
