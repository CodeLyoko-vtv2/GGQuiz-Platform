// Tài khoản quản trị đầu tiên: được tạo ở lần đăng nhập đầu nếu chưa có ai là ADMIN
const bcrypt = require("bcryptjs");
const prisma = require("./prisma");
const { suggestUsername } = require("./userService");
const { STARTER_SPECIES } = require("../domain/companions");

async function ensureAdminUser() {
  const existing = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  if (existing) return existing;

  const email = process.env.ADMIN_EMAIL || "admin@ggquiz.local";
  const password = process.env.ADMIN_PASSWORD || "Admin@123";
  const hashed = await bcrypt.hash(password, 10);

  const byEmail = await prisma.user.findUnique({ where: { email } });
  if (byEmail) {
    return prisma.user.update({
      where: { id: byEmail.id },
      data: { role: "ADMIN", status: "active" },
    });
  }

  return prisma.user.create({
    data: {
      displayName: "Quản trị viên",
      username: await suggestUsername("Quản trị viên"),
      email,
      password: hashed,
      role: "ADMIN",
      status: "active",
      isVerified: true,
      companions: { create: { species: STARTER_SPECIES, isActive: true } },
    },
  });
}

module.exports = { ensureAdminUser };
