const express = require("express");
const pub = require("../controllers/publicCurriculumController");
const bookshelves = require("../controllers/bookshelfController");

const router = express.Router();

router.get("/bookshelves", bookshelves.listLibrary);
router.get("/textbooks", pub.listTextbooks);
router.get("/textbooks/:id", pub.getTextbook);
router.get("/textbooks/:id/lessons/:lessonId", pub.getLesson);

module.exports = router;
