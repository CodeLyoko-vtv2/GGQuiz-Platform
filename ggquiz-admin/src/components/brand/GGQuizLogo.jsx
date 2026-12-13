import useAdminTheme from "../../theme/useAdminTheme";
import { FantasyMark, ValorantMark } from "./logoMarks";

const MARKS = { valorant: ValorantMark, fantasy: FantasyMark };

/** Biểu trưng GGQuiz, đổi theo phong cách đang chọn (cùng hình vẽ với ggquiz-web). */
export default function GGQuizLogo({ size = 36, title = "" }) {
  const { style } = useAdminTheme();
  const Mark = MARKS[style] || ValorantMark;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      style={{ flexShrink: 0 }}
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <Mark />
    </svg>
  );
}
