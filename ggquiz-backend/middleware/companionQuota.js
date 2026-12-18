// Mỗi câu hỏi AI dùng một lượt của Siêu thú chủ chiến; phản hồi lỗi thì hoàn lại lượt.
const { reserveQuestion } = require("../services/companionQuotaService");
const { sendError } = require("../services/httpError");

async function companionQuota(req, res, next) {
  try {
    const { companion, release } = await reserveQuestion(req.user.id);
    req.companion = companion;
    let released = false;
    const refund = () => {
      if (released) return;
      released = true;
      release();
    };
    // Câu trả lời dạng luồng đã gửi mã 200 trước khi biết kết quả, nên tự gọi khi thất bại
    res.locals.refundQuestion = refund;
    res.on("finish", () => {
      if (res.statusCode >= 400) refund();
    });
    // Người dùng đóng kết nối trước khi có câu trả lời
    res.on("close", () => {
      if (!res.writableFinished) refund();
    });
    return next();
  } catch (error) {
    return sendError(res, error, "Không kiểm tra được hạn mức của Siêu thú", "Companion quota error");
  }
}

module.exports = companionQuota;
