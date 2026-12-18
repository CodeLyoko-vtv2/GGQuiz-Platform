// Lịch sử trò chuyện với Siêu thú: giữ lại vài lượt gần nhất để Siêu thú nhớ mạch chuyện (như web).
export type Turn = { role: "user" | "assistant"; content: string };

export const KEEP_TURNS = 16;

/** Chỉ giữ các lượt hợp lệ (đúng vai, có chữ) và KEEP_TURNS lượt cuối. Dữ liệu hỏng trả về []. */
export function sanitizeHistory(raw: unknown): Turn[] {
  if (!Array.isArray(raw)) return [];
  const turns = raw.filter(
    (item): item is Turn => !!item && (item.role === "user" || item.role === "assistant") && typeof item.content === "string" && item.content.trim().length > 0,
  );
  return turns.slice(-KEEP_TURNS);
}

export const withTurn = (history: Turn[], user: string, assistant: string): Turn[] =>
  sanitizeHistory([...history, { role: "user", content: user }, { role: "assistant", content: assistant }]);

/** "Siêu thú đang ngủ, dậy sau 2 phút" từ wakeInMs của lỗi 429 COMPANION_SLEEP. */
export function wakeMinutes(wakeInMs: number): number {
  return Math.max(1, Math.ceil((Number(wakeInMs) || 0) / 60000));
}
