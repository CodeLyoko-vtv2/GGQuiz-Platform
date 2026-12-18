const express = require("express");
const {
  createStudySet,
  getAllStudySets,
  getDashboardStudySets,
  getStudySetById,
  recordStudySetView,
  getMyStudySets,
  searchStudySets,
  toggleSaveStudySet,
  updateStudySet,
  deleteStudySet,
} = require("../controllers/studySetController");
const {
  saveResult,
  getLeaderboard,
} = require("../controllers/quizResultController");
const { completeStudySet } = require("../controllers/progressController");
const { setIdsByTerm } = require("../controllers/discoveryController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const trackStudy = require("../middleware/studyActivityMiddleware");

const router = express.Router();

router.get("/", getAllStudySets);
router.get("/dashboard", authMiddleware, getDashboardStudySets);
router.get("/me", authMiddleware, getMyStudySets);
router.get("/term-matches", authMiddleware, setIdsByTerm);
router.get("/search", optionalAuthMiddleware, searchStudySets);
// Không bắt buộc đăng nhập: controller tự chặn học phần riêng tư với người không phải chủ
router.post("/:id/results", authMiddleware, trackStudy("set"), saveResult);
router.get("/:id/leaderboard", optionalAuthMiddleware, getLeaderboard);
router.post("/:id/save", authMiddleware, toggleSaveStudySet);
router.post("/:id/complete", authMiddleware, trackStudy("set"), completeStudySet);
router.post("/:id/view", optionalAuthMiddleware, recordStudySetView);
router.get("/:id", optionalAuthMiddleware, getStudySetById);
// Protected mutations
router.post("/", authMiddleware, createStudySet);
router.put("/:id", authMiddleware, updateStudySet);
router.delete("/:id", authMiddleware, deleteStudySet);

module.exports = router;
