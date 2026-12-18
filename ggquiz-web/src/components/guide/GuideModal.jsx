import { Compass } from "../icons";
import SupportDialog from "../support/SupportDialog";
import GuideBook from "./GuideBook";
import { startTour } from "../tour/tourStore";
import { useUserSettings } from "../../context/UserSettingsContext";
import { t } from "../../i18n";

/** Hộp thoại "Hướng dẫn sử dụng" (nút la bàn trên thanh đầu trang, Trung tâm trợ giúp). */
function GuideDialog({ onClose }) {
  return (
    <SupportDialog
      eyebrow="GGQuiz"
      title={t("Hướng dẫn sử dụng")}
      onClose={onClose}
      wide
      actions={
        <button
          type="button"
          className="gg-btn hidden px-3 py-1.5 text-xs sm:inline-flex"
          onClick={() => {
            onClose();
            startTour("global");
          }}
        >
          <Compass className="h-4 w-4" />
          {t("Đi một vòng giới thiệu")}
        </button>
      }
    >
      <GuideBook />
    </SupportDialog>
  );
}

function GuideModal() {
  const { modal, closeModal } = useUserSettings();
  return modal === "guide" ? <GuideDialog onClose={closeModal} /> : null;
}

export default GuideModal;
