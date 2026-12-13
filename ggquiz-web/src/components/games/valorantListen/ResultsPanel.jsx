import { useEffect, useRef } from "react";
import { RotateCcw, Settings2, Trophy, Undo2, Volume2 } from "lucide-react";
import CardImage from "../CardImage";
import { speak } from "./voice";
import { formatScore, formatTime } from "../../../utils/gameRecords";
import { t } from "../../../i18n";

function Stat({ label, value }) {
  return (
    <div className="gg-card px-3 py-3 text-center">
      <p className="text-[11px] font-bold tracking-wider text-gg-muted uppercase">{label}</p>
      <p className="font-display mt-1 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

/** Tổng kết sau trận: độ chính xác nghe – gõ và những từ cần ôn. */
export default function ResultsPanel({ result, rate, onReplay, onSetup, onExit }) {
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
            {result.completed ? t("Chiến tuyến đã được giữ vững!") : t("Đặc vụ đã bị hạ")}
          </h3>
          <p className="gg-hero__muted mt-1 text-sm">{t("Đã thu {kills}/{total} lá bài", { kills: result.kills, total: result.total })}</p>
          {record.newScore ? (
            <p className="gg-hero__eyebrow mt-2 inline-flex items-center gap-2 text-sm font-bold">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {t("Kỷ lục điểm mới!")}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label={t("Điểm số")} value={formatScore(result.score)} />
          <Stat label={t("Độ chính xác nghe – gõ")} value={result.accuracy === null ? "—" : `${result.accuracy}%`} />
          <Stat label={t("Chuỗi dài nhất")} value={result.maxCombo} />
          <Stat label={t("Thời gian")} value={formatTime(result.timeMs)} />
        </div>

        <section className="gg-card p-3 sm:p-4">
          <h4 className="font-display text-lg font-bold">{t("Từ vựng cần ôn luyện thêm")}</h4>
          {result.review.length === 0 ? (
            <p className="mt-2 text-sm text-gg-muted">{t("Tuyệt vời! Bạn không bỏ lỡ từ nào trong trận này.")}</p>
          ) : (
            <ul className="mt-2 divide-y divide-gg-border">
              {result.review.map(({ entry, reason, typed }) => (
                <li key={entry.id} className="flex items-center gap-3 py-2">
                  <button
                    type="button"
                    className="gg-tool h-9 w-9 shrink-0"
                    aria-label={t("Nghe phát âm {term}", { term: entry.face.term.text })}
                    title={t("Nghe phát âm")}
                    onClick={() => speak(entry.audio.text, { lang: entry.audio.lang, rate }).catch(() => {})}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold break-words">
                      {entry.face.term.text}
                      {entry.face.term.phonetic ? <span className="ml-2 text-sm font-normal text-gg-muted">{entry.face.term.phonetic}</span> : null}
                    </p>
                    <p className="text-sm break-words text-gg-muted">{entry.face.definitions.map((item) => item.text).join(" · ")}</p>
                    <p className="text-xs break-words text-gg-danger-text">
                      {reason === "wrong" ? t("Bạn đã gõ: {typed}", { typed }) : t("Hết giờ, chưa trả lời được")}
                    </p>
                  </div>
                  <CardImage
                    card={{ image: entry.face.images[0], definition: entry.face.term.text }}
                    className="h-10 w-10 shrink-0 object-contain"
                  />
                </li>
              ))}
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
