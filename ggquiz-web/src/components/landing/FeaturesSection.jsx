import { BookOpen, Bot, ClipboardList, Layers3 } from "lucide-react";
import Reveal from "./Reveal";

const FEATURES = [
  {
    title: "Flashcard 3D Thông minh",
    description:
      "Học từ vựng nhanh chóng với hiệu ứng lật thẻ vật lý và thuật toán lặp lại ngắt quãng (Spaced Repetition).",
    icon: Layers3,
  },
  {
    title: "Trợ thủ GGQuiz",
    description:
      "Tạo học phần, đề thi từ chủ đề hoặc tài liệu và hỏi đáp từ vựng, ngữ pháp ngay bên cạnh bài học.",
    icon: Bot,
  },
  {
    title: "Giáo trình tương tác",
    description:
      "Đọc sách PDF theo mục lục, bấm vào từng bài để nghe, xem bản dịch và đáp án kèm giải thích.",
    icon: BookOpen,
  },
  {
    title: "Hệ thống Kiểm tra",
    description:
      "Làm đề trực tuyến, mở phòng thi thật cho cả lớp và xem lại kết quả sau khi nộp bài.",
    icon: ClipboardList,
  },
];

function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="font-display text-xs font-bold tracking-[0.22em] text-[#8E97FD] uppercase">
            Core Features
          </p>
          <h2 className="font-display mt-3 text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl">
            Trải nghiệm học tập thế hệ mới
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            Một nền tảng ngoại ngữ đa tiện ích — Trợ thủ, flashcard và đề thi
            cùng vận hành trên cùng một hệ thống.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Reveal key={feature.title} delay={index * 0.08}>
                <article className="gg-cut group h-full border border-[#8E97FD]/20 bg-[#232329] p-6 transition duration-300 hover:-translate-y-1.5 hover:border-[#8E97FD]">
                  <div className="gg-cut-sm mb-5 grid h-12 w-12 place-items-center bg-[#8E97FD]/15 text-[#8E97FD] transition group-hover:bg-[#8E97FD] group-hover:text-[#121216]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold tracking-wide text-white uppercase">
                    {feature.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#A1A1AA]">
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
