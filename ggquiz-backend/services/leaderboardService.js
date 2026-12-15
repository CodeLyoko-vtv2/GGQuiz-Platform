// Đại sảnh huyền thoại: bảng người học và các bảng học liệu được yêu thích.
const cards = require("./resourceCards");
const achievements = require("./achievementService");
const allTime = require("./playerRankService");
const weekly = require("./weeklyRankService");
const usernames = require("../domain/usernameValidator");
const stats = require("./resourceStatsService");
const { rankResources, rankTrending, TRENDING_DAYS } = require("../domain/popularity");
const { readPeriod } = require("../domain/leaderboard");

// "all": tổng XP; "week": XP từ đầu tuần (services/weeklyRankService.js). Cả hai có cùng giao diện.
const rankingOf = (period) => (readPeriod(period) === "week" ? weekly : allTime);

const PLAYER_LIMIT = 50;
// Số người lấy thêm ở mỗi phía của người được tìm
const SEARCH_RADIUS = 10;
const RESOURCE_LIMIT = 10;

/** Gắn thành tựu nổi bật cho các dòng của bảng. */
async function decorate(players) {
  const featured = await achievements.featuredFor(players.map((user) => user.id));
  return players.map((user) => ({ ...user, achievement: featured.get(user.id) || null }));
}

/** 50 người đứng đầu, tổng số người chơi và vị trí của người xem nếu ở ngoài bảng. */
async function players(viewerId, period) {
  const ranking = rankingOf(period);
  const [top, total] = await Promise.all([ranking.playersFrom(1, PLAYER_LIMIT), ranking.totalPlayers()]);
  const me =
    viewerId && !top.some((user) => user.id === viewerId) ? await ranking.findPlayer({ id: viewerId }) : null;
  const [decorated, mine] = await Promise.all([decorate(top), me ? decorate([me]) : []]);
  return { players: decorated, me: mine[0] || null, total };
}

/** Một đoạn của bảng cho danh sách cuộn ảo. */
async function playerWindow(query) {
  const ranking = rankingOf(query.period);
  const from = Math.max(1, Math.min(Math.trunc(Number(query.from)) || 1, 2147483647));
  const limit = Math.max(1, Math.min(Math.trunc(Number(query.limit)) || PLAYER_LIMIT, PLAYER_LIMIT));
  const [rows, total] = await Promise.all([ranking.playersFrom(from, limit), ranking.totalPlayers()]);
  return { players: await decorate(rows), total };
}

/** Tìm đúng một @username: thứ hạng và đoạn bảng quanh người đó. Không có thì { found: false }. */
async function searchPlayer(rawUsername, period) {
  const ranking = rankingOf(period);
  const username = usernames.normalizeUsername(String(rawUsername || "").trim().replace(/^@+/, ""));
  const player = username ? await ranking.findPlayer({ username }) : null;
  if (!player) return { found: false };
  const from = Math.max(1, player.position - SEARCH_RADIUS);
  const [rows, total] = await Promise.all([
    ranking.playersFrom(from, player.position + SEARCH_RADIUS - from + 1),
    ranking.totalPlayers(),
  ]);
  const [decorated, [found]] = await Promise.all([decorate(rows), decorate([player])]);
  return { found: true, player: found, players: decorated, total };
}

const BOARDS = {
  sets: ["studyset", cards.studySets],
  exams: ["exam", cards.exams],
  shelves: ["bookshelf", cards.bookshelves],
  books: ["textbook", cards.textbooks],
  backpacks: ["folder", cards.folders],
};

/**
 * Mỗi bảng tối đa 10 mục: [{ item, metrics }] theo đúng thứ hạng. `period` "7d" là bảng thịnh hành:
 * chỉ đếm hoạt động của 7 ngày gần nhất và bỏ những mục không có hoạt động nào.
 */
async function resources(viewerId, period) {
  const trending = period === "7d";
  const since = trending ? new Date(Date.now() - TRENDING_DAYS * 86400000) : null;
  const entries = await Promise.all(
    Object.entries(BOARDS).map(async ([board, [type, load]]) => {
      const ranked = trending
        ? rankTrending(type, await stats.candidates(type, since), RESOURCE_LIMIT)
        : rankResources(type, await stats.candidates(type), RESOURCE_LIMIT);
      const items = await load(ranked.map((row) => row.id), viewerId);
      const byId = new Map(items.map((item) => [item.id, item]));
      return [
        board,
        ranked
          .filter((row) => byId.has(row.id))
          .map((row) => ({ item: byId.get(row.id), metrics: row.metrics })),
      ];
    })
  );
  return Object.fromEntries(entries);
}

module.exports = { players, playerWindow, searchPlayer, resources };
