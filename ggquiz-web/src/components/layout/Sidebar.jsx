import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Backpack, ChevronsLeft, ChevronsRight, X } from "../icons";
import SideTooltip from "./SideTooltip";
import GGQuizLogo from "../brand/GGQuizLogo";
import useUiStyle from "../../hooks/useUiStyle";
import QuickCreateMenu from "../common/QuickCreateMenu";
import CreateGlyph from "../common/CreateGlyph";
import { FEATURES } from "../../domain/features";
import { HOME_ITEM, NAV_GROUPS, VIP_ITEM } from "./navigation";
import { t } from "../../i18n";

const itemClass = (isCollapsed, size = "py-2 short:py-1.5") =>
  `gg-nav flex items-center text-sm ${
    isCollapsed ? "h-10 w-11 justify-center short:h-9" : `w-full gap-3 px-3 ${size}`
  }`;

/** Icon theo phong cách: Valorant dùng bộ icon riêng, Fantasy dùng biểu tượng nhập vai. */
function NavIcon({ icon: Icon, fantasyIcon: FantasyIcon, className = "h-5 w-5 shrink-0" }) {
  const { uiStyle } = useUiStyle();
  if (uiStyle === "fantasy") return <FantasyIcon className={className} />;
  return <Icon className={className} />;
}

