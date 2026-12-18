// Đơn nạp GGCoin bằng chuyển khoản VietQR: mã QR động, thông tin tài khoản (mỗi mục có nút chép), đồng hồ đếm
// ngược tới hạn đơn. Trang tự hỏi máy chủ mỗi 3 giây; GGCoin được cộng khi SePay báo tiền đã về (webhook có chữ ký).
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, Check, CheckCircle2, Clock, Copy, CircleX, QrCode } from "lucide-react";
import useEconomy from "../../hooks/useEconomy";
import useNow from "../../hooks/useNow";
import useTopUpOrder from "../../hooks/useTopUpOrder";
import { useUserSettings } from "../../context/UserSettingsContext";
import { TOP_UP_PENDING, displayStatus, formatCountdown, secondsLeft } from "../../domain/topUpOrder";
import { intlLocale, t } from "../../i18n";
import { copyText } from "../../utils/clipboard";
import { playFx } from "../../utils/fxSounds";
import Coin from "../rewards/Coin";

const number = (value) => Number(value || 0).toLocaleString(intlLocale());

/** Một dòng thông tin có nút chép; nút đổi sang "Đã chép" một lúc để người dùng biết đã chép đúng mục đó. */
function CopyRow({ label, value, copyValue = value, mono = false, strong = false }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    if (!(await copyText(String(copyValue)))) {
      toast.error(t("Không chép được. Hãy chép thủ công."));
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="flex items-center gap-2 border border-gg-border bg-gg-panel px-3 py-2">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gg-muted">{label}</p>
        <p className={`break-words text-sm text-gg-text ${mono ? "font-mono" : ""} ${strong ? "font-black" : "font-bold"}`}>{value}</p>
      </div>
      <button
        type="button"
        onClick={copy}
        aria-label={t("Sao chép {label}", { label })}
        className="gg-tool inline-flex shrink-0 items-center gap-1 px-2 py-1.5 text-xs font-bold"
      >
        {copied ? <Check className="h-4 w-4 text-(--gg-accent-text)" /> : <Copy className="h-4 w-4" />}
        {copied ? t("Đã chép") : t("Sao chép")}
      </button>
    </div>
  );
}

function QrImage({ url }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p className="flex items-start gap-2 border border-gg-border px-3 py-4 text-sm text-gg-muted">
        <QrCode className="mt-0.5 h-4 w-4 shrink-0" />
        {t("Không tải được mã QR. Hãy chuyển khoản theo thông tin bên dưới.")}
      </p>
    );
  }
  // Mã QR luôn nằm trên nền trắng: ứng dụng ngân hàng cần độ tương phản này, kể cả khi giao diện tối
  return (
    <img
      src={url}
      alt={t("Mã QR chuyển khoản")}
      onError={() => setFailed(true)}
      className="mx-auto block aspect-square w-full max-w-64 bg-white p-2"
    />
  );
}

function Outcome({ status, order, onBack }) {
  const paid = status === "PAID";
  return (
    <div className="space-y-3 py-4 text-center">
      {paid ? (
        <CheckCircle2 className="mx-auto h-14 w-14 text-(--gg-accent-text)" />
      ) : (
        <CircleX className="mx-auto h-14 w-14 text-gg-muted" />
      )}
      <h3 className="font-display text-xl font-bold text-gg-text">
        {paid ? t("Nạp GGCoin thành công") : status === "CANCELLED" ? t("Đơn đã hủy") : t("Đơn đã hết hạn")}
      </h3>
      {paid ? (
        <p className="flex items-center justify-center gap-1.5 text-lg font-bold text-gg-text">
          + <Coin className="h-5 w-5" /> {number(order.coins)}
        </p>
      ) : (
        <p className="text-sm text-gg-muted">
          {t("Đơn này không còn nhận tiền. Nếu bạn đã chuyển khoản rồi, hãy gửi phản hồi trong Trung tâm trợ giúp để được hỗ trợ.")}
        </p>
      )}
      <button type="button" onClick={onBack} className="gg-btn px-4 py-2 text-sm">
        {paid ? t("Xong") : t("Tạo đơn mới")}
      </button>
    </div>
  );
}

function TransferPanel({ order: initialOrder, onBack }) {
  const order = useTopUpOrder(initialOrder);
  const now = useNow(1000, order.status === TOP_UP_PENDING);
  const status = displayStatus(order, now);
  const { reload } = useEconomy(false);
  const { refreshUser } = useUserSettings();
  const celebrated = useRef(false);

  // Đơn vừa được trả: báo một lần rồi làm mới số dư GGCoin ngay
  useEffect(() => {
    if (order.status !== "PAID" || celebrated.current) return;
    celebrated.current = true;
    playFx("reward");
    reload();
    refreshUser();
  }, [order.status, reload, refreshUser]);

  if (status !== TOP_UP_PENDING) return <Outcome status={status} order={order} onBack={onBack} />;

  const left = secondsLeft(order.expiresAt, now);
  return (
    <div className="space-y-3">
      <QrImage url={order.qrUrl} />
      <p className="text-center text-xs text-gg-muted">{t("Quét mã bằng ứng dụng ngân hàng, thông tin đã điền sẵn.")}</p>

      <div className="grid gap-2">
        <CopyRow label={t("Ngân hàng")} value={order.bankCode} />
        <CopyRow label={t("Số tài khoản")} value={order.bankAccount} mono strong />
        {order.accountHolder ? <CopyRow label={t("Chủ tài khoản")} value={order.accountHolder} /> : null}
        <CopyRow label={t("Số tiền")} value={`${number(order.amountVnd)}đ`} copyValue={order.amountVnd} mono strong />
        <CopyRow label={t("Nội dung chuyển khoản")} value={order.transferContent} mono strong />
      </div>

      <p className="flex items-start gap-2 border border-gg-accent/50 bg-gg-accent/10 px-3 py-2 text-sm text-gg-text">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-(--gg-accent-text)" />
        {t("Giữ nguyên nội dung chuyển khoản. Nếu sửa hoặc thiếu, hệ thống không nhận ra giao dịch và GGCoin sẽ không được cộng tự động.")}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-1.5 text-gg-muted" role="status">
          <Clock className="h-4 w-4" />
          {t("Còn {time} để chuyển khoản", { time: formatCountdown(left) })}
        </span>
        <span className="flex items-center gap-1 font-bold text-gg-text">
          <Coin className="h-4 w-4" /> {number(order.coins)}
        </span>
      </div>
      <p className="text-xs text-gg-muted">{t("Đang chờ nhận tiền. Bạn có thể đóng hộp thoại này, GGCoin vẫn được cộng khi tiền về.")}</p>
      <button type="button" onClick={onBack} className="gg-btn w-full px-4 py-2 text-sm">
        {t("Quay lại chọn gói")}
      </button>
    </div>
  );
}

export default TransferPanel;
