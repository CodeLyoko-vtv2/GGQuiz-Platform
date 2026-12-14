import api, { isTokenValid } from "./client";

export const getTopPlayers = () => api.get("/leaderboard/players").then((res) => res.data);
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

export function trackBookView(bookId) {
  if (!isTokenValid()) return;
  api.post(`/curriculum/textbooks/${bookId}/view`, {}, QUIET).catch(() => {});
}
