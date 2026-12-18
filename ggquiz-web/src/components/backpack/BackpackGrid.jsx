import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion as Motion } from "framer-motion";
import AdventureBackpack from "./AdventureBackpack";
import { User } from "../icons";
import { AuthorName } from "../profile/UserIdentityBadge";
import VisibilityBadge from "../VisibilityBadge";
import ResourceStats from "../resources/ResourceStats";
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
        data-foot={showOwner && folder.owner ? "" : undefined}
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
          {done === undefined ? null : t("Đã vượt qua {done} / {total} chặng", { done, total })}
          <VisibilityBadge visibility={folder.visibility} />
        </span>
        <ResourceStats
          type="folder"
          item={folder}
          // Có tiến độ thì dòng chữ ở trên đã ghi số chặng
          omit={done === undefined ? undefined : "stages"}
          className="mt-2 justify-center text-xs text-gg-muted"
        />
        {done === undefined ? null : (
          <span className="gg-xp mt-auto" aria-hidden="true">
            <span style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
          </span>
        )}
      </Link>
      {/* Chân thẻ giống Bộ thẻ và Bí kíp; nằm ngoài liên kết của thẻ vì tên tác giả là một liên kết riêng */}
      {showOwner && folder.owner ? (
        <div className="gg-packcard__foot">
          <p className="inline-flex min-w-0 items-center gap-1.5 text-xs text-gg-muted">
            <User className="h-3.5 w-3.5 shrink-0" />
            <AuthorName user={folder.owner} className="truncate" />
          </p>
          <span className="shrink-0 text-xs font-bold text-gg-accent-text">{t("Xem chi tiết ➔")}</span>
        </div>
      ) : null}
      {menu ? <div className="gg-packcard__menu">{menu}</div> : null}
    </article>
  );
}

/**
 * Lưới balo hành trang. Mỗi hành trang cần { id, name, backpack, visibility, itemCount, completedCount? };
 * `menuFor(folder)` trả về menu "..." của thẻ (chỉ ở trang của chủ); `showOwner` ghi tên người tạo ở chân thẻ.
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
