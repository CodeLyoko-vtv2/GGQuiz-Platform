import { Link } from "react-router-dom";
import Reveal from "./Reveal";
import { isSignedIn } from "./session";
import { t } from "../../i18n";

function FinalCtaSection() {
  const signedIn = isSignedIn();
  return (
    <section id="cta" className="scroll-mt-24 px-5 pt-4 pb-20 sm:px-8 sm:pb-24">
      <Reveal>
        <div className="gg-hero gg-ornate gg-corners relative mx-auto max-w-5xl overflow-hidden px-6 py-14 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--gg-accent)_22%,transparent)_0%,transparent_46%,transparent_100%),repeating-linear-gradient(-45deg,rgb(255_255_255/0.035)_0_2px,transparent_2px_11px)]" />
          <div className="relative">
            <p className="gg-hero__eyebrow font-display text-xs font-bold tracking-[0.22em] uppercase">GGQUIZ</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-wide uppercase sm:text-4xl md:text-5xl">
              {t("Sẵn sàng bắt đầu cuộc phiêu lưu?")}
            </h2>
            <p className="gg-hero__muted mx-auto mt-4 max-w-xl text-sm sm:text-base">
              {t("Tạo tài khoản miễn phí, nhận Huyết Dơi Hầu Cận làm Siêu thú đầu tiên và mở thẻ bài đầu tiên chỉ trong vài phút.")}
            </p>
            <Link to={signedIn ? "/" : "/register"} className="gg-btn-primary mt-8 px-10 py-4 text-base">
              {signedIn ? t("Vào khu vực học tập") : t("Tham gia GGQuiz miễn phí")}
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default FinalCtaSection;
