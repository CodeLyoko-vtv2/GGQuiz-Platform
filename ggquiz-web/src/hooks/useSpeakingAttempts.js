import { useCallback, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { t } from "../i18n";

function readUsed(storageKey) {
  if (!storageKey) return [];
  try {
    const list = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Quản lý lượt thu âm của các câu Nói trong một lượt thi: mỗi câu đúng một lượt.
 * storageKey = null chỉ giữ trong bộ nhớ (thi thử); thi thật truyền khóa để tải lại trang vẫn khóa.
 */
function useSpeakingAttempts(storageKey = null) {
  const usedRef = useRef(null);
  if (usedRef.current === null) usedRef.current = new Set(readUsed(storageKey));
  const [used, setUsed] = useState(() => new Set(readUsed(storageKey)));
  const [activeId, setActiveId] = useState(null);
  const stoppersRef = useRef(new Set());

  const commit = useCallback(() => {
    setUsed(new Set(usedRef.current));
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify([...usedRef.current]));
    } catch {
      toast.error(t("Trình duyệt không cho lưu trạng thái thu âm. Đừng tải lại trang khi đang thi."), {
        id: "speaking-storage",
      });
    }
  }, [storageKey]);

  const markUsed = useCallback(
    (ids) => {
      const before = usedRef.current.size;
      [].concat(ids).forEach((id) => usedRef.current.add(String(id)));
      if (usedRef.current.size !== before) commit();
    },
    [commit]
  );

  // Chỉ dùng khi ghi âm hỏng do kỹ thuật (không thu được dữ liệu nào)
  const release = useCallback(
    (id) => {
      if (usedRef.current.delete(String(id))) commit();
    },
    [commit]
  );

  const register = useCallback((stop) => {
    stoppersRef.current.add(stop);
    return () => stoppersRef.current.delete(stop);
  }, []);

  /** Dừng mọi bản đang ghi (nộp bài, hết giờ) và trả về [{ id, value }] vừa thu được. */
  const stopAll = useCallback(async () => {
    const results = await Promise.all([...stoppersRef.current].map((stop) => stop()));
    return results.filter(Boolean);
  }, []);

  return useMemo(
    () => ({ used, activeId, setActiveId, markUsed, release, register, stopAll }),
    [used, activeId, markUsed, release, register, stopAll]
  );
}

export default useSpeakingAttempts;
