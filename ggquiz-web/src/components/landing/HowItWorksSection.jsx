import { Library, MessageSquareText, Repeat } from "lucide-react";
import Reveal from "./Reveal";

const STEPS = [
  {
    step: "01",
    title: "Tạo bộ từ vựng",
    description: "Tạo bộ từ vựng cá nhân hoặc chọn sẵn từ thư viện học phần.",
    icon: Library,
  },
  {
    step: "02",
    title: "Luyện tập mỗi ngày",
    description: "Luyện tập với Flashcard lật 3D và đề trắc nghiệm có chấm điểm.",
    icon: Repeat,
  },
  {
    step: "03",
    title: "Áp dụng thực tế",
    description: "Làm đề, vào phòng thi thật và xem lại lời giải để biết cần ôn thêm phần nào.",
    icon: MessageSquareText,
  },
];

function HowItWorksSection() {
  return (
    <section id="how-it-works" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-[#8E97FD] uppercase">
            How it works
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl">
            3 Bước để làm chủ ngoại ngữ
          </h2>
        </Reveal>

        <div className="relative mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="pointer-events-none absolute top-16 right-[12%] left-[12%] hidden h-px bg-[#8E97FD]/30 lg:block" />

          {STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.step} delay={index * 0.12}>
                <article className="gg-cut relative border border-[#8E97FD]/20 bg-[#232329] p-7 text-center lg:text-left">
                  <div className="mx-auto mb-5 grid h-14 w-14 place-items-center border border-[#8E97FD] bg-[#121216] text-[#8E97FD] lg:mx-0">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="font-display text-sm font-bold tracking-[0.2em] text-[#8E97FD]">
                    BƯỚC {item.step}
                  </p>
                  <h3 className="font-display mt-2 text-2xl font-bold tracking-wide text-white uppercase">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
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
