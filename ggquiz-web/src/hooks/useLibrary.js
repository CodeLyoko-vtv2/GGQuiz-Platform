import { useCallback, useEffect, useState } from "react";
import { getLibrary } from "../api/curriculumApi";
import { featureErrorMessage } from "../api/featureError";
import { libraryShelves } from "../domain/bookshelf";

// Giữ bản đã tải để chuyển qua lại giữa lưới kệ và trong kệ không nháy màn hình chờ
let cache = null;

/** { shelves (null khi đang tải), error, retry } */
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

  // Dựng lại mỗi lần vẽ để tên kệ ảo đổi theo ngôn ngữ; đã có dữ liệu cũ thì lỗi tải lại không che đi
  return { shelves: data ? libraryShelves(data) : null, error: data ? "" : error, retry };
}
