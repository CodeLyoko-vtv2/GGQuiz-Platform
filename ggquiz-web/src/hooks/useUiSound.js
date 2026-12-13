import { useCallback, useSyncExternalStore } from "react";
import toast from "react-hot-toast";
import { isUiSoundOn, playUiSound, setUiSoundOn, subscribeUiSound } from "../utils/uiSound";
import { t } from "../i18n";

/** { soundOn, toggleSound }: công tắc âm thanh giao diện. */
export default function useUiSound() {
  const soundOn = useSyncExternalStore(subscribeUiSound, isUiSoundOn);

  const toggleSound = useCallback(() => {
    const next = !isUiSoundOn();
    if (!setUiSoundOn(next)) toast.error(t("Trình duyệt không cho lưu nên lựa chọn âm thanh sẽ mất khi tải lại trang."));
    if (next) playUiSound("click");
  }, []);

  return { soundOn, toggleSound };
}
