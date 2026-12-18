const test = require("node:test");
const assert = require("node:assert/strict");
const sepay = require("../domain/sepay");
const shop = require("../domain/shop");
const { createSepayTopUpService } = require("../services/sepayTopUpService");

const SECRET = "test-secret";
const NOW = new Date("2026-12-18T10:00:00Z");
const NOW_SECONDS = Math.floor(NOW.getTime() / 1000);
const ENV = {
  SEPAY_BANK_CODE: "TPBank",
  SEPAY_BANK_ACCOUNT: "0000 1234 567",
  SEPAY_ACCOUNT_HOLDER: "Nguyễn Văn Đạt",
  SEPAY_PAYMENT_PREFIX: "ggq",
  SEPAY_WEBHOOK_SECRET: SECRET,
  SEPAY_ORDER_TTL_MINUTES: "15",
};

/* ---------- Chữ ký webhook ---------- */

const body = Buffer.from(JSON.stringify({ id: 1 }));
const verify = (over = {}) =>
  sepay.verifySignature({
    secret: SECRET,
    timestamp: String(NOW_SECONDS),
    signature: sepay.signPayload(SECRET, NOW_SECONDS, body),
    rawBody: body,
    nowSeconds: NOW_SECONDS,
    ...over,
  });

test("chữ ký hợp lệ được chấp nhận", () => {
  assert.deepEqual(verify(), { ok: true });
});

test("sai chữ ký hoặc thân bị sửa bị từ chối", () => {
  assert.equal(verify({ signature: sepay.signPayload("other", NOW_SECONDS, body) }).reason, "bad-signature");
  assert.equal(verify({ rawBody: Buffer.from('{"id":2}') }).reason, "bad-signature");
});

test("header sai độ dài hoặc sai định dạng không ném lỗi", () => {
  for (const signature of ["", "sha256=abc", "x".repeat(500), undefined, null, 123, ["a", "b"]]) {
    assert.doesNotThrow(() => verify({ signature }));
    assert.equal(verify({ signature }).ok, false);
  }
});

test("timestamp lệch quá 300 giây bị từ chối, đúng 300 giây vẫn được", () => {
  const at = (seconds) => verify({ timestamp: String(seconds), signature: sepay.signPayload(SECRET, seconds, body) });
  assert.equal(at(NOW_SECONDS - 301).reason, "stale-timestamp");
  assert.equal(at(NOW_SECONDS + 301).reason, "stale-timestamp");
  assert.equal(at(NOW_SECONDS - 300).ok, true);
});

test("timestamp gửi nhầm mili giây hoặc không phải số nguyên bị từ chối", () => {
  const ms = String(NOW.getTime());
  assert.equal(verify({ timestamp: ms, signature: sepay.signPayload(SECRET, ms, body) }).reason, "stale-timestamp");
  for (const timestamp of ["", "abc", "1.5", "-5", "1e3", undefined]) {
    assert.equal(verify({ timestamp }).reason, "bad-timestamp");
  }
});

test("thiếu khóa bí mật thì từ chối tất cả (đóng kín)", () => {
  assert.equal(verify({ secret: "" }).reason, "no-secret");
  assert.equal(verify({ secret: undefined }).reason, "no-secret");
});

/* ---------- Mã đơn, URL VietQR, cấu hình ---------- */

test("mã đơn là tiền tố + đúng 8 chữ số, giữ số 0 đứng đầu", () => {
  for (let i = 0; i < 200; i += 1) assert.match(sepay.generateOrderCode("GGQ"), /^GGQ\d{8}$/);
  assert.equal(sepay.generateOrderCode("GGQ", () => 42), "GGQ00000042");
  assert.equal(sepay.generateOrderCode("GGQ", () => 99999999), "GGQ99999999");
});

test("cấu hình: tiền tố viết hoa, tài khoản bỏ khoảng trắng, chủ tài khoản ASCII in hoa", () => {
  const config = sepay.readConfig(ENV);
  assert.equal(config.prefix, "GGQ");
  assert.equal(config.bankAccount, "00001234567");
  assert.equal(config.accountHolder, "NGUYEN VAN DAT");
  assert.equal(config.ttlMs, 15 * 60 * 1000);
  assert.equal(config.configured, true);
  assert.equal(sepay.readConfig({}).configured, false);
  assert.equal(sepay.readConfig({}).prefix, "GGQ");
  assert.equal(sepay.readConfig({ SEPAY_ORDER_TTL_MINUTES: "abc" }).ttlMs, 15 * 60 * 1000);
});

