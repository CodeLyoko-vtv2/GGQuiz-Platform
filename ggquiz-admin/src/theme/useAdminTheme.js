import { useSyncExternalStore } from "react";
import { getTheme, subscribeTheme } from "./prefs";
import { paletteOf } from "./palettes";

/** { style, mode, palette } của giao diện đang chọn. */
export default function useAdminTheme() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme);
  return { ...theme, palette: paletteOf(theme.style, theme.mode) };
}
