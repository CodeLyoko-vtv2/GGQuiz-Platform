import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import languageTable from "../fieldLanguages";
import useGameOverlay from "../useGameOverlay";
import GameHeader from "../bangbang/GameHeader";
import BattleScreen from "./BattleScreen";
import ResultsPanel from "./ResultsPanel";
import SetupPanel from "./SetupPanel";
import { loadSetup, saveSetup } from "./setupStore";
import { loadSprites } from "./sprites";
import ThematicLoader from "../../common/ThematicLoader";
import { definitionImagesOf, definitionsOf } from "../../../domain/cardLanguages";
import { buildEntries } from "../../../domain/valorantListen/vocabulary";
import { mediaUrl } from "../../../api/client";
import { closeAudio, unlockAudio } from "../../../utils/gameAudio";
import { answerForms, isAnswer, typingProgress } from "../../../utils/gameCards";
import { saveRecord } from "../../../utils/gameRecords";
import { prefetchSpeech, stopSpeaking } from "../../../utils/speech";
import { t } from "../../../i18n";
import "./listen.css";
import { reportGameResult } from "../gameEvidence";

export const GAME_ID = "valorant-listen";

function judge(typed, entry) {
  if (isAnswer(typed, entry.forms)) return "exact";
  return typingProgress(typed, entry.forms) === null ? null : "partial";
}

/** "Javalorant": thiết lập, trận đấu và tổng kết trong một lớp phủ toàn màn hình. */
export default function ValorantListenGame({ setId, cards, sourceLanguage, targetLanguages = [""], isOwner, onExit }) {
  const targetList = targetLanguages.join(",");
  const targets = useMemo(() => targetList.split(","), [targetList]);
  const vocabulary = useMemo(
    () =>
      (cards || []).map((card) => ({
        id: card.id,
        term: card.term || "",
        definitions: definitionsOf(card),
        termImage: mediaUrl(card.termImage || ""),
        definitionImages: definitionImagesOf(card).map((image) => mediaUrl(image || "")),
      })),
    [cards]
  );
  const langOf = useMemo(() => languageTable(vocabulary, sourceLanguage, targets), [vocabulary, sourceLanguage, targets]);
  const [setup, setSetup] = useState(() => loadSetup(setId, targets));
  const entries = useMemo(
    () =>
      buildEntries(vocabulary, targets, setup.choice, langOf).map((entry) => ({
        ...entry,
        forms: [...new Set(entry.answers.flatMap((answer) => answerForms(answer.text)))],
      })),
    [vocabulary, targets, setup.choice, langOf]
  );
  const [assets, setAssets] = useState(null);
  const [run, setRun] = useState(null);
  const [result, setResult] = useState(null);
  const rootRef = useRef(null);
  const startRef = useRef(null);
  const runCount = useRef(0);

  useGameOverlay(rootRef);

  useEffect(() => {
    let cancelled = false;
    loadSprites().then((loaded) => {
      if (!cancelled) setAssets(loaded);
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
  }, [run, result, assets]);

  function start() {
    saveSetup(setId, setup);
    stopSpeaking();
    unlockAudio();
    // Tải trước giọng đọc để địch vừa ló ra là nghe được
    entries.slice(0, 40).forEach((entry) => prefetchSpeech(entry.audio.text, entry.audio.lang || "auto"));
    runCount.current += 1;
    setResult(null);
    setRun({
      id: runCount.current,
      rate: setup.rate,
      stereo: setup.stereo,
      config: { entries, difficulty: setup.difficulty, judge },
    });
  }

  function finish(summary) {
    const record = saveRecord(setId, GAME_ID, {
      score: summary.score,
      accuracy: summary.accuracy ?? 0,
      maxCombo: summary.maxCombo,
      timeMs: summary.completed ? summary.timeMs : null,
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
        targets={targets}
        rate={run.rate}
        stereo={run.stereo}
        sprites={assets.sprites}
        urls={assets.urls}
        onFinish={finish}
        onRestart={start}
        onExit={onExit}
      />
    );
  } else {
    let panel;
    if (!assets) {
      panel = (
        <div className="flex h-full items-center justify-center">
          <ThematicLoader label={t("Đang chuẩn bị chiến trường...")} />
        </div>
      );
    } else if (result) {
      panel = <ResultsPanel result={result} rate={setup.rate} onReplay={start} onSetup={toSetup} onExit={onExit} />;
    } else {
      panel = (
        <SetupPanel
          setup={setup}
          onChange={(patch) => setSetup((current) => ({ ...current, ...patch }))}
          sourceLanguage={sourceLanguage}
          targets={targets}
          playable={entries.length}
          isOwner={isOwner}
          onStart={start}
          onExit={onExit}
          startRef={startRef}
        />
      );
    }
    body = (
      <>
        <GameHeader title="Javalorant" subtitle="Chiến tuyến Valorant" onExit={onExit} />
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
      aria-label="Javalorant"
    >
      {body}
    </div>,
    document.body
  );
}