test("URL vietqr.app/img mã hóa đủ tham số, bỏ khoảng trắng của acc, holder ASCII in hoa", () => {
  const config = sepay.readConfig(ENV);
  const url = sepay.buildQrUrl({ ...config, amount: 50000, content: sepay.transferContent("GGQ48291503") });
  assert.equal(
    url,
    "https://vietqr.app/img?acc=00001234567&bank=TPBank&amount=50000&des=GGQ48291503&template=compact&showinfo=true&holder=NGUYEN%20VAN%20DAT"
  );
});

test("URL VietQR khi có SEPAY_VA_PREFIX ghép nội dung 'TKP001 GGQ...' và mã hóa khoảng trắng", () => {
  const config = sepay.readConfig({ ...ENV, SEPAY_VA_PREFIX: "tkp001" });
  const content = sepay.transferContent("GGQ48291503", config.vaPrefix);
  assert.equal(content, "TKP001 GGQ48291503");
  assert.match(sepay.buildQrUrl({ ...config, amount: 10000, content }), /&des=TKP001%20GGQ48291503&/);
});

test("URL VietQR bỏ tham số holder khi chưa cấu hình, chuẩn hóa des không dấu", () => {
  const config = sepay.readConfig({ ...ENV, SEPAY_ACCOUNT_HOLDER: "" });
  const url = sepay.buildQrUrl({ ...config, amount: 20000, content: "Nạp tiền đây" });
  assert.doesNotMatch(url, /holder=/);
  assert.match(url, /&des=Nap%20tien%20day&/);
  const longAccount = sepay.buildQrUrl({ ...config, bankAccount: "1 2-3 456789012345678901234", amount: 1, content: "A" });
  assert.match(longAccount, /acc=1234567890123456789&/);
});

test("chủ tài khoản dài bị cắt ở 80 ký tự", () => {
  assert.equal(sepay.normalizeHolder("a".repeat(200)).length, 80);
});

/* ---------- Bóc mã đơn, quyết định ---------- */

test("mã đơn lấy từ `code` đã chuẩn hóa chữ hoa; trống thì dùng regex có biên từ trên nội dung", () => {
  assert.equal(sepay.extractOrderCode({ code: " ggq48291503 " }, "GGQ"), "GGQ48291503");
  for (const code of [null, "", "   ", undefined]) {
    assert.equal(sepay.extractOrderCode({ code, content: "tkp001 ggq48291503 nguyen van a" }, "GGQ"), "GGQ48291503");
  }
  assert.equal(sepay.extractOrderCode({ code: null, content: "GGQ123 nope" }, "GGQ"), "");
  assert.equal(sepay.extractOrderCode({ code: null, content: "XGGQ48291503" }, "GGQ"), "");
  assert.equal(sepay.extractOrderCode({ code: null, content: "GGQ48291503999" }, "GGQ"), "");
  assert.equal(sepay.extractOrderCode({ code: null, content: "A.B GGQ123456" }, "G.Q"), "");
});

test("thưởng nạp đầu bị bỏ khi người dùng đã có đơn khác được trả", () => {
  const pack = shop.TOP_UP_PACKS[2];
  const first = shop.topUpCoins(pack, true).total;
  const plain = shop.topUpCoins(pack, false).total;
  assert.ok(first > plain);
  assert.equal(sepay.coinsToCredit({ packageCode: pack.id, coins: first }, false), first);
  assert.equal(sepay.coinsToCredit({ packageCode: pack.id, coins: first }, true), plain);
  assert.equal(sepay.coinsToCredit({ packageCode: pack.id, coins: plain }, true), plain);
  assert.equal(sepay.coinsToCredit({ packageCode: "gone", coins: 77 }, true), 77);
});

/* ---------- Dịch vụ với DB giả trong bộ nhớ ---------- */

