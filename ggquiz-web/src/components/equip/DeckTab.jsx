import { useCallback, useState } from "react";
import api from "../../api/client";
import LibraryFilterDropdown from "../LibraryFilterDropdown";
import { Decks } from "../icons";
import { EquipToggle, MaterialList, MaterialRow } from "./MaterialList";
import useMaterials from "./useMaterials";
import { t } from "../../i18n";

const loadDecks = (filter) =>
  api.get("/studysets/dashboard", { params: { filter } }).then(({ data }) => data.studySets || []);

/** Trang bị cả một bộ thẻ để ôn tập tổng hợp. */
function DeckTab({ findEquipped, onToggle, busy }) {
  const [filter, setFilter] = useState("all");
  const { materials, loading } = useMaterials(useCallback(() => loadDecks(filter), [filter]));

  return (
    <>
      <div className="mb-3">
        <LibraryFilterDropdown value={filter} onChange={setFilter} />
      </div>
      <MaterialList loading={loading} empty={!materials.length}>
        {materials.map((set) => {
          const stage = { itemType: "STUDY_SET", refId: set.id };
          const equipped = findEquipped(stage);
          return (
            <MaterialRow
              key={set.id}
              icon={Decks}
              title={set.title}
              subtitle={t("{value} thuật ngữ", { value: set.cardCount || 0 })}
            >
              <EquipToggle equipped={Boolean(equipped)} disabled={busy} onClick={() => onToggle(stage, equipped)} />
            </MaterialRow>
          );
        })}
      </MaterialList>
    </>
  );
}

export default DeckTab;
