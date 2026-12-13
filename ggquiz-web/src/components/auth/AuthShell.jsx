import { Link } from "react-router-dom";
import { X } from "../icons";
import GGQuizLogo from "../brand/GGQuizLogo";
import HudDivider from "../common/HudDivider";
import useUiStyle from "../../hooks/useUiStyle";
import { t } from "../../i18n";

const HIGHLIGHTS = [
  { get title() { return t("Thẻ bài ma thuật 3D"); } },
  { get title() { return t("Sách điện tử tương tác"); } },
  { get title() { return t("Thần thú hộ mệnh GGQuiz"); } },
];

/** Nửa trái của màn hình tài khoản: luôn tối, như sảnh chờ trước trận. */
function AuthHero() {
  const { uiStyle } = useUiStyle();
  return (
    <aside data-style={uiStyle} data-theme="dark" className="gg-auth-hero dark hidden lg:flex">
      <span className="gg-auth-hero__mark" aria-hidden="true">GG</span>
      <Link to="/" className="relative flex items-center gap-3">
        <GGQuizLogo className="h-11 w-11" />
        <span className="font-display text-2xl font-bold tracking-[0.14em] uppercase">GGQuiz</span>
      </Link>
      <div className="relative">
        <p className="font-mono text-xs font-bold tracking-[0.2em] text-gg-accent uppercase">
          // {t("Nền tảng học ngoại ngữ đa tiện ích")}
        </p>
        <p className="mt-4 max-w-lg font-display text-5xl leading-[1.02] font-bold uppercase xl:text-6xl">
          {t("Mở khóa giới hạn {highlight} của bạn", {
            highlight: <span className="text-gg-accent">{t("ngoại ngữ")}</span>,
          })}
        </p>
        <HudDivider className="mt-8 max-w-sm" />
        <ul className="mt-6 space-y-3">
          {HIGHLIGHTS.map((item, index) => (
            <li key={item.title} className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-gg-accent">0{index + 1}</span>
              <span className="h-1.5 w-1.5 rotate-45 bg-gg-accent" aria-hidden="true" />
              <span className="font-display text-lg font-bold tracking-wide uppercase">{item.title}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="relative font-mono text-[11px] tracking-[0.2em] text-gg-muted">GGQUIZ // READY</p>
    </aside>
  );
}

/**
 * Khung chung của Đăng nhập, Đăng ký và Xác nhận email.
 * `code` là mã trang kiểu HUD; `title` rỗng khi trang tự dựng phần đầu.
 */
export default function AuthShell({ code, title, subtitle, children }) {
  return (
    <div className="gg-auth">
      <AuthHero />
      <main className="flex min-w-0 items-center justify-center px-4 py-10">
        <div className="gg-corners w-full max-w-md p-2.5">
          <div className="gg-card relative p-6 sm:p-8">
            <Link
              to="/"
              aria-label={t("Quay về Đại sảnh")}
              className="gg-cut-sm absolute top-4 right-4 flex h-9 w-9 items-center justify-center text-gg-muted transition hover:border hover:border-gg-accent hover:text-gg-text"
            >
              <X className="h-5 w-5" />
            </Link>

            <div className="mb-7 text-center">
              <GGQuizLogo className="mx-auto h-14 w-14" title="GGQuiz" />
              <p className="mt-3 font-mono text-[11px] font-bold tracking-[0.25em] text-gg-accent">GGQUIZ // {code}</p>
              {title ? (
                <h1 className="mt-1 font-display text-3xl font-bold tracking-wide text-gg-text uppercase">{title}</h1>
              ) : null}
              {subtitle ? <p className="mt-2 text-sm text-gg-muted">{subtitle}</p> : null}
              <HudDivider className="mx-auto mt-4 max-w-40" />
            </div>

            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
