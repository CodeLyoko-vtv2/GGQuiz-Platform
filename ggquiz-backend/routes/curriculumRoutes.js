const express = require("express");
const pub = require("../controllers/publicCurriculumController");
const bookshelves = require("../controllers/bookshelfController");
const { recordBookPages } = require("../controllers/progressController");
const { trackView, toggleLibrarySave } = require("../controllers/discoveryController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const trackStudy = require("../middleware/studyActivityMiddleware");

const router = express.Router();

router.get("/bookshelves", optionalAuthMiddleware, bookshelves.listLibrary);
router.get("/saved", authMiddleware, bookshelves.listSaved);
router.get("/recent", authMiddleware, bookshelves.listRecent);
router.post("/bookshelves/:id/save", authMiddleware, toggleLibrarySave("bookshelf"));
router.post("/bookshelves/:id/view", authMiddleware, trackView("bookshelf"));
router.get("/textbooks", pub.listTextbooks);
router.get("/textbooks/:id", optionalAuthMiddleware, pub.getTextbook);
router.post("/textbooks/:id/save", authMiddleware, toggleLibrarySave("textbook"));
router.get("/textbooks/:id/lessons/:lessonId", pub.getLesson);
router.post("/textbooks/:id/view", authMiddleware, trackView("textbook"));
router.post("/textbooks/:id/progress", authMiddleware, trackStudy("book"), recordBookPages);

module.exports = router;
