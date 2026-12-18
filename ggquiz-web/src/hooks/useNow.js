import { useEffect, useState } from "react";

/** Đồng hồ cho các bộ đếm ngược: `Date.now()`, cập nhật mỗi `intervalMs`; `active` = false thì đứng yên. */
export default function useNow(intervalMs = 1000, active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, active]);
  return now;
}