function fakeDb({ orders = [], users = [{ id: 1, role: "STUDENT", ggCoin: 100 }] } = {}) {
  const state = { orders: orders.map((order) => ({ ...order })), users, notifications: [], nextId: 100 };
  const tick = () => Promise.resolve();
  const matches = (order, where) =>
    Object.entries(where).every(([key, want]) => {
      const have = order[key];
      if (want && typeof want === "object" && !(want instanceof Date)) {
        if ("gt" in want) return have > want.gt;
        if ("lte" in want) return have <= want.lte;
        return true;
      }
      return have === want;
    });
  const prisma = {
    state,
    $queryRaw: async () => [],
    $transaction: async (fn) => fn(prisma),
    topUpOrder: {
      findUnique: async ({ where }) => {
        await tick();
        const found = state.orders.find((order) => Object.entries(where).every(([k, v]) => order[k] === v));
        return found ? { ...found } : null;
      },
      findMany: async ({ where }) => state.orders.filter((order) => matches(order, where)).map((order) => ({ ...order })).reverse(),
      create: async ({ data }) => {
        if (state.orders.some((order) => order.orderCode === data.orderCode)) throw Object.assign(new Error("dup"), { code: "P2002" });
        const row = { id: state.nextId++, status: "PENDING", sepayTxId: null, createdAt: NOW, paidAt: null, ...data };
        state.orders.push(row);
        return { ...row };
      },
      updateMany: async ({ where, data }) => {
        await tick();
        const hit = state.orders.filter((order) => matches(order, where));
        for (const order of hit) {
          if (data.sepayTxId && state.orders.some((other) => other !== order && other.sepayTxId === data.sepayTxId)) {
            throw Object.assign(new Error("dup tx"), { code: "P2002" });
          }
          Object.assign(order, data);
        }
        return { count: hit.length };
      },
    },
    user: {
      findUnique: async ({ where }) => state.users.find((user) => user.id === where.id) || null,
      update: async ({ where, data }) => {
        const user = state.users.find((item) => item.id === where.id);
        user.ggCoin += data.ggCoin.increment;
        return user;
      },
    },
    appNotification: { create: async ({ data }) => state.notifications.push(data) },
  };
  return prisma;
}

const PACK = shop.TOP_UP_PACKS[2]; // 50.000đ
const pending = (over = {}) => ({
  id: 1,
  orderCode: "GGQ48291503",
  userId: 1,
  packageCode: PACK.id,
  amountVnd: PACK.amount,
  coins: PACK.coin + PACK.bonus,
  status: "PENDING",
  sepayTxId: null,
  expiresAt: new Date(NOW.getTime() + 10 * 60 * 1000),
  createdAt: NOW,
  ...over,
});

function setup({ orders = [pending()], env = ENV, hadPaid = false } = {}) {
  const prisma = fakeDb({ orders });
  const warnings = [];
  const limits = {
    allowanceFor: async () => ({ limited: false, daily: null, monthly: null, left: null }),
    limitMessage: () => "limit",
    hasPaidBefore: async () => hadPaid,
  };
  const service = createSepayTopUpService({
    prisma,
    readConfig: () => sepay.readConfig(env),
    logger: { warn: (line) => warnings.push(line) },
    now: () => NOW,
    limits,
  });
  return { prisma, warnings, service };
}

const signed = (payload, { secret = SECRET, seconds = NOW_SECONDS } = {}) => {
  const rawBody = Buffer.from(typeof payload === "string" ? payload : JSON.stringify(payload));
  return {
    rawBody,
    headers: { "x-sepay-timestamp": String(seconds), "x-sepay-signature": sepay.signPayload(secret, seconds, rawBody) },
  };
};
const tx = (over = {}) => ({
  id: 92704,
  transferType: "in",
  transferAmount: PACK.amount,
  content: "GGQ48291503 chuyen tien",
  code: "GGQ48291503",
  accountNumber: "00001234567",
  referenceCode: "FT26352",
  ...over,
});
const coinsOf = (prisma) => prisma.state.users[0].ggCoin;

test("webhook chữ ký sai trả 401, JSON hỏng trả 400, thiếu secret trả 401", async () => {
  const { service, prisma } = setup();
  assert.equal((await service.receiveWebhook(signed(tx(), { secret: "wrong" }))).status, 401);
  assert.equal((await service.receiveWebhook(signed(tx(), { seconds: NOW_SECONDS - 400 }))).status, 401);
  assert.equal((await service.receiveWebhook(signed("{not json"))).status, 400);
  assert.equal((await service.receiveWebhook(signed("[1]"))).status, 400);
  assert.equal((await service.receiveWebhook({ headers: {}, rawBody: Buffer.from("{}") })).status, 401);
  const open = setup({ env: { ...ENV, SEPAY_WEBHOOK_SECRET: "" } });
  assert.equal((await open.service.receiveWebhook(signed(tx()))).status, 401);
  assert.equal(coinsOf(prisma), 100);
});

