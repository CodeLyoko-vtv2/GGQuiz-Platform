const shareService = require("../services/shareService");
const { sendError } = require("../services/httpError");

exports.shareByEmail = async (req, res) => {
  try {
    return res.status(200).json(await shareService.shareByEmail(req.user.id, req.body));
  } catch (error) {
    return sendError(res, error, "Lỗi máy chủ khi chia sẻ", "shareByEmail error");
  }
};
