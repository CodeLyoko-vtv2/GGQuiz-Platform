import { LockArt } from "../shop/FeatureLockOverlay";
import Padlock from "../shop/Padlock";
import { t } from "../../i18n";

/**
 * Lớp khóa của một chặng chưa mở, cùng hiệu ứng với khóa Trò chơi: rào chắn laser (Valorant) hoặc xích
 * phong ấn (Fantasy). Chỉ để nhìn (không bắt chuột), phần tử cha cần `position: relative`.
 * `compact`: chỉ còn ổ khóa nhỏ (huy hiệu trên bản đồ).
 */
function StageLock({ compact = false, label = t("Hoàn thành chặng trước để mở khóa") }) {
  return (
    <span className={`gg-lock gg-stagelock ${compact ? "gg-stagelock--compact" : ""}`} aria-hidden="true">
      <LockArt />
      <span className="gg-lock__seal">
        <Padlock className={compact ? "h-6 w-6" : "h-8 w-8"} />
        {compact ? null : <span className="gg-lock__label">{label}</span>}
      </span>
    </span>
  );
}

export default StageLock;
