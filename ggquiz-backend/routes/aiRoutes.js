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
const companionQuota = require("../middleware/companionQuota");

const router = express.Router();

router.post("/generate", authMiddleware, generateCardsFromText);
router.post("/suggest-term", authMiddleware, suggestTerms);
router.post("/suggest-translate", authMiddleware, suggestTranslate);
router.post("/suggest-def", authMiddleware, suggestDefinitions);
router.post("/translate", authMiddleware, translateText);
router.post("/translate-media", authMiddleware, translateMedia);
router.post("/translate-pdf", authMiddleware, translatePdf);
router.post("/translate-web", authMiddleware, translateWeb);
// Hai đường này là trò chuyện với Siêu thú: tính lượt trong ngày và theo lĩnh vực của Siêu thú
router.post("/chat", authMiddleware, companionQuota, chatAssistant);
router.post("/draft", authMiddleware, companionQuota, draftContent);

module.exports = router;
