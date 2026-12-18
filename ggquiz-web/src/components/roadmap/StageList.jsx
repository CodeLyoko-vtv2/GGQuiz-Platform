import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Check, GripVertical } from "lucide-react";
import { Trash2 } from "../icons";
import VisibilityBadge from "../VisibilityBadge";
import StageLock from "./StageLock";
import { stageRequirement } from "../../domain/stageRules";
import { stageMeta } from "./stageMeta";
import { stageNumber } from "../../domain/roadmap";
import { t } from "../../i18n";

function RowButton({ label, ...props }) {
  return <button type="button" className="gg-tool h-8 w-8" aria-label={label} title={label} {...props} />;
}

/**
 * Danh sách chặng theo thứ tự lộ trình. Chủ hành trang kéo thả hoặc bấm mũi tên để đổi thứ tự,
 * và tháo học liệu khỏi balo. Chặng chỉ hoàn thành khi máy chủ xác thực (không tự đánh dấu được);
 * chặng chưa mở khóa phủ lớp khóa và không mở được (chủ balo vẫn sắp xếp / tháo được).
 */
function StageList({ items, isOwner, showVisibility, currentId, hrefOf, onMove, onRemove }) {
  const [dragging, setDragging] = useState(null);
  const [over, setOver] = useState(null);

  const endDrag = () => {
    setDragging(null);
    setOver(null);
  };

  const dragProps = (index) =>
    isOwner
      ? {
          draggable: true,
          onDragStart: (event) => {
            event.dataTransfer.effectAllowed = "move";
            // Firefox chỉ bắt đầu kéo khi có dữ liệu kèm theo
            event.dataTransfer.setData("text/plain", String(index));
            setDragging(index);
          },
          onDragEnd: endDrag,
          onDragOver: (event) => {
            if (dragging === null) return;
            event.preventDefault();
            setOver(index);
          },
          onDrop: (event) => {
            event.preventDefault();
            if (dragging !== null) onMove(dragging, index);
            endDrag();
          },
        }
      : {};

  return (
    <ol className="space-y-2">
      {items.map((item, index) => {
        const meta = stageMeta(item);
        const Icon = meta.icon;
        return (
          <li
            key={item.id}
            className="gg-stage-row"
            data-current={item.id === currentId}
            data-over={over === index && dragging !== index}
            data-dragging={dragging === index}
            data-locked={item.locked === true}
            {...dragProps(index)}
          >
            {item.locked ? <StageLock /> : null}
            {isOwner ? <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-gg-muted" aria-hidden="true" /> : null}
            <span className="w-7 shrink-0 text-center font-mono text-sm font-bold text-gg-muted">
              {stageNumber(index + 1)}
            </span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-gg-border text-gg-accent-text">
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="flex flex-wrap items-center gap-2 text-[11px] font-bold tracking-wide text-gg-accent-text uppercase">
                {meta.label}
                {showVisibility ? <VisibilityBadge visibility={item.visibility} /> : null}
              </p>
              {item.locked ? (
                <span className="block truncate font-bold text-gg-muted">{item.title}</span>
              ) : (
                <Link to={hrefOf(item)} className="block truncate font-bold text-gg-text hover:text-gg-accent-text">
                  {item.title}
                </Link>
              )}
              <p className="truncate text-xs text-gg-muted">{meta.detail}</p>
              {item.completed ? (
                <span className="gg-stage-done">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} /> {t("Đã chinh phục")}
                </span>
              ) : stageRequirement(item) ? (
                <p className="gg-stage-need">{t("Điều kiện: {requirement}", { requirement: stageRequirement(item) })}</p>
              ) : null}
            </div>
            <div className="gg-stage-row__tools ml-auto flex items-center gap-1.5">
              {isOwner ? (
                <>
                  <RowButton label={t("Chuyển lên")} disabled={index === 0} onClick={() => onMove(index, index - 1)}>
                    <ArrowUp className="h-4 w-4" />
                  </RowButton>
                  <RowButton
                    label={t("Chuyển xuống")}
                    disabled={index === items.length - 1}
                    onClick={() => onMove(index, index + 1)}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </RowButton>
                  <RowButton label={t("Tháo khỏi hành trang")} onClick={() => onRemove(item)}>
                    <Trash2 className="h-4 w-4" />
                  </RowButton>
                </>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default StageList;
