// Trang thanh toán của cổng thử nghiệm "GGPay Sandbox" (chỉ dùng khi PAYMENT_PROVIDER chưa đặt cổng thật).
// Không có tiền thật: ở môi trường phát triển có nút giả lập cổng gửi webhook "đã thanh toán", và nút giả lập
// tiền đã về cổng nhưng webhook thất lạc (khi đó "Kiểm tra trạng thái giao dịch" phải cộng được GGCoin).
import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { FlaskConical, ShieldCheck } from "lucide-react";
import { cancelPaymentOrder, simulatePayment } from "../../api/paymentApi";
import { getApiErrorMessage } from "../../api/client";
import BackButton from "../../components/common/BackButton";
import ThematicLoader from "../../components/common/ThematicLoader";
import Coin from "../../components/rewards/Coin";
import ReconcileButton from "../../components/shop/ReconcileButton";
import { ORDER_STATUS } from "../../domain/payment";
import useNow from "../../hooks/useNow";
import usePaymentOrder from "../../hooks/usePaymentOrder";
import { clockLabel } from "../../utils/countdown";
import { intlLocale, t } from "../../i18n";

const number = (value) => Number(value || 0).toLocaleString(intlLocale());

function TopUpCheckout() {
  const { orderCode } = useParams();
  const navigate = useNavigate();
  const { order, simulate, error, setOrder } = usePaymentOrder(orderCode, { poll: false });
  const [busy, setBusy] = useState(false);
  const now = useNow(1000, Boolean(order && order.status === "pending"));
  const resultPath = `/topup/result?order=${encodeURIComponent(orderCode)}`;

  // Đơn vừa thành "đã thanh toán" nhờ đối soát: sang trang kết quả để ăn mừng và làm mới số dư
  const onReconciled = useCallback(
    (next) => {
      if (next.status === "paid") navigate(resultPath, { replace: true });
      else setOrder(next);
    },
    [navigate, resultPath, setOrder],
  );

  const loseWebhook = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const data = await simulatePayment(orderCode, { webhook: false });
      setOrder(data.order);
      toast(t("Cổng đã nhận tiền nhưng webhook bị chặn. Hãy bấm \"Kiểm tra trạng thái giao dịch\"."));
    } catch (failure) {
      toast.error(getApiErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const act = async (request, after) => {
    if (busy) return;
    setBusy(true);
    try {
      await request();
      navigate(after, { replace: true });
    } catch (failure) {
      toast.error(getApiErrorMessage(failure));
      setBusy(false);
    }
  };

  if (error && !order) {
    return (
      <div className="mx-auto max-w-lg px-4 py-10 text-center">
        <p className="text-sm text-(--gg-danger-text)">{error}</p>
        <Link to="/shop" className="gg-btn mt-4 inline-flex px-4 py-2 text-sm">{t("Về Cửa hàng")}</Link>
      </div>
    );
  }
  if (!order) return <ThematicLoader size="page" />;

  const left = Math.max(0, Date.parse(order.expiresAt) - now);
  const pending = order.status === "pending" && left > 0;
  const status = ORDER_STATUS[order.status] || ORDER_STATUS.pending;

  return (
    <div className="gg-launcher-clear mx-auto max-w-lg px-4 py-8">
      <BackButton to="/shop" />
      <section className="gg-card gg-checkout mt-4 p-6">
        <p className="gg-checkout__badge">
          <FlaskConical className="h-4 w-4" /> GGPay Sandbox
        </p>
        <h1 className="mt-3 font-display text-2xl font-bold text-gg-text">{t("Thanh toán đơn nạp GGCoin")}</h1>
        <p className="mt-1 text-sm text-gg-muted">
          {t("Đây là cổng thanh toán thử nghiệm: không có giao dịch tiền thật nào được thực hiện.")}
        </p>

        <dl className="gg-paysum mt-5">
          <div className="flex justify-between text-sm">
            <dt className="text-gg-muted">{t("Mã đơn")}</dt>
            <dd className="font-mono font-bold text-gg-text">{order.orderCode}</dd>
          </div>
          <div className="flex justify-between text-sm">
            <dt className="text-gg-muted">{t("Bạn nhận được")}</dt>
            <dd className="flex items-center gap-1 font-bold text-gg-text">
              <Coin className="h-4 w-4" /> {number(order.coin)}
            </dd>
          </div>
          <div className="flex justify-between text-sm">
            <dt className="text-gg-muted">{t("Số tiền")}</dt>
            <dd className="font-mono text-lg font-black text-gg-text">{number(order.amount)}đ</dd>
          </div>
          <div className="flex justify-between text-sm">
            <dt className="text-gg-muted">{t("Trạng thái")}</dt>
            <dd className={`font-bold ${status.tone}`}>
              {pending ? t("Còn {time}", { time: clockLabel(left) }) : t(status.label)}
            </dd>
          </div>
        </dl>

        {pending ? (
          <div className="mt-5 space-y-2">
            {simulate ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act(() => simulatePayment(orderCode), resultPath)}
                  className="gg-btn-primary w-full px-4 py-3 text-sm font-bold disabled:opacity-60"
                >
                  {t("Mô phỏng Webhook thanh toán thành công")}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={loseWebhook}
                  className="gg-btn w-full px-4 py-2.5 text-sm disabled:opacity-60"
                >
                  {t("Mô phỏng thanh toán nhưng mất webhook")}
                </button>
              </>
            ) : (
              <p className="text-sm text-gg-muted">{t("Cổng thử nghiệm không nhận thanh toán ở môi trường này.")}</p>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => act(() => cancelPaymentOrder(orderCode), `${resultPath}&cancel=1`)}
              className="gg-btn w-full px-4 py-2.5 text-sm disabled:opacity-60"
            >
              {t("Hủy thanh toán")}
            </button>
          </div>
        ) : (
          <Link to={resultPath} replace className="gg-btn-primary mt-5 flex w-full justify-center px-4 py-3 text-sm font-bold">
            {t("Xem kết quả")}
          </Link>
        )}

        {order.status !== "paid" ? (
          <ReconcileButton orderCode={orderCode} onOrder={onReconciled} disabled={busy} className="mt-2" />
        ) : null}

        <p className="mt-4 flex items-start gap-2 text-xs text-gg-muted">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          {t("Nút mô phỏng gửi một webhook có chữ ký như cổng thật, đi qua đúng bước kiểm tra chữ ký và chống cộng trùng.")}
        </p>
      </section>
    </div>
  );
}

export default TopUpCheckout;
