import { useCallback, useEffect, useState } from "react";
import { getRecentLibrary, getSavedLibrary } from "../api/curriculumApi";
import { featureErrorMessage } from "../api/featureError";

/**
 * Kệ và sách của riêng người xem, `source` là "saved" (đã lưu) hoặc "recent" (mở gần đây):
 * { data (null khi đang tải), error, retry, patch(list, id, change), remove(list, id) }.
 * `list` là "shelves" hoặc "books". Mục bị bỏ lưu vẫn giữ trong dữ liệu (isSaved: false) để máy chủ
 * báo lỗi thì nó hiện lại đúng chỗ.
 */
const LOADERS = { saved: getSavedLibrary, recent: getRecentLibrary };

export default function usePersonalLibrary(source) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    LOADERS[source]()
      .then((library) => {
        if (!cancelled) setData(library);
      })
      .catch((err) => {
        if (!cancelled) setError(featureErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, source]);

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
