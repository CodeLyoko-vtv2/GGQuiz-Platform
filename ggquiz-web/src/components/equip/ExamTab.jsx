import { useState } from "react";
import { listMyExams } from "../../api/folderApi";
import LibraryFilterDropdown from "../LibraryFilterDropdown";
import { ScrollText } from "../icons";
import { EquipToggle, MaterialList, MaterialRow } from "./MaterialList";
import useMaterials from "./useMaterials";
import { t } from "../../i18n";

function filterExams(exams, filter) {
  if (filter === "saved") return exams.filter((exam) => exam.isSaved);
  if (filter !== "recent") return exams;
  return exams
    .filter((exam) => exam.lastAccessedAt)
    .sort((a, b) => new Date(b.lastAccessedAt) - new Date(a.lastAccessedAt));
}

/** Trang bị một bí kíp của mình. */
function ExamTab({ findEquipped, onToggle, busy }) {
  const [filter, setFilter] = useState("all");
  const { materials, loading } = useMaterials(listMyExams);
  const exams = filterExams(materials, filter);

  return (
    <>
      <div className="mb-3">
        <LibraryFilterDropdown value={filter} onChange={setFilter} />
      </div>
      <MaterialList loading={loading} empty={!exams.length}>
        {exams.map((exam) => {
          const stage = { itemType: "EXAM", refId: exam.id };
          const equipped = findEquipped(stage);
          return (
            <MaterialRow
              key={exam.id}
              icon={ScrollText}
              title={exam.title}
              subtitle={t("{durationMinutes} phút", { durationMinutes: exam.durationMinutes })}
            >
              <EquipToggle equipped={Boolean(equipped)} disabled={busy} onClick={() => onToggle(stage, equipped)} />
            </MaterialRow>
          );
        })}
      </MaterialList>
    </>
  );
}

export default ExamTab;