test("PENDING → PAID: cộng đúng GGCoin, trả đúng 200 + {success:true}, id ép sang chuỗi", async () => {
  const { service, prisma } = setup();
  const result = await service.receiveWebhook(signed(tx()));
  assert.deepEqual(result, { status: 200, body: { success: true } });
  const order = prisma.state.orders[0];
  assert.equal(order.status, "PAID");
  assert.equal(order.sepayTxId, "92704");
  assert.equal(order.referenceCode, "FT26352");
  assert.equal(order.rawPayload.id, 92704);
  assert.ok(order.paidAt instanceof Date);
  assert.equal(coinsOf(prisma), 100 + PACK.coin + PACK.bonus);
  assert.equal(prisma.state.notifications.length, 1);
});

test("code rỗng hoặc null: lấy mã đơn từ nội dung; số tài khoản có dấu cách vẫn khớp", async () => {
  for (const code of [null, ""]) {
    const { service, prisma } = setup();
    await service.receiveWebhook(signed(tx({ code, content: "tkp001 ggq48291503 nguyen van a", accountNumber: "0000 1234 567" })));
    assert.equal(prisma.state.orders[0].status, "PAID");
  }
});

test("giao dịch tiền ra (out) bị bỏ qua, vẫn trả 200", async () => {
  const { service, prisma, warnings } = setup();
  const result = await service.receiveWebhook(signed(tx({ transferType: "out" })));
  assert.deepEqual(result, { status: 200, body: { success: true } });
  assert.equal(coinsOf(prisma), 100);
  assert.equal(prisma.state.orders[0].status, "PENDING");
  assert.equal(warnings.length, 0);
});

test("thiếu tiền không cộng xu, ghi cảnh báo đủ thông tin để đối soát, vẫn trả 200", async () => {
  const { service, prisma, warnings } = setup();
  const result = await service.receiveWebhook(signed(tx({ transferAmount: PACK.amount - 1 })));
  assert.equal(result.status, 200);
  assert.equal(coinsOf(prisma), 100);
  assert.equal(prisma.state.orders[0].status, "PENDING");
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /amount-too-low/);
  assert.match(warnings[0], /sepayTxId=92704/);
  assert.match(warnings[0], /orderCode=GGQ48291503/);
  assert.match(warnings[0], new RegExp(`transferAmount=${PACK.amount - 1}`));
  assert.match(warnings[0], /chuyen tien/);
});

test("chuyển dư tiền vẫn cộng đúng số xu của gói", async () => {
  const { service, prisma } = setup();
  await service.receiveWebhook(signed(tx({ transferAmount: PACK.amount * 3 })));
  assert.equal(coinsOf(prisma), 100 + PACK.coin + PACK.bonus);
});

test("đơn quá hạn expiresAt không cộng xu, ghi cảnh báo, trả 200", async () => {
  const { service, prisma, warnings } = setup({ orders: [pending({ expiresAt: new Date(NOW.getTime() - 1000) })] });
  const result = await service.receiveWebhook(signed(tx()));
  assert.equal(result.status, 200);
  assert.equal(coinsOf(prisma), 100);
  assert.match(warnings[0], /order-expired/);
});

test("không khớp đơn hoặc sai số tài khoản: không cộng, cảnh báo, trả 200", async () => {
  const none = setup();
  const lost = await none.service.receiveWebhook(signed(tx({ code: "GGQ11111111", content: "x" })));
  assert.equal(lost.status, 200);
  assert.match(none.warnings[0], /no-matching-order/);

  const wrongAccount = setup();
  await wrongAccount.service.receiveWebhook(signed(tx({ accountNumber: "999" })));
  assert.match(wrongAccount.warnings[0], /account-mismatch/);
  assert.equal(coinsOf(wrongAccount.prisma), 100);

  const noId = setup();
  const result = await noId.service.receiveWebhook(signed(tx({ id: undefined })));
  assert.equal(result.status, 200);
  assert.equal(coinsOf(noId.prisma), 100);
});

