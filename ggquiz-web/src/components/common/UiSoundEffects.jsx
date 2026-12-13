import { useEffect } from "react";
import { playUiSound } from "../../utils/uiSound";

// Các thao tác chính có tiếng; thêm data-sfx để gắn cho thành phần khác.
// data-sfx="hover": chỉ kêu khi rê chuột (thành phần tự phát tiếng riêng lúc bấm).
const TARGETS = "[data-sfx], .gg-btn, .gg-btn-primary";
const isOff = (element) => element.disabled || element.getAttribute("aria-disabled") === "true";

/** Gắn một lần cho cả ứng dụng: tiếng rê chuột và bấm, nhờ ủy quyền sự kiện. */
export default function UiSoundEffects() {
  useEffect(() => {
    const onOver = (event) => {
      if (event.pointerType !== "mouse") return;
      const target = event.target.closest?.(TARGETS);
      // Chỉ kêu khi đi từ ngoài vào, không kêu lại khi rê giữa icon và chữ bên trong
      if (!target || target.contains(event.relatedTarget) || isOff(target)) return;
      playUiSound("hover");
    };
    const onClick = (event) => {
      const target = event.target.closest?.(TARGETS);
      if (!target || target.dataset.sfx === "hover" || isOff(target)) return;
      playUiSound("click");
    };
    document.addEventListener("pointerover", onOver);
    // Pha bắt: nơi xử lý có stopPropagation cũng vẫn nghe được
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
