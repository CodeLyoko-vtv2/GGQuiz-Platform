import { useEffect } from "react";

/**
 * Lớp phủ toàn màn hình của trò chơi: khóa trang phía sau, đưa con trỏ vào nút chính rồi trả lại
 * khi đóng, và co theo phần còn nhìn thấy khi bàn phím ảo che đáy màn hình.
 */
export default function useGameOverlay(rootRef, focusRef) {
  useEffect(() => {
    const root = document.getElementById("root");
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    if (root) root.inert = true;
    document.body.style.overflow = "hidden";
    focusRef?.current?.focus({ preventScroll: true });

    const viewport = window.visualViewport;
    const node = rootRef.current;
    const fit = () => {
      const zoomed = viewport.scale > 1.05;
      node.style.height = zoomed ? "" : `${viewport.height}px`;
      node.style.top = zoomed ? "" : `${viewport.offsetTop}px`;
    };
    if (viewport && node) {
      fit();
      viewport.addEventListener("resize", fit);
      viewport.addEventListener("scroll", fit);
    }
    return () => {
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      if (root) root.inert = false;
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [rootRef, focusRef]);
}
