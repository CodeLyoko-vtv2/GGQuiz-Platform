// Điều khiển một cuộc hội thoại với Siêu thú: chọn tình huống, gọi máy chủ, nghe người học nói,
// đọc lời Siêu thú và tổng kết. Giao diện ở components/roleplay.
import { useCallback, useEffect, useRef, useState } from "react";
import { getApiErrorMessage } from "../api/client";
import * as roleplayApi from "../api/roleplayApi";
import { useCompanions } from "../context/CompanionContext";
import { speechLocale } from "../data/languages";
import { MIC_BLOCKING_ERRORS, NO_SPEECH_LIMIT, SLOW_RATE, STORAGE } from "../domain/roleplay";
import { t } from "../i18n";
import { soundSettings } from "../utils/soundSettings";
import { voiceErrorMessage } from "../utils/voiceErrors";
import useSpeechInput from "./useSpeechInput";
import useSpeechOutput from "./useSpeechOutput";

const hasRecognition = () => Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

const stored = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const store = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Không lưu được thì chỉ nhớ trong lúc mở
  }
};

/** Giọng Siêu thú bật sẵn khi âm hiệu ứng đang bật, trừ khi người học đã chọn khác trong phòng này. */
const initialVoice = () => {
  const saved = stored(STORAGE.voice);
  return saved ? saved === "on" : soundSettings().sfxOn;
};

/** Các đoạn cần đọc của một mục trong cuộc hội thoại. */
export function speechParts(turn, session) {
  if (turn.role === "aside") {
    return [
      { text: turn.answer, lang: session.explainLanguage },
      { text: turn.backToRole, lang: session.voice.reply },
    ];
  }
  return [
    { text: turn.text, lang: session.voice.reply },
    // Song ngữ: đọc thêm bản tiếng Việt
    ...(session.voice.bilingual ? [{ text: turn.translation, lang: "vi" }] : []),
  ];
}

