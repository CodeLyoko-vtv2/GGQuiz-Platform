import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Flag } from "lucide-react";
import SupportDialog from "./SupportDialog";
import ReportUserForm from "./ReportUserForm";
import { isTokenValid } from "../../api/client";
import { t } from "../../i18n";

/** "Báo cáo người dùng" trên hồ sơ của người khác. Khách phải đăng nhập rồi quay lại đúng hồ sơ. */
function ReportUserButton({ username }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const onClick = () => {
    if (isTokenValid()) setOpen(true);
    else navigate(`/login?next=${encodeURIComponent(pathname)}`);
  };

  return (
    <>
      <button type="button" onClick={onClick} className="gg-btn px-3 py-1.5 text-sm">
        <Flag className="h-4 w-4" />
        {t("Báo cáo người dùng")}
      </button>
      {open ? (
        <SupportDialog eyebrow="GGQuiz" title={t("Báo cáo người dùng")} onClose={() => setOpen(false)} busy={busy}>
          <ReportUserForm lockedUsername={username} onBusyChange={setBusy} onDone={() => setOpen(false)} />
        </SupportDialog>
      ) : null}
    </>
  );
}

export default ReportUserButton;
