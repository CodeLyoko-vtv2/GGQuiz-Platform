// Siêu thú hộ mệnh đứng trên cổ thư ở góc dưới bên phải và trò chuyện ngay tại chỗ: bong bóng Manga, ô nhập nhanh
// với micro, nút bật / tắt giọng nói, thanh năng lượng; hết năng lượng thì ngủ (Zzz) và nói mớ.
// Khung trò chuyện đầy đủ (AiAssistantShell) vẫn mở được bằng nút "Mở rộng".
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { Maximize2, Mic, MicOff, Send, Volume2, VolumeX, X } from "lucide-react";
import { isTokenValid } from "../../../api/client";
import { useCompanions } from "../../../context/CompanionContext";
import { useUserSettings } from "../../../context/UserSettingsContext";
import { bubbleText, kindForText } from "../../../domain/companionDialogue";
import { companionArt, SPECIES } from "../../../domain/companions";
import { equippedOf } from "../../../domain/cosmetics";
import useSpeechInput from "../../../hooks/useSpeechInput";
import { isCompanionVoiceOn, setCompanionVoiceOn, stopCompanionVoice, subscribeCompanionVoice } from "../../../utils/companionVoice";
import { playFx } from "../../../utils/fxSounds";
import { voiceErrorMessage } from "../../../utils/voiceErrors";
import { t } from "../../../i18n";
import { findVoiceLanguage, savedVoiceLang } from "../../ai/voiceLanguages";
import CompanionArt from "../CompanionArt";
import Tome from "../Tome";
import MangaBubble from "./MangaBubble";
import useCompanionPresence from "./useCompanionPresence";
import useQuickChat from "./useQuickChat";

const MAX_INPUT = 500;

function EnergyPips({ energy, unlimited }) {
  if (unlimited) {
    return (
      <span className="gg-dock__energy" data-full title={t("Cường hóa: không giới hạn năng lượng")}>
        <span className="gg-dock__energy-fill" style={{ width: "100%" }} />
        <b>∞</b>
      </span>
    );
  }
  if (!energy) return null;
  const ratio = energy.max ? Math.max(0, Math.min(1, energy.current / energy.max)) : 0;
  const minutes = Math.ceil((energy.nextInMs || 0) / 60000);
  const title =
    energy.current >= energy.max
      ? t("Năng lượng đầy: {current}/{max}", { current: Math.floor(energy.current), max: energy.max })
      : t("Năng lượng {current}/{max} · hồi 1 điểm sau khoảng {minutes} phút", {
          current: Math.floor(energy.current),
          max: energy.max,
          minutes,
        });
  return (
    <span className="gg-dock__energy" data-low={ratio < 0.2 || undefined} title={title} aria-label={title}>
      <span className="gg-dock__energy-fill" style={{ width: `${Math.round(ratio * 100)}%` }} />
      <b>{Math.floor(energy.current)}</b>
    </span>
  );
}

/**
 * `hidden`: khung trò chuyện đầy đủ đang mở. `talkOpen` / `onTalkOpen`: ô nhập nhanh (MainLayout giữ trạng thái
 * để nút "Trò chuyện" trong bảng Siêu thú mở được nó). `onExpand`: mở khung đầy đủ.
 */
