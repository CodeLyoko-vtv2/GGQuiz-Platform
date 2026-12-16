import { Link } from "react-router-dom";
import GGQuizLogo from "../brand/GGQuizLogo";
import QuickControls from "../common/QuickControls";
import ScrollToTop from "../common/ScrollToTop";
import SiteFooter from "./SiteFooter";
import { isSignedIn } from "../landing/session";
import { t } from "../../i18n";

/**
 * Khung của các trang công khai không cần thanh bên (Trung tâm trợ giúp, trang pháp lý, 404):
 * đầu trang có logo, cụm nút nhanh và nút vào học / đăng nhập; chân trang đầy đủ.
 */
function PublicShell({ children }) {
  const signedIn = isSignedIn();
  return (
    <div className="flex min-h-screen flex-col bg-gg-bg text-gg-text">
      <header className="sticky top-0 z-40 border-b border-gg-accent/20 bg-gg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="GGQuiz">
            <GGQuizLogo />
            <span className="font-display text-lg font-bold tracking-[0.14em] uppercase max-sm:hidden">GGQuiz</span>
          </Link>
          <div className="flex items-center gap-2">
            <QuickControls />
            {signedIn ? (
              <Link to="/" className="gg-btn-primary px-4 py-2 text-sm max-sm:hidden">
                {t("Vào khu vực học tập")}
              </Link>
            ) : (
              <Link to="/login" className="gg-btn px-4 py-2 text-sm max-sm:hidden">
                {t("Đăng nhập")}
              </Link>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <ScrollToTop />
    </div>
  );
}

export default PublicShell;
