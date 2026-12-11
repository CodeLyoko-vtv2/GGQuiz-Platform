const express = require("express");
const {
  generateCardsFromText,
  suggestTerms,
  suggestTranslate,
  suggestDefinitions,
  translateText,
  translateMedia,
  translatePdf,
  translateWeb,
  chatAssistant,
} = require("../controllers/aiController");
const { draftContent } = require("../controllers/contentDraftController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/generate", authMiddleware, generateCardsFromText);
router.post("/suggest-term", authMiddleware, suggestTerms);
router.post("/suggest-translate", authMiddleware, suggestTranslate);
router.post("/suggest-def", authMiddleware, suggestDefinitions);
router.post("/translate", authMiddleware, translateText);
router.post("/translate-media", authMiddleware, translateMedia);
router.post("/translate-pdf", authMiddleware, translatePdf);
router.post("/translate-web", authMiddleware, translateWeb);
router.post("/chat", authMiddleware, chatAssistant);
router.post("/draft", authMiddleware, draftContent);

module.exports = router;
