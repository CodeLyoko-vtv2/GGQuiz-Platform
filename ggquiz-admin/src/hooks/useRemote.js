import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "../api/client";

/**
 * Tải dữ liệu bằng `load` (nhớ bọc useCallback; null thì chưa tải). Đổi `load` là tải mục khác;
 * `reload()` tải lại mà vẫn giữ bản đang hiện, lỗi thì giữ nguyên dữ liệu cũ.
 */
export default function useRemote(load) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState({ source: null, data: null, error: "" });

  useEffect(() => {
    if (!load) return undefined;
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setState({ source: load, data, error: "" });
      })
      .catch((error) => {
        if (cancelled) return;
        setState((previous) => ({
          source: load,
          data: previous.source === load ? previous.data : null,
          error: getApiErrorMessage(error),
        }));
      });
    return () => {
      cancelled = true;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const setData = useCallback(
    (update) => setState((previous) => ({ ...previous, data: update(previous.data) })),
    []
  );

  const current = Boolean(load) && state.source === load;
  return {
    data: current ? state.data : null,
    error: current ? state.error : "",
    loading: Boolean(load) && !current,
    reload,
    setData,
  };
}
