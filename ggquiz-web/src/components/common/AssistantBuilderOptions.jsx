import { useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import {
  CARD_COUNTS,
  DURATIONS,
  EXAM_GRADES,
  LEVELS,
  QUESTION_COUNTS,
  QUESTION_KINDS,
  TARGET_COUNTS,
  targetSlots,
  toggleKind,
} from "../../domain/assistantOptions";
import { ALL_LANGUAGES, sortByName } from "../../data/languages";
import { gradeLabel } from "../../domain/dataLabels";
import { t } from "../../i18n";

const languageOptions = () =>
  sortByName(ALL_LANGUAGES).map(({ code, name }) => ({ value: code, label: name }));

function Chip({ active, onClick, children }) {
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

function Row({ label, children }) {
  return (
    <div role="group" aria-label={label} className="flex items-start gap-2">
      <span className="w-14 shrink-0 pt-1 text-[11px] font-bold text-gg-muted">{label}</span>
      <div className="flex min-w-0 flex-1 flex-wrap gap-1">{children}</div>
    </div>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-2">
      <span className="w-14 shrink-0 text-[11px] font-bold text-gg-muted">{label}</span>
      <select
        value={value || ""}
        onChange={(event) => onChange(event.target.value || undefined)}
        className="min-w-0 flex-1 border border-gg-accent/30 px-1.5 py-1 text-xs outline-none focus:border-gg-accent"
      >
        <option value="">{t("Tự chọn")}</option>
        {options.map((option) => (
          <option key={option.value ?? option} value={option.value ?? option}>
            {option.label ?? gradeLabel(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

// Bấm lại số đang chọn thì bỏ chọn
const toggleValue = (value, key, next) => ({ ...value, [key]: value[key] === next ? undefined : next });

function StudySetOptions({ value, onChange }) {
  const languages = languageOptions();
  const slots = Array.from(
    { length: targetSlots(value) },
    (_, i) => value.targetLanguages?.[i] || ""
  );
  const setTarget = (index, code) =>
    onChange({
      ...value,
      targetLanguages: Array.from({ length: Math.max(slots.length, index + 1) }, (_, i) =>
        i === index ? code || "" : slots[i] || ""
      ),
    });

  return (
    <>
      <Select
        label={t("Nguồn")}
        value={value.sourceLanguage}
        options={languages}
        onChange={(sourceLanguage) => onChange({ ...value, sourceLanguage })}
      />
      <Row label={t("Số đích")}>
        {TARGET_COUNTS.map((count) => (
          <Chip
            key={count}
            active={value.targetCount === count}
            onClick={() => onChange(toggleValue(value, "targetCount", count))}
          >
            {count}
          </Chip>
        ))}
      </Row>
      {slots.map((code, index) => (
        <Select
          key={index}
          label={slots.length > 1 ? t("Đích {value}", { value: index + 1 }) : t("Đích")}
          value={code}
          // Ngôn ngữ đã chọn ở ô khác thì không chọn lại được
          options={languages.filter(
            (option) => option.value === code || !slots.includes(option.value)
          )}
          onChange={(next) => setTarget(index, next)}
        />
      ))}
      <Select
        label={t("Trình độ")}
        value={value.level}
        options={LEVELS}
        onChange={(level) => onChange({ ...value, level })}
      />
      <Row label={t("Số thẻ")}>
        {CARD_COUNTS.map((count) => (
          <Chip key={count} active={value.count === count} onClick={() => onChange(toggleValue(value, "count", count))}>
            {count}
          </Chip>
        ))}
      </Row>
    </>
  );
}

function ExamOptions({ value, onChange }) {
  return (
    <>
      <Select
        label={t("Khối / Lớp")}
        value={value.grade}
        options={EXAM_GRADES}
        onChange={(grade) => onChange({ ...value, grade })}
      />
      <Row label={t("Thời gian")}>
        {DURATIONS.map((duration) => (
          <Chip
            key={duration}
            active={value.duration === duration}
            onClick={() => onChange(toggleValue(value, "duration", duration))}
          >
            {duration}′
          </Chip>
        ))}
      </Row>
      <Row label={t("Dạng câu")}>
        {QUESTION_KINDS.map((kind) => (
          <Chip
            key={kind.id}
            active={Boolean(value.kinds?.includes(kind.id))}
            onClick={() => onChange(toggleKind(value, kind.id))}
          >
            {kind.label}
          </Chip>
        ))}
      </Row>
      <Row label={t("Số câu")}>
        {QUESTION_COUNTS.map((count) => (
          <Chip key={count} active={value.count === count} onClick={() => onChange(toggleValue(value, "count", count))}>
            {count}
          </Chip>
        ))}
      </Row>
    </>
  );
}

/** Thanh tùy chọn nhanh phía trên ô nhập của Trợ thủ linh thú khi đang tạo học phần / đề thi. */
function AssistantBuilderOptions({ tool, value = {}, onChange }) {
  const [open, setOpen] = useState(true);
  const Fields = tool === "exam" ? ExamOptions : StudySetOptions;
  return (
    <div className="mb-2 border border-gg-accent/25">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-2 py-1.5 text-[11px] font-bold text-gg-muted hover:text-gg-accent"
      >
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {t("Tùy chọn nhanh (không bắt buộc)")}
        </span>
        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
      </button>
      {open ? (
        <div className="max-h-56 space-y-1.5 overflow-y-auto border-t border-gg-accent/20 p-2">
          <Fields value={value} onChange={onChange} />
        </div>
      ) : null}
    </div>
  );
}

export default AssistantBuilderOptions;
