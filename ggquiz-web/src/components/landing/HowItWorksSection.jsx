import { MessageSquareText, Repeat } from "lucide-react";
import { Library } from "../icons";
import HudDivider from "../common/HudDivider";
import Reveal from "./Reveal";
import { t } from "../../i18n";

const STEPS = [
  {
    step: "01",
    get title() { return t("Tạo bộ từ vựng"); },
    get description() { return t("Tạo bộ từ vựng cá nhân hoặc chọn sẵn từ kho bộ thẻ."); },
    icon: Library,
  },
  {
    step: "02",
    get title() { return t("Luyện tập mỗi ngày"); },
    get description() { return t("Luyện tập với xấp bài từ vựng và bí kíp trắc nghiệm có chấm điểm."); },
    icon: Repeat,
  },
  {
    step: "03",
    get title() { return t("Áp dụng thực tế"); },
    get description() { return t("Luyện bí kíp, vào phòng thi thật và xem lại lời giải để biết cần ôn thêm phần nào."); },
    icon: MessageSquareText,
  },
];

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-gg-accent uppercase">
            How it works
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl">
            {t("3 Bước để làm chủ ngoại ngữ")}
          </h2>
          <HudDivider className="mx-auto mt-6 max-w-xs" />
        </Reveal>

        <div className="relative mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="pointer-events-none absolute top-16 right-[12%] left-[12%] hidden h-px bg-gg-accent/30 lg:block" />

          {STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.step} delay={index * 0.12}>
                <article className="gg-corners h-full border border-gg-accent/20 bg-gg-panel p-7 text-center lg:text-left">
                  <div className="mx-auto mb-5 grid h-14 w-14 place-items-center border border-gg-accent bg-gg-bg text-gg-accent lg:mx-0">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="font-display text-sm font-bold tracking-[0.2em] text-gg-accent">
                    {t("BƯỚC {step}", { step: item.step })}
                  </p>
                  <h3 className="font-display mt-2 text-2xl font-bold tracking-wide text-white uppercase">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-gg-muted">
                    {item.description}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
