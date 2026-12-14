const express = require("express");
const {
  listExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam,
  toggleSaveExam,
  recordExamDownload,
  submitPractice,
} = require("../controllers/examController");
const { createLiveSession } = require("../controllers/liveExamController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");
const gradingRoutes = require("./gradingRoutes");
const examResultRoutes = require("./examResultRoutes");

const trackStudy = require("../middleware/studyActivityMiddleware");

const router = express.Router();

// Chấm thi và kết quả thi chỉ xem trong phạm vi một đề
router.use("/:examId/grading", gradingRoutes);
router.use("/:examId/results", examResultRoutes);
router.get("/", optionalAuthMiddleware, listExams);
router.post("/:id/save", authMiddleware, toggleSaveExam);
router.post("/:id/download", optionalAuthMiddleware, recordExamDownload);
router.post("/:id/live-sessions", authMiddleware, createLiveSession);
router.post("/:id/practice", authMiddleware, trackStudy("practice"), submitPractice);
router.put("/:id", authMiddleware, updateExam);
router.delete("/:id", authMiddleware, deleteExam);
router.get("/:id", optionalAuthMiddleware, getExamById);
router.post("/", authMiddleware, createExam);

module.exports = router;
