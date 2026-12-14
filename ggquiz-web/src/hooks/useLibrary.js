import { useCallback, useEffect, useState } from "react";
import { getLibrary } from "../api/curriculumApi";
import { featureErrorMessage } from "../api/featureError";
import { libraryShelves } from "../domain/bookshelf";

// Giữ bản đã tải để chuyển qua lại giữa lưới kệ và trong kệ không nháy màn hình chờ
let cache = null;

/** { shelves (null khi đang tải), error, retry, patchShelf, removeShelf } */
export default function useLibrary() {
  const [data, setData] = useState(cache);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getLibrary()
      .then((library) => {
        cache = library;
        if (!cancelled) setData(library);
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

  const change = useCallback((update) => {
    cache = cache && { ...cache, shelves: update(cache.shelves) };
    setData(cache);
  }, []);
  /** Ghi thay đổi từ menu "..." (lưu, đổi tên) vào bản đã tải. */
  const patchShelf = useCallback(
    (id, patch) =>
      change((shelves) => shelves.map((shelf) => (String(shelf.id) === String(id) ? { ...shelf, ...patch } : shelf))),
    [change]
  );
  // Sách của kệ vừa xóa trở thành "chưa xếp kệ" nên tải lại cả thư viện
  const removeShelf = useCallback(
    (id) => {
      change((shelves) => shelves.filter((shelf) => String(shelf.id) !== String(id)));
      setAttempt((value) => value + 1);
    },
    [change]
  );

  // Dựng lại mỗi lần vẽ để tên kệ ảo đổi theo ngôn ngữ; đã có dữ liệu cũ thì lỗi tải lại không che đi
  return { shelves: data ? libraryShelves(data) : null, error: data ? "" : error, retry, patchShelf, removeShelf };
}
