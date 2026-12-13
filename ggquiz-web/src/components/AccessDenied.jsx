import { Link, useLocation } from "react-router-dom";
import { Lock } from "lucide-react";
import { isTokenValid } from "../api/client";
import { t } from "../i18n";

/** Màn hình chặn khi mở đường link tới nội dung riêng tư của người khác. */
function AccessDenied({ message }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-16 text-gg-text sm:px-8">
      <div className="mx-auto flex max-w-lg flex-col items-center gg-empty px-6 py-14 text-center">
        <Lock className="h-10 w-10 text-gg-accent" />
        <h1 className="mt-3 text-lg font-bold">{t("Không có quyền truy cập")}</h1>
        <p className="mt-1 text-sm text-gg-muted">{message}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {/* Chủ nội dung mở link khi chưa đăng nhập cũng bị chặn, nên cho đường đăng nhập */}
          {!isTokenValid() ? (
            <Link
              to={`/login?next=${encodeURIComponent(pathname)}`}
              className="gg-btn px-5 py-2.5 text-sm"
            >
              {t("Đăng nhập")}
            </Link>
          ) : null}
          <Link to="/" className="gg-btn-primary px-5 py-2.5 text-sm">
            {t("Về Đại sảnh")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default AccessDenied;
