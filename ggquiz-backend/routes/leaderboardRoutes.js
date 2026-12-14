const express = require("express");
const discovery = require("../controllers/discoveryController");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const router = express.Router();

router.get("/players", optionalAuthMiddleware, discovery.players);
router.get("/resources", optionalAuthMiddleware, discovery.resources);

module.exports = router;
