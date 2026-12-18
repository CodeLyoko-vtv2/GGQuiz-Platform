// Màn "Múa thẻ bài": xòe quạt các lá đã thu, lật lần lượt từng lá và đọc lại (lần nghe thứ hai).
import { useEffect, useRef, useState } from "react";
import { Play, RotateCcw, Volume2 } from "lucide-react";
import CardFace from "./CardFace";
import { playListenSound } from "./sounds";
import { speak } from "./voice";
import { stopSpeaking } from "../../../utils/speech";
import { t } from "../../../i18n";

const PER_CARD = 2000;
const FLIP = 450;
/** Nhiều lá hơn thì bỏ độ nghiêng, xếp hàng cuộn ngang. */
const FAN_LIMIT = 12;

function fanStyle(index, count) {
  if (count > FAN_LIMIT) return undefined;
  const offset = index - (count - 1) / 2;
  return {
    transform: `translateY(${offset * offset * Math.min(4, 28 / count)}px) rotate(${offset * Math.min(7, 44 / count)}deg)`,
  };
}

/** `inspect`: xem lại tự do (F2); ngược lại là mốc `percent`% của trận, `final` là mốc cuối. */
export default function CardShowcase({ entries, inspect, percent, final, cardBack, rate, targets, onClose }) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [run, setRun] = useState(0);
  const [seen, setSeen] = useState(0);
  const fanRef = useRef(null);
  const closeRef = useRef(null);
  const entry = entries[index];
  if (index > seen) setSeen(index);

  const say = (target) => speak(target.audio.text, { lang: target.audio.lang, rate }).catch(() => false);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    playListenSound("fan");
    return () => stopSpeaking();
  }, []);

  // Múa tự động: lật lá, đọc, đủ nhịp thì sang lá kế
  useEffect(() => {
    if (!auto) return undefined;
    let cancelled = false;
    let timer = 0;
    const wait = (ms) => new Promise((resolve) => (timer = window.setTimeout(resolve, ms)));
    const current = entries[index];
    (async () => {
      const began = performance.now();
      playListenSound("card");
      await wait(FLIP);
      if (cancelled) return;
      await say(current);
      if (cancelled) return;
      await wait(Math.max(250, PER_CARD - (performance.now() - began)));
      if (cancelled) return;
      if (index < entries.length - 1) setIndex(index + 1);
      else setAuto(false);
    })();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stopSpeaking();
    };
    // `say` chỉ phụ thuộc `rate`, không đổi trong trận
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, index, run, entries]);

  useEffect(() => {
    fanRef.current?.children[index]?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [index]);

  function pick(next) {
    setAuto(false);
    setIndex(next);
    setRun((value) => value + 1);
    playListenSound("card");
    say(entries[next]);
  }

  function replayAll() {
    playListenSound("fan");
    setSeen(0);
    setIndex(0);
    setRun((value) => value + 1);
    setAuto(true);
  }

  const title = inspect ? t("Bộ bài đã thu") : t("Múa thẻ bài · {percent}%", { percent });

  return (
    <div className="gg-listen-showcase" role="dialog" aria-modal="true" aria-label={title}>
      <header className="text-center text-white">
        <p className="font-display text-2xl font-bold uppercase sm:text-3xl">{title}</p>
        <p className="text-xs tracking-widest text-white/70 uppercase">
          {t("Lá {index}/{total}", { index: index + 1, total: entries.length })}
        </p>
      </header>

      <div className="gg-listen-stage">
        <div key={`${index}-${run}`} className="gg-listen-flip">
          <div className="gg-listen-face gg-listen-face--front">
            <CardFace entry={entry} targets={targets} />
            <button
              type="button"
              className="gg-tool gg-listen-face__say"
              onClick={() => pick(index)}
              aria-label={t("Nghe phát âm {term}", { term: entry.face.term.text })}
              title={t("Nghe phát âm")}
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
          <img src={cardBack} alt="" className="gg-listen-face gg-listen-face--back" />
        </div>
      </div>

      <div ref={fanRef} className="gg-listen-fan" data-scroll={entries.length > FAN_LIMIT}>
        {entries.map((item, position) => (
          <button
            key={item.id}
            type="button"
            className="gg-listen-mini"
            style={fanStyle(position, entries.length)}
            aria-current={position === index}
            aria-label={t("Lá {index}/{total}", { index: position + 1, total: entries.length })}
            onClick={() => pick(position)}
          >
            {position <= seen || inspect ? (
              <span className="gg-listen-mini__term">{item.face.term.text}</span>
            ) : (
              <img src={cardBack} alt="" />
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="gg-btn gg-listen-showcase__btn px-4 py-2.5" onClick={replayAll}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          {t("Nghe lại lượt múa này")}
        </button>
        <button ref={closeRef} type="button" className="gg-btn-primary px-5 py-2.5" onClick={onClose}>
          <Play className="h-4 w-4" aria-hidden="true" />
          {final ? t("Xem tổng kết") : t("Tiếp tục chiến đấu")}
        </button>
      </div>
    </div>
  );
}
