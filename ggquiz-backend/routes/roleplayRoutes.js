const express = require("express");
const roleplay = require("../controllers/roleplayController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authMiddleware);

router.get("/setup", roleplay.setup);
router.post("/sessions", roleplay.start);
router.post("/sessions/:id/turns", roleplay.reply);
router.post("/sessions/:id/questions", roleplay.ask);
router.post("/sessions/:id/finish", roleplay.finish);
router.post("/sessions/:id/deck", roleplay.saveDeck);

module.exports = router;