export default function useVoiceRoleplay({ companionId: requestedId, studySetId }) {
  const { data, setData } = useCompanions();
  const [companionId, setCompanionId] = useState(requestedId || null);
  // Danh mục tải về cho từng cặp Siêu thú + bộ thẻ; đổi cặp thì coi như chưa có cho đến khi tải xong
  const setupKey = `${companionId || ""}:${studySetId || ""}`;
  const [loaded, setLoaded] = useState({ key: "", setup: null, error: "" });
  const setup = loaded.key === setupKey ? loaded.setup : null;
  const setupError = loaded.key === setupKey ? loaded.error : "";
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(null); // start | turn | aside | finish
  const [pending, setPending] = useState(null);
  const [draft, setDraftState] = useState("");
  const [askMode, setAskMode] = useState(false);
  const [keyboard, setKeyboard] = useState(() => !hasRecognition());
  const [notice, setNotice] = useState(() =>
    // Báo một lần cho đến khi người học tự đóng: gọi máy chủ không xóa dòng này
    hasRecognition() ? null : { text: voiceErrorMessage("unsupported"), lasting: true }
  );
  const [voiceOn, setVoiceOn] = useState(initialVoice);
  const [rate, setRate] = useState(null);
  const [micChoice, setMicChoice] = useState("");

  const output = useSpeechOutput();
  const alive = useRef(true);
  const busyRef = useRef(false);
  const draftRef = useRef("");
  const micError = useRef(null);
  const silences = useRef(0);
  const hintUsed = useRef(false);
  // Thời gian phản xạ: từ lúc Siêu thú nói xong đến khi người học bắt đầu nói hoặc gõ
  const readyAt = useRef(0);
  const waited = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const companion =
    data?.companions.find((item) => item.id === (companionId || setup?.companionId)) ||
    data?.companions.find((item) => item.isActive) ||
    null;

  useEffect(() => {
    let cancelled = false;
    roleplayApi
      .getRoleplaySetup({ companionId: companionId || undefined, studySetId: studySetId || undefined })
      .then((next) => !cancelled && setLoaded({ key: setupKey, setup: next, error: "" }))
      .catch((error) => !cancelled && setLoaded({ key: setupKey, setup: null, error: getApiErrorMessage(error) }));
    return () => {
      cancelled = true;
    };
  }, [companionId, studySetId, setupKey]);

  const setDraft = useCallback((value) => {
    draftRef.current = value;
    setDraftState(value);
  }, []);

  const noteInput = () => {
    if (!waited.current && readyAt.current) waited.current = Date.now() - readyAt.current;
  };

  /** Năng lượng còn lại do máy chủ trả về, cập nhật ngay cho mọi nơi đang hiện Siêu thú. */
  const applyQuota = (quota) =>
    setData((previous) =>
      previous && {
        ...previous,
        companions: previous.companions.map((item) =>
          item.id === quota.companionId
            ? { ...item, usage: quota.usage, energy: quota.energy ?? item.energy, limits: quota.limits, unlimited: quota.unlimited }
            : item
        ),
      }
    );

  const rateFor = (current) => rate ?? (current?.ease < 0 ? SLOW_RATE : 1);

  const speakEntry = (current, index, speed = rateFor(current)) =>
    output.speak(`turn-${index}`, speechParts(current.turns[index], current), speed);

  /** Nhận cuộc hội thoại mới nhất từ máy chủ và đọc mục vừa thêm. */
  const receive = (next, quota) => {
    applyQuota(quota);
    setSession(next);
    readyAt.current = 0;
    waited.current = 0;
    const ready = () => {
      readyAt.current = Date.now();
    };
    if (voiceOn) speakEntry(next, next.turns.length - 1).then(ready);
    else ready();
  };

  /** Chạy một yêu cầu gọi AI; chỉ một yêu cầu một lúc. */
  const run = async (kind, request, onError) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(kind);
    setNotice((current) => (current?.lasting ? current : null));
    output.stop();
    try {
      await request();
    } catch (error) {
      if (alive.current) {
        setNotice({ text: getApiErrorMessage(error), code: error.response?.data?.code });
        onError?.();
      }
    } finally {
      busyRef.current = false;
      if (alive.current) {
        setBusy(null);
        setPending(null);
      }
    }
  };

  const start = (choice) =>
    run("start", async () => {
      const response = await roleplayApi.startRoleplay({
        ...choice,
        companionId: companion?.id,
        studySetId: studySetId || undefined,
      });
      if (!alive.current) return;
      receive(response.session, response.quota);
    });

  const send = (raw) => {
    const text = String(raw || "").trim();
    if (!text || !session || busyRef.current) return;
    const aside = askMode;
    setPending({ text, aside });
    setDraft("");
    run(
      aside ? "aside" : "turn",
      async () => {
        const response = aside
          ? await roleplayApi.askRoleplayTutor(session.id, text)
          : await roleplayApi.sendRoleplayTurn(session.id, {
              text,
              hintUsed: hintUsed.current,
              hesitationMs: waited.current,
            });
        if (!alive.current) return;
        if (aside) setAskMode(false);
        else hintUsed.current = false;
        receive(response.session, response.quota);
      },
      // Giữ lại câu vừa nói để gửi lại
      () => {
        setDraft(text);
        setKeyboard(true);
      }
    );
  };

  const micLanguages = session ? (askMode ? [session.explainLanguage] : session.voice.mics) : [];
  const micLanguage = micLanguages.includes(micChoice) ? micChoice : micLanguages[0];

  const input = useSpeechInput({
    onTranscript: (text) => {
      silences.current = 0;
      setDraft(text);
    },
    onError: (code) => {
      micError.current = code;
      if (code === "no-speech") {
        silences.current += 1;
        const suggest = silences.current >= NO_SPEECH_LIMIT;
        setNotice({ text: voiceErrorMessage(code), suggestKeyboard: suggest });
        return;
      }
      if (MIC_BLOCKING_ERRORS.has(code)) setKeyboard(true);
      setNotice({
        text: `${voiceErrorMessage(code)}${MIC_BLOCKING_ERRORS.has(code) ? ` ${t("Đã chuyển sang nhập bằng bàn phím.")}` : ""}`,
      });
    },
    onEnd: ({ heard }) => {
      if (!heard) return;
      // Nhận diện hỏng giữa chừng: giữ chữ đã nghe để người học sửa rồi gửi
      if (micError.current && micError.current !== "no-speech") return;
      send(draftRef.current);
    },
  });

  const toggleMic = () => {
    if (input.listening) {
      input.stop();
      return;
    }
    if (busyRef.current || !micLanguage) return;
    output.stop();
    noteInput();
    micError.current = null;
    setNotice(null);
    setDraft("");
    input.start("", speechLocale(micLanguage));
  };

  const cancelMic = () => {
    input.cancel();
    setDraft("");
  };

  const type = (value) => {
    noteInput();
    setDraft(value);
  };

  const showKeyboard = (value) => {
    input.cancel();
    setNotice(null);
    setKeyboard(value);
  };

  const toggleAsk = () => {
    input.cancel();
    setDraft("");
    setAskMode((value) => !value);
  };

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    store(STORAGE.voice, next ? "on" : "off");
    if (!next) output.stop();
  };

  const speakAt = (index, speed) => {
    input.cancel();
    if (speed) setRate(speed);
    speakEntry(session, index, speed ?? rateFor(session));
  };

  /** Đọc một câu lẻ (câu gợi ý, câu chuẩn). */
  const speakLine = (id, text) => {
    input.cancel();
    output.speak(id, [{ text, lang: session.voice.reply }], rateFor(session));
  };

  const finish = () => {
    input.cancel();
    return run("finish", async () => {
      const response = await roleplayApi.finishRoleplay(session.id);
      if (alive.current) setResult(response);
    });
  };

  const saveDeck = async (itemIds, title) => {
    const response = await roleplayApi.saveRoleplayDeck(session.id, { itemIds, title });
    if (alive.current) setResult((previous) => ({ ...previous, savedSetId: response.studySetId }));
    return response;
  };

  const restart = () => {
    output.stop();
    setSession(null);
    setResult(null);
    setAskMode(false);
    setNotice(null);
    setDraft("");
    setRate(null);
    hintUsed.current = false;
  };

  return {
    companion,
    companions: data?.companions || [],
    chooseCompanion: setCompanionId,
    setup,
    setupError,
    session,
    result,
    busy,
    pending,
    draft,
    type,
    askMode,
    toggleAsk,
    keyboard,
    showKeyboard,
    notice,
    dismissNotice: () => setNotice(null),
    voiceOn,
    toggleVoice,
    rate: rateFor(session),
    playingId: output.playingId,
    listening: input.listening,
    getLevel: input.getLevel,
    micLanguages,
    micLanguage,
    setMicLanguage: setMicChoice,
    toggleMic,
    cancelMic,
    markHint: () => {
      hintUsed.current = true;
    },
    start,
    send,
    speakAt,
    speakLine,
    finish,
    saveDeck,
    restart,
  };
}
