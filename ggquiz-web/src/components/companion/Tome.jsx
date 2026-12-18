/** Cổ thư (Fantasy) hoặc cuộn dữ liệu năng lượng (Valorant) làm chỗ đứng cho Siêu thú. */
function Tome() {
  return (
    <svg viewBox="0 0 120 48" className="gg-tome" aria-hidden="true" focusable="false">
      <path className="gg-tome__cover" d="M4 20 60 30l56-10v14L60 46 4 34Z" />
      <path className="gg-tome__page" d="M8 16c18-8 36-7 52 4v18C44 28 26 27 8 34Z" />
      <path className="gg-tome__page" d="M112 16c-18-8-36-7-52 4v18c16-10 34-11 52-4Z" />
      <path className="gg-tome__ink" d="M17 20c10-3 21-2 33 3M17 26c10-3 21-2 33 3M70 23c12-5 23-6 33-3M70 29c12-5 23-6 33-3" />
      <path className="gg-tome__rune" d="m60 6 5 7-5 7-5-7Z" />
    </svg>
  );
}

export default Tome;
