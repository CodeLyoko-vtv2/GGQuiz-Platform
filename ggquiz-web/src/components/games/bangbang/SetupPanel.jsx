import { Check, Play, Zap } from "lucide-react";
import { DIFFICULTY_TEXT, fieldLabel, MODE_TEXT, TANK_TEXT } from "./labels";
import { hasSpeechRecognition } from "./setupStore";
import TankImage from "./TankImage";
import { DIFFICULTIES, TANKS } from "../../../domain/bangbang/config";
import { fieldKeys, manyFields, normalizeSpeech, SPEAK_MODES } from "../../../domain/bangbang/vocabulary";
import { t } from "../../../i18n";

const MIN_CARDS = 2;

function Heading({ children }) {
  return <h3 className="font-display mb-2 text-lg font-bold uppercase">{children}</h3>;
}

/** Một lựa chọn trong nhóm chỉ chọn một. */
function Choice({ selected, disabled, onSelect, name, detail }) {
  return (
    <button type="button" className="gg-tool gg-bang-choice" aria-pressed={selected} disabled={disabled} onClick={onSelect}>
      <span className="font-display text-base font-bold">{name}</span>
      {detail ? <span className="text-xs text-gg-muted">{detail}</span> : null}
    </button>
  );
}

function TankCard({ tank, selected, locked, onToggle }) {
  const text = TANK_TEXT[tank.id];
  return (
    <button
      type="button"
      className="gg-card gg-bang-tank"
      aria-pressed={selected}
      // Đội hình phải còn ít nhất một chiến xa
      aria-disabled={locked}
      onClick={() => !locked && onToggle(tank.id)}
    >
      <span className="gg-bang-tank__check" aria-hidden="true">
        {selected ? <Check className="h-4 w-4" /> : null}
      </span>
      <TankImage tank={tank} className="mx-auto h-24 w-24" />
      <span className="font-display mt-1 block text-xl font-bold">{tank.name}</span>
      <span className="mt-1 block text-xs text-gg-muted">{text.basic}</span>
      <span className="mt-2 flex items-center justify-center gap-1 text-sm font-bold text-gg-accent-text">
        <Zap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {text.ultimate}
      </span>
      <span className="mt-0.5 block text-xs text-gg-muted">{text.detail}</span>
    </button>
  );
}

/** Thiết lập trước trận: đội hình, cách luyện nói và độ khó. Trả lời chỉ bằng giọng nói. */
export default function SetupPanel({ setup, onChange, sourceLanguage, targets, playable, isOwner, onStart, onExit, startRef }) {
  const { squad, difficulty, speech } = setup;
  const canSpeak = hasSpeechRecognition();
  const canMany = manyFields(targets, speech.display).length >= 2;
  const enough = playable >= MIN_CARDS;
  const setSpeech = (patch) => onChange({ speech: normalizeSpeech({ ...speech, ...patch }, targets) });
  const toggle = (id) =>
    onChange({ squad: TANKS.map((tank) => tank.id).filter((item) => (item === id) !== squad.includes(item)) });

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 p-4 sm:p-6">
        <section aria-label={t("Đội hình chiến cơ")}>
          <Heading>{t("Đội hình chiến cơ")}</Heading>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {TANKS.map((tank) => (
              <TankCard
                key={tank.id}
                tank={tank}
                selected={squad.includes(tank.id)}
                locked={squad.length === 1 && squad.includes(tank.id)}
                onToggle={toggle}
              />
            ))}
          </div>
        </section>

        <section className="gg-card p-4" aria-label={t("Luyện nói")}>
          <Heading>{t("Luyện nói")}</Heading>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm">
              <span className="text-gg-muted">{t("Đề hiện trên quân địch")}</span>
              <select className="gg-bang-select" value={speech.display} onChange={(event) => setSpeech({ display: event.target.value })}>
                {fieldKeys(targets).map((key) => (
                  <option key={key} value={key}>
                    {fieldLabel(key, sourceLanguage, targets)}
                  </option>
                ))}
              </select>
            </label>
            {speech.mode === "one" ? (
              <label className="flex flex-col gap-1 text-sm">
                <span className="text-gg-muted">{t("Phải nói để tấn công")}</span>
                <select className="gg-bang-select" value={speech.field} onChange={(event) => setSpeech({ field: event.target.value })}>
                  {fieldKeys(targets).map((key) => (
                    <option key={key} value={key}>
                      {fieldLabel(key, sourceLanguage, targets)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="self-end text-sm text-gg-muted">
                {t("Phải nói: {list}", {
                  list: manyFields(targets, speech.display).map((key) => fieldLabel(key, sourceLanguage, targets)).join(", "),
                })}
              </p>
            )}
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {SPEAK_MODES.map((mode) => (
              <Choice
                key={mode}
                selected={speech.mode === mode}
                disabled={mode !== "one" && targets.length < 2}
                // Đề đang hiện chiếm một định nghĩa thì chuyển đề sang thuật ngữ cho đủ 2 ngôn ngữ để nói
                onSelect={() => setSpeech(mode === "one" || canMany ? { mode } : { mode, display: "term" })}
                name={MODE_TEXT[mode].name}
                detail={MODE_TEXT[mode].detail}
              />
            ))}
          </div>
          {targets.length < 2 ? (
            <p className="mt-2 text-xs text-gg-muted">{t("Chế độ 1:N cần bộ thẻ có từ 2 ngôn ngữ định nghĩa trở lên.")}</p>
          ) : speech.mode === "any" ? (
            <p className="mt-2 text-xs text-gg-muted">
              {t("Trình duyệt mỗi lúc chỉ nghe được một ngôn ngữ: chọn ngôn ngữ của micro ngay trong trận.")}
            </p>
          ) : null}
        </section>

        <section className="gg-card p-4" aria-label={t("Độ khó")}>
          <Heading>{t("Độ khó")}</Heading>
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
        </section>

        {!canSpeak ? (
          <p role="alert" className="text-center text-sm font-bold text-gg-danger-text">
            {t("Trình duyệt này không nhận diện giọng nói. Hãy dùng Chrome hoặc Edge.")}
          </p>
        ) : null}

        {!enough ? (
          <p role="alert" className="text-center text-sm font-bold text-gg-danger-text">
            {t("Cần ít nhất 2 thẻ có đủ đề và đáp án cho lựa chọn này, hiện có {count}.", { count: playable })}{" "}
            {isOwner ? t("Hãy thêm thẻ hoặc đổi lựa chọn.") : t("Hãy đổi lựa chọn hoặc chọn bộ thẻ khác.")}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-4 flex flex-wrap justify-center gap-3 border-t border-gg-border bg-gg-bg px-4 py-3 sm:-mx-6">
          <button ref={startRef} type="button" className="gg-btn-primary px-10 py-3 text-lg" disabled={!enough || !canSpeak} onClick={onStart}>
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
