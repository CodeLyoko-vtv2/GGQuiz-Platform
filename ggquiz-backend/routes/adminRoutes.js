const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const admin = require("../controllers/adminController");
const curriculum = require("../controllers/curriculumController");
const uploadController = require("../controllers/uploadController");
const economy = require("../controllers/economyController");
const bookshelves = require("../controllers/bookshelfController");
const support = require("../controllers/supportController");
const { uploadSingleFile } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.post("/login", admin.login);

const staff = [authMiddleware, adminMiddleware(["ADMIN", "TEACHER"])];
const admins = [authMiddleware, adminMiddleware(["ADMIN"])];

router.get("/me", ...staff, admin.me);
router.get("/stats", ...staff, admin.stats);

router.post("/upload", ...staff, uploadSingleFile, uploadController.uploadFile);

// Thư viện Hogwarts: kệ sách chứa các cuốn sách
router.get("/bookshelves", ...staff, bookshelves.list);
router.post("/bookshelves", ...staff, bookshelves.create);
router.put("/bookshelves/:id", ...staff, bookshelves.update);
router.post("/bookshelves/:id/move", ...staff, bookshelves.move);
router.delete("/bookshelves/:id", ...admins, bookshelves.remove);

// Sách: sách -> Unit -> tiểu mục -> bài tập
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

// Báo cáo vi phạm, phản hồi & góp ý và ảnh minh chứng của chúng
router.get("/reports", ...admins, support.listReports);
router.patch("/reports/:id", ...admins, support.updateReport);
router.get("/feedback", ...admins, support.listFeedback);
router.patch("/feedback/:id", ...admins, support.updateFeedback);
router.get("/evidence/:name", ...admins, support.getEvidence);

// GGCoin: duyệt chuyển khoản nạp tiền và tặng quà
router.get("/top-ups", ...admins, economy.listTopUps);
router.get("/payments", ...admins, economy.listPayments);
router.post("/top-ups/:id/approve", ...admins, economy.approveTopUp);
router.post("/top-ups/:id/reject", ...admins, economy.rejectTopUp);
router.post("/users/:id/gift", ...admins, economy.gift);

module.exports = router;
