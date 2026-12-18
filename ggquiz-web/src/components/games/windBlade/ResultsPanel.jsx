import { useEffect, useRef } from "react";
import { RotateCcw, Settings2, Trophy, Undo2, Volume2 } from "lucide-react";
import { formatScore, formatTime } from "../../../utils/gameRecords";
import { speakText } from "../../../utils/speech";
import { t } from "../../../i18n";

function Stat({ label, value }) {
  return (
    <div className="gg-card px-3 py-3 text-center">
      <p className="text-[11px] font-bold tracking-wider text-gg-muted uppercase">{label}</p>
      <p className="font-display mt-1 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

const reasonText = ({ reason, typed }) => {
  if (reason === "typo") return t("Bạn đã gõ: {typed}", { typed });
  return reason === "hint" ? t("Đã phải xin gợi ý") : t("Chưa gõ được");
};

/** Tổng kết sau trận: tốc độ gõ, độ chính xác và những từ cần ôn. */
export default function ResultsPanel({ result, onReplay, onSetup, onExit }) {
  const replayRef = useRef(null);
  const { record } = result;

  useEffect(() => {
    replayRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-4 p-4 sm:p-6">
        <div className="gg-hero gg-ornate p-5 text-center">
          <h3 className="font-display text-3xl font-bold uppercase sm:text-4xl">
            {result.won ? t("Chiến thắng!") : t("Bạn đã gục ngã")}
          </h3>
          <p className="gg-hero__muted mt-1 text-sm">
            {t("Đến đợt {wave} · hạ {kills} địch, {bosses} tướng", { wave: result.wave, kills: result.kills, bosses: result.bossKills })}
          </p>
          {record.newScore ? (
            <p className="gg-hero__eyebrow mt-2 inline-flex items-center gap-2 text-sm font-bold">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {t("Kỷ lục điểm mới!")}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label={t("Điểm số")} value={formatScore(result.score)} />
          <Stat label={t("Tốc độ gõ")} value={`${result.wpm} WPM`} />
          <Stat label={t("Độ chính xác")} value={result.accuracy === null ? "—" : `${result.accuracy}%`} />
          <Stat label={t("Từ đã gõ")} value={result.solved} />
          <Stat label={t("Chuỗi dài nhất")} value={result.maxCombo} />
          <Stat label={t("Thời gian")} value={formatTime(result.timeMs)} />
        </div>

        <section className="gg-card p-3 sm:p-4">
          <h4 className="font-display text-lg font-bold">{t("Từ vựng cần ôn luyện thêm")}</h4>
          {result.review.length === 0 ? (
            <p className="mt-2 text-sm text-gg-muted">{t("Tuyệt vời! Bạn không bỏ lỡ từ nào trong trận này.")}</p>
          ) : (
            <ul className="mt-2 divide-y divide-gg-border">
              {result.review.map((item) => {
                const { word } = item;
                const term = word.term.text || word.answers[0].text;
                return (
                  <li key={word.id} className="flex items-center gap-3 py-2">
                    <button
                      type="button"
                      className="gg-tool h-9 w-9 shrink-0"
                      aria-label={t("Nghe phát âm {term}", { term })}
                      title={t("Nghe phát âm")}
                      onClick={() => speakText(term, { lang: word.term.lang || "auto" }).catch(() => {})}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold break-words">{term}</p>
                      <p className="text-sm break-words text-gg-muted">{word.meaning}</p>
                      <p className="text-xs break-words text-gg-danger-text">{reasonText(item)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="flex flex-wrap justify-center gap-2">
          <button ref={replayRef} type="button" className="gg-btn-primary px-5 py-2.5" onClick={onReplay}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {t("Chơi lại")}
          </button>
          <button type="button" className="gg-btn px-4 py-2.5" onClick={onSetup}>
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            {t("Đổi thiết lập")}
          </button>
          <button type="button" className="gg-btn px-4 py-2.5" onClick={onExit}>
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            {t("Quay về bộ thẻ")}
          </button>
        </div>
      </div>
    </div>
  );
}
