import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

/**
 * Vòng lặp khung hình của trò chơi. `onFrame(giây trôi qua)` chỉ chạy khi `running`.
 * Trả về hàm hẹn giờ `after(giây, việc)`: đồng hồ hẹn cũng đứng lại khi tạm dừng.
 */
export default function useGameLoop(onFrame, running) {
  const frameRef = useRef(onFrame);
  const timers = useRef([]);

  useLayoutEffect(() => {
    frameRef.current = onFrame;
  });

  useEffect(() => {
    if (!running) return undefined;
    let handle = 0;
    let previous = null;
    const tick = (now) => {
      // Chặn bước nhảy lớn khi máy bị khựng
      const delta = previous === null ? 0 : Math.min(0.1, (now - previous) / 1000);
      previous = now;
      const due = [];
      timers.current = timers.current.filter((timer) => {
        timer.left -= delta;
        if (timer.left > 0) return true;
        due.push(timer);
        return false;
      });
      due.forEach((timer) => timer.run());
      frameRef.current(delta);
      handle = requestAnimationFrame(tick);
    };
    handle = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(handle);
  }, [running]);

  return useCallback((seconds, run) => {
    timers.current.push({ left: seconds, run });
  }, []);
}
