import { useState } from "react";
import { useLocation } from "react-router-dom";
import HudDivider from "../../components/common/HudDivider";
import ListToolbar from "../../components/common/ListToolbar";
import LocalSearch from "../../components/common/LocalSearch";
import SortDropdown from "../../components/common/SortDropdown";
import LibraryFilterDropdown, { LIBRARY_FILTERS, RECENT_FILTER } from "../../components/LibraryFilterDropdown";
import PageHeader from "../../components/common/PageHeader";
import AllShelves from "../../components/library/AllShelves";
import PersonalShelves from "../../components/library/PersonalShelves";
import TourButton from "../../components/tour/TourButton";
import { FEATURES } from "../../domain/features";
import { activeSort, shelfSortOptions } from "../../domain/listSort";
import useRememberedChoice from "../../hooks/useRememberedChoice";
import { t } from "../../i18n";

// Kệ do quản trị viên dựng nên không có "Đã tạo"
const SHOW_OPTIONS = [...LIBRARY_FILTERS.filter((option) => option.key !== "created"), RECENT_FILTER];
const SHOW_KEYS = SHOW_OPTIONS.map((option) => option.key);

/** /curriculum: Thư viện Hogwarts, mỗi kệ một thẻ. */
function CurriculumLibrary() {
  const { state } = useLocation();
  const [show, setShow] = useRememberedChoice("library.show", {
    fallback: "all",
    allowed: SHOW_KEYS,
    preferred: state?.show,
  });
  const [sort, setSort] = useRememberedChoice("library.sort");
  const [query, setQuery] = useState("");
  const sortOptions = shelfSortOptions(show);

  return (
    <div className="min-h-[calc(100vh-4rem)] overflow-x-clip bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-6xl">
        <PageHeader
          title={FEATURES.library.label}
          description={t("Dạo quanh những kệ sách phép thuật hoặc cất giữ cuốn sách tâm đắc của riêng bạn, để mỗi trang mở ra là thêm một chân trời tri thức.")}
        >
          <TourButton id="library" />
        </PageHeader>
        <HudDivider className="mt-5" />
        <ListToolbar
          className="mt-4"
          search={<LocalSearch onSearch={setQuery} placeholder={t("Tìm theo tên sách, kệ sách, loại sách...")} />}
        >
          <LibraryFilterDropdown value={show} onChange={setShow} options={SHOW_OPTIONS} />
          <SortDropdown value={activeSort(sortOptions, sort)} onChange={setSort} options={sortOptions} />
        </ListToolbar>

        {show === "all" ? (
          <AllShelves query={query} sort={sort} returnFrom={state?.fromShelf} />
        ) : (
          // key: đổi giữa "Đã lưu" và "Gần đây" thì tải lại từ đầu, không nháy dữ liệu của mục kia
          <PersonalShelves key={show} source={show} query={query} sort={sort} returnFrom={state?.fromShelf} />
        )}
      </div>
    </div>
  );
}

export default CurriculumLibrary;
