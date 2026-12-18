import { Play } from "lucide-react";
import { answerLabel, DIFFICULTY_TEXT, RATE_TEXT } from "./labels";
import { fieldLabel } from "../bangbang/labels";
import { DIFFICULTIES, RATES } from "../../../domain/valorantListen/config";
import { answerOptions, listenOptions, normalizeChoice } from "../../../domain/valorantListen/vocabulary";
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

function Choice({ selected, onSelect, name, detail }) {
  return (
    <button type="button" className="gg-tool gg-listen-choice" aria-pressed={selected} onClick={onSelect}>
      <span className="font-display text-base font-bold">{name}</span>
      {detail ? <span className="text-xs text-gg-muted">{detail}</span> : null}
    </button>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-gg-muted">{label}</span>
      <select className="gg-listen-field" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Thiết lập chiến thuật trước trận: nghe gì, gõ gì, tốc độ, hướng âm thanh và độ khó. */
export default function SetupPanel({ setup, onChange, sourceLanguage, targets, playable, isOwner, onStart, onExit, startRef }) {
  const { choice, rate, stereo, difficulty } = setup;
  const enough = playable >= MIN_CARDS;
  const setChoice = (patch) => onChange({ choice: normalizeChoice({ ...choice, ...patch }, targets) });

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 sm:p-6">
        <Section title={t("Nghe và gõ đáp án")}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label={t("Kẻ địch đọc")}
              value={choice.listen}
              onChange={(listen) => setChoice({ listen })}
              options={listenOptions(targets).map((key) => ({ value: key, label: fieldLabel(key, sourceLanguage, targets) }))}
            />
            <Select
              label={t("Bạn gõ để nổ súng")}
              value={choice.answer}
              onChange={(answer) => setChoice({ answer })}
              options={answerOptions(targets, choice.listen).map((key) => ({
                value: key,
                label: answerLabel(key, sourceLanguage, targets),
              }))}
            />
          </div>
          {choice.listen === choice.answer ? (
            <p className="mt-2 text-xs text-gg-muted">{t("Chép chính tả: nghe gì gõ nấy.")}</p>
          ) : null}
        </Section>

        <Section title={t("Hỗ trợ luyện nghe")}>
          <p className="mb-1 text-sm text-gg-muted">{t("Tốc độ phát âm")}</p>
          <div className="grid grid-cols-3 gap-2">
            {RATES.map((value) => (
              <Choice key={value} selected={rate === value} onSelect={() => onChange({ rate: value })} name={RATE_TEXT[value].name} />
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={stereo} onChange={(event) => onChange({ stereo: event.target.checked })} />
            <span>
              <span className="font-bold">{t("Âm thanh định hướng trái – giữa – phải")}</span>
              <span className="block text-xs text-gg-muted">
                {t("Tiếng bước chân và giọng đọc phát từ phía kẻ địch. Nên đeo tai nghe. Giọng dự phòng của trình duyệt không đổi hướng được.")}
              </span>
            </span>
          </label>
        </Section>

        <Section title={t("Độ khó")}>
          <div className="grid gap-2 sm:grid-cols-3">
            {Object.keys(DIFFICULTIES).map((id) => (
              <Choice
                key={id}
                selected={difficulty === id}
                onSelect={() => onChange({ difficulty: id })}
                name={DIFFICULTY_TEXT[id].name}
                detail={DIFFICULTY_TEXT[id].detail}
              />
            ))}
          </div>
        </Section>

        <Section title={t("Điều khiển")}>
          <ul className="grid gap-1 text-sm text-gg-muted sm:grid-cols-2">
            <li>{t("Gõ đúng là súng tự nổ; Enter: bắn thử")}</li>
            <li>{t("Tab: nghe lại mục tiêu · ↑ ↓: đổi mục tiêu")}</li>
            <li>{t("F1, F3, F4, F6 hoặc Alt + Q, E, C, X: kỹ năng")}</li>
            <li>{t("F2: múa bài · Ctrl + R: thay đạn")}</li>
            <li>{t("Alt + A / D hoặc ← →: lách · Alt + Space: nhảy")}</li>
            <li>{t("Chuột phải: ống ngắm · ESC: tạm dừng")}</li>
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
