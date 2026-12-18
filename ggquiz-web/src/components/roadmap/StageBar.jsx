import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowRight, Check, Lock, Map as MapIcon, Target } from "lucide-react";
import { getStoredUser } from "../../api/client";
import { getBackpack, verifyStage } from "../../api/folderApi";
import { featureErrorMessage } from "../../api/featureError";
import { stageMeta } from "./stageMeta";
import { adAtBackpackHalf } from "../../ads/backpackAd";
import { stageHref, stageNumber } from "../../domain/roadmap";
import { stageRequirement } from "../../domain/stageRules";
import { onStageEvidence } from "../../utils/stageEvidence";
import { t } from "../../i18n";

/** Trang đích của một chặng sách. */
const targetPage = (item, totalPages) => item.pageTo ?? (totalPages || item.totalPages || 0);

/** Đích đọc của một chặng sách: trang đang mở cuối cùng so với phạm vi đã đặt. */
function PageGoal({ item, lastPage, totalPages }) {
  const from = item.pageFrom ?? 1;
  const to = targetPage(item, totalPages);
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

/** Bằng chứng vừa báo (utils/stageEvidence.js) có liên quan tới chặng này không. */
function concerns(item, evidence) {
  const sameRef = Number(evidence.refId) === item.refId;
  switch (evidence.kind) {
    case "set":
      return sameRef && (item.itemType === "STUDY_SET" || (item.itemType === "SET_GAME" && item.gameId === "flashcards"));
    case "game":
      return sameRef && item.itemType === "SET_GAME" && evidence.game?.gameId === item.gameId;
    case "exam":
      return sameRef && item.itemType === "EXAM";
    case "book":
      return (sameRef && item.itemType === "TEXTBOOK") || item.itemType === "BOOKSHELF";
    default:
      return false;
  }
}

function Stage({ folderId, stageId, lastPage, totalPages, className }) {
  const [folder, setFolder] = useState(null);
  const [checking, setChecking] = useState(false);
  const busy = useRef(false);
  const loggedIn = Boolean(getStoredUser());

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
  const item = index >= 0 ? folder.items[index] : null;
  const waiting = Boolean(item && loggedIn && !item.completed && !item.locked);

  /** Nhờ máy chủ xác thực; đạt thì cập nhật lộ trình, mở khóa chặng kế tiếp và báo cho người học. */
  const verify = useCallback(
    async (claim, { silent = false } = {}) => {
      if (busy.current) return;
      busy.current = true;
      setChecking(true);
      try {
        const result = await verifyStage(folderId, stageId, claim);
        if (!result.completed) return;
        const before = folder.items;
        setFolder((current) => ({
          ...current,
          items: current.items.map((entry) =>
            entry.id === stageId
              ? { ...entry, completed: true, locked: false }
              : entry.id === result.nextItemId
                ? { ...entry, locked: false }
                : entry
          ),
        }));
        toast.success(
          result.nextItemId ? t("Đã chinh phục chặng! Chặng kế tiếp đã mở khóa.") : t("Đã chinh phục chặng cuối của hành trang!")
        );
        adAtBackpackHalf(folderId, before, stageId, true);
      } catch (error) {
        if (!silent) toast.error(featureErrorMessage(error));
      } finally {
        busy.current = false;
        setChecking(false);
      }
    },
    [folder, folderId, stageId]
  );

  // Mở trang của chặng: thành tích đã đạt trước đó (điểm thi thử, trang đã đọc...) được tính ngay
  const checkedOnOpen = useRef(false);
  useEffect(() => {
    if (!waiting || checkedOnOpen.current) return;
    checkedOnOpen.current = true;
    verify({}, { silent: true });
  }, [waiting, verify]);

  // Làm xong một việc ngay trên trang (học hết bộ thẻ, thắng trận, đọc tới đích)
  const goal = item?.itemType === "TEXTBOOK" ? targetPage(item, totalPages) : 0;
  useEffect(() => {
    if (!waiting) return undefined;
    return onStageEvidence((evidence) => {
      if (!concerns(item, evidence)) return;
      // Sách: chỉ hỏi máy chủ khi đã mở tới trang đích, không phải mỗi lần lật trang
      if (evidence.kind === "book" && item.itemType === "TEXTBOOK" && goal && lastPage < goal) return;
      verify(evidence.kind === "game" ? { game: evidence.game } : {});
    });
  }, [waiting, item, goal, lastPage, verify]);

  if (!item) return null;
  const { label } = stageMeta(item);
  const next = folder.items[index + 1];

  return (
    <aside
      aria-label={t("Chặng đang học")}
      className={`gg-stage-bar flex flex-wrap items-center gap-x-4 gap-y-2 border border-gg-border bg-gg-panel px-3 py-2 text-sm text-gg-text ${className}`}
      data-state={item.completed ? "done" : item.locked ? "locked" : "todo"}
    >
      <p className="min-w-0 truncate font-bold">
        {t("Chặng {number} / {total}", { number: stageNumber(index + 1), total: folder.items.length })}
        <span className="font-medium text-gg-muted"> · {label}</span>
      </p>
      {item.itemType === "TEXTBOOK" && lastPage && !item.completed ? (
        <PageGoal item={item} lastPage={lastPage} totalPages={totalPages} />
      ) : null}

      {item.completed ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gg-accent-text" role="status">
          <Check className="h-4 w-4" strokeWidth={3} />
          {t("Đã chinh phục chặng này")}
        </span>
      ) : item.locked ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gg-muted" role="status">
          <Lock className="h-4 w-4" />
          {t("Chặng đang khóa: hoàn thành chặng trước để mở khóa")}
        </span>
      ) : (
        <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-gg-muted" role="status">
          <Target className="h-4 w-4 shrink-0 text-gg-accent-text" />
          {loggedIn
            ? checking
              ? t("Đang kiểm tra kết quả...")
              : t("Điều kiện: {requirement}", { requirement: stageRequirement(item) })
            : t("Đăng nhập để lưu tiến độ chinh phục của bạn.")}
        </span>
      )}

      <div className="ml-auto flex flex-wrap items-center gap-2">
        {item.completed && next && !next.locked ? (
          <Link to={stageHref(next, folderId)} className="gg-btn-primary px-3 py-1.5 text-xs font-bold">
            {t("Chặng kế tiếp")}
            <ArrowRight className="h-4 w-4" />
          </Link>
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
 * Chặng hoàn thành khi máy chủ xác thực điều kiện thật (domain/stageRules.js); không có nút tự đánh dấu.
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
