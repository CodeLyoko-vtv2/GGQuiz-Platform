import { useEffect, useRef, useState } from "react";
import {
  FOCUS_GRACE_MS,
  allowPaste,
  blockedShortcut,
  isForeignElement,
  lockReasonOf,
  pageSqueezed,
  sidebarSuspected,
  viewportRatio,
} from "../domain/proctorGuard";

/*
 * Bộ bảo vệ phòng thi thật, hai lớp:
 *
 *   protect — chống sao chép: không bôi đen được đề (CSS `.gg-proctored` trên <html>), chặn copy / cut / dán chữ
 *             từ ngoài / chuột phải / kéo thả / in / phím tắt sao chép và xem mã nguồn, và vô hiệu hóa ngay
 *             mọi phần tử do tiện ích ngoài (Sider, Monica, Copilot, Google Dịch...) chèn vào trang.
 *   watch   — khóa cứng đề khi phát hiện thanh bên AI / công cụ ngoài luồng: vùng hiển thị bị hụt bề ngang,
 *             trang bị đẩy hẹp, cửa sổ mất tiêu điểm khi vẫn đang hiện, trang bị dịch hoặc bị nhúng trong khung.
 *             Mỗi lần bị khóa gọi `onViolation(reason)` một lần; đề tự mở lại khi mọi dấu hiệu đã hết.
 *
 * Trả về `lock`: lý do đang khóa (xem domain/proctorGuard.js LOCK_REASONS) hoặc null.
 */

let focusSuspendedUntil = 0;

/**
 * Cho phép mất tiêu điểm trong chốc lát mà không khóa đề, ví dụ khi trình duyệt hỏi quyền micro cho câu Nói.
 * Gọi lại với 0 để kết thúc sớm.
 */
export function suspendFocusGuard(ms = 15000) {
  focusSuspendedUntil = ms > 0 ? Date.now() + ms : 0;
}

const EDITABLE = "input, textarea, [contenteditable='true'], [contenteditable='']";

function editableOf(target) {
  return target instanceof Element ? target.closest(EDITABLE) : null;
}

/** Chữ đang chọn trong ô trả lời (input / textarea dùng selectionStart, ô soạn thảo dùng Selection). */
function selectedTextIn(field) {
  if (typeof field.selectionStart === "number" && typeof field.value === "string") {
    return field.value.slice(field.selectionStart, field.selectionEnd);
  }
  return window.getSelection()?.toString() || "";
}

function isFramed() {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
}

function isTranslated() {
  const html = document.documentElement;
  return html.classList.contains("translated-ltr") || html.classList.contains("translated-rtl");
}

/** Vô hiệu hóa phần tử do tiện ích chèn vào; trả về hàm khôi phục khi rời phòng thi. */
function quarantine(element) {
  const previous = {
    display: element.style.getPropertyValue("display"),
    priority: element.style.getPropertyPriority("display"),
    inert: element.hasAttribute("inert"),
    hidden: element.getAttribute("aria-hidden"),
  };
  const apply = () => {
    element.style.setProperty("display", "none", "important");
    element.setAttribute("inert", "");
    element.setAttribute("aria-hidden", "true");
  };
  apply();
  element.setAttribute("data-gg-quarantined", "");
  return {
    element,
    reapply: apply,
    restore() {
      element.removeAttribute("data-gg-quarantined");
      if (previous.display) element.style.setProperty("display", previous.display, previous.priority);
      else element.style.removeProperty("display");
      if (!previous.inert) element.removeAttribute("inert");
      if (previous.hidden === null) element.removeAttribute("aria-hidden");
      else element.setAttribute("aria-hidden", previous.hidden);
    },
  };
}

