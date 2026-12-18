#!/usr/bin/env node
/**
 * Rà soát tài khoản dùng email ảo / chưa xác nhận OTP (luật ở domain/accountAudit.js).
 *
 *   node scripts/audit-accounts.js                         # chỉ đọc: in báo cáo, không đổi gì
 *   node scripts/audit-accounts.js --keep=a@x.com,b@y.com  # thêm email luôn giữ lại (ngoài ADMIN_EMAIL và mọi Quản trị viên)
 *   node scripts/audit-accounts.js --json=report.json      # ghi thêm báo cáo đầy đủ ra tệp
 *   node scripts/audit-accounts.js --apply --ids=12,15     # XÓA VĨNH VIỄN đúng các id này (phải nằm trong nhóm "delete")
 *
 * Xóa dùng prisma.user.delete: mọi bảng con nối tới User đều onDelete: Cascade (bộ thẻ, bí kíp, hành trang,
 * lượt thi, Siêu thú...). Id không còn thuộc nhóm "delete" lúc chạy (đã xác nhận, thành Quản trị viên...) bị bỏ qua.
 */
require("dotenv").config();
const fs = require("fs");
const prisma = require("../services/prisma");
const { REASON_LABELS, classifyAccount, parseEmailList, parseIdList } = require("../domain/accountAudit");

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, ...rest] = arg.replace(/^--/, "").split("=");
    return [key, rest.length ? rest.join("=") : true];
  })
);

const keepEmails = parseEmailList([process.env.ADMIN_EMAIL, args.keep].filter(Boolean).join(","));

async function loadAccounts() {
  const users = await prisma.user.findMany({
    orderBy: { id: "asc" },
    select: {
      id: true,
      email: true,
      displayName: true,
      username: true,
      role: true,
      status: true,
      isVerified: true,
      verificationToken: true,
      createdAt: true,
      xp: true,
      _count: { select: { studySets: true, exams: true, folders: true, liveAttempts: true } },
    },
  });
  const paid = await prisma.paymentOrder.groupBy({ by: ["userId"], where: { status: "paid" }, _count: { _all: true } });
  const paidBy = new Map(paid.map((row) => [row.userId, row._count._all]));
  const now = new Date();
  return users.map((user) => ({
    ...user,
    paidOrders: paidBy.get(user.id) || 0,
    ...classifyAccount({ ...user, paidOrders: paidBy.get(user.id) || 0 }, { keepEmails, now }),
  }));
}

const row = (user) => ({
  id: user.id,
  email: user.email,
  name: user.displayName,
  username: `@${user.username}`,
  verified: user.isVerified ? "có" : "không",
  created: user.createdAt.toISOString().slice(0, 10),
  xp: user.xp,
  content: `${user._count.studySets} bộ thẻ · ${user._count.exams} bí kíp · ${user._count.folders} hành trang · ${user._count.liveAttempts} lượt thi`,
  reasons: user.reasons.map((reason) => REASON_LABELS[reason] || reason).join("; "),
});

function printGroup(title, users) {
  console.log(`\n=== ${title}: ${users.length} tài khoản ===`);
  if (users.length) console.table(users.map(row));
}

async function report() {
  const accounts = await loadAccounts();
  const groups = {
    delete: accounts.filter((user) => user.verdict === "delete"),
    review: accounts.filter((user) => user.verdict === "review"),
    keep: accounts.filter((user) => user.verdict === "keep"),
  };
  console.log(`Tổng: ${accounts.length} tài khoản · giữ ${groups.keep.length} · cần xem lại ${groups.review.length} · đề xuất xóa ${groups.delete.length}`);
  console.log(`Luôn giữ: mọi Quản trị viên, tài khoản có giao dịch đã thanh toán và ${keepEmails.size ? [...keepEmails].join(", ") : "(chưa có email giữ lại)"}`);
  printGroup("ĐỀ XUẤT XÓA", groups.delete);
  printGroup("CẦN XEM LẠI (không tự xóa)", groups.review);
  console.log(`\n(Giữ lại ${groups.keep.length} tài khoản email thật đã xác nhận / Quản trị viên: không in chi tiết.)`);
  if (groups.delete.length) {
    console.log(`\nĐể xóa sau khi đã kiểm tra:\n  node scripts/audit-accounts.js --apply --ids=${groups.delete.map((user) => user.id).join(",")}`);
  }
  if (typeof args.json === "string") {
    fs.writeFileSync(args.json, JSON.stringify({ generatedAt: new Date().toISOString(), ...Object.fromEntries(Object.entries(groups).map(([key, list]) => [key, list.map(row)])) }, null, 2));
    console.log(`\nĐã ghi báo cáo: ${args.json}`);
  }
}

async function apply() {
  const ids = parseIdList(args.ids);
  if (!ids.length) throw new Error("Thiếu --ids=1,2,3: chỉ xóa đúng các tài khoản đã kiểm tra trong báo cáo.");
  const accounts = new Map((await loadAccounts()).map((user) => [user.id, user]));
  let deleted = 0;
  for (const id of ids) {
    const user = accounts.get(id);
    if (!user) {
      console.log(`#${id}: không tồn tại, bỏ qua`);
      continue;
    }
    if (user.verdict !== "delete") {
      console.log(`#${id} ${user.email}: không còn thuộc nhóm đề xuất xóa (${user.verdict}), bỏ qua`);
      continue;
    }
    try {
      await prisma.user.delete({ where: { id } });
      deleted += 1;
      console.log(`#${id} ${user.email}: đã xóa`);
    } catch (error) {
      console.error(`#${id} ${user.email}: không xóa được (${error.code || error.message})`);
    }
  }
  console.log(`\nĐã xóa ${deleted}/${ids.length} tài khoản.`);
}

(args.apply ? apply() : report())
  .catch((error) => {
    console.error(error.message || error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
