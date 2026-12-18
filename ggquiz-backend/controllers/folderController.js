// Hành trang: chỉ lo HTTP, nghiệp vụ nằm ở services/folderService.js
const folders = require("../services/folderService");
const folderList = require("../services/folderListService");
const stageCompletion = require("../services/stageCompletionService");
const { sendError } = require("../services/httpError");

const handle = (action, status = 200) => async (req, res) => {
  try {
    return res.status(status).json(await action(req));
  } catch (error) {
    return sendError(res, error, "Lỗi máy chủ", `Folder ${req.method} ${req.path}`);
  }
};

exports.listFolders = handle(async (req) => folderList.list(req.query.filter, req.user.id));

exports.getMyFolders =handle(async (req) => ({ folders: await folders.listMine(req.user.id) }));

exports.getMyExams = handle(async (req) => ({ exams: await folders.listOwnExams(req.user.id) }));

// Khách (chưa đăng nhập) vẫn xem được hành trang công khai / chỉ có liên kết
exports.getFolderById = handle(async (req) => ({
  folder: await folders.getDetail(req.params.id, req.user?.id || null),
}));

exports.createFolder = handle(
  async (req) => ({ message: "Tạo hành trang thành công", folder: await folders.create(req.user.id, req.body) }),
  201
);

exports.updateFolder = handle(async (req) => ({
  message: "Đã cập nhật hành trang",
  folder: await folders.update(req.user.id, req.params.id, req.body),
}));

exports.deleteFolder = handle(async (req) => {
  await folders.remove(req.user.id, req.params.id);
  return { message: "Đã xóa hành trang" };
});

exports.addFolderItem = handle(async (req) => ({
  message: "Đã trang bị vào hành trang",
  ...(await folders.addItem(req.user.id, req.params.id, req.body)),
}));

exports.getSavedFolders = handle(async (req) => ({ folders: await folders.listSaved(req.user.id) }));

exports.getRecentFolders = handle(async (req) => ({ folders: await folders.listRecent(req.user.id) }));

exports.toggleSaveFolder = handle(async (req) => folders.toggleSave(req.user.id, req.params.id));

exports.removeFolderItem = handle(async (req) => {
  await folders.removeItem(req.user.id, req.params.id, {
    itemId: req.params.itemId || req.body?.itemId,
    itemType: req.body?.itemType || req.query?.itemType,
    refId: req.body?.refId || req.query?.refId,
  });
  return { message: "Đã tháo khỏi hành trang" };
});

exports.reorderFolderItems = handle(async (req) => {
  await folders.reorderItems(req.user.id, req.params.id, req.body?.itemIds);
  return { message: "Đã đổi thứ tự lộ trình" };
});

// Xác thực hoàn thành chặng bằng bằng chứng thật (services/stageCompletionService.js)
// Chặng vừa hoàn thành thì middleware trackStudy ghi một buổi học
const markStudied = (req, result) => {
  req.res.locals.stageCompleted = Boolean(result.newlyCompleted);
  return result;
};

exports.verifyItem = handle(async (req) =>
  markStudied(req, await stageCompletion.verify(req.user.id, req.params.id, req.params.itemId, req.body || {}))
);

exports.setItemProgress = handle(async (req) =>
  markStudied(req, await folders.setProgress(req.user.id, req.params.id, req.params.itemId, req.body?.completed === true))
);
