// Cửa hàng, điểm danh, túi đồ, ấp trứng, trang trí (/api/economy).
import api from "./client";

const read = (request) => request.then(({ data }) => data);

export const getEconomy = () => read(api.get("/economy"));
export const buyItem = (body) => read(api.post("/economy/buy", body));
export const unlockFeature = (feature) => read(api.post("/economy/unlock", { feature }));
export const equipCosmetic = (slot, id) => read(api.post("/economy/cosmetics/equip", { slot, id }));
export const checkIn = () => read(api.post("/economy/check-in"));
export const openChest = (id) => read(api.post(`/economy/chests/${id}/open`));
export const startIncubation = (incubatorId, tier) => read(api.post("/economy/incubations", { incubatorId, tier }));
export const careEgg = (id) => read(api.post(`/economy/incubations/${id}/care`));
export const hatchEgg = (id) => read(api.post(`/economy/incubations/${id}/hatch`));
export const discardEgg = (id) => read(api.post(`/economy/incubations/${id}/discard`));
/** Máy chủ xác nhận quyền chơi một trò bị khóa (403 nếu chưa mở). */
export const checkGameAccess = (feature) =>
  read(api.get(`/economy/games/${feature}/access`, { skipAuthHandler: true }));
/** Máy chủ quyết định có hiện quảng cáo ở vị trí này không (VIP thì không). */
export const getAdDecision = (placement) =>
  read(api.get("/economy/ads/decision", { params: { placement }, skipAuthHandler: true }));
