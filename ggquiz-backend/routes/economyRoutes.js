const express = require("express");
const economy = require("../controllers/economyController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authMiddleware);

router.get("/", economy.overview);
router.post("/buy", economy.buy);
router.post("/unlock", economy.unlock);
router.post("/check-in", economy.checkIn);
router.post("/chests/:id/open", economy.openChest);
router.post("/hatch", economy.hatch);
router.get("/top-ups", economy.myTopUps);
router.post("/top-ups", economy.createTopUp);

module.exports = router;
