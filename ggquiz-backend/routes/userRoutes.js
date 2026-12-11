const express = require("express");
const {
  getUserStats,
  getMe,
  updateMe,
  changePassword,
  deleteMe,
  sendFeedback,
  getPublicProfile,
  getProfileStudySets,
  getProfileExams,
  getProfileFolders,
  checkUsername,
  getProfileByUsername,
} = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const optionalAuthMiddleware = require("../middleware/optionalAuthMiddleware");

const router = express.Router();

router.get("/me", authMiddleware, getMe);
router.put("/me", authMiddleware, updateMe);
router.put("/me/password", authMiddleware, changePassword);
router.delete("/me", authMiddleware, deleteMe);
router.patch("/profile", authMiddleware, updateMe);
router.get("/check-username", optionalAuthMiddleware, checkUsername);
router.get("/u/:username", optionalAuthMiddleware, getProfileByUsername);
router.post("/feedback", authMiddleware, sendFeedback);
router.get("/profile/stats", authMiddleware, getUserStats);

// Hồ sơ công khai của một người dùng bất kỳ — phải khai báo SAU các route tĩnh ở trên
// (/me, /check-username, /u/:username, /feedback, /profile...) để "/:id" không nuốt mất chúng.
router.get("/:id", optionalAuthMiddleware, getPublicProfile);
router.get("/:id/studysets", optionalAuthMiddleware, getProfileStudySets);
router.get("/:id/exams", optionalAuthMiddleware, getProfileExams);
router.get("/:id/folders", optionalAuthMiddleware, getProfileFolders);

module.exports = router;
