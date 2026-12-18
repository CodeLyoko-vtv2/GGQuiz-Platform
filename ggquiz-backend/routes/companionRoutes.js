const express = require("express");
const companions = require("../controllers/companionController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authMiddleware);

router.get("/", companions.overview);
router.post("/buy", companions.buy);
router.post("/fuse", companions.fuse);
router.post("/:id/activate", companions.activate);
router.post("/:id/level", companions.levelUp);
router.post("/:id/star", companions.starUp);
router.post("/:id/overcharge", companions.overcharge);
router.post("/:id/separate", companions.separate);

module.exports = router;
