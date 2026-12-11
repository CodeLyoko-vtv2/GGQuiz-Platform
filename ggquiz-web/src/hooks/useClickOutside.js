import { useEffect, useRef } from "react";

/**
 * Gọi `onOutside` khi người dùng bấm ra ngoài mọi phần tử trong `refs`, hoặc nhấn Escape.
 * `enabled = false` thì không lắng nghe (ví dụ khi hộp đang đóng).
 */
export default function useClickOutside(refs, onOutside, { enabled = true } = {}) {
  const latest = useRef({ refs, onOutside });

  useEffect(() => {
    latest.current = { refs, onOutside };
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const handlePointerDown = (event) => {
      const inside = [latest.current.refs]
        .flat()
        .some((ref) => ref.current?.contains(event.target));
      if (!inside) latest.current.onOutside(event);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") latest.current.onOutside(event);
    };
    // Bắt ở pha capture để vẫn chạy khi phần tử bên ngoài chặn sự kiện nổi bọt
    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled]);
}
