import { Check } from "lucide-react";
import { Plus } from "../icons";
import ThematicLoader from "../common/ThematicLoader";
import { t } from "../../i18n";

/**
 * Một tab của "Trang bị": hàng công cụ cố định ở trên (menu thả xuống nằm ngoài vùng cuộn)
 * và vùng cuộn chứa danh sách.
 */
export function PanelFrame({ toolbar, children }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {toolbar ? <div className="shrink-0 px-5 pt-4">{toolbar}</div> : null}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
    </div>
  );
}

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

/** Nhãn nhận biết học liệu đã nằm trong hành trang, để khỏi chọn trùng. */
export function EquippedBadge({ children = t("Đã trang bị") }) {
  return (
    <span className="shrink-0 border border-gg-accent/50 px-2 py-0.5 text-xs font-bold text-gg-accent-text">
      {children}
    </span>
  );
}

export function MaterialRow({ icon: Icon, title, subtitle, equipped = false, badge, children }) {
  return (
    <li className="flex items-center gap-3 border border-gg-border px-3 py-2.5" data-equipped={equipped || undefined}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center text-gg-accent-text">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-gg-text">{title}</p>
        {subtitle ? <p className="truncate text-xs text-gg-muted">{subtitle}</p> : null}
      </div>
      {badge ? <EquippedBadge>{badge}</EquippedBadge> : equipped ? <EquippedBadge /> : null}
      {children}
    </li>
  );
}

/**
 * Dòng của một học liệu trang bị trọn vẹn (bộ thẻ, bí kíp, kệ sách): `stage` là chặng sẽ tạo,
 * `findEquipped(stage)` cho biết nó đã có trong hành trang chưa.
 */
export function StageRow({ icon, title, subtitle, stage, findEquipped, onToggle, busy }) {
  const equipped = findEquipped(stage);
  return (
    <MaterialRow icon={icon} title={title} subtitle={subtitle} equipped={Boolean(equipped)}>
      <EquipToggle equipped={Boolean(equipped)} disabled={busy} onClick={() => onToggle(stage, equipped)} />
    </MaterialRow>
  );
}
