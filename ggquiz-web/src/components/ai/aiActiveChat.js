// Ghi nhớ cuộc trò chuyện đang mở của Siêu thú hộ mệnh, riêng cho từng tài khoản đăng nhập.
// Giá trị lưu: id của cuộc trò chuyện, hoặc chuỗi rỗng khi đang ở màn hình "Cuộc trò chuyện mới".

import { decodeJwtPayload, getStoredUser } from "../../api/client";

const KEY_PREFIX = "ggquiz_ai_active_chat_v1:";

export function currentAccountId() {
  const token = localStorage.getItem("token");
  const id = (token && decodeJwtPayload(token)?.userId) || getStoredUser()?.id;
  return id ? String(id) : "guest";
}

/**
 * Cuộc trò chuyện cần mở lại: đúng cuộc đang xem dở, hoặc null (màn hình chào mừng trống).
 * Chưa từng ghi nhớ, hay cuộc đã ghi nhớ không còn trong lịch sử, thì lấy cuộc gần nhất.
 */
export function restoreActiveChatId(accountId, chats) {
  let saved = null;
  try {
    saved = localStorage.getItem(KEY_PREFIX + accountId);
  } catch (error) {
    console.warn("Không đọc được cuộc trò chuyện đang mở:", error);
  }
  if (saved === "") return null;
  if (saved && chats.some((chat) => chat.id === saved)) return saved;
  return chats[0]?.id ?? null;
}

/** Trả về false nếu trình duyệt không cho ghi. */
export function saveActiveChatId(accountId, chatId) {
  try {
    localStorage.setItem(KEY_PREFIX + accountId, chatId ?? "");
    return true;
  } catch (error) {
    console.warn("Không ghi nhớ được cuộc trò chuyện đang mở:", error);
    return false;
  }
}
