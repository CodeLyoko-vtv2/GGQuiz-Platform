import { useId, useState } from "react";
import { convertTenToPoints } from "../../domain/examScoringEngine";
import { parseTenInput } from "../../domain/gradingSheet";
import { formatPoints } from "../../utils/scoreFormat";
import { t } from "../../i18n";

const asText = (value) => (value === null || value === undefined ? "" : String(value));

/** Ô nhập điểm thang 10, hiện ngay điểm quy đổi theo trọng số thật của câu. */
function ScoreInput({ value, maxPoints, disabled = false, onChange }) {
  const id = useId();
  const [text, setText] = useState(() => asText(value));
  const [seen, setSeen] = useState(value);

  // Điểm đổi từ bên ngoài (áp dụng gợi ý, tải lại) thì cập nhật ô nhập
  if (value !== seen) {
    setSeen(value);
    if (parseTenInput(text) !== value) setText(asText(value));
  }

  const typed = Number(text.replace(",", "."));
  const outOfRange = typed > 10 || typed < 0;
  const converted = convertTenToPoints(value, maxPoints);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-bold">
        {t("Điểm chấm (thang 10)")}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={text}
          disabled={disabled}
          placeholder="0 – 10"
          onChange={(event) => {
            setText(event.target.value);
            onChange(parseTenInput(event.target.value));
          }}
          onBlur={() => setText(asText(value))}
          className="w-24 border-2 border-indigo-200 px-2 py-2 text-center text-2xl font-black outline-none focus:border-indigo-500 disabled:opacity-60 dark:border-indigo-500/40"
        />
        <p className="text-sm font-bold" aria-live="polite">
          → {converted === null ? "—" : formatPoints(converted)}{" "}{t("/ {formatPoints} điểm", { formatPoints: formatPoints(maxPoints) })}
        </p>
      </div>
      {outOfRange ? (
        <p role="alert" className="mt-1 text-xs font-semibold text-rose-600">
          {t("Điểm chấm nằm trong khoảng 0 đến 10.")}
        </p>
      ) : null}
    </div>
  );
}

export default ScoreInput;
