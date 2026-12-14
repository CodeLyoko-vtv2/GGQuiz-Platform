const express = require("express");
const pub = require("../controllers/publicCurriculumController");
const bookshelves = require("../controllers/bookshelfController");
const { recordBookPages } = require("../controllers/progressController");
const { trackBookView } = require("../controllers/discoveryController");
const authMiddleware = require("../middleware/authMiddleware");

const trackStudy = require("../middleware/studyActivityMiddleware");

const router = express.Router();

router.get("/bookshelves", bookshelves.listLibrary);
router.get("/textbooks", pub.listTextbooks);
router.get("/textbooks/:id", pub.getTextbook);
router.get("/textbooks/:id/lessons/:lessonId", pub.getLesson);
router.post("/textbooks/:id/view", authMiddleware, trackBookView);
router.post("/textbooks/:id/progress", authMiddleware, trackStudy("book"), recordBookPages);

module.exports = router;
