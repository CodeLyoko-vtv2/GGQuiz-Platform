// Chia sẻ nội dung qua email. Tiêu đề, mô tả và liên kết đều lấy từ máy chủ: trình duyệt chỉ chọn
// nội dung nào và gửi cho ai, nên không thể dùng hộp thư của GGQuiz để gửi chữ hay đường link tùy ý.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { isMailConfigured, sendShareEmails } = require("./mailer");
const { SHARE_RESOURCES } = require("./shareResources");
const { readRecipients } = require("../domain/shareRecipients");
const { createHourlyQuota } = require("../domain/hourlyQuota");

const FRONTEND_URL = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, "");
// Mặc định không giới hạn. Đặt SHARE_EMAIL_HOURLY_LIMIT nếu cần chặn bớt (hộp thư Gmail có hạn mức ngày)
const quota = createHourlyQuota(Number(process.env.SHARE_EMAIL_HOURLY_LIMIT) || 0);

const oneLine = (value, max) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

async function requireSender(userId) {
  const sender = await prisma.user.findUnique({
    where: { id: userId },
    select: { displayName: true, status: true },
  });
  if (!sender || sender.status === "banned") throw new HttpError(403, "Tài khoản của bạn không gửi được email");
  return sender;
}

/** Trả về { sent, failed }. Số người nhận không giới hạn; mỗi người một thư. */
async function shareByEmail(userId, body = {}) {
  const type = String(body.type || "");
  if (!Object.hasOwn(SHARE_RESOURCES, type)) throw new HttpError(400, "Nội dung cần chia sẻ không hợp lệ");
  const resource = SHARE_RESOURCES[type];
  const id = parseId(body.id, "Nội dung cần chia sẻ");

  const { emails, invalid } = readRecipients(body.emails);
  if (invalid.length) throw new HttpError(400, `Email không hợp lệ: ${invalid.join(", ")}`);
  if (!emails.length) throw new HttpError(400, "Hãy nhập ít nhất một email");

  const sender = await requireSender(userId);
  const content = await resource.load(id, userId);
  if (!content) throw new HttpError(404, resource.notFound);
  // Lưu ý: thông báo không được chứa "đăng nhập"/"token", web sẽ hiểu là hết phiên
  if (!content.allowed) throw new HttpError(403, `Bạn không có quyền chia sẻ ${resource.kind} này`);
  if (!isMailConfigured()) throw new HttpError(503, "Máy chủ chưa cấu hình gửi email");

  const refund = quota.reserve(userId, emails.length);
  if (!refund) {
    throw new HttpError(429, `Bạn đã gửi nhiều email trong một giờ qua (tối đa ${quota.limit}). Hãy thử lại sau.`);
  }

  const results = await sendShareEmails(emails, {
    senderName: oneLine(sender.displayName, 80) || "Một người dùng GGQuiz",
    kind: resource.kind,
    title: oneLine(content.title, 150),
    description: oneLine(content.description, 300),
    meta: content.meta,
    url: `${FRONTEND_URL}/${content.path}`,
    isPrivate: content.visibility === "private",
  });
  const sent = emails.filter((_, index) => results[index].status === "fulfilled");
  const failed = emails.filter((_, index) => results[index].status === "rejected");

  if (failed.length) {
    refund(failed.length);
    console.error("Gửi email chia sẻ thất bại:", results.find((result) => result.status === "rejected").reason?.message);
  }
  if (!sent.length) throw new HttpError(502, "Không gửi được email. Hãy thử lại sau ít phút.");
  return { sent, failed };
}

module.exports = { shareByEmail };
