// Dữ liệu cửa hàng / túi đồ / điểm danh dùng chung: cửa hàng, hộp mở khóa, Đồng hồ thời không và
// bảng Siêu thú cùng đọc một bản. Mỗi phản hồi mới cũng cập nhật số dư trên thanh đầu trang.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { getEconomy } from "../api/economyApi";
import { isTokenValid } from "../api/client";
import { featureErrorMessage } from "../api/featureError";
import { useUserSettings } from "../context/UserSettingsContext";

let snapshot = { userId: null, data: null };
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const publish = (next) => {
  snapshot = next;
  listeners.forEach((listener) => listener());
};

/** `active`: tải lại mỗi khi chuyển thành true. Trả về { data, error, reload, apply }. */
export default function useEconomy(active = true) {
  const { user, applyUser } = useUserSettings();
  const userId = isTokenValid() ? user?.id ?? null : null;
  const current = useSyncExternalStore(subscribe, () => snapshot);
  const [error, setError] = useState("");

  const apply = useCallback(
    (data) => {
      publish({ userId, data });
      applyUser({
        ggCoin: data.ggCoin,
        gameKeys: data.gameKeys,
        equippedCosmetics: data.cosmetics?.equipped,
        unlockedFeatures: data.unlockedFeatures,
        adFree: data.adFree,
      });
    },
    // applyUser đổi theo hồ sơ; ghi theo userId là đủ
    [userId]
  );

  const reload = useCallback(async () => {
    if (!userId) return null;
    try {
      const data = await getEconomy();
      setError("");
      apply(data);
      return data;
    } catch (failure) {
      setError(featureErrorMessage(failure));
      return null;
    }
  }, [userId, apply]);

  useEffect(() => {
    if (active) reload();
  }, [active, reload]);

  // Không đưa dữ liệu của tài khoản trước cho người vừa đăng nhập
  return { data: current.userId === userId ? current.data : null, error, reload, apply };
}
