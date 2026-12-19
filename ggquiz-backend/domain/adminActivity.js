// Mô tả thao tác của Quản trị viên cho Nhật ký hoạt động. Thuần, không I/O (test/adminAccess.test.js).

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Khóa là "METHOD đường-dẫn-route" đúng như khai báo trong routes/adminRoutes.js.
 * `target` là loại đối tượng; mã định danh lấy từ :id nếu có.
 */
const ROUTE_ACTIONS = {
  "POST /upload": { action: "file.upload", target: "file", summary: "Tải tệp lên" },
  "POST /bookshelves": { action: "bookshelf.create", target: "bookshelf", summary: "Tạo kệ sách" },
  "PUT /bookshelves/:id": { action: "bookshelf.update", target: "bookshelf", summary: "Sửa kệ sách" },
  "POST /bookshelves/:id/move": { action: "bookshelf.move", target: "bookshelf", summary: "Đổi thứ tự kệ sách" },
  "DELETE /bookshelves/:id": { action: "bookshelf.delete", target: "bookshelf", summary: "Xóa kệ sách" },
  "POST /textbooks": { action: "textbook.create", target: "textbook", summary: "Tạo sách" },
  "PUT /textbooks/:id": { action: "textbook.update", target: "textbook", summary: "Sửa sách" },
  "DELETE /textbooks/:id": { action: "textbook.delete", target: "textbook", summary: "Xóa sách" },
  "POST /textbooks/:id/units": { action: "unit.create", target: "textbook", summary: "Thêm Unit vào sách" },
  "PUT /textbook-units/:id": { action: "unit.update", target: "unit", summary: "Sửa Unit" },
  "POST /textbook-units/:id/move": { action: "unit.move", target: "unit", summary: "Đổi thứ tự Unit" },
  "DELETE /textbook-units/:id": { action: "unit.delete", target: "unit", summary: "Xóa Unit" },
  "POST /textbook-units/:id/lessons": { action: "lesson.create", target: "unit", summary: "Thêm tiểu mục" },
  "PUT /textbook-lessons/:id": { action: "lesson.update", target: "lesson", summary: "Sửa tiểu mục" },
  "POST /textbook-lessons/:id/move": { action: "lesson.move", target: "lesson", summary: "Đổi thứ tự tiểu mục" },
  "DELETE /textbook-lessons/:id": { action: "lesson.delete", target: "lesson", summary: "Xóa tiểu mục" },
  "POST /textbook-lessons/:id/exercises": { action: "exercise.create", target: "lesson", summary: "Thêm bài tập" },
  "PUT /lesson-exercises/:id": { action: "exercise.update", target: "exercise", summary: "Sửa bài tập" },
  "POST /lesson-exercises/:id/move": { action: "exercise.move", target: "exercise", summary: "Đổi thứ tự bài tập" },
  "DELETE /lesson-exercises/:id": { action: "exercise.delete", target: "exercise", summary: "Xóa bài tập" },
  "PATCH /users/:id": { action: "user.update", target: "user", summary: "Cập nhật người dùng" },
  "POST /users/:id/gift": { action: "user.gift", target: "user", summary: "Tặng quà cho người dùng" },
  "POST /users/:id/verify-email": { action: "user.verify", target: "user", summary: "Xác minh email thủ công" },
  "DELETE /users/:id/unverified": { action: "user.delete", target: "user", summary: "Xóa tài khoản chưa xác minh" },
  "PATCH /reports/:id": { action: "report.update", target: "report", summary: "Xử lý báo cáo vi phạm" },
  "PATCH /feedback/:id": { action: "feedback.update", target: "feedback", summary: "Xử lý phản hồi" },
  "POST /top-ups/:id/approve": { action: "topup.approve", target: "topup", summary: "Duyệt yêu cầu nạp GGCoin" },
  "POST /top-ups/:id/reject": { action: "topup.reject", target: "topup", summary: "Từ chối yêu cầu nạp GGCoin" },
  "PATCH /me": { action: "self.profile", target: "user", summary: "Cập nhật hồ sơ quản trị" },
  "POST /admins": { action: "admin.create", target: "user", summary: "Tạo tài khoản Quản trị viên" },
  "PATCH /admins/:id": { action: "admin.update", target: "user", summary: "Đổi quyền truy cập của Quản trị viên" },
};

/** Sự kiện ghi tay ở service (không qua middleware). */
const EVENTS = {
  login: { action: "auth.login", target: "user", summary: "Đăng nhập khu vực quản trị" },
  passwordChange: { action: "auth.password", target: "user", summary: "Đổi mật khẩu" },
  passwordReset: { action: "auth.reset", target: "user", summary: "Đặt lại mật khẩu bằng mã xác nhận" },
};

/** Nhóm hiển thị trong bộ lọc của trang Nhật ký hoạt động. */
const ACTION_GROUPS = {
  auth: "Đăng nhập & bảo mật",
  self: "Hồ sơ",
  admin: "Quản trị viên",
  user: "Người dùng",
  bookshelf: "Kệ sách",
  textbook: "Sách",
  unit: "Sách",
  lesson: "Sách",
  exercise: "Sách",
  file: "Tệp",
  report: "Báo cáo",
  feedback: "Báo cáo",
  topup: "Nạp GGCoin",
};

const groupOf = (action) => String(action || "").split(".")[0];

/**
 * Thao tác ghi thành công cần lưu, hoặc null (đọc, lỗi, route lạ).
 * `routePath` là mẫu route đã khớp (req.route.path), `params` là req.params.
 */
function describeAdminRequest({ method, routePath, params = {}, status }) {
  const verb = String(method || "").toUpperCase();
  if (!WRITE_METHODS.has(verb) || !(status >= 200 && status < 400)) return null;
  const entry = ROUTE_ACTIONS[`${verb} ${routePath}`];
  if (!entry) return null;
  const targetId = params.id === undefined ? "" : String(params.id).slice(0, 64);
  return {
    action: entry.action,
    targetType: entry.target,
    targetId,
    summary: targetId ? `${entry.summary} #${targetId}` : entry.summary,
  };
}

/** Bản ghi cho một sự kiện ghi tay (EVENTS). */
function describeEvent(name, targetId = "") {
  const entry = EVENTS[name];
  if (!entry) throw new Error(`Unknown admin event: ${name}`);
  return { action: entry.action, targetType: entry.target, targetId: String(targetId || ""), summary: entry.summary };
}

module.exports = { ROUTE_ACTIONS, EVENTS, ACTION_GROUPS, groupOf, describeAdminRequest, describeEvent };
