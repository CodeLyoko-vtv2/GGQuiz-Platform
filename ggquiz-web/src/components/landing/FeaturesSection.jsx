import { BookOpen, Bot, ScrollText, Decks } from "../icons";
import CardArt from "../common/CardArt";
import HudDivider from "../common/HudDivider";
import Reveal from "./Reveal";
import { t } from "../../i18n";

const FEATURES = [
  {
    get title() { return t("Thẻ bài ma thuật 3D"); },
    get description() {
      return t("Học từ vựng nhanh chóng với xấp bài xòe tay và thuật toán lặp lại ngắt quãng (Spaced Repetition).");
    },
    icon: Decks,
  },
  {
    get title() { return t("Thần thú hộ mệnh GGQuiz"); },
    get description() {
      return t("Tạo bộ thẻ, bí kíp từ chủ đề hoặc tài liệu và hỏi đáp từ vựng, ngữ pháp ngay bên cạnh bài học.");
    },
    icon: Bot,
  },
  {
    get title() { return t("Sách điện tử tương tác"); },
    get description() {
      return t("Đọc sách điện tử theo mục lục, bấm vào từng bài để nghe, xem bản dịch và đáp án kèm giải thích.");
    },
    icon: BookOpen,
  },
  {
    get title() { return t("Hệ thống Kiểm tra"); },
    get description() {
      return t("Luyện bí kíp trực tuyến, mở phòng thi thật cho cả lớp và xem lại kết quả sau khi nộp bài.");
    },
    icon: ScrollText,
  },
];

function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-gg-accent uppercase">
            Core Features
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl">
            {t("Trải nghiệm học tập thế hệ mới")}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gg-muted sm:text-base">
            {t("Một nền tảng ngoại ngữ đa tiện ích — Thần thú hộ mệnh, thẻ bài ma thuật và bí kíp cùng vận hành trên cùng một hệ thống.")}
          </p>
          <HudDivider className="mx-auto mt-6 max-w-xs" />
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Reveal key={feature.title} delay={index * 0.08}>
                <article className="gg-agent group h-full border border-gg-accent/20 bg-gg-panel p-5 transition duration-300 hover:-translate-y-1.5 hover:border-gg-accent">
                  <CardArt index={index} kind="GGQUIZ" icon={Icon} />
                  <div className="gg-agent-hide gg-cut-sm mb-5 grid h-12 w-12 place-items-center bg-gg-accent/15 text-gg-accent transition group-hover:bg-gg-accent group-hover:text-gg-on-accent">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold tracking-wide text-white uppercase">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-gg-muted">
                    {feature.description}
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

export default FeaturesSection;
