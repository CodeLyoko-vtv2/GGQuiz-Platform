import { useRef } from "react";
import SelectDropdown from "../SelectDropdown";
import { GRADE_MAX_LENGTH, GRADE_OPTIONS, OTHER_GRADE } from "../../utils/examGrades";
import { gradeLabel } from "../../domain/dataLabels";
import { t } from "../../i18n";

const OPTIONS = GRADE_OPTIONS.map((item) => ({
  id: item,
  get label() {
    return gradeLabel(item);
  },
}));

function GradeField({ option, custom, onOptionChange, onCustomChange }) {
  // Chỉ tự đưa con trỏ vào ô nhập khi người dùng vừa chọn "Khác", không phải lúc tải trang
  const focusCustomRef = useRef(false);

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-gray-700">{t("Khối / Lớp")}</span>
      <SelectDropdown
        ariaLabel={t("Khối / Lớp")}
        options={OPTIONS}
        value={option}
        onChange={(next) => {
          focusCustomRef.current = next === OTHER_GRADE;
          onOptionChange(next);
        }}
      />
      {option === OTHER_GRADE ? (
        <input
          type="text"
          ref={(el) => {
            if (!el || !focusCustomRef.current) return;
            focusCustomRef.current = false;
            // Chờ menu trả focus về nút xong rồi mới chuyển sang ô nhập
            requestAnimationFrame(() => el.focus());
          }}
          value={custom}
          maxLength={GRADE_MAX_LENGTH}
          onChange={(e) => onCustomChange(e.target.value)}
          placeholder={t("VD: Đại học, TOEIC, IELTS, Tiếng Anh giao tiếp...")}
          aria-label={t("Nhập khối / lớp khác")}
          className="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 outline-none focus:border-purple-500 focus:bg-white focus:ring-2 focus:ring-purple-200"
        />
      ) : null}
    </div>
  );
}

export default GradeField;
