import { useCallback, useEffect, useState } from "react";
import { getSavedLibrary } from "../api/curriculumApi";
import { featureErrorMessage } from "../api/featureError";

/**
 * Kệ và sách đã lưu: { data (null khi đang tải), error, retry, patch(list, id, change), remove(list, id) }.
 * `list` là "shelves" hoặc "books". Mục bị bỏ lưu vẫn giữ trong dữ liệu (isSaved: false) để máy chủ
 * báo lỗi thì nó hiện lại đúng chỗ.
 */
export default function useSavedLibrary() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getSavedLibrary()
      .then((saved) => {
        if (!cancelled) setData(saved);
      })
      .catch((err) => {
        if (!cancelled) setError(featureErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setError("");
    setAttempt((value) => value + 1);
  }, []);

  const patch = useCallback((list, id, change) => {
    setData((current) => ({
      ...current,
      [list]: current[list].map((item) => (item.id === id ? { ...item, ...change } : item)),
    }));
  }, []);

  const remove = useCallback((list, id) => {
    setData((current) => ({ ...current, [list]: current[list].filter((item) => item.id !== id) }));
  }, []);

  return { data, error, retry, patch, remove };
}
