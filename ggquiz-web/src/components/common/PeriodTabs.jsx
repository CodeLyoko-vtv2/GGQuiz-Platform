// Nhóm nút chọn một trong vài giai đoạn (Mọi thời đại / Tuần này / Thịnh hành 7 ngày). Kiểu ở .gg-period
// (styles/leaderboard.css). `options`: [{ id, label }].
function PeriodTabs({ options, value, onChange, label }) {
  return (
    <div className="gg-period" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={value === option.id}
          className="gg-period__tab"
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default PeriodTabs;
