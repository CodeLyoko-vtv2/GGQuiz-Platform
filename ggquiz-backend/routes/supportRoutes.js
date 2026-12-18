const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const { uploadEvidence } = require("../middleware/evidenceUpload");
const support = require("../controllers/supportController");

const router = express.Router();

router.get("/users", authMiddleware, support.suggestUsers);
router.post("/reports", authMiddleware, uploadEvidence, support.createReport);
router.post("/feedback", authMiddleware, uploadEvidence, support.createFeedback);

module.exports = router;
