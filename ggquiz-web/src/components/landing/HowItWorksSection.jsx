import { Crown } from "lucide-react";
import { Library, Sparkles } from "../icons";
import HudDivider from "../common/HudDivider";
import Reveal from "./Reveal";
import { t } from "../../i18n";

const STEPS = [
  {
    step: "01",
    get title() { return t("Chọn mục tiêu & Kho tàng tri thức"); },
    get description() { return t("Chọn ngôn ngữ, kỳ thi hay môn học, rồi lấy bộ thẻ, bí kíp và sách có sẵn hoặc nhờ Siêu thú soạn từ tài liệu của bạn."); },
    icon: Library,
  },
  {
    step: "02",
    get title() { return t("Luyện tập cùng Thẻ bài, Bí kíp & Siêu thú AI"); },
    get description() { return t("Xòe bài mỗi ngày, chơi trò chơi kỹ năng, thi thử có chấm điểm và hỏi Siêu thú bất cứ lúc nào bạn bí."); },
    icon: Sparkles,
  },
  {
    step: "03",
    get title() { return t("Chinh phục Hành trang, thăng Rank & Hợp thể Siêu thú"); },
    get description() { return t("Vượt từng chặng tới kho báu, tích XP leo từ Sắt lên Thách Đấu và ghép 5 Siêu thú thành Gattai."); },
    icon: Crown,
  },
];

function HowItWorksSection() {
  return (
    <section id="roadmap" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-gg-accent-text uppercase">{t("Lộ trình chinh phục")}</p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-gg-text uppercase sm:text-4xl">
            {t("3 bước từ người mới tới huyền thoại")}
          </h2>
          <HudDivider className="mx-auto mt-6 max-w-xs" />
        </Reveal>

        <div className="relative mt-10">
        <div className="pointer-events-none absolute top-16 right-[12%] left-[12%] hidden h-px bg-gg-accent/30 lg:block" aria-hidden="true" />
        <ol className="relative grid grid-cols-1 gap-6 lg:grid-cols-3">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <li key={item.step}>
                <Reveal delay={index * 0.12} className="h-full">
                  <article className="gg-corners h-full border border-gg-accent/20 bg-gg-panel p-7 text-center lg:text-left">
                    <div className="mx-auto mb-5 grid h-14 w-14 place-items-center border border-gg-accent bg-gg-bg text-gg-accent-text lg:mx-0">
                      <Icon className="h-6 w-6" />
                    </div>
                    <p className="font-display text-sm font-bold tracking-[0.2em] text-gg-accent-text">
                      {t("BƯỚC {step}", { step: item.step })}
                    </p>
                    <h3 className="font-display mt-2 text-2xl font-bold tracking-wide text-gg-text uppercase">{item.title}</h3>
                    <p className="mt-3 text-sm leading-relaxed text-gg-muted">{item.description}</p>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ol>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
