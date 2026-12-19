const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_SECRET ||= "test-secret";

const { MAIL_OUTCOME, mailOutcomeOf, maskEmail } = require("../domain/mailDelivery");
const { createMailDelivery, createMailDeliveryFromEnv, MailDeliveryError } = require("../services/mail");
const { issueCode, DELIVERY, hashCode } = require("../services/emailCodeService");
const { presentAdminUser, statusWhere } = require("../services/adminUserService");
const { isPendingVerification } = require("../domain/accountState");
const { startFakeSmtp } = require("./helpers/fakeSmtp");

const MESSAGE = { to: "nguoinhan@example.com", subject: "123456 là mã", text: "mã 123456", html: "<p>123456</p>" };

function recordingLog() {
  const lines = [];
  const push = (line) => lines.push(String(line));
  return { lines, log: push, error: push };
}

test("kết quả gửi thư: chỉ lỗi không rõ đã gửi hay chưa mới là unknown", () => {
  const notSent = [
    { code: "EAUTH", responseCode: 535 },
    { code: "EENVELOPE", responseCode: 550 },
    { code: "EDNS" },
    { code: "ETIMEDOUT", message: "Connection timeout" },
    { code: "ETIMEDOUT", message: "Greeting never received" },
    { code: "ESOCKET", syscall: "connect", message: "connect ECONNREFUSED" },
  ];
  notSent.forEach((error) => assert.equal(mailOutcomeOf(error), MAIL_OUTCOME.NOT_SENT, JSON.stringify(error)));
  const unknown = [
    { code: "EDEADLINE" },
    { code: "ETIMEDOUT", message: "Timeout" },
    { code: "ECONNECTION", message: "Connection closed unexpectedly" },
    { code: "ESOCKET", syscall: "read", message: "read ECONNRESET" },
  ];
  unknown.forEach((error) => assert.equal(mailOutcomeOf(error), MAIL_OUTCOME.UNKNOWN, JSON.stringify(error)));
  assert.equal(maskEmail("nguyenvana@example.com"), "ng***@example.com");
});

test("nodemailer thật: phân loại đúng khi máy chủ thư từ chối, đứt kết nối, treo hoặc không tới được", async () => {
  const smtp = await startFakeSmtp();
  const log = recordingLog();
  const delivery = createMailDeliveryFromEnv({ SMTP_HOST: "127.0.0.1", SMTP_PORT: String(smtp.port), MAIL_DEADLINE_SECONDS: "1" }, log);
  const outcome = () =>
    delivery.deliver(MESSAGE, { purpose: "verify" }).then(
      () => "sent",
      (error) => {
        assert.ok(error instanceof MailDeliveryError);
        return error.outcome;
      }
    );

  try {
    assert.equal(await outcome(), "sent");
    assert.equal(smtp.messages.length, 1);
    smtp.behaviour.mode = "reject";
    assert.equal(await outcome(), MAIL_OUTCOME.NOT_SENT);
    smtp.behaviour.mode = "drop";
    assert.equal(await outcome(), MAIL_OUTCOME.UNKNOWN);
    smtp.behaviour.mode = "stall";
    assert.equal(await outcome(), MAIL_OUTCOME.UNKNOWN);
  } finally {
    await smtp.close();
  }
  assert.equal(await outcome(), MAIL_OUTCOME.NOT_SENT, "cổng đã đóng");

  const all = log.lines.join("\n");
  assert.match(all, /\[mail\] sent purpose=verify provider=smtp to=ng\*\*\*@example\.com/);
  assert.match(all, /outcome=not_sent .*response=550/);
  assert.match(all, /outcome=unknown/);
  assert.doesNotMatch(all, /123456|nguoinhan@/, "log không được lộ mã, tiêu đề hay địa chỉ");
});

test("MAIL_PROVIDER lạ thì coi như chưa cấu hình", () => {
  const log = recordingLog();
  assert.equal(createMailDeliveryFromEnv({ MAIL_PROVIDER: "pigeon", SMTP_HOST: "x" }, log).isConfigured(), false);
  assert.match(log.lines[0], /pigeon/);
});

/** Đủ phần AuthCode mà issueCode dùng tới. */
function fakeCodes(initial) {
  const state = { row: initial ? { ...initial } : null };
  const matches = (where) => state.row && state.row.codeHash === where.codeHash;
  state.prisma = {
    authCode: {
      findUnique: async () => (state.row ? { ...state.row } : null),
      upsert: async ({ update, create }) => (state.row = state.row ? { ...state.row, ...update } : { ...create }),
      updateMany: async ({ where, data }) => (matches(where) ? (Object.assign(state.row, data), { count: 1 }) : { count: 0 }),
      deleteMany: async ({ where }) => (matches(where) ? ((state.row = null), { count: 1 }) : { count: 0 }),
    },
  };
  return state;
}

const failing = (outcome) => async () => {
  throw new MailDeliveryError(outcome, new Error("x"));
};
const PREVIOUS = { codeHash: "cu", attempts: 2, expiresAt: new Date("2030-01-01Z"), createdAt: new Date("2029-12-31Z") };
const request = (send) => ({ userId: 7, purpose: "verify", ttlMs: 60000, send });

test("gửi lại chắc chắn hỏng thì mã cũ còn nguyên", async () => {
  const codes = fakeCodes(PREVIOUS);
  await assert.rejects(issueCode(codes.prisma, request(failing(MAIL_OUTCOME.NOT_SENT))), MailDeliveryError);
  assert.deepEqual(codes.row, PREVIOUS);

  const first = fakeCodes(null);
  await assert.rejects(issueCode(first.prisma, request(failing(MAIL_OUTCOME.NOT_SENT))), MailDeliveryError);
  assert.equal(first.row, null);
});

test("gửi được hoặc không rõ thì mã mới có hiệu lực", async () => {
  for (const [send, expected] of [
    [async () => {}, DELIVERY.SENT],
    [failing(MAIL_OUTCOME.UNKNOWN), DELIVERY.UNKNOWN],
  ]) {
    const codes = fakeCodes(PREVIOUS);
    let sentCode = "";
    const result = await issueCode(codes.prisma, request(async (code) => ((sentCode = code), send())));
    assert.equal(result, expected);
    assert.equal(codes.row.codeHash, hashCode(7, sentCode));
    assert.equal(codes.row.attempts, 0);
  }
});

test("admin: chỉ trả cờ chờ xác minh, không trả token; tài khoản cũ không tính là chờ", () => {
  const pending = presentAdminUser({ id: 1, role: "STUDENT", isVerified: false, verificationToken: "bi-mat" });
  assert.deepEqual(pending, { id: 1, role: "STUDENT", emailPending: true });
  assert.equal(isPendingVerification({ isVerified: false, verificationToken: null }), false);
  assert.deepEqual(statusWhere("pending"), { status: "active", isVerified: false, verificationToken: { not: null } });
  assert.deepEqual(statusWhere("khac"), {});
});
