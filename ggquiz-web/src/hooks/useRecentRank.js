import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getApiErrorMessage } from "../api/client";

/**
 * Thứ tự "mở gần đây" cho ô Sắp xếp: Map<id, vị trí>, mở gần nhất là 0; `null` khi chưa cần hoặc
 * đang tải. `load` trả về danh sách học liệu theo thứ tự mở và phải là hàm cố định (khai ngoài component).
 */
export default function useRecentRank(load, enabled) {
  const [rank, setRank] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    load()
      .then((items) => {
        if (!cancelled) setRank(new Map(items.map((item, index) => [item.id, index])));
      })
      .catch((error) => {
        if (cancelled) return;
        // Không tải được thì vẫn hiện danh sách (xếp theo mới nhất) và nói rõ lý do
        toast.error(getApiErrorMessage(error), { id: "recent-order" });
        setRank(new Map());
      });
    return () => {
      cancelled = true;
      setRank(null);
    };
  }, [load, enabled]);

  return enabled ? rank : null;
}
