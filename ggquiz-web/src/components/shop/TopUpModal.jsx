// Nạp GGCoin qua cổng thanh toán: chọn gói → tạo đơn → sang trang thanh toán của cổng. GGCoin được cộng
// tự động khi cổng báo về (webhook có chữ ký). Web không bao giờ hiển thị số tài khoản hay mã QR cá nhân.
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Check, ExternalLink, Gift, Lock, QrCode, ShieldCheck, ShieldHalf, X } from "lucide-react";
import {
  cancelPaymentOrder,
  createPaymentOrder,
  createTopUpOrder,
  getMyPaymentOrders,
  getMyTopUpOrders,
  getTopUpPacks,
} from "../../api/paymentApi";
import { featureErrorMessage } from "../../api/featureError";
import { getApiErrorMessage } from "../../api/client";
import { useUserSettings } from "../../context/UserSettingsContext";
import useEconomy from "../../hooks/useEconomy";
import { ORDER_STATUS, TOPUP_STATUS, checkoutTarget } from "../../domain/payment";
import { canResume } from "../../domain/topUpOrder";
import { intlLocale, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import Coin from "../rewards/Coin";
import TransferPanel from "./TransferPanel";

const number = (value) => Number(value || 0).toLocaleString(intlLocale());

// Gói vượt hạn mức nạp còn lại (người dưới 18 tuổi) thì không chọn được
const withinLimit = (limits, pack) => limits?.left == null || pack.amount <= limits.left;

function PackButton({ pack, active, disabled, onPick }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      disabled={disabled}
      data-sfx
      onClick={onPick}
      className="gg-paypack"
      data-active={active || undefined}
    >
      {active ? <Check className="gg-paypack__check h-4 w-4" /> : null}
      {pack.firstBonus ? <span className="gg-paypack__flag">x2</span> : null}
      <span className="flex items-center gap-1 text-lg font-black text-gg-text">
        <Coin className="h-5 w-5" /> {number(pack.total)}
      </span>
      {pack.bonus || pack.firstBonus ? (
        <span className="text-xs text-(--gg-accent-text)">
          {number(pack.base)} + {number(pack.bonus + pack.firstBonus)} {t("thưởng")}
        </span>
      ) : (
        <span className="text-xs text-gg-muted">{t("Không kèm thưởng")}</span>
      )}
      <span className="mt-1 font-mono text-sm font-bold text-gg-text">{number(pack.amount)}đ</span>
    </button>
  );
}

/** Hạn mức nạp của người dưới 18 tuổi (hoặc tài khoản chưa có ngày sinh): mức trần và phần còn lại. */
function LimitNotice({ limits }) {
  if (!limits?.limited) return null;
  const params = {
    daily: number(limits.daily.limit),
    monthly: number(limits.monthly.limit),
    today: number(limits.daily.left),
    month: number(limits.monthly.left),
  };
  return (
    <div className="flex items-start gap-2 border border-gg-border bg-gg-panel px-3 py-2 text-sm text-gg-text">
      <ShieldHalf className="mt-0.5 h-4 w-4 shrink-0 text-(--gg-accent-text)" />
      <div className="space-y-1">
        <p>
          {limits.reason === "noBirthday"
            ? t("Tài khoản chưa có ngày sinh nên áp dụng hạn mức nạp dành cho người dưới 18 tuổi: tối đa {daily}đ mỗi ngày và {monthly}đ mỗi tháng.", params)
            : t("Để bảo vệ người học dưới 18 tuổi, bạn nạp được tối đa {daily}đ mỗi ngày và {monthly}đ mỗi tháng.", params)}
        </p>
        <p className="text-gg-muted">
          {limits.left > 0
            ? t("Hôm nay còn {today}đ, tháng này còn {month}đ.", params)
            : limits.daily.left === 0
              ? t("Bạn đã dùng hết hạn mức nạp hôm nay. Hẹn bạn ngày mai nhé!")
              : t("Bạn đã dùng hết hạn mức nạp tháng này. Hẹn bạn tháng sau nhé!")}
        </p>
      </div>
    </div>
  );
}

/** Một dòng lịch sử: đơn cổng thanh toán và đơn chuyển khoản VietQR có hình dạng khác nhau. */
function historyRow(item, sepayOn) {
  if (sepayOn) {
    return {
      coins: item.coins,
      amount: item.amountVnd,
      status: TOPUP_STATUS[item.status] || TOPUP_STATUS.PENDING,
      resumable: canResume(item, Date.now()),
    };
  }
  return { coins: item.coin, amount: item.amount, status: ORDER_STATUS[item.status] || ORDER_STATUS.pending, resumable: false };
}

