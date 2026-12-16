import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import useGameOverlay from "../useGameOverlay";
import BattleScreen from "./BattleScreen";
import { playBattleSound } from "./battleSound";
import GameHeader from "./GameHeader";
import ResultsPanel from "./ResultsPanel";
import SetupPanel from "./SetupPanel";
import { loadSetup, saveSetup } from "./setupStore";
import { loadSprites } from "./sprites";
import ThematicLoader from "../../common/ThematicLoader";
import { definitionImagesOf, definitionsOf } from "../../../domain/cardLanguages";
import languageTable from "../fieldLanguages";
import { buildEntries } from "../../../domain/bangbang/vocabulary";
import { mediaUrl } from "../../../api/client";
import { unlockAudio } from "../../../utils/gameAudio";
import { saveRecord } from "../../../utils/gameRecords";
import { stopSpeaking } from "../../../utils/speech";
import { t } from "../../../i18n";
import "./bangbang.css";
import { reportGameResult } from "../gameEvidence";

/** "Chiến Cơ Huyền Thoại": thiết lập, trận đấu và tổng kết trong một lớp phủ toàn màn hình. */
export default function BangBangGame({ setId, cards, sourceLanguage, targetLanguages = [""], isOwner, onExit }) {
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
  const images = useMemo(
    () => new Map(vocabulary.map((card) => [card.id, card.termImage || card.definitionImages.find(Boolean) || ""])),
    [vocabulary]
  );
  const [setup, setSetup] = useState(() => loadSetup(setId, targets));
  const entries = useMemo(() => buildEntries(vocabulary, targets, setup.speech, langOf), [vocabulary, targets, setup.speech, langOf]);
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
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.isComposing || event.keyCode === 229) return;
      event.preventDefault();
      onExit();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onExit]);

  useEffect(() => {
    if (!run && !result) startRef.current?.focus({ preventScroll: true });
  }, [run, result, assets]);

  function start() {
    saveSetup(setId, setup);
    stopSpeaking();
    unlockAudio();
    playBattleSound("start");
    runCount.current += 1;
    setResult(null);
    setRun({
      id: runCount.current,
      mode: setup.speech.mode,
      config: { entries, squad: setup.squad, difficulty: setup.difficulty, sequence: setup.speech.mode === "sequence" },
    });
  }

  function finish(summary) {
    const record = saveRecord(setId, "bang-bang", {
      score: summary.score,
      accuracy: summary.accuracy ?? 0,
      maxCombo: summary.maxCombo,
      timeMs: summary.completed ? summary.timeMs : null,
    });
    if (!record.saved) toast.error(t("Trình duyệt không cho lưu nên kỷ lục trận này không được giữ lại."));
    stopSpeaking();
    // Mở từ chặng hành trang: thắng trận thì máy chủ xét hoàn thành chặng
    reportGameResult(setId, "bang-bang", summary);
    setRun(null);
    setResult({ ...summary, record });
  }

  const toSetup = () => {
    setRun(null);
    setResult(null);
  };

  let body;
  if (!assets) {
    body = (
      <>
        <GameHeader onExit={onExit} />
        <div className="flex flex-1 items-center justify-center">
          <ThematicLoader label={t("Đang chuẩn bị chiến trường...")} />
        </div>
      </>
    );
  } else if (run) {
    body = (
      <BattleScreen
        key={run.id}
        config={run.config}
        targets={targets}
        mode={run.mode}
        sprites={assets.sprites}
        onFinish={finish}
        onRestart={start}
        onExit={onExit}
      />
    );
  } else {
    body = (
      <>
        <GameHeader onExit={onExit} />
        <div className="min-h-0 flex-1">
          {result ? (
            <ResultsPanel result={result} images={images} onReplay={start} onSetup={toSetup} onExit={onExit} />
          ) : (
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
      aria-label="Chiến Cơ Huyền Thoại"
    >
      {body}
    </div>,
    document.body
  );
}
