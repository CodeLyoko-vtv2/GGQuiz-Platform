// Trò chuyện nhanh ngay tại chỗ với Siêu thú (không mở trang chat riêng): giữ vài lượt gần nhất trong phiên
// làm việc để Siêu thú nhớ mạch chuyện, gửi qua POST /api/ai/chat như khung trò chuyện đầy đủ.
import { useCallback, useRef, useState } from "react";
import api, { getApiErrorMessage } from "../../../api/client";
import { cleanUtterance } from "../../../domain/naturalSpeech";

const STORAGE_KEY = "gg_companion_quick_chat";
const KEEP = 10;

function readHistory() {
  try {
    const list = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(list) ? list.slice(-KEEP) : [];
  } catch {
    return [];
  }
}
function writeHistory(list) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-KEEP)));
  } catch {
    // Chỉ mất trí nhớ ngắn hạn
  }
}

/** Trả về { sending, history, send(text) -> { reply } | { error, code, wakeInMs } , reset }. */
export default function useQuickChat() {
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState(readHistory);
  const busy = useRef(false);

  const send = useCallback(
    async (raw, { spoken = false } = {}) => {
      // Lời nói đời thường: bỏ tiếng đệm "ờ", "ừm", "uh"... trước khi gửi
      const text = spoken ? cleanUtterance(raw) : String(raw || "").trim();
      if (!text || busy.current) return null;
      busy.current = true;
      setSending(true);
      const before = readHistory();
      try {
        const { data } = await api.post(
          "/ai/chat",
          { message: text, history: before.map(({ role, content }) => ({ role, content })) },
          { timeout: 90000 }
        );
        const reply = String(data.reply || "").trim();
        const next = [...before, { role: "user", content: text }, { role: "assistant", content: reply }];
        writeHistory(next);
        setHistory(next.slice(-KEEP));
        return { reply, text };
      } catch (error) {
        return {
          error: getApiErrorMessage(error),
          code: error.response?.data?.code || "",
          wakeInMs: error.response?.data?.wakeInMs || 0,
          text,
        };
      } finally {
        busy.current = false;
        setSending(false);
      }
    },
    []
  );

  const reset = useCallback(() => {
    writeHistory([]);
    setHistory([]);
  }, []);

  return { sending, history, send, reset };
}
