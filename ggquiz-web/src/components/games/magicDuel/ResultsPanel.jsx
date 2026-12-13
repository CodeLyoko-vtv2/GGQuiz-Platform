import { useEffect, useRef } from "react";
import { RotateCcw, Settings2, Trophy, Undo2, Volume2 } from "lucide-react";
import { PIECES } from "../../../domain/magicDuel/config";
import { formatScore } from "../../../utils/gameRecords";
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

const headline = ({ won, reason }) => {
  if (!won) return t("Điểm gốc đã cạn");
  return reason === "seal" ? t("Chiến thắng tuyệt đối!") : t("Bạn về nhất!");
};

const mistake = ({ reason, chosen }) => (reason === "timeout" ? t("Hết giờ đọc!") : t("Bạn đã đánh: {text}", { text: chosen }));

/** Tổng kết sau ván: điểm gốc, độ chính xác, tốc độ đọc và các cặp từ cần ôn. */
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
          <h3 className="font-display text-3xl font-bold uppercase sm:text-4xl">{headline(result)}</h3>
          <p className="gg-hero__muted mt-1 text-sm">{t("{turns} lượt · {correct} lá đánh đúng", { turns: result.turns, correct: result.correct })}</p>
          {record.newScore ? (
            <p className="gg-hero__eyebrow mt-2 inline-flex items-center gap-2 text-sm font-bold">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {t("Kỷ lục điểm mới!")}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label={t("Điểm gốc còn lại")} value={`${result.lp} LP`} />
          <Stat label={t("Tỷ lệ đọc đúng")} value={result.accuracy === null ? "—" : `${result.accuracy}%`} />
          <Stat label={t("Tốc độ đọc trung bình")} value={result.avgMs === null ? "—" : t("{seconds} giây", { seconds: (result.avgMs / 1000).toFixed(1) })} />
          <Stat label={t("Điểm số")} value={formatScore(result.score)} />
          <Stat label={t("Chuỗi dài nhất")} value={result.maxCombo} />
          <Stat label={t("Mảnh phong ấn")} value={`${result.pieces}/${PIECES}`} />
        </div>

        <section className="gg-card p-3 sm:p-4">
          <h4 className="font-display text-lg font-bold">{t("Các cặp từ cần ôn lại")}</h4>
          {result.review.length === 0 ? (
            <p className="mt-2 text-sm text-gg-muted">{t("Tuyệt vời! Bạn không đọc nhầm lá nào.")}</p>
          ) : (
            <ul className="mt-2 divide-y divide-gg-border">
              {result.review.map((item) => {
                const { word } = item;
                const term = word.term.text || word.own.text;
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
                      <p className="text-xs break-words text-gg-danger-text">{mistake(item)}</p>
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
