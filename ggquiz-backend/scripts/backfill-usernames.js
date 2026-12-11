// Thêm cột "username" cho bảng User và đặt giá trị cho mọi tài khoản cũ, TRƯỚC khi chạy
// `npx prisma db push` (db push không tự thêm được cột bắt buộc, duy nhất vào bảng đang có dữ liệu).
//
//   node scripts/backfill-usernames.js           chỉ xem trước, không ghi gì
//   node scripts/backfill-usernames.js --apply   ghi vào cơ sở dữ liệu
//
// Chạy lại nhiều lần được: tài khoản đã có username giữ nguyên.
require("dotenv").config();

const { PrismaClient } = require("@prisma/client");
const { usernameBase, firstFreeUsername } = require("../domain/usernameValidator");

// Đổi cấu trúc bảng cần kết nối trực tiếp, không qua pooler
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
const prisma = new PrismaClient({ datasourceUrl: url });
const apply = process.argv.includes("--apply");

async function readUsers(db) {
  const [{ exists }] = await db.$queryRaw`
    SELECT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'User' AND column_name = 'username'
    ) AS "exists"`;
  return exists
    ? db.$queryRaw`SELECT id, name, email, username FROM "User" ORDER BY id`
    : db.$queryRaw`SELECT id, name, email, NULL::text AS username FROM "User" ORDER BY id`;
}

/** Username cho những tài khoản chưa có; trùng thì thêm hậu tố 1, 2... theo thứ tự id. */
function plan(users) {
  const taken = new Set(users.map((user) => user.username).filter(Boolean));
  return users
    .filter((user) => !user.username)
    .map((user) => {
      const username = firstFreeUsername(usernameBase(user.name, user.email.split("@")[0]), taken);
      taken.add(username);
      return { id: user.id, name: user.name, username };
    });
}

async function main() {
  console.log(`Cơ sở dữ liệu: ${new URL(url).host}`);

  if (!apply) {
    const users = await readUsers(prisma);
    const changes = plan(users);
    console.log(`${users.length} tài khoản, ${changes.length} tài khoản cần đặt username:`);
    console.table(changes);
    console.log("Chưa ghi gì. Chạy lại với --apply để thực hiện.");
    return;
  }

  // Một transaction: lỗi giữa chừng thì cơ sở dữ liệu giữ nguyên như trước
  const count = await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "username" TEXT`;
      // Chặn đăng ký chen vào giữa lúc tính tên và lúc ghi
      await tx.$executeRaw`LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE`;
      const changes = plan(await readUsers(tx));
      if (changes.length) {
        const ids = changes.map((item) => item.id);
        const names = changes.map((item) => item.username);
        await tx.$executeRaw`
          UPDATE "User" AS u SET "username" = v.username
          FROM unnest(${ids}::int[], ${names}::text[]) AS v(id, username)
          WHERE u.id = v.id`;
      }
      // Đúng tên mà Prisma đặt cho @unique, nên db push sau đó không phải đổi gì
      await tx.$executeRaw`CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username")`;
      await tx.$executeRaw`ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL`;
      return changes.length;
    },
    { maxWait: 15000, timeout: 120000 }
  );
  console.log(`Đã đặt username cho ${count} tài khoản. Tiếp theo: npx prisma db push`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
