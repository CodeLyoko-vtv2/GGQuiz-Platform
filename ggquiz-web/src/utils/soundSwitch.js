// Lưu một lựa chọn âm thanh; báo lỗi khi trình duyệt không cho ghi (lựa chọn sẽ mất khi tải lại).
// Dùng chung cho bảng chỉnh âm thanh và nút "Tắt tất cả" ở thanh đầu trang.
import toast from "react-hot-toast";
import { setSoundSetting } from "./soundSettings";
import { setCompanionVoiceOn } from "./companionVoice";
import { playUiSound } from "./uiSound";
import { t } from "../i18n";

export function saveSoundSetting(name, value) {
  if (!setSoundSetting(name, value)) {
    toast.error(t("Trình duyệt không cho lưu nên lựa chọn âm thanh sẽ mất khi tải lại trang."), { id: "gg-sound" });
  }
}

/** Tắt cả ba nguồn tiếng cùng lúc (hiệu ứng, giọng Siêu thú, nhạc nền), hoặc bật lại cả ba. */
export function setAllSound(on) {
  saveSoundSetting("sfxOn", on);
  saveSoundSetting("bgmOn", on);
  setCompanionVoiceOn(on);
  if (on) playUiSound("click");
}
