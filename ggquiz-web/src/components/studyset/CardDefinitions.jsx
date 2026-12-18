import SpeakButton from "../SpeakButton";
import { definitionLabel, definitionName, speechLang } from "../../domain/cardLanguages";
import { t } from "../../i18n";

/**
 * Các định nghĩa của một thẻ nhiều ngôn ngữ: mỗi ngôn ngữ có nhãn và nút loa riêng.
 * `data-card-control` để phím cách trên nút loa không điều khiển xấp bài phía trên.
 * `renderImage(index)`: ảnh nhỏ của định nghĩa đó, nếu có.
 */
function CardDefinitions({ definitions, targets, renderImage }) {
  const count = targets.length;
  return (
    <ul className="space-y-3">
      {targets.map((code, index) => (
        <li key={index} className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wide text-gray-400 uppercase">
              {definitionName(code, index, count)}
            </p>
            <p className="break-words text-gray-700">{definitions[index] || "—"}</p>
          </div>
          {renderImage?.(index)}
          <span data-card-control onKeyDown={(event) => event.stopPropagation()}>
            <SpeakButton
              text={definitions[index]}
              lang={speechLang(code)}
              label={t("Phát âm thanh: {definitionLabel}", { definitionLabel: definitionLabel(code, index, count) })}
              className="h-8 w-8"
              iconClassName="h-3.5 w-3.5"
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

export default CardDefinitions;
