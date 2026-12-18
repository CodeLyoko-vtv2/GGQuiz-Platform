// Bùa Đóng Băng Trứng: lá bùa giấy treo dây, giữa là bông tuyết. Màu băng cố định ở styles/shop.css (.gg-charm),
// giống các vật phẩm khác của cửa hàng (hình không đổi theo phong cách).
function CharmArt({ className = "" }) {
  return (
    <svg viewBox="0 0 48 64" className={`gg-charm ${className}`} aria-hidden="true" focusable="false">
      <path className="gg-charm__cord" d="M24 1v9" />
      <circle className="gg-charm__ring" cx="24" cy="11" r="3" />
      <path className="gg-charm__paper" d="M9 14h30v40l-7.5-4-7.5 4-7.5-4L9 54z" />
      <path className="gg-charm__trim" d="M13 18h22M13 49h22" />
      <g className="gg-charm__flake" transform="translate(24 34)">
        <path d="M0-11V11M-9.5-5.5 9.5 5.5M-9.5 5.5 9.5-5.5" />
        <path d="M-3-8 0-5 3-8M-3 8 0 5 3 8M-8.4-1.5-4.3-2.5-5.4-6.6M8.4 1.5 4.3 2.5 5.4 6.6M-8.4 1.5-4.3 2.5-5.4 6.6M8.4-1.5 4.3-2.5 5.4-6.6" />
      </g>
    </svg>
  );
}

export default CharmArt;
