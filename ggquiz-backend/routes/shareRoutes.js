const express = require("express");
const { shareByEmail } = require("../controllers/shareController");
const { trackShare } = require("../controllers/discoveryController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/email", authMiddleware, shareByEmail);
router.post("/track", authMiddleware, trackShare);

module.exports = router;
