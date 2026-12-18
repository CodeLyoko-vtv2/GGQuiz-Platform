import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import AdFrame from "./AdFrame";
import { closeInterstitial, getInterstitial, subscribeInterstitial } from "./interstitial";
import { t } from "../i18n";

/** Chỗ vẽ quảng cáo chen giữa, gắn một lần cho cả ứng dụng (kể cả trang toàn màn hình). */
function AdHost() {
  const current = useSyncExternalStore(subscribeInterstitial, getInterstitial);
  const { pathname } = useLocation();

  // Rời trang (bấm liên kết VIP, nút Quay lại) thì bỏ việc đang chờ
  useEffect(() => {
    if (current && current.path !== pathname) closeInterstitial(false);
  }, [current, pathname]);

  // Phím mũi tên, phím cách... không được điều khiển trang nằm dưới
  useEffect(() => {
    if (!current) return undefined;
    const hold = (event) => {
      if (event.key === "Tab" || event.key === "Enter" || (event.key === " " && event.target.closest?.(".gg-ad"))) return;
      event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", hold, { capture: true });
    return () => window.removeEventListener("keydown", hold, { capture: true });
  }, [current]);

  if (!current) return null;
  return createPortal(
    <div className="gg-ad-overlay" role="dialog" aria-modal="true" aria-label={t("Quảng cáo")}>
      <AdFrame ad={current.ad} onSkip={() => closeInterstitial(true)} />
    </div>,
    document.body
  );
}

export default AdHost;
