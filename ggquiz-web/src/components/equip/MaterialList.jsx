import { Check } from "lucide-react";
import { Plus } from "../icons";
import ThematicLoader from "../common/ThematicLoader";
import { t } from "../../i18n";

/** Danh sách trong modal Trang bị: đang tải, trống, hoặc các dòng `children`. */
export function MaterialList({ loading, empty, emptyText = t("Chưa có tài liệu trong mục này."), children }) {
  if (loading) return <ThematicLoader size="section" label={t("Đang tải tài liệu...")} />;
  if (empty) return <p className="py-10 text-center text-sm text-gg-muted">{emptyText}</p>;
  return <ul className="space-y-2">{children}</ul>;
}

/** Nút bật / tắt một học liệu: dấu cộng để trang bị, dấu tích khi đang có trong balo. */
export function EquipToggle({ equipped, disabled, onClick }) {
  const label = equipped ? t("Tháo khỏi hành trang") : t("Trang bị");
  return (
    <button
      type="button"
      className="gg-tool h-9 w-9"
      aria-pressed={equipped}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {equipped ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
    </button>
  );
}

export function MaterialRow({ icon: Icon, title, subtitle, children }) {
  return (
    <li className="flex items-center gap-3 border border-gg-border px-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center text-gg-accent-text">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-gg-text">{title}</p>
        {subtitle ? <p className="truncate text-xs text-gg-muted">{subtitle}</p> : null}
      </div>
      {children}
    </li>
  );
}
