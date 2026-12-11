import { useEffect, useRef } from "react";

const BARS = 32;

/** Sóng âm cuộn theo âm lượng micro; chạy hiệu ứng mặc định khi không đo được. */
function VoiceWave({ getLevel }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const bars = Array.from(containerRef.current.children);
    const levels = bars.map(() => 0);
    let tick = 0;
    // Đổi chiều cao trực tiếp trên DOM để không vẽ lại cả khung chat nhiều lần mỗi giây
    const timer = setInterval(() => {
      tick += 1;
      levels.shift();
      levels.push(getLevel() ?? 0.25 + 0.25 * Math.sin(tick / 1.7));
      bars.forEach((bar, index) => {
        bar.style.height = `${3 + Math.round(levels[index] * 19)}px`;
      });
    }, 80);
    return () => clearInterval(timer);
  }, [getLevel]);

  return (
    <div
      ref={containerRef}
      className="ai-voice-wave flex h-6 min-w-0 flex-1 items-center justify-end gap-0.5 overflow-hidden"
      aria-hidden="true"
    >
      {Array.from({ length: BARS }, (_, index) => (
        <span key={index} className="h-[3px] w-0.5 shrink-0 bg-gg-accent" />
      ))}
    </div>
  );
}

export default VoiceWave;
