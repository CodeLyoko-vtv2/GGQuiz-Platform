import { Play } from "lucide-react";
import { ASSISTS } from "./setupStore";
import { answerLabel, ASSIST_TEXT, DIFFICULTY_TEXT, ROSTER } from "./labels";
import { fieldLabel } from "../bangbang/labels";
import { DIFFICULTIES, MAX_CARDS } from "../../../domain/windBlade/config";
import { answerOptions, normalizeChoice, promptOptions } from "../../../domain/windBlade/vocabulary";
import { t } from "../../../i18n";

export const MIN_CARDS = 2;

function Section({ title, children }) {
  return (
    <section className="gg-card p-4" aria-label={title}>
      <h3 className="font-display mb-2 text-lg font-bold uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-gg-muted">{label}</span>
      <select className="gg-wind-field" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Thiết lập trước trận: hiện gì trên đầu địch, gõ gì, hỗ trợ gõ và độ khó. */
export default function SetupPanel({ setup, onChange, sourceLanguage, targets, playable, isOwner, onStart, onExit, startRef }) {
  const { choice, difficulty } = setup;
  const enough = playable >= MIN_CARDS;
  const setChoice = (patch) => onChange({ choice: normalizeChoice({ ...choice, ...patch }, targets) });

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 sm:p-6">
        <Section title={t("Chế độ luyện viết")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label={t("Hiện trên đầu kẻ địch")}
              value={choice.prompt}
              onChange={(prompt) => setChoice({ prompt })}
              options={promptOptions(targets).map((key) => ({ value: key, label: fieldLabel(key, sourceLanguage, targets) }))}
            />
            <Select
              label={t("Bạn phải gõ để tấn công")}
              value={choice.answer}
              onChange={(answer) => setChoice({ answer })}
              options={answerOptions(targets, choice.prompt).map((key) => ({
                value: key,
                label: answerLabel(key, sourceLanguage, targets),
              }))}
            />
          </div>
          <p className="mt-2 text-xs text-gg-muted">{t("Mỗi trận tối đa {count} thẻ, chọn ngẫu nhiên.", { count: MAX_CARDS })}</p>
        </Section>

        <Section title={t("Nhân vật")}>
          <ul className="grid gap-3 sm:grid-cols-3">
            {ROSTER.map((champion) => (
              <li key={champion.art} className="flex items-center gap-3 sm:flex-col sm:text-center">
                <span className="gg-wind-portrait">
                  <img src={`${import.meta.env.BASE_URL}games/thumbs/${champion.art}.webp`} alt="" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-display text-base font-bold uppercase">{champion.name}</span>
                  <span className="text-xs font-bold text-gg-accent-text">{champion.role}</span>
                  <span className="text-xs text-gg-muted">{champion.moves}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title={t("Hỗ trợ gõ từ")}>
          <div className="grid gap-2 sm:grid-cols-2">
            {ASSISTS.map((key) => (
              <label key={key} className="flex cursor-pointer items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1" checked={setup[key]} onChange={(event) => onChange({ [key]: event.target.checked })} />
                <span>{ASSIST_TEXT[key].name}</span>
              </label>
            ))}
          </div>
        </Section>

        <Section title={t("Độ khó")}>
          <div className="grid gap-2 sm:grid-cols-3">
            {Object.keys(DIFFICULTIES).map((id) => (
              <button
                key={id}
                type="button"
                className="gg-tool gg-wind-choice"
                aria-pressed={difficulty === id}
                onClick={() => onChange({ difficulty: id })}
              >
                <span className="font-display text-base font-bold">{DIFFICULTY_TEXT[id].name}</span>
                <span className="text-xs text-gg-muted">{DIFFICULTY_TEXT[id].detail}</span>
              </button>
            ))}
          </div>
        </Section>

        <Section title={t("Điều khiển")}>
          <ul className="grid gap-1 text-sm text-gg-muted sm:grid-cols-2">
            <li>{t("Gõ đúng là tự chém; Enter: chốt từ đang gõ")}</li>
            <li>{t("Chuột phải hoặc ← ↑ ↓ →: di chuyển né chiêu")}</li>
            <li>{t("F1: Màn Gió · F2 hoặc bấm đúp chuột phải: Lướt Gió")}</li>
            <li>{t("F3: chiêu cuối (đầy Nộ hoặc có địch bị hất tung)")}</li>
            <li>{t("Tab: gợi ý 1 chữ cái · F4: cửa hàng")}</li>
            <li>{t("ESC: tạm dừng")}</li>
          </ul>
        </Section>

        {!enough ? (
          <p role="alert" className="text-center text-sm font-bold text-gg-danger-text">
            {t("Cần ít nhất 2 thẻ có đủ đề và đáp án cho lựa chọn này, hiện có {count}.", { count: playable })}{" "}
            {isOwner ? t("Hãy thêm thẻ hoặc đổi lựa chọn.") : t("Hãy đổi lựa chọn hoặc chọn bộ thẻ khác.")}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-4 flex flex-wrap justify-center gap-3 border-t border-gg-border bg-gg-bg px-4 py-3 sm:-mx-6">
          <button ref={startRef} type="button" className="gg-btn-primary px-10 py-3 text-lg" disabled={!enough} onClick={onStart}>
            <Play className="h-5 w-5" aria-hidden="true" />
            {t("Xuất kích")}
          </button>
          <button type="button" className="gg-btn px-5 py-3" onClick={onExit}>
            {t("Quay về bộ thẻ")}
          </button>
        </div>
      </div>
    </div>
  );
}
