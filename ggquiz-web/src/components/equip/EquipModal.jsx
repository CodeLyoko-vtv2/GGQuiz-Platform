import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Padlock from "../shop/Padlock";
import useFeatureLock from "../../hooks/useFeatureLock";
import { FREE_BACKPACK_STAGES } from "../../domain/shop";
import { X } from "../icons";
import DeckTab from "./DeckTab";
import GameTab from "./GameTab";
import ExamTab from "./ExamTab";
import BookTab from "./BookTab";
import { t } from "../../i18n";

const TABS = [
  { key: "decks", get label() { return t("Bộ thẻ"); }, Panel: DeckTab },
  { key: "games", get label() { return t("Trò chơi kỹ năng"); }, Panel: GameTab },
  { key: "exams", get label() { return t("Bí kíp"); }, Panel: ExamTab },
  { key: "books", get label() { return t("Sách điện tử"); }, Panel: BookTab },
];

const sameStage = (item, stage) =>
  item.itemType === stage.itemType && item.refId === stage.refId && (!stage.gameId || item.gameId === stage.gameId);

/**
 * Hộp thoại "Trang bị": thêm bộ thẻ, trò chơi, bí kíp hoặc sách điện tử vào hành trang.
 * `onEquip(stage)` và `onUnequip(item)` ghi ngay và trả về true khi máy chủ nhận.
 */
function EquipModal({ items, onEquip, onUnequip, onClose }) {
  const [tab, setTab] = useState(TABS[0].key);
  // Đang ghi thì khóa các nút để không trang bị hai lần
  const [busy, setBusy] = useState(false);
  const unlimited = useFeatureLock("unlimited_backpack");
  const { Panel } = TABS.find((entry) => entry.key === tab);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const guard = async (action) => {
    setBusy(true);
    try {
      return await action();
    } finally {
      setBusy(false);
    }
  };
  const panelProps = {
    items,
    busy,
    findEquipped: (stage) => items.find((item) => sameStage(item, stage)),
    onEquip: (stage) => guard(() => onEquip(stage)),
    onUnequip: (item) => guard(() => onUnequip(item)),
    onToggle: (stage, equipped) => guard(() => (equipped ? onUnequip(equipped) : onEquip(stage))),
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 px-4 py-6">
      <div role="dialog" aria-modal="true" aria-label={t("Trang bị")} className="gg-dialog flex h-full max-h-[44rem] w-full max-w-2xl flex-col shadow-2xl">
        <div className="flex items-center justify-between border-b border-gg-border px-5 py-3">
          <h2 className="font-display text-xl font-bold text-gg-text">{t("Trang bị")}</h2>
          <button type="button" onClick={onClose} className="gg-tool h-9 w-9" aria-label={t("Đóng")}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div role="tablist" aria-label={t("Loại học liệu")} className="flex flex-wrap gap-2 border-b border-gg-border px-5 py-3">
          {TABS.map((entry) => (
            <button
              key={entry.key}
              type="button"
              role="tab"
              aria-selected={tab === entry.key}
              aria-pressed={tab === entry.key}
              onClick={() => setTab(entry.key)}
              className="gg-tool px-3 py-1.5 text-sm font-bold"
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <Panel key={tab} {...panelProps} />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gg-border px-5 py-3">
          {unlimited.locked ? (
            <button
              type="button"
              onClick={unlimited.open}
              className="mr-auto flex items-center gap-1.5 text-sm font-semibold text-gg-muted hover:text-gg-text"
            >
              <Padlock className="gg-padlock--mini h-5 w-5" />
              {t("Đang dùng {used}/{limit} chặng. Mở khóa vô hạn", { used: items.length, limit: FREE_BACKPACK_STAGES })}
            </button>
          ) : null}
          <button type="button" onClick={onClose} className="gg-btn-primary px-6 py-2.5 text-sm">
            {t("Hoàn tất")}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default EquipModal;
