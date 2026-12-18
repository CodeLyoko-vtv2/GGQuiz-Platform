// Trang cổng thanh toán đưa người dùng về sau khi trả tiền hoặc hủy (/topup/result?order=...&cancel=1).
// Kết quả lấy từ máy chủ (đơn chỉ thành "đã thanh toán" khi webhook có chữ ký tới), không tin tham số URL.
import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, CircleX } from "lucide-react";
import { cancelPaymentOrder } from "../../api/paymentApi";
import ThematicLoader from "../../components/common/ThematicLoader";
import Coin from "../../components/rewards/Coin";
import ReconcileButton from "../../components/shop/ReconcileButton";
import { useUserSettings } from "../../context/UserSettingsContext";
import { ORDER_STATUS } from "../../domain/payment";
import useAccountActions from "../../hooks/useAccountActions";
import useEconomy from "../../hooks/useEconomy";
import usePaymentOrder from "../../hooks/usePaymentOrder";
import { playFx } from "../../utils/fxSounds";
import { intlLocale, t } from "../../i18n";

function TopUpResult() {
  const [params] = useSearchParams();
  const code = params.get("order") || "";
  const cancelled = params.get("cancel") === "1";
  const { order, error, setOrder } = usePaymentOrder(code, { poll: !cancelled });
  const { reload } = useEconomy(false);
  const { refreshUser } = useUserSettings();
  const { openTopUp } = useAccountActions();
  const celebrated = useRef(false);

  // Người dùng bấm hủy ở trang cổng: hủy đơn ở máy chủ (đơn đã trả thì máy chủ giữ nguyên)
  useEffect(() => {
    if (!cancelled || !code) return;
    cancelPaymentOrder(code)
      .then((data) => setOrder(data.order))
      .catch(() => {});
  }, [cancelled, code, setOrder]);

  useEffect(() => {
    if (order?.status !== "paid" || celebrated.current) return;
    celebrated.current = true;
    playFx("reward");
    reload();
    refreshUser();
  }, [order?.status, reload, refreshUser]);

  if (!code) return <p className="px-4 py-10 text-center text-sm text-gg-muted">{t("Không tìm thấy đơn nạp này")}</p>;
  if (!order) {
    return error ? (
      <p className="px-4 py-10 text-center text-sm text-(--gg-danger-text)">{error}</p>
    ) : (
      <ThematicLoader size="page" label={t("Đang xác nhận thanh toán...")} />
    );
  }

  const paid = order.status === "paid";
  const waiting = order.status === "pending";
  const status = ORDER_STATUS[order.status] || ORDER_STATUS.pending;

  return (
    <div className="gg-launcher-clear mx-auto max-w-md px-4 py-10">
      <section className="gg-card gg-checkout p-6 text-center" data-result={order.status}>
        {waiting ? (
          <ThematicLoader size="section" label={t("Đang chờ cổng thanh toán xác nhận...")} />
        ) : paid ? (
          <CheckCircle2 className="mx-auto h-14 w-14 text-(--gg-accent-text)" />
        ) : (
          <CircleX className="mx-auto h-14 w-14 text-gg-muted" />
        )}
        <h1 className="mt-3 font-display text-2xl font-bold text-gg-text">
          {paid ? t("Nạp GGCoin thành công") : waiting ? t("Đang xử lý thanh toán") : t(status.label)}
        </h1>
        {paid ? (
          <p className="mt-2 flex items-center justify-center gap-1.5 text-lg font-bold text-gg-text">
            + <Coin className="h-5 w-5" /> {Number(order.coin).toLocaleString(intlLocale())}
          </p>
        ) : (
          <p className="mt-2 text-sm text-gg-muted">
            {waiting
              ? t("Bạn có thể rời trang này: GGCoin vẫn được cộng tự động khi cổng báo về.")
              : t("Đơn này không bị trừ tiền. Bạn có thể tạo đơn mới bất cứ lúc nào.")}
          </p>
        )}
        {!paid ? <ReconcileButton orderCode={code} onOrder={setOrder} className="mx-auto mt-5 max-w-xs" /> : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to="/shop" className="gg-btn-primary px-5 py-2.5 text-sm">{t("Tới Cửa hàng")}</Link>
          {!paid && !waiting ? (
            <button type="button" onClick={openTopUp} className="gg-btn px-5 py-2.5 text-sm">
              {t("Nạp lại")}
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}

export default TopUpResult;
