/**
 * Lớp khóa phủ lên một tính năng chưa mở: lưới laser (Valorant) hoặc xích sắt bắt chéo (Fantasy).
 * Phần tử cha phải có `position: relative`. Bấm vào mở hộp mở khóa.
 */
import { t } from "../../i18n";
import { FEATURE_INFO } from "../../domain/shop";
import useFeatureLock from "../../hooks/useFeatureLock";
import Padlock from "./Padlock";

export function LockArt() {
  return (
    <span className="gg-lock__art" aria-hidden="true">
      <span className="gg-lock__grid" />
      <span className="gg-lock__scan" />
      <span className="gg-lock__chain gg-lock__chain--a" />
      <span className="gg-lock__chain gg-lock__chain--b" />
    </span>
  );
}

function FeatureLockOverlay({ feature, className = "" }) {
  const { locked, open } = useFeatureLock(feature);
  if (!locked) return null;
  const name = t(FEATURE_INFO[feature].name);

  return (
    <button
      type="button"
      data-sfx
      data-card-control
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        open();
      }}
      aria-label={t("Đang khóa: {name}. Bấm để mở khóa", { name })}
      className={`gg-lock ${className}`}
    >
      <LockArt />
      <span className="gg-lock__seal">
        <Padlock className="h-14 w-14" />
        <span className="gg-lock__label">{t("Bấm để mở khóa")}</span>
      </span>
    </button>
  );
}

export default FeatureLockOverlay;
