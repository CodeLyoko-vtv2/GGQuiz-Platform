import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  BookOpen,
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Folder,
  Home,
  Languages,
  Layers3,
  Library,
  Plus,
  X,
} from "lucide-react";
import SideTooltip from "./SideTooltip";
import QuickCreateMenu from "../common/QuickCreateMenu";

const primaryItems = [{ to: "/", label: "Trang chủ", icon: Home }];

const studyItems = [
  { to: "/library", label: "Thư viện", icon: Library },
  { to: "/flashcards", label: "Thẻ ghi nhớ", icon: Layers3 },
  { to: "/practice-tests", label: "Đề thi", icon: ClipboardList },
  { to: "/curriculum", label: "Giáo trình", icon: BookOpen },
];

const toolItems = [
  {
    id: "translate",
    label: "Từ điển",
    icon: Languages,
    action: "open-translate",
  },
  {
    id: "ai-assistant",
    label: "Trợ thủ",
    icon: Bot,
    action: "open-ai",
  },
  { to: "/schedule", label: "Thời khóa biểu", icon: CalendarDays },
];

// Viền trong suốt sẵn để rê chuột không làm chữ nhích; mục đang chọn có thêm thanh nhấn bên trái
const itemState = (active) =>
  active
    ? "border-gg-accent bg-gg-accent/15 font-bold text-gg-accent before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-gg-accent"
    : "border-transparent font-medium text-gg-muted hover:border-gg-accent hover:text-gg-text";

// Khoảng cách đủ gọn để cả bốn nhóm mục vừa chiều cao màn hình máy tính xách tay
const TOOL_SIZE = "py-2 short:py-1";

const itemClass = (active, isCollapsed, size) =>
  `gg-cut-sm relative flex items-center border text-sm transition ${
    isCollapsed ? "h-10 w-11 justify-center short:h-8" : `w-full gap-3 px-3 ${size}`
  } ${itemState(active)}`;

