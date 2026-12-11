const express = require("express");
const { listResults, getResult, requestReview } = require("../controllers/examResultController");
const authMiddleware = require("../middleware/authMiddleware");

// Gắn dưới /api/exams/:examId/results nên cần mergeParams để đọc được examId
const router = express.Router({ mergeParams: true });

router.use(authMiddleware);
router.get("/", listResults);
router.get("/:sessionId", getResult);
router.post("/:sessionId/review-requests", requestReview);

module.exports = router;
