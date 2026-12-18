import { useState } from "react";
import { ArrowLeftRight, GalleryHorizontalEnd } from "lucide-react";
import StudyDialog from "./StudyDialog";
import { msg, t } from "../../i18n";

const MODES = [
  {
    id: "browse",
    icon: GalleryHorizontalEnd,
    title: msg("Duyệt từ vựng"),
    description: msg("Dùng mũi tên trái/phải để xem lần lượt từng thẻ."),
  },
  {
    id: "classify",
    icon: ArrowLeftRight,
    title: msg("Phân loại cơ bản"),
    description: msg("Kéo thẻ hoặc bấm ← →: trái là Đang học, phải là Đã biết."),
  },
];

const ARROW_STEP = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

/** Hộp thoại "Chọn cách phân loại": hai lá lựa chọn và nút bắt đầu. */
export default function StudyModeDialog({ mode, onStart, onClose }) {
  const [selected, setSelected] = useState(mode);

  const onKeyDown = (event) => {
    const step = ARROW_STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const index = MODES.findIndex((item) => item.id === selected);
    const next = MODES[(index + step + MODES.length) % MODES.length];
    setSelected(next.id);
    event.currentTarget.querySelector(`[data-mode="${next.id}"]`)?.focus();
  };

  return (
    <StudyDialog
      title={t("Chọn cách phân loại")}
      subtitle={t("Chọn cách bạn muốn học bộ thẻ này.")}
      onClose={onClose}
    >
      <div role="radiogroup" aria-label={t("Chọn cách phân loại")} onKeyDown={onKeyDown} className="grid gap-3 sm:grid-cols-2">
        {MODES.map(({ id, icon: Icon, title, description }, index) => {
          const checked = selected === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              data-mode={id}
              data-autofocus={checked || undefined}
              data-sfx="hover"
              onClick={() => setSelected(id)}
              className="gg-choice gg-choice--card"
            >
              <span className="gg-choice__face">
                <span className="flex w-full items-center justify-between">
                  <Icon className="gg-choice__icon" aria-hidden="true" />
                  <span className="gg-choice__code" aria-hidden="true">{`// 0${index + 1}`}</span>
                </span>
                <span className="gg-choice__title">{t(title)}</span>
                <span className="text-xs leading-relaxed text-gg-muted">{t(description)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <button type="button" onClick={() => onStart(selected)} className="gg-btn-primary gg-study-cta mt-5 w-full py-3 text-base">
        {t("Bắt đầu")}
      </button>
    </StudyDialog>
  );
}
