// Đường gửi thư duy nhất: chọn nhà cung cấp theo MAIL_PROVIDER, giới hạn thời gian chờ và ghi log mọi kết quả.
// Muốn đổi nhà cung cấp (ví dụ khi có tên miền riêng) chỉ cần thêm một tệp cùng hình dạng với smtpProvider.js
// và khai báo vào PROVIDERS; các luồng nghiệp vụ không đổi.
const { createSmtpProvider } = require("./smtpProvider");
const { DEADLINE_CODE, mailOutcomeOf, maskEmail, mailErrorSummary } = require("../../domain/mailDelivery");

const PROVIDERS = { smtp: createSmtpProvider };
const DEFAULT_PROVIDER = "smtp";
const DEFAULT_DEADLINE_SECONDS = 25;

/** Lỗi gửi thư; `outcome` là một giá trị của MAIL_OUTCOME. */
class MailDeliveryError extends Error {
  constructor(outcome, cause) {
    super("Mail delivery failed", { cause });
    this.name = "MailDeliveryError";
    this.outcome = outcome;
  }
}

function deadlineAfter(ms) {
  let timer;
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Object.assign(new Error("Mail deadline exceeded"), { code: DEADLINE_CODE })), ms);
  });
  return { expired, cancel: () => clearTimeout(timer) };
}

function createMailDelivery({ provider, deadlineMs, log = console }) {
  const describe = (purpose, to, startedAt) =>
    `purpose=${purpose} provider=${provider.name} to=${maskEmail(to)} ms=${Date.now() - startedAt}`;

  /** Chạy một lần gửi, ghi log và đổi lỗi thành MailDeliveryError. */
  async function record(purpose, to, sending, startedAt = Date.now()) {
    try {
      const info = await sending;
      log.log(`[mail] sent ${describe(purpose, to, startedAt)} id=${info?.messageId || "-"}`);
      return info;
    } catch (error) {
      const outcome = mailOutcomeOf(error);
      log.error(`[mail] failed ${describe(purpose, to, startedAt)} outcome=${outcome} ${mailErrorSummary(error)}`);
      throw new MailDeliveryError(outcome, error);
    }
  }

  /** Gửi một thư, không để yêu cầu HTTP chờ quá thời hạn. */
  async function deliver(message, { purpose }) {
    const startedAt = Date.now();
    const sending = provider.send(message);
    const deadline = deadlineAfter(deadlineMs);
    try {
      return await record(purpose, message.to, Promise.race([sending, deadline.expired]), startedAt);
    } catch (error) {
      // Quá hạn thì lần gửi vẫn đang chạy: ghi lại kết quả thật khi nó xong
      if (error.cause?.code === DEADLINE_CODE) {
        sending.then(
          () => log.log(`[mail] late ${describe(purpose, message.to, startedAt)} result=sent`),
          (late) => log.error(`[mail] late ${describe(purpose, message.to, startedAt)} result=failed ${mailErrorSummary(late)}`)
        );
      }
      throw error;
    } finally {
      deadline.cancel();
    }
  }

  /** Gửi nhiều thư; thư xếp hàng chờ kết nối nên không tính thời hạn chung, chỉ dựa vào timeout của kết nối. */
  function openBulk({ purpose }) {
    const bulk = provider.openBulk();
    return {
      send: (message) => record(purpose, message.to, bulk.send(message)),
      close: () => bulk.close(),
    };
  }

  return { isConfigured: () => provider.isConfigured(), deliver, openBulk };
}

/** Cấu hình từ biến môi trường. MAIL_PROVIDER lạ thì coi như chưa cấu hình và báo trong log. */
function createMailDeliveryFromEnv(env = process.env, log = console) {
  const name = String(env.MAIL_PROVIDER || DEFAULT_PROVIDER).trim().toLowerCase();
  const factory = PROVIDERS[name];
  if (!factory) log.error(`[mail] MAIL_PROVIDER="${name}" không được hỗ trợ (hỗ trợ: ${Object.keys(PROVIDERS).join(", ")})`);
  const provider = factory ? factory(env) : { name, isConfigured: () => false };
  const seconds = Number(env.MAIL_DEADLINE_SECONDS) > 0 ? Number(env.MAIL_DEADLINE_SECONDS) : DEFAULT_DEADLINE_SECONDS;
  return createMailDelivery({ provider, deadlineMs: seconds * 1000, log });
}

module.exports = { MailDeliveryError, createMailDelivery, createMailDeliveryFromEnv };
