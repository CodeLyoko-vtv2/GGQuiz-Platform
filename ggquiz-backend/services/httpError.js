/** Lỗi nghiệp vụ có mã HTTP; tầng service ném ra, controller chuyển thành phản hồi. */
class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

/** HttpError trả đúng mã và thông báo; lỗi khác ghi log rồi trả 500 với thông báo chung. */
function sendError(res, error, fallback, label) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message, ...error.extra });
  }
  console.error(`${label}:`, error);
  return res.status(500).json({ message: fallback });
}

/** Số nguyên dương từ tham số đường dẫn, hoặc ném lỗi 400. */
function parseId(raw, name = "ID") {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, `${name} không hợp lệ`);
  return id;
}

module.exports = { HttpError, sendError, parseId };
