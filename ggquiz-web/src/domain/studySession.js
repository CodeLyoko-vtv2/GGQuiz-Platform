/**
 * Một phiên học bộ thẻ (hàm thuần túy, dùng làm reducer).
 * `order` là thứ tự cả bộ trong phiên (có thể đã xáo), `deck` là các thẻ của vòng đang học.
 * `statuses` giữ kết quả phân loại theo từng thẻ; `history` để hoàn tác từng bước.
 */

const cardKey = (card, index) => String(card?.id ?? `index-${index}`);

const startRound = (state, deck = state.order) => ({ ...state, deck, index: 0, done: false, history: [] });

const restart = (state) => ({ ...startRound(state), statuses: {} });

export function createSession(cards) {
  return restart({ cards, order: cards, mode: "browse", shuffled: false });
}

const ACTIONS = {
  restart,

  /** Đổi cách học (`browse` | `classify`) và học lại từ đầu. */
  start: (state, { mode }) => restart({ ...state, mode }),

  /** `order` là bản đã xáo; bỏ trống để về thứ tự gốc. */
  shuffle: (state, { order }) =>
    restart({ ...state, order: order || state.cards, shuffled: Boolean(order) }),

  step: (state, { index }) =>
    index >= 0 && index < state.deck.length ? { ...state, index, done: false } : state,

  finish: (state) => ({ ...state, done: true }),

  backToLast: (state) => ({ ...state, done: false, index: Math.max(0, state.deck.length - 1) }),

  decide: (state, { kind }) => {
    const card = state.deck[state.index];
    if (!card || state.done) return state;
    const key = cardKey(card, state.index);
    const isLast = state.index >= state.deck.length - 1;
    return {
      ...state,
      statuses: { ...state.statuses, [key]: kind },
      history: [...state.history, { index: state.index, key, previous: state.statuses[key] }],
      index: isLast ? state.index : state.index + 1,
      done: isLast,
    };
  },

  undo: (state) => {
    const last = state.history.at(-1);
    if (!last) return state;
    const statuses = { ...state.statuses };
    if (last.previous) statuses[last.key] = last.previous;
    else delete statuses[last.key];
    return { ...state, statuses, history: state.history.slice(0, -1), index: last.index, done: false };
  },

  /** Vòng mới chỉ gồm các thẻ "Đang học"; thẻ đã biết vẫn được tính trong tổng kết. */
  focusLearning: (state) => {
    const deck = state.order.filter((card, index) => state.statuses[cardKey(card, index)] === "learning");
    return deck.length ? startRound(state, deck) : state;
  },
};

export function sessionReducer(state, action) {
  return ACTIONS[action.type]?.(state, action) ?? state;
}

export function sortingCounts({ statuses, order }) {
  const values = Object.values(statuses);
  const known = values.filter((value) => value === "known").length;
  const learning = values.filter((value) => value === "learning").length;
  return { known, learning, remaining: Math.max(0, order.length - known - learning), total: order.length };
}

export function shuffled(items) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
