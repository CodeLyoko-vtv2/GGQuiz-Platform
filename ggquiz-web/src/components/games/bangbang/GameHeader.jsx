import { Volume2, VolumeX, X } from "lucide-react";
import { keepFocus } from "./controls";
import useGameSound from "../useGameSound";
import { t } from "../../../i18n";

/** Thanh trên cùng: tên trò, số liệu trận (`children`), âm thanh, nút riêng (`actions`) và thoát. */
export default function GameHeader({ title = "Chiến Cơ Huyền Thoại", subtitle = t("Bảo vệ Trái Đất"), children, actions, onExit }) {
  const [audible, toggleSound] = useGameSound();
  const soundLabel = audible ? t("Tắt hiệu ứng âm thanh") : t("Bật hiệu ứng âm thanh");

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-gg-border bg-gg-panel px-3 py-2 sm:px-4">
      <div className="mr-auto min-w-0 flex-1 md:flex-none">
        <h2 className="font-display truncate text-lg leading-tight font-bold uppercase">{title}</h2>
        <p className="truncate text-[10px] font-bold tracking-widest text-gg-accent-text uppercase">{subtitle}</p>
      </div>
      {children ? (
        <div className="order-last flex w-full items-center justify-around gap-3 md:order-none md:mr-auto md:w-auto md:gap-8">{children}</div>
      ) : null}
      <div className="flex gap-1.5">
        <button type="button" className="gg-tool h-9 w-9" onMouseDown={keepFocus} onClick={toggleSound} aria-label={soundLabel} title={soundLabel}>
          {audible ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        {actions}
        <button type="button" className="gg-tool h-9 gap-1.5 px-2.5 text-xs font-bold" onClick={onExit} aria-label={t("Thoát (ESC)")} title={t("Thoát (ESC)")}>
          <X className="h-4 w-4" />
          <span className="hidden sm:inline">ESC</span>
        </button>
      </div>
    </header>
  );
}
