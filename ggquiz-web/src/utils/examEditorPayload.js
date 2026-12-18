import { isMissingCustom, joinChoice, joinDuration, MAX_DURATION, MIN_DURATION } from "../domain/examMeta";
import { getFormat, isChoiceFormat, sectionTasks, stripHtml } from "./examFormats";
import { expandSection } from "./parseSmartExam";
import { t } from "../i18n";

/**
 * Kiểm tra form soạn bí kíp (Tạo mới và Chỉnh sửa) và dựng dữ liệu gửi máy chủ.
 * Trả về `{ payload }` hoặc `{ error, field }` (`field: "visibility"` = cần mở hộp chọn quyền riêng tư).
 */
export function buildExamPayload(values, { action = "create" } = {}) {
  const title = values.title.trim();
  if (!title) return { error: t("Vui lòng nhập tên bí kíp.") };
  if (!values.visibility) {
    return {
      error: action === "create" ? t("Hãy chọn quyền riêng tư trước khi tạo bí kíp.") : t("Hãy chọn quyền riêng tư trước khi lưu."),
      field: "visibility",
    };
  }
  if (isMissingCustom(values.subject)) return { error: t("Vui lòng nhập tên môn học.") };
  if (isMissingCustom(values.grade)) return { error: t("Vui lòng nhập khối / lớp.") };
  const durationMinutes = joinDuration(values.duration);
  if (!durationMinutes) {
    return { error: t("Thời gian làm bài phải là số phút từ {min} đến {max}.", { min: MIN_DURATION, max: MAX_DURATION }) };
  }

  const questions = [];
  for (const [index, section] of values.sections.entries()) {
    if (!section.sectionTitle?.trim()) {
      return { error: t("Phần {value}: vui lòng nhập tên phần thi.", { value: index + 1 }) };
    }

    const tasks = sectionTasks(section);
    for (const [taskIndex, task] of tasks.entries()) {
      if (!String(task.body || "").trim()) {
        return {
          error: t("Phần {value}, đề bài {value2}: chưa có nội dung bộ câu hỏi.", { value: index + 1, value2: taskIndex + 1 }),
        };
      }
    }

    const expanded = expandSection(section);
    if (expanded.length === 0) {
      return { error: t("Phần {value}: chưa nhận diện được câu hỏi. Hãy dùng Câu 1:", { value: index + 1 }) };
    }
    for (const [qIndex, question] of expanded.entries()) {
      if (!stripHtml(question.prompt)) {
        return { error: t("Phần {value}, câu {value2}: thiếu đề bài.", { value: index + 1, value2: qIndex + 1 }) };
      }
      const format = getFormat(question.type);
      if (isChoiceFormat(question.type) && format.hasOptions === 4) {
        if (question.options.length !== 4 || question.options.some((opt) => !opt.text)) {
          return { error: t("Phần {value}, câu {value2}: cần đủ đáp án A–D.", { value: index + 1, value2: qIndex + 1 }) };
        }
        if (!question.correctKey) {
          return {
            error: t("Phần {value}, câu {value2}: chưa đánh dấu * cho đáp án đúng.", { value: index + 1, value2: qIndex + 1 }),
          };
        }
      }
      if (question.type === "word_form" && !String(question.correctKey || "").trim()) {
        return {
          error: t("Phần {value}, câu {value2}: chưa có đáp án dạng từ (dòng ** đáp án).", { value: index + 1, value2: qIndex + 1 }),
        };
      }
    }
    questions.push(...expanded);
  }

  return {
    payload: {
      title,
      description: values.description.trim(),
      subject: joinChoice(values.subject),
      grade: joinChoice(values.grade),
      durationMinutes,
      visibility: values.visibility,
      questions,
    },
  };
}
