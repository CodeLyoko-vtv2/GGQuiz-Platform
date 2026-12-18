// Siêu thú của người đang đăng nhập: danh sách, con đang làm chủ chiến và popup quản lý.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getCompanions } from "../api/progressApi";
import { isTokenValid } from "../api/client";
import { useUserSettings } from "./UserSettingsContext";

const CompanionContext = createContext(null);

export function CompanionProvider({ children }) {
  const { user } = useUserSettings();
  const userId = isTokenValid() ? user?.id : null;
  const [data, setData] = useState(null);
  const [hubOpen, setHubOpen] = useState(false);
  // Thẻ cần mở sẵn khi bảng Siêu thú hiện ra ("hatch" = Ấp Trứng)
  const [hubTab, setHubTab] = useState("");

  const reload = useCallback(async () => {
    if (!isTokenValid()) return null;
    try {
      const next = await getCompanions();
      setData(next);
      return next;
    } catch {
      // Máy chủ chưa sẵn sàng: giữ dữ liệu đang có, nút Siêu thú vẫn dùng hình mặc định
      return null;
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      setData(null);
      return;
    }
    reload();
  }, [userId, reload]);

  const openHub = useCallback((tab) => {
    // Gắn thẳng vào onClick thì tham số là sự kiện, không phải tên thẻ
    setHubTab(typeof tab === "string" ? tab : "");
    setHubOpen(true);
  }, []);
  const closeHub = useCallback(() => setHubOpen(false), []);

  const value = useMemo(
    () => ({
      data,
      setData,
      reload,
      active: data?.companions.find((item) => item.isActive) || null,
      hubOpen,
      hubTab,
      openHub,
      closeHub,
    }),
    [data, reload, hubOpen, hubTab, openHub, closeHub]
  );

  return <CompanionContext.Provider value={value}>{children}</CompanionContext.Provider>;
}

export function useCompanions() {
  const context = useContext(CompanionContext);
  if (!context) throw new Error("useCompanions must be used within CompanionProvider");
  return context;
}
