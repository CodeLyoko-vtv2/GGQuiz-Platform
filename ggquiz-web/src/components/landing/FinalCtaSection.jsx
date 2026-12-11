import { Link } from "react-router-dom";
import Reveal from "./Reveal";

function FinalCtaSection() {
  return (
    <section id="cta" className="scroll-mt-24 px-5 py-20 sm:px-8 sm:py-24">
      <Reveal>
        <div className="gg-cut relative mx-auto max-w-4xl overflow-hidden border border-[#8E97FD]/40 bg-[#232329] px-6 py-14 text-center sm:px-12 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(142,151,253,0.22)_0%,transparent_46%,rgba(18,18,22,0.5)_100%)]" />
          <div className="relative">
            <h2 className="font-display text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl md:text-5xl">
              Sẵn sàng thăng hạng trình độ ngoại ngữ của bạn?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm text-[#A1A1AA] sm:text-base">
              Tạo tài khoản miễn phí, mở flashcard đầu tiên và tạo đề luyện tập chỉ
              trong vài phút.
            </p>
            <Link to="/register" className="gg-btn-primary mt-8 px-10 py-4 text-base">
              Tham gia GGQuiz ngay hôm nay
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export default FinalCtaSection;
