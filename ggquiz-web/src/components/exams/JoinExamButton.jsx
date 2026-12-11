import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DoorOpen } from "lucide-react";
import { isTokenValid } from "../../api/client";
import JoinExamModal from "./JoinExamModal";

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
        title="Vào phòng thi"
        aria-label="Vào phòng thi"
        className={`gg-btn pl-1.5 text-sm whitespace-nowrap ${className}`}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-gg-accent text-[#121216]">
          <DoorOpen className="h-[18px] w-[18px]" strokeWidth={2.4} />
        </span>
        <span className={labelClassName}>Vào phòng thi</span>
      </button>
      <JoinExamModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export default JoinExamButton;
