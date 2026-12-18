// Nạp GGCoin bằng chuyển khoản VietQR + SePay (TPBank): tạo đơn → hiển thị QR → người dùng chuyển khoản →
// SePay gọi webhook có chữ ký → cộng GGCoin. Quy tắc thuần ở domain/sepay.js.
//
// Chống cộng trùng: đơn chỉ đổi PENDING → PAID bằng MỘT câu lệnh có điều kiện (count phải bằng 1) trong cùng giao dịch
// với việc cộng xu, và `sepayTxId` là khóa duy nhất ở DB. Webhook gửi lại hay gửi song song vẫn chỉ cộng một lần.
const crypto = require("crypto");
const realPrisma = require("./prisma");
const { HttpError } = require("./httpError");
const shop = require("../domain/shop");
const sepay = require("../domain/sepay");
const rules = require("../domain/payments");
const payments = require("./paymentService");

const { ORDER_STATUS } = sepay;
const MAX_OPEN_ORDERS = 5;
const HISTORY_SIZE = 10;
const ORDER_CODE_ATTEMPTS = 5;
const number = (value) => value.toLocaleString("vi-VN");
const OK = { status: 200, body: { success: true } };
const isUniqueViolation = (error) => error?.code === "P2002";

function createSepayTopUpService({
  prisma = realPrisma,
  readConfig = () => sepay.readConfig(),
  logger = console,
  now = () => new Date(),
  randomInt = crypto.randomInt,
  limits = payments,
} = {}) {
  /** Đơn như web cần thấy: thông tin chuyển khoản và QR đều tính từ cấu hình hiện hành, không lưu trong DB. */
  function present(order, config = readConfig()) {
    const content = sepay.transferContent(order.orderCode, config.vaPrefix);
    return {
      orderCode: order.orderCode,
      amountVnd: order.amountVnd,
      coins: order.coins,
      bankCode: config.bankCode,
      bankAccount: config.bankAccount,
      accountHolder: config.accountHolder,
      transferContent: content,
      qrUrl: config.configured
        ? sepay.buildQrUrl({ ...config, amount: order.amountVnd, content })
        : "",
      expiresAt: order.expiresAt,
      status: sepay.effectiveStatus(order, now()),
      createdAt: order.createdAt,
      paidAt: order.paidAt,
    };
  }

  /** Thông tin công khai cho web biết có dùng được luồng này không (không lộ số tài khoản). */
  function publicInfo() {
    const config = readConfig();
    return { enabled: config.configured, bankCode: config.bankCode };
  }

  async function createOrder(userId, body = {}) {
    const config = readConfig();
    if (!config.configured) throw new HttpError(503, "Chức năng nạp bằng chuyển khoản chưa được cấu hình. Vui lòng thử lại sau.");
    const pack = sepay.findPackage(String(body?.packageCode || ""));
    if (!pack) throw new HttpError(400, "Gói nạp không hợp lệ");
    for (let attempt = 0; attempt < ORDER_CODE_ATTEMPTS; attempt += 1) {
      try {
        const order = await prisma.$transaction((tx) => openOrder(tx, userId, pack, config));
        return { order: present(order, config) };
      } catch (error) {
        // Trùng mã đơn (hiếm): sinh mã khác rồi làm lại cả giao dịch
        if (!isUniqueViolation(error)) throw error;
      }
    }
    throw new HttpError(503, "Không tạo được đơn nạp. Vui lòng thử lại.");
  }

  async function openOrder(tx, userId, pack, config) {
    // Khóa dòng người dùng: hai đơn tạo song song không cùng lọt qua hạn mức
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const current = now();
    const open = await tx.topUpOrder.findMany({
      where: { userId, status: ORDER_STATUS.PENDING, expiresAt: { gt: current } },
      orderBy: { id: "desc" },
    });
    // Bấm hai lần cùng một gói thì trả lại đơn đang chờ, không đẻ thêm đơn
    const same = open.find((order) => order.packageCode === pack.id);
    if (same) return same;
    if (open.length >= MAX_OPEN_ORDERS) {
      throw new HttpError(429, "Bạn đang có nhiều đơn chưa thanh toán. Hãy hoàn tất hoặc đợi đơn hết hạn rồi thử lại.");
    }
    const block = rules.topUpBlock(await limits.allowanceFor(userId, tx), pack.amount);
    if (block) throw new HttpError(403, limits.limitMessage(block), { code: "TOP_UP_LIMIT", scope: block.scope, left: block.left });
    const coins = shop.topUpCoins(pack, !(await limits.hasPaidBefore(userId, tx))).total;
    return tx.topUpOrder.create({
      data: {
        orderCode: sepay.generateOrderCode(config.prefix, randomInt),
        userId,
        packageCode: pack.id,
        amountVnd: pack.amount,
        coins,
        expiresAt: new Date(current.getTime() + config.ttlMs),
      },
    });
  }

  /** Đơn của chính mình (hoặc của người khác nếu là ADMIN). Đơn chờ quá hạn được ghi là EXPIRED. */
  async function getOrder(viewer, orderCode) {
    let order = await prisma.topUpOrder.findUnique({ where: { orderCode: String(orderCode || "").toUpperCase() } });
    if (!order || (order.userId !== viewer.id && !(await isAdmin(viewer.id)))) throw new HttpError(404, "Không tìm thấy đơn nạp này");
    if (sepay.effectiveStatus(order, now()) === ORDER_STATUS.EXPIRED && order.status === ORDER_STATUS.PENDING) {
      await prisma.topUpOrder.updateMany({
        where: { id: order.id, status: ORDER_STATUS.PENDING, expiresAt: { lte: now() } },
        data: { status: ORDER_STATUS.EXPIRED },
      });
      order = await prisma.topUpOrder.findUnique({ where: { id: order.id } });
    }
    return { order: present(order) };
  }

  // Vai trò đọc lại từ DB, không tin vai trò trong token
  async function isAdmin(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    return user?.role === "ADMIN";
  }

  async function listMine(userId) {
    const rows = await prisma.topUpOrder.findMany({ where: { userId }, orderBy: { id: "desc" }, take: HISTORY_SIZE });
    return { orders: rows.map((row) => present(row)) };
  }

  /** Ghi dòng cảnh báo để đối soát và cộng bù tay khi tiền đã vào mà không cộng được xu. */
  function warnUnmatched(txId, orderCode, payload, reason) {
    logger.warn(
      `[SePay] Không cộng xu: ${reason} | sepayTxId=${txId} orderCode=${orderCode || "-"} ` +
        `transferAmount=${payload.transferAmount} content=${JSON.stringify(payload.content ?? "")}`
    );
  }

  /** Cộng xu cho đơn trong một giao dịch. Trả true khi vừa cộng, false khi đơn đã được xử lý (hoặc hết hạn). */
  async function settle(order, payload, txId) {
    return prisma.$transaction(async (tx) => {
      // Khóa người dùng: hai đơn của cùng một người được trả cùng lúc không cùng nhận thưởng nạp đầu
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${order.userId} FOR UPDATE`;
      const coins = sepay.coinsToCredit(order, await limits.hasPaidBefore(order.userId, tx));
      const paidAt = now();
      const done = await tx.topUpOrder.updateMany({
        where: { id: order.id, status: ORDER_STATUS.PENDING, expiresAt: { gt: paidAt } },
        data: {
          status: ORDER_STATUS.PAID,
          sepayTxId: txId,
          referenceCode: payload.referenceCode == null ? null : String(payload.referenceCode),
          rawPayload: payload,
          paidAt,
          coins,
        },
      });
      if (done.count !== 1) return false;
      await tx.user.update({ where: { id: order.userId }, data: { ggCoin: { increment: coins } } });
      await tx.appNotification.create({
        data: {
          userId: order.userId,
          type: "billing",
          title: "Nạp GGCoin thành công",
          body: `Bạn đã được cộng ${number(coins)} GGCoin (${number(order.amountVnd)}đ).`,
          link: "/shop",
        },
      });
      return true;
    });
  }

  /**
   * Nhận webhook SePay. Trả { status, body } cho mọi trường hợp đã phân định: 401 (chữ ký), 400 (JSON hỏng) và 200
   * { success: true } cho mọi webhook hợp lệ (kể cả không cộng được xu, để SePay không gửi lại mãi). Lỗi hệ thống
   * (DB) được ném ra để máy chủ trả 500 và SePay tự gửi lại.
   */
  async function receiveWebhook({ headers = {}, rawBody }) {
    const config = readConfig();
    const verdict = sepay.verifySignature({
      secret: config.webhookSecret,
      timestamp: headers["x-sepay-timestamp"],
      signature: headers["x-sepay-signature"],
      rawBody,
      nowSeconds: Math.floor(now().getTime() / 1000),
    });
    if (!verdict.ok) {
      logger.warn(`[SePay] Webhook bị từ chối: ${verdict.reason}`);
      return { status: 401, body: { success: false, message: "Webhook không hợp lệ" } };
    }
    let payload;
    try {
      payload = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return { status: 400, body: { success: false, message: "Dữ liệu không hợp lệ" } };
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return { status: 400, body: { success: false, message: "Dữ liệu không hợp lệ" } };
    }

    const hasId = payload.id !== undefined && payload.id !== null && payload.id !== "";
    const txId = hasId ? String(payload.id) : "";
    const orderCode = sepay.extractOrderCode(payload, config.prefix);
    const order = orderCode ? await prisma.topUpOrder.findUnique({ where: { orderCode } }) : null;

    // SePay gửi lại giao dịch đã xử lý: không làm gì thêm
    if (txId && order?.sepayTxId === txId) return OK;

    const judged = sepay.judgeTransaction({ payload, order, config, now: now() });
    if (!judged.credit) {
      if (judged.warn) warnUnmatched(txId, orderCode, payload, judged.reason);
      return OK;
    }
    try {
      if (!(await settle(order, payload, txId))) {
        // Mất cuộc đua (webhook song song đã cộng, hoặc đơn vừa hết hạn): không cộng lần hai
        const fresh = await prisma.topUpOrder.findUnique({ where: { id: order.id } });
        if (fresh?.sepayTxId !== txId) warnUnmatched(txId, orderCode, payload, `order-${String(fresh?.status).toLowerCase()}`);
      }
    } catch (error) {
      // sepayTxId đã gắn cho đơn khác: giao dịch này đã được ghi nhận, bỏ qua
      if (!isUniqueViolation(error)) throw error;
      warnUnmatched(txId, orderCode, payload, "duplicate-sepay-tx-id");
    }
    return OK;
  }

  return { createOrder, getOrder, listMine, receiveWebhook, publicInfo, present };
}

module.exports = { createSepayTopUpService, ...createSepayTopUpService() };
