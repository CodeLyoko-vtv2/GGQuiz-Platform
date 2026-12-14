import { useState } from "react";
import { intlLocale, t } from "../../i18n";

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { left: 30, right: 44, top: 14, bottom: 22 };

const SERIES = [
  { key: "practice", get label() { return t("Thi thử"); } },
  { key: "real", get label() { return t("Thi thật"); } },
];

const scoreText = (value) => value.toLocaleString(intlLocale(), { maximumFractionDigits: 2 });
const dateText = (value) => new Date(value).toLocaleDateString(intlLocale(), { day: "2-digit", month: "2-digit" });

/** Điểm thang 10 các lượt gần đây của Thi thử và Thi thật trên cùng một trục thời gian. */
function ScoreChart({ scores }) {
  const [active, setActive] = useState(null);
  // Các lượt của cả hai loại xếp chung theo thời gian, cách đều nhau
  const points = SERIES.flatMap((series) => scores[series.key].map((row) => ({ ...row, series: series.key })))
    .sort((a, b) => new Date(a.at) - new Date(b.at))
    .map((row, index) => ({ ...row, index }));

  if (!points.length) {
    return <p className="gg-empty px-4 py-8 text-center text-sm text-gg-muted">{t("Chưa có lượt thi nào có điểm.")}</p>;
  }

  const span = WIDTH - PAD.left - PAD.right;
  const x = (index) => PAD.left + (points.length === 1 ? span / 2 : (span * index) / (points.length - 1));
  const y = (score) => PAD.top + (HEIGHT - PAD.top - PAD.bottom) * (1 - score / 10);
  const current = active === null ? null : points[active];
  const labelOf = (key) => SERIES.find((series) => series.key === key).label;

  return (
    <figure className="gg-chart">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-sm font-bold text-gg-text">{t("Điểm các lượt thi gần đây (thang 10)")}</span>
        {SERIES.map((series) => (
          <span key={series.key} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gg-muted">
            <span className={`gg-chart__key gg-chart__key--${series.key}`} />
            {series.label}
          </span>
        ))}
      </figcaption>

      <div className="relative mt-2">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="h-auto w-full"
          role="img"
          aria-label={t("Biểu đồ điểm Thi thử và Thi thật")}
          onMouseLeave={() => setActive(null)}
        >
          {[0, 5, 10].map((tick) => (
            <g key={tick}>
              <line className="gg-chart__grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} />
              <text className="gg-chart__text" x={PAD.left - 8} y={y(tick) + 4} textAnchor="end">
                {tick}
              </text>
            </g>
          ))}
          <text className="gg-chart__text" x={x(0)} y={HEIGHT - 4} textAnchor="start">
            {dateText(points[0].at)}
          </text>
          {points.length > 1 ? (
            <text className="gg-chart__text" x={x(points.length - 1)} y={HEIGHT - 4} textAnchor="end">
              {dateText(points.at(-1).at)}
            </text>
          ) : null}
          {current ? (
            <line className="gg-chart__cross" x1={x(current.index)} x2={x(current.index)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
          ) : null}

          {SERIES.map((series) => {
            const own = points.filter((point) => point.series === series.key);
            if (!own.length) return null;
            const last = own.at(-1);
            return (
              <g key={series.key} className={`gg-chart__series gg-chart__series--${series.key}`}>
                <polyline points={own.map((point) => `${x(point.index)},${y(point.score)}`).join(" ")} />
                {own.map((point) => (
                  <circle key={point.index} cx={x(point.index)} cy={y(point.score)} r={active === point.index ? 6 : 4.5} />
                ))}
                <text className="gg-chart__value" x={x(last.index) + 10} y={y(last.score) + 4}>
                  {scoreText(last.score)}
                </text>
              </g>
            );
          })}

          {/* Vùng bắt chuột rộng hơn điểm vẽ */}
          {points.map((point) => (
            <rect
              key={point.index}
              x={x(point.index) - Math.max(12, span / points.length / 2)}
              y={PAD.top}
              width={Math.max(24, span / points.length)}
              height={HEIGHT - PAD.top - PAD.bottom}
              fill="transparent"
              tabIndex={0}
              aria-label={`${labelOf(point.series)}, ${dateText(point.at)}: ${scoreText(point.score)}`}
              onMouseEnter={() => setActive(point.index)}
              onFocus={() => setActive(point.index)}
              onBlur={() => setActive(null)}
            />
          ))}
        </svg>
        {current ? (
          <div
            className="gg-chart__tip"
            style={{ left: `${(x(current.index) / WIDTH) * 100}%`, top: `${(y(current.score) / HEIGHT) * 100}%` }}
          >
            <p className="font-bold text-gg-text">
              {labelOf(current.series)}: {scoreText(current.score)}
            </p>
            <p className="text-gg-muted">
              {current.title} · {dateText(current.at)}
            </p>
          </div>
        ) : null}
      </div>

      <details className="mt-1 text-xs text-gg-muted">
        <summary className="font-semibold">{t("Xem dạng bảng")}</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr>
              <th className="py-1">{t("Ngày")}</th>
              <th>{t("Loại")}</th>
              <th>{t("Bí kíp")}</th>
              <th className="text-right">{t("Điểm")}</th>
            </tr>
          </thead>
          <tbody>
            {[...points].reverse().map((point) => (
              <tr key={point.index} className="border-t border-gg-border">
                <td className="py-1">{dateText(point.at)}</td>
                <td>{labelOf(point.series)}</td>
                <td>{point.title}</td>
                <td className="text-right">{scoreText(point.score)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export default ScoreChart;
