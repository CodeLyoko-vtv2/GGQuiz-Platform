// Ghi Nhật ký hoạt động cho mọi thao tác ghi thành công trong /api/admin (bảng tên ở domain/adminActivity.js).
// Gắn ở đầu router quản trị; ghi sau khi phản hồi đã gửi xong nên không làm chậm hay làm hỏng thao tác.
const { describeAdminRequest } = require("../domain/adminActivity");
const activity = require("../services/adminActivityService");

function adminActivityMiddleware(req, res, next) {
  res.on("finish", () => {
    // req.admin chỉ có khi adminMiddleware đã cho qua
    if (!req.admin?.id || !req.route) return;
    const entry = describeAdminRequest({
      method: req.method,
      routePath: req.route.path,
      params: req.params,
      status: res.statusCode,
    });
    if (entry) activity.record(req.admin.id, entry, req);
  });
  next();
}

module.exports = adminActivityMiddleware;
