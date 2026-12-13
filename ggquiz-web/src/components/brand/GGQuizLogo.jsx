import useUiStyle from "../../hooks/useUiStyle";
import { FantasyMark, ValorantMark } from "./logoMarks";

const MARKS = { valorant: ValorantMark, fantasy: FantasyMark };

/**
 * Biểu trưng GGQuiz, đổi theo phong cách đang chọn.
 * `variant` ép một phong cách (khung xem trước); `title` rỗng khi chữ "GGQuiz" đã nằm ngay bên cạnh.
 */
export default function GGQuizLogo({ className = "h-9 w-9", variant, title = "" }) {
  const { uiStyle } = useUiStyle();
  const Mark = MARKS[variant || uiStyle] || ValorantMark;

  return (
    <svg
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <Mark />
    </svg>
  );
}
