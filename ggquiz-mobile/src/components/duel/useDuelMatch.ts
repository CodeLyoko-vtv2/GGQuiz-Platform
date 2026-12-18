// Nối luật chơi (ggquiz-web/src/domain/magicDuel/engine.js, dùng nguyên) với React Native.
// Nhẹ cho máy phổ thông: một đồng hồ 100 ms (không vòng lặp 60 fps), thông báo là dòng chữ không chặn tay người chơi,
// và trận tạm dừng khi ứng dụng xuống nền.
import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Haptics from "expo-haptics";
import { createDuel } from "../../../../ggquiz-web/src/domain/magicDuel/engine.js";
import { DIFFICULTIES, PIECES } from "../../../../ggquiz-web/src/domain/magicDuel/config.js";
import type { DuelWord } from "../../domain/duel/words";
import { t } from "../../i18n";
import { MONSTER_NAME, type MonsterId } from "./duelText";

export const TICK_MS = 100;

export type DuelConfig = { words: DuelWord[]; difficulty: "rookie" | "pro" | "king"; lp: number };
export type HandCard = { uid: number; id: number; word: DuelWord };
export type DuelView = {
  phase: "deal" | "answer" | "shown" | "won" | "lost";
  lp: number; startLp: number; turn: number; left: number; score: number; combo: number; pieces: number;
  hand: HandCard[]; target: HandCard | null; revealed: number | null;
  elapsed: number; limit: number; blast: { at: number; done: boolean } | null;
  supports: MonsterId[]; locked: number[]; slow: number; sun: { done: number; total: number } | null;
  god: MonsterId | null; keyword: boolean; eyeUsed: boolean; eyeUid: number | null;
};
export type DuelResult = ReturnType<ReturnType<typeof createDuel>["result"]>;
export type Line = { key: number; text: string; tone: "info" | "good" | "gold" | "danger" };

const buzz = (kind: "light" | "bad") => {
  if (Platform.OS === "web") return;
  if (kind === "light") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
};

type Duel = any;

function snapshot(duel: Duel): DuelView {
  const { state } = duel;
  const card = (item: { uid: number; id: number } | null) => (item ? { ...item, word: duel.wordOf(item) } : null);
  return {
    phase: state.phase, lp: state.lp, startLp: state.startLp, turn: state.turn, left: duel.left(), score: state.score,
    combo: state.combo, pieces: state.pieces, hand: state.hand.map(card), target: card(state.target), revealed: state.revealed,
    elapsed: state.elapsed, limit: state.limit, blast: state.blast && { ...state.blast }, supports: [...state.supports],
    locked: [...state.locked], slow: state.slow, sun: state.sun && { ...state.sun }, god: state.god, keyword: state.keyword,
    eyeUsed: state.eyeUsed, eyeUid: state.eyeUid,
  };
}

