import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../api/errors";

type State<T> = { data: T | null; loading: boolean; error: string; refreshing: boolean; reload: () => Promise<void>; refresh: () => Promise<void> };

/**
 * Tải dữ liệu một lần (và khi `deps` đổi), giữ ba trạng thái loading / error / data.
 * Kết quả của lần gọi cũ không ghi đè lần mới (đổi màn hình nhanh); `refresh` dùng cho kéo-để-tải-lại.
 */
export function useRemote<T>(load: () => Promise<T>, deps: unknown[]): State<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const ticket = useRef(0);
  const loader = useRef(load);
  useEffect(() => {
    loader.current = load;
  });

  const run = useCallback(async (silent: boolean) => {
    const mine = ++ticket.current;
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const result = await loader.current();
      if (mine === ticket.current) setData(result);
    } catch (err) {
      if (mine === ticket.current) setError(errorMessage(err));
    } finally {
      if (mine === ticket.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void run(false), deps);

  return { data, loading, error, refreshing, reload: () => run(false), refresh: () => run(true) };
}
