const express = require("express");
const { searchImages, uploadCardImages, resolveImageLink } = require("../controllers/imageController");
const { uploadCardImages: receiveCardImages } = require("../middleware/cardImageUpload");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/search", authMiddleware, searchImages);
router.get("/resolve", authMiddleware, resolveImageLink);
router.post("/cards", authMiddleware, receiveCardImages, uploadCardImages);

module.exports = router;
