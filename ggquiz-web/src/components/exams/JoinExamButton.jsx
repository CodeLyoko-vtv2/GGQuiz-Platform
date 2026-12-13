import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DoorOpen } from "../icons";
import { isTokenValid } from "../../api/client";
import JoinExamModal from "./JoinExamModal";
import { t } from "../../i18n";

/** Nút "Vào phòng thi" bằng mã, dùng ở thanh trên cùng và đầu trang Đề thi. */
function JoinExamButton({ className = "", labelClassName = "" }) {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);

  const handleClick = () => {
    // Thanh trên cùng có cả ở trang công khai: khách đăng nhập xong quay lại đúng trang đang xem
    if (!isTokenValid()) {
      navigate(`/login?next=${encodeURIComponent(pathname + search)}`);
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title={t("Vào phòng thi")}
        aria-label={t("Vào phòng thi")}
        className={`gg-btn gap-2! px-3 text-sm whitespace-nowrap ${className}`}
      >
        <DoorOpen className="h-5 w-5 shrink-0" />
        <span className={labelClassName}>{t("Vào phòng thi")}</span>
      </button>
      <JoinExamModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export default JoinExamButton;
