// Nạp GGCoin qua cổng thanh toán: tạo đơn → cổng mở trang thanh toán → webhook đã ký báo "đã trả" →
// cộng GGCoin. Một đơn chỉ đổi sang "paid" một lần (câu lệnh có điều kiện) và mỗi sự kiện webhook chỉ được
// xử lý một lần (PaymentEvent), nên cổng gửi lại bao nhiêu lần cũng không cộng trùng.
const crypto = require("crypto");
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { IDENTITY_SELECT } = require("./users");
const shop = require("../domain/shop");
const { activeProvider, providerById } = require("./payments");

const ORDER_TTL_MS = 15 * 60 * 1000;
const MAX_OPEN_ORDERS = 5;

const present = (order) => ({
  orderCode: order.orderCode,
  packId: order.packId,
  amount: order.amount,
  coin: order.coin,
  bonus: order.bonus,
  firstBonus: order.firstBonus,
  provider: order.provider,
  status: order.status,
  checkoutUrl: order.status === "pending" ? order.checkoutUrl : null,
  expiresAt: order.expiresAt,
  paidAt: order.paidAt,
  createdAt: order.createdAt,
});

const number = (value) => value.toLocaleString("vi-VN");

/** Mã đơn: chuỗi số tăng dần theo thời gian, đủ ngắn để PayOS nhận làm số nguyên. */
const newOrderCode = () => `${Date.now()}${crypto.randomInt(100, 1000)}`;

const hasPaidBefore = async (userId, client = prisma, exceptCode = null) =>
  (await client.paymentOrder.count({
    where: { userId, status: "paid", ...(exceptCode ? { NOT: { orderCode: exceptCode } } : {}) },
  })) > 0;

function requireProvider() {
  const provider = activeProvider();
  if (!provider) throw new HttpError(503, "Cổng thanh toán chưa được cấu hình. Vui lòng thử lại sau.");
  return provider;
}

/** Các gói nạp, số GGCoin nhận được của từng gói và cổng đang dùng. */
async function packs(userId) {
  const provider = activeProvider();
  const first = !(await hasPaidBefore(userId));
  return {
    provider: provider ? { id: provider.id, label: provider.label, simulate: provider.canSimulate() } : null,
    firstTopUp: first,
    firstTopUpMultiplier: shop.FIRST_TOP_UP_MULTIPLIER,
    packs: shop.TOP_UP_PACKS.map((pack) => ({ ...pack, ...shop.topUpCoins(pack, first) })),
  };
}

/** Tạo đơn và phiên thanh toán ở cổng; trả về đơn kèm checkoutUrl để web chuyển tới. */
async function createOrder(userId, body = {}) {
  const pack = shop.findTopUpPack(String(body.packId || ""));
  if (!pack) throw new HttpError(400, "Gói nạp không hợp lệ");
  const provider = requireProvider();
  const open = await prisma.paymentOrder.count({
    where: { userId, status: "pending", expiresAt: { gt: new Date() } },
  });
  if (open >= MAX_OPEN_ORDERS) {
    throw new HttpError(429, "Bạn đang có nhiều đơn chưa thanh toán. Hãy hoàn tất hoặc hủy bớt rồi thử lại.");
  }
  const coins = shop.topUpCoins(pack, !(await hasPaidBefore(userId)));
  const order = await prisma.paymentOrder.create({
    data: {
      orderCode: newOrderCode(),
      userId,
      packId: pack.id,
      amount: pack.amount,
      coin: coins.total,
      bonus: coins.bonus,
      firstBonus: coins.firstBonus,
      provider: provider.id,
      expiresAt: new Date(Date.now() + ORDER_TTL_MS),
    },
  });
  try {
    const session = await provider.createCheckout(order);
    const saved = await prisma.paymentOrder.update({
      where: { id: order.id },
      data: { checkoutUrl: session.checkoutUrl, providerRef: session.providerRef || null },
    });
    return { order: present(saved) };
  } catch (error) {
    console.error("Create checkout error:", error);
    await prisma.paymentOrder.update({ where: { id: order.id }, data: { status: "failed" } });
    throw new HttpError(502, "Không tạo được phiên thanh toán. Vui lòng thử lại sau.");
  }
}

async function requireOwnOrder(userId, orderCode) {
  const order = await prisma.paymentOrder.findFirst({ where: { orderCode: String(orderCode || ""), userId } });
  if (!order) throw new HttpError(404, "Không tìm thấy đơn nạp này");
  return order;
}

/** Đơn của chính mình; đơn chờ quá hạn thì ghi là hết hạn (webhook đến muộn vẫn được cộng). */
async function getOrder(userId, orderCode) {
  let order = await requireOwnOrder(userId, orderCode);
  if (order.status === "pending" && order.expiresAt < new Date()) {
    await prisma.paymentOrder.updateMany({ where: { id: order.id, status: "pending" }, data: { status: "expired" } });
    order = await requireOwnOrder(userId, orderCode);
  }
  const provider = providerById(order.provider);
  return { order: present(order), simulate: Boolean(provider?.canSimulate()) };
}

async function cancel(userId, orderCode) {
  const order = await requireOwnOrder(userId, orderCode);
  await prisma.paymentOrder.updateMany({ where: { id: order.id, status: "pending" }, data: { status: "cancelled" } });
  return getOrder(userId, orderCode);
}

