import api from "./client";

// Xét thành tựu chạy nền: hết phiên thì để thao tác của người dùng tự báo, không chuyển trang từ đây
const QUIET = { skipAuthHandler: true };

export const syncAchievements = () => api.post("/achievements/sync", {}, QUIET).then((res) => res.data);
export const markAchievementsSeen = (keys) => api.post("/achievements/seen", { keys }, QUIET);
export const getAchievements = (username) =>
  api.get(`/achievements/u/${encodeURIComponent(username)}`).then((res) => res.data);
export const getStudyCalendar = (username, month) =>
  api.get(`/achievements/u/${encodeURIComponent(username)}/calendar`, { params: { month } }).then((res) => res.data);
