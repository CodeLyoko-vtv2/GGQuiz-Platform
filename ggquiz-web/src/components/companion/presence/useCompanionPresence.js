// Siêu thú "sống" ở góc màn hình: chào, nhắc nhở chủ động, reo mừng khi được thưởng, ngủ và nói mớ khi hết năng
// lượng. Luật chọn câu và sắc thái ở domain/companionDialogue.js; hook này chỉ lo thời điểm, dữ liệu và giọng nói.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import api, { isTokenValid } from "../../../api/client";
import {
  DREAM_EVERY_MS,
  DREAMS,
  dreamAt,
  greetingFor,
  kindForEvent,
  pickReminder,
} from "../../../domain/companionDialogue";
import useEconomy from "../../../hooks/useEconomy";
import { loadPlannerState } from "../../../utils/plannerStore";
import { expandEvents } from "../../../utils/plannerRecurrence";
import { speakAsCompanion } from "../../../utils/companionVoice";
import { t } from "../../../i18n";

const SHOWN_KEY = "gg_companion_reminders";
const GREETED_KEY = "gg_companion_greeted";
const FIRST_REMINDER_MS = 12000;
const REMINDER_EVERY_MS = 6 * 60000;
// Bong bóng tự ẩn sau chừng này, trừ câu trả lời trong lúc đang trò chuyện
const BUBBLE_MS = { short: 9000, long: 16000 };

