import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import {
  Bookmark,
  CalendarPlus,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { RESOURCES } from "../../api/resourceApi";
import useResourceActions from "../../hooks/useResourceActions";
import ConfirmDeleteModal from "../ConfirmDeleteModal";
import CreateFolderModal from "../CreateFolderModal";
import ShareModal from "../share/ShareModal";
import { SAVED_CLASS } from "./savedStyle";

const MENU_WIDTH = 192;

const DELETE_COPY = {
  studyset: {
    title: "Xóa học phần?",
    warning: "Học phần cùng toàn bộ thẻ và kết quả học sẽ bị xóa vĩnh viễn, không thể khôi phục.",
  },
  exam: {
    title: "Xóa đề thi?",
    warning:
      "Đề thi cùng các đợt thi đã tổ chức và kết quả của thí sinh sẽ bị xóa vĩnh viễn, không thể khôi phục.",
  },
  folder: {
    title: "Xóa thư mục?",
    warning:
      "Thư mục sẽ bị xóa vĩnh viễn và không thể khôi phục. Các tài liệu bên trong vẫn được giữ lại.",
  },
};

const BUTTON_CLASS = {
  card: "flex h-9 w-9 items-center justify-center text-slate-400 transition hover:bg-gg-accent/15 hover:text-gg-text",
  page: "flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-gray-50 text-gray-600 shadow-sm transition hover:border-gray-300 hover:bg-white hover:text-gray-900",
};

const ITEM_CLASS =
  "flex w-full items-center gap-2 border px-3 py-2 text-left text-sm font-medium transition hover:bg-gg-accent/15 focus-visible:bg-gg-accent/15 focus-visible:outline-none";
// Mục đã lưu luôn sáng; rê chuột / bàn phím thì đậm viền để vẫn thấy đang trỏ vào đâu
const SAVED_ITEM_CLASS = `${SAVED_CLASS} hover:border-gg-accent focus-visible:border-gg-accent`;

/**
 * Menu "..." dùng chung cho thẻ ngoài danh sách và trang chi tiết.
 *   type: "studyset" | "exam" | "folder"
 *   resource: { id, title | name, visibility, isSaved, saveCount }
 *   isOwner: chỉ chủ sở hữu thấy "Chỉnh sửa" và "Xóa"
 *   onChange(patch), onDeleted(resource): để trang cập nhật dữ liệu của mình
 *   onOpenChange(open): menu hoặc hộp thoại của nó đang mở (trang có phím tắt cần biết)
 */
function ResourceActionMenu({
  type,
  resource,
  isOwner = false,
  variant = "card",
  label,
  onChange,
  onDeleted,
  onOpenChange,
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const [dialog, setDialog] = useState(null); // "share" | "delete" | "edit"
  const [editing, setEditing] = useState(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const menuId = useId();
  const { toggleSave, addToCalendar, remove, deleting } = useResourceActions({
    type,
    resource,
    onChange,
    onDeleted,
  });
  const { noun, editPath } = RESOURCES[type];
  const title = resource.title ?? resource.name ?? "";

  const busy = open || dialog !== null;
  const openChangeRef = useRef(onOpenChange);
  useEffect(() => {
    openChangeRef.current = onOpenChange;
  });
  useEffect(() => {
    if (!busy) return undefined;
    openChangeRef.current?.(true);
    return () => openChangeRef.current?.(false);
  }, [busy]);

  const closeMenu = () => {
    setOpen(false);
    setPosition(null);
  };

  // Menu vẽ thẳng vào body để không bị khung thẻ (clip-path, transform) cắt mất
  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const height = panelRef.current?.offsetHeight || 0;
      const below = rect.bottom + 4;
      const above = rect.top - 4 - height;
      setPosition({
        top: below + height > window.innerHeight - 8 && above > 8 ? above : below,
        left: Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8)),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  const placed = position !== null;
  useEffect(() => {
    if (open && placed) {
      panelRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
    }
  }, [open, placed]);

  useEffect(() => {
    if (!open) return undefined;
    const close = () => {
      setOpen(false);
      setPosition(null);
    };
    const onPointerDown = (event) => {
      if (buttonRef.current?.contains(event.target) || panelRef.current?.contains(event.target)) return;
      close();
    };
    const onKeyDown = (event) => {
      // Tab: đóng menu, trả tiêu điểm về nút rồi để trình duyệt đi tiếp từ đó
      if (event.key === "Escape" || event.key === "Tab") {
        close();
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      const entries = [...(panelRef.current?.querySelectorAll('[role="menuitem"]') || [])];
      if (!entries.length) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const index = entries.indexOf(document.activeElement);
      entries[(index + step + entries.length) % entries.length].focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const pick = (action) => () => {
    closeMenu();
    // Trả tiêu điểm về nút "..." để hộp thoại mở sau đó biết chỗ quay lại
    buttonRef.current?.focus();
    action();
  };

  const closeDialog = () => {
    setDialog(null);
    buttonRef.current?.focus();
  };

  const canSave = type !== "folder";
  const items = [
    canSave && {
      key: "save",
      icon: Bookmark,
      filled: resource.isSaved,
      text: resource.isSaved ? "Bỏ lưu" : "Lưu",
      onSelect: toggleSave,
    },
    { key: "share", icon: Share2, text: "Chia sẻ", onSelect: () => setDialog("share") },
    isOwner && {
      key: "edit",
      icon: Pencil,
      text: "Chỉnh sửa",
      to: editPath?.(resource.id),
      // Thư mục không có trang chỉnh sửa riêng: sửa trong hộp thoại
      onSelect: () => {
        setEditing(resource);
        setDialog("edit");
      },
    },
    type !== "folder" && {
      key: "calendar",
      icon: CalendarPlus,
      text: "Thêm vào lịch",
      onSelect: addToCalendar,
    },
    isOwner && {
      key: "delete",
      icon: Trash2,
      text: "Xóa",
      danger: true,
      onSelect: () => setDialog("delete"),
    },
  ].filter(Boolean);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? closeMenu() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label || `Tùy chọn ${noun} ${title}`}
        title="Thêm"
        className={`shrink-0 ${BUTTON_CLASS[variant]}`}
      >
        <MoreHorizontal className="h-5 w-5" />
      </button>

      {open
        ? createPortal(
            <div
              ref={panelRef}
              id={menuId}
              role="menu"
              aria-label={label || `Tùy chọn ${noun}`}
              style={{
                width: MENU_WIDTH,
                top: position?.top ?? 0,
                left: position?.left ?? 0,
                visibility: position ? "visible" : "hidden",
              }}
              className="fixed z-[100] border border-gg-accent/30 bg-gg-panel p-2 text-gg-text shadow-lg"
            >
              {items.map(({ key, icon: Icon, filled, text, to, onSelect, danger }) => {
                const content = (
                  <>
                    <Icon className="h-4 w-4 shrink-0" fill={filled ? "currentColor" : "none"} />
                    {text}
                  </>
                );
                return to ? (
                  <Link key={key} to={to} role="menuitem" onClick={closeMenu} className={`${ITEM_CLASS} border-transparent`}>
                    {content}
                  </Link>
                ) : (
                  <button
                    key={key}
                    type="button"
                    role="menuitem"
                    onClick={pick(onSelect)}
                    className={`${ITEM_CLASS} ${filled ? SAVED_ITEM_CLASS : "border-transparent"} ${
                      danger ? "text-red-600 hover:bg-red-500/10 dark:text-red-400" : ""
                    }`}
                  >
                    {content}
                  </button>
                );
              })}
            </div>,
            document.body
          )
        : null}

      <ShareModal
        open={dialog === "share"}
        type={type}
        resourceId={resource.id}
        title={title}
        visibility={resource.visibility}
        onClose={closeDialog}
      />

      {dialog === "delete"
        ? createPortal(
            <ConfirmDeleteModal
              title={DELETE_COPY[type].title}
              itemName={title}
              warning={DELETE_COPY[type].warning}
              loading={deleting}
              onCancel={closeDialog}
              onConfirm={async () => {
                if (await remove()) setDialog(null);
              }}
            />,
            document.body
          )
        : null}

      {dialog === "edit"
        ? createPortal(
            <CreateFolderModal
              open
              folder={editing}
              onClose={closeDialog}
              onUpdated={(folder) => {
                onChange?.({
                  name: folder.name,
                  visibility: folder.visibility,
                  ...(folder.updatedAt ? { updatedAt: folder.updatedAt } : {}),
                });
                closeDialog();
              }}
            />,
            document.body
          )
        : null}
    </>
  );
}

export default ResourceActionMenu;
