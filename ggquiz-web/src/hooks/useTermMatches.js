import { useEffect, useState } from "react";
import { setIdsByTerm } from "../api/discoveryApi";

const NONE = new Set();

/** Id các bộ thẻ có thuật ngữ / định nghĩa khớp `query` (máy chủ tìm, danh sách ngoài không kèm thẻ). */
export default function useTermMatches(query) {
  const [found, setFound] = useState({ query: "", ids: NONE });

  useEffect(() => {
    if (!query) return undefined;
    const controller = new AbortController();
    setIdsByTerm(query, controller.signal)
      .then((ids) => setFound({ query, ids: new Set(ids) }))
      // Lỗi thì vẫn lọc được theo tên, mô tả và tác giả
      .catch(() => {});
    return () => controller.abort();
  }, [query]);

  return { ids: found.query === query ? found.ids : NONE, pending: Boolean(query) && found.query !== query };
}