function readShown() {
  try {
    return JSON.parse(localStorage.getItem(SHOWN_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
function markShown(key) {
  try {
    localStorage.setItem(SHOWN_KEY, JSON.stringify({ ...readShown(), [key]: Date.now() }));
  } catch {
    // Lần sau có thể nhắc lại sớm hơn
  }
}

/** Lịch ôn hôm nay trên Đồng hồ thời không còn chưa đánh dấu xong, kèm đường dẫn trong GGQuiz nếu có. */
function dueToday(now = new Date()) {
  try {
    const { events = [] } = loadPlannerState();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 86400000 - 1);
    return expandEvents(events, start, end)
      .filter((event) => !event.done && !event.completed && new Date(event.end || event.start) >= now)
      .map((event) => {
        let href = "";
        try {
          const url = new URL(event.attachment?.url || "", window.location.origin);
          if (url.origin === window.location.origin) href = url.pathname;
        } catch {
          // Không có đường dẫn
        }
        return { title: event.title, href };
      });
  } catch {
    return [];
  }
}

/**
 * `companion`: Siêu thú chủ chiến (bản tổng quan), `enabled`: đang hiện trên trang.
 * Trả về { bubble, say, dismiss, sleeping }.
 */
export default function useCompanionPresence({ companion, enabled, talking, onReloadCompanions }) {
  const { data: economy } = useEconomy(enabled && isTokenValid());
  const [bubble, setBubble] = useState(null);
  const timerRef = useRef(0);
  const companionRef = useRef(companion);
  // Giấc mơ đang kể (bắt đầu ngẫu nhiên ở lần ngủ đầu)
  const dreamRef = useRef(-1);
  const backpackRef = useRef(null);
  useLayoutEffect(() => {
    companionRef.current = companion;
  });
  const nextDream = () => {
    dreamRef.current = dreamRef.current < 0 ? Math.floor(Math.random() * DREAMS.length) : dreamRef.current + 1;
    return dreamAt(dreamRef.current);
  };

  const energy = companion?.energy;
  const sleeping = Boolean(companion && !companion.unlimited && energy && energy.current < 1);

  const dismiss = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setBubble(null);
  }, []);

  /** Hiện một bong bóng: { kind, text (đã dịch), action, sticky, speak, more }. */
  const say = useCallback((next) => {
    window.clearTimeout(timerRef.current);
    const item = { id: Date.now(), seed: Math.floor(Math.random() * 1000) + 1, ...next };
    setBubble(item);
    if (!item.sticky) {
      timerRef.current = window.setTimeout(
        () => setBubble((current) => (current?.id === item.id ? null : current)),
        item.text.length > 90 ? BUBBLE_MS.long : BUBBLE_MS.short
      );
    }
    if (item.speak !== false) speakAsCompanion(item.text, companionRef.current);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Lời chào mỗi phiên làm việc
  useEffect(() => {
    if (!enabled || !companion) return undefined;
    let greeted = false;
    try {
      greeted = sessionStorage.getItem(GREETED_KEY) === "1";
    } catch {
      greeted = false;
    }
    if (greeted) return undefined;
    const timer = window.setTimeout(() => {
      const greeting = greetingFor(new Date().getHours());
      say({ kind: sleeping ? "dream" : greeting.kind, text: sleeping ? t(nextDream().text) : t(greeting.key) });
      try {
        sessionStorage.setItem(GREETED_KEY, "1");
      } catch {
        // Chào lại ở lần tải sau
      }
    }, 3500);
    return () => window.clearTimeout(timer);
    // Chỉ chào khi Siêu thú đã tải xong lần đầu
  }, [enabled, Boolean(companion)]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hành trang dang dở gần đây nhất (một lần mỗi lượt tải)
  useEffect(() => {
    if (!enabled || !isTokenValid()) return;
    api
      .get("/folders/recent", { skipAuthHandler: true })
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : data?.folders || [];
        const open = list.find((item) => item.itemCount > 0 && item.completedCount < item.itemCount);
        backpackRef.current = open ? { id: open.id, name: open.name, left: open.itemCount - open.completedCount } : null;
      })
      .catch(() => {
        backpackRef.current = null;
      });
  }, [enabled]);

  // Nhắc nhở chủ động
  useEffect(() => {
    if (!enabled || !economy || sleeping) return undefined;
    const remind = () => {
      if (document.hidden || talking.current) return;
      const incubations = economy.hatchery?.incubations || [];
      const reminder = pickReminder(
        {
          checkedInToday: Boolean(economy.checkIn?.checkedToday),
          streak: economy.checkIn?.streak || 0,
          hour: new Date().getHours(),
          chests: economy.chests?.length || 0,
          eggsReady: incubations.filter((item) => item.status === "ready").length,
          eggsToCare: incubations.filter((item) => item.status === "incubating" && !item.caredToday).length,
          dueToday: dueToday(),
          backpack: backpackRef.current,
        },
        readShown()
      );
      if (!reminder) return;
      markShown(reminder.key);
      say({ kind: reminder.kind, text: t(reminder.text, reminder.params), action: reminder.action });
    };
    const first = window.setTimeout(remind, FIRST_REMINDER_MS);
    const every = window.setInterval(remind, REMINDER_EVERY_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
    };
  }, [enabled, economy, sleeping, say, talking]);

  // Ngủ: nói mớ định kỳ; tới giờ hồi đủ 1 điểm năng lượng thì tải lại để tỉnh dậy
  useEffect(() => {
    if (!enabled || !sleeping) return undefined;
    const dream = () => {
      if (document.hidden || talking.current) return;
      const line = nextDream();
      say({ kind: line.kind, text: t(line.text) });
    };
    const first = window.setTimeout(dream, 4000);
    const every = window.setInterval(dream, DREAM_EVERY_MS);
    const wake = window.setTimeout(onReloadCompanions, Math.max(5000, (energy?.nextInMs || 60000) + 800));
    return () => {
      window.clearTimeout(first);
      window.clearInterval(every);
      window.clearTimeout(wake);
    };
  }, [enabled, sleeping, energy?.nextInMs, say, talking, onReloadCompanions]);

  // Reo mừng khi được thưởng (ggquiz:reward do api/client.js phát)
  useEffect(() => {
    if (!enabled) return undefined;
    const onReward = (event) => {
      const reward = event.detail || {};
      if (!reward.xp && !reward.coin) return;
      const kind = kindForEvent({ type: "reward", xp: reward.xp, resonance: reward.resonance });
      const text = reward.resonance
        ? t("CỘNG HƯỞNG GATTAI! +{xp} XP, +{coin} GGCoin! Quá đỉnh!", { xp: reward.xp || 0, coin: reward.coin || 0 })
        : kind === "roar"
          ? t("TUYỆT VỜI!! +{xp} XP, +{coin} GGCoin!!", { xp: reward.xp || 0, coin: reward.coin || 0 })
          : t("Giỏi lắm! +{xp} XP, +{coin} GGCoin!", { xp: reward.xp || 0, coin: reward.coin || 0 });
      say({ kind, text });
    };
    window.addEventListener("ggquiz:reward", onReward);
    return () => window.removeEventListener("ggquiz:reward", onReward);
  }, [enabled, say]);

  return { bubble, say, dismiss, sleeping };
}