export default function useExamProctorGuard({ protect = false, watch = false, onViolation, onLockChange, onBlocked } = {}) {
  const [lock, setLock] = useState(null);
  const callbacks = useRef({ onViolation, onLockChange, onBlocked });
  useEffect(() => {
    callbacks.current = { onViolation, onLockChange, onBlocked };
  });

  // Lớp 1: chống sao chép và vô hiệu hóa phần tử lạ
  useEffect(() => {
    if (!protect) return undefined;
    const html = document.documentElement;
    const previousTranslate = html.getAttribute("translate");
    html.classList.add("gg-proctored", "notranslate");
    // Không để trình duyệt tự dịch đề sang ngôn ngữ khác
    html.setAttribute("translate", "no");
    const copiedInside = [];
    const blocked = (kind) => callbacks.current.onBlocked?.(kind);

    const onCopy = (event) => {
      const field = editableOf(event.target);
      const text = field ? selectedTextIn(field) : "";
      if (field && text) {
        copiedInside.unshift(text);
        copiedInside.length = Math.min(copiedInside.length, 5);
        return;
      }
      event.preventDefault();
      blocked("copy");
    };
    const onPaste = (event) => {
      const field = editableOf(event.target);
      const text = event.clipboardData?.getData("text/plain") ?? "";
      if (field && allowPaste(text, copiedInside)) return;
      event.preventDefault();
      blocked("paste");
    };
    const stop = (kind) => (event) => {
      event.preventDefault();
      blocked(kind);
    };
    const onContextMenu = stop("contextmenu");
    const onDrag = stop("drag");
    const onSelectStart = (event) => {
      if (!editableOf(event.target)) event.preventDefault();
    };
    const onKeyDown = (event) => {
      const kind = blockedShortcut(event, { editable: Boolean(editableOf(event.target)) });
      if (!kind) return;
      event.preventDefault();
      event.stopPropagation();
      blocked(kind);
    };

    const listeners = [
      ["copy", onCopy],
      ["cut", onCopy],
      ["paste", onPaste],
      ["contextmenu", onContextMenu],
      ["dragstart", onDrag],
      ["drop", onDrag],
      ["selectstart", onSelectStart],
      ["keydown", onKeyDown],
    ];
    listeners.forEach(([name, handler]) => document.addEventListener(name, handler, true));

    // Phần tử lạ chèn thẳng vào <html> hoặc <body> (thanh công cụ nổi, khung chat, thanh bên trong trang)
    const held = new Map();
    const inspect = (node) => {
      if (!(node instanceof Element) || held.has(node)) return;
      const foreign = isForeignElement({
        tagName: node.tagName,
        id: node.id,
        ownKeys: Object.keys(node),
        own: node.hasAttribute("data-gg-own"),
      });
      if (!foreign) return;
      held.set(node, quarantine(node));
      blocked("widget");
    };
    const scan = () => {
      [...html.children, ...(document.body?.children || [])].forEach(inspect);
      // Tiện ích hay tự hiện lại phần tử của mình: ẩn lại mỗi lần quét
      held.forEach((entry, node) => {
        if (node.isConnected) entry.reapply();
        else held.delete(node);
      });
    };
    const observer = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach(inspect));
    });
    observer.observe(html, { childList: true });
    if (document.body) observer.observe(document.body, { childList: true });
    scan();
    const timer = window.setInterval(scan, 1000);

    return () => {
      listeners.forEach(([name, handler]) => document.removeEventListener(name, handler, true));
      observer.disconnect();
      window.clearInterval(timer);
      held.forEach((entry) => entry.restore());
      html.classList.remove("gg-proctored", "notranslate");
      if (previousTranslate === null) html.removeAttribute("translate");
      else html.setAttribute("translate", previousTranslate);
    };
  }, [protect]);

  // Lớp 2: khóa cứng đề khi có thanh bên / công cụ ngoài luồng
  useEffect(() => {
    if (!watch) return undefined;
    let baseline = 0;
    let lastRatio = null;
    let lastDpr = window.devicePixelRatio || 1;
    let current = null;
    let blurredAt = document.hasFocus() ? 0 : Date.now();
    let hiddenSinceBlur = false;

    const evaluate = () => {
      const ratio = viewportRatio(window);
      const now = Date.now();
      const focused = document.hasFocus();
      if (focused) {
        blurredAt = 0;
        hiddenSinceBlur = false;
      } else if (!blurredAt) {
        blurredAt = now;
      }
      if (document.hidden) hiddenSinceBlur = true;
      const unfocused =
        !focused &&
        // Rời tab / thu nhỏ cửa sổ đã có cảnh báo riêng của phòng thi
        !hiddenSinceBlur &&
        now - blurredAt >= FOCUS_GRACE_MS &&
        now >= focusSuspendedUntil;
      const reason = lockReasonOf({
        framed: isFramed(),
        translated: isTranslated(),
        sidebar: sidebarSuspected(ratio, baseline),
        squeezed: pageSqueezed({
          bodyWidth: document.body?.getBoundingClientRect().width || 0,
          viewportWidth: document.documentElement.clientWidth,
        }),
        unfocused,
      });
      if (reason === current) return;
      const fresh = !current && reason;
      current = reason;
      setLock(reason);
      if (reason) window.getSelection()?.removeAllRanges();
      if (fresh) callbacks.current.onViolation?.(reason);
      callbacks.current.onLockChange?.(reason);
    };

    // Mốc = tỉ lệ rộng nhất đã đo ổn định (hai lần liền nhau như nhau). Thanh bên chỉ làm hụt đi, nên mốc
    // là lúc sạch nhất (vào thi ở chế độ toàn màn hình); số đo chớp nhoáng khi đang đổi kích thước không được tính.
    const sample = () => {
      const ratio = viewportRatio(window);
      const dpr = window.devicePixelRatio || 1;
      // Kéo cửa sổ sang màn hình có tỉ lệ khác: cùng một bề ngang cho tỉ lệ khác, đổi mốc theo
      if (dpr !== lastDpr) {
        if (baseline && lastRatio && ratio) baseline *= ratio / lastRatio;
        lastDpr = dpr;
      }
      if (ratio && lastRatio && Math.abs(ratio - lastRatio) <= ratio * 0.01 && ratio > baseline) baseline = ratio;
      lastRatio = ratio;
      evaluate();
    };

    const onBlur = () => {
      if (!blurredAt) blurredAt = Date.now();
      window.setTimeout(evaluate, FOCUS_GRACE_MS + 50);
    };
    window.addEventListener("resize", evaluate);
    window.addEventListener("focus", evaluate);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", evaluate);
    document.addEventListener("fullscreenchange", evaluate);
    const timer = window.setInterval(sample, 1000);
    sample();

    return () => {
      window.removeEventListener("resize", evaluate);
      window.removeEventListener("focus", evaluate);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", evaluate);
      document.removeEventListener("fullscreenchange", evaluate);
      window.clearInterval(timer);
      if (current) {
        setLock(null);
        callbacks.current.onLockChange?.(null);
      }
    };
  }, [watch]);

  return { lock: watch ? lock : null };
}
