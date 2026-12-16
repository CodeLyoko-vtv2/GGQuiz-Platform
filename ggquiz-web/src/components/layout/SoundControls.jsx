// Ba nguồn tiếng chỉnh riêng: hiệu ứng (Web Audio), giọng Siêu thú hộ mệnh và nhạc nền.
// Dùng ở thanh đầu trang, Landing và menu ảnh đại diện.
import { useSyncExternalStore } from "react";
import { MessageCircle, Music, Volume2 } from "lucide-react";
import { soundSettings, subscribeSound } from "../../utils/soundSettings";
import { saveSoundSetting as save } from "../../utils/soundSwitch";
import { isCompanionVoiceOn, setCompanionVoiceOn, subscribeCompanionVoice } from "../../utils/companionVoice";
import { playUiSound } from "../../utils/uiSound";
import { t } from "../../i18n";


function Channel({ icon: Icon, label, hint, on, volume, onToggle, onVolume, onRelease }) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0 text-gg-muted" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-gg-text">{label}</span>
          <span className="block text-xs text-gg-muted">{hint}</span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={label}
          onClick={onToggle}
          className={`relative h-5 w-9 shrink-0 rounded-full border transition ${
            on ? "border-gg-accent bg-gg-accent" : "border-gg-border bg-gg-panel"
          }`}
        >
          <span
            className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all ${
              on ? "left-4.5 bg-(--gg-on-accent)" : "left-0.5 bg-gg-muted"
            }`}
          />
        </button>
      </div>
      {volume === undefined ? null : (
      <div className={`mt-1.5 flex items-center gap-2 ${on ? "" : "opacity-50"}`}>
        <input
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(event) => onVolume(Number(event.target.value))}
          onPointerUp={onRelease}
          onKeyUp={onRelease}
          aria-label={t("Âm lượng: {name}", { name: label })}
          className="h-1.5 min-w-0 flex-1 cursor-pointer accent-(--gg-accent)"
        />
        <span className="w-8 text-right font-mono text-xs text-gg-muted">{volume}</span>
      </div>
      )}
    </div>
  );
}

function SoundControls({ voice = true }) {
  const { sfxOn, sfxVolume, bgmOn, bgmVolume } = useSyncExternalStore(subscribeSound, soundSettings);
  const voiceOn = useSyncExternalStore(subscribeCompanionVoice, isCompanionVoiceOn);
  const preview = () => playUiSound("click");

  return (
    <div className="space-y-4">
      <Channel
        icon={Volume2}
        label={t("Hiệu ứng")}
        hint={t("Tiếng bấm, lật thẻ, trò chơi")}
        on={sfxOn}
        volume={sfxVolume}
        onToggle={() => {
          save("sfxOn", !sfxOn);
          if (!sfxOn) preview();
        }}
        onVolume={(value) => save("sfxVolume", value)}
        onRelease={preview}
      />
      {voice ? (
        <Channel
          icon={MessageCircle}
          label={t("Giọng Siêu thú hộ mệnh")}
          hint={t("Siêu thú đọc to lời thoại (cần bật Hiệu ứng)")}
          on={voiceOn}
          onToggle={() => setCompanionVoiceOn(!voiceOn)}
        />
      ) : null}
      <Channel
        icon={Music}
        label={t("Nhạc nền")}
        hint={t("Sảnh Gunny, phát lặp lại")}
        on={bgmOn}
        volume={bgmVolume}
        onToggle={() => save("bgmOn", !bgmOn)}
        onVolume={(value) => save("bgmVolume", value)}
      />
    </div>
  );
}

export default SoundControls;
