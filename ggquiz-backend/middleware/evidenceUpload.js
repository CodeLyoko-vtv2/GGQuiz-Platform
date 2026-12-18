// Ảnh minh chứng gửi kèm báo cáo / phản hồi ở trường "images". Ghi tạm ra đĩa; service kiểm tra nội dung rồi
// mới chuyển sang uploads/evidence.
const path = require("path");
const multer = require("multer");
const { MAX_EVIDENCE, MAX_EVIDENCE_MB } = require("../domain/support");

const upload = multer({
  dest: path.join(__dirname, "..", "uploads", "tmp"),
  limits: { fileSize: MAX_EVIDENCE_MB * 1024 * 1024, files: MAX_EVIDENCE, fields: 10, fieldSize: 20 * 1024 },
});

const MESSAGES = {
  LIMIT_FILE_SIZE: `Mỗi ảnh tối đa ${MAX_EVIDENCE_MB}MB.`,
  LIMIT_FILE_COUNT: `Chỉ được đính kèm tối đa ${MAX_EVIDENCE} ảnh.`,
};

function uploadEvidence(req, res, next) {
  upload.array("images")(req, res, (error) => {
    if (!error) return next();
    return res.status(400).json({ message: MESSAGES[error.code] || "Không thể tải ảnh lên" });
  });
}

module.exports = { uploadEvidence };
