/**
 * Icon vẽ riêng của phong cách Fantasy. Tờ cuộn và cây bút lông tách từ GiScrollQuill (game-icons.net,
 * CC BY 3.0) để "Tạo bí kíp", "Bí kíp luyện rồng" và "Tạo thủ công" cùng một nét vẽ.
 */
import { useId } from "react";

const QUILL = "M25.44 71.91c-.24 1.61-.38 3.43-.38 5.62.1 7.69 2.03 18.17 5.83 30.17 3.41 10.7 8.27 22.5 14.35 34.8 10.63-5.3 20.59-11 28.41-18.1-4.42 12.5-10.15 24.7-18.6 36.5 4.14 7.2 8.63 14.4 13.45 21.5 10.64-5.3 20.72-13 29.52-26.1-3.3 16-8.47 30.6-18.27 41.8 6.53 8.5 13.5 16.8 20.75 24.5 8.7-9.3 15.6-21 20.7-34.9 3.8 18.5 2.6 35.3-5.7 49.4 8 7.2 16.3 13.7 24.8 19.1 6.1-14 8.9-30.6 8.5-49.7 9.2 23.7 11.3 42.9 9.6 59.5 20.2 9.2 40.8 12 61.3 6.1l4.2-1.3 69.3 50.6-5.9-22.8c-73-72.8-175.4-156.7-261.86-226.69z";
const SHEET = "M311.9 47.95c-17.6 0-34.6.7-50.7 2.43L244.6 93.5l-4.9-40.04c-2.5.46-5 .94-7.5 1.47-9.1 1.94-15.1 7.22-20.3 14.87-5.2 7.65-8.9 17.5-12.1 26.6-8.8 25.1-15.8 51.6-21.4 78.6C169.8 215 164 270 160 330c-2 40-2.6 70-2.5 90-.4 10.7 2.7 23 7.5 32.5 4.9 9.5 11.7 15.4 15 16.1 5.2 1.2 19 3.2 37.7 5.1l12.4-39 19.1 41.7c16.7 1.2 35 2 53.5 2.2 28.2.3 57.1-.9 82-4.7 15.8-2.3 29.6-6 40.7-10.4-11.8-5.1-21.6-10.6-29.1-16.6-11.1-8.9-18.2-19.3-17.3-30.9v.2c5.4-96.4 10.8-188.8 30.3-286l.1-.4.1-.4c5.3-17.9 17.9-39.86 36.1-55.83-13.9-2.06-28.6-4-43.7-5.66l-22.3 25.3-2.2-27.7c-19-1.64-38.4-2.71-57.4-2.92z";
const CURLS = "M460.4 68.39c-4.7 3.69-9.2 8.03-13.3 12.73 12.1 8.18 21.4 23.38 21.8 36.98.3 7.8-1.9 14.9-7.7 21.4-5.8 6.4-15.6 12.4-31.6 15.8l3.8 17.6c18.6-4 32.3-11.5 41.2-21.4 9-9.9 12.7-22.2 12.3-34-.6-19.3-11.1-37.59-26.5-49.11zM420.1 360.1c-.7 0-1.3.1-2 .1-3.5.1-7.2.5-11.1 1.3l3.4 17.6c12.2-2.3 20-.4 24.5 2.5 4.4 2.9 6.3 6.8 6.4 12.5.1 9.3-7 23-23.3 32.5 5.4 2.9 11.9 5.9 19.3 8.7 14.4-11.6 22.1-26.8 22-41.4-.1-10.7-5.2-21.2-14.6-27.4-6.7-4.3-15-6.5-24.6-6.4z";
const WRITING = "M290 140l33.2 13.8 31.3-9.9 5.4 17.2-37.5 11.9-33.6-14-28.8 8.1-4.8-17.4zM268 230l33.2 13.8 31.3-9.9 5.4 17.2-37.5 11.9-33.6-14-28.8 8.1-4.8-17.4zM252 320l33.2 13.8 31.3-9.9 5.4 17.2-37.5 11.9-33.6-14-28.8 8.1-4.8-17.4z";
const HEAD = "M204 241C208 211 197 190 176 176L222 167L163 158L195 126L126 155C107 154 96 161 88 169L38 186L46 207L103 209L59 225L73 243C101 248 130 244 147 231C154 233 160 236 163 241ZM117 175L136 188L110 192Z";
const NECK = "M172 176C186 92 268 40 328 66L312 116C270 100 228 140 206 242L160 240Z";
const TAIL = "M352 386C440 388 456 472 358 484C292 492 236 458 158 470L92 488L122 450L96 418L164 440C232 428 290 456 350 450C388 444 388 420 346 420Z";
const WING_LEFT = "M196 236C176 150 112 62 20 14C36 62 32 100 12 132C40 124 62 132 74 150C90 138 112 142 124 160C142 154 160 162 170 182Z";
const ROOTS = "M316 56C372 80 394 138 380 206L326 204C338 160 330 126 302 108ZM356 386L280 366V410L346 420Z";
const WING_RIGHT = "M316 232C336 150 400 62 492 14C476 66 480 120 504 166C474 158 450 166 440 190C420 178 398 186 388 210C370 204 352 214 342 240Z";
const WING_BONES = "M190 226C146 140 92 74 34 26M168 184L74 150M322 222C368 138 420 72 478 26M346 206L440 190";
// Thu tờ cuộn lại và đặt giữa khung, chừa chỗ cho cánh và đầu rồng
const SHEET_PLACE = "translate(2 90) scale(0.805)";

