import { Link } from "react-router-dom";
import Reveal from "./Reveal";
import { t } from "../../i18n";

function FinalCtaSection() {
  return (
    <section id="cta" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <Reveal>
        <div className="gg-corners relative mx-auto max-w-4xl overflow-hidden border border-gg-accent/40 bg-gg-panel px-6 py-14 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,color-mix(in_srgb,var(--gg-accent)_22%,transparent)_0%,transparent_46%,transparent_100%),repeating-linear-gradient(-45deg,rgb(255_255_255/0.035)_0_2px,transparent_2px_11px)]" />
          <div className="relative">
            <h2 className="font-display text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl md:text-5xl">
              {t("Sẵn sàng thăng hạng trình độ ngoại ngữ của bạn?")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-gg-muted sm:text-base">
              {t("Tạo tài khoản miễn phí, mở thẻ bài đầu tiên và tạo bí kíp luyện tập chỉ trong vài phút.")}
            </p>
            <Link to="/register" className="gg-btn-primary mt-8 px-10 py-4 text-base">
              {t("Tham gia GGQuiz ngay hôm nay")}
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default FinalCtaSection;
