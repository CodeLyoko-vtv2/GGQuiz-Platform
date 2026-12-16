import CatalogPanel from "./CatalogPanel";
import { StageRow } from "./MaterialList";
import { listDecks } from "../../api/listApi";
import { Decks } from "../icons";
import { DECK_FILTERS } from "../../domain/listFilters";
import { deckSortOptions } from "../../domain/listSort";
import { authorFields } from "../../domain/textSearch";
import { t } from "../../i18n";

const loadRecent = () => listDecks("recent");
const searchValues = (set) => [set.title, set.description, ...authorFields(set.user)];

/** Trang bị cả một bộ thẻ để ôn tập tổng hợp; cùng bộ lọc, cách xếp và tìm kiếm với trang Thẻ ghi nhớ. */
function DeckTab({ findEquipped, onToggle, busy }) {
  return (
    <CatalogPanel
      id="decks"
      filters={DECK_FILTERS}
      sortOptions={deckSortOptions}
      load={listDecks}
      loadRecent={loadRecent}
      searchValues={searchValues}
      searchPlaceholder={t("Tìm theo tên, mô tả, tác giả...")}
      emptyText={t("Chưa có bộ thẻ nào trong mục này.")}
    >
      {(set) => (
        <StageRow
          key={set.id}
          icon={Decks}
          title={set.title}
          subtitle={t("{value} thuật ngữ", { value: set.cardCount || 0 })}
          stage={{ itemType: "STUDY_SET", refId: set.id }}
          findEquipped={findEquipped}
          onToggle={onToggle}
          busy={busy}
        />
      )}
    </CatalogPanel>
  );
}

export default DeckTab;
