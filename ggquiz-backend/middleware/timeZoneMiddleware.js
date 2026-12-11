const { resolveTimeZone } = require("../domain/time");

/** Gắn `req.timeZone` (múi giờ người xem) từ header X-Timezone mà web và admin gửi kèm. */
module.exports = (req, res, next) => {
  req.timeZone = resolveTimeZone(req.get("x-timezone"));
  next();
};
