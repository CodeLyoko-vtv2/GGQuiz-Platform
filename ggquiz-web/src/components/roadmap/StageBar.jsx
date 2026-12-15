import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Check, Map as MapIcon } from "lucide-react";
import { getStoredUser } from "../../api/client";
import { getBackpack, setStageDone } from "../../api/folderApi";
import { featureErrorMessage } from "../../api/featureError";
import { stageMeta } from "./stageMeta";
import { adAtBackpackHalf } from "../../ads/backpackAd";
import { stageNumber } from "../../domain/roadmap";
import { t } from "../../i18n";

/** Đích đọc của một chặng sách: trang đang mở cuối cùng so với phạm vi đã đặt. */
function PageGoal({ item, lastPage, totalPages }) {
  const from = item.pageFrom ?? 1;
  const to = item.pageTo ?? (totalPages || item.totalPages);
  if (!to) return null;
  const percent = Math.round((100 * Math.min(Math.max(lastPage - from + 1, 0), to - from + 1)) / (to - from + 1));
  const reached = lastPage >= to;

  return (
    <div className="flex min-w-48 flex-1 items-center gap-2 text-xs font-bold">
      <span className="shrink-0">{t("Mục tiêu: trang {from} → {to}", { from, to })}</span>
      <div
        role="progressbar"
        aria-label={t("Tiến độ đọc")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 min-w-16 flex-1 overflow-hidden bg-gg-border"
      >
        <div className="h-full bg-gg-accent transition-all" style={{ width: `${percent}%` }} />
      </div>
      {reached ? <span className="shrink-0 text-gg-accent-text">{t("Đã tới đích")}</span> : null}
    </div>
  );
}

function Stage({ folderId, stageId, lastPage, totalPages, className }) {
  const [folder, setFolder] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Không tải được hành trang thì thôi: trang học vẫn dùng bình thường, chỉ thiếu thanh này
    getBackpack(folderId)
      .then((data) => {
        if (!cancelled) setFolder(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [folderId]);

  const index = folder?.items.findIndex((item) => item.id === stageId) ?? -1;
  if (index < 0) return null;
  const item = folder.items[index];
  const { label } = stageMeta(item);

  const toggleDone = async () => {
    const completed = !item.completed;
    setSaving(true);
    try {
      await setStageDone(folderId, item.id, completed);
      setFolder((current) => ({
        ...current,
        items: current.items.map((entry) => (entry.id === item.id ? { ...entry, completed } : entry)),
      }));
      if (completed) toast.success(t("Đã chinh phục chặng này!"));
      adAtBackpackHalf(folderId, folder.items, item.id, completed);
    } catch (error) {
      toast.error(featureErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <aside
      aria-label={t("Chặng đang học")}
      className={`gg-stage-bar flex flex-wrap items-center gap-x-4 gap-y-2 border border-gg-border bg-gg-panel px-3 py-2 text-sm text-gg-text ${className}`}
    >
      <p className="min-w-0 truncate font-bold">
        {t("Chặng {number} / {total}", { number: stageNumber(index + 1), total: folder.items.length })}
        <span className="font-medium text-gg-muted"> · {label}</span>
      </p>
      {item.itemType === "TEXTBOOK" && lastPage ? (
        <PageGoal item={item} lastPage={lastPage} totalPages={totalPages} />
      ) : null}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {getStoredUser() ? (
          <button
            type="button"
            className="gg-tool gap-1.5 px-3 py-1.5 text-xs font-bold"
            aria-pressed={item.completed}
            disabled={saving}
            onClick={toggleDone}
          >
            <Check className="h-4 w-4" />
            {item.completed ? t("Đã hoàn thành") : t("Đánh dấu hoàn thành")}
          </button>
        ) : null}
        <Link to={`/folder/${folderId}`} className="gg-btn px-3 py-1.5 text-xs font-bold">
          <MapIcon className="h-4 w-4" />
          {t("Về lộ trình")}
        </Link>
      </div>
    </aside>
  );
}

/**
 * Thanh nhắc "đang học một chặng của hành trang": hiện khi đường dẫn có `?backpack=&stage=`.
 * `lastPage`, `totalPages` chỉ dành cho trình đọc sách.
 */
function StageBar({ lastPage = 0, totalPages = 0, className = "" }) {
  const [params] = useSearchParams();
  const folderId = Number(params.get("backpack"));
  const stageId = Number(params.get("stage"));
  if (!folderId || !stageId) return null;
  return (
    <Stage
      key={`${folderId}:${stageId}`}
      folderId={folderId}
      stageId={stageId}
      lastPage={lastPage}
      totalPages={totalPages}
      className={className}
    />
  );
}

export default StageBar;
