// Xét thành tựu cho mọi tài khoản dựa trên lịch sử đã có (không cần chạy nếu chấp nhận để mỗi người
// được xét khi họ dùng ứng dụng). Mặc định chỉ liệt kê; thêm --apply để ghi và cộng XP, GGCoin.
//   node scripts/backfill-achievements.js [--apply]
require("dotenv").config();
const prisma = require("../services/prisma");
const achievements = require("../services/achievementService");
const rules = require("../domain/achievements");

const apply = process.argv.includes("--apply");

async function preview(userId) {
  const [metrics, rows] = await Promise.all([
    achievements.metricsOf(userId),
    prisma.userAchievement.findMany({ where: { userId }, select: { key: true } }),
  ]);
  const have = new Set(rows.map((row) => row.key));
  return rules.reached(metrics).filter((item) => !have.has(item.key));
}

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, username: true }, orderBy: { id: "asc" } });
  let total = 0;
  for (const user of users) {
    let fresh;
    if (apply) {
      await achievements.backfillActivities(user.id);
      fresh = await preview(user.id);
      await achievements.sync(user.id);
    } else {
      fresh = await preview(user.id);
    }
    if (!fresh.length) continue;
    total += fresh.length;
    console.log(`@${user.username}: ${fresh.map((item) => item.key).join(", ")}`);
  }
  console.log(
    apply
      ? `Đã mở ${total} thành tựu cho ${users.length} tài khoản.`
      : `Sẽ mở ${total} thành tựu cho ${users.length} tài khoản. Chạy lại với --apply để ghi. ` +
          "(Chưa tính Cú Đêm / Bình Minh từ lịch sử cũ: nhật ký chỉ được dựng khi --apply.)"
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
