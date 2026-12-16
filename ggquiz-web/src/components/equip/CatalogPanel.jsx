import { useCallback, useState } from "react";
import LibraryFilterDropdown from "../LibraryFilterDropdown";
import ListToolbar from "../common/ListToolbar";
import LocalSearch from "../common/LocalSearch";
import SortDropdown from "../common/SortDropdown";
import { MaterialList, PanelFrame } from "./MaterialList";
import useMaterials from "./useMaterials";
import { filterKeys } from "../../domain/listFilters";
import { activeSort, sortItems } from "../../domain/listSort";
import { matcher } from "../../domain/textSearch";
import useRecentRank from "../../hooks/useRecentRank";
import useRememberedChoice from "../../hooks/useRememberedChoice";
import { t } from "../../i18n";

/**
 * Khung chung của các tab "Trang bị" có danh sách để chọn: đúng ô "Hiển thị", ô "Sắp xếp" và ô tìm kiếm
 * của trang danh sách tương ứng, rồi các dòng học liệu. Tab chỉ khai báo nguồn dữ liệu và cách vẽ một dòng.
 *
 * - `id`: tên tab, để nhớ lựa chọn trong phiên (`gg_list_equip.<id>.*`)
 * - `filters`: các lựa chọn "Hiển thị" (domain/listFilters.js); `sortOptions(filter)`: các cách xếp (domain/listSort.js)
 * - `load(filter)` và `loadRecent`: hàm cố định khai ngoài component; `loadRecent` chỉ cho tab xếp được theo "Gần đây"
 * - `searchValues(item)`: các trường để tìm kiếm; `refine(items)` + `toolbarExtra(items)` (một ô đặt cạnh "Sắp xếp",
 *   dựng từ các mục đã tải): bộ lọc riêng của tab (khối lớp)
 * - `heading`: dòng đặt trên hàng công cụ (bước của tab nhiều bước)
 * - `children(item)`: vẽ một dòng
 */
function CatalogPanel({
  id,
  filters,
  sortOptions,
  load,
  loadRecent,
  searchValues,
  searchPlaceholder,
  refine,
  toolbarExtra,
  emptyText,
  heading,
  children: renderRow,
}) {
  const [filter, setFilter] = useRememberedChoice(`equip.${id}.filter`, { fallback: "all", allowed: filterKeys(filters) });
  const [sort, setSort] = useRememberedChoice(`equip.${id}.sort`);
  const [query, setQuery] = useState("");

  const { materials, loading } = useMaterials(useCallback(() => load(filter), [load, filter]));
  const options = sortOptions(filter);
  const sortKey = activeSort(options, sort);
  const rank = useRecentRank(loadRecent, Boolean(loadRecent) && sortKey === "recent");
  const ordering = loading || (sortKey === "recent" && Boolean(loadRecent) && !rank);

  // Ở "Đã lưu", mục vừa bỏ lưu rời danh sách
  const listed = filter === "saved" ? materials.filter((item) => item.isSaved !== false) : materials;
  const matches = matcher(query);
  const refined = refine ? refine(listed) : listed;
  const shown = sortItems(
    refined.filter((item) => matches(...searchValues(item))),
    sortKey,
    { rank }
  );

  const toolbar = (
    <>
      {heading}
      <ListToolbar search={<LocalSearch onSearch={setQuery} placeholder={searchPlaceholder} />}>
        <LibraryFilterDropdown value={filter} onChange={setFilter} options={filters} />
        <SortDropdown value={sortKey} onChange={setSort} options={options} />
        {toolbarExtra?.(listed)}
      </ListToolbar>
    </>
  );

  return (
    <PanelFrame toolbar={toolbar}>
      <MaterialList
        loading={ordering}
        empty={!shown.length}
        emptyText={listed.length && !shown.length ? t("Không tìm thấy kết quả phù hợp.") : emptyText}
      >
        {shown.map(renderRow)}
      </MaterialList>
    </PanelFrame>
  );
}

export default CatalogPanel;
