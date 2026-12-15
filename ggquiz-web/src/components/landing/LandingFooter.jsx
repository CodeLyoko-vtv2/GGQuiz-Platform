import { Link } from "react-router-dom";
import { openConsentSettings } from "../../ads/adConsent";
import GGQuizLogo from "../brand/GGQuizLogo";
import { t } from "../../i18n";

function FacebookIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v7h4v-7h3.2l.8-4H13V9c0-.6.4-1 1-1Z" />
    </svg>
  );
}

function GithubIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38v-1.49c-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.4 7.4 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function YoutubeIcon({ className = "" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M23 12.4s0-3.4-.4-4.9c-.2-.9-.9-1.6-1.8-1.8C18.9 5.3 12 5.3 12 5.3s-6.9 0-8.8.4c-.9.2-1.6.9-1.8 1.8C1 9 1 12.4 1 12.4s0 3.4.4 4.9c.2.9.9 1.6 1.8 1.8 1.9.4 8.8.4 8.8.4s6.9 0 8.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.5.4-4.9.4-4.9ZM9.8 15.6V9.2l5.8 3.2-5.8 3.2Z" />
    </svg>
  );
}

const PRODUCT = [
  { href: "#features", get label() { return t("Tính năng"); } },
  { href: "#features", get label() { return t("Thẻ bài ma thuật"); } },
  { href: "#features", label: "AI Chat" },
  { href: "#features", get label() { return t("Trắc nghiệm"); } },
];

const SUPPORT = [
  { href: "#how-it-works", get label() { return t("Hướng dẫn"); } },
  { href: "#cta", get label() { return t("Điều khoản"); } },
  { href: "#cta", get label() { return t("Bảo mật"); } },
];

const SOCIAL = [
  { href: "https://www.facebook.com", label: "Facebook", icon: FacebookIcon },
  { href: "https://github.com/CodeLyoko-vtv2/GGQuiz-Platform", label: "GitHub", icon: GithubIcon },
  { href: "https://www.youtube.com", label: "YouTube", icon: YoutubeIcon },
];

function LandingFooter() {
  return (
    <footer className="border-t border-gg-accent/20 bg-gg-bg px-5 pt-14 pb-8 sm:px-8">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <GGQuizLogo />
            <span className="font-display text-lg font-bold tracking-[0.14em] text-white uppercase">
              GGQuiz
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-gg-muted">
            {t("Nền tảng học tập ngoại ngữ đa tiện ích: thẻ bài ma thuật, bí kíp và Trợ thủ linh thú.")}
          </p>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.16em] text-white uppercase">
            {t("Sản phẩm")}
          </p>
          <ul className="mt-4 space-y-2.5">
            {PRODUCT.map((item) => (
              <li key={item.label}>
                <a href={item.href} className="text-sm text-gg-muted transition hover:text-white">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.16em] text-white uppercase">
            {t("Hỗ trợ")}
          </p>
          <ul className="mt-4 space-y-2.5">
            {SUPPORT.map((item) => (
              <li key={item.label}>
                <a href={item.href} className="text-sm text-gg-muted transition hover:text-white">
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <Link to="/login" className="text-sm text-gg-muted transition hover:text-white">
                {t("Đăng nhập")}
              </Link>
            </li>
            <li>
              <button type="button" onClick={openConsentSettings} className="text-left text-sm text-gg-muted transition hover:text-white">
                {t("Thay đổi lựa chọn cookie")}
              </button>
            </li>
          </ul>
        </div>

        <div>
          <p className="font-display text-sm font-bold tracking-[0.16em] text-white uppercase">
            {t("Kết nối")}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SOCIAL.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                  aria-label={item.label}
                  className="grid h-10 w-10 place-items-center border border-gg-accent/25 text-gg-muted transition hover:border-gg-accent hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-6xl border-t border-gg-accent/15 pt-6 text-center text-xs text-gg-muted sm:text-left">
        © 2026 GGQuiz Platform. All rights reserved.
      </div>
    </footer>
  );
}

export default LandingFooter;
