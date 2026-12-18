import { Quote } from "lucide-react";
import HudDivider from "../common/HudDivider";
import Reveal from "./Reveal";
import { t } from "../../i18n";

/**
 * Ba góc nhìn người học tiêu biểu. Đây là kịch bản sử dụng minh họa, không phải đánh giá của người thật:
 * khi có phản hồi thật (được người học đồng ý công bố) thì thay vào đây và bỏ dòng ghi chú.
 */
const PERSONAS = [
  {
    id: "school",
    initials: "HS",
    get role() { return t("Học sinh ôn thi THCS / THPT"); },
    get quote() { return t("Mỗi tối mình xòe một bộ thẻ từ vựng và làm một bí kíp 30 câu. Thấy rank nhích lên từng ngày nên không bỏ buổi nào."); },
    get focus() { return t("Thẻ bài ma thuật · Bí kíp · Điểm danh"); },
  },
  {
    id: "it",
    initials: "IT",
    get role() { return t("Sinh viên ngành Công nghệ Thông tin"); },
    get quote() { return t("Thánh Giáp Trùng giải thích thuật ngữ IT bằng tiếng Anh lẫn tiếng Việt, còn luyện hội thoại giúp mình tập trả lời phỏng vấn."); },
    get focus() { return t("Siêu thú hộ mệnh · Luyện hội thoại"); },
  },
  {
    id: "cert",
    initials: "CC",
    get role() { return t("Người luyện thi chứng chỉ ngoại ngữ"); },
    get quote() { return t("Dán cả đề thi dài vào, Siêu thú tách thành bí kíp đủ câu. Hành trang khóa từng chặng nên mình học đúng thứ tự, không nhảy cóc."); },
    get focus() { return t("Bí kíp luyện rồng · Hành trang thám hiểm"); },
  },
];

function TestimonialsSection() {
  return (
    <section id="testimonials" className="scroll-mt-24 border-y border-gg-accent/15 bg-gg-panel/60 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-gg-accent-text uppercase">{t("Góc nhìn người học")}</p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-gg-text uppercase sm:text-4xl">
            {t("Mỗi người một cách chinh phục")}
          </h2>
          <HudDivider className="mx-auto mt-6 max-w-xs" />
        </Reveal>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PERSONAS.map((persona, index) => (
            <Reveal key={persona.id} delay={index * 0.08} className="h-full">
              <figure className="gg-card flex h-full flex-col p-6">
                <Quote className="h-7 w-7 text-gg-accent-text" aria-hidden="true" />
                <blockquote className="mt-3 flex-1 text-base leading-relaxed text-gg-text">{persona.quote}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span className="gg-cut-sm grid h-11 w-11 shrink-0 place-items-center bg-gg-accent font-display text-sm font-bold text-gg-on-accent">
                    {persona.initials}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-gg-text">{persona.role}</span>
                    <span className="block text-xs text-gg-muted">{persona.focus}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
        <p className="mt-6 text-center text-xs text-gg-muted">{t("Kịch bản sử dụng tiêu biểu, minh họa cách các nhóm người học dùng GGQuiz.")}</p>
      </div>
    </section>
  );
}

export default TestimonialsSection;