test("webhook phát lại cùng sepayTxId không cộng lần hai", async () => {
  const { service, prisma, warnings } = setup();
  await service.receiveWebhook(signed(tx()));
  const again = await service.receiveWebhook(signed(tx()));
  assert.deepEqual(again, { status: 200, body: { success: true } });
  assert.equal(coinsOf(prisma), 100 + PACK.coin + PACK.bonus);
  assert.equal(prisma.state.notifications.length, 1);
  assert.equal(warnings.length, 0);
});

test("hai giao dịch khác id trả cùng một đơn: chỉ giao dịch đầu được cộng, giao dịch sau bị cảnh báo", async () => {
  const { service, prisma, warnings } = setup();
  await service.receiveWebhook(signed(tx({ id: 1 })));
  await service.receiveWebhook(signed(tx({ id: 2 })));
  assert.equal(coinsOf(prisma), 100 + PACK.coin + PACK.bonus);
  assert.match(warnings[0], /order-paid/);
});

test("nhiều webhook cùng một giao dịch gửi đồng thời chỉ cộng một lần", async () => {
  const { service, prisma } = setup();
  const results = await Promise.all(Array.from({ length: 8 }, () => service.receiveWebhook(signed(tx()))));
  for (const result of results) assert.deepEqual(result, { status: 200, body: { success: true } });
  assert.equal(coinsOf(prisma), 100 + PACK.coin + PACK.bonus);
  assert.equal(prisma.state.notifications.length, 1);
});

test("đồng thời hai id khác nhau cho cùng một đơn vẫn chỉ cộng một lần", async () => {
  const { service, prisma } = setup();
  await Promise.all([service.receiveWebhook(signed(tx({ id: 11 }))), service.receiveWebhook(signed(tx({ id: 12 })))]);
  assert.equal(coinsOf(prisma), 100 + PACK.coin + PACK.bonus);
});

test("sepayTxId đã gắn cho đơn khác (P2002) được bỏ qua, không cộng và không văng lỗi", async () => {
  const other = pending({ id: 2, orderCode: "GGQ00000002", status: "PAID", sepayTxId: "92704" });
  const { service, prisma, warnings } = setup({ orders: [pending(), other] });
  const result = await service.receiveWebhook(signed(tx()));
  assert.deepEqual(result, { status: 200, body: { success: true } });
  assert.equal(coinsOf(prisma), 100);
  assert.match(warnings[0], /duplicate-sepay-tx-id/);
});

test("lỗi hệ thống (DB) được ném ra để máy chủ trả 500", async () => {
  const { service, prisma } = setup();
  prisma.topUpOrder.findUnique = async () => {
    throw new Error("db down");
  };
  await assert.rejects(service.receiveWebhook(signed(tx())), /db down/);
});

test("đơn tạo lúc chưa nạp lần nào mất thưởng nạp đầu nếu đơn khác được trả trước", async () => {
  const first = shop.topUpCoins(PACK, true).total;
  const { service, prisma } = setup({ orders: [pending({ coins: first })], hadPaid: true });
  await service.receiveWebhook(signed(tx()));
  assert.equal(coinsOf(prisma), 100 + shop.topUpCoins(PACK, false).total);
});

/* ---------- Tạo đơn, xem đơn ---------- */

test("tạo đơn: 503 khi chưa cấu hình số tài khoản, 400 khi gói không có trong bảng", async () => {
  const off = setup({ orders: [], env: { ...ENV, SEPAY_BANK_ACCOUNT: "" } });
  await assert.rejects(off.service.createOrder(1, { packageCode: PACK.id }), (error) => error.status === 503);
  const on = setup({ orders: [] });
  await assert.rejects(on.service.createOrder(1, { packageCode: "p999" }), (error) => error.status === 400);
  await assert.rejects(on.service.createOrder(1, { packageCode: String(PACK.amount) }), (error) => error.status === 400);
  await assert.rejects(on.service.createOrder(1, {}), (error) => error.status === 400);
});

