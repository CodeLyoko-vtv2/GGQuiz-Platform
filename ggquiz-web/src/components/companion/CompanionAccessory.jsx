// Phụ kiện trang trí đội / quàng cho Siêu thú (vật phẩm cửa hàng). Vẽ bằng SVG để hợp mọi loài và mọi cỡ.
function CompanionAccessory({ id }) {
  if (id === "acc_crown") {
    return (
      <svg className="gg-acc gg-acc--crown" viewBox="0 0 64 40" aria-hidden="true">
        <path d="M6 34 10 10 22 24 32 4 42 24 54 10 58 34Z" fill="#fbbf24" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
        <rect x="6" y="31" width="52" height="7" rx="2" fill="#f59e0b" stroke="#92400e" strokeWidth="2.5" />
        <circle cx="32" cy="22" r="4" fill="#ef4444" />
        <circle cx="18" cy="26" r="2.6" fill="#38bdf8" />
        <circle cx="46" cy="26" r="2.6" fill="#38bdf8" />
      </svg>
    );
  }
  if (id === "acc_halo") {
    return (
      <svg className="gg-acc gg-acc--halo" viewBox="0 0 80 24" aria-hidden="true">
        <ellipse cx="40" cy="12" rx="32" ry="7" fill="none" stroke="#fef08a" strokeWidth="5" />
        <ellipse cx="40" cy="12" rx="32" ry="7" fill="none" stroke="#fff" strokeWidth="1.5" />
      </svg>
    );
  }
  if (id === "acc_scarf") {
    return (
      <svg className="gg-acc gg-acc--scarf" viewBox="0 0 80 48" aria-hidden="true">
        <path d="M8 10C24 18 56 18 72 10L70 20C54 28 26 28 10 20Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2" />
        <path className="gg-acc__tail" d="M58 20 74 44 64 44 52 24Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
      </svg>
    );
  }
  return null;
}

export default CompanionAccessory;
