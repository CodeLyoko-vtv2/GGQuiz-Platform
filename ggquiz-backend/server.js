require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");
const achievementRoutes = require("./routes/achievementRoutes");
const leaderboardRoutes = require("./routes/leaderboardRoutes");
const searchRoutes = require("./routes/searchRoutes");
const authRoutes = require("./routes/authRoutes");
const studySetRoutes = require("./routes/studySetRoutes");
const aiRoutes = require("./routes/aiRoutes");
const userRoutes = require("./routes/userRoutes");
const folderRoutes = require("./routes/folderRoutes");
const examRoutes = require("./routes/examRoutes");
const liveExamRoutes = require("./routes/liveExamRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const ttsRoutes = require("./routes/ttsRoutes");
const imageRoutes = require("./routes/imageRoutes");
const adminRoutes = require("./routes/adminRoutes");
const curriculumRoutes = require("./routes/curriculumRoutes");
const economyRoutes = require("./routes/economyRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const shareRoutes = require("./routes/shareRoutes");
const supportRoutes = require("./routes/supportRoutes");
const companionRoutes = require("./routes/companionRoutes");
const progressRoutes = require("./routes/progressRoutes");
const roleplayRoutes = require("./routes/roleplayRoutes");
const timeZoneMiddleware = require("./middleware/timeZoneMiddleware");
const { jsonBody, bodyErrorHandler } = require("./middleware/jsonBody");
const { isOriginAllowed } = require("./domain/cors");
const { CARD_IMAGE_DIR } = require("./services/cardImageService");

const app = express();

// Chạy sau proxy (Nginx, Render, Railway...) thì đặt TRUST_PROXY=1 để giới hạn tần suất thấy IP thật của người dùng
if (process.env.TRUST_PROXY) {
  const trust = process.env.TRUST_PROXY;
  app.set("trust proxy", /^\d+$/.test(trust) ? Number(trust) : trust === "true" ? true : trust);
}

// Chỉ origin trong FRONTEND_URL / ADMIN_URL / CORS_ORIGINS (và localhost khi phát triển) được đọc phản hồi từ trình duyệt.
// Yêu cầu không có header Origin (Postman, mobile gốc, webhook) không bị chặn (xem domain/cors.js).
const corsOptions = (extra = {}) => ({
  ...extra,
  origin: (origin, done) => done(null, isOriginAllowed(origin)),
});
app.use(cors(corsOptions()));
// Thân JSON nhỏ theo mặc định, chỉ route cần mới được nới (domain/bodyLimits.js).
// Giữ nguyên bytes của thân yêu cầu: webhook thanh toán ký trên đúng chuỗi cổng gửi tới
app.use(jsonBody);
app.use(timeZoneMiddleware);
// Ảnh thẻ ghi nhớ. nosniff: trình duyệt không được tự đoán một tệp ảnh thành trang web
app.use(
  "/uploads/cards",
  express.static(CARD_IMAGE_DIR, {
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  })
);
// Chỉ phục vụ tĩnh tài liệu giáo trình và ảnh thẻ, không mở cả thư mục uploads.
// Cho trình đọc PDF thấy các header này để tải sách theo từng đoạn thay vì cả tệp
app.use(
  "/uploads/curriculum",
  cors(corsOptions({ exposedHeaders: ["Accept-Ranges", "Content-Length", "Content-Range"] })),
  express.static(path.join(__dirname, "uploads", "curriculum"))
);

// Route kiểm tra sức khỏe server (Health Check)
app.get("/", (req, res) => {
  res.json({ status: "success", message: "GGQuiz Backend is running!" });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/studysets", studySetRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/live-exams", liveExamRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/tts", ttsRoutes);
app.use("/api/images", imageRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/curriculum", curriculumRoutes);
app.use("/api/economy", economyRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/share", shareRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/companions", companionRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/roleplay", roleplayRoutes);
app.use("/api/achievements", achievementRoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/search", searchRoutes);

// Lỗi thân yêu cầu (quá lớn, JSON hỏng) trả JSON thay vì trang HTML mặc định của Express
app.use(bodyErrorHandler);

const PORT = process.env.PORT || 5000;

// Khởi tạo server và gắn cơ chế giám sát sự kiện
require("./services/accountDeletionService").schedulePurge();

const server = app.listen(PORT, () => {
  console.log(`🚀 GGQuiz server is securely running and listening on port ${PORT}`);
});

// Bắt và hiển thị lỗi cụ thể nếu tiến trình định tự tắt
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Lỗi: Cổng ${PORT} đang bị một phần mềm khác chiếm dụng.`);
  } else {
    console.error("❌ Lỗi khởi động server:", err);
  }
});