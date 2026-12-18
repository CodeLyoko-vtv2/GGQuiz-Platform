/**
 * Môn học, Khối / Lớp, Thời gian và Số câu của bí kíp: một nguồn danh sách (domain/examMeta.js) cho cả form
 * Tạo / Chỉnh sửa bí kíp (`size="md"`) lẫn khung Tạo tự động (`size="sm"`).
 */
import ChoiceField from "./ChoiceField";
import {
  ANY,
  DURATION_PRESETS,
  GRADE_MAX_LENGTH,
  GRADE_PRESETS,
  MAX_DURATION,
  MAX_QUESTION_COUNT,
  MIN_DURATION,
  MIN_QUESTION_COUNT,
  OTHER,
  QUESTION_COUNT_PRESETS,
  SUBJECT_MAX_LENGTH,
  SUBJECT_PRESETS,
} from "../../../domain/examMeta";
import { gradeLabel, subjectLabel } from "../../../domain/dataLabels";
import { t } from "../../../i18n";

const otherLabel = () => t("Khác");

const gradeOptions = () =>
  GRADE_PRESETS.map((id) => ({ id, label: id === ANY ? t("Tự chọn") : id === OTHER ? otherLabel() : gradeLabel(id) }));

const subjectOptions = () =>
  SUBJECT_PRESETS.map((id) => ({ id, label: id === OTHER ? otherLabel() : subjectLabel(id) }));

const numberOptions = (presets, format) => [
  ...presets.map((value) => ({ id: String(value), label: format(value) })),
  { id: OTHER, label: otherLabel() },
];

export function GradeField({ choice, onChange, size = "md", className }) {
  return (
    <ChoiceField
      label={t("Khối / Lớp")}
      options={gradeOptions()}
      choice={choice}
      onChange={onChange}
      variant={size === "sm" ? "native" : "select"}
      customMaxLength={GRADE_MAX_LENGTH}
      customLabel={t("Nhập khối / lớp khác")}
      customPlaceholder={t("VD: Tiếng Anh giao tiếp, Luyện thi THPT...")}
      className={className}
    />
  );
}

export function SubjectField({ choice, onChange, size = "md", className }) {
  return (
    <ChoiceField
      label={t("Môn học")}
      options={subjectOptions()}
      choice={choice}
      onChange={onChange}
      variant={size === "sm" ? "native" : "select"}
      placeholder={size === "sm" ? t("Tự chọn") : t("Chọn môn học")}
      customMaxLength={SUBJECT_MAX_LENGTH}
      customLabel={t("Nhập môn học khác")}
      customPlaceholder={t("VD: Tiếng Pháp, Toán, Lịch sử...")}
      className={className}
    />
  );
}

/** `size="md"`: dropdown "45 phút"; `size="sm"`: dãy nút "45′" (bấm lại để bỏ chọn). */
export function DurationField({ choice, onChange, size = "md", className }) {
  const compact = size === "sm";
  return (
    <ChoiceField
      label={compact ? t("Thời gian") : t("Thời gian làm bài (phút)")}
      options={numberOptions(DURATION_PRESETS, (minutes) =>
        compact ? `${minutes}′` : t("{count} phút", { count: minutes })
      )}
      choice={choice}
      onChange={onChange}
      variant={compact ? "chips" : "select"}
      clearTo={compact ? ANY : null}
      customType="number"
      customMin={MIN_DURATION}
      customMax={MAX_DURATION}
      customLabel={t("Nhập số phút làm bài")}
      customPlaceholder={t("Số phút ({min}–{max})", { min: MIN_DURATION, max: MAX_DURATION })}
      className={className}
    />
  );
}

/** Số câu của khung Tạo tự động. */
export function QuestionCountField({ choice, onChange, className }) {
  return (
    <ChoiceField
      label={t("Số câu")}
      options={numberOptions(QUESTION_COUNT_PRESETS, String)}
      choice={choice}
      onChange={onChange}
      variant="chips"
      clearTo={ANY}
      customType="number"
      customMin={MIN_QUESTION_COUNT}
      customMax={MAX_QUESTION_COUNT}
      customLabel={t("Nhập số câu hỏi")}
      customPlaceholder={t("Số câu ({min}–{max})", { min: MIN_QUESTION_COUNT, max: MAX_QUESTION_COUNT })}
      className={className}
    />
  );
}
