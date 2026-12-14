import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import AdventureBackpack from "./AdventureBackpack";
import AuthorLink from "../profile/AuthorLink";
import VisibilityBadge from "../VisibilityBadge";
import useZoomOpen from "../../hooks/useZoomOpen";
import { playUiSound } from "../../utils/uiSound";
import { t } from "../../i18n";
import "./backpack.css";

// Balo lao vào giữa màn hình rồi mở vào bản đồ lộ trình
const OPEN_MS = 480;
const EASE = [0.55, 0, 0.2, 1];
// Chỉ đổi transform và opacity: làm mờ cả lưới balo SVG thì giật khi có nhiều balo
const REST = { x: 0, y: 0, scale: 1, opacity: 1, zIndex: 0 };

const isPlainClick = (event) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

function BackpackCard({ folder, opening, onOpen, menu, showOwner }) {
  const [hover, setHover] = useState(false);
  const artRef = useRef(null);
  const chosen = opening === folder.id;
  const total = folder.itemCount || 0;
  const done = folder.completedCount;

  const reveal = () => {
    setHover(true);
    playUiSound("unlock");
  };

  return (
    <article className="gg-packcard">
      <Link
        to={`/folder/${folder.id}`}
        className="gg-packcard__hit"
        onPointerEnter={(event) => event.pointerType === "mouse" && reveal()}
        onPointerLeave={() => setHover(false)}
        onFocus={(event) => event.target.matches(":focus-visible") && reveal()}
        onBlur={() => setHover(false)}
        onClick={(event) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          onOpen(folder, artRef.current);
        }}
      >
        <span ref={artRef} className="gg-packcard__art">
          <AdventureBackpack folder={folder} open={hover || chosen} />
        </span>
        <span className="line-clamp-2 font-display text-lg font-bold [overflow-wrap:anywhere] text-gg-text">
          {folder.name}
        </span>
        <span className="mt-1 flex flex-wrap items-center justify-center gap-2 text-sm text-gg-muted">
          {done === undefined
            ? t("{count} chặng", { count: total })
            : t("Đã vượt qua {done} / {total} chặng", { done, total })}
          <VisibilityBadge visibility={folder.visibility} />
        </span>
        {done === undefined ? null : (
          <span className="gg-xp mt-auto" aria-hidden="true">
            <span style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
          </span>
        )}
      </Link>
      {showOwner && folder.owner ? <AuthorLink author={folder.owner} className="mt-2 self-center" /> : null}
      {menu ? <div className="gg-packcard__menu">{menu}</div> : null}
    </article>
  );
}

/**
 * Lưới balo hành trang. Mỗi hành trang cần { id, name, backpack, visibility, itemCount, completedCount? };
 * `menuFor(folder)` trả về menu "..." của thẻ (chỉ ở trang của chủ); `showOwner` ghi tên chủ dưới balo.
 */
function BackpackGrid({ folders, menuFor, showOwner = false, badgeFor }) {
  const navigate = useNavigate();
  const { opening, open: zoomOpen } = useZoomOpen({ duration: OPEN_MS, maxScale: 3.4 });

  const open = (folder, element) => {
    if (opening) return;
    playUiSound("open");
    zoomOpen(folder.id, element, () => navigate(`/folder/${folder.id}`, { state: { fromBackpack: true } }));
  };

  const animationFor = (folder) => {
    if (!opening) return REST;
    if (opening.id !== folder.id) return { ...REST, scale: 0.86, opacity: 0.1 };
    const { x, y, scale } = opening;
    return { ...REST, x, y, scale, opacity: [1, 1, 0], zIndex: 40 };
  };

  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {folders.map((folder, index) => (
        <Motion.li
          key={folder.id}
          data-tour={index === 0 ? "backpack-first" : undefined}
          className={opening?.id === folder.id ? "relative will-change-transform" : "relative"}
          animate={animationFor(folder)}
          transition={{ duration: OPEN_MS / 1000, ease: EASE }}
        >
          {badgeFor?.(folder)}
          <BackpackCard folder={folder} opening={opening?.id} onOpen={open} menu={menuFor?.(folder)} showOwner={showOwner} />
        </Motion.li>
      ))}
    </ul>
  );
}

export default BackpackGrid;
