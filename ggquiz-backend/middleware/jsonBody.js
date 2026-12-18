// Đọc thân JSON với giới hạn theo route (domain/bodyLimits.js). Giữ nguyên bytes thô cho webhook thanh toán,
// vì cổng ký trên đúng chuỗi đã gửi. Lỗi thân (quá lớn, sai cú pháp) trả JSON như các API khác.
const express = require("express");
const { bodyLimitFor } = require("../domain/bodyLimits");

const keepRawBody = (req, _res, buf) => {
  req.rawBody = buf;
};
const parsers = new Map();

function parserFor(limit) {
  if (!parsers.has(limit)) parsers.set(limit, express.json({ limit, verify: keepRawBody }));
  return parsers.get(limit);
}

function jsonBody(req, res, next) {
  return parserFor(bodyLimitFor(req.method, req.path))(req, res, next);
}

/** Đặt sau mọi route: biến lỗi của thân yêu cầu thành JSON, lỗi khác chuyển tiếp như cũ. */
function bodyErrorHandler(error, _req, res, next) {
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ message: "Dữ liệu gửi lên quá lớn. Hãy giảm kích thước tệp hoặc nội dung rồi thử lại." });
  }
  if (error?.type === "entity.parse.failed") return res.status(400).json({ message: "Dữ liệu gửi lên không hợp lệ" });
  return next(error);
}

module.exports = { jsonBody, bodyErrorHandler };
