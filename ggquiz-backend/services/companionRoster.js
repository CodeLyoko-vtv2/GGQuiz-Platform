// Danh sách trợ thủ của một người dùng: phần dùng chung cho cửa hàng, hạn mức AI và phòng hội thoại.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const rules = require("../domain/companions");

/** Ai cũng có Huyết Dơi khi chưa sở hữu trợ thủ nào; luôn có đúng một trợ thủ làm chủ chiến. */
async function ensureCompanions(userId) {
  const list = () => prisma.userCompanion.findMany({ where: { userId }, orderBy: { id: "asc" } });
  let owned = await list();
  if (!owned.length) {
    // Cửa hàng và bảng trợ thủ tải cùng lúc: khóa dòng người dùng để chỉ tạo một trợ thủ khởi đầu
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
      if (await tx.userCompanion.count({ where: { userId } })) return;
      await tx.userCompanion.create({ data: { userId, species: rules.STARTER_SPECIES, isActive: true } });
    });
    owned = await list();
  }
  if (!owned.some((item) => item.isActive)) {
    await prisma.userCompanion.update({ where: { id: owned[0].id }, data: { isActive: true } });
    owned = await list();
  }
  return owned;
}

/** Trợ thủ đang làm chủ chiến (để dựng lời dặn cho AI). */
async function activeCompanion(userId) {
  const owned = await ensureCompanions(userId);
  return owned.find((item) => item.isActive);
}

async function requireOwn(userId, rawId) {
  const companion = await prisma.userCompanion.findFirst({
    where: { id: parseId(rawId, "Mã trợ thủ"), userId },
  });
  if (!companion) throw new HttpError(404, "Không tìm thấy trợ thủ này");
  return companion;
}

module.exports = { ensureCompanions, activeCompanion, requireOwn };
