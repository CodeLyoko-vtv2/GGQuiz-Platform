const express = require("express");
const {
  listSessions,
  getSession,
  getParticipant,
  saveGrade,
  suggest,
  publish,
} = require("../controllers/gradingController");
const authMiddleware = require("../middleware/authMiddleware");

// Gắn dưới /api/exams/:examId/grading nên cần mergeParams để đọc được examId
const router = express.Router({ mergeParams: true });

router.use(authMiddleware);
router.get("/sessions", listSessions);
router.get("/sessions/:sessionId", getSession);
router.post("/sessions/:sessionId/publish", publish);
router.get("/sessions/:sessionId/participants/:participantId", getParticipant);
router.put("/sessions/:sessionId/participants/:participantId", saveGrade);
router.post("/sessions/:sessionId/participants/:participantId/ai-suggest", suggest);

module.exports = router;
