/** Đồng GGCoin vàng. Vẽ bằng SVG nên sắc nét ở mọi cỡ; màu cố định như tranh lá bài. */
function Coin({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`gg-coin shrink-0 ${className}`}>
      <circle cx="16" cy="16" r="15" className="gg-coin__rim" />
      <circle cx="16" cy="16" r="11.5" className="gg-coin__face" />
      <path d="M20.5 11.5A6.4 6.4 0 1 0 22.4 16H16.5" className="gg-coin__mark" />
      <path d="M7 11a10 10 0 0 1 7-6" className="gg-coin__shine" />
    </svg>
  );
}

export default Coin;
