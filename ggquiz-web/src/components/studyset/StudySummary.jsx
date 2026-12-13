import { Undo2 } from "lucide-react";
import { t } from "../../i18n";

function getEndTitle(mode, knownPct) {
  if (mode === "browse") return t("Chúc mừng! Bạn đã ôn tập tất cả các thẻ.");
  if (knownPct >= 100) return t("Chà, bạn nắm bài thật chắc! Bạn đã ghi nhớ tất cả các thẻ.");
  if (knownPct >= 50) return t("Tuyệt vời! Bạn đã gần tới đích.");
  return t("Bạn đang có tiến bộ đấy! Hãy tiếp tục cho đến khi nắm rõ.");
}

function ProgressRing({ known, learning, total }) {
  const size = 168;
  const stroke = 16;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const arc = (value) => (total > 0 ? (value / total) * circ : 0);
  const ring = (length, color, offset = 0) =>
    length > 0 ? (
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={`${length} ${circ}`}
        strokeDashoffset={-offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    ) : null;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="study-progress-ring shrink-0" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--gg-border)" strokeWidth={stroke} />
      {ring(arc(learning), "var(--gg-learning)", arc(known))}
      {ring(arc(known), "var(--gg-known)")}
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" className="gg-summary__pct">
        {total > 0 ? Math.round((known / total) * 100) : 0}%
      </text>
    </svg>
  );
}

/** Màn hình tổng kết sau khi đi hết một vòng. */
export default function StudySummary({ mode, known, learning, total, onRestart, onBackToLast, onFocusLearning }) {
  const sorting = mode === "classify";
  const showFocus = sorting && learning > 0;
  const stats = [
    { kind: "known", label: sorting ? t("Đã biết") : t("Đã ôn"), value: known },
    ...(sorting ? [{ kind: "learning", label: t("Đang học"), value: learning }] : []),
  ];

  return (
    <div className="gg-summary gg-dialog">
      <h2 className="text-center text-2xl font-extrabold">{getEndTitle(mode, total ? (known / total) * 100 : 0)}</h2>

      <div className="mt-6 flex flex-col items-center justify-center gap-6 sm:flex-row">
        <ProgressRing known={known} learning={learning} total={total} />
        <div className="w-full max-w-60">
          <p className="gg-study-eyebrow">{t("Tiến độ của bạn")}</p>
          <ul className="mt-2 space-y-2">
            {stats.map((stat) => (
              <li key={stat.kind} className="gg-summary__stat" data-kind={stat.kind}>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-6 flex w-full max-w-sm flex-col gap-2.5">
        {showFocus ? (
          <button type="button" onClick={onFocusLearning} className="gg-btn-primary gg-study-cta px-6 py-3 text-sm">
            {t("Tập trung vào học {learning} thẻ", { learning })}
          </button>
        ) : null}
        <button type="button" onClick={onRestart} className={`${showFocus ? "gg-btn" : "gg-btn-primary gg-study-cta"} px-6 py-3 text-sm`}>
          {t("Học lại từ đầu")}
        </button>
        <button type="button" data-sfx onClick={onBackToLast} className="gg-tool mx-auto h-9 gap-1.5 px-3 text-sm font-semibold">
          <Undo2 className="h-4 w-4" aria-hidden="true" />
          {t("Quay lại thẻ cuối cùng")}
        </button>
      </div>
    </div>
  );
}
