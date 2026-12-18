// "Kiểm tra trạng thái giao dịch": hỏi thẳng cổng thanh toán về một đơn, để GGCoin vẫn được cộng khi webhook
// đến trễ hay thất lạc. Kết quả đối soát hiện ngay dưới nút; đơn mới được trả cho trang qua `onOrder`.
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { getApiErrorMessage } from "../../api/client";
import { reconcilePaymentOrder } from "../../api/paymentApi";
import { reconcileNotice } from "../../domain/payment";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

const TONE_CLASS = {
  success: "text-(--gg-accent-text)",
  info: "text-gg-muted",
  error: "text-(--gg-danger-text)",
};

function ReconcileButton({ orderCode, onOrder, disabled = false, className = "" }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const check = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await reconcilePaymentOrder(orderCode);
      const next = reconcileNotice(data.check, data.order);
      setNotice({ text: t(next.text), tone: next.tone });
      onOrder?.(data.order);
    } catch (failure) {
      setNotice({ text: getApiErrorMessage(failure), tone: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={check}
        disabled={busy || disabled}
        className="gg-btn w-full gap-2 px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? <ThematicLoader size="inline" /> : <RefreshCw className="h-4 w-4" />}
        {busy ? t("Đang hỏi cổng thanh toán...") : t("Kiểm tra trạng thái giao dịch")}
      </button>
      {notice ? (
        <p role="status" className={`mt-2 text-sm ${TONE_CLASS[notice.tone]}`}>
          {notice.text}
        </p>
      ) : null}
    </div>
  );
}

export default ReconcileButton;
