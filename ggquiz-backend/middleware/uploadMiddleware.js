const fs = require("fs");
const path = require("path");
const multer = require("multer");

const UPLOAD_ROOT = path.join(__dirname, "..", "uploads", "curriculum");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const kind = String(req.query.kind || req.body.kind || "files");
    const folder = ["pdf", "audio", "cover"].includes(kind) ? kind : "files";
    const dest = path.join(UPLOAD_ROOT, folder);
    ensureDir(dest);
    cb(null, dest);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".bin";
    const safe = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safe);
  },
});

function fileFilter(req, file, cb) {
  const kind = String(req.query.kind || req.body.kind || "");
  const mime = file.mimetype || "";
  if (kind === "pdf" && (mime === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf"))) {
    return cb(null, true);
  }
  if (kind === "audio" && (mime.startsWith("audio/") || /\.(mp3|wav|m4a|ogg)$/i.test(file.originalname))) {
    return cb(null, true);
  }
  if (kind === "cover" && mime.startsWith("image/")) {
    return cb(null, true);
  }
  return cb(new Error("Định dạng tệp không được hỗ trợ"));
}

const MAX_FILE_MB = 80;

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024 },
});

/** Nhận một tệp ở trường "file"; lỗi của multer trả về JSON để giao diện hiển thị được. */
function uploadSingleFile(req, res, next) {
  upload.single("file")(req, res, (error) => {
    if (!error) return next();
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? `Tệp quá lớn (tối đa ${MAX_FILE_MB}MB).`
        : error.message || "Không thể tải tệp lên";
    return res.status(400).json({ message });
  });
}

function publicUrl(file) {
  const relative = path.relative(path.join(__dirname, ".."), file.path).replace(/\\/g, "/");
  return `/${relative}`;
}

module.exports = { uploadSingleFile, publicUrl, UPLOAD_ROOT };
