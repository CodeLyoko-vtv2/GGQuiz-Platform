import { t } from "../../../i18n";

/** Dòng nhắc chung của màn cắt cảnh và bảng thông báo: cả hai đều chờ người chơi bấm. */
export default function ContinueHint() {
  return (
    <span className="gg-duel-cut__hint">
      {t("Bấm để tiếp tục")}
      <span aria-hidden="true">
        <kbd>Space</kbd> / <kbd>Enter</kbd>
      </span>
    </span>
  );
}
