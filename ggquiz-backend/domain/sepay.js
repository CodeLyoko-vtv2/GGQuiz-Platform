// Nạp GGCoin bằng chuyển khoản VietQR + SePay: toàn bộ quy tắc thuần túy (không I/O), kiểm thử ở test/sepay.test.js.
// SePay báo giao dịch về qua webhook có chữ ký HMAC-SHA256; mã đơn nằm trong nội dung chuyển khoản.
const crypto = require("crypto");
const shop = require("./shop");

const DEFAULT_PREFIX = "GGQ";
const ORDER_DIGITS = 8;
const DEFAULT_TTL_MINUTES = 15;
const MAX_TTL_MINUTES = 24 * 60;
// Webhook cũ hơn mức này (giây) bị coi là phát lại
const MAX_SIGNATURE_SKEW_SECONDS = 300;
const MAX_ACCOUNT_LENGTH = 19;
const MAX_HOLDER_LENGTH = 80;
const VIETQR_IMAGE_URL = "https://vietqr.app/img";

const ORDER_STATUS = { PENDING: "PENDING", PAID: "PAID", EXPIRED: "EXPIRED", CANCELLED: "CANCELLED" };

const stripSpaces = (value) => String(value ?? "").replace(/\s+/g, "");
const escapeRegExp = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Bỏ dấu tiếng Việt, chỉ còn ASCII (đ → d). */
function toAscii(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

/** Đọc cấu hình SePay từ biến môi trường. `configured` chỉ đúng khi có số tài khoản hợp lệ. */
function readConfig(env = process.env) {
  const prefix = toAscii(env.SEPAY_PAYMENT_PREFIX || DEFAULT_PREFIX).replace(/[^A-Za-z0-9]/g, "").toUpperCase() || DEFAULT_PREFIX;
  const account = stripSpaces(env.SEPAY_BANK_ACCOUNT).replace(/[^A-Za-z0-9]/g, "").slice(0, MAX_ACCOUNT_LENGTH);
  const ttl = Number(env.SEPAY_ORDER_TTL_MINUTES);
  const ttlMinutes = Number.isFinite(ttl) && ttl >= 1 ? Math.min(Math.floor(ttl), MAX_TTL_MINUTES) : DEFAULT_TTL_MINUTES;
  return {
    bankCode: String(env.SEPAY_BANK_CODE || "TPBank").trim() || "TPBank",
    bankAccount: account,
    accountHolder: normalizeHolder(env.SEPAY_ACCOUNT_HOLDER),
    prefix,
    vaPrefix: toAscii(env.SEPAY_VA_PREFIX || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase(),
    webhookSecret: String(env.SEPAY_WEBHOOK_SECRET || ""),
    ttlMs: ttlMinutes * 60 * 1000,
    configured: account.length > 0,
  };
}

/** Tên chủ tài khoản cho mã QR: ASCII IN HOA không dấu, một khoảng trắng giữa các từ, tối đa 80 ký tự. */
function normalizeHolder(holder) {
  return toAscii(holder)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_HOLDER_LENGTH)
    .trim();
}

/** Mã đơn: tiền tố + đúng 8 chữ số (kể cả số 0 đứng đầu). `randomInt` chèn vào để kiểm thử. */
function generateOrderCode(prefix = DEFAULT_PREFIX, randomInt = crypto.randomInt) {
  const digits = String(randomInt(0, 10 ** ORDER_DIGITS)).padStart(ORDER_DIGITS, "0");
  return `${prefix}${digits}`;
}

/** Nội dung chuyển khoản: có SEPAY_VA_PREFIX thì ghép "TKP001 GGQ12345678". */
function transferContent(orderCode, vaPrefix = "") {
  return vaPrefix ? `${vaPrefix} ${orderCode}` : orderCode;
}

/** Địa chỉ ảnh VietQR động của vietqr.app; bỏ `holder` khi chưa cấu hình. */
function buildQrUrl({ bankCode, bankAccount, accountHolder, amount, content }) {
  const acc = stripSpaces(bankAccount).replace(/[^A-Za-z0-9]/g, "").slice(0, MAX_ACCOUNT_LENGTH);
  const des = toAscii(content).replace(/[^A-Za-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
  const holder = normalizeHolder(accountHolder);
  const params = [
    ["acc", acc],
    ["bank", bankCode],
    ["amount", String(Math.trunc(Number(amount)))],
    ["des", des],
    ["template", "compact"],
    ["showinfo", "true"],
  ];
  if (holder) params.push(["holder", holder]);
  return `${VIETQR_IMAGE_URL}?${params.map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("&")}`;
}

/**
 * Kiểm tra chữ ký webhook SePay: header `X-SePay-Timestamp` (Unix GIÂY, số nguyên) và `X-SePay-Signature`
 * (`sha256=` + HMAC-SHA256 của `"<timestamp>." + rawBody`). Không bao giờ ném lỗi; trả { ok } hoặc { ok: false, reason }.
 * Đóng kín: thiếu khóa bí mật, thiếu header, lệch giờ quá 300 giây hay sai chữ ký đều bị từ chối.
 */
function verifySignature({ secret, timestamp, signature, rawBody, nowSeconds = Math.floor(Date.now() / 1000) }) {
  if (!secret) return { ok: false, reason: "no-secret" };
  if (!Buffer.isBuffer(rawBody)) return { ok: false, reason: "no-body" };
  const stamp = String(timestamp ?? "").trim();
  if (!/^\d+$/.test(stamp)) return { ok: false, reason: "bad-timestamp" };
  const seconds = Number(stamp);
  if (!Number.isSafeInteger(seconds)) return { ok: false, reason: "bad-timestamp" };
  // Dấu thời gian tính bằng mili giây cách xa giờ hiện tại hàng nghìn lần nên cũng rơi vào đây
  if (Math.abs(nowSeconds - seconds) > MAX_SIGNATURE_SKEW_SECONDS) return { ok: false, reason: "stale-timestamp" };
  const expected = Buffer.from(
    `sha256=${crypto.createHmac("sha256", secret).update(Buffer.concat([Buffer.from(`${stamp}.`), rawBody])).digest("hex")}`
  );
  const given = Buffer.from(String(signature ?? ""));
  // timingSafeEqual ném lỗi khi độ dài khác nhau, nên so độ dài trước
  if (given.byteLength !== expected.byteLength || !crypto.timingSafeEqual(given, expected)) {
    return { ok: false, reason: "bad-signature" };
  }
  return { ok: true };
}

/** Chữ ký đúng chuẩn SePay cho một thân yêu cầu (dùng cho kiểm thử và cho script thử webhook). */
function signPayload(secret, timestamp, rawBody) {
  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody));
  return `sha256=${crypto.createHmac("sha256", secret).update(Buffer.concat([Buffer.from(`${timestamp}.`), body])).digest("hex")}`;
}

/** Mã đơn trong giao dịch: ưu tiên `code` SePay đã bóc; trống thì tìm `<tiền tố><6-10 chữ số>` có biên từ trong nội dung. */
function extractOrderCode(payload, prefix = DEFAULT_PREFIX) {
  const code = String(payload?.code ?? "").trim().toUpperCase();
  if (code) return code;
  const content = String(payload?.content ?? "").toUpperCase();
  const match = content.match(new RegExp(`\\b${escapeRegExp(prefix)}\\d{6,10}\\b`));
  return match ? match[0] : "";
}

/**
 * Quyết định cho một giao dịch SePay đã xác thực chữ ký. Trả { credit: true } hoặc { credit: false, reason, warn }:
 * `warn` là tiền đã vào tài khoản mà không cộng được xu (cần đối soát tay); `out` / thiếu id chỉ là bỏ qua.
 * `order` là đơn tìm được theo mã (hoặc null).
 */
function judgeTransaction({ payload, order, config, now = new Date() }) {
  if (payload?.id === undefined || payload?.id === null || payload?.id === "") return { credit: false, reason: "no-id", warn: false };
  if (payload.transferType !== "in") return { credit: false, reason: "not-incoming", warn: false };
  if (config.bankAccount && stripSpaces(payload.accountNumber) !== stripSpaces(config.bankAccount)) {
    return { credit: false, reason: "account-mismatch", warn: true };
  }
  if (!order) return { credit: false, reason: "no-matching-order", warn: true };
  if (order.status !== ORDER_STATUS.PENDING) return { credit: false, reason: `order-${order.status.toLowerCase()}`, warn: true };
  if (new Date(order.expiresAt).getTime() <= now.getTime()) return { credit: false, reason: "order-expired", warn: true };
  const amount = Number(payload.transferAmount);
  if (!Number.isFinite(amount) || amount < order.amountVnd) return { credit: false, reason: "amount-too-low", warn: true };
  return { credit: true };
}

/** Gói nạp theo mã (chỉ khớp `id`, không khớp theo số tiền); null khi mã không có trong bảng gói của máy chủ. */
const findPackage = (packageCode) => shop.TOP_UP_PACKS.find((pack) => pack.id === packageCode) || null;

/**
 * GGCoin thật sự cộng khi đơn được trả. Đơn tạo lúc chưa nạp lần nào có kèm thưởng nạp đầu; nếu trong lúc chờ
 * người này đã có đơn khác được trả trước thì thưởng đó không còn (giống markPaid của cổng thanh toán).
 */
function coinsToCredit(order, hadPaidBefore) {
  const pack = findPackage(order.packageCode);
  if (!pack || !hadPaidBefore) return order.coins;
  const withFirstBonus = shop.topUpCoins(pack, true).total;
  return order.coins === withFirstBonus ? shop.topUpCoins(pack, false).total : order.coins;
}

/** Đơn đang chờ mà quá hạn thì trạng thái hiển thị là EXPIRED (nhất quán ở mọi chỗ đọc). */
function effectiveStatus(order, now = new Date()) {
  return order.status === ORDER_STATUS.PENDING && new Date(order.expiresAt).getTime() <= now.getTime()
    ? ORDER_STATUS.EXPIRED
    : order.status;
}

module.exports = {
  ORDER_STATUS,
  MAX_SIGNATURE_SKEW_SECONDS,
  toAscii,
  readConfig,
  normalizeHolder,
  generateOrderCode,
  transferContent,
  buildQrUrl,
  verifySignature,
  signPayload,
  extractOrderCode,
  judgeTransaction,
  effectiveStatus,
  findPackage,
  coinsToCredit,
};
