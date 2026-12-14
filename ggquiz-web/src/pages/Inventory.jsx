import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Backpack } from "../components/icons";
import CreateGlyph from "../components/common/CreateGlyph";
import api, { getApiErrorMessage } from "../api/client";
import { listSavedBackpacks } from "../api/folderApi";
import ResourceActionDropdown from "../components/common/ResourceActionDropdown";
import CreateFolderModal from "../components/CreateFolderModal";
import BackpackGrid from "../components/backpack/BackpackGrid";
import HudDivider from "../components/common/HudDivider";
import LibraryFilterDropdown, {
  FOLDER_SORT_OPTIONS,
} from "../components/LibraryFilterDropdown";
import { FEATURES } from "../domain/features";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";
import TourButton from "../components/tour/TourButton";
import useAutoTour from "../components/tour/useAutoTour";
import LocalSearch from "../components/common/LocalSearch";
import NoMatch from "../components/common/NoMatch";
import { authorFields, matcher } from "../domain/textSearch";

function folderActivityTime(folder) {
  const candidates = [folder.lastAccessedAt, folder.updatedAt, folder.createdAt]
    .filter(Boolean)
    .map((v) => new Date(v).getTime())
    .filter((n) => !Number.isNaN(n));
  return candidates.length ? Math.max(...candidates) : 0;
}

function sortFolders(folders, sortKey) {
  const list = [...folders];
  if (sortKey === "name") {
    return list.sort((a, b) =>
      String(a.name || "").localeCompare(String(b.name || ""), "vi", {
        sensitivity: "base",
        numeric: true,
      })
    );
  }
  // Gần đây (mặc định): mới tạo / vừa thao tác lên đầu
  return list.sort((a, b) => folderActivityTime(b) - folderActivityTime(a));
}

function Inventory() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const createFolder = searchParams.get("create") === "1";

  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedFolders, setSavedFolders] = useState([]);
  const [createOpen, setCreateOpen] = useState(createFolder);
  const [sort, setSort] = useState("recent");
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

  const sortedFolders = useMemo(
    () => sortFolders(folders, sort),
    [folders, sort]
  );

  const matches = matcher(query);
  const shownFolders = sortedFolders.filter((folder) => matches(folder.name));
  // Bỏ lưu từ menu thì rời danh sách; máy chủ báo lỗi thì menu trả isSaved về và thẻ hiện lại
  const shownSaved = savedFolders.filter(
    (folder) => folder.isSaved !== false && matches(folder.name, ...authorFields(folder.owner))
  );
  const nothingFound = Boolean(query) && !shownFolders.length && !shownSaved.length;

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
  const removeFolder = (folderId) =>
    setFolders((prev) => prev.filter((item) => item.id !== folderId));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {FEATURES.inventory.label}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {t("Cất bộ thẻ, bí kíp vào hành trang — mọi thứ gọn gàng để bạn học tập tập trung hơn mỗi ngày.")}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-stretch gap-2">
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
          </div>
        </header>
        <HudDivider className="mb-4" />

        {!loading && !error && (folders.length > 0 || savedFolders.length > 0) ? (
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <LibraryFilterDropdown
              value={sort}
              onChange={setSort}
              options={FOLDER_SORT_OPTIONS}
              prefix={t("Sắp xếp:")}
            />
            <LocalSearch onSearch={setQuery} placeholder={t("Tìm theo tên hành trang, tác giả...")} />
          </div>
        ) : null}

        {nothingFound ? <NoMatch query={query} /> : null}

        <div data-tour="backpack-list">
          {loading ? (
            <ThematicLoader label={t("Đang tải hành trang...")} />
          ) : error ? (
            <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {error}
            </p>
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
          <section className="mt-10" aria-labelledby="gg-saved-backpacks">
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
