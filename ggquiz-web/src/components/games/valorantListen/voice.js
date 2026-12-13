// Giọng đọc trong trận: lần lượt từng câu để địch không nói đè nhau, đặt trái / phải bằng StereoPanner.
import { unlockAudio } from "../../../utils/gameAudio";
import { speakText, stopSpeaking } from "../../../utils/speech";

/** Đưa thẻ audio qua StereoPanner; chưa mở được Web Audio thì để thẻ phát thẳng. */
const panned = (pan) => (audio) => {
  const ctx = unlockAudio();
  if (!pan || ctx?.state !== "running" || !ctx.createStereoPanner) return undefined;
  const source = ctx.createMediaElementSource(audio);
  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;
  source.connect(panner).connect(ctx.destination);
  return () => {
    source.disconnect();
    panner.disconnect();
  };
};

// Giọng của trình duyệt đôi khi không báo đã đọc xong: quá giờ thì đi tiếp
const patience = (text, rate) => (6000 + [...text].length * 160) / rate;

export function speak(text, { lang, rate = 1, pan = 0 } = {}) {
  let timer = 0;
  const limit = new Promise((resolve) => {
    timer = window.setTimeout(() => resolve(false), patience(text, rate));
  });
  return Promise.race([speakText(text, { lang: lang || "auto", rate, route: panned(pan) }), limit]).finally(() =>
    window.clearTimeout(timer)
  );
}

/**
 * Hàng đợi giọng đọc. Mỗi mục: { id, text, lang, rate, pan, delay (giây chờ trước khi đọc) }.
 * `onStart(id)` khi bắt đầu đọc, `onDone(id, đọc được không)` khi xong; bị ngắt thì không gọi `onDone`.
 */
export function createVoiceQueue({ onStart, onDone }) {
  let queue = [];
  let running = null;
  let token = 0;
  let timer = 0;

  function next() {
    if (running || !queue.length) return;
    const item = queue.shift();
    token += 1;
    const mine = token;
    running = item;
    timer = window.setTimeout(async () => {
      onStart?.(item.id);
      let ok;
      try {
        ok = await speak(item.text, item);
      } catch (error) {
        console.warn("Không đọc được:", error.message);
        ok = false;
      }
      if (mine !== token) return;
      running = null;
      onDone?.(item.id, ok !== false);
      next();
    }, (item.delay || 0) * 1000);
  }

  function halt() {
    token += 1;
    window.clearTimeout(timer);
    const cut = running;
    running = null;
    stopSpeaking();
    return cut;
  }

  return {
    push(item) {
      queue.push(item);
      next();
    },
    /** Đọc ngay; câu đang đọc dở mà chưa nghe xong lần đầu thì đọc lại sau. */
    now(item) {
      const cut = halt();
      queue = queue.filter((other) => other.id !== item.id);
      if (cut && cut.id !== item.id) queue.unshift(cut);
      queue.unshift(item);
      next();
    },
    drop(id) {
      queue = queue.filter((item) => item.id !== id);
      if (running?.id !== id) return;
      halt();
      next();
    },
    /** Tạm dừng (ví dụ khi mở menu): giữ lại câu đang đọc dở để đọc tiếp. */
    pause() {
      const cut = halt();
      if (cut) queue.unshift(cut);
    },
    resume: next,
    clear() {
      queue = [];
      halt();
    },
    get speakingId() {
      return running?.id ?? null;
    },
  };
}
