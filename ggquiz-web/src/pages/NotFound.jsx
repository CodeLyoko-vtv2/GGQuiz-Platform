import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import PublicShell from "../components/layout/PublicShell";
import GGQuizLogo from "../components/brand/GGQuizLogo";
import { documentTitle } from "../domain/routeMeta";
import { t, useLocale } from "../i18n";

/** Đường dẫn không tồn tại: trang 404 theo phong cách đang chọn, kèm lối về. */
function NotFound() {
  const { pathname } = useLocation();
  const locale = useLocale();
  // RouteMeta không biết đường dẫn nào là 404, nên trang tự đặt tiêu đề thẻ
  useEffect(() => {
    document.title = documentTitle(`404 · ${t("Lạc vào vùng đất chưa khai phá")}`);
  }, [pathname, locale]);
  return (
    <PublicShell>
      <section className="gg-notfound mx-auto flex max-w-2xl flex-col items-center px-5 py-20 text-center sm:py-28">
        <GGQuizLogo className="h-16 w-16" />
        <p className="gg-notfound__code" aria-hidden="true">404</p>
        <h1 className="font-display text-3xl font-bold tracking-wide uppercase sm:text-4xl">{t("Lạc vào vùng đất chưa khai phá")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-gg-muted sm:text-base">
          {t("Không tìm thấy trang {path}. Có thể liên kết đã cũ hoặc gõ nhầm địa chỉ.", {
            path: <code key="path" className="font-mono text-gg-text">{pathname}</code>,
          })}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="gg-btn-primary px-6 py-3">
            {t("Về trang chủ")}
          </Link>
          <Link to="/help" className="gg-btn px-6 py-3">
            {t("Trung tâm trợ giúp")}
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}

export default NotFound;
