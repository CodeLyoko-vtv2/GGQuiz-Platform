const express = require("express");
const economy = require("../controllers/economyController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const router = express.Router();

// Quảng cáo: khách cũng hỏi được (khách luôn thấy quảng cáo), nên đứng trước authMiddleware
router.get("/ads/decision", optionalAuthMiddleware, economy.adDecision);

router.use(authMiddleware);

router.get("/", economy.overview);
router.post("/buy", economy.buy);
router.post("/unlock", economy.unlock);
router.post("/cosmetics/equip", economy.equipCosmetic);
router.post("/check-in", economy.checkIn);
router.post("/chests/:id/open", economy.openChest);
router.post("/incubations", economy.startIncubation);
router.post("/incubations/:id/care", economy.care);
router.post("/incubations/:id/hatch", economy.hatch);
router.post("/incubations/:id/discard", economy.discard);
router.get("/games/:feature/access", economy.gameAccess);
router.get("/top-ups", economy.myTopUps);

module.exports = router;
