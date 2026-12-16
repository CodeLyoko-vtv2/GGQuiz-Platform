import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import GGQuizLogo from "../brand/GGQuizLogo";
import QuickControls from "../common/QuickControls";
import { isSignedIn } from "./session";
import { t } from "../../i18n";

// Mục cuộn tới trong trang (thuộc tính id của từng phần)
const LINKS = [
  { href: "#features", get label() { return t("Tính năng"); } },
  { href: "#companion", get label() { return t("Siêu thú hộ mệnh"); } },
  { href: "#roadmap", get label() { return t("Lộ trình chinh phục"); } },
  { href: "#faq", get label() { return t("Hỏi đáp"); } },
];

function AuthButtons({ signedIn, className = "" }) {
  if (signedIn) {
    return (
      <Link to="/" className={`gg-btn-primary px-4 py-2 text-sm ${className}`}>
        {t("Vào khu vực học tập")}
      </Link>
    );
  }
  return (
    <>
      <Link to="/login" className={`gg-btn px-4 py-2 text-sm ${className}`}>
        {t("Đăng nhập")}
      </Link>
      <Link to="/register" className={`gg-btn-primary px-4 py-2 text-sm ${className}`}>
        {t("Học miễn phí")}
      </Link>
    </>
  );
}

/** Thanh điều hướng dính đầu trang của Landing: logo, mục cuộn mượt, cụm nút nhanh và nút vào học. */
function LandingNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const signedIn = isSignedIn();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b bg-gg-bg/85 backdrop-blur-md transition-shadow ${
        scrolled ? "border-gg-accent/30 shadow-lg shadow-black/10" : "border-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
        <a href="#top" className="flex shrink-0 items-center gap-2.5" aria-label="GGQuiz">
          <GGQuizLogo />
          <span className="font-display text-lg font-bold tracking-[0.14em] text-gg-text uppercase">GGQuiz</span>
        </a>

        <nav className="hidden items-center gap-6 lg:flex" aria-label={t("Mục trên trang")}>
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="gg-landing-link font-display text-sm font-bold tracking-[0.1em] text-gg-muted uppercase transition hover:text-gg-text"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <QuickControls />
          <AuthButtons signedIn={signedIn} />
        </div>

        <button
          type="button"
          className="gg-tool grid h-10 w-10 place-items-center md:hidden"
          aria-label={open ? t("Đóng menu") : t("Mở menu")}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Màn hình vừa: mục cuộn nằm thành hàng thứ hai */}
      <nav className="hidden border-t border-gg-accent/15 md:flex lg:hidden" aria-label={t("Mục trên trang")}>
        <div className="mx-auto flex max-w-6xl gap-5 px-5 py-2 sm:px-8">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className="font-display text-xs font-bold tracking-[0.1em] text-gg-muted uppercase hover:text-gg-text">
              {link.label}
            </a>
          ))}
        </div>
      </nav>

      {open ? (
        <div className="border-t border-gg-accent/20 bg-gg-bg px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label={t("Mục trên trang")}>
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="font-display text-sm font-semibold tracking-wide text-gg-muted uppercase"
              >
                {link.label}
              </a>
            ))}
            <QuickControls className="mt-1" />
            <div className="mt-2 flex gap-2">
              <AuthButtons signedIn={signedIn} className="flex-1 py-2.5" />
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export default LandingNav;
