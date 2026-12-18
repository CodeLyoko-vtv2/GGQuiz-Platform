// Nối mô phỏng trận với màn hình: vòng lặp khung hình, Canvas, giọng đọc, tiếng động và số liệu HUD.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import useGameLoop from "../useGameLoop";
import { createRenderer, panOfLane } from "./renderer";
import { playListenSound } from "./sounds";
import { createVoiceQueue } from "./voice";
import { RELOAD_SECONDS } from "../../../domain/valorantListen/config";
import { createMission } from "../../../domain/valorantListen/engine";
import { speakingHint } from "../../../utils/gameCards";
import { t } from "../../../i18n";

/** Chuỗi hạ gục; tên tiếng Anh đúng như trong game bắn súng nên không dịch. */
export const STREAKS = ["1 KILL", "DOUBLE KILL", "TRIPLE KILL", "QUADRA KILL", "ACE!"];
const STREAK_SOUNDS = ["kill1", "kill2", "kill3", "kill4", "ace"];
const BANNER_SECONDS = 1.6;
const REVEAL_SECONDS = 2.8;
// Đủ lâu để xem cú bắn cuối trước khi hiện bảng tổng kết
const RESULT_DELAY = 1.2;

function snapshot({ state, skillReady }) {
  const focus = state.enemies.find((enemy) => enemy.id === state.focusId);
  return {
    phase: state.phase,
    hp: Math.ceil(state.hp),
    armor: Math.ceil(state.armor),
    blocking: state.blocking,
    ammo: state.ammo,
    reloading: state.reload > 0,
    skills: Object.fromEntries(Object.entries(state.skills).map(([id, charge]) => [id, { charge, ready: skillReady(id) }])),
    score: state.score,
    kills: state.kills,
    total: state.total,
    streak: state.streak,
    enemies: state.enemies.length,
    focus: focus ? { id: focus.id, lane: focus.lane, replays: focus.replays, lang: focus.entry.answers[0].lang } : null,
  };
}

/**
 * `frozen`: mô phỏng đứng lại (tạm dừng, đang xem bài). `halted`: dừng cả vòng vẽ.
 * Trả về { mission, hud, banner, reveal, showcase, actions }.
 */
