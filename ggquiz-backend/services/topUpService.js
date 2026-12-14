// Nạp GGCoin bằng chuyển khoản QR và quà quản trị viên tặng.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { IDENTITY_SELECT } = require("./users");
const { findTopUpPack, MAX_PENDING_TOP_UPS } = require("../domain/shop");
const { CHEST_KINDS } = require("../domain/checkin");

const STATUSES = ["pending", "approved", "rejected"];
const GIFT_LIMITS = { coin: 1_000_000, shards: 1000, chests: 20 };

const present = (row) => ({
  id: row.id,
  amount: row.amount,
  coin: row.coin,
  transferContent: row.transferContent,
  status: row.status,
  note: row.note || "",
  createdAt: row.createdAt,
  reviewedAt: row.reviewedAt,
  ...(row.user ? { user: row.user } : {}),
});

const notify = (client, userId, title, body, link = "/shop") =>
  client.appNotification.create({ data: { userId, type: "billing", title, body, link } });

const number = (value) => value.toLocaleString("vi-VN");

async function listMine(userId) {
  const rows = await prisma.topUpRequest.findMany({ where: { userId }, orderBy: { id: "desc" }, take: 20 });
  return { requests: rows.map(present) };
}

async function create(userId, body = {}) {
  const pack = findTopUpPack(body.amount);
  if (!pack) throw new HttpError(400, "Gói nạp không hợp lệ");
  const row = await prisma.$transaction(async (tx) => {
    // Khóa dòng người dùng để gửi dồn dập không vượt giới hạn yêu cầu đang chờ
    await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
    const user = await tx.user.findUnique({ where: { id: userId }, select: { username: true } });
    if (!user) throw new HttpError(404, "Không tìm thấy người dùng");
    const pending = await tx.topUpRequest.count({ where: { userId, status: "pending" } });
    if (pending >= MAX_PENDING_TOP_UPS) {
      throw new HttpError(429, "Bạn đang có nhiều yêu cầu chờ duyệt. Hãy đợi quản trị viên xử lý.");
    }
    return tx.topUpRequest.create({
      data: { userId, amount: pack.amount, coin: pack.coin, transferContent: `GGQUIZ @${user.username}` },
    });
  });
  return { request: present(row) };
}

/* ---------- Quản trị ---------- */

async function list(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const pageSize = Math.min(50, Math.max(5, Number(query.pageSize) || 10));
  const where = STATUSES.includes(query.status) ? { status: query.status } : {};
  const [total, rows, pendingCount] = await Promise.all([
    prisma.topUpRequest.count({ where }),
    prisma.topUpRequest.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: { select: { ...IDENTITY_SELECT, email: true } } },
    }),
    prisma.topUpRequest.count({ where: { status: "pending" } }),
  ]);
  return { requests: rows.map(present), total, page, pageSize, pendingCount };
}

async function review(adminId, rawId, approve, rawNote) {
  const id = parseId(rawId, "Mã yêu cầu");
  const note = String(rawNote || "").trim().slice(0, 500) || null;
  await prisma.$transaction(async (tx) => {
    // Chỉ một lần duyệt thắng, nên không cộng tiền hai lần
    const done = await tx.topUpRequest.updateMany({
      where: { id, status: "pending" },
      data: { status: approve ? "approved" : "rejected", reviewedBy: adminId, reviewedAt: new Date(), note },
    });
    const row = await tx.topUpRequest.findUnique({ where: { id } });
    if (!row) throw new HttpError(404, "Không tìm thấy yêu cầu");
    if (!done.count) throw new HttpError(409, "Yêu cầu này đã được xử lý");
    if (approve) {
      await tx.user.update({ where: { id: row.userId }, data: { ggCoin: { increment: row.coin } } });
      await notify(tx, row.userId, "Nạp GGCoin thành công", `Bạn đã được cộng ${number(row.coin)} GGCoin.`);
    } else {
      await notify(
        tx,
        row.userId,
        "Yêu cầu nạp GGCoin bị từ chối",
        note || "Chúng tôi chưa đối chiếu được khoản chuyển của bạn. Hãy kiểm tra số tiền và nội dung chuyển khoản."
      );
    }
  });
  return { ok: true };
}

/** Số nguyên từ 0 đến `max`; để trống là 0. */
function readAmount(raw, max, label) {
  const value = raw === undefined || raw === null || raw === "" ? 0 : Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new HttpError(400, `${label} phải là số nguyên từ 0 đến ${number(max)}`);
  }
  return value;
}

async function gift(adminId, rawUserId, body = {}) {
  const userId = parseId(rawUserId, "Mã người dùng");
  const coin = readAmount(body.coin, GIFT_LIMITS.coin, "Số GGCoin");
  const shards = readAmount(body.shards, GIFT_LIMITS.shards, "Số Mảnh Chìa Khóa");
  const chests = Object.fromEntries(
    CHEST_KINDS.map((kind) => [kind, readAmount(body.chests?.[kind], GIFT_LIMITS.chests, "Số rương")]).filter(
      ([, count]) => count
    )
  );
  const chestRows = Object.entries(chests).flatMap(([kind, count]) =>
    Array.from({ length: count }, () => ({ userId, kind, source: "admin" }))
  );
  if (!coin && !shards && !chestRows.length) throw new HttpError(400, "Hãy nhập ít nhất một món quà");
  const note = String(body.note || "").trim().slice(0, 500);

  const items = [
    coin && `${number(coin)} GGCoin`,
    shards && `${shards} Mảnh Chìa Khóa`,
    chestRows.length && `${chestRows.length} rương`,
  ].filter(Boolean);

  const user = await prisma.$transaction(async (tx) => {
    if (!(await tx.user.findUnique({ where: { id: userId }, select: { id: true } }))) {
      throw new HttpError(404, "Không tìm thấy người dùng");
    }
    const updated = await tx.user.update({
      where: { id: userId },
      data: { ggCoin: { increment: coin }, keyShards: { increment: shards } },
      select: { ggCoin: true, keyShards: true },
    });
    if (chestRows.length) await tx.userChest.createMany({ data: chestRows });
    await tx.adminGift.create({ data: { userId, adminId, coin, shards, chests, note } });
    await notify(
      tx,
      userId,
      "Bạn nhận được quà từ GGQuiz",
      `${items.join(", ")}${note ? `. ${note}` : ""}`,
      chestRows.length ? "/schedule" : "/shop"
    );
    return updated;
  });
  return { user };
}

module.exports = { listMine, create, list, review, gift };