function NavItem({ item, onClose, isCollapsed, onOpenTranslate, onToggleAi, aiOpen, size }) {
  const location = useLocation();
  const content = (
    <>
      <NavIcon icon={item.icon} fantasyIcon={item.fantasyIcon} />
      {!isCollapsed ? <span className="gg-nav__label truncate">{item.label}</span> : null}
    </>
  );
  const isAi = item.action === "open-ai";

  return (
    <SideTooltip label={item.label} enabled={isCollapsed} className="flex justify-center">
      {item.action ? (
        <button
          type="button"
          data-sfx
          data-active={isAi && aiOpen}
          data-featured={item.featured}
          title={isCollapsed ? undefined : item.hint}
          onClick={() => {
            if (isAi) onToggleAi?.();
            else onOpenTranslate?.();
            // Đóng menu mobile; trên desktop giữ sidebar trái
            if (!isAi || window.innerWidth < 768) onClose?.();
          }}
          aria-label={isCollapsed ? item.label : undefined}
          className={itemClass(isCollapsed, size)}
        >
          {content}
        </button>
      ) : item.isActive ? (
        // Mục có điều kiện riêng (Gói VIP: đúng thẻ của Cửa hàng) tự quyết trạng thái đang mở
        <Link
          to={item.to}
          data-sfx
          data-vip={item.vip || undefined}
          aria-current={item.isActive(location) ? "page" : undefined}
          onClick={onClose}
          aria-label={isCollapsed ? item.label : undefined}
          className={itemClass(isCollapsed, size)}
        >
          {content}
        </Link>
      ) : (
        <NavLink
          to={item.to}
          end={item.to === "/"}
          data-sfx
          onClick={onClose}
          aria-label={isCollapsed ? item.label : undefined}
          className={itemClass(isCollapsed, size)}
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
    <p className="gg-nav-title flex items-center px-3 pb-1.5 font-display text-[11px] font-semibold tracking-[0.18em] whitespace-nowrap text-gg-muted uppercase short:pb-1">
      {children}
    </p>
  );
}

function Divider({ isCollapsed }) {
  return <div className={`my-2.5 border-b border-gg-border short:my-1.5 ${isCollapsed ? "mx-1" : "mx-2"}`} />;
}

/** "Tạo hành trang": dấu cộng xoay một vòng khi bấm, giống Tạo bộ thẻ và Tạo bí kíp. */
function CreateBackpackButton({ isCollapsed, onClick }) {
  const [spin, setSpin] = useState(0);
  const label = FEATURES.createBackpack.label;

  return (
    <SideTooltip label={label} enabled={isCollapsed} className="flex justify-center">
      <button
        type="button"
        data-sfx
        onClick={() => {
          setSpin((value) => value + 1);
          onClick();
        }}
        aria-label={isCollapsed ? label : undefined}
        className={itemClass(isCollapsed)}
      >
        <CreateGlyph icon={Backpack} spin={spin} />
        {isCollapsed ? null : <span className="gg-nav__label truncate">{label}</span>}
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
  const itemProps = { onClose, isCollapsed, onOpenTranslate, onToggleAi, aiOpen };

  return (
    <>
      <div
        className={`flex h-16 shrink-0 items-center border-b border-gg-border ${
          isCollapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
        }`}
      >
        <Link
          to="/"
          onClick={onClose}
          title={FEATURES.home.label}
          className={`flex min-w-0 items-center transition hover:opacity-90 ${isCollapsed ? "justify-center" : "gap-2"}`}
        >
          <GGQuizLogo title="GGQuiz" />
          {!isCollapsed ? (
            <span className="font-display truncate text-lg font-bold tracking-[0.08em] uppercase">GGQuiz</span>
          ) : null}
        </Link>

        {showCloseButton ? (
          <button
            type="button"
            onClick={onClose}
            className="gg-cut-sm p-2 text-gg-muted transition hover:border hover:border-gg-accent hover:text-gg-text md:hidden"
            aria-label={t("Đóng menu")}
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
        {/* Đại sảnh đứng riêng ở trên cùng, to hơn các mục còn lại */}
        <NavItem item={HOME_ITEM} {...itemProps} size="py-2.5 short:py-2 font-display font-bold tracking-wide" />

        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            <Divider isCollapsed={isCollapsed} />
            <div data-tour={`nav-${group.id}`}>
              <SectionTitle isCollapsed={isCollapsed}>{group.title}</SectionTitle>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavItem key={item.id} item={item} {...itemProps} />
                ))}
              </div>
            </div>
          </div>
        ))}

        <Divider isCollapsed={isCollapsed} />
        <div data-tour="nav-create">
          <SectionTitle isCollapsed={isCollapsed}>{t("Chế tạo nhanh")}</SectionTitle>
          <div className="space-y-0.5">
            {["studyset", "exam"].map((tool) => (
              <QuickCreateMenu
                key={tool}
                tool={tool}
                variant="sidebar"
                collapsed={isCollapsed}
                buttonClassName={itemClass(isCollapsed)}
                onSelect={onClose}
              />
            ))}
            <CreateBackpackButton
              isCollapsed={isCollapsed}
              onClick={() => {
                onClose?.();
                onCreateFolder?.();
              }}
            />
          </div>
        </div>

        {/* Gói VIP tách riêng bằng một vạch mảnh */}
        <div className="gg-nav-vip-divider" aria-hidden="true" />
        <NavItem item={VIP_ITEM} {...itemProps} />
      </nav>

      {showToggle ? (
        <div className="shrink-0 border-t border-gg-border p-2">
          <SideTooltip label={t("Mở cuộn")} enabled={isCollapsed} className="flex justify-center">
            <button
              type="button"
              data-sfx
              onClick={onToggleCollapse}
              className={`gg-btn text-sm ${isCollapsed ? "h-10 w-11" : "w-full justify-between! px-3 py-2"}`}
              aria-label={isCollapsed ? t("Mở rộng thanh điều hướng") : t("Thu gọn thanh điều hướng")}
            >
              {!isCollapsed ? <span>{t("Cuộn lại")}</span> : null}
              {isCollapsed ? <ChevronsRight className="h-5 w-5" /> : <ChevronsLeft className="h-5 w-5" />}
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
  const shared = { onClose, onOpenTranslate, onToggleAi, aiOpen, onCreateFolder };

  return (
    <>
      <aside
        className={`gg-shell fixed top-0 left-0 z-40 hidden h-screen flex-col border-r border-gg-border bg-gg-surface transition-all duration-300 md:flex ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        <SidebarNav
          {...shared}
          isCollapsed={isCollapsed}
          showCloseButton={false}
          onToggleCollapse={onToggleCollapse}
          showToggle
        />
      </aside>

      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label={t("Đóng overlay")}
            onClick={onClose}
          />
          <aside className="gg-shell absolute top-0 left-0 flex h-full w-72 max-w-[85vw] flex-col border-r border-gg-border bg-gg-surface">
            <SidebarNav {...shared} isCollapsed={false} showCloseButton showToggle={false} />
          </aside>
        </div>
      ) : null}
    </>
  );
}

export default Sidebar;
