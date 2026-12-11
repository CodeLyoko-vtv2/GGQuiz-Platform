import SpeakButton from "../SpeakButton";
import { definitionLabel, definitionName, speechLang } from "../../domain/cardLanguages";

/**
 * Các định nghĩa của một thẻ nhiều ngôn ngữ: mỗi ngôn ngữ có nhãn và nút loa riêng.
 * `data-card-control` để phím cách trên nút loa không lật thẻ phía sau.
 */
function CardDefinitions({ definitions, targets, large = false }) {
  const count = targets.length;
  return (
    <ul className={large ? "w-full space-y-2 text-left" : "space-y-3"}>
      {targets.map((code, index) => (
        <li key={index} className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wide text-gray-400 uppercase">
              {definitionName(code, index, count)}
            </p>
            <p
              className={`break-words ${
                large ? "text-xl font-semibold text-gray-900 sm:text-2xl" : "text-gray-700"
              }`}
            >
              {definitions[index] || "—"}
            </p>
          </div>
          <span data-card-control onKeyDown={(event) => event.stopPropagation()}>
            <SpeakButton
              text={definitions[index]}
              lang={speechLang(code)}
              label={`Phát âm thanh: ${definitionLabel(code, index, count)}`}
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
