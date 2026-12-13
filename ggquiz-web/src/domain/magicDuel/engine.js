/**
 * Một ván "Đấu Trường Bài Ma Thuật" (không đụng DOM, chạy được trong Node để cân bằng số liệu).
 *
 * Mỗi lượt: các Cửa Máy đánh đề của một từ đang có trên tay người chơi ("deal"), người chơi chọn lá khớp
 * trước khi hết giờ ("answer"), rồi bàn đấu hiện kết quả ("shown") cho tới khi gọi `next()`.
 * `words`: { id, own: { text }, prompts: [{ key, text }] }.
 */
import {
  CRYSTAL_DAMAGE,
  DIFFICULTIES,
  FAST_MS,
  GODS,
  HAND_MAX,
  HAND_SIZE,
  HEAL,
  HEAL_WITH_MAGE,
  MAX_CARDS,
  MAX_TURN_MS,
  PIECE_EVERY,
  PIECES,
  SPELL_CHANCE,
  STORM,
  SUN,
  SUPPORT_EVERY,
  SUPPORT_MAX,
  SUPPORTS,
  TITAN_LOCKS,
} from "./config.js";
import { normalizeAnswer } from "../answerText.js";

export function shuffle(items, random = Math.random) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

const fold = (text) => normalizeAnswer(text) || String(text).trim();

/** Đúng khi là chính từ đó, mặt bài giống hệt, hoặc khớp mọi đề trên bàn (hai từ đồng nghĩa). */
export function matches(word, target) {
  if (word.id === target.id || fold(word.own.text) === fold(target.own.text)) return true;
  return target.prompts.every((prompt) => word.prompts.some((other) => other.key === prompt.key && fold(other.text) === fold(prompt.text)));
}