/**
 * Ghi nhận một đơn đã được trả: đổi trạng thái và cộng GGCoin trong cùng giao dịch. Đơn đã "paid" thì không
 * làm gì nữa (idempotent). Đơn hết hạn hay đã hủy mà tiền vẫn về thì vẫn cộng: người dùng đã trả tiền.
 */
async function markPaid(orderCode, amount, providerId = null) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.paymentOrder.findUnique({ where: { orderCode } });
    if (!order) throw new HttpError(404, "Không tìm thấy đơn nạp");
    // Webhook của cổng này không được ghi nhận đơn tạo ở cổng khác
    if (providerId && order.provider !== providerId) return { credited: false, reason: "provider" };
    if (Number.isFinite(amount) && amount !== order.amount) {
      await tx.paymentOrder.updateMany({ where: { id: order.id, status: { not: "paid" } }, data: { status: "failed" } });
      console.error(`Payment amount mismatch for ${orderCode}: got ${amount}, expected ${order.amount}`);
      return { credited: false, reason: "amount" };
    }
    // Hai đơn tạo lúc chưa nạp lần nào thì chỉ đơn được trả trước nhận thưởng nạp đầu
    const firstBonus = order.firstBonus && (await hasPaidBefore(order.userId, tx, orderCode)) ? 0 : order.firstBonus;
    const coin = order.coin - order.firstBonus + firstBonus;
    const done = await tx.paymentOrder.updateMany({
      where: { id: order.id, status: { in: ["pending", "expired", "cancelled", "failed"] } },
      data: { status: "paid", paidAt: new Date(), coin, firstBonus },
    });
    if (!done.count) return { credited: false, reason: "already" };
    await tx.user.update({ where: { id: order.userId }, data: { ggCoin: { increment: coin } } });
    await tx.appNotification.create({
      data: {
        userId: order.userId,
        type: "billing",
        title: "Nạp GGCoin thành công",
        body: `Bạn đã được cộng ${number(coin)} GGCoin (${number(order.amount)}đ).`,
        link: "/shop",
      },
    });
    return { credited: true, coin };
  });
}

/** Nhận webhook của cổng `providerId`: kiểm tra chữ ký, bỏ qua sự kiện đã xử lý, cộng GGCoin khi đã trả. */
async function handleWebhook(providerId, req) {
  const provider = providerById(providerId);
  if (!provider) throw new HttpError(404, "Cổng thanh toán không tồn tại");
  // Cổng mô phỏng chỉ nhận webhook ở môi trường phát triển: ở production khóa ký mặc định là công khai
  if (provider.sandbox && !provider.canSimulate()) throw new HttpError(404, "Cổng thanh toán không tồn tại");
  let event;
  try {
    event = provider.parseWebhook(req);
  } catch (error) {
    throw new HttpError(401, error.message || "Sai chữ ký webhook");
  }
  if (!event.orderCode) return { ok: true, ignored: true };
  const eventId = `${provider.id}:${event.eventId}`;
  if (await prisma.paymentEvent.findUnique({ where: { id: eventId } })) return { ok: true, duplicate: true };
  // Ghi sự kiện sau khi xử lý xong: lỗi giữa chừng thì cổng gửi lại vẫn được xử lý. Hai bản gửi song song
  // cùng lọt qua bước trên vẫn chỉ cộng một lần nhờ điều kiện trạng thái trong markPaid.
  const result = event.paid ? await markPaid(event.orderCode, event.amount, provider.id) : { paid: false };
  await prisma.paymentEvent.createMany({ data: [{ id: eventId, orderCode: event.orderCode }], skipDuplicates: true });
  return { ok: true, ...result };
}

/** Môi trường phát triển: giả lập cổng gửi webhook "đã thanh toán" cho đơn của chính mình. */
async function simulate(userId, orderCode) {
  const order = await requireOwnOrder(userId, orderCode);
  const provider = providerById(order.provider);
  if (!provider?.canSimulate()) throw new HttpError(403, "Chỉ mô phỏng được ở môi trường phát triển");
  const webhook = provider.simulatedWebhook(order);
  await handleWebhook(provider.id, webhook);
  return getOrder(userId, orderCode);
}

/** Vài đơn gần nhất của chính mình (lịch sử trong hộp Nạp GGCoin). */
async function mine(userId) {
  const rows = await prisma.paymentOrder.findMany({ where: { userId }, orderBy: { id: "desc" }, take: 5 });
  return { orders: rows.map(present) };
}

/** Danh sách đơn cho quản trị viên. */
async function list(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(50, Math.max(5, Number(query.pageSize) || 10));
  const where = ["pending", "paid", "cancelled", "expired", "failed"].includes(query.status) ? { status: query.status } : {};
  const [total, rows] = await Promise.all([
    prisma.paymentOrder.count({ where }),
    prisma.paymentOrder.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { ...IDENTITY_SELECT, email: true } } },
    }),
  ]);
  return { orders: rows.map((row) => ({ ...present(row), user: row.user })), total, page, pageSize };
}

module.exports = { packs, createOrder, getOrder, cancel, handleWebhook, markPaid, simulate, mine, list };
