import Padlock from "../shop/Padlock";
import { definitionName } from "../../domain/cardLanguages";
import { t } from "../../i18n";

/** Chọn một định nghĩa để học khi chế độ 1:N còn khóa; ô "Tất cả" mở hộp mở khóa. */
function DefinitionPicker({ targets, index, onChoose, onUnlock }) {
  return (
    <div role="group" aria-label={t("Định nghĩa đang học")} className="mb-2 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-semibold text-gg-muted">{t("Học 1:1 với:")}</span>
      {targets.map((code, value) => (
        <button
          key={value}
          type="button"
          data-sfx
          data-card-control
          aria-pressed={index === value}
          onClick={() => onChoose(value)}
          className={`border px-3 py-1 font-semibold transition ${
            index === value
              ? "border-gg-accent bg-gg-accent text-gg-on-accent"
              : "border-gg-border text-gg-text hover:border-gg-accent"
          }`}
        >
          {definitionName(code, value, targets.length)}
        </button>
      ))}
      <button
        type="button"
        data-sfx
        data-card-control
        onClick={onUnlock}
        title={t("Mở khóa chế độ 1:N để học tất cả định nghĩa cùng lúc")}
        className="flex items-center gap-1.5 border border-dashed border-gg-accent/60 px-3 py-1 font-semibold text-gg-muted hover:text-gg-text"
      >
        <Padlock className="gg-padlock--mini h-4 w-4" />
        {t("Tất cả (1:N)")}
      </button>
    </div>
  );
}

export default DefinitionPicker;
