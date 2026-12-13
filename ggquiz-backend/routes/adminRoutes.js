const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const admin = require("../controllers/adminController");
const curriculum = require("../controllers/curriculumController");
const uploadController = require("../controllers/uploadController");
const billing = require("../controllers/billingController");
const bookshelves = require("../controllers/bookshelfController");
const { uploadSingleFile } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.post("/login", admin.login);

const staff = [authMiddleware, adminMiddleware(["ADMIN", "TEACHER"])];
const admins = [authMiddleware, adminMiddleware(["ADMIN"])];

router.get("/me", ...staff, admin.me);
router.get("/stats", ...staff, admin.stats);

router.post("/upload", ...staff, uploadSingleFile, uploadController.uploadFile);

// Ngục cổ ngữ: kệ sách chứa các sách điện tử
router.get("/bookshelves", ...staff, bookshelves.list);
router.post("/bookshelves", ...staff, bookshelves.create);
router.put("/bookshelves/:id", ...staff, bookshelves.update);
router.post("/bookshelves/:id/move", ...staff, bookshelves.move);
router.delete("/bookshelves/:id", ...admins, bookshelves.remove);

// Sách điện tử: sách -> Unit -> tiểu mục -> bài tập
router.get("/textbooks", ...staff, curriculum.listTextbooks);
router.post("/textbooks", ...staff, curriculum.createTextbook);
router.get("/textbooks/:id", ...staff, curriculum.getTextbook);
router.put("/textbooks/:id", ...staff, curriculum.updateTextbook);
router.delete("/textbooks/:id", ...admins, curriculum.deleteTextbook);
router.post("/textbooks/:id/units", ...staff, curriculum.createUnit);

router.put("/textbook-units/:id", ...staff, curriculum.updateUnit);
router.post("/textbook-units/:id/move", ...staff, curriculum.moveUnit);
router.delete("/textbook-units/:id", ...admins, curriculum.deleteUnit);
router.post("/textbook-units/:id/lessons", ...staff, curriculum.createLesson);

router.get("/textbook-lessons/:id", ...staff, curriculum.getLesson);
router.put("/textbook-lessons/:id", ...staff, curriculum.updateLesson);
router.post("/textbook-lessons/:id/move", ...staff, curriculum.moveLesson);
router.delete("/textbook-lessons/:id", ...admins, curriculum.deleteLesson);
router.post("/textbook-lessons/:id/exercises", ...staff, curriculum.createExercises);

router.put("/lesson-exercises/:id", ...staff, curriculum.updateExercise);
router.post("/lesson-exercises/:id/move", ...staff, curriculum.moveExercise);
router.delete("/lesson-exercises/:id", ...admins, curriculum.deleteExercise);

router.get("/users", ...admins, admin.listUsers);
router.patch("/users/:id", ...admins, admin.updateUser);

router.get("/reports", ...admins, admin.listReports);

router.get("/upgrade-requests", ...admins, billing.listUpgradeRequests);
router.post("/upgrade-requests/:id/approve", ...admins, billing.approveUpgradeRequest);
router.post("/upgrade-requests/:id/reject", ...admins, billing.rejectUpgradeRequest);
router.patch("/reports/:id", ...admins, admin.updateReport);

module.exports = router;
