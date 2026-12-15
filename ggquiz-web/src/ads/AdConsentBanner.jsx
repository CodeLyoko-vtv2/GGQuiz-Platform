import { useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";
import { readAdConsent, setAdConsent, subscribeAdConsent } from "./adConsent";
import { t } from "../i18n";

/**
 * Bước đồng ý cookie và quảng cáo, hiện một lần ở góc dưới bên trái (góc phải là trợ thủ linh thú).
 * Từ chối thì quảng cáo vẫn có nhưng không cá nhân hóa; người học không bị chặn lại.
 */
function AdConsentBanner() {
  const consent = useSyncExternalStore(subscribeAdConsent, readAdConsent);
  if (consent) return null;
  return (
    <section className="gg-consent gg-menu" role="region" aria-label={t("Cookie và quảng cáo")}>
      <p className="flex items-center gap-2 text-sm font-bold text-gg-text">
        <Cookie className="h-4 w-4 text-(--gg-accent-text)" aria-hidden="true" />
        {t("Cookie và quảng cáo")}
      </p>
      <p className="mt-1 text-xs text-gg-muted">
        {t("GGQuiz dùng cookie cần thiết để đăng nhập và ghi nhớ cài đặt. Với sự đồng ý của bạn, quảng cáo ngắn có thể được cá nhân hóa. Thành viên VIP không thấy quảng cáo.")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setAdConsent("all")} className="gg-btn-primary px-3 py-1.5 text-xs">
          {t("Đồng ý tất cả")}
        </button>
        <button type="button" onClick={() => setAdConsent("essential")} className="gg-btn px-3 py-1.5 text-xs">
          {t("Chỉ cookie cần thiết")}
        </button>
      </div>
    </section>
  );
}

export default AdConsentBanner;
