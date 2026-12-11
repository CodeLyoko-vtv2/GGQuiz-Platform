import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Folder, Plus } from "lucide-react";
import api, { getApiErrorMessage } from "../api/client";
import ResourceActionMenu from "../components/common/ResourceActionMenu";
import CreateFolderModal from "../components/CreateFolderModal";
import LibraryFilterDropdown, {
  FOLDER_SORT_OPTIONS,
} from "../components/LibraryFilterDropdown";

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

function FolderCard({ item, onChange, onDeleted }) {
  return (
    <div className="relative flex flex-col rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md">
      <Link to={`/folder/${item.id}`} className="group flex flex-1 cursor-pointer flex-col p-5">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
          <Folder className="h-5 w-5" />
        </div>
        <h3 className="line-clamp-2 text-lg font-bold text-slate-900">{item.name}</h3>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p className="min-w-0 truncate text-sm text-slate-500">
            {item.itemCount || 0} tài liệu
          </p>
          <span className="shrink-0 text-sm font-semibold text-purple-600 transition group-hover:text-purple-700">
            Xem chi tiết ➔
          </span>
        </div>
      </Link>

      <div className="absolute top-3 right-3">
        <ResourceActionMenu
          type="folder"
          variant="page"
          resource={item}
          isOwner
          onChange={onChange}
          onDeleted={onDeleted}
        />
      </div>
    </div>
  );
}

function MyLibrary() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const createFolder = searchParams.get("create") === "1";

  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(createFolder);
  const [sort, setSort] = useState("recent");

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
    return () => {
      cancelled = true;
    };
  }, []);

  const sortedFolders = useMemo(
    () => sortFolders(folders, sort),
    [folders, sort]
  );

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
  const removeFolder = (folderId) =>
    setFolders((prev) => prev.filter((item) => item.id !== folderId));

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gg-bg px-4 py-8 text-gg-text sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Thư viện
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Sắp xếp thẻ ghi nhớ, đề thi vào thư mục —
              mọi thứ gọn gàng để bạn học tập tập trung hơn mỗi ngày.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700"
          >
            <Plus className="h-4 w-4" />
            Tạo thư mục
          </button>
        </header>

        {!loading && !error && folders.length > 0 ? (
          <div className="mb-6">
            <LibraryFilterDropdown
              value={sort}
              onChange={setSort}
              options={FOLDER_SORT_OPTIONS}
              prefix="Sắp xếp:"
            />
          </div>
        ) : null}

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-36 animate-pulse rounded-2xl bg-slate-200/70"
              />
            ))}
          </div>
        ) : error ? (
          <p className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
            {error}
          </p>
        ) : folders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-purple-50 text-purple-600">
              <Folder className="h-7 w-7" />
            </div>
            <p className="text-lg font-bold text-slate-900">Bạn chưa có thư mục nào</p>
            <p className="mt-2 text-sm text-slate-500">
              Tạo thư mục đầu tiên để nhóm tài liệu học tập của bạn.
            </p>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-purple-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-purple-700"
            >
              <Plus className="h-4 w-4" />
              Tạo thư mục
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {sortedFolders.map((item) => (
              <FolderCard
                key={item.id}
                item={item}
                onChange={(patch) => patchFolder(item.id, patch)}
                onDeleted={() => removeFolder(item.id)}
              />
            ))}
          </div>
        )}
      </div>

      <CreateFolderModal
        open={createOpen}
        onClose={closeFolderModal}
        onCreated={handleFolderCreated}
      />
    </div>
  );
}

export default MyLibrary;
