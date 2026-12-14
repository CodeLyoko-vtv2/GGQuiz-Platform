/**
 * Biểu tượng Trợ thủ linh thú: đầu dơi cơ khí. Cùng lưới 24×24 và nét 1.9 như bộ icon thanh điều hướng.
 * Rê chuột vào mục chứa nó thì mắt đỏ lên và hai cánh nhấp (styles/assistantScroll.css).
 */
function BatHeadIcon({ className = "h-5 w-5", ...props }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      className={`gg-bat-icon ${className}`}
      data-icon="bat"
      {...props}
    >
      <path className="gg-bat-icon__wing gg-bat-icon__wing--left" d="M5 10 1.5 7.5V15l2-1.5L5.5 17" strokeWidth="1.6" />
      <path className="gg-bat-icon__wing gg-bat-icon__wing--right" d="M19 10l3.5-2.5V15l-2-1.5-2 3.500" strokeWidth="1.6" />
      <path d="M7.5 9 7 3l3.500 4h3L17 3l-.5 6 .500 5.500-3 3.500h-4l-3-3.500Z" />
      <path className="gg-bat-icon__eye" d="m8.800 10.500 2.700 1.500-1 1.500-1.700-.800ZM15.200 10.500 12.500 12l1 1.500 1.700-.800Z" fill="currentColor" stroke="none" />
      <path d="m9.500 18 1 3.500 1-3.500ZM12.500 18l1 3.500 1-3.500Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default BatHeadIcon;
