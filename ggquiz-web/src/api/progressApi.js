// XP, GGCoin, hạng, thống kê và trợ thủ
import api from "./client";

export const getProgress = (username) =>
  api.get(`/progress/u/${encodeURIComponent(username)}`, { skipAuthHandler: true }).then(({ data }) => data);
export const markRankSeen = () => api.post("/progress/rank-seen").then(({ data }) => data);

export const completeStudySet = (setId, cardIds) =>
  api.post(`/studysets/${setId}/complete`, { cardIds }, { skipAuthHandler: true }).then(({ data }) => data);
export const reportBookPages = (bookId, pages, numPages) =>
  api
    .post(`/curriculum/textbooks/${bookId}/progress`, { pages, numPages }, { skipAuthHandler: true })
    .then(({ data }) => data);

export const getCompanions = () => api.get("/companions").then(({ data }) => data);
export const buyCompanion = (species) => api.post("/companions/buy", { species }).then(({ data }) => data);
export const companionAction = (id, action, body) =>
  api.post(`/companions/${id}/${action}`, body).then(({ data }) => data);
export const fuseCompanions = (ids) => api.post("/companions/fuse", { ids }).then(({ data }) => data);
