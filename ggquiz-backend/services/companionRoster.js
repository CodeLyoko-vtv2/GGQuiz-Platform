// Danh sách Siêu thú của một người dùng: phần dùng chung cho cửa hàng, năng lượng AI và phòng hội thoại.
// Siêu thú đang nằm trong một dạng Gattai (fusedIntoId) không có mặt trong danh sách cho tới khi tách rời.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const rules = require("../domain/companions");

const FREE = { fusedIntoId: null };

/** Ai cũng có Huyết Dơi khi chưa sở hữu Siêu thú nào; luôn có đúng một Siêu thú làm chủ chiến. */
async function ensureCompanions(userId) {
  const list = () => prisma.userCompanion.findMany({ where: { userId, ...FREE }, orderBy: { id: "asc" } });
  let owned = await list();
  if (!owned.length) {
    // Cửa hàng và bảng Siêu thú tải cùng lúc: khóa dòng người dùng để chỉ tạo một Siêu thú khởi đầu
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      if (await tx.userCompanion.count({ where: { userId } })) return;
      await tx.userCompanion.create({ data: { userId, species: rules.STARTER_SPECIES, isActive: true } });
    });
    owned = await list();
  }
  if (owned.length && !owned.some((item) => item.isActive)) {
    await prisma.userCompanion.update({ where: { id: owned[0].id }, data: { isActive: true } });
    owned = await list();
  }
  return owned;
}

/** Siêu thú đang làm chủ chiến (để dựng lời dặn cho AI). */
async function activeCompanion(userId) {
  const owned = await ensureCompanions(userId);
  return owned.find((item) => item.isActive);
}

/** Siêu thú của người dùng và đang đứng riêng (không nằm trong một dạng hợp thể). */
async function requireOwn(userId, rawId) {
  const companion = await prisma.userCompanion.findFirst({
    where: { id: parseId(rawId, "Mã Siêu thú"), userId },
  });
  if (!companion) throw new HttpError(404, "Không tìm thấy Siêu thú này");
  if (companion.fusedIntoId) {
    throw new HttpError(409, "Siêu thú này đang nằm trong một dạng hợp thể. Hãy tách rời trước.");
  }
  return companion;
}

module.exports = { ensureCompanions, activeCompanion, requireOwn };
