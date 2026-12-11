import { Bot, Layers3, Sparkles } from "lucide-react";

function HeroMockup() {
  return (
    <div className="relative mx-auto h-[420px] w-full max-w-[540px] overflow-visible sm:h-[480px]">
      <div className="gg-pulse-ring pointer-events-none absolute top-1/2 left-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 bg-[#8E97FD]/10 blur-3xl" />

      <div className="gg-cut gg-float-tilt absolute top-8 left-3 hidden w-44 border border-[#8E97FD]/25 bg-[#232329] p-4 sm:block">
        <p className="font-display text-[10px] font-bold tracking-[0.2em] text-[#8E97FD] uppercase">
          Từ mới
        </p>
        <p className="mt-2 font-display text-2xl font-bold text-white uppercase">Resilient</p>
        <p className="mt-1 text-xs text-[#A1A1AA]">Kiên cường, phục hồi nhanh</p>
      </div>

      <div className="gg-cut gg-float absolute inset-x-8 top-16 z-10 border border-[#8E97FD]/45 bg-[#232329] p-6 shadow-[0_0_40px_rgba(142,151,253,0.18)] sm:inset-x-16 sm:top-20">
        <div className="mb-5 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold tracking-[0.16em] text-[#8E97FD] uppercase">
            <Layers3 className="h-3.5 w-3.5" />
            Flashcard 3D
          </span>
          <span className="text-[11px] text-[#A1A1AA]">04 / 24</span>
        </div>
        <div className="border border-[#8E97FD]/20 bg-[#121216] px-5 py-10 text-center">
          <p className="font-display text-4xl font-bold tracking-wide text-white uppercase sm:text-5xl">
            Fluent
          </p>
          <p className="mt-3 text-sm text-[#A1A1AA]">Trôi chảy · thành thạo ngoại ngữ</p>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs text-[#A1A1AA]">
          <span>Spaced repetition</span>
          <span className="text-[#8E97FD]">Lật thẻ →</span>
        </div>
      </div>

      <div className="gg-cut gg-float-delayed absolute right-0 bottom-6 z-20 w-[78%] max-w-xs border border-[#8E97FD]/30 bg-[#1a1a20] p-3 sm:right-2">
        <div className="mb-2 flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center bg-[#8E97FD] text-[#121216]">
            <Bot className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-white">Trợ thủ</p>
            <p className="text-[10px] text-[#A1A1AA]">Tạo đề thi · Lớp 10</p>
          </div>
        </div>
        <p className="border border-[#8E97FD]/15 bg-[#121216] px-3 py-2 text-xs leading-relaxed text-[#E4E4E7]">
          “Mình đã soạn xong 20 câu trắc nghiệm Unit 3 kèm lời giải. Bạn xem trước nhé!”
        </p>
        <p className="mt-2 flex items-center gap-1 text-[10px] text-[#8E97FD]">
          <Sparkles className="h-3 w-3" />
          Xem trước · Lưu một chạm
        </p>
      </div>
    </div>
  );
}

export default HeroMockup;
