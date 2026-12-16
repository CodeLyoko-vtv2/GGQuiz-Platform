// Bảng xếp hạng tuần: XP kiếm được từ 0 giờ thứ Hai (giờ Việt Nam). Cả bảng được dựng một lần rồi giữ
// trong bộ nhớ một lúc ngắn, vì cửa sổ cuộn, tìm kiếm và dòng "của bạn" đều đọc cùng một thứ tự.
const prisma = require("./prisma");
const { LEARNER_WHERE } = require("../domain/roles");
const { IDENTITY_SELECT } = require("./users");
const { rankWeekly, weekStart } = require("../domain/leaderboard");

const CACHE_MS = 30 * 1000;
// Tài khoản đang chờ xóa (7 ngày khôi phục) không có mặt trên bảng
const PLAYER_WHERE = { status: "active", verificationToken: null, deletionRequestedAt: null, ...LEARNER_WHERE };

let cache = { at: 0, since: 0, rows: null, pending: null };

async function build() {
  const since = weekStart();
  const sums = await prisma.xpEvent.groupBy({
    by: ["userId"],
    where: { createdAt: { gte: since }, xp: { gt: 0 } },
    _sum: { xp: true },
  });
  const weekly = new Map(sums.map((row) => [row.userId, row._sum.xp || 0]));
  const users = weekly.size
    ? await prisma.user.findMany({
        where: { ...PLAYER_WHERE, id: { in: [...weekly.keys()] } },
        select: { ...IDENTITY_SELECT, xp: true },
      })
    : [];
  return { since: since.getTime(), rows: rankWeekly(users.map((user) => ({ ...user, weeklyXp: weekly.get(user.id) }))) };
}

/** Cả bảng tuần đã xếp: [{ ...danh tính, xp, weeklyXp, position }]. */
async function board() {
  const fresh = Date.now() - cache.at < CACHE_MS && cache.since === weekStart().getTime();
  if (fresh && cache.rows) return cache.rows;
  cache.pending ??= build()
    .then(({ since, rows }) => {
      cache = { at: Date.now(), since, rows, pending: null };
      return rows;
    })
    .catch((error) => {
      cache.pending = null;
      throw error;
    });
  return cache.pending;
}

const totalPlayers = async () => (await board()).length;

async function playersFrom(from, limit) {
  return (await board()).slice(from - 1, from - 1 + limit);
}

/** `where`: { id } hoặc { username }. Chưa có XP tuần này thì null. */
async function findPlayer(where) {
  const rows = await board();
  return rows.find((row) => (where.id ? row.id === where.id : row.username === where.username)) || null;
}

module.exports = { totalPlayers, playersFrom, findPlayer, weekStart };
