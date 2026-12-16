const express = require("express");
const {
  createFolder,
  updateFolder,
  deleteFolder,
  listFolders,
  getMyFolders,
  getFolderById,
  addFolderItem,
  removeFolderItem,
  getMyExams,
  reorderFolderItems,
  setItemProgress,
  verifyItem,
  getSavedFolders,
  getRecentFolders,
  toggleSaveFolder,
} = require("../controllers/folderController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const trackStudy = require("../middleware/studyActivityMiddleware");
const { trackView } = require("../controllers/discoveryController");

const router = express.Router();

// "/me" phải đứng trước "/:id"
router.get("/", authMiddleware, listFolders);
router.get("/me", authMiddleware, getMyFolders);
router.get("/exams/me", authMiddleware, getMyExams);
router.get("/saved", authMiddleware, getSavedFolders);
router.get("/recent", authMiddleware, getRecentFolders);
// Không bắt buộc đăng nhập: controller tự chặn thư mục riêng tư với người không phải chủ
router.get("/:id", optionalAuthMiddleware, getFolderById);
router.post("/", authMiddleware, createFolder);
router.post("/:id/save", authMiddleware, toggleSaveFolder);
router.post("/:id/view", authMiddleware, trackView("folder"));
router.put("/:id", authMiddleware, updateFolder);
router.patch("/:id", authMiddleware, updateFolder);
router.delete("/:id", authMiddleware, deleteFolder);
router.post("/:id/items", authMiddleware, addFolderItem);
router.put("/:id/items/order", authMiddleware, reorderFolderItems);
// Chặng chỉ hoàn thành khi đạt điều kiện thật; buổi học ghi theo hành trang khi chặng vừa được xác thực
const stageStudy = trackStudy("stage", (req) => (req.res.locals.stageCompleted ? req.params.id : NaN));
router.post("/:id/items/:itemId/verify", authMiddleware, stageStudy, verifyItem);
router.put("/:id/items/:itemId/progress", authMiddleware, stageStudy, setItemProgress);
router.delete("/:id/items/:itemId", authMiddleware, removeFolderItem);
router.delete("/:id/items", authMiddleware, removeFolderItem);

module.exports = router;
