import useAccountActions from "../../hooks/useAccountActions";
import { t } from "../../i18n";

/** Túi vàng buộc dây, có đồng xu ló ra: biểu tượng bên trái nút "Nạp tiền". Màu cố định như tranh. */
function MoneyBag({ className = "" }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="gg-bag-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff1b0" />
          <stop offset="0.45" stopColor="#f2b52a" />
          <stop offset="1" stopColor="#b4690a" />
        </linearGradient>
        <linearGradient id="gg-bag-tie" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a5c" />
          <stop offset="1" stopColor="#b8321a" />
        </linearGradient>
      </defs>
      {/* Thân túi */}
      <path
        d="M14 13c-6 4-10 10-10 16 0 6 6 8 16 8s16-2 16-8c0-6-4-12-10-16z"
        fill="url(#gg-bag-body)"
        stroke="#6b3a00"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Miệng túi và dây buộc */}
      <path d="M13 6c2 2 4 3 7 3s5-1 7-3l-2 7H15z" fill="url(#gg-bag-body)" stroke="#6b3a00" strokeWidth="1.6" strokeLinejoin="round" />
      <rect x="12.5" y="11.5" width="15" height="3.6" rx="1.8" fill="url(#gg-bag-tie)" stroke="#6b1d0c" strokeWidth="1.2" />
      {/* Dấu GGCoin dập nổi */}
      <circle cx="20" cy="26" r="6.2" fill="#ffd34d" stroke="#a86a05" strokeWidth="1.4" />
      <path d="M22.6 23.6a3.6 3.6 0 1 0 1 2.6h-3.3" fill="none" stroke="#a86a05" strokeWidth="1.7" strokeLinecap="round" />
      {/* Ánh sáng */}
      <path d="M9 24c1-4 3-7 6-9" fill="none" stroke="#fffbe6" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

/** "Nạp tiền" đứng đầu cụm nút bên phải thanh đầu trang: viên thuốc vàng kim lấp lánh, mở luồng nạp GGCoin. */
function TopUpButton({ compact = false }) {
  const { openTopUp } = useAccountActions();
  return (
    <button
      type="button"
      data-sfx="hover"
      onClick={openTopUp}
      title={t("Nạp GGCoin")}
      aria-label={t("Nạp GGCoin")}
      className="gg-topup-btn"
    >
      <MoneyBag className="gg-topup-btn__bag" />
      <span className={`gg-topup-btn__label ${compact ? "max-2xl:hidden" : "max-lg:hidden"}`}>{t("Nạp tiền")}</span>
      {/* Lấp lánh: ba ngôi sao nhỏ nhấp nháy lệch nhịp */}
      <span className="gg-topup-btn__spark" style={{ "--i": 0 }} aria-hidden="true" />
      <span className="gg-topup-btn__spark" style={{ "--i": 1 }} aria-hidden="true" />
      <span className="gg-topup-btn__spark" style={{ "--i": 2 }} aria-hidden="true" />
    </button>
  );
}

export default TopUpButton;
