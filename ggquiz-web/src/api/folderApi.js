import api from "./client";

/** Hành trang kèm lộ trình các chặng. */
export async function getBackpack(folderId) {
  const { data } = await api.get(`/folders/${folderId}`);
  return data.folder;
}

/** Trang bị một học liệu: { itemType, refId, gameId?, pageFrom?, pageTo? }. */
export async function equipItem(folderId, stage) {
  const { data } = await api.post(`/folders/${folderId}/items`, stage);
  return data.item;
}

export async function unequipItem(folderId, itemId) {
  await api.delete(`/folders/${folderId}/items/${itemId}`);
}

export async function reorderStages(folderId, itemIds) {
  await api.put(`/folders/${folderId}/items/order`, { itemIds });
}

export async function setStageDone(folderId, itemId, completed) {
  await api.put(`/folders/${folderId}/items/${itemId}/progress`, { completed });
}

/** Lưu hoặc bỏ lưu hành trang của người khác; trả về { isSaved, saveCount }. */
export async function toggleBackpackSave(folderId) {
  const { data } = await api.post(`/folders/${folderId}/save`);
  return data;
}

export async function listSavedBackpacks() {
  const { data } = await api.get("/folders/saved");
  return data.folders || [];
}

export async function listMyExams() {
  const { data } = await api.get("/folders/exams/me");
  return data.exams || [];
}

/** Hành trang người xem đã mở, mở gần nhất đứng trước. */
export async function listRecentBackpacks() {
  const { data } = await api.get("/folders/recent");
  return data.folders || [];
}
