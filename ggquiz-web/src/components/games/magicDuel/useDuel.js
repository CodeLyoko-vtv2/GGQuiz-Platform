// Nối luật chơi (domain/magicDuel) với React: đồng hồ, màn cắt cảnh, nhịp chia bài, tiếng động và thông báo.
// Màn cắt cảnh và thông báo chiến đấu không tự tắt: trận đứng yên cho tới khi người chơi bấm, đọc xong mới đi tiếp.
import { useEffect, useRef, useState } from "react";
import useGameLoop from "../useGameLoop";
import { MONSTER_SOUND, playDuelSound } from "./sounds";
import { MONSTER_TEXT, pieceNames } from "./labels";
import { createDuel } from "../../../domain/magicDuel/engine";
import { DIFFICULTIES, PIECES } from "../../../domain/magicDuel/config";
import { t } from "../../../i18n";

/** Cú bấm hoặc phím vừa gọi ra màn cắt cảnh, thông báo không được tắt luôn chúng (ms). */
const ARM_MS = 450;
/** Đóng thông báo sau một lượt thì chờ thêm chút này (giây) rồi mới chia lượt kế. */
const NOTICE_TAIL = 0.2;

function snapshot(duel) {
  const { state } = duel;
  const card = (item) => item && { ...item, word: duel.wordOf(item) };
  return {
    phase: state.phase,
    lp: state.lp,
    startLp: state.startLp,
    turn: state.turn,
    hand: state.hand.map(card),
    left: duel.left(),
    target: card(state.target),
    played: state.played && { ...card(state.played), auto: state.played.auto },
    revealed: state.revealed,
    elapsed: state.elapsed,
    limit: state.limit,
    blast: state.blast && { ...state.blast },
    combo: state.combo,
    score: state.score,
    pieces: state.pieces,
    supports: [...state.supports],
    locked: [...state.locked],
    slow: state.slow,
    sun: state.sun && { ...state.sun },
    keyword: state.keyword,
    eyeUsed: state.eyeUsed,
    eyeUid: state.eyeUid,
  };
}

