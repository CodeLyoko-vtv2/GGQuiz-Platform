import { useEffect, useRef } from "react";

/**
 * Chặn rời trang khi `enabled`: bấm bất kỳ liên kết nội bộ nào (menu bên trái, thanh trên cùng, nút quay lại...)
 * sang trang khác thì gọi `onAttempt(to)` thay vì chuyển trang; đóng / tải lại thẻ thì trình duyệt hỏi lại.
 * Trang tự hiện hộp thoại và gọi `navigate(to)` nếu người dùng vẫn muốn đi.
 *
 * App dùng BrowserRouter (không có useBlocker) nên chặn ở pha bắt sự kiện của window, trước khi Link của
 * React Router nhận được cú bấm.
 */
export default function useLeaveGuard(enabled, onAttempt) {
  const attemptRef = useRef(onAttempt);
  useEffect(() => {
    attemptRef.current = onAttempt;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download")) return;
      if (anchor.target && anchor.target !== "_self") return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;
      event.preventDefault();
      event.stopPropagation();
      attemptRef.current?.(`${url.pathname}${url.search}${url.hash}`);
    };
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("click", onClick, true);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [enabled]);
}
