// Nhận một lô ảnh thẻ ở trường "files". Ảnh lớn nên ghi tạm ra đĩa (không giữ trong bộ nhớ);
// service kiểm tra nội dung rồi mới chuyển sang uploads/cards.
const path = require("path");
const multer = require("multer");

const MAX_IMAGE_MB = 50;
const MAX_IMAGES_PER_REQUEST = 20;
// Cùng ổ đĩa với uploads/cards để đổi chỗ bằng rename, và không được phục vụ công khai
const TEMP_DIR = path.join(__dirname, "..", "uploads", "tmp");

const upload = multer({
  dest: TEMP_DIR,
  limits: { fileSize: MAX_IMAGE_MB * 1024 * 1024, files: MAX_IMAGES_PER_REQUEST },
});

const MESSAGES = {
  LIMIT_FILE_SIZE: `Mỗi ảnh tối đa ${MAX_IMAGE_MB}MB.`,
  LIMIT_FILE_COUNT: `Mỗi lần tải tối đa ${MAX_IMAGES_PER_REQUEST} ảnh.`,
};

/** Lỗi của multer trả về JSON để giao diện hiển thị được (multer tự xóa tệp tạm khi lỗi). */
function uploadCardImages(req, res, next) {
  upload.array("files")(req, res, (error) => {
    if (!error) return next();
    return res.status(400).json({ message: MESSAGES[error.code] || "Không thể tải ảnh lên" });
  });
}

module.exports = { uploadCardImages };
