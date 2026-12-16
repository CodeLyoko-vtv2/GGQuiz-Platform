import { Link, Navigate, useParams } from "react-router-dom";
import PublicShell from "../components/layout/PublicShell";
import { legalLinks } from "../components/legal/legalContent";
import { LEGAL_UPDATED, legalDoc } from "../components/legal/legalContent";
import { intlLocale, t } from "../i18n";

/** /legal/:doc: Điều khoản sử dụng, Chính sách bảo mật, Chính sách bảo vệ người học dưới 18 tuổi. */
function LegalPage() {
  const { doc } = useParams();
  const content = legalDoc(doc);
  if (!content) return <Navigate to="/legal/terms" replace />;
  const updated = new Date(`${LEGAL_UPDATED}T00:00:00Z`).toLocaleDateString(intlLocale(), { timeZone: "UTC", dateStyle: "long" });

  return (
    <PublicShell>
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label={t("Pháp lý & Quyền riêng tư")} className="flex flex-col gap-1.5 max-lg:flex-row max-lg:overflow-x-auto">
          {legalLinks().map((link) => (
            <Link
              key={link.to}
              to={link.to}
              aria-current={link.to.endsWith(`/${doc}`) ? "page" : undefined}
              data-active={link.to.endsWith(`/${doc}`) || undefined}
              className="gg-seg shrink-0 px-3 py-2 text-sm font-semibold"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <article className="min-w-0 max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-wide sm:text-4xl">{content.title}</h1>
          <p className="mt-2 text-xs text-gg-muted">{t("Cập nhật lần cuối: {date}", { date: updated })}</p>
          <p className="mt-6 text-base leading-relaxed text-gg-text">{content.intro}</p>
          {content.sections.map((part) => (
            <section key={part.heading} className="mt-8">
              <h2 className="font-display text-xl font-bold tracking-wide">{part.heading}</h2>
              {part.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-sm leading-relaxed text-gg-muted sm:text-base">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <p className="mt-10 border-t border-gg-border pt-6 text-sm text-gg-muted">
            {t("Có câu hỏi về chính sách? Liên hệ qua {help}.", {
              help: (
                <Link key="help" to="/help#contact" className="font-semibold text-gg-accent-text hover:underline">
                  {t("Trung tâm trợ giúp")}
                </Link>
              ),
            })}
          </p>
        </article>
      </div>
    </PublicShell>
  );
}

export default LegalPage;
