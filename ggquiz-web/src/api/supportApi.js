import api, { getApiErrorMessage } from "./client";
import { t } from "../i18n";

function send(path, fields, files) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  files.forEach((file) => form.append("images", file, file.name || "evidence.png"));
  return api.post(path, form, { headers: { "Content-Type": "multipart/form-data" }, timeout: 2 * 60 * 1000 });
}

export const sendReport = ({ username, reason, detail }, files) =>
  send("/support/reports", { username, reason, detail }, files);

export const sendFeedback = ({ category, message }, files) =>
  send("/support/feedback", { category, message }, files);

export const suggestUsers = async (query) => (await api.get("/support/users", { params: { q: query } })).data.users || [];

export function supportErrorMessage(error) {
  // 404 không kèm thông điệp của API: máy chủ còn chạy mã cũ, chưa có đường dẫn này
  if (error.response?.status === 404 && !error.response.data?.message) {
    return t("Máy chủ đang chạy bản cũ nên chưa nhận được. Hãy khởi động lại backend rồi gửi lại.");
  }
  return getApiErrorMessage(error);
}