function TopUpContent({ onClose }) {
  const navigate = useNavigate();
  const { user } = useUserSettings();
  const { data: economy } = useEconomy();
  const [state, setState] = useState({ data: null, error: "" });
  const [orders, setOrders] = useState([]);
  const [packId, setPackId] = useState(null);
  const [paying, setPaying] = useState(false);
  // Đơn chuyển khoản VietQR đang mở (hiện mã QR thay cho danh sách gói)
  const [transfer, setTransfer] = useState(null);

  const fetchAll = () => {
    getTopUpPacks()
      .then((data) => {
        setState({ data, error: "" });
        // Máy chủ bật chuyển khoản VietQR thì lịch sử là của luồng này, ngược lại là của cổng thanh toán
        (data.sepay?.enabled ? getMyTopUpOrders : getMyPaymentOrders)()
          .then((result) => setOrders(result.orders))
          .catch(() => {});
      })
      .catch((error) => setState({ data: null, error: getApiErrorMessage(error) }));
  };
  useEffect(fetchAll, []);
  const load = () => {
    setState({ data: null, error: "" });
    fetchAll();
  };

  const { data, error } = state;
  const sepayOn = Boolean(data?.sepay?.enabled);
  const packs = data?.packs || [];
  const allowed = (pack) => withinLimit(data?.limits, pack);
  // Mặc định là gói thứ ba, hoặc gói lớn nhất trong ba gói đầu còn nằm trong hạn mức
  const chosen =
    packs.find((pack) => pack.id === packId && allowed(pack)) || packs.slice(0, 3).reverse().find(allowed) || null;

  const go = (url) => {
    const target = checkoutTarget(url);
    if (!target) {
      toast.error(t("Không mở được trang thanh toán."));
      return;
    }
    onClose();
    if (target.internal) navigate(target.path);
    else window.location.assign(target.href);
  };

  const pay = async () => {
    if (!chosen || paying) return;
    setPaying(true);
    try {
      if (sepayOn) {
        const { order } = await createTopUpOrder(chosen.id);
        setTransfer(order);
        return;
      }
      const { order } = await createPaymentOrder(chosen.id);
      go(order.checkoutUrl);
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
      // Hạn mức có thể vừa đổi (đơn mở ở tab khác): tải lại để các gói hiện đúng
      if (failure.response?.data?.code === "TOP_UP_LIMIT") fetchAll();
    } finally {
      setPaying(false);
    }
  };

  // Từ mã QR quay lại danh sách gói: tải lại để lịch sử và hạn mức đúng với đơn vừa xong
  const leaveTransfer = () => {
    setTransfer(null);
    fetchAll();
  };

  const cancel = async (code) => {
    try {
      const { order } = await cancelPaymentOrder(code);
      setOrders((list) => list.map((item) => (item.orderCode === code ? order : item)));
    } catch (failure) {
      toast.error(getApiErrorMessage(failure));
    }
  };

  return (
    <>
      <div className="flex items-center gap-3 border-b border-gg-border px-5 py-4">
        <Coin className="h-9 w-9" />
        <div className="min-w-0 flex-1">
          <h2 id="gg-topup-title" className="text-lg font-bold text-gg-text">
            {t("Nạp GGCoin")}
          </h2>
          <p className="text-sm text-gg-muted">{t("Số dư: {amount} GGCoin", { amount: number(economy?.ggCoin ?? user?.ggCoin) })}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t("Đóng")} className="gg-tool p-2">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-4">
        {transfer ? (
          <TransferPanel key={transfer.orderCode} order={transfer} onBack={leaveTransfer} />
        ) : !data ? (
          error ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-sm text-(--gg-danger-text)">{error}</p>
              <button type="button" onClick={load} className="gg-btn px-4 py-2 text-sm">
                {t("Thử lại")}
              </button>
            </div>
          ) : (
            <ThematicLoader size="section" />
          )
        ) : (
          <div className="space-y-4">
            {data.firstTopUp ? (
              <p className="flex items-center gap-2 border border-gg-accent/50 bg-gg-accent/10 px-3 py-2 text-sm text-gg-text">
                <Gift className="h-4 w-4 shrink-0 text-(--gg-accent-text)" />
                {t("Lần nạp đầu tiên: nhân {times} số GGCoin cơ bản của gói.", { times: data.firstTopUpMultiplier })}
              </p>
            ) : null}

            <LimitNotice limits={data.limits} />

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("Gói nạp")}>
              {packs.map((pack) => (
                <PackButton
                  key={pack.id}
                  pack={pack}
                  active={pack === chosen}
                  disabled={!allowed(pack)}
                  onPick={() => setPackId(pack.id)}
                />
              ))}
            </div>

            {chosen ? (
              <div className="gg-paysum">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gg-muted">{t("Bạn nhận được")}</span>
                  <span className="flex items-center gap-1 font-bold text-gg-text">
                    <Coin className="h-4 w-4" /> {number(chosen.total)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gg-muted">{t("Thanh toán")}</span>
                  <span className="font-mono text-lg font-black text-gg-text">{number(chosen.amount)}đ</span>
                </div>
              </div>
            ) : null}

            {data.provider || sepayOn ? (
              <button
                type="button"
                onClick={pay}
                disabled={paying || !chosen}
                className="gg-btn-primary w-full gap-2 px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sepayOn ? <QrCode className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                {paying
                  ? sepayOn
                    ? t("Đang tạo đơn...")
                    : t("Đang tạo phiên thanh toán...")
                  : chosen
                    ? sepayOn
                      ? t("Tạo mã QR {amount}đ", { amount: number(chosen.amount) })
                      : t("Thanh toán {amount}đ", { amount: number(chosen.amount) })
                    : t("Đã hết hạn mức nạp")}
              </button>
            ) : (
              <p className="text-sm text-(--gg-danger-text)">{t("Cổng thanh toán chưa được cấu hình. Vui lòng thử lại sau.")}</p>
            )}
            {sepayOn ? (
              <p className="flex items-start gap-2 text-xs text-gg-muted">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                {t("Chuyển khoản VietQR qua {bank}. GGCoin được cộng tự động ngay khi nhận được tiền, không cần chờ duyệt.", {
                  bank: data.sepay.bankCode,
                })}
              </p>
            ) : data.provider ? (
              <p className="flex items-start gap-2 text-xs text-gg-muted">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                {t("Thanh toán an toàn qua {provider}. GGCoin được cộng tự động ngay khi cổng xác nhận, không cần chờ duyệt.", {
                  provider: data.provider.label,
                })}
              </p>
            ) : null}
          </div>
        )}

        {!transfer && orders.length ? (
          <div className="mt-5">
            <p className="text-sm font-bold text-gg-text">{t("Đơn nạp gần đây")}</p>
            <ul className="mt-2 space-y-1">
              {orders.map((item) => {
                const row = historyRow(item, sepayOn);
                const status = row.status;
                return (
                  <li key={item.orderCode} className="border border-gg-border px-3 py-2 text-sm">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-bold text-gg-text">
                        {number(row.coins)} GGCoin · {number(row.amount)}đ
                      </span>
                      <span className="text-xs text-gg-muted">{new Date(item.createdAt).toLocaleString(intlLocale())}</span>
                      <span className={`ml-auto text-xs font-bold ${status.tone}`}>{t(status.label)}</span>
                    </span>
                    {row.resumable ? (
                      <span className="mt-1 flex gap-3 text-xs">
                        <button type="button" onClick={() => setTransfer(item)} className="inline-flex items-center gap-1 font-bold text-(--gg-accent-text) underline">
                          <QrCode className="h-3.5 w-3.5" /> {t("Xem mã QR")}
                        </button>
                      </span>
                    ) : item.status === "pending" && item.checkoutUrl ? (
                      <span className="mt-1 flex gap-3 text-xs">
                        <button type="button" onClick={() => go(item.checkoutUrl)} className="inline-flex items-center gap-1 font-bold text-(--gg-accent-text) underline">
                          <ExternalLink className="h-3.5 w-3.5" /> {t("Tiếp tục thanh toán")}
                        </button>
                        <button type="button" onClick={() => cancel(item.orderCode)} className="text-gg-muted underline">
                          {t("Hủy đơn")}
                        </button>
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>
    </>
  );
}

function TopUpModal() {
  const { modal, closeModal } = useUserSettings();
  const open = modal === "topup";

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && closeModal();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, closeModal]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[96] flex items-center justify-center bg-slate-950/60 px-3" onClick={closeModal}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gg-topup-title"
        className="gg-dialog flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <TopUpContent onClose={closeModal} />
      </div>
    </div>
  );
}

export default TopUpModal;