/** Cây bút lông cổ điển: "Tạo thủ công". */
export function QuillIcon({ className = "h-5 w-5", ...props }) {
  return (
    <svg viewBox="8 52 370 370" fill="currentColor" aria-hidden="true" className={className} {...props}>
      {/* Viền thêm nét vì bút lông nằm chéo rất mảnh ở cỡ nhỏ */}
      <path d={QUILL} stroke="currentColor" strokeWidth="8" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Bí kíp luyện rồng: rồng phương Tây đứng sau cuộn bí kíp, cổ và đuôi vòng ra phía trước. Cuộn lấy
 * màu chữ xung quanh, rồng lấy --gg-icon-hot; mặt nạ khoét viền quanh rồng nên vẫn tách lớp khi một màu.
 */
export function ScrollDragonIcon({ className = "h-5 w-5", ...props }) {
  const id = useId();
  const front = `${id}-front`;
  const behind = `${id}-behind`;
  const under = `${id}-under`;
  const canvas = { x: 0, y: 0, width: 512, height: 512 };

  return (
    <svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true" className={`gg-art ${className}`} {...props}>
      <mask id={front} maskUnits="userSpaceOnUse" {...canvas}>
        <rect {...canvas} fill="#fff" />
        <path d={`${NECK}${TAIL}${HEAD}`} fill="#000" stroke="#000" strokeWidth="34" strokeLinejoin="round" />
      </mask>
      <mask id={behind} maskUnits="userSpaceOnUse" {...canvas}>
        <rect {...canvas} fill="#fff" />
        <path d={SHEET} transform={SHEET_PLACE} fill="#000" stroke="#000" strokeWidth="44" />
        <path d={`${NECK}${TAIL}${HEAD}`} fill="#000" stroke="#000" strokeWidth="30" strokeLinejoin="round" />
        <path d={WING_BONES} fill="none" stroke="#000" strokeWidth="12" />
      </mask>
      <mask id={under} maskUnits="userSpaceOnUse" {...canvas}>
        <rect {...canvas} fill="#fff" />
        <path d={SHEET} transform={SHEET_PLACE} fill="#000" stroke="#000" strokeWidth="24" />
      </mask>
      <path className="gg-art__hot" mask={`url(#${behind})`} d={`${WING_LEFT}${WING_RIGHT}`} />
      <path className="gg-art__hot" mask={`url(#${under})`} d={ROOTS} />
      <g mask={`url(#${front})`}>
        <g transform={SHEET_PLACE}>
          <path fillRule="evenodd" d={`${SHEET}${WRITING}`} />
          <path d={CURLS} />
        </g>
      </g>
      <path className="gg-art__hot" d={NECK} />
      <path className="gg-art__hot" d={TAIL} />
      <path className="gg-art__hot" fillRule="evenodd" d={HEAD} />
    </svg>
  );
}
