import { Palette } from "../icons";
import ThemeToggle from "./ThemeToggle";
import SoundMenu from "../layout/SoundMenu";
import useUiStyle from "../../hooks/useUiStyle";
import { UI_STYLES, nextUiStyle, uiStyleLabel, uiStylePosition } from "../../domain/uiStyle";
import { t } from "../../i18n";

/**
 * Cụm 3 nút nhanh dùng chung cho thanh đầu trang ứng dụng, Landing và các trang công khai:
 * Âm thanh (hiệu ứng, giọng Siêu thú, nhạc nền) → Sáng / Tối → Phong cách (xoay vòng 1 → … → N → 1).
 * `compact`: ẩn trên điện thoại (thanh đầu trang của ứng dụng đã có các lựa chọn này trong menu ảnh đại diện).
 */
function QuickControls({ compact = false, className = "" }) {
  const { uiStyle, cycleUiStyle } = useUiStyle();
  const next = nextUiStyle(uiStyle);
  const label = t("Phong cách {name} ({position}/{total}). Bấm để chuyển sang {next}", {
    name: uiStyleLabel(uiStyle),
    position: uiStylePosition(uiStyle),
    total: UI_STYLES.length,
    next: uiStyleLabel(next),
  });
  // Ẩn bằng thẻ bọc: .gg-topbtn / .gg-daynight không thuộc layer nên thắng max-sm:hidden
  const hideOnPhone = compact ? "max-sm:hidden" : "";

  return (
    <div className={`flex items-center gap-1.5 sm:gap-2 ${className}`} data-tour="appearance">
      <SoundMenu className={hideOnPhone} />
      <span className={`flex items-center gap-1.5 sm:gap-2 ${hideOnPhone}`}>
        <ThemeToggle />
        <button type="button" data-sfx="hover" onClick={cycleUiStyle} title={label} aria-label={label} className="gg-topbtn">
          <Palette className="h-5 w-5" />
        </button>
      </span>
    </div>
  );
}

export default QuickControls;
