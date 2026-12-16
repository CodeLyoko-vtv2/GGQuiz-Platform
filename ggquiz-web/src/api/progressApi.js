// XP, GGCoin, hạng, thống kê và Siêu thú
import api from "./client";
import { reportStageEvidence } from "../utils/stageEvidence";

export const getProgress = (username) =>
  api.get(`/progress/u/${encodeURIComponent(username)}`, { skipAuthHandler: true }).then(({ data }) => data);
export const markRankSeen = () => api.post("/progress/rank-seen").then(({ data }) => data);

// Hai lệnh dưới cũng báo cho thanh chặng hành trang (nếu đang mở) để máy chủ xác thực chặng
export const completeStudySet = (setId, cardIds) =>
  api.post(`/studysets/${setId}/complete`, { cardIds }, { skipAuthHandler: true }).then(({ data }) => {
    reportStageEvidence({ kind: "set", refId: Number(setId) });
    return data;
  });
export const reportBookPages = (bookId, pages, numPages) =>
  api
    .post(`/curriculum/textbooks/${bookId}/progress`, { pages, numPages }, { skipAuthHandler: true })
    .then(({ data }) => {
      reportStageEvidence({ kind: "book", refId: Number(bookId) });
      return data;
    });

export const getCompanions = () => api.get("/companions").then(({ data }) => data);
export const buyCompanion = (species) => api.post("/companions/buy", { species }).then(({ data }) => data);
export const companionAction = (id, action, body) =>
  api.post(`/companions/${id}/${action}`, body).then(({ data }) => data);
/** Gattai: `slots` = { head, rightArm, leftArm, rightLeg, leftLeg } -> id Siêu thú. */
export const fuseCompanions = (slots) => api.post("/companions/fuse", { slots }).then(({ data }) => data);
/** Tách rời dạng hợp thể: các Siêu thú thành phần trở lại như trước. */
export const separateCompanion = (id) => api.post(`/companions/${id}/separate`).then(({ data }) => data);
