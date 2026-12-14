import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Decks, Eye, User } from "../icons";
import CardArt from "../common/CardArt";
import StatBadge from "../common/StatBadge";
import { AuthorName } from "../profile/UserIdentityBadge";
import { isPlainClick, zoomProps } from "../../hooks/useZoomOpen";
import { playHoverSound } from "../../utils/uiSound";
import { t } from "../../i18n";

// Các lá nằm dưới, xa nhất vẽ trước
const LAYERS = [4, 3, 2, 1];

/** Một bộ thẻ dưới dạng xấp bài: rê chuột thì xòe quạt, bấm thì lao tới rồi mở. */
function DeckStack({ set, index, opening, onOpen, renderMenu, tourId, tag }) {
  const [pinned, setPinned] = useState(false);
  const path = `/set/${set.id}`;

  return (
    <li
      className="gg-deck gg-zoom"
      data-tour={tourId}
      data-pinned={pinned || undefined}
      {...zoomProps(opening, set.id)}
      onPointerEnter={(event) => event.pointerType === "mouse" && !opening && playHoverSound("peek")}
    >
      {tag}
      {LAYERS.map((layer) => (
        <span key={layer} className="gg-deck__back" data-layer={layer} aria-hidden="true" />
      ))}

      <div className="gg-deck__top gg-agent gg-ornate">
        <CardArt index={index} kind="DECK" icon={Decks} />
        <Link
          to={path}
          aria-label={set.title}
          className="gg-deck__hit"
          onClick={(event) => {
            if (!isPlainClick(event)) return;
            event.preventDefault();
            onOpen(set, event.currentTarget.closest("li"));
          }}
        />
        <h2 className="gg-deck__title line-clamp-3 pr-9 text-lg leading-snug font-bold [overflow-wrap:anywhere]">
          {set.title}
        </h2>
        {set.description ? (
          <p className="mt-1.5 line-clamp-2 text-sm text-gg-muted">{set.description}</p>
        ) : (
          <p className="mt-1.5 text-sm text-gg-muted italic">{t("Chưa có mô tả")}</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-gg-muted">
          <StatBadge icon={Decks} value={set.cardCount} label={t("thuật ngữ")} />
          <StatBadge icon={Eye} value={set.viewCount} label={t("lượt xem")} />
          <StatBadge icon={Bookmark} value={set.saveCount} label={t("lượt lưu")} active={set.isSaved} />
        </div>
        <div className="mt-3 flex items-end justify-between gap-2">
          <p className="inline-flex min-w-0 items-center gap-1.5 text-xs text-gg-muted">
            <User className="h-3.5 w-3.5 shrink-0" />
            <AuthorName user={set.user} className="truncate" />
          </p>
          <span className="shrink-0 text-xs font-bold text-gg-accent-text">{t("Xem chi tiết ➔")}</span>
        </div>
      </div>

      <div className="gg-deck__menu gg-agent-menu">{renderMenu(setPinned)}</div>
    </li>
  );
}

export default DeckStack;
