import { useEffect, useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import AdFrame from "../../ads/AdFrame";
import { AD_CONFIG, AD_PLACEMENTS } from "../../ads/adConfig";
import useInlineAd from "../../ads/useInlineAd";
import CardHand from "./hand/CardHand";
import StudyControls from "./StudyControls";
import StudyModeDialog from "./StudyModeDialog";
import StudyOptionsDialog from "./StudyOptionsDialog";
import StudySummary from "./StudySummary";
import SortStamp from "./sorting/SortStamp";
import SortingProgress from "./sorting/SortingProgress";
import useStudyCompletion from "../../hooks/useStudyCompletion";
import useStudySession from "../../hooks/useStudySession";
import useSwipeDecision from "../../hooks/useSwipeDecision";
import { handOf } from "../../domain/cardHand";
import { speechLang } from "../../domain/cardLanguages";
import { sortingCounts } from "../../domain/studySession";
import { speakSequence, speakText, stopSpeaking } from "../../utils/speech";
import { playUiSound } from "../../utils/uiSound";
import { t } from "../../i18n";

const AUTOPLAY_MS = 4000;

const isTypingTarget = (target) =>
  ["input", "textarea", "select"].includes(String(target?.tagName || "").toLowerCase()) ||
  Boolean(target?.isContentEditable);

/**
 * Khu học thẻ: xấp bài, phân loại, tổng kết, thanh điều khiển và phím tắt.
 * `menuOpen`, `gameOpen`, `zoomOpen` là các lớp đang che: khi đó khu này không nhận phím, không tự chạy.
 */
export default function StudyTable({ setId, cards, sourceLanguage, targets, menuOpen, gameOpen, zoomOpen, onZoom }) {
  const { session, motion, busy, isMoving, browse, decide, ...actions } = useStudySession(cards);
  const { deck, index, mode, done } = session;
  const counts = sortingCounts(session);
  const sorting = mode === "classify";
  useStudyCompletion(setId, cards, done);
  // Đến giữa bộ thẻ: quảng cáo hiện trong khung trải thẻ, thanh điều khiển vẫn thấy nhưng tạm khóa
  const { ad, close: closeAd } = useInlineAd(
    AD_PLACEMENTS.flashcardHalf,
    !done && !gameOpen && deck.length >= AD_CONFIG.minCards && index >= Math.ceil(deck.length / 2)
  );
  const adOpen = Boolean(ad) && !done;

  const [dialog, setDialog] = useState(""); // "" | "modes" | "options"
  const [frontFace, setFrontFace] = useState("term");
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [speakingNumber, setSpeakingNumber] = useState(null);

  // Xấp đang xòe được nhớ theo khóa: sang xấp khác là tự xếp chồng lại
  const handKey = `${index}-${frontFace}-${motion.deal}`;
  const [fannedKey, setFannedKey] = useState("");
  const spread = fannedKey === handKey;
  if (fannedKey && !spread) setFannedKey("");

  const card = deck[index];
  const hand = card ? handOf(card, { sourceLanguage, targets, frontFace }) : [];
  const swipe = useSwipeDecision({ enabled: sorting && !busy, onDecide: decide });

  const changeSpread = (next) => {
    if (next === spread || isMoving()) return;
    stopSpeaking();
    playUiSound(next ? "fan" : "fold");
    setFannedKey(next ? handKey : "");
  };

  /** Đọc lá số `number` của xấp bài đang xem (phím 1..5). */
  const speakCard = async (number) => {
    const target = hand.find((item) => item.number === number);
    if (!target?.text) return;
    setSpeakingNumber(number);
    try {
      if (!(await speakText(target.text, { lang: speechLang(target.code) }))) {
        toast.error(t("Không phát được âm thanh cho từ này."));
      }
    } catch (error) {
      toast.error(error.message || t("Không phát được âm thanh."));
    } finally {
      setSpeakingNumber((current) => (current === number ? null : current));
    }
  };

  const onKeyDown = (event) => {
    if (gameOpen || isTypingTarget(event.target)) return;
    const arrow = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    const isSpace = event.key === " " || event.code === "Space";
    const number = /^[1-5]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey ? Number(event.key) : 0;
    if (!arrow && !isSpace && !number) return;
    // Menu "..." hoặc hộp thoại đang mở: phím thuộc về chúng
    if (menuOpen || dialog || adOpen) return;
    // Phím cách trên nút ảnh / nút loa / nút xòe dùng cho chính nút đó
    if (isSpace && event.target?.closest?.("[data-zoom-image], [data-card-control]")) return;
    event.preventDefault();
    if (zoomOpen) return;
    event.stopPropagation();
    if (done) return;

    if (arrow) {
      if (sorting) decide(arrow < 0 ? "learning" : "known");
      else browse(arrow);
      return;
    }
    // Giữ phím không làm xấp bài xòe gập liên tục
    if (event.repeat) return;
    if (number) speakCard(number);
    else changeSpread(!spread);
  };
  const keyRef = useRef(onKeyDown);
  useLayoutEffect(() => {
    keyRef.current = onKeyDown;
  });

  useEffect(() => {
    const listener = (event) => keyRef.current(event);
    window.addEventListener("keydown", listener, { capture: true });
    return () => window.removeEventListener("keydown", listener, { capture: true });
  }, []);

  // Mở trò chơi, sang phân loại hay hết vòng thì tự chuyển thẻ tắt hẳn
  if (autoplay && (gameOpen || sorting || done)) setAutoplay(false);
  useEffect(() => {
    if (gameOpen) stopSpeaking();
  }, [gameOpen]);

  const covered = Boolean(dialog) || menuOpen || zoomOpen || adOpen;
  useEffect(() => {
    if (!autoplay || covered || busy) return undefined;
    const timer = window.setTimeout(() => browse(1), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, covered, busy, index, spread, browse]);

  // Chuỗi để làm phụ thuộc của effect (mảng đổi tham chiếu sau mỗi lần vẽ)
  const targetKey = targets.join(",");
  useEffect(() => {
    if (!autoSpeak || !card || done || busy || dialog === "options" || gameOpen || adOpen) return undefined;
    // Đọc lá trên cùng; khi xòe thì đọc các lá vừa lộ ra
    const inHand = handOf(card, { sourceLanguage, targets: targetKey.split(","), frontFace });
    const visible = spread ? inHand.slice(1) : inHand.slice(0, 1);
    speakSequence(visible.map((item) => ({ text: item.text, lang: speechLang(item.code) })));
    return () => stopSpeaking();
  }, [autoSpeak, card, spread, frontFace, done, busy, dialog, gameOpen, adOpen, sourceLanguage, targetKey]);

  const fold = () => setFannedKey("");

  const toggleShuffle = () => {
    fold();
    setAutoplay(false);
    toast.success(actions.toggleShuffle() ? t("Đã xáo trộn thẻ") : t("Đã tắt xáo trộn"));
  };

  const startMode = (next) => {
    fold();
    setDialog("");
    setAutoplay(false);
    actions.start(next);
  };

  const restartFromOptions = () => {
    fold();
    setDialog("");
    setAutoplay(false);
    actions.restart();
    toast.success(t("Đã quay về thẻ đầu tiên"));
  };

  const decided = motion.name === "known" || motion.name === "learning" ? motion.name : "";
  const previewKind = !decided && swipe.drag ? (swipe.drag > 0 ? "known" : "learning") : "";

  const moverProps = {
    ...(sorting ? swipe.handlers : {}),
    className: motion.name ? `gg-motion--${motion.name}` : "",
    "data-sortable": sorting || undefined,
    "data-dragging": swipe.drag ? true : undefined,
    style: decided ? { "--gg-from": `${motion.from}px` } : swipe.drag ? { "--gg-from": `${swipe.drag}px` } : undefined,
  };

  return (
    <div className="@container flex min-h-0 flex-1 flex-col">
      {done ? (
        <div className="flex flex-1 items-center justify-center py-4">
          <StudySummary
            mode={mode}
            known={sorting ? counts.known : counts.total}
            learning={sorting ? counts.learning : 0}
            total={counts.total}
            onRestart={actions.restart}
            onBackToLast={actions.backToLast}
            onFocusLearning={actions.focusLearning}
          />
        </div>
      ) : (
        <>
          {sorting ? <SortingProgress {...counts} /> : null}
          <div className="relative flex min-h-0 flex-1 flex-col">
            {adOpen ? (
              <div className="gg-ad-inline">
                <AdFrame ad={ad} onSkip={closeAd} />
              </div>
            ) : null}
          <CardHand
            cards={hand}
            handKey={handKey}
            spread={spread}
            speakingNumber={speakingNumber}
            onSpreadChange={changeSpread}
            onZoom={onZoom}
            moverProps={moverProps}
            overlay={
              decided ? (
                <SortStamp kind={decided} />
              ) : previewKind ? (
                <SortStamp kind={previewKind} strength={swipe.strength} />
              ) : null
            }
          />
          </div>
          <StudyControls
            mode={mode}
            index={index}
            total={deck.length}
            busy={busy || adOpen}
            shuffled={session.shuffled}
            autoplay={autoplay}
            canUndo={session.history.length > 0}
            onOpenModes={() => setDialog("modes")}
            onBrowse={browse}
            onDecide={decide}
            onUndo={actions.undo}
            onToggleAutoplay={() => setAutoplay((playing) => !playing)}
            onShuffle={toggleShuffle}
            onOpenOptions={() => setDialog("options")}
          />
        </>
      )}

      {dialog === "modes" ? <StudyModeDialog mode={mode} onStart={startMode} onClose={() => setDialog("")} /> : null}
      {dialog === "options" ? (
        <StudyOptionsDialog
          frontFace={frontFace}
          autoSpeak={autoSpeak}
          onFrontFaceChange={setFrontFace}
          onAutoSpeakChange={(next) => {
            if (!next) stopSpeaking();
            setAutoSpeak(next);
          }}
          onRestart={restartFromOptions}
          onClose={() => setDialog("")}
        />
      ) : null}
    </div>
  );
}
