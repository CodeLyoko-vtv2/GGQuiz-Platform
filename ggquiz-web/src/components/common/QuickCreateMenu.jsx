import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { Bot, ClipboardList, Layers3, PenLine, Plus } from "lucide-react";
import { openAssistant } from "../ai/openAssistant";
import SideTooltip from "../layout/SideTooltip";

const TOOLS = {
  studyset: { label: "Tạo học phần", manualPath: "/create-set", icon: Layers3 },
  exam: { label: "Tạo đề thi", manualPath: "/exams/create", icon: ClipboardList },
};

const PANEL_WIDTH = 288;

const itemClass =
  "flex w-full items-start gap-3 px-3 py-2.5 text-left transition hover:bg-gg-accent/15 focus-visible:bg-gg-accent/15 focus-visible:outline-none";

function ItemText({ title, description }) {
  return (
    <span className="min-w-0">
      <span className="block text-sm font-bold text-gg-text">{title}</span>
      <span className="mt-0.5 block text-xs leading-snug text-gg-muted">{description}</span>
    </span>
  );
}

/**
 * "+ Tạo học phần" / "+ Tạo đề thi": dấu cộng xoay một vòng và mở menu chọn
 * tạo thủ công hoặc tạo bằng Trợ thủ.
 *   variant "button": nút ở đầu trang
 *   variant "sidebar": mục trên thanh điều hướng, menu bật ra bên cạnh
 */
function QuickCreateMenu({
  tool,
  variant = "button",
  collapsed = false,
  className = "",
  buttonClassName = "",
  onSelect,
}) {
  const [open, setOpen] = useState(false);
  // Đổi key của dấu cộng để hiệu ứng xoay chạy lại mỗi lần mở
  const [spin, setSpin] = useState(0);
  const [position, setPosition] = useState(null);
  const ref = useRef(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const { label, manualPath, icon: ToolIcon } = TOOLS[tool];
  const inSidebar = variant === "sidebar";
  const spinClass = spin ? "gg-spin-once" : "";

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (ref.current?.contains(event.target) || panelRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const onKeyDown = (event) => {
      // Menu của thanh bên nằm cuối trang: Tab thì đóng và đi tiếp từ chính nút mở
      if (event.key !== "Escape" && !(inSidebar && event.key === "Tab")) return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, inSidebar]);

  // Thanh bên có vùng cuộn nên menu phải vẽ thẳng vào body
  useLayoutEffect(() => {
    if (!open || !inSidebar) {
      setPosition(null);
      return undefined;
    }
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(PANEL_WIDTH, window.innerWidth - 16);
      const height = panelRef.current?.offsetHeight || 0;
      // Không đủ chỗ bên phải (ngăn kéo trên điện thoại) thì mở ngay dưới nút
      const fitsRight = rect.right + 14 + width <= window.innerWidth - 8;
      const top = fitsRight ? rect.top : rect.bottom + 4;
      setPosition({
        width,
        left: fitsRight ? rect.right + 14 : Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)),
        top: Math.max(8, Math.min(top, window.innerHeight - height - 8)),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, inSidebar]);

  const placed = position !== null;
  useEffect(() => {
    if (open && placed) panelRef.current?.querySelector('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [open, placed]);

  const toggle = () => {
    if (!open) setSpin((value) => value + 1);
    setOpen(!open);
  };

  const choose = () => {
    setOpen(false);
    onSelect?.();
  };

  const options = (
    <>
      <Link to={manualPath} role="menuitem" onClick={choose} className={itemClass}>
        <PenLine className="mt-0.5 h-4 w-4 shrink-0 text-gg-accent" />
        <ItemText title="Tạo thủ công" description="Tự nhập và biên soạn nội dung theo ý muốn" />
      </Link>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          choose();
          openAssistant(tool);
        }}
        className={itemClass}
      >
        <Bot className="mt-0.5 h-4 w-4 shrink-0 text-gg-accent" />
        <ItemText title="Tạo bằng Trợ thủ" description="Trợ thủ tự động tạo từ chủ đề hoặc tài liệu" />
      </button>
    </>
  );

  const trigger = (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-haspopup="menu"
      aria-label={collapsed ? label : undefined}
      className={buttonClassName}
    >
      {!inSidebar ? (
        <>
          <Plus key={spin} className={`h-4 w-4 ${spinClass}`} />
          {label}
        </>
      ) : collapsed ? (
        // Thu gọn: biểu tượng của loại tài liệu kèm dấu cộng nhỏ ở góc
        <span className="relative">
          <ToolIcon className="h-5 w-5" />
          <Plus key={spin} className={`absolute -top-1.5 -right-2 h-3 w-3 ${spinClass}`} strokeWidth={3} />
        </span>
      ) : (
        <>
          <Plus key={spin} className={`h-5 w-5 shrink-0 ${spinClass}`} />
          <span className="truncate">{label}</span>
        </>
      )}
    </button>
  );

  if (inSidebar) {
    return (
      <div ref={ref} className={className}>
        <SideTooltip label={label} enabled={collapsed && !open} className="flex justify-center">
          {trigger}
        </SideTooltip>
        {open
          ? createPortal(
              <div
                ref={panelRef}
                role="menu"
                aria-label={label}
                style={{
                  width: position?.width ?? PANEL_WIDTH,
                  top: position?.top ?? 0,
                  left: position?.left ?? 0,
                  visibility: position ? "visible" : "hidden",
                }}
                className="fixed z-[130] border border-gg-accent/30 bg-gg-panel p-2 text-left shadow-lg"
              >
                {options}
              </div>,
              document.body
            )
          : null}
      </div>
    );
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {trigger}
      {open ? (
        <div
          role="menu"
          aria-label={label}
          className="absolute top-full right-0 z-30 mt-2 w-64 border border-gg-accent/30 bg-gg-panel p-2 text-left shadow-lg sm:w-72"
        >
          {options}
        </div>
      ) : null}
    </div>
  );
}

export default QuickCreateMenu;
