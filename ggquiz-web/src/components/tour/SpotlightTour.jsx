import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "../icons";
import { t } from "../../i18n";

const GAP = 14;
const EDGE = 12;
const PADDING = 6;
// Thấp hơn mức này thì chữ trong thẻ không còn đọc nổi
const MIN_HEIGHT = 220;

const isShown = (element) => element.getClientRects().length > 0 && element.getBoundingClientRect().width > 0;

/** Phần tử đầu tiên đang hiện; một mục có thể có hai bản (thanh bên và ngăn kéo trên điện thoại). */
function findTarget(target) {
  for (const selector of [target].flat()) {
    const found = [...document.querySelectorAll(selector)].find(isShown);
    if (found) return found;
  }
  return null;
}

/** Khung bao phần tử, kể cả phần con tràn ra ngoài (`expand`), cắt theo cửa sổ. */
function boxOf(element, expand) {
  const rects = [element, ...(expand ? element.querySelectorAll(expand) : [])].map((node) => node.getBoundingClientRect());
  const top = Math.max(0, Math.min(...rects.map((r) => r.top)) - PADDING);
  const left = Math.max(0, Math.min(...rects.map((r) => r.left)) - PADDING);
  const right = Math.min(window.innerWidth, Math.max(...rects.map((r) => r.right)) + PADDING);
  const bottom = Math.min(window.innerHeight, Math.max(...rects.map((r) => r.bottom)) + PADDING);
  return {
    top: Math.round(top),
    left: Math.round(left),
    width: Math.round(Math.max(0, right - left)),
    height: Math.round(Math.max(0, bottom - top)),
  };
}

/** Cuộn mục tiêu vào tầm nhìn. Điện thoại: đẩy lên sát thanh trên cùng để chừa chỗ cho thẻ ở phía dưới. */
function scrollToTarget(element, inMenu) {
  if (element.closest("header.gg-topbar")) return;
  const rect = element.getBoundingClientRect();
  const narrow = window.innerWidth < 640 && !inMenu;
  // Thanh trên cùng cao 64px che mất phần đầu trang
  if (!narrow && rect.top >= 72 && rect.bottom <= window.innerHeight - EDGE) return;
  const block = narrow || rect.height > window.innerHeight * 0.6 ? "start" : "center";
  const margin = element.style.scrollMarginTop;
  element.style.scrollMarginTop = "76px";
  element.scrollIntoView({ block });
  element.style.scrollMarginTop = margin;
}

/** Chỗ đặt thẻ hướng dẫn: cạnh mục tiêu nếu đủ chỗ, không thì neo ở mép màn hình. */
function placeCard(box, card, preferred) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clampX = (x) => Math.max(EDGE, Math.min(x, vw - card.width - EDGE));
  const clampY = (y) => Math.max(EDGE, Math.min(y, vh - card.height - EDGE));
  if (!box) return { left: clampX((vw - card.width) / 2), top: clampY((vh - card.height) / 2) };
  // Điện thoại: thẻ nằm sát đỉnh hoặc đáy, phía rộng hơn; thiếu chỗ thì thu thẻ lại để không che mục tiêu
  if (vw < 640) {
    const above = box.top - GAP - EDGE;
    const below = vh - box.top - box.height - GAP - EDGE;
    const onTop = above > below;
    const room = Math.max(above, below);
    const left = clampX((vw - card.width) / 2);
    if (room >= card.height || room < MIN_HEIGHT) return { left, top: onTop ? EDGE : clampY(vh - card.height - EDGE) };
    return { left, top: onTop ? EDGE : vh - room - EDGE, maxHeight: room };
  }

  const bottom = box.top + box.height;
  const right = box.left + box.width;
  const spots = {
    bottom: bottom + GAP + card.height <= vh - EDGE && { left: clampX(box.left), top: bottom + GAP },
    top: box.top - GAP - card.height >= EDGE && { left: clampX(box.left), top: box.top - GAP - card.height },
    right: right + GAP + card.width <= vw - EDGE && { left: right + GAP, top: clampY(box.top) },
    left: box.left - GAP - card.width >= EDGE && { left: box.left - GAP - card.width, top: clampY(box.top) },
  };
  const order = [preferred, "bottom", "top", "right", "left"];
  const spot = order.map((side) => spots[side]).find(Boolean);
  return spot || { left: clampX(vw), top: clampY(vh) };
}

/**
 * Lớp phủ tối khoét sáng đúng phần tử đang được giới thiệu, kèm thẻ "Bước X / Y".
 * Trang phía sau không bấm được. Esc: bỏ qua; ← →: lùi / tiến.
 */
