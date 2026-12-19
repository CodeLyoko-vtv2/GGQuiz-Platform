// Nhà cung cấp "smtp": Gmail (SMTP_EMAIL / SMTP_PASSWORD), hoặc máy chủ khác khi đặt SMTP_HOST (+ SMTP_PORT).
const nodemailer = require("nodemailer");

const TIMEOUTS = { connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 };
// Số kết nối mở cùng lúc khi gửi thư cho nhiều người
const BULK_CONNECTIONS = 3;

function createSmtpProvider(env = process.env) {
  const transportOptions = () => {
    const auth = env.SMTP_PASSWORD ? { user: env.SMTP_EMAIL, pass: env.SMTP_PASSWORD } : undefined;
    if (!env.SMTP_HOST) return { service: "gmail", auth, ...TIMEOUTS };
    const port = Number(env.SMTP_PORT || 587);
    return { host: env.SMTP_HOST, port, secure: port === 465, auth, ...TIMEOUTS };
  };

  const withSender = (message) => ({ from: `"GGQuiz" <${env.SMTP_EMAIL || "no-reply@ggquiz.local"}>`, ...message });

  return {
    name: "smtp",
    isConfigured: () => Boolean(env.SMTP_HOST || (env.SMTP_EMAIL && env.SMTP_PASSWORD)),
    send: (message) => nodemailer.createTransport(transportOptions()).sendMail(withSender(message)),
    /** Dùng lại vài kết nối cho một loạt thư; gọi close() khi xong. */
    openBulk() {
      const transport = nodemailer.createTransport({ ...transportOptions(), pool: true, maxConnections: BULK_CONNECTIONS });
      return {
        send: (message) => transport.sendMail(withSender(message)),
        close: () => transport.close(),
      };
    },
  };
}

module.exports = { createSmtpProvider };
