const express = require("express");
const achievements = require("../controllers/achievementController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const router = express.Router();

router.post("/sync", authMiddleware, achievements.sync);
router.post("/seen", authMiddleware, achievements.markSeen);
router.get("/u/:username", optionalAuthMiddleware, achievements.getByUsername);
router.get("/u/:username/calendar", optionalAuthMiddleware, achievements.calendar);

module.exports = router;
