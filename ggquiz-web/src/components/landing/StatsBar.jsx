import { Languages } from "lucide-react";
import { Backpack, Bot, Decks } from "../icons";
import Reveal from "./Reveal";
import { t } from "../../i18n";

// Bốn trụ cột giá trị: tên ngắn ở trên, một dòng giải thích ở dưới
const PILLARS = [
  { icon: Languages, get title() { return t("Đa ngôn ngữ & Luyện thi toàn diện"); }, get note() { return t("1 thuật ngữ, tối đa 4 ngôn ngữ đích, 10 dạng câu hỏi"); } },
  { icon: Decks, get title() { return t("Thẻ bài 3D & Chiến cơ luyện nói"); }, get note() { return t("Xòe bài, quẹt phân loại, 4 trò chơi kỹ năng"); } },
  { icon: Bot, get title() { return t("Siêu thú hộ mệnh AI 24/7"); }, get note() { return t("Hỏi đáp, soạn đề, luyện hội thoại bằng giọng nói"); } },
  { icon: Backpack, get title() { return t("Hành trang thám hiểm & Đấu trường"); }, get note() { return t("Bản đồ chặng, bảng xếp hạng, rank và phần thưởng"); } },
];

function StatsBar() {
  return (
    <section aria-label={t("Giá trị cốt lõi")} className="border-y border-gg-accent/20 bg-gg-panel px-5 py-8 sm:px-8">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((pillar, index) => {
          const Icon = pillar.icon;
          return (
            <Reveal key={pillar.title} delay={index * 0.06} y={18}>
              <div className="flex items-start gap-3">
                <span className="gg-cut-sm grid h-11 w-11 shrink-0 place-items-center bg-gg-accent/15 text-gg-accent-text">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-base font-bold tracking-wide text-gg-text uppercase">{pillar.title}</span>
                  <span className="mt-1 block text-sm text-gg-muted">{pillar.note}</span>
                </span>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export default StatsBar;
