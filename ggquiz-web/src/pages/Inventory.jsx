import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Backpack } from "../components/icons";
import CreateGlyph from "../components/common/CreateGlyph";
import api, { getApiErrorMessage, getStoredUser } from "../api/client";
import { listRecentBackpacks, listSavedBackpacks } from "../api/folderApi";
import ResourceActionDropdown from "../components/common/ResourceActionDropdown";
import CreateFolderModal from "../components/CreateFolderModal";
import BackpackGrid from "../components/backpack/BackpackGrid";
import HudDivider from "../components/common/HudDivider";
import LibraryFilterDropdown, { LIBRARY_FILTERS, RECENT_FILTER } from "../components/LibraryFilterDropdown";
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

const SHOW_OPTIONS = [...LIBRARY_FILTERS, RECENT_FILTER];
const FILTER_KEYS = SHOW_OPTIONS.map((option) => option.key);

function Inventory() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const createFolder = searchParams.get("create") === "1";

  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedFolders, setSavedFolders] = useState([]);
  // null: đang tải (chỉ tải khi chọn "Gần đây")
  const [recent, setRecent] = useState(null);
  const myId = Number(getStoredUser()?.id) || null;
  const [createOpen, setCreateOpen] = useState(createFolder);
  const [filter, setFilter] = useRememberedChoice("backpacks.filter", { fallback: "all", allowed: FILTER_KEYS });
  const [sort, setSort] = useRememberedChoice("backpacks.sort");
  const [query, setQuery] = useState("");

  useAutoTour("inventory", !loading && !createOpen);

  useEffect(() => {
    setCreateOpen(createFolder);
  }, [createFolder]);

  useEffect(() => {
    let cancelled = false;

    const fetchFolders = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/folders/me");
        if (!cancelled) setFolders(data.folders || []);
      } catch (err) {
        if (!cancelled) setError(getApiErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchFolders();
    listSavedBackpacks()
      .then((list) => {
        if (!cancelled) setSavedFolders(list);
      })
      .catch((err) => {
        if (!cancelled) toast.error(getApiErrorMessage(err), { id: "saved-backpacks" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (filter !== "recent") return undefined;
    let cancelled = false;
    listRecentBackpacks()
      .then((list) => {
        if (!cancelled) setRecent({ folders: list });
      })
      .catch((err) => {
        if (!cancelled) setRecent({ folders: [], error: getApiErrorMessage(err) });
      });
    return () => {
      cancelled = true;
      setRecent(null);
    };
  }, [filter]);

  const sortOptions = backpackSortOptions(filter);
  const sortKey = activeSort(sortOptions, sort);
  const showRecent = filter === "recent";
  const showMine = filter === "all" || filter === "created";
  const showSaved = filter === "all" || filter === "saved";

  const matches = matcher(query);
  const shownFolders = showMine ? sortItems(folders.filter((folder) => matches(folder.name)), sortKey) : [];
  // Bỏ lưu từ menu thì rời danh sách; máy chủ báo lỗi thì menu trả isSaved về và thẻ hiện lại
  const saved = savedFolders.filter((folder) => folder.isSaved !== false);
  const matchesShared = (folder) => matches(folder.name, ...authorFields(folder.owner));
  const shownSaved = showSaved ? sortItems(saved.filter(matchesShared), sortKey) : [];
  const shownRecent = showRecent ? sortItems((recent?.folders || []).filter(matchesShared), sortKey) : [];
  // Đang tải "Gần đây" thì chưa kết luận là không tìm thấy
  const nothingFound =
    Boolean(query) && !(showRecent && !recent) && !shownFolders.length && !shownSaved.length && !shownRecent.length;

  const closeFolderModal = () => {
    setCreateOpen(false);
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    next.delete("tab");
    setSearchParams(next, { replace: true });
  };

  const handleFolderCreated = (folder) => {
    setFolders((prev) => [folder, ...prev.filter((item) => item.id !== folder.id)]);
    closeFolderModal();
    navigate(`/folder/${folder.id}`);
  };

  const patchFolder = (folderId, patch) =>
    setFolders((prev) => prev.map((item) => (item.id === folderId ? { ...item, ...patch } : item)));
  const patchSaved = (folderId, patch) =>
    setSavedFolders((prev) => prev.map((item) => (item.id === folderId ? { ...item, ...patch } : item)));
  const removeFolder = (folderId) => {
    setFolders((prev) => prev.filter((item) => item.id !== folderId));
    setRecent((prev) => prev && { ...prev, folders: prev.folders.filter((item) => item.id !== folderId) });
  };
  const patchRecent = (folderId, patch) =>
    setRecent((prev) => ({
      ...prev,
      folders: prev.folders.map((item) => (item.id === folderId ? { ...item, ...patch } : item)),
    }));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-5xl">
        <PageHeader
          title={FEATURES.inventory.label}
          description={t("Gom bộ thẻ, bí kíp và sách vào chiếc balo thám hiểm của riêng bạn, để mỗi chặng vượt qua là thêm một dấu mốc trên hành trình chinh phục.")}
        >
          <TourButton id="inventory" />
          <button
            type="button"
            data-tour="backpack-create"
            onClick={() => setCreateOpen(true)}
            className="gg-btn-primary px-5 py-3 text-sm"
          >
            <CreateGlyph icon={Backpack} />
            <span className="ml-1">{t("Tạo hành trang")}</span>
          </button>
        </PageHeader>
        <HudDivider className="mt-6 mb-4" />

        {!loading && !error && (folders.length > 0 || savedFolders.length > 0 || filter !== "all") ? (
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
          ) : showRecent ? (
            !recent ? (
              <ThematicLoader label={t("Đang tải hành trang...")} />
            ) : recent.error ? (
              <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
                {recent.error}
              </p>
            ) : recent.folders.length ? (
              <BackpackGrid
                folders={shownRecent}
                showOwner
                menuFor={(item) => (
                  <ResourceActionDropdown
                    type="folder"
                    variant="page"
                    resource={item}
                    isOwner={item.userId === myId}
                    onChange={(patch) => patchRecent(item.id, patch)}
                    onDeleted={() => removeFolder(item.id)}
                  />
                )}
              />
            ) : (
              <div className="gg-empty px-6 py-16 text-center">
                <Backpack className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-base font-semibold text-slate-800">{t("Chưa có lịch sử xem gần đây")}</p>
              </div>
            )
          ) : !showMine ? (
            saved.length ? null : (
              <div className="gg-empty px-6 py-16 text-center">
                <Backpack className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-base font-semibold text-slate-800">{t("Bạn chưa lưu hành trang nào")}</p>
              </div>
            )
          ) : folders.length === 0 ? (
            <div className="gg-empty px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-purple-50 text-purple-600">
                <Backpack className="h-7 w-7" />
              </div>
              <p className="text-lg font-bold text-slate-900">{t("Bạn chưa có hành trang nào")}</p>
              <p className="mt-2 text-sm text-slate-500">
                {t("Tạo hành trang đầu tiên để nhóm tài liệu học tập của bạn.")}
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="gg-btn-primary mt-6 px-6 py-3 text-sm"
              >
                <CreateGlyph icon={Backpack} />
                <span className="ml-1">{t("Tạo hành trang")}</span>
              </button>
            </div>
          ) : (
            <BackpackGrid
              folders={shownFolders}
              menuFor={(item) => (
                <ResourceActionDropdown
                  type="folder"
                  variant="page"
                  resource={item}
                  isOwner
                  onChange={(patch) => patchFolder(item.id, patch)}
                  onDeleted={() => removeFolder(item.id)}
                />
              )}
            />
          )}
        </div>

        {shownSaved.length ? (
          <section className={showMine ? "mt-10" : ""} aria-labelledby="gg-saved-backpacks">
            <h2 id="gg-saved-backpacks" className="mb-4 text-xl font-bold text-gg-text">
              {t("Hành trang đã lưu")}
            </h2>
            <BackpackGrid
              folders={shownSaved}
              showOwner
              menuFor={(item) => (
                <ResourceActionDropdown
                  type="folder"
                  variant="page"
                  resource={item}
                  onChange={(patch) => patchSaved(item.id, patch)}
                />
              )}
            />
          </section>
        ) : null}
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
