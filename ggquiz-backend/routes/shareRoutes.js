const express = require("express");
const { shareByEmail } = require("../controllers/shareController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/email", authMiddleware, shareByEmail);

module.exports = router;
