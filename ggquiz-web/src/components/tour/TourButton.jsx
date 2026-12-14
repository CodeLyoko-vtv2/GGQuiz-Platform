import { CircleHelp } from "../icons";
import { startTour } from "./tourStore";
import { t } from "../../i18n";

/** Nút "Hướng dẫn" ở góc trên bên phải trang chức năng: mở lại bộ hướng dẫn của trang đó. */
function TourButton({ id, className = "" }) {
  return (
    <button type="button" data-sfx="hover" onClick={() => startTour(id)} className={`gg-btn px-4 py-3 text-sm ${className}`}>
      <CircleHelp className="h-5 w-5 shrink-0" />
      {t("Hướng dẫn")}
    </button>
  );
}

export default TourButton;
