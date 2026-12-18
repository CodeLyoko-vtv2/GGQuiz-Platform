import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import DuelScreen from "./DuelScreen";
import ResultsPanel from "./ResultsPanel";
import SetupPanel from "./SetupPanel";
import { GAME_TITLE } from "./labels";
import { preloadArt } from "./monsters";
import { loadSetup, saveSetup } from "./setupStore";
import languageTable from "../fieldLanguages";
import useGameOverlay from "../useGameOverlay";
import GameHeader from "../bangbang/GameHeader";
import { definitionsOf } from "../../../domain/cardLanguages";
import { buildWords, foeKeys } from "../../../domain/magicDuel/vocabulary";
import { closeAudio, unlockAudio } from "../../../utils/gameAudio";
import { saveRecord } from "../../../utils/gameRecords";
import { stopSpeaking } from "../../../utils/speech";
import { t } from "../../../i18n";
import "./magicDuel.css";
import { reportGameResult } from "../gameEvidence";

const GAME_ID = "magic-duel";

/** "Đấu Trường Bài Ma Thuật": thiết lập, ván đấu và tổng kết trong một lớp phủ toàn màn hình. */
export default function MagicDuelGame({ setId, cards, sourceLanguage, targetLanguages = [""], isOwner, onExit }) {
  const targetList = targetLanguages.join(",");
  const targets = useMemo(() => targetList.split(","), [targetList]);
  const vocabulary = useMemo(
    () => (cards || []).map((card) => ({ id: card.id, term: card.term || "", definitions: definitionsOf(card) })),
    [cards]
  );
  const langOf = useMemo(() => languageTable(vocabulary, sourceLanguage, targets), [vocabulary, sourceLanguage, targets]);
  const [setup, setSetup] = useState(() => loadSetup(setId, targets));
  const words = useMemo(() => buildWords(vocabulary, targets, setup.seat, langOf), [vocabulary, targets, setup.seat, langOf]);
  const [run, setRun] = useState(null);
  const [result, setResult] = useState(null);
  const rootRef = useRef(null);
  const startRef = useRef(null);
  const runCount = useRef(0);

  useGameOverlay(rootRef);

  useEffect(() => {
    preloadArt();
    return () => {
      stopSpeaking();
      closeAudio();
    };
  }, []);

  // Trong ván thì ESC là tạm dừng (DuelScreen lo)
  useEffect(() => {
    if (run) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      onExit();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [run, onExit]);

  useEffect(() => {
    if (!run && !result) startRef.current?.focus({ preventScroll: true });
  }, [run, result]);

  function start() {
    saveSetup(setId, setup);
    stopSpeaking();
    unlockAudio();
    runCount.current += 1;
    setResult(null);
    setRun({
      id: runCount.current,
      seat: setup.seat,
      foes: foeKeys(targets, setup.seat),
      config: { words, difficulty: setup.difficulty, lp: setup.lp },
    });
  }

  function finish(summary) {
    const record = saveRecord(setId, GAME_ID, {
      score: summary.score,
      accuracy: summary.accuracy ?? 0,
      maxCombo: summary.maxCombo,
      timeMs: summary.won ? summary.timeMs : null,
    });
    if (!record.saved) toast.error(t("Trình duyệt không cho lưu nên kỷ lục trận này không được giữ lại."));
    stopSpeaking();
    // Mở từ chặng hành trang: thắng trận thì máy chủ xét hoàn thành chặng
    reportGameResult(setId, GAME_ID, summary);
    setRun(null);
    setResult({ ...summary, record });
  }

  const toSetup = () => {
    setRun(null);
    setResult(null);
  };

  let body;
  if (run) {
    body = (
      <DuelScreen
        key={run.id}
        config={run.config}
        seat={run.seat}
        foes={run.foes}
        sourceLanguage={sourceLanguage}
        targets={targets}
        onFinish={finish}
        onRestart={start}
        onExit={onExit}
      />
    );
  } else {
    body = (
      <>
        <GameHeader title={GAME_TITLE} subtitle={t("Tiến Lên thần thú")} onExit={onExit} />
        <div className="min-h-0 flex-1">
          {result ? (
            <ResultsPanel result={result} onReplay={start} onSetup={toSetup} onExit={onExit} />
          ) : (
            <SetupPanel
              setup={setup}
              onChange={(patch) => setSetup((current) => ({ ...current, ...patch }))}
              sourceLanguage={sourceLanguage}
              targets={targets}
              playable={words.length}
              isOwner={isOwner}
              onStart={start}
              onExit={onExit}
              startRef={startRef}
            />
          )}
        </div>
      </>
    );
  }

  return createPortal(
    <div
      ref={rootRef}
      className="fixed inset-x-0 top-0 z-[100] flex h-dvh flex-col bg-gg-bg text-gg-text"
      role="dialog"
      aria-modal="true"
      aria-label={GAME_TITLE}
    >
      {body}
    </div>,
    document.body
  );
}
