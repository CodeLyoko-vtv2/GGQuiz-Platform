// Nạp GGCoin: chọn gói, chuyển khoản theo mã QR rồi gửi yêu cầu để quản trị viên duyệt.
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Copy, X } from "lucide-react";
import { createTopUp, getTopUps } from "../../api/economyApi";
import { featureErrorMessage } from "../../api/featureError";
import { useUserSettings } from "../../context/UserSettingsContext";
import useEconomy from "../../hooks/useEconomy";
import { copyText } from "../../utils/clipboard";
import { intlLocale, msg, t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";
import Coin from "../rewards/Coin";

const QR_SRC = "/images/payment-qr.png";
// Tài khoản in trên mã QR, dùng khi không tải được ảnh
const ACCOUNT = { bank: "TPBank", number: "99995142004", owner: "NGUYEN VU HUY" };

const STATUS = {
  pending: { label: msg("Chờ duyệt"), tone: "text-gg-muted" },
  approved: { label: msg("Đã cộng GGCoin"), tone: "text-(--gg-accent-text)" },
  rejected: { label: msg("Bị từ chối"), tone: "text-(--gg-danger-text)" },
};

function CopyRow({ label, value }) {
  const copy = async () => {
    if (await copyText(value)) toast.success(t("Đã sao chép"), { id: "gg-copy" });
    else toast.error(t("Không sao chép được. Hãy bôi đen rồi chép tay."), { id: "gg-copy" });
  };
  return (
    <div className="flex items-center gap-2 border border-gg-border px-3 py-2">
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-gg-muted">{label}</span>
        <span className="block truncate font-mono text-sm font-bold text-gg-text select-all">{value}</span>
      </span>
      <button type="button" onClick={copy} aria-label={t("Sao chép {name}", { name: label })} className="gg-tool p-2">
        <Copy className="h-4 w-4" />
      </button>
    </div>
  );
}

function TopUpContent({ onClose }) {
  const { user } = useUserSettings();
  const { data, error, reload } = useEconomy();
  const [amount, setAmount] = useState(null);
  const [history, setHistory] = useState([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [qrMissing, setQrMissing] = useState(false);
  const number = (value) => value.toLocaleString(intlLocale());

  const packs = data?.shop.topUps || [];
  const chosen = packs.find((pack) => pack.amount === amount) || packs[1] || null;
  const content = `GGQUIZ @${user?.username || ""}`;
  const loadHistory = () =>
    getTopUps()
      .then((result) => setHistory(result.requests))
      .catch(() => {});

  useEffect(() => {
    loadHistory();
  }, []);

  const confirm = async () => {
    if (!chosen) return;
    setSending(true);
    try {
      await createTopUp(chosen.amount);
      setSent(true);
      await Promise.all([loadHistory(), reload()]);
    } catch (failure) {
      toast.error(featureErrorMessage(failure));
    } finally {
      setSending(false);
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
          <p className="text-sm text-gg-muted">
            {t("Số dư: {amount} GGCoin", { amount: number(data?.ggCoin ?? user?.ggCoin ?? 0) })}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label={t("Đóng")} className="gg-tool p-2">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="overflow-y-auto px-5 py-4">
        {!data ? (
          error ? (
            <div className="space-y-3 py-6 text-center">
              <p className="text-sm text-(--gg-danger-text)">{error}</p>
              <button type="button" onClick={reload} className="gg-btn px-4 py-2 text-sm">
                {t("Thử lại")}
              </button>
            </div>
          ) : (
            <ThematicLoader size="section" />
          )
        ) : (
          <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
            <div className="space-y-4">
              <div>
                <p className="text-sm font-bold text-gg-text">{t("1. Chọn gói")}</p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("Gói nạp")}>
                  {packs.map((pack) => {
                    const active = pack === chosen;
                    return (
                      <button
                        key={pack.amount}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-sfx
                        onClick={() => {
                          setAmount(pack.amount);
                          setSent(false);
                        }}
                        className={`relative border px-3 py-2 text-left transition ${
                          active
                            ? "border-gg-accent bg-gg-accent/10"
                            : "border-gg-border hover:border-gg-accent/60"
                        }`}
                      >
                        {active ? <Check className="absolute top-1 right-1 h-4 w-4 text-(--gg-accent-text)" /> : null}
                        <span className="flex items-center gap-1 text-base font-black text-gg-text">
                          <Coin className="h-4 w-4" /> {number(pack.coin)}
                        </span>
                        <span className="block text-xs text-gg-muted">{number(pack.amount)}đ</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-bold text-gg-text">{t("2. Chuyển khoản đúng số tiền và nội dung")}</p>
                <CopyRow label={t("Số tiền")} value={chosen ? String(chosen.amount) : ""} />
                <CopyRow label={t("Nội dung chuyển khoản")} value={content} />
                <p className="text-xs text-gg-muted">
                  {t("Ngân hàng tự bỏ ký tự \"@\" cũng không sao, chỉ cần còn đúng tên đăng nhập.")}
                </p>
              </div>

              {sent ? (
                <p role="status" className="border border-gg-accent/50 bg-gg-accent/10 px-3 py-2 text-sm text-gg-text">
                  {t("Đã gửi yêu cầu. GGCoin sẽ được cộng sau khi quản trị viên đối chiếu chuyển khoản.")}
                </p>
              ) : null}
              <button
                type="button"
                onClick={confirm}
                disabled={sending || sent || !chosen}
                className="gg-btn-primary w-full px-4 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sending ? t("Đang gửi...") : t("Tôi đã chuyển khoản")}
              </button>
            </div>

            <div className="order-first md:order-none">
              {qrMissing ? (
                <div className="border border-gg-border p-4 text-center">
                  <p className="text-sm text-gg-muted">{t("Không tải được mã QR. Chuyển khoản tới:")}</p>
                  <p className="mt-2 text-sm font-bold text-gg-text">{ACCOUNT.bank}</p>
                  <p className="font-mono text-lg font-black text-gg-text select-all">{ACCOUNT.number}</p>
                  <p className="text-sm text-gg-text">{ACCOUNT.owner}</p>
                </div>
              ) : (
                <img
                  src={QR_SRC}
                  alt={t("Mã QR chuyển khoản {bank} {number} của {owner}", ACCOUNT)}
                  onError={() => setQrMissing(true)}
                  className="mx-auto w-full max-w-56 border border-gg-border bg-white md:max-w-none"
                />
              )}
              <p className="mt-2 text-center text-xs text-gg-muted">
                {t("Quét mã bằng ứng dụng ngân hàng rồi nhập số tiền của gói đã chọn.")}
              </p>
            </div>
          </div>
        )}

        {history.length ? (
          <div className="mt-5">
            <p className="text-sm font-bold text-gg-text">{t("Yêu cầu gần đây")}</p>
            <ul className="mt-2 space-y-1">
              {history.slice(0, 5).map((item) => (
                <li key={item.id} className="border border-gg-border px-3 py-2 text-sm">
                  <span className="flex flex-wrap items-center gap-x-3">
                    <span className="font-bold text-gg-text">
                      {number(item.coin)} GGCoin · {number(item.amount)}đ
                    </span>
                    <span className="text-xs text-gg-muted">
                      {new Date(item.createdAt).toLocaleString(intlLocale())}
                    </span>
                    <span className={`ml-auto text-xs font-bold ${STATUS[item.status]?.tone || ""}`}>
                      {t(STATUS[item.status]?.label || item.status)}
                    </span>
                  </span>
                  {item.note ? <span className="block text-xs text-gg-muted">{item.note}</span> : null}
                </li>
              ))}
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
        className="gg-dialog flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <TopUpContent onClose={closeModal} />
      </div>
    </div>
  );
}

export default TopUpModal;
