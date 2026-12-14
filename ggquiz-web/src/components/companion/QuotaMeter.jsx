/** Thanh lượt hỏi "15/20" của trợ thủ. */
function QuotaMeter({ label, used, limit }) {
  return (
    <div>
      <p className="flex justify-between text-xs font-semibold text-gg-muted">
        <span>{label}</span>
        <span className="font-mono">
          {Math.min(used, limit)}/{limit}
        </span>
      </p>
      <div className="gg-quota">
        <span style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
      </div>
    </div>
  );
}

export default QuotaMeter;
