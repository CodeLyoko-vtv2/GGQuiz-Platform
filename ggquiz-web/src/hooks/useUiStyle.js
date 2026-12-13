import { useCallback, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { otherUiStyle } from "../domain/uiStyle";
import { readUiStyle, subscribeUiStyle, writeUiStyle } from "../utils/uiStylePrefs";
import { t } from "../i18n";

/** { uiStyle, setUiStyle, toggleUiStyle }: phong cách giao diện (valorant | fantasy). */
export default function useUiStyle() {
  const uiStyle = useSyncExternalStore(subscribeUiStyle, readUiStyle);

  const setUiStyle = useCallback((next) => {
    if (!writeUiStyle(next)) toast.error(t("Trình duyệt không cho lưu nên phong cách giao diện sẽ mất khi tải lại trang."));
  }, []);

  const toggleUiStyle = useCallback(() => setUiStyle(otherUiStyle(readUiStyle())), [setUiStyle]);

  return { uiStyle, setUiStyle, toggleUiStyle };
}
