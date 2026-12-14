const express = require("express");
const progress = require("../controllers/progressController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const router = express.Router();

router.post("/rank-seen", authMiddleware, progress.markRankSeen);
router.get("/u/:username", optionalAuthMiddleware, progress.getProfileProgress);

module.exports = router;
