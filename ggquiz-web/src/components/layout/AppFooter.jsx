// Chân trang trong khung ứng dụng: Đại sảnh dùng chân trang đầy đủ 4 cột (SiteFooter), các trang khác dùng
// dòng gọn với liên kết pháp lý và nút mở lại lựa chọn cookie (ads/AdConsentBanner.jsx).
import { Link, useLocation } from "react-router-dom";
import { Cookie } from "lucide-react";
import SiteFooter from "./SiteFooter";
import { legalLinks } from "../legal/legalContent";
import { openConsentSettings } from "../../ads/adConsent";
import { t } from "../../i18n";

function AppFooter() {
  const { pathname } = useLocation();
  // Chừa chỗ cho Siêu thú nổi ở góc dưới bên phải
  if (pathname === "/") return <SiteFooter className="gg-launcher-clear" />;

  return (
    <footer className="gg-app-footer">
      <span>© 2026 GGQuiz Platform</span>
      <Link to="/help" className="gg-app-footer__link">
        {t("Trung tâm trợ giúp")}
      </Link>
      {legalLinks().map((link) => (
        <Link key={link.to} to={link.to} className="gg-app-footer__link">
          {link.label}
        </Link>
      ))}
      <button type="button" onClick={openConsentSettings} className="gg-app-footer__link">
        <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
        {t("Thay đổi lựa chọn cookie")}
      </button>
    </footer>
  );
}

export default AppFooter;
