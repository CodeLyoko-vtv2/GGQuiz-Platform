import { Link } from "react-router-dom";
import HudDivider from "../common/HudDivider";
import FaqList from "../help/FaqList";
import Reveal from "./Reveal";
import { t } from "../../i18n";

function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-3xl">
        <Reveal className="text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-gg-accent-text uppercase">{t("Hỏi đáp")}</p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-gg-text uppercase sm:text-4xl">
            {t("Câu hỏi thường gặp")}
          </h2>
          <HudDivider className="mx-auto mt-6 max-w-xs" />
        </Reveal>
        <Reveal className="mt-10">
          <FaqList />
        </Reveal>
        <p className="mt-6 text-center text-sm text-gg-muted">
          {t("Cần thêm trợ giúp? Xem {guide}.", {
            guide: (
              <Link key="guide" to="/help" className="font-semibold text-gg-accent-text hover:underline">
                {t("Hướng dẫn sử dụng")}
              </Link>
            ),
          })}
        </p>
      </div>
    </section>
  );
}

export default FaqSection;
