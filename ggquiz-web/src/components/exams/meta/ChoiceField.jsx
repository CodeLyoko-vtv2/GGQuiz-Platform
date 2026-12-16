import { useRef } from "react";
import SelectDropdown from "../../SelectDropdown";
import { OTHER } from "../../../domain/examMeta";
import { t } from "../../../i18n";

const INPUT_MD =
  "mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200";
const INPUT_SM = "mt-1 w-full min-w-0 border border-gg-accent/30 bg-transparent px-1.5 py-1 text-xs outline-none focus:border-gg-accent";

/** Nút chọn nhỏ của khung Tạo tự động (aria-pressed = đang chọn). */
export function CompactChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`border px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition ${
        active
          ? "border-gg-accent bg-gg-accent text-gg-on-accent"
          : "border-gg-accent/30 text-gg-text hover:border-gg-accent"
      }`}
    >
      {children}
    </button>
  );
}

/** Một hàng nhãn + nội dung của khung Tạo tự động. */
export function CompactRow({ label, children, as: Tag = "div", ...props }) {
  return (
    <Tag className="flex items-start gap-2" {...props}>
      <span className="w-14 shrink-0 pt-1 text-[11px] font-bold text-gg-muted">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </Tag>
  );
}

/**
 * Bộ chọn có kiểm soát với mục "Khác" mở ô tự nhập. Giá trị là `{ option, custom }` (domain/examMeta.js).
 *
 * - `variant="select"`: dropdown của GGQuiz (form Tạo / Chỉnh sửa bí kíp).
 * - `variant="native"`: <select> nhỏ gọn của trình duyệt (khung Tạo tự động; menu không bị khung cuộn cắt).
 * - `variant="chips"`: dãy nút chọn một; bấm lại nút đang chọn thì bỏ chọn (`clearTo`).
 */
function ChoiceField({
  label,
  options,
  choice,
  onChange,
  variant = "select",
  placeholder = "",
  clearTo = null,
  customLabel,
  customPlaceholder = "",
  customType = "text",
  customMin,
  customMax,
  customMaxLength,
  className = "",
}) {
  // Chỉ tự đưa con trỏ vào ô nhập khi người dùng vừa chọn "Khác", không phải lúc tải trang
  const focusCustomRef = useRef(false);
  const option = choice?.option ?? "";
  const compact = variant !== "select";

  const pick = (next) => {
    focusCustomRef.current = next === OTHER;
    onChange({ option: next, custom: next === OTHER ? choice?.custom || "" : "" });
  };

  const customInput =
    option === OTHER ? (
      <input
        type={customType}
        inputMode={customType === "number" ? "numeric" : undefined}
        min={customMin}
        max={customMax}
        maxLength={customMaxLength}
        ref={(el) => {
          if (!el || !focusCustomRef.current) return;
          focusCustomRef.current = false;
          // Chờ menu trả focus về nút xong rồi mới chuyển sang ô nhập
          requestAnimationFrame(() => el.focus());
        }}
        value={choice?.custom || ""}
        onChange={(event) => onChange({ option: OTHER, custom: event.target.value })}
        placeholder={customPlaceholder}
        aria-label={customLabel || t("Nhập {label} khác", { label: String(label).toLowerCase() })}
        className={compact ? INPUT_SM : INPUT_MD}
      />
    ) : null;

  if (variant === "chips") {
    return (
      <CompactRow label={label} role="group" aria-label={label} className={className}>
        <div className="flex flex-wrap gap-1">
          {options.map((item) => (
            <CompactChip
              key={item.id}
              active={option === item.id}
              onClick={() => (option === item.id && clearTo !== null ? onChange({ option: clearTo, custom: "" }) : pick(item.id))}
            >
              {item.label}
            </CompactChip>
          ))}
        </div>
        {customInput}
      </CompactRow>
    );
  }

  if (variant === "native") {
    return (
      <CompactRow label={label} as="label" className={className}>
        <select
          value={option}
          onChange={(event) => pick(event.target.value)}
          className="w-full min-w-0 border border-gg-accent/30 px-1.5 py-1 text-xs outline-none focus:border-gg-accent"
        >
          {options.some((item) => item.id === option) ? null : <option value={option}>{placeholder}</option>}
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        {customInput}
      </CompactRow>
    );
  }

  return (
    <div className={className}>
      <span className="mb-1.5 block text-sm font-semibold text-gray-700">{label}</span>
      <SelectDropdown ariaLabel={label} options={options} value={option} onChange={pick} placeholder={placeholder} />
      {customInput}
    </div>
  );
}

export default ChoiceField;
