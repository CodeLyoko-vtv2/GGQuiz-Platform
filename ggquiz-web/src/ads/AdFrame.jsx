import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { AD_CONFIG } from "./adConfig";
import { adProvider } from "./providers";
import useAdCountdown from "./useAdCountdown";
import { t } from "../i18n";

/** Khung chung của mọi quảng cáo: nhãn, nội dung của nhà cung cấp, đếm ngược rồi "Bỏ qua quảng cáo". */
function AdFrame({ ad, onSkip }) {
  const left = useAdCountdown(AD_CONFIG.skipAfterSeconds);
  const skipRef = useRef(null);
  const ready = left === 0;
  const Creative = adProvider.Creative;

  useEffect(() => {
    if (ready) skipRef.current?.focus({ preventScroll: true });
  }, [ready]);

  return (
    <div className="gg-ad gg-dialog">
      <p className="gg-ad__label">{t("Quảng cáo")}</p>
      <Creative ad={ad} />
      <div className="gg-ad__foot">
        <Link to="/shop?tab=vip" className="gg-ad__vip">
          {t("Gói VIP giúp bạn học không quảng cáo")}
        </Link>
        <button
          ref={skipRef}
          type="button"
          className="gg-btn-primary px-4 py-2 text-sm"
          disabled={!ready}
          onClick={onSkip}
        >
          {ready ? t("Bỏ qua quảng cáo") : t("Bỏ qua sau {seconds} giây", { seconds: left })}
        </button>
      </div>
    </div>
  );
}

export default AdFrame;
