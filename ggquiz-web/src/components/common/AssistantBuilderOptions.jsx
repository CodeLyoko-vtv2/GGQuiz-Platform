import { useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import {
  CARD_COUNTS,
  LEVELS,
  QUESTION_KINDS,
  TARGET_COUNTS,
  examChoiceOf,
  targetSlots,
  toggleKind,
  withExamChoice,
} from "../../domain/assistantOptions";
import { ALL_LANGUAGES, sortByName } from "../../data/languages";
import { CompactChip as Chip, CompactRow } from "../exams/meta/ChoiceField";
import { DurationField, GradeField, QuestionCountField, SubjectField } from "../exams/meta/ExamMetaFields";
import { t } from "../../i18n";

const languageOptions = () =>
  sortByName(ALL_LANGUAGES).map(({ code, name }) => ({ value: code, label: name }));

function Row({ label, children }) {
  return (
    <CompactRow label={label} role="group" aria-label={label}>
      <div className="flex flex-wrap gap-1">{children}</div>
    </CompactRow>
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
            {option.label ?? t(option)}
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

const TEXT_INPUT =
  "w-full min-w-0 border border-gg-accent/30 bg-transparent px-1.5 py-1 text-xs outline-none focus:border-gg-accent";

function ExamOptions({ value, onChange }) {
  const choice = (key) => ({
    choice: examChoiceOf(value, key),
    onChange: (next) => onChange(withExamChoice(value, key, next)),
  });
  return (
    <>
      <CompactRow label={t("Tên")} as="label">
        <input
          type="text"
          value={value.title || ""}
          maxLength={200}
          onChange={(event) => onChange({ ...value, title: event.target.value })}
          placeholder={t("Tên bí kíp")}
          aria-label={t("Tên bí kíp")}
          className={TEXT_INPUT}
        />
      </CompactRow>
      <CompactRow label={t("Mô tả")} as="label">
        <textarea
          value={value.description || ""}
          maxLength={500}
          rows={2}
          onChange={(event) => onChange({ ...value, description: event.target.value })}
          placeholder={t("Mô tả bí kíp")}
          aria-label={t("Mô tả bí kíp")}
          className={`${TEXT_INPUT} resize-y`}
        />
      </CompactRow>
      <GradeField size="sm" {...choice("grade")} />
      <SubjectField size="sm" {...choice("subject")} />
      <DurationField size="sm" {...choice("duration")} />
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
      <QuestionCountField {...choice("count")} />
    </>
  );
}

/** Thanh tùy chọn nhanh phía trên ô nhập của Siêu thú hộ mệnh khi đang tạo học phần / đề thi. */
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
        <div className="max-h-72 space-y-1.5 overflow-y-auto border-t border-gg-accent/20 p-2">
          <Fields value={value} onChange={onChange} />
        </div>
      ) : null}
    </div>
  );
}

export default AssistantBuilderOptions;
