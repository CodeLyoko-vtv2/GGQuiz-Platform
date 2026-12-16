import { useLayoutEffect, useRef, useState } from "react";
import { TAIL, bubbleFrame, bubbleShape } from "../../../domain/bubbleShapes";

/**
 * Bong bóng hội thoại kiểu Manga. Đo khối chữ thật, tính khung để viền (elip, gai, mây, khung kỹ thuật số) bao trọn
 * cả bốn góc khối chữ (bubbleFrame), rồi vẽ viền SVG đúng kích thước đó, không kéo giãn hình nên luôn sắc nét.
 * `kind`: một trong BUBBLE_KINDS (domain/bubbleShapes.js). Viền vẽ hai lớp: nét đậm trước, nền phủ sau, để chỗ
 * thân nối đuôi không lộ đường nét. Bề rộng tối đa của chữ theo từng sắc thái: --bubble-text-max (mangaBubble.css).
 */
function MangaBubble({ kind = "basic", seed = 1, className = "", children, ...rest }) {
  const textRef = useRef(null);
  const [size, setSize] = useState(null);

  useLayoutEffect(() => {
    const text = textRef.current;
    if (!text) return undefined;
    // Kích thước bố cục (offset*), không dùng getBoundingClientRect: lúc bong bóng đang "bật" ra (scale < 1)
    // nó trả hộp đã thu nhỏ, và ResizeObserver không đo lại khi chỉ transform thay đổi.
    const measure = () => {
      const width = text.offsetWidth;
      const height = text.offsetHeight;
      setSize((previous) =>
        previous && Math.abs(previous.w - width) < 1 && Math.abs(previous.h - height) < 1 ? previous : { w: width, h: height }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    return () => observer.disconnect();
  }, [kind]);

  const frame = size ? bubbleFrame(kind, size.w, size.h) : null;
  const shape = frame ? bubbleShape(kind, frame.w, frame.h, seed) : null;
  const [top, right, bottom, left] = frame ? frame.pad : [16, 24, 16, 24];
  return (
    <div className={`gg-manga ${className}`} data-kind={kind} data-ready={frame ? "" : undefined} {...rest}>
      {shape ? (
        <svg
          className="gg-manga__shape"
          width={frame.w}
          height={frame.h + TAIL}
          viewBox={shape.viewBox}
          aria-hidden="true"
          focusable="false"
        >
          <g className="gg-manga__outline">
            <path d={shape.body} />
            {shape.tail ? <path d={shape.tail} /> : null}
            {shape.extras.map((extra, index) => (extra.d && extra.part !== "ghost-eye" ? <path key={index} d={extra.d} /> : null))}
          </g>
          <g className="gg-manga__fill">
            <path d={shape.body} />
            {shape.tail ? <path d={shape.tail} /> : null}
          </g>
          {shape.dots.map(([cx, cy, r], index) => (
            <circle key={index} className="gg-manga__dot" cx={cx} cy={cy} r={r} />
          ))}
          {shape.extras.map((extra, index) =>
            extra.d ? <path key={`x${index}`} className={`gg-manga__${extra.part}`} d={extra.d} /> : null
          )}
        </svg>
      ) : null}
      <div
        className="gg-manga__box"
        style={{
          padding: `${top}px ${right}px ${bottom}px ${left}px`,
          width: frame ? frame.w : undefined,
          height: frame ? frame.h : undefined,
        }}
      >
        <div ref={textRef} className="gg-manga__content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default MangaBubble;
