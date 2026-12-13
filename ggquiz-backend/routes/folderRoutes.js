const express = require("express");
const {
  createFolder,
  updateFolder,
  deleteFolder,
  getMyFolders,
  getFolderById,
  addFolderItem,
  removeFolderItem,
  getMyExams,
  reorderFolderItems,
  setItemProgress,
} = require("../controllers/folderController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const router = express.Router();

// "/me" phải đứng trước "/:id"
router.get("/me", authMiddleware, getMyFolders);
router.get("/exams/me", authMiddleware, getMyExams);
// Không bắt buộc đăng nhập: controller tự chặn thư mục riêng tư với người không phải chủ
router.get("/:id", optionalAuthMiddleware, getFolderById);
router.post("/", authMiddleware, createFolder);
router.put("/:id", authMiddleware, updateFolder);
router.patch("/:id", authMiddleware, updateFolder);
router.delete("/:id", authMiddleware, deleteFolder);
router.post("/:id/items", authMiddleware, addFolderItem);
router.put("/:id/items/order", authMiddleware, reorderFolderItems);
router.put("/:id/items/:itemId/progress", authMiddleware, setItemProgress);
router.delete("/:id/items/:itemId", authMiddleware, removeFolderItem);
router.delete("/:id/items", authMiddleware, removeFolderItem);

module.exports = router;
