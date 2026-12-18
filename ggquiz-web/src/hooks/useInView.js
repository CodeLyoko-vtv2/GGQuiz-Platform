import { useEffect, useState } from "react";

/** [gắn vào ref, đã từng xuất hiện trên màn hình chưa]. Trình duyệt không hỗ trợ thì coi như đã thấy. */
export default function useInView() {
  const [element, setElement] = useState(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    if (!element || seen) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.15 }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, seen]);

  return [setElement, seen];
}