function NavItem({
  item,
  onClose,
  isCollapsed,
  onOpenTranslate,
  onToggleAi,
  aiOpen,
  size = TOOL_SIZE,
}) {
  const Icon = item.icon;
  const content = (
    <>
      <Icon className="h-5 w-5 shrink-0" strokeWidth={2} />
      {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
    </>
  );
  const isAi = item.action === "open-ai";

  return (
    <SideTooltip label={item.label} enabled={isCollapsed} className="flex justify-center">
      {item.action ? (
        <button
          type="button"
          onClick={() => {
            if (item.action === "open-translate") onOpenTranslate?.();
            if (isAi) onToggleAi?.();
            // Đóng menu mobile; trên desktop giữ sidebar trái
            if (!isAi || typeof window === "undefined" || window.innerWidth < 768) {
              onClose?.();
            }
          }}
          aria-label={isCollapsed ? item.label : undefined}
          className={itemClass(isAi && aiOpen, isCollapsed, size)}
        >
          {content}
        </button>
      ) : (
        <NavLink
          to={item.to}
          end={item.to === "/"}
          onClick={onClose}
          aria-label={isCollapsed ? item.label : undefined}
          className={({ isActive }) => itemClass(isActive, isCollapsed, size)}
        >
          {content}
        </NavLink>
      )}
    </SideTooltip>
  );
}

function SectionTitle({ children, isCollapsed }) {
  if (isCollapsed) return null;
  return (
    <p className="px-3 pb-2 font-display text-[11px] font-semibold tracking-[0.18em] text-gg-muted uppercase short:pb-0.5">
      {children}
    </p>
  );
}

function Divider({ isCollapsed }) {
  return <div className={`my-2.5 border-b border-gg-accent/20 short:my-1.5 ${isCollapsed ? "mx-1" : "mx-1.5"}`} />;
}

/** "+ Tạo thư mục": dấu cộng xoay một vòng khi bấm, giống Tạo học phần và Tạo đề thi. */
function CreateFolderButton({ isCollapsed, onClick }) {
  const [spin, setSpin] = useState(0);
  const spinClass = spin ? "gg-spin-once" : "";

  return (
    <SideTooltip label="Tạo thư mục" enabled={isCollapsed} className="flex justify-center">
      <button
        type="button"
        onClick={() => {
          setSpin((value) => value + 1);
          onClick();
        }}
        aria-label={isCollapsed ? "Tạo thư mục" : undefined}
        className={itemClass(false, isCollapsed, TOOL_SIZE)}
      >
        {isCollapsed ? (
          // Thu gọn: biểu tượng của loại tài liệu kèm dấu cộng nhỏ ở góc
          <span className="relative">
            <Folder className="h-5 w-5" />
            <Plus key={spin} className={`absolute -top-1.5 -right-2 h-3 w-3 ${spinClass}`} strokeWidth={3} />
          </span>
        ) : (
          <>
            <Plus key={spin} className={`h-5 w-5 shrink-0 ${spinClass}`} />
            <span className="truncate">Tạo thư mục</span>
          </>
        )}
      </button>
    </SideTooltip>
  );
}

function SidebarNav({
  isCollapsed,
  onClose,
  showCloseButton,
  onToggleCollapse,
  showToggle,
  onOpenTranslate,
  onToggleAi,
  aiOpen,
  onCreateFolder,
}) {
  return (
    <>
      <div
        className={`flex h-16 items-center border-b border-gg-accent/20 ${
          isCollapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
        }`}
      >
        <Link
          to="/"
          onClick={onClose}
          title="Trang chủ"
          className={`flex min-w-0 items-center transition hover:opacity-90 ${
            isCollapsed ? "justify-center" : "gap-2"
          }`}
        >
          <img src="/logo-icon.png" alt="GGQuiz" className="h-9 w-9 shrink-0 object-cover" />
          {!isCollapsed ? (
            <span className="font-display truncate text-lg font-bold tracking-[0.08em] uppercase">GGQuiz</span>
          ) : null}
        </Link>

        {showCloseButton ? (
          <button
            type="button"
            onClick={onClose}
            className="gg-cut-sm p-2 text-gg-muted transition hover:border hover:border-gg-accent hover:text-gg-text md:hidden"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav
        className={`flex flex-1 flex-col overflow-x-hidden overflow-y-auto py-3 short:py-2 ${
          isCollapsed ? "px-2" : "px-3"
        }`}
      >
        <div className="space-y-1.5 short:space-y-1">
          {primaryItems.map((item) => (
            <NavItem
              key={item.to}
              item={item}
              onClose={onClose}
              isCollapsed={isCollapsed}
              size="py-2.5 short:py-1.5"
            />
          ))}
        </div>

        <Divider isCollapsed={isCollapsed} />
        <SectionTitle isCollapsed={isCollapsed}>Học tập và luyện thi</SectionTitle>
        <div className="space-y-1">
          {studyItems.map((item) => (
            <NavItem key={item.to} item={item} onClose={onClose} isCollapsed={isCollapsed} />
          ))}
        </div>

        <Divider isCollapsed={isCollapsed} />
        <SectionTitle isCollapsed={isCollapsed}>Bộ công cụ tiện ích</SectionTitle>
        <div className="space-y-1">
          {toolItems.map((item) => (
            <NavItem
              key={item.id || item.to}
              item={item}
              onClose={onClose}
              isCollapsed={isCollapsed}
              onOpenTranslate={onOpenTranslate}
              onToggleAi={onToggleAi}
              aiOpen={aiOpen}
            />
          ))}
        </div>

        <Divider isCollapsed={isCollapsed} />
        <SectionTitle isCollapsed={isCollapsed}>Tạo nhanh</SectionTitle>
        <div className="space-y-1">
          <CreateFolderButton
            isCollapsed={isCollapsed}
            onClick={() => {
              onClose?.();
              onCreateFolder?.();
            }}
          />
          {["studyset", "exam"].map((tool) => (
            <QuickCreateMenu
              key={tool}
              tool={tool}
              variant="sidebar"
              collapsed={isCollapsed}
              buttonClassName={itemClass(false, isCollapsed, TOOL_SIZE)}
              onSelect={onClose}
            />
          ))}
        </div>
      </nav>

      {showToggle ? (
        <div className="border-t border-gg-accent/20 p-2">
          <SideTooltip label="Mở rộng" enabled={isCollapsed} className="flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              className={`gg-btn text-sm ${
                isCollapsed ? "h-10 w-11" : "w-full justify-between px-3 py-2.5"
              }`}
              aria-label={isCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
            >
              {!isCollapsed ? <span>Thu gọn</span> : null}
              {isCollapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </button>
          </SideTooltip>
        </div>
      ) : null}
    </>
  );
}

function Sidebar({
  isMobileMenuOpen = false,
  onClose = () => {},
  isCollapsed = false,
  onToggleCollapse = () => {},
  onOpenTranslate = () => {},
  onToggleAi = () => {},
  aiOpen = false,
  onCreateFolder,
}) {
  return (
    <>
      <aside
        className={`gg-shell fixed top-0 left-0 z-40 hidden h-screen flex-col border-r border-gg-accent/20 bg-gg-surface transition-all duration-300 md:flex ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        <SidebarNav
          isCollapsed={isCollapsed}
          onClose={onClose}
          showCloseButton={false}
          onToggleCollapse={onToggleCollapse}
          showToggle
          onOpenTranslate={onOpenTranslate}
          onToggleAi={onToggleAi}
          aiOpen={aiOpen}
          onCreateFolder={onCreateFolder}
        />
      </aside>

      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Đóng overlay"
            onClick={onClose}
          />
          <aside className="gg-shell absolute top-0 left-0 flex h-full w-72 max-w-[85vw] translate-x-0 flex-col border-r border-gg-accent/20 bg-gg-surface transition-transform duration-300">
            <SidebarNav
              isCollapsed={false}
              onClose={onClose}
              showCloseButton
              showToggle={false}
              onOpenTranslate={onOpenTranslate}
              onToggleAi={onToggleAi}
              aiOpen={aiOpen}
              onCreateFolder={onCreateFolder}
            />
          </aside>
        </div>
      ) : null}
    </>
  );
}

export default Sidebar;
