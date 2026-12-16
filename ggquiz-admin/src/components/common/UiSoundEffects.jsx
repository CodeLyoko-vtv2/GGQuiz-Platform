import { useEffect } from "react";
import { playUiSound } from "../../utils/uiSound";

// Nút antd, mục menu, tab và phần tử có data-sfx; data-sfx="hover" chỉ kêu khi rê chuột
const CLICK = '.ant-btn, .ant-menu-item, .ant-tabs-tab, .ant-switch, .ant-segmented-item, [data-sfx]:not([data-sfx="hover"])';
const HOVER = '.ant-menu-item, .ant-btn-primary, [data-sfx]';

/** Gắn tiếng bấm và tiếng rê chuột cho cả trang quản trị bằng một bộ lắng nghe chung. */
export default function UiSoundEffects() {
  useEffect(() => {
    const onClick = (event) => {
      const target = event.target.closest?.(CLICK);
      if (target && !target.matches("[disabled], .ant-btn-disabled, [data-sfx-skip]")) playUiSound("click");
    };
    const onOver = (event) => {
      const target = event.target.closest?.(HOVER);
      if (target && !target.contains(event.relatedTarget)) playUiSound("hover");
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("mouseover", onOver, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("mouseover", onOver, true);
    };
  }, []);
  return null;
}
