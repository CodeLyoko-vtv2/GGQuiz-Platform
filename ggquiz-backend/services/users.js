/** Danh tính công khai của một người dùng (không kèm email): tên, agent đang dùng và hạng. */
// equippedCosmetics: khung viền và hiệu ứng bục đang mặc (domain/cosmetics.js), để nơi hiện người dùng vẽ đúng
const IDENTITY_SELECT = {
  id: true,
  displayName: true,
  username: true,
  selectedAgent: true,
  rankTier: true,
  equippedCosmetics: true,
};

/**
 * Tìm tài khoản theo email: khớp chính xác trước (tài khoản cũ có thể không phải email chuẩn),
 * rồi mới bỏ qua chữ hoa/thường.
 */
async function findUserByEmail(prisma, email) {
  if (!email) return null;
  const exact = await prisma.user.findUnique({ where: { email } });
  if (exact) return exact;
  const lower = email.toLowerCase();
  const rows = await prisma.user.findMany({
    where: { email: { equals: email, mode: "insensitive" } },
    take: 10,
  });
  // ILIKE coi "_" và "%" là ký tự đại diện nên phải so lại
  return rows.find((row) => row.email.toLowerCase() === lower) || null;
}

module.exports = { IDENTITY_SELECT, findUserByEmail };
