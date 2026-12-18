const express = require("express");
const discovery = require("../controllers/discoveryController");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const router = express.Router();

router.get("/", optionalAuthMiddleware, discovery.search);

module.exports = router;
