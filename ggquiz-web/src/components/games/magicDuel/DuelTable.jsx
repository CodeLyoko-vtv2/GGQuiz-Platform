// Bàn đấu: các Cửa Máy ngồi quanh sàn, đề bài đập xuống giữa bàn, ô đánh bài của người chơi và đồng hồ đọc.
import { Maximize2 } from "lucide-react";
import { MonsterArt } from "./MonsterCard";
import { artUrl, GAME_ART } from "./monsters";
import { MONSTER_TEXT } from "./labels";
import { fieldLabel } from "../bangbang/labels";
import { splitKeyword } from "../../../domain/magicDuel/keyword";
import { t } from "../../../i18n";

/** Chỗ ngồi theo chiều kim đồng hồ, tính từ người chơi ở cạnh dưới. */
const SEATS = { 1: ["top"], 2: ["left", "right"], 3: ["left", "top", "right"], 4: ["left", "top-left", "top-right", "right"] };
const AVATARS = ["titan", "storm", "sun", "crystal"];

function PromptText({ text, lang, highlight }) {
  if (!highlight) return text;
  const [before, keyword, after] = splitKeyword(text, lang);
  return (
    <>
      {before}
      {keyword ? <mark>{keyword}</mark> : null}
      {after}
    </>
  );
}

function StatusLine({ view }) {
  const chips = [];
  if (view.sun) chips.push({ key: "sun", id: "sun", text: `${view.sun.done}/${view.sun.total}` });
  if (view.slow > 0) chips.push({ key: "storm", id: "storm", text: t("còn {count} lượt", { count: view.slow }) });
  if (view.locked.length) chips.push({ key: "titan", id: "titan", text: t("{count} lá bị xiềng", { count: view.locked.length }) });
  if (view.blast && !view.blast.done && view.phase === "answer") {
    chips.push({ key: "crystal", id: "crystal", text: t("phản đòn trong {seconds} giây", { seconds: Math.max(0, (view.blast.at - view.elapsed) / 1000).toFixed(1) }) });
  }
  return (
    <div className="flex min-h-6 flex-wrap justify-center gap-1.5">
      {chips.map((chip) => (
        <span key={chip.key} className="gg-duel-chip" data-god={chip.id}>
          <b>{MONSTER_TEXT[chip.id].ability}</b> {chip.text}
        </span>
      ))}
    </div>
  );
}

export default function DuelTable({ view, foes, sourceLanguage, targets, dealGap, hidden, onZoom }) {
  const seats = SEATS[foes.length] || SEATS[4];
  const prompts = view.target?.word.prompts || [];
  const timeLeft = view.limit ? Math.max(0, 1 - view.elapsed / view.limit) : 1;
  const shownCard = view.revealed ? view.hand.find((card) => card.uid === view.revealed) : view.played;

  return (
    <div className="gg-duel-mat" style={{ backgroundImage: `url(${artUrl(GAME_ART.mat)})` }}>
      <div className="gg-duel-mat__grid">
        {foes.map((key, index) => (
          <div key={key} className="gg-duel-seat" data-seat={seats[index]}>
            <span className="gg-duel-seat__avatar">
              <MonsterArt id={AVATARS[index]} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold">{t("Cửa Máy {number}", { number: index + 1 })}</span>
              <span className="gg-duel-seat__field block truncate text-[10px] opacity-80">{fieldLabel(key, sourceLanguage, targets)}</span>
            </span>
            <span className="gg-duel-seat__stack" aria-hidden="true" style={{ backgroundImage: `url(${artUrl(GAME_ART.back)})` }} />
          </div>
        ))}

        <div className="gg-duel-center">
          <StatusLine view={view} />
          {/* Đang cắt cảnh thì chưa đánh bài xuống, để hiệu ứng đập bài không bị che */}
          <div className="gg-duel-prompts" key={view.turn}>
            {hidden
              ? null
              : prompts.map((prompt, index) => {
                  const label = fieldLabel(prompt.key, sourceLanguage, targets);
                  return (
                    <button
                      key={prompt.key}
                      type="button"
                      className="gg-duel-prompt"
                      style={{ "--delay": `${index * dealGap}ms`, "--tilt": `${(index % 2 ? 1 : -1) * 1.5}deg` }}
                      onClick={() => onZoom({ label, text: prompt.text, lang: prompt.lang })}
                      aria-label={t("Phóng to: {text}", { text: prompt.text })}
                    >
                      <span className="gg-duel-prompt__label">{label}</span>
                      <span className="gg-duel-prompt__text" lang={prompt.lang === "auto" ? undefined : prompt.lang}>
                        <PromptText text={prompt.text} lang={prompt.lang} highlight={view.keyword} />
                      </span>
                      <Maximize2 className="gg-duel-prompt__zoom" aria-hidden="true" />
                    </button>
                  );
                })}
            <div className="gg-duel-slot" data-state={view.revealed ? "reveal" : shownCard ? "played" : "empty"} aria-live="polite">
              {shownCard ? (
                <>
                  <span className="gg-duel-prompt__label">
                    {view.revealed ? t("Lá đúng là") : view.played.auto ? t("Quái thú đánh hộ") : t("Bạn đánh")}
                  </span>
                  <span className="gg-duel-prompt__text">{shownCard.word.own.text}</span>
                </>
              ) : (
                <span className="text-xs font-bold">{t("Đánh bài vào đây")}</span>
              )}
            </div>
          </div>
          <div className="gg-duel-timer" data-low={timeLeft < 0.3} role="timer" aria-label={t("Thời gian đọc còn lại")}>
            <span style={{ width: `${(view.phase === "answer" ? timeLeft : 1) * 100}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
