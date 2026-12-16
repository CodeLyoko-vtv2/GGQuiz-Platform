import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import BattleScreen from "./BattleScreen";
import ResultsPanel from "./ResultsPanel";
import SetupPanel from "./SetupPanel";
import { createJudge, formsOf } from "./judge";
import { GAME_TITLE } from "./labels";
import { loadSetup, saveSetup } from "./setupStore";
import { loadSprites } from "./sprites";
import languageTable from "../fieldLanguages";
import useGameOverlay from "../useGameOverlay";
import GameHeader from "../bangbang/GameHeader";
import ThematicLoader from "../../common/ThematicLoader";
import { definitionsOf } from "../../../domain/cardLanguages";
import { buildWords } from "../../../domain/windBlade/vocabulary";
import { closeAudio, unlockAudio } from "../../../utils/gameAudio";
import { saveRecord } from "../../../utils/gameRecords";
import { stopSpeaking } from "../../../utils/speech";
import { t } from "../../../i18n";
import "./windBlade.css";
import { reportGameResult } from "../gameEvidence";

const GAME_ID = "wind-blade";

/** "Phong Thần Kiếm": thiết lập, trận đấu và tổng kết trong một lớp phủ toàn màn hình. */
export default function WindBladeGame({ setId, cards, sourceLanguage, targetLanguages = [""], isOwner, onExit }) {
  const targetList = targetLanguages.join(",");
  const targets = useMemo(() => targetList.split(","), [targetList]);
  const vocabulary = useMemo(
    () => (cards || []).map((card) => ({ id: card.id, term: card.term || "", definitions: definitionsOf(card) })),
    [cards]
  );
  const langOf = useMemo(() => languageTable(vocabulary, sourceLanguage, targets), [vocabulary, sourceLanguage, targets]);
  const [setup, setSetup] = useState(() => loadSetup(setId, targets));
  const words = useMemo(
    () => buildWords(vocabulary, targets, setup.choice, langOf).map((word) => ({ ...word, forms: formsOf(word.answers) })),
    [vocabulary, targets, setup.choice, langOf]
  );
  const [sprites, setSprites] = useState(null);
  const [run, setRun] = useState(null);
  const [result, setResult] = useState(null);
  const rootRef = useRef(null);
  const startRef = useRef(null);
  const runCount = useRef(0);

  useGameOverlay(rootRef);

  useEffect(() => {
    let cancelled = false;
    loadSprites().then((loaded) => {
      if (!cancelled) setSprites(loaded);
    });
    return () => {
      cancelled = true;
      stopSpeaking();
      closeAudio();
    };
  }, []);

  // Trong trận thì ESC là tạm dừng (BattleScreen lo)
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
  }, [run, result, sprites]);

  function start() {
    saveSetup(setId, setup);
    stopSpeaking();
    unlockAudio();
    runCount.current += 1;
    setResult(null);
    setRun({
      id: runCount.current,
      speak: setup.speak,
      showWord: setup.showWord,
      config: { words, difficulty: setup.difficulty, judge: createJudge(setup) },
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
      <BattleScreen
        key={run.id}
        config={run.config}
        speak={run.speak}
        showWord={run.showWord}
        sprites={sprites}
        onFinish={finish}
        onRestart={start}
        onExit={onExit}
      />
    );
  } else {
    let panel;
    if (!sprites) {
      panel = (
        <div className="flex h-full items-center justify-center">
          <ThematicLoader label={t("Đang chuẩn bị chiến trường...")} />
        </div>
      );
    } else if (result) {
      panel = <ResultsPanel result={result} onReplay={start} onSetup={toSetup} onExit={onExit} />;
    } else {
      panel = (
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
      );
    }
    body = (
      <>
        <GameHeader title={GAME_TITLE} subtitle={t("Tứ bề thọ địch")} onExit={onExit} />
        <div className="min-h-0 flex-1">{panel}</div>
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
