import api, { isTokenValid } from "./client";

export const getTopPlayers = () => api.get("/leaderboard/players").then((res) => res.data);
export const getPlayerWindow = (from, limit) =>
  api.get("/leaderboard/players/window", { params: { from, limit } }).then((res) => res.data);
export const searchPlayer = (username) =>
  api.get("/leaderboard/players/search", { params: { username } }).then((res) => res.data);
export const getPopularResources = () => api.get("/leaderboard/resources").then((res) => res.data);
export const searchAll = (q, signal) => api.get("/search", { params: { q }, signal }).then((res) => res.data);
export const setIdsByTerm = (q, signal) => api.get("/studysets/term-matches", { params: { q }, signal }).then((res) => res.data.ids);

/* Ghi nhận cho bảng xếp hạng: chạy nền, lỗi thì bỏ qua vì không ảnh hưởng thao tác của người dùng */
const QUIET = { skipAuthHandler: true };
const TRACKED_SHARES = new Set(["studyset", "folder", "exam", "textbook", "bookshelf"]);

export function trackShare(type, id) {
  if (!TRACKED_SHARES.has(type) || !isTokenValid()) return;
  api.post("/share/track", { type, id }, QUIET).catch(() => {});
}

const VIEW_PATHS = { textbook: "/curriculum/textbooks", bookshelf: "/curriculum/bookshelves", folder: "/folders" };

export function trackView(type, id) {
  if (!isTokenValid()) return;
  api.post(`${VIEW_PATHS[type]}/${id}/view`, {}, QUIET).catch(() => {});
}