export default function CompanionDock({ hidden, talkOpen, onTalkOpen, onExpand }) {
  const { active, reload } = useCompanions();
  const { user } = useUserSettings();
  const navigate = useNavigate();
  const loggedIn = isTokenValid();
  const accessory = equippedOf(user).accessory;
  const art = active ? companionArt(active) : "bat";
  const name = active?.name || SPECIES["huyet-doi"].name;
  const talking = useRef(false);
  const inputRef = useRef(null);
  const draftRef = useRef("");
  const [draft, setDraft] = useState("");
  const [micError, setMicError] = useState("");
  const voiceOn = useSyncExternalStore(subscribeCompanionVoice, isCompanionVoiceOn, () => false);
  const chat = useQuickChat();
  const presence = useCompanionPresence({
    companion: loggedIn ? active : null,
    enabled: loggedIn && !hidden,
    talking,
    onReloadCompanions: reload,
  });
  const { bubble, say, dismiss, sleeping } = presence;

  useEffect(() => {
    talking.current = talkOpen || chat.sending;
  });

  const updateDraft = (value) => {
    const next = value.slice(0, MAX_INPUT);
    draftRef.current = next;
    setDraft(next);
  };

  const ask = useCallback(
    async (text, spoken = false) => {
      if (!text.trim()) return;
      updateDraft("");
      say({ kind: "think", text: t("Để mình nghĩ chút..."), sticky: true, speak: false });
      const result = await chat.send(text, { spoken });
      if (!result) return;
      if (result.error) {
        if (result.code === "COMPANION_SLEEP") {
          say({ kind: "dream", text: result.error, sticky: true, speak: false });
          reload();
        } else {
          say({ kind: result.code === "COMPANION_QUOTA" ? "spooky" : "basic", text: result.error, sticky: true, speak: false });
        }
        return;
      }
      const shown = bubbleText(result.reply, 260);
      say({
        kind: kindForText(result.reply),
        text: shown.text,
        more: shown.more,
        sticky: true,
      });
      // Năng lượng vừa giảm một điểm
      reload();
    },
    // `say`, `chat.send` và `reload` ổn định
    [say, chat.send, reload] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const speech = useSpeechInput({
    onTranscript: (text) => {
      setMicError("");
      updateDraft(text);
    },
    onError: (code) => setMicError(voiceErrorMessage(code)),
    // Nói xong là gửi luôn, như nói chuyện thật
    onEnd: ({ heard }) => {
      if (heard && draftRef.current.trim()) ask(draftRef.current, true);
    },
  });

  useEffect(() => {
    if (talkOpen) inputRef.current?.focus({ preventScroll: true });
    else speech.cancel();
  }, [talkOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (hidden) {
      speech.cancel();
      stopCompanionVoice();
    }
  }, [hidden]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleTalk = () => {
    if (!loggedIn) {
      onExpand();
      return;
    }
    playFx(art === "bat" ? "wings" : "clockup");
    onTalkOpen(!talkOpen);
  };

  const toggleMic = () => {
    if (speech.listening) {
      speech.stop();
      return;
    }
    setMicError("");
    speech.start(draftRef.current, findVoiceLanguage(savedVoiceLang()).locale);
  };

  const toggleVoice = () => {
    const next = !voiceOn;
    setCompanionVoiceOn(next);
    if (!next) stopCompanionVoice();
  };

  const runAction = (action) => {
    dismiss();
    if (!action) return;
    if (action.type === "path" && action.target) navigate(action.target);
    if (action.type === "hatch") window.dispatchEvent(new CustomEvent("ggquiz:open-companions", { detail: { tab: "hatch" } }));
  };

  const submit = (event) => {
    event.preventDefault();
    speech.cancel();
    ask(draftRef.current);
  };

  const close = () => {
    speech.cancel();
    onTalkOpen(false);
  };

  const label = sleeping
    ? t("{name} đang ngủ để hồi năng lượng", { name })
    : talkOpen
      ? t("Thu gọn trò chuyện với {name}", { name })
      : t("Trò chuyện với {name}", { name });

  return (
    <div className="gg-dock" data-hidden={hidden || undefined} data-sleeping={sleeping || undefined} data-talking={talkOpen || undefined}>
      {bubble ? (
        <div className="gg-dock__bubble" role="status" aria-live="polite">
          <MangaBubble key={bubble.id} kind={bubble.kind} seed={bubble.seed}>
            <p className="gg-manga__text">{bubble.text}</p>
            {bubble.action || bubble.more ? (
              <div className="gg-manga__actions">
                {bubble.action ? (
                  <button type="button" className="gg-manga__action" onClick={() => runAction(bubble.action)}>
                    {bubble.action.type === "hatch" ? t("Vào Ấp Trứng") : t("Đi ngay")}
                  </button>
                ) : null}
                {bubble.more ? (
                  <button
                    type="button"
                    className="gg-manga__action"
                    onClick={() => {
                      dismiss();
                      onExpand();
                    }}
                  >
                    {t("Xem đầy đủ")}
                  </button>
                ) : null}
              </div>
            ) : null}
          </MangaBubble>
          <button type="button" className="gg-dock__dismiss" onClick={dismiss} aria-label={t("Ẩn bong bóng")}>
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : null}

      {talkOpen ? (
        <form className="gg-dock__talk gg-card" onSubmit={submit}>
          <div className="gg-dock__talk-row">
            <input
              ref={inputRef}
              value={draft}
              onChange={(event) => {
                if (speech.listening) speech.cancel();
                updateDraft(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") close();
              }}
              maxLength={MAX_INPUT}
              placeholder={speech.listening ? t("Đang nghe...") : t("Hỏi {name} điều gì đó...", { name })}
              aria-label={t("Nói với {name}", { name })}
              disabled={chat.sending}
            />
            <button
              type="button"
              className="gg-tool h-9 w-9 shrink-0"
              aria-pressed={speech.listening}
              onClick={toggleMic}
              disabled={chat.sending}
              title={speech.listening ? t("Dừng nghe") : t("Nói bằng giọng")}
              aria-label={speech.listening ? t("Dừng nghe") : t("Nói bằng giọng")}
            >
              {speech.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              type="submit"
              className="gg-btn-primary h-9 w-9 shrink-0 justify-center p-0"
              disabled={chat.sending || !draft.trim()}
              title={t("Gửi")}
              aria-label={t("Gửi")}
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          {micError ? <p className="gg-dock__error">{micError}</p> : null}
          <div className="gg-dock__talk-foot">
            <button type="button" className="gg-dock__link" onClick={onExpand}>
              <Maximize2 className="h-3.5 w-3.5" />
              {t("Mở khung trò chuyện đầy đủ")}
            </button>
            <button type="button" className="gg-dock__link" onClick={close}>
              {t("Thu gọn")}
            </button>
          </div>
        </form>
      ) : null}

      <div className="gg-dock__stand">
        {loggedIn ? (
          <div className="gg-dock__tools">
            <button
              type="button"
              className="gg-dock__chip"
              aria-pressed={voiceOn}
              onClick={toggleVoice}
              title={voiceOn ? t("Tắt giọng nói của Siêu thú") : t("Bật giọng nói của Siêu thú")}
              aria-label={voiceOn ? t("Tắt giọng nói của Siêu thú") : t("Bật giọng nói của Siêu thú")}
            >
              {voiceOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
            <EnergyPips energy={active?.energy} unlimited={active?.unlimited} />
          </div>
        ) : null}
        <button
          type="button"
          data-sfx="hover"
          data-art={art}
          onClick={toggleTalk}
          aria-label={label}
          aria-expanded={talkOpen}
          title={label}
          className="gg-launcher gg-launcher--docked"
        >
          <span className="gg-launcher__pet">
            <CompanionArt art={art} companion={active} accessory={accessory} state="idle" />
          </span>
          {sleeping ? (
            <span className="gg-dock__zzz" aria-hidden="true">
              <i>z</i>
              <i>z</i>
              <i>Z</i>
            </span>
          ) : null}
          {art !== "bat" && !sleeping ? (
            <svg className="gg-launcher__arc" viewBox="0 0 34 30" aria-hidden="true">
              <path d="M20 0 14 10l7 3-9 9 5 2-4 6" />
            </svg>
          ) : null}
          <span className="gg-launcher__tome">
            <Tome />
          </span>
        </button>
      </div>
    </div>
  );
}
