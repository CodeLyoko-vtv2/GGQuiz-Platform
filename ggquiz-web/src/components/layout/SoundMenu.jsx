import { useRef, useState, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "../icons";
import SoundControls from "./SoundControls";
import useClickOutside from "../../hooks/useClickOutside";
import { soundSettings, subscribeSound } from "../../utils/soundSettings";
import { t } from "../../i18n";

/** Nút "Cài đặt âm thanh" trên thanh đầu trang và hộp thả xuống của nó. */
function SoundMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { sfxOn, sfxVolume, bgmOn, bgmVolume } = useSyncExternalStore(subscribeSound, soundSettings);
  const silent = !(sfxOn && sfxVolume) && !(bgmOn && bgmVolume);
  useClickOutside(ref, () => setOpen(false), { enabled: open });
  const label = t("Cài đặt âm thanh");

  return (
    // Điện thoại: hai thanh chỉnh nằm trong menu ảnh đại diện
    <div className="relative max-sm:hidden" ref={ref}>
      <button
        type="button"
        data-sfx="hover"
        onClick={() => setOpen((value) => !value)}
        title={label}
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        className="rounded-lg flex h-10 w-10 items-center justify-center border border-gg-accent/30 text-gg-text transition hover:border-gg-accent"
      >
        {silent ? <VolumeX className="h-5 w-5 text-gg-muted" /> : <Volume2 className="h-5 w-5" />}
      </button>
      {open ? (
        <div className="gg-menu absolute right-0 z-50 mt-2 w-72 p-4">
          <p className="mb-3 font-display text-sm font-bold tracking-wide text-gg-text uppercase">{label}</p>
          <SoundControls />
        </div>
      ) : null}
    </div>
  );
}

export default SoundMenu;