export default function useDuel({ config, paused, onFinish }) {
  const [duel] = useState(() => createDuel(config));
  const [view, setView] = useState(() => snapshot(duel));
  const [cut, setCut] = useState(null);
  const [notice, setNotice] = useState(null);
  const [hit, setHit] = useState(0);
  const [wrongUid, setWrongUid] = useState(null);
  const cuts = useRef([]);
  const current = useRef(null);
  const wait = useRef(null);
  const finished = useRef(false);
  const serial = useRef(0);
  // Dòng thông báo do các sự kiện của lần cập nhật này sinh ra, và bảng thông báo đang mở
  const lines = useRef([]);
  const open = useRef(null);
  const shownTenth = useRef(-1);
  const rules = DIFFICULTIES[config.difficulty];

  function banner(text, tone = "info") {
    serial.current += 1;
    lines.current.push({ key: serial.current, text, tone });
  }

  /** `notes`: thông báo ra cùng lúc với màn cắt cảnh thì in luôn trên màn đó, người chơi chỉ phải bấm một lần. */
  function nextCut(notes) {
    const next = cuts.current.shift();
    const upcoming = next ? { ...next, notes } : null;
    current.current = upcoming && { armedAt: performance.now() + ARM_MS };
    setCut(upcoming);
    if (upcoming) playDuelSound(upcoming.kind === "attack" ? "wrong" : MONSTER_SOUND[upcoming.id]);
    if (upcoming?.kind === "attack") playDuelSound(MONSTER_SOUND[upcoming.id], 0.25);
  }

  function addCut(kind, id) {
    serial.current += 1;
    cuts.current.push({ key: serial.current, kind, id });
  }

  const EVENTS = {
    summon: ({ id }) => addCut("summon", id),
    call: ({ id }) => addCut("support", id),
    deal: () => setWrongUid(null),
    correct: () => playDuelSound("correct"),
    counter: () => {
      playDuelSound("counter", 0.12);
      banner(t("CHẶT BÀI PHẢN ĐÒN!"), "gold");
    },
    repel: () => banner(t("Đã đẩy lùi {name}!", { name: MONSTER_TEXT.crystal.name }), "gold"),
    blast: () => {
      playDuelSound("thunder");
      banner(t("{name} khai hỏa!", { name: MONSTER_TEXT.crystal.name }), "danger");
    },
    miss: ({ reason, attacker, uid }) => {
      setWrongUid(uid);
      addCut("attack", attacker);
      banner(reason === "timeout" ? t("Hết giờ đọc!") : t("Sai lá rồi!"), "danger");
    },
    damage: () => {
      playDuelSound("damage");
      setHit((value) => value + 1);
    },
    heal: ({ amount }) => {
      playDuelSound("heal");
      banner(t("Hồi {amount} điểm gốc", { amount }), "good");
    },
    sunwin: () => banner(t("Vượt qua Thử Thách Thái Dương!"), "gold"),
    penalty: () => banner(t("Phạt thêm 1 lá"), "danger"),
    piece: ({ count }) => {
      playDuelSound("piece", 0.2);
      const name = pieceNames()[count - 1];
      banner(
        count < PIECES
          ? t("Đã mở mảnh {name} — Còn thiếu {rest} mảnh để Toàn Thắng!", { name, rest: PIECES - count })
          : t("Đã mở mảnh {name} — Đủ 5/5 mảnh, Toàn Thắng!", { name }),
        "gold"
      );
    },
    support: ({ id }) => {
      playDuelSound("support", 0.3);
      banner(t("{name} sẵn sàng trợ chiến", { name: MONSTER_TEXT[id].name }), "good");
    },
    burn: ({ id }) => banner(t("Đã thiêu lá: {text}", { text: duel.wordOf({ id }).own.text }), "good"),
    unlock: () => banner(t("Phá xiềng!"), "good"),
    locked: () => {
      playDuelSound("wrong");
      banner(t("Lá này đang bị xiềng"), "danger");
    },
    eye: () => playDuelSound("eye"),
    win: ({ reason }) => {
      if (reason === "seal") addCut("seal", "seal");
      else playDuelSound("win", 0.3);
    },
    lose: () => playDuelSound("lose", 0.4),
  };

  /** Việc cần làm tiếp theo trạng thái hiện tại của ván; đồng hồ đứng lại khi tạm dừng, cắt cảnh hoặc có thông báo. */
  function schedule() {
    if (wait.current) return;
    const { phase, target, revealed, won } = duel.state;
    if (phase === "deal") {
      const count = duel.wordOf(target).prompts.length;
      wait.current = {
        left: (count * rules.dealMs) / 1000 + 0.2,
        start: () => Array.from({ length: count }, (_, i) => playDuelSound("slam", (i * rules.dealMs) / 1000)),
        run: () => duel.ready(),
      };
    } else if (phase === "shown") {
      wait.current = { left: revealed ? 2.4 : 1.1, hold: true, run: () => duel.next() };
    } else if ((phase === "won" || phase === "lost") && !finished.current) {
      finished.current = true;
      wait.current = { left: won === "seal" ? 0.4 : 1.6, hold: true, run: () => onFinish(duel.result()) };
    }
  }

  function flush() {
    for (const event of duel.drainEvents()) EVENTS[event.type]?.(event);
    const fresh = lines.current.splice(0);
    if (!current.current && cuts.current.length) nextCut(fresh);
    else if (fresh.length) {
      open.current = { armedAt: performance.now() + ARM_MS };
      setNotice(fresh);
    }
    schedule();
    setView(snapshot(duel));
  }

  const frameRef = useRef(flush);
  useEffect(() => {
    frameRef.current = flush;
  });
  // Lượt đầu đã được chia ngay khi tạo ván
  useEffect(() => {
    frameRef.current();
  }, []);

  useGameLoop((delta) => {
    if (current.current || open.current) return;
    const pending = wait.current;
    if (pending) {
      pending.start?.();
      pending.start = null;
      pending.left -= delta;
      if (pending.left > 0) return;
      wait.current = null;
      pending.run();
      flush();
      return;
    }
    if (duel.state.phase !== "answer") return;
    const before = duel.state.lp;
    duel.update(delta * 1000);
    // Thanh giờ chỉ cần vẽ lại mỗi 0,1 giây
    const tenth = Math.floor(duel.state.elapsed / 100);
    if (tenth !== shownTenth.current || duel.state.phase !== "answer" || duel.state.lp !== before) {
      shownTenth.current = tenth;
      flush();
    }
  }, !paused);

  const act = (run) => {
    if (paused || current.current || open.current) return;
    const before = duel.state.phase;
    run();
    // Đánh bài ngay lúc máy còn đang chia thì bỏ luôn phần chờ chia
    if (before === "deal" && duel.state.phase !== "deal") wait.current = null;
    flush();
  };

  return {
    view,
    cut,
    notice,
    hit,
    wrongUid,
    skipCut: () => {
      if (!paused && current.current && performance.now() >= current.current.armedAt) nextCut();
    },
    skipNotice: () => {
      if (paused || current.current || !open.current || performance.now() < open.current.armedAt) return;
      open.current = null;
      setNotice(null);
      // Thông báo của một lượt vừa xong: đọc rồi thì sang lượt, trừ khi còn phải xem đáp án đúng
      if (wait.current?.hold && !duel.state.revealed) wait.current.left = Math.min(wait.current.left, NOTICE_TAIL);
    },
    /** Đang xem đáp án trên bàn thì người chơi qua lượt ngay, không phải chờ hết giờ. */
    skipHold: () => {
      if (paused || current.current || open.current || !wait.current?.hold) return;
      wait.current.left = 0;
    },
    play: (uid) => act(() => duel.play(uid)),
    useSupport: (index) => act(() => duel.useSupport(index)),
    useEye: () => act(() => duel.useEye()),
  };
}