export default function useMission({ config, sprites, canvasRef, rate, stereo, frozen, halted, onFinish }) {
  const [mission] = useState(() => createMission(config));
  const [hud, setHud] = useState(() => snapshot(mission));
  const [banner, setBanner] = useState(null);
  const [reveal, setReveal] = useState(null);
  const [showcase, setShowcase] = useState(null);
  const hudKey = useRef("");
  const rendererRef = useRef(null);
  const voiceRef = useRef(null);
  const serial = useRef(0);
  const speaking = useRef(null);
  const warned = useRef(false);
  const finishRef = useRef(onFinish);

  useLayoutEffect(() => {
    finishRef.current = onFinish;
  });

  const publish = useCallback(() => {
    const next = snapshot(mission);
    const key = JSON.stringify(next);
    if (key === hudKey.current) return;
    hudKey.current = key;
    setHud(next);
  }, [mission]);

  const view = useCallback(
    () => ({
      speakingId: speaking.current,
      reloadSeconds: RELOAD_SECONDS,
      hintOf: (enemy) => speakingHint(enemy.entry.answers[0].text),
    }),
    []
  );

  const announce = useCallback(
    (enemy, { delay = 0, speed = rate } = {}) => ({
      id: enemy.id,
      text: enemy.entry.audio.text,
      lang: enemy.entry.audio.lang,
      rate: speed,
      pan: stereo ? panOfLane(enemy.lane) : 0,
      delay,
    }),
    [rate, stereo]
  );

  useEffect(() => {
    const voice = createVoiceQueue({
      onStart: (id) => {
        speaking.current = id;
      },
      onDone: (id, ok) => {
        speaking.current = null;
        mission.arm(id);
        if (ok || warned.current) return;
        warned.current = true;
        toast.error(t("Không phát được giọng đọc. Kiểm tra mạng và âm lượng rồi bấm Nghe lại."));
      },
    });
    voiceRef.current = voice;
    return () => {
      voice.clear();
      voiceRef.current = null;
    };
  }, [mission]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const renderer = createRenderer(canvas, sprites, { onLand: () => playListenSound("land") });
    rendererRef.current = renderer;
    const fit = () => {
      const { width, height } = canvas.parentElement.getBoundingClientRect();
      if (!width || !height) return;
      renderer.resize(width, height);
      renderer.draw(mission.state, view(), 0);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas.parentElement);
    return () => {
      observer.disconnect();
      rendererRef.current = null;
    };
  }, [mission, sprites, canvasRef, view]);

  function handle(event, after) {
    const renderer = rendererRef.current;
    const voice = voiceRef.current;
    const panAt = (id) => (stereo ? panOfLane(mission.find(id)?.lane) : 0);
    const flashBanner = (text, ace) => {
      serial.current += 1;
      const key = serial.current;
      setBanner({ key, text, ace });
      after(BANNER_SECONDS, () => setBanner((current) => (current?.key === key ? null : current)));
    };
    const showAnswer = (entry, ok) => {
      serial.current += 1;
      const key = serial.current;
      setReveal({ key, entry, ok });
      after(REVEAL_SECONDS, () => setReveal((current) => (current?.key === key ? null : current)));
    };

    switch (event.type) {
      case "spawn": {
        const enemy = mission.find(event.id);
        if (!enemy) return;
        playListenSound("steps", stereo ? panOfLane(event.lane) : 0);
        // Chờ tiếng bước chân rồi mới đọc
        voice?.push(announce(enemy, { delay: 0.8 }));
        return;
      }
      case "focus":
        playListenSound("lock", panAt(event.id));
        return;
      case "kill":
        renderer?.kill(event.id);
        voice?.drop(event.id);
        if (speaking.current === event.id) speaking.current = null;
        playListenSound("rifle");
        after(0.2, () => playListenSound(STREAK_SOUNDS[event.streak - 1]));
        flashBanner(STREAKS[event.streak - 1], event.streak === STREAKS.length);
        showAnswer(event.entry, true);
        return;
      case "escape":
        playListenSound("rifle", stereo ? panOfLane(event.lane) : 0);
        playListenSound(event.blocked ? "shield" : "hurt");
        renderer?.enemyFire(event.id, event.blocked);
        voice?.drop(event.id);
        if (speaking.current === event.id) speaking.current = null;
        showAnswer(event.entry, false);
        return;
      case "mistake":
        renderer?.miss();
        playListenSound("dry");
        playListenSound("wrong");
        return;
      case "reload":
        playListenSound("reload");
        return;
      case "reloaded":
        playListenSound("rack");
        return;
      case "skill": {
        renderer?.skill(event.id);
        playListenSound(event.id);
        const enemy = mission.find(mission.state.focusId);
        // Sóng âm đọc lại chậm, không tính lượt nghe
        if (event.id === "sonar" && enemy) voice?.now(announce(enemy, { speed: 0.8, delay: 0.5 }));
        return;
      }
      case "showcase":
        voice?.clear();
        speaking.current = null;
        renderer?.lower(true);
        setBanner(null);
        setReveal(null);
        setShowcase({ entries: event.entries, percent: event.percent, final: event.final });
        return;
      case "finish":
        voice?.clear();
        playListenSound(event.won ? "win" : "lose");
        after(RESULT_DELAY, () => finishRef.current(mission.result()));
        return;
      default:
    }
  }

  // Đồng hồ hẹn của vòng lặp: đứng lại cùng trận khi tạm dừng
  const scheduleRef = useRef(null);
  const after = useGameLoop((delta) => {
    if (!frozen) mission.update(delta);
    for (const event of mission.drainEvents()) handle(event, scheduleRef.current);
    rendererRef.current?.draw(mission.state, view(), delta);
    publish();
  }, !halted);
  useLayoutEffect(() => {
    scheduleRef.current = after;
  });

  const actions = {
    /** Nghe lại mục tiêu đang khóa (hoặc `id`). */
    replay(id = mission.state.focusId) {
      const enemy = mission.find(id);
      if (!enemy) return;
      mission.focus(id);
      // Lần nghe đầu chưa xong thì không tính lượt
      if (enemy.armed && !mission.askReplay(id)) {
        toast.error(t("Đã hết lượt nghe lại mục tiêu này."), { id: "listen-replay" });
        return;
      }
      voiceRef.current?.now(announce(enemy));
    },
    pauseVoice: () => voiceRef.current?.pause(),
    resumeVoice: () => voiceRef.current?.resume(),
    /** Mở bộ bài đã thu (F2). Trả về false khi chưa có lá nào. */
    inspect() {
      if (mission.state.phase !== "playing" || !mission.state.collected.length) return false;
      voiceRef.current?.pause();
      speaking.current = null;
      rendererRef.current?.lower(true);
      playListenSound("fan");
      setShowcase({ entries: [...mission.state.collected], inspect: true });
      return true;
    },
    closeShowcase() {
      if (!showcase) return;
      setShowcase(null);
      rendererRef.current?.lower(false);
      if (showcase.inspect) {
        voiceRef.current?.resume();
        return;
      }
      mission.resume();
      // Địch chưa được nghe lần đầu thì đọc lại
      for (const enemy of mission.state.enemies) if (!enemy.armed) voiceRef.current?.push(announce(enemy));
    },
    strafe: (direction) => rendererRef.current?.strafe(direction),
    jump() {
      if (rendererRef.current?.jump()) playListenSound("jump");
    },
    aim: (on) => rendererRef.current?.aim(on),
    point: (x) => rendererRef.current?.point(x),
    hitTest: (x, y) => rendererRef.current?.hitTest(x, y) ?? null,
  };

  return { mission, hud, banner, reveal, showcase, actions, publish };
}
