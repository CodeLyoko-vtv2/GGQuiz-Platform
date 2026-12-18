import CatalogPanel from "./CatalogPanel";
import { StageRow } from "./MaterialList";
import { listExams } from "../../api/listApi";
import { ScrollText } from "../icons";
import { EXAM_FILTERS } from "../../domain/listFilters";
import { examSortOptions } from "../../domain/listSort";
import { gradeLabel } from "../../domain/dataLabels";
import { authorFields } from "../../domain/textSearch";
import { t } from "../../i18n";

const loadRecent = () => listExams("recent");
const searchValues = (exam) => [exam.title, exam.description, exam.grade, gradeLabel(exam.grade), ...authorFields(exam.user)];
// Đề đã dự thi nhưng chủ đề không cho xem nữa thì không trang bị được
const openable = (exams) => exams.filter((exam) => exam.canView !== false);

/** Trang bị một bí kíp; cùng bộ lọc, cách xếp và tìm kiếm với trang Bí kíp luyện rồng. */
function ExamTab({ findEquipped, onToggle, busy }) {
  return (
    <CatalogPanel
      id="exams"
      filters={EXAM_FILTERS}
      sortOptions={examSortOptions}
      load={listExams}
      loadRecent={loadRecent}
      refine={openable}
      searchValues={searchValues}
      searchPlaceholder={t("Tìm theo tên, khối lớp, mô tả, tác giả...")}
      emptyText={t("Chưa có bí kíp nào trong mục này.")}
    >
      {(exam) => (
        <StageRow
          key={exam.id}
          icon={ScrollText}
          title={exam.title}
          subtitle={t("{durationMinutes} phút", { durationMinutes: exam.durationMinutes })}
          stage={{ itemType: "EXAM", refId: exam.id }}
          findEquipped={findEquipped}
          onToggle={onToggle}
          busy={busy}
        />
      )}
    </CatalogPanel>
  );
}

export default ExamTab;
