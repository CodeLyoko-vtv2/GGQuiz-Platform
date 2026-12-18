import LanguageSelectDropdown from "../LanguageSelectDropdown";
import { MAX_TARGET_LANGUAGES } from "../../domain/cardLanguages";
import { getLanguageLabel } from "../../data/languages";
import { t } from "../../i18n";

const COUNTS = Array.from({ length: MAX_TARGET_LANGUAGES }, (_, i) => i + 1);

function StepTitle({ number, children }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-wider text-gray-500 uppercase">
      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-purple-100 text-[11px] text-purple-700">
        {number}
      </span>
      {children}
    </p>
  );
}

function LanguageField({ label, value, ...props }) {
  return (
    <div className="flex min-w-0 rounded-xl border border-gray-200">
      <LanguageSelectDropdown
        value={value}
        placeholder={t("Chọn ngôn ngữ")}
        ariaLabel={`${label}: ${getLanguageLabel(value, { placeholder: t("chưa chọn") })}`}
        {...props}
      />
    </div>
  );
}

/** Ba bước chọn ngôn ngữ của học phần: nguồn, số lượng ngôn ngữ đích và từng ngôn ngữ đích. */
function SetLanguageSteps({
  source,
  targets,
  onSourceChange,
  onCountChange,
  onTargetChange,
  hasHiddenDefinitions = false,
}) {
  const count = targets.length;

  return (
    <section
      aria-label={t("Ngôn ngữ của bộ thẻ")}
      className="relative z-10 mb-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <StepTitle number={1}>{t("Ngôn ngữ nguồn")}</StepTitle>
          <LanguageField label={t("Ngôn ngữ nguồn")} value={source} onChange={onSourceChange} />
        </div>
        <div>
          <StepTitle number={2}>{t("Số lượng ngôn ngữ đích")}</StepTitle>
          <div role="group" aria-label={t("Số lượng ngôn ngữ đích")} className="flex gap-2">
            {COUNTS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onCountChange(value)}
                aria-pressed={count === value}
                className={`h-[46px] w-12 rounded-xl border text-sm font-bold transition ${
                  count === value
                    ? "border-purple-600 bg-purple-600 text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:border-purple-300 hover:bg-purple-50"
                }`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4">
        <StepTitle number={3}>{t("Các ngôn ngữ đích")}</StepTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {targets.map((code, index) => (
            <div key={index} className="min-w-0">
              <p className="mb-1 text-xs font-semibold text-gray-500">{t("Ngôn ngữ đích")}{" "}{index + 1}</p>
              <LanguageField
                label={t("Ngôn ngữ đích {value}", { value: index + 1 })}
                value={code}
                onChange={(next) => onTargetChange(index, next)}
                disabledCodes={targets.filter((other, i) => other && i !== index)}
                align={index % 2 ? "right" : "left"}
              />
            </div>
          ))}
        </div>
      </div>

      {hasHiddenDefinitions ? (
        <p role="status" className="mt-3 text-xs font-semibold text-amber-600">
          {t("Định nghĩa ở các cột đã bỏ sẽ bị xóa khi bạn lưu. Tăng lại số lượng nếu muốn giữ.")}
        </p>
      ) : null}
    </section>
  );
}

export default SetLanguageSteps;
