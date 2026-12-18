// Gửi email xác nhận tài khoản, mã đặt lại mật khẩu và thư chia sẻ nội dung.
// Mặc định dùng Gmail (SMTP_EMAIL / SMTP_PASSWORD); đặt SMTP_HOST (+ SMTP_PORT) để dùng máy chủ khác.
const nodemailer = require("nodemailer");

const escapeHtml = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST || (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD));
}

// Số kết nối SMTP mở cùng lúc khi gửi thư cho nhiều người
const MAIL_CONNECTIONS = 3;

function createTransport(options = {}) {
  const auth = process.env.SMTP_PASSWORD
    ? { user: process.env.SMTP_EMAIL, pass: process.env.SMTP_PASSWORD }
    : undefined;
  const timeouts = { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 };
  if (process.env.SMTP_HOST) {
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth,
      ...timeouts,
      ...options,
    });
  }
  return nodemailer.createTransport({ service: "gmail", auth, ...timeouts, ...options });
}

async function send({ to, subject, text, body }, transport = createTransport()) {
  await transport.sendMail({
    from: `"GGQuiz" <${process.env.SMTP_EMAIL || "no-reply@ggquiz.local"}>`,
    to,
    subject,
    text,
    html: `<div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #121216; color: #fff;">${body}</div>`,
  });
}

/** Thư xác nhận đăng ký: mã OTP 6 số (nhập ở trang Xác nhận email) và liên kết dự phòng, cùng hạn 24 giờ. */
function sendVerificationEmail(to, name, verifyUrl, code) {
  return send({
    to,
    subject: code ? `${code} là mã xác nhận tài khoản GGQuiz` : "Xác nhận email tài khoản GGQuiz",
    text: [
      `Xin chào ${name},`,
      code ? `Mã xác nhận tài khoản GGQuiz của bạn là ${code} (có hiệu lực 24 giờ).` : "",
      `Hoặc mở liên kết sau để kích hoạt tài khoản: ${verifyUrl}`,
    ].filter(Boolean).join("\n"),
    body: `
      <h1 style="color: #8e97fd; margin: 0 0 12px;">Chào mừng đến với GGQuiz!</h1>
      <p style="color: #cbd5e1; line-height: 1.6;">Xin chào <strong>${escapeHtml(name)}</strong>, nhập mã sau vào trang Xác nhận email để kích hoạt tài khoản. Mã có hiệu lực 24 giờ.</p>
      ${code ? `<p style="text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 24px 0;">${escapeHtml(code)}</p>` : ""}
      <p style="color: #cbd5e1; line-height: 1.6;">Hoặc bấm nút bên dưới:</p>
      <p style="text-align: center; margin: 28px 0;">
        <a href="${escapeHtml(verifyUrl)}" style="display: inline-block; background: #8e97fd; color: #121216; text-decoration: none; padding: 14px 28px; font-weight: bold;">Xác nhận email</a>
      </p>
      <p style="color: #94a3b8; font-size: 13px; word-break: break-all;">Nếu nút không hoạt động, mở liên kết sau:<br/>${escapeHtml(verifyUrl)}</p>
      <p style="color: #94a3b8; font-size: 13px;">Nếu bạn không đăng ký, hãy bỏ qua thư này.</p>`,
  });
}

function sendResetCode(to, name, code, minutes) {
  return send({
    to,
    subject: `${code} là mã đặt lại mật khẩu GGQuiz`,
    text: `Xin chào ${name}, mã đặt lại mật khẩu GGQuiz của bạn là ${code}. Mã có hiệu lực ${minutes} phút.`,
    body: `
      <h1 style="color: #8e97fd; margin: 0 0 12px;">Đặt lại mật khẩu</h1>
      <p style="color: #cbd5e1; line-height: 1.6;">Xin chào <strong>${escapeHtml(name)}</strong>, nhập mã sau vào GGQuiz để đặt mật khẩu mới:</p>
      <p style="text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; margin: 24px 0;">${code}</p>
      <p style="color: #94a3b8; font-size: 13px;">Mã có hiệu lực ${minutes} phút. Nếu bạn không yêu cầu, hãy bỏ qua thư này, mật khẩu vẫn giữ nguyên.</p>`,
  });
}

// Mọi giá trị do người dùng nhập (tên, tiêu đề, mô tả) đều được escape trước khi đưa vào HTML
function shareMessage({ senderName, kind, title, description, meta, url, isPrivate }) {
  const privateNote = isPrivate
    ? "Nội dung này đang ở chế độ Riêng tư nên bạn có thể chưa mở được cho tới khi người gửi chuyển sang chia sẻ."
    : "";
  return {
    subject: `${senderName} đã chia sẻ ${kind} "${title}" trên GGQuiz`,
    text: [
      `${senderName} đã chia sẻ ${kind} với bạn trên GGQuiz.`,
      title,
      description,
      meta,
      privateNote,
      `Mở trên GGQuiz: ${url}`,
    ]
      .filter(Boolean)
      .join("\n"),
    body: `
      <p style="margin: 0 0 20px; color: #8e97fd; font-weight: bold; letter-spacing: 4px;">GGQUIZ</p>
      <p style="color: #cbd5e1; line-height: 1.6; margin: 0 0 16px;"><strong style="color: #fff;">${escapeHtml(senderName)}</strong> đã chia sẻ ${escapeHtml(kind)} với bạn:</p>
      <div style="border: 1px solid #3b3f6b; border-left: 4px solid #8e97fd; padding: 16px 18px; background: #1c1c22;">
        <p style="margin: 0 0 6px; color: #8e97fd; font-size: 12px; font-weight: bold; text-transform: uppercase;">${escapeHtml(kind)}</p>
        <h1 style="margin: 0; font-size: 20px; line-height: 1.35; color: #fff;">${escapeHtml(title)}</h1>
        ${description ? `<p style="margin: 8px 0 0; color: #cbd5e1; font-size: 14px; line-height: 1.6;">${escapeHtml(description)}</p>` : ""}
        ${meta ? `<p style="margin: 10px 0 0; color: #94a3b8; font-size: 13px;">${escapeHtml(meta)}</p>` : ""}
      </div>
      ${privateNote ? `<p style="color: #fbbf24; font-size: 13px; line-height: 1.6;">${escapeHtml(privateNote)}</p>` : ""}
      <p style="text-align: center; margin: 28px 0;">
        <a href="${escapeHtml(url)}" style="display: inline-block; background: #8e97fd; color: #121216; text-decoration: none; padding: 14px 28px; font-weight: bold;">Mở trên GGQuiz</a>
      </p>
      <p style="color: #94a3b8; font-size: 13px; word-break: break-all;">Nếu nút không hoạt động, mở liên kết sau:<br/>${escapeHtml(url)}</p>
      <p style="color: #64748b; font-size: 12px;">Bạn nhận được thư này vì có người nhập địa chỉ của bạn để chia sẻ. Nếu không quen người gửi, hãy bỏ qua.</p>`,
  };
}

/**
 * Gửi cùng một thư chia sẻ cho từng người (không lộ địa chỉ của nhau), qua vài kết nối dùng lại.
 * Trả về kết quả kiểu Promise.allSettled theo đúng thứ tự người nhận.
 */
async function sendShareEmails(recipients, content) {
  const transport = createTransport({ pool: true, maxConnections: MAIL_CONNECTIONS });
  const message = shareMessage(content);
  try {
    return await Promise.allSettled(recipients.map((to) => send({ to, ...message }, transport)));
  } finally {
    transport.close();
  }
}

module.exports = { isMailConfigured, sendVerificationEmail, sendResetCode, sendShareEmails };