export function useDuelMatch(config: DuelConfig, onFinish: (result: DuelResult) => void) {
  const [duel] = useState<Duel>(() => createDuel(config));
  const [view, setView] = useState<DuelView>(() => snapshot(duel));
  const [lines, setLines] = useState<Line[]>([]);
  const [wrongUid, setWrongUid] = useState<number | null>(null);
  const wait = useRef<{ left: number; run: () => void } | null>(null);
  const finished = useRef(false);
  const serial = useRef(0);
  const active = useRef(AppState.currentState === "active");
  const onFinishRef = useRef(onFinish);
  const frame = useRef<() => void>(() => {});
  const rules = DIFFICULTIES[config.difficulty];

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      active.current = next === "active";
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let pending: Line[] = [];
    const say = (text: string, tone: Line["tone"] = "info") => {
      serial.current += 1;
      pending.push({ key: serial.current, text, tone });
    };
    const pieceName = (n: number) => [t("Đầu##seal"), t("Tay Trái"), t("Thân##seal"), t("Tay Phải"), t("Chân##seal")][n - 1];
    const EVENTS: Record<string, (e: Record<string, unknown>) => void> = {
      deal: () => { setWrongUid(null); setLines([]); },
      correct: () => buzz("light"),
      counter: () => say(t("CHẶT BÀI PHẢN ĐÒN!"), "gold"),
      repel: () => say(t("Đã đẩy lùi {name}!", { name: MONSTER_NAME.crystal }), "gold"),
      blast: () => say(t("{name} khai hỏa!", { name: MONSTER_NAME.crystal }), "danger"),
      miss: (e) => { setWrongUid((e.uid as number | null) ?? null); buzz("bad"); say(e.reason === "timeout" ? t("Hết giờ đọc!") : t("Sai lá rồi!"), "danger"); },
      heal: (e) => say(t("Hồi {amount} điểm gốc", { amount: e.amount as number }), "good"),
      sunwin: () => say(t("Vượt qua Thử Thách Thái Dương!"), "gold"),
      penalty: () => say(t("Phạt thêm 1 lá"), "danger"),
      piece: (e) => {
        const count = e.count as number;
        say(count < PIECES ? t("Đã mở mảnh {name} — Còn thiếu {rest} mảnh để Toàn Thắng!", { name: pieceName(count), rest: PIECES - count }) : t("Đã mở mảnh {name} — Đủ 5/5 mảnh, Toàn Thắng!", { name: pieceName(count) }), "gold");
      },
      support: (e) => say(t("{name} sẵn sàng trợ chiến", { name: MONSTER_NAME[e.id as MonsterId] }), "good"),
      burn: (e) => say(t("Đã thiêu lá: {text}", { text: duel.wordOf({ id: e.id }).own.text }), "good"),
      unlock: () => say(t("Phá xiềng!"), "good"),
      locked: () => { buzz("bad"); say(t("Lá này đang bị xiềng"), "danger"); },
    };

    const schedule = () => {
      if (wait.current) return;
      const { phase, target, revealed, won } = duel.state;
      if (phase === "deal") {
        const count = duel.wordOf(target).prompts.length;
        wait.current = { left: (count * rules.dealMs) / 1000 + 0.2, run: () => duel.ready() };
      } else if (phase === "shown") {
        wait.current = { left: revealed ? 2.4 : 1.1, run: () => duel.next() };
      } else if ((phase === "won" || phase === "lost") && !finished.current) {
        finished.current = true;
        wait.current = { left: won === "seal" ? 0.4 : 1.2, run: () => onFinishRef.current(duel.result()) };
      }
    };

    const flush = () => {
      pending = [];
      for (const event of duel.drainEvents()) EVENTS[event.type]?.(event);
      if (pending.length) setLines((old) => [...old, ...pending].slice(-5));
      schedule();
      setView(snapshot(duel));
    };
    frame.current = flush;
    flush();

    let last = Date.now();
    let shownTenth = -1;
    const timer = setInterval(() => {
      const now = Date.now();
      const delta = Math.min(0.3, (now - last) / 1000);
      last = now;
      if (!active.current) return;
      const pendingWait = wait.current;
      if (pendingWait) {
        pendingWait.left -= delta;
        if (pendingWait.left > 0) return;
        wait.current = null;
        pendingWait.run();
        flush();
        return;
      }
      if (duel.state.phase !== "answer") return;
      const lpBefore = duel.state.lp;
      duel.update(delta * 1000);
      const tenth = Math.floor(duel.state.elapsed / 100);
      if (tenth !== shownTenth || duel.state.phase !== "answer" || duel.state.lp !== lpBefore) {
        shownTenth = tenth;
        flush();
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [duel, rules.dealMs]);

  const act = (run: () => void) => {
    const before = duel.state.phase;
    run();
    // Đánh bài ngay lúc máy còn đang chia thì bỏ luôn phần chờ chia
    if (before === "deal" && duel.state.phase !== "deal") wait.current = null;
    frame.current();
  };

  return {
    view,
    lines,
    wrongUid,
    play: (uid: number) => act(() => duel.play(uid)),
    callSupport: (index: number) => act(() => duel.useSupport(index)),
    callEye: () => act(() => duel.useEye()),
    /** Đang xem đáp án trên bàn thì qua lượt ngay. */
    skip: () => {
      if (wait.current && duel.state.phase === "shown") wait.current.left = 0;
    },
  };
}