test("tạo đơn: giá và xu lấy từ bảng gói của máy chủ, trả đủ thông tin chuyển khoản và QR", async () => {
  const { service, prisma } = setup({ orders: [] });
  const { order } = await service.createOrder(1, { packageCode: PACK.id, amountVnd: 1, coins: 999999 });
  assert.match(order.orderCode, /^GGQ\d{8}$/);
  assert.equal(order.amountVnd, PACK.amount);
  assert.equal(order.coins, shop.topUpCoins(PACK, true).total);
  assert.equal(order.status, "PENDING");
  assert.equal(order.bankCode, "TPBank");
  assert.equal(order.bankAccount, "00001234567");
  assert.equal(order.accountHolder, "NGUYEN VAN DAT");
  assert.equal(order.transferContent, order.orderCode);
  assert.match(order.qrUrl, /^https:\/\/vietqr\.app\/img\?acc=00001234567&bank=TPBank&amount=50000&des=GGQ\d{8}&/);
  assert.equal(new Date(order.expiresAt).getTime(), NOW.getTime() + 15 * 60 * 1000);
  assert.equal(prisma.state.orders.length, 1);
});

test("tạo đơn: bấm lại cùng gói trả lại đơn đang chờ, không đẻ thêm đơn", async () => {
  const { service, prisma } = setup({ orders: [] });
  const a = await service.createOrder(1, { packageCode: PACK.id });
  const b = await service.createOrder(1, { packageCode: PACK.id });
  assert.equal(a.order.orderCode, b.order.orderCode);
  assert.equal(prisma.state.orders.length, 1);
});

test("tạo đơn: trùng mã đơn thì tự sinh lại mã khác", async () => {
  const prisma = fakeDb({ orders: [pending({ orderCode: "GGQ00000001", packageCode: "p10" })] });
  const draws = [1, 1, 7];
  const service = createSepayTopUpService({
    prisma,
    readConfig: () => sepay.readConfig(ENV),
    logger: { warn() {} },
    now: () => NOW,
    randomInt: () => draws.shift(),
    limits: { allowanceFor: async () => ({ limited: false }), limitMessage: () => "", hasPaidBefore: async () => false },
  });
  const { order } = await service.createOrder(1, { packageCode: PACK.id });
  assert.equal(order.orderCode, "GGQ00000007");
});

test("tạo đơn: người dưới 18 tuổi vượt hạn mức bị chặn 403 TOP_UP_LIMIT", async () => {
  const { prisma } = setup({ orders: [] });
  const rules = require("../domain/payments");
  const minor = createSepayTopUpService({
    prisma,
    readConfig: () => sepay.readConfig(ENV),
    logger: { warn() {} },
    now: () => NOW,
    limits: {
      allowanceFor: async () => rules.topUpAllowance(true, 0, 0),
      limitMessage: () => "vượt hạn mức",
      hasPaidBefore: async () => false,
    },
  });
  await assert.rejects(minor.createOrder(1, { packageCode: "p200" }), (error) => error.status === 403 && error.extra.code === "TOP_UP_LIMIT");
  assert.equal(prisma.state.orders.length, 0);
});

test("xem đơn: chủ đơn và ADMIN xem được, người khác nhận 404; đơn quá hạn hiển thị và ghi EXPIRED", async () => {
  const expired = pending({ expiresAt: new Date(NOW.getTime() - 1000) });
  const { service, prisma } = setup({ orders: [expired] });
  prisma.state.users.push({ id: 2, role: "STUDENT", ggCoin: 0 }, { id: 3, role: "ADMIN", ggCoin: 0 });
  const mine = await service.getOrder({ id: 1 }, "ggq48291503");
  assert.equal(mine.order.status, "EXPIRED");
  assert.equal(prisma.state.orders[0].status, "EXPIRED");
  assert.equal((await service.getOrder({ id: 3 }, "GGQ48291503")).order.orderCode, "GGQ48291503");
  await assert.rejects(service.getOrder({ id: 2 }, "GGQ48291503"), (error) => error.status === 404);
  await assert.rejects(service.getOrder({ id: 1 }, "GGQ00000000"), (error) => error.status === 404);
});

test("lịch sử và danh sách chỉ trả đơn của chính mình", async () => {
  const { service } = setup({ orders: [pending(), pending({ id: 2, orderCode: "GGQ00000002", userId: 2 })] });
  const { orders } = await service.listMine(1);
  assert.deepEqual(orders.map((order) => order.orderCode), ["GGQ48291503"]);
});
