// Chân trang mỏng của khung ứng dụng: bản quyền và nút mở lại lựa chọn cookie (ads/AdConsentBanner.jsx).
import { Cookie } from "lucide-react";
import { openConsentSettings } from "../../ads/adConsent";
import { t } from "../../i18n";

function AppFooter() {
  return (
    <footer className="gg-app-footer">
      <span>© 2026 GGQuiz Platform</span>
      <button type="button" onClick={openConsentSettings} className="gg-app-footer__link">
        <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
        {t("Thay đổi lựa chọn cookie")}
      </button>
    </footer>
  );
}

export default AppFooter;
