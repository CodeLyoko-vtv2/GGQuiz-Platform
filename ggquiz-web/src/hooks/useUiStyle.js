import { useCallback, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { UI_STYLES, nextUiStyle, uiStyleLabel, uiStylePosition } from "../domain/uiStyle";
import { readUiStyle, subscribeUiStyle, writeUiStyle } from "../utils/uiStylePrefs";
import { t } from "../i18n";

/**
 * { uiStyle, setUiStyle, cycleUiStyle }: phong cách giao diện (danh sách ở shared/uiStyles.js).
 * `cycleUiStyle` chuyển sang phong cách kế tiếp theo vòng 1 → … → N → 1 và báo tên phong cách vừa bật.
 */
export default function useUiStyle() {
  const uiStyle = useSyncExternalStore(subscribeUiStyle, readUiStyle);

  const setUiStyle = useCallback((next) => {
    if (!writeUiStyle(next)) toast.error(t("Trình duyệt không cho lưu nên phong cách giao diện sẽ mất khi tải lại trang."));
  }, []);

  const cycleUiStyle = useCallback(() => {
    const next = nextUiStyle(readUiStyle());
    setUiStyle(next);
    toast(
      t("Phong cách {name} ({position}/{total})", {
        name: uiStyleLabel(next),
        position: uiStylePosition(next),
        total: UI_STYLES.length,
      }),
      { id: "gg-ui-style", icon: "🎨", duration: 1800 }
    );
  }, [setUiStyle]);

  return { uiStyle, setUiStyle, cycleUiStyle };
}