export function createDuel({ words, difficulty, lp, random = Math.random }) {
  const rules = DIFFICULTIES[difficulty] || DIFFICULTIES.pro;
  const byId = new Map(words.map((word) => [word.id, word]));
  const pick = (list) => list[Math.floor(random() * list.length)];
  let serial = 0;
  let events = [];
  const emit = (event) => events.push(event);

  const deck = shuffle(words, random)
    .slice(0, MAX_CARDS)
    .map((word) => ({ uid: (serial += 1), id: word.id }));
  const godOrder = shuffle(GODS, random);
  const supportOrder = shuffle(SUPPORTS, random);
  let godTurn = 0;
  let supportTurn = 0;
  const played = new Set();
  const review = new Map();

  const state = {
    phase: "deal",
    lp,
    startLp: lp,
    turn: 0,
    hand: deck.slice(0, HAND_SIZE),
    pile: deck.slice(HAND_SIZE),
    target: null, // { uid, id }
    limit: 0,
    elapsed: 0,
    time: 0,
    combo: 0,
    maxCombo: 0,
    streak: 0,
    score: 0,
    pieces: 0,
    supports: [],
    locked: [],
    slow: 0,
    god: null,
    blast: null, // { at, done }: hạn phản đòn Bạch Tinh Long
    sun: null, // { done, total }
    keyword: false,
    mageSeen: false,
    eyeUsed: false,
    eyeUid: null,
    played: null, // lá vừa xuống ô của người chơi { id, auto }
    revealed: null, // lá đúng được lật ra sau khi trả lời sai
    won: null, // "shed" | "seal"
    stats: { correct: 0, wrong: 0, answerMs: 0 },
  };

  const left = () => state.hand.length + state.pile.length;
  const wordOf = (card) => byId.get(card.id);
  const targetWord = () => wordOf(state.target);

  function grantSupport() {
    if (state.supports.length >= SUPPORT_MAX) return false;
    const id = supportOrder[supportTurn % supportOrder.length];
    supportTurn += 1;
    state.supports.push(id);
    emit({ type: "support", id });
    return true;
  }

  function refill() {
    let drawn = 0;
    while (state.hand.length < HAND_SIZE && state.pile.length) {
      state.hand.push(state.pile.shift());
      drawn += 1;
    }
    if (drawn && random() < SPELL_CHANCE) grantSupport();
  }

  function remove(card) {
    state.hand = state.hand.filter((other) => other.uid !== card.uid);
    state.locked = state.locked.filter((uid) => uid !== card.uid);
    played.add(card.id);
  }

  function damage(amount) {
    state.lp = Math.max(0, state.lp - amount);
    emit({ type: "damage", amount });
    if (state.lp > 0) return false;
    state.phase = "lost";
    emit({ type: "lose" });
    return true;
  }

  function heal(amount) {
    state.lp += amount;
    emit({ type: "heal", amount });
  }

  function win(reason) {
    state.phase = "won";
    state.won = reason;
    state.score += Math.round(state.lp / 10);
    emit({ type: "win", reason });
  }

  /** Sau khi một lá rời tay: xét thắng thua rồi chuyển sang hiện kết quả. */
  function settle() {
    state.blast = null;
    if (state.lp <= 0) return;
    if (state.pieces >= PIECES) win("seal");
    else if (!left()) win("shed");
    else state.phase = "shown";
  }

  function readingTime(word) {
    const length = word.prompts.reduce((sum, prompt) => sum + prompt.text.length, 0) + word.own.text.length;
    return Math.min(MAX_TURN_MS, rules.baseMs + length * rules.perCharMs);
  }

  function startTurn() {
    state.turn += 1;
    state.god = null;
    state.blast = null;
    if (!state.sun && state.turn % rules.godEvery === 0) {
      state.god = godOrder[godTurn % godOrder.length];
      godTurn += 1;
    }

    // Đề luôn lấy từ bài đang cầm (và không bị khóa) để lượt nào cũng đánh được
    const open = state.hand.filter((card) => !state.locked.includes(card.uid));
    const fresh = open.filter((card) => card.id !== state.target?.id);
    const chosen = pick(fresh.length ? fresh : open.length ? open : state.hand);
    state.target = { uid: chosen.uid, id: chosen.id };
    state.locked = state.locked.filter((uid) => uid !== chosen.uid);

    if (state.god === "titan") {
      const others = state.hand.filter((card) => card.uid !== chosen.uid && !state.locked.includes(card.uid));
      const locks = shuffle(others, random).slice(0, TITAN_LOCKS);
      if (locks.length) state.locked.push(...locks.map((card) => card.uid));
      else state.god = null;
    }
    if (state.god === "storm") state.slow = STORM.turns;
    if (state.god === "sun") state.sun = { done: 0, total: Math.min(SUN.pairs, left()) };
    if (state.god === "crystal") state.blast = { at: rules.counterMs, done: false };

    const factor = (state.slow > 0 ? STORM.factor : 1) * (state.sun ? SUN.factor : 1);
    // Đang chờ phản đòn thì đề phải còn thời gian đọc sau hạn đó
    state.limit = Math.round(Math.max(readingTime(targetWord()) * factor, state.blast ? state.blast.at + 3000 : 0));
    state.elapsed = 0;
    state.keyword = rules.keyword;
    state.revealed = null;
    state.eyeUid = null;
    state.played = null;
    state.phase = "deal";
    if (state.god) emit({ type: "summon", id: state.god });
    emit({ type: "deal", count: targetWord().prompts.length });
  }

  /** Máy đánh xong, bắt đầu tính giờ đọc. */
  function ready() {
    if (state.phase === "deal") state.phase = "answer";
  }

  function miss(reason, card) {
    const word = targetWord();
    const pending = state.blast && !state.blast.done;
    const amount = pending ? CRYSTAL_DAMAGE : state.sun ? SUN.damage : rules.damage;
    const attacker = state.god || (state.sun ? "sun" : pick(GODS));
    state.stats.wrong += 1;
    state.combo = 0;
    state.streak = 0;
    state.sun = null;
    state.blast = null;
    state.revealed = state.target.uid;
    review.set(word.id, { word, chosen: card ? wordOf(card).own.text : null, reason });
    emit({ type: "miss", reason, attacker, uid: card?.uid ?? null });
    if (damage(amount)) return;

    // Lá phạt: một từ đã đánh quay lại để ôn (chưa đánh từ nào thì chính từ vừa sai)
    const held = new Set([...state.hand, ...state.pile].map((item) => item.id));
    const again = [...played].filter((id) => !held.has(id));
    const penalty = { uid: (serial += 1), id: again.length ? pick(again) : word.id };
    (state.hand.length < HAND_MAX ? state.hand : state.pile).push(penalty);
    emit({ type: "penalty" });
    state.phase = "shown";
  }

  function play(uid) {
    // Đề đã hiện thì đọc nhanh được đánh ngay, không phải chờ máy đánh xong
    ready();
    if (state.phase !== "answer") return "ignored";
    const card = state.hand.find((item) => item.uid === uid);
    if (!card) return "ignored";
    if (state.locked.includes(uid)) {
      emit({ type: "locked" });
      return "locked";
    }
    if (!matches(wordOf(card), targetWord())) {
      miss("wrong", card);
      return "wrong";
    }

    const fast = state.elapsed <= FAST_MS;
    remove(card);
    state.played = { id: card.id, auto: false };
    state.stats.correct += 1;
    state.stats.answerMs += state.elapsed;
    state.combo += 1;
    state.streak += 1;
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    state.score += 100 * Math.min(5, state.combo) + (fast ? 150 : 0);
    emit({ type: "correct" });
    if (fast) emit({ type: "counter" });
    if (state.blast && !state.blast.done) emit({ type: "repel" });
    if (state.locked.length) {
      state.locked = [];
      emit({ type: "unlock" });
    }
    if (state.streak % PIECE_EVERY === 0 && state.pieces < PIECES) {
      state.pieces += 1;
      emit({ type: "piece", count: state.pieces });
    }
    if (fast || state.streak % SUPPORT_EVERY === 0) grantSupport();
    if (state.sun) {
      state.sun.done += 1;
      if (state.sun.done >= state.sun.total) {
        state.sun = null;
        heal(SUN.bonus);
        emit({ type: "sunwin" });
      }
    }
    refill();
    settle();
    return "correct";
  }

  /** Lá tự rời tay nhờ quái thú: không tính vào chuỗi đọc đúng. */
  function discard(card) {
    remove(card);
    state.played = { id: card.id, auto: true };
    refill();
    settle();
  }

  const SKILLS = {
    mage() {
      state.mageSeen = true;
      state.locked = [];
      state.slow = 0;
      state.sun = null;
      state.god = null;
      discard(state.hand.find((card) => card.uid === state.target.uid));
    },
    fairy() {
      heal(HEAL + (state.mageSeen ? HEAL_WITH_MAGE : 0));
      state.keyword = true;
    },
    black() {
      const others = state.hand.filter((card) => card.uid !== state.target.uid);
      const victim = others.length ? pick(others) : state.hand[0];
      emit({ type: "burn", id: victim.id });
      if (!others.length) {
        discard(victim);
        return;
      }
      remove(victim);
      refill();
      if (state.sun) state.sun.total = Math.min(state.sun.total, state.sun.done + left());
    },
  };

  /** Gọi quái thú hỗ trợ đang giữ ở vị trí `index`. */
  function useSupport(index) {
    if (state.phase !== "answer" || !state.supports[index]) return false;
    const [id] = state.supports.splice(index, 1);
    emit({ type: "call", id });
    SKILLS[id]();
    return true;
  }

  /** Cổ Nhãn: mỗi ván một lần, soi đúng lá cần đánh. */
  function useEye() {
    if (state.phase !== "answer" || state.eyeUsed) return false;
    state.eyeUsed = true;
    state.eyeUid = state.target.uid;
    emit({ type: "eye" });
    return true;
  }

  function update(ms) {
    if (state.phase !== "answer") return;
    state.elapsed += ms;
    state.time += ms;
    const { blast } = state;
    if (blast && !blast.done && state.elapsed >= blast.at) {
      blast.done = true;
      emit({ type: "blast" });
      if (damage(CRYSTAL_DAMAGE)) return;
    }
    if (state.elapsed >= state.limit) miss("timeout");
  }

  function next() {
    if (state.phase !== "shown") return;
    if (state.slow > 0) state.slow -= 1;
    startTurn();
  }

  function result() {
    const { correct, wrong, answerMs } = state.stats;
    return {
      won: state.phase === "won",
      reason: state.won || "lp",
      lp: state.lp,
      startLp: state.startLp,
      score: state.score,
      accuracy: correct + wrong ? Math.round((correct / (correct + wrong)) * 100) : null,
      avgMs: correct ? Math.round(answerMs / correct) : null,
      correct,
      turns: state.turn,
      maxCombo: state.maxCombo,
      pieces: state.pieces,
      timeMs: Math.round(state.time),
      review: [...review.values()],
    };
  }

  if (state.hand.length) startTurn();

  return {
    state,
    wordOf,
    left,
    ready,
    play,
    update,
    next,
    useSupport,
    useEye,
    result,
    drainEvents() {
      const drained = events;
      events = [];
      return drained;
    },
  };
}
