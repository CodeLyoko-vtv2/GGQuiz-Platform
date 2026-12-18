import { useEffect, useState } from "react";

/** Số giây còn lại trước khi được bỏ qua; chỉ đếm lúc tab đang hiện. */
export default function useAdCountdown(seconds) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) setLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return left;
}
