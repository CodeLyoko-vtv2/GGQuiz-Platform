// Thứ hạng người học. Thứ tự do cơ sở dữ liệu quyết định (XP giảm dần, tên A→Z, id), nên bảng đầu,
// cửa sổ quanh một người, kết quả tìm kiếm và hồ sơ luôn khớp nhau mà không phải tải cả bảng.
const prisma = require("./prisma");
const { LEARNER_WHERE } = require("../domain/roles");
const { IDENTITY_SELECT } = require("./users");

// Tài khoản đang chờ xóa (7 ngày khôi phục) không có mặt trên bảng
const PLAYER_WHERE = { status: "active", verificationToken: null, deletionRequestedAt: null, ...LEARNER_WHERE };
const PLAYER_ORDER = [{ xp: "desc" }, { displayName: "asc" }, { id: "asc" }];
const PLAYER_SELECT = { ...IDENTITY_SELECT, xp: true };

const totalPlayers = () => prisma.user.count({ where: PLAYER_WHERE });

/** Người đứng từ hạng `from` (tính từ 1), tối đa `limit` người, kèm `position`. */
async function playersFrom(from, limit) {
  const rows = await prisma.user.findMany({
    where: PLAYER_WHERE,
    orderBy: PLAYER_ORDER,
    skip: from - 1,
    take: limit,
    select: PLAYER_SELECT,
  });
  return rows.map((user, index) => ({ ...user, position: from + index }));
}

/** Thứ hạng của một người đã có trong bảng: { id, xp, displayName }. */
async function positionOf({ id, xp, displayName }) {
  const [higher, tiesBefore] = await Promise.all([
    prisma.user.count({ where: { ...PLAYER_WHERE, xp: { gt: xp } } }),
    prisma.user.count({
      where: { ...PLAYER_WHERE, xp, OR: [{ displayName: { lt: displayName } }, { displayName, id: { lt: id } }] },
    }),
  ]);
  return higher + tiesBefore + 1;
}

/** Người chơi khớp điều kiện kèm thứ hạng; không có trong bảng (bị khóa, chưa xác nhận email) thì null. */
async function findPlayer(where) {
  const user = await prisma.user.findFirst({ where: { ...PLAYER_WHERE, ...where }, select: PLAYER_SELECT });
  return user ? { ...user, position: await positionOf(user) } : null;
}

module.exports = { totalPlayers, playersFrom, findPlayer };