function SpotlightTour({ steps, onClose, onStep }) {
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState(null);
  const [position, setPosition] = useState(null);
  const cardRef = useRef(null);
  const nextRef = useRef(null);
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;

  const next = () => (last ? onClose(true) : setIndex(index + 1));
  const back = () => setIndex(Math.max(0, index - 1));

  // Bộ xử lý phím gắn một lần nên đọc hàm mới nhất qua ref
  const actions = useRef({});
  actions.current = { next, back, skip: () => onClose(false) };

  useEffect(() => {
    const previous = document.activeElement;
    const onKeyDown = (event) => {
      const { key } = event;
      if (key === "Escape") actions.current.skip();
      else if (key === "ArrowRight") actions.current.next();
      else if (key === "ArrowLeft") actions.current.back();
      else if (key === "Tab") {
        const buttons = [...(cardRef.current?.querySelectorAll("button:not(:disabled)") || [])];
        const at = buttons.indexOf(document.activeElement);
        const to = (at + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length;
        buttons[at < 0 ? 0 : to]?.focus();
      } else if (key !== " " && key !== "Enter") return;
      else {
        // Cách / Enter vẫn bấm nút trong thẻ, nhưng không lọt xuống trang phía sau
        event.stopPropagation();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    onStep?.(step);
    nextRef.current?.focus({ preventScroll: true });
  }, [index]);

  // Bám theo mục tiêu từng khung hình: trang cuộn, đổi cỡ, ngăn kéo trượt ra hay sách đang nghiêng đều đúng
  useEffect(() => {
    let frame;
    let scrolled = false;
    let current = null;
    let previousKey = "";
    const track = () => {
      const element = findTarget(step.target);
      if (element !== current) {
        current?.removeAttribute("data-tour-active");
        element?.setAttribute("data-tour-active", "");
        current = element;
      }
      if (element && !scrolled) {
        scrolled = true;
        scrollToTarget(element, step.menu);
      }
      const nextBox = element ? boxOf(element, step.expand) : null;
      const key = JSON.stringify(nextBox);
      if (key !== previousKey) {
        previousKey = key;
        setBox(nextBox);
      }
      frame = requestAnimationFrame(track);
    };
    track();
    return () => {
      cancelAnimationFrame(frame);
      current?.removeAttribute("data-tour-active");
    };
  }, [step.target, step.expand, index]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return undefined;
    const place = () => {
      const body = card.querySelector(".gg-tour__body");
      // Chiều cao khi không bị thu: cộng lại phần chữ đang phải cuộn
      const height = card.offsetHeight + body.scrollHeight - body.clientHeight;
      setPosition(placeCard(box, { width: card.offsetWidth, height }, step.placement));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [box, index, step.placement]);

  return createPortal(
    <div className="gg-tour">
      {box ? <div className="gg-tour__hole" style={box} /> : <div className="gg-tour__shade" />}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-tour-title"
        aria-describedby="gg-tour-text"
        className="gg-tour__card gg-dialog gg-ornate"
        data-clipped={position?.maxHeight ? "" : undefined}
        style={{ ...position, visibility: position ? "visible" : "hidden" }}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="gg-tour__count" aria-live="polite">
            {t("Bước {current} / {total}", { current: index + 1, total: steps.length })}
          </p>
          <button type="button" onClick={() => onClose(false)} className="gg-tool h-8 w-8" aria-label={t("Bỏ qua")}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <span className="gg-tour__bar" aria-hidden="true">
          <span style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </span>
        <h2 id="gg-tour-title" className="mt-3 font-display text-lg font-bold tracking-wide text-gg-text">
          {step.title}
        </h2>
        <div id="gg-tour-text" className="gg-tour__body mt-1.5 text-sm leading-relaxed text-gg-muted">
          <p>{step.text}</p>
          {step.items ? (
            <ul className="mt-2 space-y-1.5">
              {step.items.map((entry) => (
                <li key={entry.name}>
                  <strong className="text-gg-text">{entry.name}</strong>: {entry.description}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="gg-tour__actions mt-4 flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => onClose(false)} className="px-1 text-sm font-semibold text-gg-muted hover:text-gg-text">
            {t("Bỏ qua")}
          </button>
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={back} disabled={index === 0} className="gg-btn px-3 py-2 text-sm disabled:opacity-40">
              {t("Quay lại")}
            </button>
            <button ref={nextRef} type="button" onClick={next} className="gg-btn-primary px-4 py-2 text-sm">
              {last ? t("Hoàn tất") : t("Tiếp theo")}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default SpotlightTour;
