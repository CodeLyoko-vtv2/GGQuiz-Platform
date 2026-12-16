import { ShieldAlert } from "lucide-react";
import { t } from "../../../i18n";
import { proctorUnlockHint } from "./proctorLabels";

/**
 * Lớp phủ khóa cứng đề thi thật khi phát hiện thanh bên AI / công cụ ngoài luồng (hooks/useExamProctorGuard.js).
 * Không có nút đóng: đề chỉ tự mở lại khi thí sinh đã đóng thanh bên và khung hình trở lại hợp lệ.
 */
function ProctorLockOverlay({ lock, violationCount = 0 }) {
  if (!lock) return null;
  return (
    <div className="gg-proctor-lock" role="alertdialog" aria-modal="true" aria-labelledby="gg-proctor-lock-title">
      <div className="gg-dialog gg-proctor-lock__panel">
        <ShieldAlert className="gg-proctor-lock__icon h-14 w-14" aria-hidden="true" />
        <h2 id="gg-proctor-lock-title" className="gg-proctor-lock__title">
          {t("Phát hiện thanh bên AI hoặc công cụ hỗ trợ ngoài luồng đang mở. Vui lòng đóng thanh bên để tiếp tục làm bài!")}
        </h2>
        <div className="gg-proctor-lock__steps">
          <p>{proctorUnlockHint(lock)}</p>
          <p className="mt-2 text-gg-muted">
            {t("Đề thi đang bị khóa và tự mở lại ngay khi khung hình trở lại bình thường. Lần vi phạm này đã được ghi nhận và gửi tới giám thị.")}
          </p>
        </div>
        <p className="gg-proctor-lock__count" role="status">
          {t("Cảnh báo: {count} lần", { count: violationCount })}
        </p>
      </div>
    </div>
  );
}

export default ProctorLockOverlay;
