import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Backpack } from "../components/icons";
import QuickCreateMenu from "../components/common/QuickCreateMenu";
import { getApiErrorMessage, getStoredUser } from "../api/client";
import { listBackpacks } from "../api/listApi";
import ResourceActionDropdown from "../components/common/ResourceActionDropdown";
import CreateFolderModal from "../components/CreateFolderModal";
import BackpackGrid from "../components/backpack/BackpackGrid";
import HudDivider from "../components/common/HudDivider";
import LibraryFilterDropdown from "../components/LibraryFilterDropdown";
import { BACKPACK_FILTERS, filterKeys } from "../domain/listFilters";
import PageHeader from "../components/common/PageHeader";
import ListToolbar from "../components/common/ListToolbar";
import SortDropdown from "../components/common/SortDropdown";
import { activeSort, backpackSortOptions, sortItems } from "../domain/listSort";
import { FEATURES } from "../domain/features";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";
import TourButton from "../components/tour/TourButton";
import useAutoTour from "../components/tour/useAutoTour";
import LocalSearch from "../components/common/LocalSearch";
import NoMatch from "../components/common/NoMatch";
import { authorFields, matcher } from "../domain/textSearch";
import useRememberedChoice from "../hooks/useRememberedChoice";

const SHOW_OPTIONS = BACKPACK_FILTERS;
const FILTER_KEYS = filterKeys(SHOW_OPTIONS);

// [tiêu đề, gợi ý] khi bộ lọc không có hành trang nào
const EMPTY_TEXT = {
  get all() {
    return [t("Chưa có hành trang nào"), t("Tạo hành trang đầu tiên để nhóm tài liệu học tập của bạn.")];
  },
  get created() {
    return [t("Bạn chưa có hành trang nào"), t("Tạo hành trang đầu tiên để nhóm tài liệu học tập của bạn.")];
  },
  get saved() {
    return [t("Bạn chưa lưu hành trang nào"), t("Mở menu “⋯” của một hành trang rồi chọn “Lưu”.")];
  },
  get recent() {
    return [t("Chưa có lịch sử xem gần đây"), t("Hành trang bạn mở sẽ hiện ở đây.")];
  },
};

function Inventory() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const createFolder = searchParams.get("create") === "1";

  // Kết quả của bộ lọc đang chọn; `filter` đi kèm để biết kết quả đã theo kịp ô "Hiển thị" chưa
  const [result, setResult] = useState({ filter: null, folders: [], error: "" });
  const myId = Number(getStoredUser()?.id) || null;
  const [createOpen, setCreateOpen] = useState(createFolder);
  const [filter, setFilter] = useRememberedChoice("backpacks.filter", { fallback: "all", allowed: FILTER_KEYS });
  const [sort, setSort] = useRememberedChoice("backpacks.sort");
  const [query, setQuery] = useState("");

  const loading = result.filter !== filter;
  const { folders, error } = result;

  useAutoTour("inventory", !loading && !createOpen);

  useEffect(() => {
    setCreateOpen(createFolder);
  }, [createFolder]);

  useEffect(() => {
    let cancelled = false;
    listBackpacks(filter)
      .then((list) => {
        if (!cancelled) setResult({ filter, folders: list, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setResult({ filter, folders: [], error: getApiErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const sortOptions = backpackSortOptions(filter);
  const sortKey = activeSort(sortOptions, sort);

  const matches = matcher(query);
  // Ở "Đã lưu", thẻ vừa bỏ lưu rời danh sách; máy chủ báo lỗi thì menu trả isSaved về và thẻ hiện lại
  const listed = filter === "saved" ? folders.filter((folder) => folder.isSaved !== false) : folders;
  const shownFolders = sortItems(
    listed.filter((folder) => matches(folder.name, ...authorFields(folder.owner))),
    sortKey
  );
  const nothingFound = Boolean(query) && !loading && !error && listed.length > 0 && !shownFolders.length;

  const closeFolderModal = () => {
    setCreateOpen(false);
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    next.delete("tab");
    setSearchParams(next, { replace: true });
  };

  // Hành trang mới tạo thì vào thẳng lộ trình của nó
  const handleFolderCreated = (folder) => {
    closeFolderModal();
    navigate(`/folder/${folder.id}`);
  };

  const changeFolders = (update) => setResult((current) => ({ ...current, folders: update(current.folders) }));
  const patchFolder = (folderId, patch) =>
    changeFolders((list) => list.map((item) => (item.id === folderId ? { ...item, ...patch } : item)));
  const removeFolder = (folderId) => changeFolders((list) => list.filter((item) => item.id !== folderId));

  const emptyText = EMPTY_TEXT[filter];
  const canCreate = filter === "all" || filter === "created";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title={FEATURES.inventory.label}
          description={t("Gom bộ thẻ, bí kíp và sách vào chiếc balo thám hiểm của riêng bạn, để mỗi chặng vượt qua là thêm một dấu mốc trên hành trình chinh phục.")}
        >
          <TourButton id="inventory" />
          <div data-tour="backpack-create">
            <QuickCreateMenu tool="folder" buttonClassName="gg-btn-primary px-5 py-3 text-sm" onManual={() => setCreateOpen(true)} />
          </div>
        </PageHeader>
        <HudDivider className="mt-6 mb-4" />

        {!error && (loading || folders.length > 0 || filter !== "all") ? (
          <ListToolbar
            className="mb-6"
            search={<LocalSearch onSearch={setQuery} placeholder={t("Tìm theo tên hành trang, tác giả...")} />}
          >
            <LibraryFilterDropdown value={filter} onChange={setFilter} options={SHOW_OPTIONS} />
            <SortDropdown value={sortKey} onChange={setSort} options={sortOptions} />
          </ListToolbar>
        ) : null}

        {nothingFound ? <NoMatch query={query} /> : null}

        <div data-tour="backpack-list">
          {loading ? (
            <ThematicLoader label={t("Đang tải hành trang...")} />
          ) : error ? (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {error}
            </p>
          ) : listed.length === 0 ? (
            <div className="gg-empty px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-purple-50 text-purple-600">
                <Backpack className="h-7 w-7" />
              </div>
              <p className="text-lg font-bold text-slate-900">{emptyText[0]}</p>
              <p className="mt-2 text-sm text-slate-500">{emptyText[1]}</p>
              {canCreate ? (
                <QuickCreateMenu
                  tool="folder"
                  className="mt-6 inline-block"
                  buttonClassName="gg-btn-primary px-6 py-3 text-sm"
                  onManual={() => setCreateOpen(true)}
                />
              ) : null}
            </div>
          ) : (
            // Mọi thẻ có chân thẻ: người tạo bên trái, "Xem chi tiết" bên phải, như bộ thẻ và bí kíp
            <BackpackGrid
              folders={shownFolders}
              showOwner
              menuFor={(item) => (
                <ResourceActionDropdown
                  type="folder"
                  variant="page"
                  resource={item}
                  isOwner={item.userId === myId}
                  onChange={(patch) => patchFolder(item.id, patch)}
                  onDeleted={() => removeFolder(item.id)}
                />
              )}
            />
          )}
        </div>
      </div>

      <CreateFolderModal
        open={createOpen}
        onClose={closeFolderModal}
        onCreated={handleFolderCreated}
      />
    </div>
  );
}

export default Inventory;
