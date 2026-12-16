import { useRef, useState, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "../icons";
import SoundControls from "./SoundControls";
import { setAllSound } from "../../utils/soundSwitch";
import useClickOutside from "../../hooks/useClickOutside";
import { soundSettings, subscribeSound } from "../../utils/soundSettings";
import { isCompanionVoiceOn, subscribeCompanionVoice } from "../../utils/companionVoice";
import { t } from "../../i18n";

/**
 * Nút "Âm thanh" và hộp thả xuống của nó: một nút tắt / bật tất cả, rồi từng nguồn tiếng
 * (hiệu ứng, giọng Siêu thú, nhạc nền). `className` cho nơi gọi tự ẩn trên điện thoại.
 */
function SoundMenu({ className = "max-sm:hidden" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { sfxOn, sfxVolume, bgmOn, bgmVolume } = useSyncExternalStore(subscribeSound, soundSettings);
  const voiceOn = useSyncExternalStore(subscribeCompanionVoice, isCompanionVoiceOn);
  const silent = !(sfxOn && sfxVolume) && !(bgmOn && bgmVolume);
  const anyOn = sfxOn || bgmOn || voiceOn;
  useClickOutside(ref, () => setOpen(false), { enabled: open });
  const label = t("Cài đặt âm thanh");

  return (
    <div className={`relative ${className}`} ref={ref}>
      <button
        type="button"
        data-sfx="hover"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
        title={label}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        className="gg-topbtn"
      >
        {silent ? <VolumeX className="h-5 w-5 text-gg-muted" /> : <Volume2 className="h-5 w-5" />}
      </button>
      {open ? (
        <div
          className="gg-menu absolute right-0 z-50 mt-2 w-72 p-4"
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="font-display text-sm font-bold tracking-wide text-gg-text uppercase">{label}</p>
            <button
              type="button"
              onClick={() => setAllSound(!anyOn)}
              className="gg-tool px-2.5 py-1 text-xs font-bold"
              aria-pressed={!anyOn}
            >
              {anyOn ? t("Tắt tất cả") : t("Bật tất cả")}
            </button>
          </div>
          <SoundControls />
        </div>
      ) : null}
    </div>
  );
}

export default SoundMenu;
