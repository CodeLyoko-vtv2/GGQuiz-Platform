import { Globe, Lock } from "lucide-react";
import { t } from "../../i18n";

const OPTIONS = [
  { value: true, icon: Globe, get label() { return t("Công khai"); }, get hint() { return t("Ai xem hồ sơ cũng thấy"); } },
  { value: false, icon: Lock, get label() { return t("Riêng tư"); }, get hint() { return t("Chỉ mình bạn thấy"); } },
];

/** Hôm nay theo đồng hồ của máy, dạng "YYYY-MM-DD" cho thuộc tính max. */
function todayValue() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** Ngày sinh kèm lựa chọn công khai hay chỉ mình mình xem. */
function DobFields({ id, value, onChange, isPublic, onPublicChange, inputClassName, labelClassName }) {
  return (
    <div>
      <label htmlFor={id} className={labelClassName}>
        {t("Ngày sinh")}
      </label>
      <input
        id={id}
        name="dateOfBirth"
        type="date"
        autoComplete="bday"
        min="1900-01-01"
        max={todayValue()}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClassName}
      />
      <div role="radiogroup" aria-label={t("Ai được xem ngày sinh")} className="mt-2 grid grid-cols-2 gap-2">
        {OPTIONS.map((option) => {
          const active = isPublic === option.value;
          return (
            <button
              key={String(option.value)}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onPublicChange(option.value)}
              className={`flex items-start gap-2 border px-3 py-2 text-left transition ${
                active ? "border-gg-accent bg-gg-accent/10" : "border-gg-border hover:border-gg-accent/60"
              }`}
            >
              <option.icon className={`mt-0.5 h-4 w-4 shrink-0 ${active ? "text-gg-accent" : "text-gg-muted"}`} />
              <span>
                <span className="block text-sm font-bold text-gg-text">{option.label}</span>
                <span className="block text-xs text-gg-muted">{option.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default DobFields;
