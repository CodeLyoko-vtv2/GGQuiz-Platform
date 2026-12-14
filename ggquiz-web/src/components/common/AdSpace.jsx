import { t } from "../../i18n";

/** Ô giữ chỗ quảng cáo (chưa nối Google AdSense): Đại sảnh và tab Quảng Cáo của cửa hàng. */
function AdSpace({ className = "" }) {
  return (
    <div
      className={`gg-cut flex items-center justify-center border-2 border-dashed border-gg-accent/35 bg-gg-surface px-5 py-10 text-center ${className}`}
    >
      <div>
        <p className="text-xs font-bold tracking-[0.2em] text-gg-muted uppercase">Ad Space</p>
        <p className="mt-2 text-sm font-semibold text-gg-muted">{t("Không gian Quảng cáo")}</p>
      </div>
    </div>
  );
}

export default AdSpace;
