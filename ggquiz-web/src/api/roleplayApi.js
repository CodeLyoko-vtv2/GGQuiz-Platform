// Luyện hội thoại với Siêu thú
import api from "./client";
import { AI_TIMEOUT_MS } from "../domain/roleplay";

const data = (request) => request.then((response) => response.data);
const slow = { timeout: AI_TIMEOUT_MS };

export const getRoleplaySetup = (params) => data(api.get("/roleplay/setup", { params }));
export const startRoleplay = (body) => data(api.post("/roleplay/sessions", body, slow));
export const sendRoleplayTurn = (id, body) => data(api.post(`/roleplay/sessions/${id}/turns`, body, slow));
export const askRoleplayTutor = (id, question) =>
  data(api.post(`/roleplay/sessions/${id}/questions`, { question }, slow));
export const finishRoleplay = (id) => data(api.post(`/roleplay/sessions/${id}/finish`));
export const saveRoleplayDeck = (id, body) => data(api.post(`/roleplay/sessions/${id}/deck`, body));
