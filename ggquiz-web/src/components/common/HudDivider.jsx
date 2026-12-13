/** Đường phân cách ◇──◇ dưới tiêu đề trang; thuần trang trí. */
export default function HudDivider({ className = "" }) {
  return (
    <div className={`gg-divider ${className}`} aria-hidden="true">
      <span className="gg-divider__gem" />
    </div>
  );
}
