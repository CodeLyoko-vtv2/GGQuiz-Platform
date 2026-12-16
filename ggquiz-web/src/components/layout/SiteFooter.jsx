import { Link } from "react-router-dom";
import { Cookie } from "lucide-react";
import GGQuizLogo from "../brand/GGQuizLogo";
import { openConsentSettings } from "../../ads/adConsent";
import { FEATURES } from "../../domain/features";
import { isSignedIn } from "../landing/session";
import { legalLinks } from "../legal/legalContent";
import { t } from "../../i18n";

const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || "";
const REPO_URL = "https://github.com/CodeLyoko-vtv2/GGQuiz-Platform";

/** Trang cần đăng nhập: khách đi qua trang đăng nhập rồi quay lại đúng chỗ. */
const gated = (path, signedIn) => (signedIn ? path : `/login?next=${encodeURIComponent(path)}`);

function Column({ title, children }) {
  return (
    <div>
      <p className="font-display text-sm font-bold tracking-[0.16em] text-gg-text uppercase">{title}</p>
      <ul className="mt-4 space-y-2.5">{children}</ul>
    </div>
  );
}

function FooterLink({ to, children }) {
  return (
    <li>
      <Link to={to} className="text-sm text-gg-muted transition hover:text-gg-accent-text">
        {children}
      </Link>
    </li>
  );
}

/** Chân trang đầy đủ 4 cột: Landing, Đại sảnh, Trung tâm trợ giúp, trang pháp lý và trang 404. */
function SiteFooter({ className = "" }) {
  const signedIn = isSignedIn();
  const study = [FEATURES.home, FEATURES.decks, FEATURES.scrolls, FEATURES.library, FEATURES.inventory];

  return (
    <footer className={`gg-site-footer border-t border-gg-accent/20 bg-gg-surface px-5 pt-14 pb-8 sm:px-8 ${className}`}>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <GGQuizLogo />
            <span className="font-display text-lg font-bold tracking-[0.14em] text-gg-text uppercase">GGQuiz</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-gg-muted">
            {t("Học ngoại ngữ và luyện thi như một cuộc phiêu lưu: thẻ bài, bí kíp, hành trang và Siêu thú hộ mệnh AI.")}
          </p>
          <p className="mt-4 text-sm text-gg-muted">
            {t("Hỗ trợ:")}{" "}
            {SUPPORT_EMAIL ? (
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-gg-accent-text hover:underline">
                {SUPPORT_EMAIL}
              </a>
            ) : (
              <Link to="/help" className="font-semibold text-gg-accent-text hover:underline">
                {t("Trung tâm trợ giúp")}
              </Link>
            )}
          </p>
        </div>

        <Column title={t("Kho tàng học tập")}>
          {study.map((feature) => (
            <FooterLink key={feature.path} to={gated(feature.path, signedIn)}>
              {feature.label}
            </FooterLink>
          ))}
        </Column>

        <Column title={t("Bảo bối & Hỗ trợ")}>
          <FooterLink to="/help?section=companion">{FEATURES.assistant.label}</FooterLink>
          <FooterLink to={gated("/shop", signedIn)}>{t("Cửa hàng")}</FooterLink>
          <FooterLink to="/help">{t("Hướng dẫn sử dụng")}</FooterLink>
          <FooterLink to="/help#faq">{t("Câu hỏi thường gặp (FAQ)")}</FooterLink>
        </Column>

        <Column title={t("Pháp lý & Quyền riêng tư")}>
          {legalLinks().map((link) => (
            <FooterLink key={link.to} to={link.to}>
              {link.label}
            </FooterLink>
          ))}
          <li>
            <button
              type="button"
              onClick={openConsentSettings}
              className="inline-flex items-center gap-1.5 text-left text-sm text-gg-muted transition hover:text-gg-accent-text"
            >
              <Cookie className="h-3.5 w-3.5" aria-hidden="true" />
              {t("Thay đổi lựa chọn cookie")}
            </button>
          </li>
        </Column>
      </div>

      <div className="mx-auto mt-12 flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-gg-accent/15 pt-6 text-xs text-gg-muted sm:flex-row">
        <span>© 2026 GGQuiz Platform</span>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-gg-accent-text">
          GitHub
        </a>
      </div>
    </footer>
  );
}

export default SiteFooter;
