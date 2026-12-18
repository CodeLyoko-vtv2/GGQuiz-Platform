import { useCallback, useMemo, useState } from "react";
import { DEFAULT_DURATION, emptyChoice, joinChoice, splitChoice, splitDuration, GRADE_PRESETS, SUBJECT_PRESETS } from "../domain/examMeta";
import { createEmptySection, sectionTasks } from "../utils/examFormats";

/** Giá trị trống của form "Tạo bí kíp". */
export function blankExamValues() {
  return {
    title: "",
    description: "",
    subject: emptyChoice(),
    grade: emptyChoice(),
    duration: emptyChoice(String(DEFAULT_DURATION)),
    visibility: null,
    sections: [createEmptySection()],
  };
}

/** Bí kíp đã lưu (GET /exams/:id) → giá trị form; `sections` đã dựng sẵn từ câu hỏi (domain/examSections.js). */
export function examToValues(exam, sections) {
  return {
    title: exam.title || "",
    description: exam.description || "",
    subject: splitChoice(exam.subject, SUBJECT_PRESETS),
    grade: splitChoice(exam.grade, GRADE_PRESETS),
    duration: splitDuration(exam.durationMinutes),
    visibility: exam.visibility || null,
    sections,
  };
}

/** Bản nháp đã cất trong trình duyệt → giá trị form (bản nháp cũ lưu gradeOption / customGrade / durationMinutes). */
export function draftToValues(data) {
  const blank = blankExamValues();
  return {
    title: data.title || "",
    description: data.description || "",
    subject: data.subject?.option !== undefined ? data.subject : blank.subject,
    grade:
      data.grade?.option !== undefined
        ? data.grade
        : data.gradeOption
          ? { option: data.gradeOption, custom: data.customGrade || "" }
          : blank.grade,
    duration: data.duration?.option !== undefined ? data.duration : splitDuration(data.durationMinutes),
    visibility: data.visibility || null,
    sections: data.sections?.length ? data.sections : blank.sections,
  };
}

const updateTask = (sections, sectionIndex, taskIndex, patch) =>
  sections.map((section, i) => {
    if (i !== sectionIndex) return section;
    const tasks = sectionTasks(section);
    return { ...section, tasks: tasks.map((task, j) => (j === taskIndex ? { ...task, ...patch } : task)) };
  });

/**
 * Trạng thái form soạn bí kíp, dùng chung cho Tạo mới và Chỉnh sửa (chỉ khác giá trị khởi tạo và cách lưu).
 * `values` luôn là một đối tượng thuần để cất bản nháp hoặc so sánh xem đã đổi gì chưa.
 */
export default function useExamEditor(initial = blankExamValues) {
  const [values, setValues] = useState(initial);

  const setField = useCallback((key, value) => setValues((prev) => ({ ...prev, [key]: value })), []);

  const actions = useMemo(
    () => ({
      setTitle: (value) => setField("title", value),
      setDescription: (value) => setField("description", value),
      setSubject: (value) => setField("subject", value),
      setGrade: (value) => setField("grade", value),
      setDuration: (value) => setField("duration", value),
      setVisibility: (value) => setField("visibility", value),
      reset: (next) => setValues(next),
      updateSection: (index, next) =>
        setValues((prev) => ({ ...prev, sections: prev.sections.map((item, i) => (i === index ? next : item)) })),
      addSection: () => setValues((prev) => ({ ...prev, sections: [...prev.sections, createEmptySection()] })),
      removeSection: (index) =>
        setValues((prev) =>
          prev.sections.length <= 1 ? prev : { ...prev, sections: prev.sections.filter((_, i) => i !== index) }
        ),
      setTaskAudio: (sectionIndex, taskIndex, audioUrl) =>
        setValues((prev) => ({ ...prev, sections: updateTask(prev.sections, sectionIndex, taskIndex, { audioUrl }) })),
    }),
    [setField]
  );

  const hasContent =
    Boolean(values.title.trim() || values.description.trim() || joinChoice(values.subject)) ||
    Boolean(values.grade.custom?.trim()) ||
    values.sections.some(
      (section) =>
        section.sectionTitle?.trim() ||
        sectionTasks(section).some((task) => task.instruction?.trim() || task.body?.trim() || task.audioUrl)
    );

  return { values, hasContent, ...actions };
}
