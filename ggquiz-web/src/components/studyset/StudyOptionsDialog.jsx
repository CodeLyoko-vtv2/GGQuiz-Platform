import { RotateCcw } from "lucide-react";
import StudyDialog from "./StudyDialog";
import { msg, t } from "../../i18n";

const FACES = [
  { id: "term", label: msg("Thuật ngữ") },
  { id: "definition", label: msg("Định nghĩa") },
];

/** Hộp thoại "Tùy chọn" (nút bánh răng): lá trên cùng, đọc tự động, học lại từ đầu. */
export default function StudyOptionsDialog({ frontFace, autoSpeak, onFrontFaceChange, onAutoSpeakChange, onRestart, onClose }) {
  return (
    <StudyDialog title={t("Tùy chọn")} onClose={onClose}>
      <div className="space-y-5">
        <fieldset>
          <legend className="text-sm font-bold">{t("Lá bài trên cùng")}</legend>
          <p className="mt-1 text-xs text-gg-muted">{t("Chọn lá bài nằm trên cùng khi chưa xòe.")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {FACES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={frontFace === id}
                data-autofocus={frontFace === id || undefined}
                onClick={() => onFrontFaceChange(id)}
                className="gg-choice"
              >
                <span className="gg-choice__face items-center! py-2.5! text-sm font-semibold">{t(label)}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="gg-option-row">
          <div className="min-w-0">
            <p id="gg-autospeak-label" className="text-sm font-bold">
              {t("Chuyển văn bản thành lời nói")}
            </p>
            <p className="mt-0.5 text-xs text-gg-muted">{t("Đọc tự động lá bài đang xem")}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoSpeak}
            aria-labelledby="gg-autospeak-label"
            onClick={() => onAutoSpeakChange(!autoSpeak)}
            className="gg-switch"
          >
            <span className="gg-switch__knob" />
          </button>
        </div>

        <button type="button" onClick={onRestart} className="gg-tool gg-tool--learning w-full gap-2 px-4 py-3 text-sm font-bold">
          <RotateCcw className="h-4 w-4" />
          {t("Học lại từ đầu")}
        </button>
      </div>
    </StudyDialog>
  );
}
