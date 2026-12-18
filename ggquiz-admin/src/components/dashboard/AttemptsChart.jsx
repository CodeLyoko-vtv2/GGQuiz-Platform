import { useState } from "react";
import dayjs from "dayjs";

const WIDTH = 760;
const HEIGHT = 260;
const PAD = { left: 36, right: 20, top: 16, bottom: 28 };

const SERIES = [
  { key: "practice", label: "Thi thử", color: "accent" },
  { key: "real", label: "Thi thật", color: "accent2" },
];

/** Bậc trục tung tròn số: 0, bước, 2×bước... phủ hết giá trị lớn nhất. */
function ticksOf(max) {
  if (max <= 4) return [0, 1, 2, 3, 4];
  const step = Math.ceil(max / 4);
  return [0, step, step * 2, step * 3, step * 4];
}

/**
 * Lượt Thi thử và Thi thật theo ngày, cùng kiểu biểu đồ đường trên trang hồ sơ người dùng của web:
 * hai đường có điểm, đường dọc theo chuột kèm hộp số liệu, và bảng xem nhanh bên dưới.
 * `daily`: [{ date: "YYYY-MM-DD", practice, real }].
 */
export default function AttemptsChart({ daily = [], palette }) {
  const [active, setActive] = useState(null);
  if (!daily.length) return null;

  const max = Math.max(1, ...daily.flatMap((row) => [row.practice, row.real]));
  const ticks = ticksOf(max);
  const top = ticks.at(-1);
  const span = WIDTH - PAD.left - PAD.right;
  const x = (index) => PAD.left + (daily.length === 1 ? span / 2 : (span * index) / (daily.length - 1));
  const y = (value) => PAD.top + (HEIGHT - PAD.top - PAD.bottom) * (1 - value / top);
  const current = active === null ? null : daily[active];
  const totals = Object.fromEntries(SERIES.map((series) => [series.key, daily.reduce((sum, row) => sum + row[series.key], 0)]));

  return (
    <figure className="attempt-chart">
      <figcaption className="attempt-chart__legend">
        {SERIES.map((series) => (
          <span key={series.key} className="attempt-chart__key">
            <span className="attempt-chart__swatch" style={{ background: palette[series.color] }} />
            {series.label}
            <strong>{totals[series.key].toLocaleString("vi-VN")}</strong>
          </span>
        ))}
      </figcaption>

      <div style={{ position: "relative" }}>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          style={{ width: "100%", height: "auto", display: "block" }}
          role="img"
          aria-label="Biểu đồ lượt Thi thử và Thi thật theo ngày"
          onMouseLeave={() => setActive(null)}
        >
          <defs>
            {SERIES.map((series) => (
              <linearGradient key={series.key} id={`attempt-fill-${series.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette[series.color]} stopOpacity={0.28} />
                <stop offset="100%" stopColor={palette[series.color]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} stroke={palette.border} strokeDasharray="4 4" />
              <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="12" fill={palette.muted}>
                {tick}
              </text>
            </g>
          ))}
          {daily.map((row, index) =>
            index % 2 === daily.length % 2 || index === daily.length - 1 ? (
              <text key={row.date} x={x(index)} y={HEIGHT - 8} textAnchor="middle" fontSize="12" fill={palette.muted}>
                {dayjs(row.date).format("DD/MM")}
              </text>
            ) : null
          )}
          {current ? (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke={palette.muted} strokeDasharray="3 3" />
          ) : null}

          {SERIES.map((series) => {
            const color = palette[series.color];
            const line = daily.map((row, index) => `${x(index)},${y(row[series.key])}`).join(" ");
            const area = `${x(0)},${y(0)} ${line} ${x(daily.length - 1)},${y(0)}`;
            return (
              <g key={series.key}>
                <polygon points={area} fill={`url(#attempt-fill-${series.key})`} />
                <polyline points={line} fill="none" stroke={color} strokeWidth="2.75" strokeLinejoin="round" strokeLinecap="round" />
                {daily.map((row, index) => (
                  <circle
                    key={row.date}
                    cx={x(index)}
                    cy={y(row[series.key])}
                    r={active === index ? 6 : 4}
                    fill={palette.panel}
                    stroke={color}
                    strokeWidth="2.5"
                  />
                ))}
              </g>
            );
          })}

          {/* Vùng bắt chuột theo cột ngày */}
          {daily.map((row, index) => (
            <rect
              key={row.date}
              x={x(index) - span / daily.length / 2}
              y={PAD.top}
              width={span / daily.length}
              height={HEIGHT - PAD.top - PAD.bottom}
              fill="transparent"
              tabIndex={0}
              aria-label={`${dayjs(row.date).format("DD/MM")}: Thi thử ${row.practice}, Thi thật ${row.real}`}
              onMouseEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
            />
          ))}
        </svg>
        {current ? (
          <div
            className="attempt-chart__tip"
            style={{
              left: `${(x(active) / WIDTH) * 100}%`,
              top: `${(y(Math.max(current.practice, current.real)) / HEIGHT) * 100}%`,
            }}
          >
            <div className="attempt-chart__tipdate">{dayjs(current.date).format("DD/MM/YYYY")}</div>
            {SERIES.map((series) => (
              <div key={series.key} className="attempt-chart__key">
                <span className="attempt-chart__swatch" style={{ background: palette[series.color] }} />
                {series.label}: <strong>{current[series.key]}</strong>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </figure>
  );
}
