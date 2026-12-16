const express = require("express");
const {
  joinLiveSession,
  getActiveRoom,
  leaveLiveSession,
  getLiveSession,
  startLiveSession,
  endLiveSession,
  cancelLiveSession,
  getLivePaper,
  heartbeatLiveSession,
  reportViolation,
  submitLiveExam,
} = require("../controllers/liveExamController");
const authMiddleware = require("../middleware/authMiddleware");

const trackStudy = require("../middleware/studyActivityMiddleware");

const router = express.Router();

router.post("/join", authMiddleware, joinLiveSession);
router.get("/active", authMiddleware, getActiveRoom);
router.get("/:id/paper", authMiddleware, getLivePaper);
router.post("/:id/heartbeat", authMiddleware, heartbeatLiveSession);
router.post("/:id/violation", authMiddleware, reportViolation);
router.post("/:id/submit", authMiddleware, trackStudy("live"), submitLiveExam);
router.post("/:id/leave", authMiddleware, leaveLiveSession);
router.post("/:id/start", authMiddleware, startLiveSession);
router.post("/:id/end", authMiddleware, endLiveSession);
router.delete("/:id", authMiddleware, cancelLiveSession);
router.get("/:id", authMiddleware, getLiveSession);

module.exports = router;
