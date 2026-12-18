import { Link } from "react-router-dom";
import { Check, Flag, Lock, Play, RotateCcw, Star } from "lucide-react";
import StageLock from "./StageLock";
import { stageRequirement } from "../../domain/stageRules";
import { Explorer } from "./MapArt";
import { stageMeta } from "./stageMeta";
import { stageNumber } from "../../domain/roadmap";
import { t } from "../../i18n";

function StageCard({ item, meta, number, href, placement }) {
  return (
    <div className="gg-stage-card" data-x={placement.x} data-y={placement.y}>
      <div className="gg-menu p-3 text-left">
        <p className="font-mono text-[11px] font-bold tracking-widest text-gg-muted">STAGE {stageNumber(number)}</p>
        <p className="mt-0.5 line-clamp-2 text-sm font-bold [overflow-wrap:anywhere] text-gg-text">{item.title}</p>
        <p className="mt-1 inline-block border border-gg-accent/50 px-1.5 py-0.5 text-[11px] font-bold text-gg-accent-text">
          {meta.label}
        </p>
        <p className="mt-1 line-clamp-2 text-xs text-gg-muted">{meta.detail}</p>
        {!item.completed && stageRequirement(item) ? (
          <p className="mt-1 text-xs font-semibold text-gg-text">
            {t("Điều kiện: {requirement}", { requirement: stageRequirement(item) })}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {item.locked ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gg-muted">
              <Lock className="h-3.5 w-3.5" />
              {t("Hoàn thành chặng trước để mở khóa")}
            </span>
          ) : (
            <Link to={href} className="gg-btn-primary px-3 py-1.5 text-xs">
              {item.completed ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {item.completed ? t("Luyện lại") : t("Chinh phục ngay")}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

/** Một trạm trên bản đồ: huy hiệu loại học liệu, số chặng, trạng thái và thẻ thông tin. */
function StageNode({ node, uiStyle, current, open, href, onHover, onPin }) {
  const { item, number, x, y } = node;
  const meta = stageMeta(item);
  const Icon = meta.icon;
  const state = item.completed ? "done" : item.locked ? "locked" : current ? "current" : "todo";
  // Thẻ thông tin mở về phía giữa bản đồ để không tràn ra ngoài
  const placement = { x: x > 55 ? "left" : "right", y: y > 50 ? "up" : "down" };

  return (
    <div
      className="gg-node"
      style={{ left: `${x}%`, top: `${y}%` }}
      data-state={state}
      data-open={open}
      onPointerEnter={(event) => event.pointerType === "mouse" && onHover(item.id)}
      onPointerLeave={(event) => event.pointerType === "mouse" && onHover(null)}
    >
      {current ? <Explorer uiStyle={uiStyle} /> : null}
      <button
        type="button"
        className="gg-node__medal"
        data-sfx
        aria-expanded={open}
        aria-label={t("Chặng {number}: {title}", { number, title: item.title })}
        onClick={() => onPin(item.id)}
      >
        <Icon className="gg-node__icon" />
        {item.locked ? <StageLock compact /> : null}
      </button>
      {item.completed ? (
        <span className="gg-node__badge" aria-hidden="true">
          {uiStyle === "fantasy" ? <Flag className="h-3 w-3" /> : <Check className="h-3 w-3" strokeWidth={3.5} />}
        </span>
      ) : null}
      {item.completed && uiStyle === "fantasy" ? (
        <span className="gg-node__stars" aria-hidden="true">
          {[0, 1, 2].map((star) => (
            <Star key={star} className="h-3 w-3" />
          ))}
        </span>
      ) : null}
      <span className="gg-node__tag" aria-hidden="true">
        STAGE {stageNumber(number)}
      </span>
      {current ? (
        <Link to={href} className="gg-node__go gg-btn-primary">
          {t("Chinh phục ngay")}
        </Link>
      ) : null}
      {open ? (
        <StageCard
          item={item}
          meta={meta}
          number={number}
          href={href}
          placement={placement}
        />
      ) : null}
    </div>
  );
}

export default StageNode;
