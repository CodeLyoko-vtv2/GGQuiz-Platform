// Kệ sách: trang quản trị biên soạn, người học chỉ đọc. Nghiệp vụ nằm ở services/bookshelfService.js
const bookshelves = require("../services/bookshelfService");
const { sendError } = require("../services/httpError");

const handle = (action, fallback, status = 200) => async (req, res) => {
  try {
    return res.status(status).json(await action(req));
  } catch (error) {
    return sendError(res, error, fallback, `Bookshelf ${req.method} ${req.path}`);
  }
};

exports.listLibrary = handle((req) => bookshelves.listLibrary(req.user?.id), "Không thể tải Thư viện Hogwarts");

exports.listSaved = handle((req) => bookshelves.listSaved(req.user.id), "Không thể tải kệ và sách đã lưu");

exports.listRecent = handle((req) => bookshelves.listRecent(req.user.id), "Không thể tải kệ và sách xem gần đây");

exports.list = handle(async () => ({ bookshelves: await bookshelves.listAll() }), "Không thể tải danh sách kệ sách");
exports.create = handle(
  async (req) => ({ bookshelf: await bookshelves.create(req.body) }),
  "Không thể thêm kệ sách",
  201
);
exports.update = handle(
  async (req) => ({ bookshelf: await bookshelves.update(req.params.id, req.body) }),
  "Không thể lưu kệ sách"
);
exports.move = handle(async (req) => {
  await bookshelves.move(req.params.id, req.body?.direction);
  return { message: "Đã đổi thứ tự" };
}, "Không thể đổi thứ tự");
exports.remove = handle(async (req) => {
  await bookshelves.remove(req.params.id);
  return { message: "Đã xóa kệ sách" };
}, "Không thể xóa kệ sách");
