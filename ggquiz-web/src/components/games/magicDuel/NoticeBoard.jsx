// Thông báo chiến đấu (chặt bài, combo, hiệu ứng quái...): trận đứng lại cho tới khi người chơi bấm, chạm hoặc nhấn Space / Enter.
import ContinueHint from "./ContinueHint";

export default function NoticeBoard({ lines, onSkip }) {
  return (
    <button type="button" className="gg-duel-notice" onClick={onSkip}>
      <span className="contents" role="status">
        {lines.map((line) => (
          <span key={line.key} className="gg-duel-notice__line" data-tone={line.tone}>
            {line.text}
          </span>
        ))}
      </span>
      <ContinueHint />
    </button>
  );
}
