import { useEffect } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Flag, MessageSquarePlus } from "lucide-react";
import { Compass } from "../components/icons";
import PublicShell from "../components/layout/PublicShell";
import GuideBook from "../components/guide/GuideBook";
import FaqList from "../components/help/FaqList";
import HudDivider from "../components/common/HudDivider";
import { isSignedIn } from "../components/landing/session";
import { useUserSettings } from "../context/UserSettingsContext";
import { startTour } from "../components/tour/tourStore";
import { t } from "../i18n";

/** Trung tâm trợ giúp công khai (/help): hướng dẫn sử dụng, hỏi đáp và kênh liên hệ. `?section=` mở sẵn một mục. */
function HelpCenter() {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const { openModal } = useUserSettings();
  const signedIn = isSignedIn();

  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
  }, [hash]);

  return (
    <PublicShell>
      <section className="gg-hero gg-ornate px-5 py-12 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <p className="gg-hero__eyebrow font-display text-xs font-bold tracking-[0.22em] uppercase">GGQuiz</p>
          <h1 className="mt-2 font-display text-4xl font-bold tracking-wide uppercase sm:text-5xl">{t("Trung tâm trợ giúp")}</h1>
          <p className="gg-hero__muted mt-3 max-w-2xl text-sm sm:text-base">
            {t("Hướng dẫn sử dụng từng khu vực, câu hỏi thường gặp và cách liên hệ đội ngũ GGQuiz.")}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-5 py-12 sm:px-8">
        <section id="guide" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t("Hướng dẫn sử dụng")}</h2>
          <HudDivider className="mt-3 mb-6 max-w-xs" />
          <GuideBook key={params.get("section") || "start"} initial={params.get("section") || "start"} />
        </section>

        <section id="faq" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t("Câu hỏi thường gặp (FAQ)")}</h2>
          <HudDivider className="mt-3 mb-6 max-w-xs" />
          <div className="max-w-3xl">
            <FaqList />
          </div>
        </section>

        <section id="contact" className="scroll-mt-24">
          <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t("Liên hệ & báo cáo")}</h2>
          <HudDivider className="mt-3 mb-6 max-w-xs" />
          {signedIn ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <button type="button" onClick={() => openModal("help")} className="gg-card flex items-start gap-3 p-4 text-left">
                <Flag className="mt-0.5 h-5 w-5 shrink-0 text-gg-accent-text" />
                <span>
                  <span className="block text-sm font-bold">{t("Báo cáo vi phạm tiêu chuẩn cộng đồng")}</span>
                  <span className="mt-1 block text-xs text-gg-muted">{t("Tên, ảnh đại diện, học liệu hay hành vi không phù hợp.")}</span>
                </span>
              </button>
              <button type="button" onClick={() => openModal("help")} className="gg-card flex items-start gap-3 p-4 text-left">
                <MessageSquarePlus className="mt-0.5 h-5 w-5 shrink-0 text-gg-accent-text" />
                <span>
                  <span className="block text-sm font-bold">{t("Gửi phản hồi & Góp ý")}</span>
                  <span className="mt-1 block text-xs text-gg-muted">{t("Báo lỗi, đề xuất tính năng, ý tưởng mới.")}</span>
                </span>
              </button>
              <Link to="/" onClick={() => startTour("global")} className="gg-card flex items-start gap-3 p-4">
                <Compass className="mt-0.5 h-5 w-5 shrink-0 text-gg-accent-text" />
                <span>
                  <span className="block text-sm font-bold">{t("Xem lại hướng dẫn sử dụng trang web")}</span>
                  <span className="mt-1 block text-xs text-gg-muted">{t("Đi một vòng các khu vực chính, từng bước một.")}</span>
                </span>
              </Link>
            </div>
          ) : (
            <p className="text-sm text-gg-muted">
              {t("Báo cáo vi phạm và gửi góp ý cần đăng nhập để chúng tôi phản hồi được cho bạn. {login}", {
                login: (
                  <Link key="login" to="/login?next=%2Fhelp%23contact" className="font-semibold text-gg-accent-text hover:underline">
                    {t("Đăng nhập")}
                  </Link>
                ),
              })}
            </p>
          )}
        </section>
      </div>
    </PublicShell>
  );
}

export default HelpCenter;
