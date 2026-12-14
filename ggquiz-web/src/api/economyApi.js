// Cửa hàng, điểm danh, túi đồ và nạp GGCoin (/api/economy).
import api from "./client";

const read = (request) => request.then(({ data }) => data);

export const getEconomy = () => read(api.get("/economy"));
export const buyItem = (body) => read(api.post("/economy/buy", body));
export const unlockFeature = (feature, method) => read(api.post("/economy/unlock", { feature, method }));
export const checkIn = () => read(api.post("/economy/check-in"));
export const openChest = (id) => read(api.post(`/economy/chests/${id}/open`));
export const hatchEgg = () => read(api.post("/economy/hatch"));
export const getTopUps = () => read(api.get("/economy/top-ups"));
export const createTopUp = (amount) => read(api.post("/economy/top-ups", { amount }));
