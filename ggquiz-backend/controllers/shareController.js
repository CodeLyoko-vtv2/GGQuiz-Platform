// Chia sẻ học phần, thư mục, đề thi qua email.
// Tiêu đề, mô tả và liên kết đều lấy từ máy chủ: trình duyệt chỉ chọn nội dung nào và gửi cho ai,
// nên không thể dùng hộp thư của GGQuiz để gửi chữ hay đường link tùy ý.
const { PrismaClient } = require("@prisma/client");
const { isMailConfigured, sendShareEmail } = require("../services/mailer");
const { canView, countVisibleItems } = require("../services/visibility");

const prisma = new PrismaClient();

const FRONTEND_URL = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
const MAX_RECIPIENTS = 5;
// Mỗi tài khoản gửi tối đa chừng này thư trong một giờ (giữ trong bộ nhớ, đủ cho một máy chủ)
const HOURLY_LIMIT = 20;
const WINDOW_MS = 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/;

const sentLog = new Map();

const oneLine = (value, max) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

const RESOURCES = {
  studyset: {
    kind: "học phần",
    path: "set",
    notFound: "Không tìm thấy học phần",
    async load(id, userId) {
      const set = await prisma.studySet.findUnique({
        where: { id },
        include: { _count: { select: { cards: true } } },
      });
      if (!set) return null;
      return {
        allowed: canView(set, userId),
        visibility: set.visibility,
        title: set.title,
        description: set.description,
        meta: `${set._count.cards} thuật ngữ`,
      };
    },
  },
  folder: {
    kind: "thư mục",
    path: "folder",
    notFound: "Không tìm thấy thư mục",
    async load(id, userId) {
      const folder = await prisma.folder.findUnique({
        where: { id },
        include: { items: { select: { itemType: true, refId: true } } },
      });
      if (!folder) return null;
      const allowed = canView(folder, userId);
      if (!allowed) return { allowed };
      // Đếm theo con mắt người nhận để không làm lộ số tài liệu riêng tư
      const viewer = folder.visibility === "private" ? userId : null;
      const counts = await countVisibleItems(prisma, [folder], viewer);
      return {
        allowed,
        visibility: folder.visibility,
        title: folder.name,
        description: "",
        meta: `${counts.get(folder.id) || 0} tài liệu`,
      };
    },
  },
  exam: {
    kind: "đề thi",
    path: "exams",
    notFound: "Không tìm thấy đề thi",
    async load(id, userId) {
      const exam = await prisma.exam.findUnique({
        where: { id },
        include: { _count: { select: { questions: true } } },
      });
      if (!exam) return null;
      return {
        // Đề bị quản trị ẩn thì chỉ chủ còn chia sẻ được
        allowed: canView(exam, userId) && (!exam.hidden || exam.userId === userId),
        visibility: exam.visibility,
        title: exam.title,
        description: exam.description,
        meta: `${exam._count.questions} câu hỏi · ${exam.durationMinutes} phút · ${exam.grade}`,
      };
    },
  },
};

/** Giữ chỗ trước khi gửi để nhiều yêu cầu cùng lúc không vượt được giới hạn. */
function reserve(userId, count) {
  const now = Date.now();
  const recent = (sentLog.get(userId) || []).filter((time) => now - time < WINDOW_MS);
  if (recent.length + count > HOURLY_LIMIT) {
    sentLog.set(userId, recent);
    return null;
  }
  const stamps = Array(count).fill(now);
  sentLog.set(userId, [...recent, ...stamps]);
  // Gửi hỏng thì trả lại lượt
  return (failed) => {
    const list = sentLog.get(userId) || [];
    for (let i = 0; i < failed; i += 1) {
      const index = list.lastIndexOf(now);
      if (index >= 0) list.splice(index, 1);
    }
  };
}

exports.shareByEmail = async (req, res) => {
  try {
    const userId = req.user.id;
    const type = String(req.body?.type || "");
    const resource = Object.hasOwn(RESOURCES, type) ? RESOURCES[type] : null;
    const id = Number(req.body?.id);
    if (!resource || !Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "Nội dung cần chia sẻ không hợp lệ" });
    }

    const raw = Array.isArray(req.body?.emails) ? req.body.emails : [];
    const emails = [...new Set(raw.map((item) => String(item || "").trim().toLowerCase()).filter(Boolean))];
    if (!emails.length) return res.status(400).json({ message: "Hãy nhập ít nhất một email" });
    if (emails.length > MAX_RECIPIENTS) {
      return res.status(400).json({ message: `Mỗi lần chỉ gửi được tối đa ${MAX_RECIPIENTS} email` });
    }
    const invalid = emails.filter((email) => email.length > 254 || !EMAIL_PATTERN.test(email));
    if (invalid.length) {
      return res.status(400).json({ message: `Email không hợp lệ: ${invalid.join(", ")}` });
    }

    const sender = await prisma.user.findUnique({
      where: { id: userId },
      select: { displayName: true, status: true },
    });
    if (!sender || sender.status === "banned") {
      return res.status(403).json({ message: "Tài khoản của bạn không gửi được email" });
    }

    const content = await resource.load(id, userId);
    if (!content) return res.status(404).json({ message: resource.notFound });
    // Lưu ý: thông báo không được chứa "đăng nhập"/"token", web sẽ hiểu là hết phiên
    if (!content.allowed) {
      return res.status(403).json({ message: `Bạn không có quyền chia sẻ ${resource.kind} này` });
    }

    if (!isMailConfigured()) {
      return res.status(503).json({ message: "Máy chủ chưa cấu hình gửi email" });
    }

    const refund = reserve(userId, emails.length);
    if (!refund) {
      return res.status(429).json({
        message: `Bạn đã gửi nhiều email trong một giờ qua (tối đa ${HOURLY_LIMIT}). Hãy thử lại sau.`,
      });
    }

    const mail = {
      senderName: oneLine(sender.displayName, 80) || "Một người dùng GGQuiz",
      kind: resource.kind,
      title: oneLine(content.title, 150),
      description: oneLine(content.description, 300),
      meta: content.meta,
      url: `${FRONTEND_URL}/${resource.path}/${id}`,
      isPrivate: content.visibility === "private",
    };
    // Mỗi người một thư để không lộ địa chỉ của nhau
    const results = await Promise.allSettled(emails.map((email) => sendShareEmail(email, mail)));
    const sent = emails.filter((_, index) => results[index].status === "fulfilled");
    const failed = emails.filter((_, index) => results[index].status === "rejected");

    if (failed.length) {
      refund(failed.length);
      const reason = results.find((result) => result.status === "rejected").reason;
      console.error("Gửi email chia sẻ thất bại:", reason?.message);
    }
    if (!sent.length) {
      return res.status(502).json({ message: "Không gửi được email. Hãy thử lại sau ít phút." });
    }
    return res.status(200).json({ sent, failed });
  } catch (error) {
    console.error("shareByEmail error:", error);
    return res.status(500).json({ message: "Lỗi máy chủ khi chia sẻ" });
  }
};
