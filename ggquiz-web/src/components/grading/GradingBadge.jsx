const TONES = {
  neutral: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-gg-muted",
  info: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  warning: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  success: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  danger: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  accent: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
};

/** Nhãn trạng thái nhỏ dùng ở khu vực Chấm thi và Kết quả thi. */
function GradingBadge({ label, tone = "neutral" }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-bold whitespace-nowrap ${TONES[tone] || TONES.neutral}`}>
      {label}
    </span>
  );
}

export default GradingBadge;
