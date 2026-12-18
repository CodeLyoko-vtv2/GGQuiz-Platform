// Thẻ "Bảo mật" của Cài đặt: đổi mật khẩu (có thanh đo độ mạnh) và xóa tài khoản hai bước
// (mật khẩu hiện tại + từ khóa), có 7 ngày khôi phục bằng cách đăng nhập lại.
import { useId, useState } from "react";
import toast from "react-hot-toast";
import { AlertTriangle, Cookie, Eye, EyeOff, KeyRound, Trash2 } from "lucide-react";
import api, { getApiErrorMessage } from "../../api/client";
import { consentLabel } from "../../ads/adConsent";
import ConsentChoices from "../../ads/ConsentChoices";
import useAdConsent from "../../ads/useAdConsent";
import { useUserSettings } from "../../context/UserSettingsContext";
import { DELETE_CONFIRM_WORD, DELETE_GRACE_DAYS, deleteConfirmMatches } from "../../domain/accountDeletion";
import { PASSWORD_MIN, passwordStrength } from "../../domain/passwordStrength";
import { msg, t } from "../../i18n";

const LEVEL_LABELS = { weak: msg("Yếu"), fair: msg("Trung bình"), good: msg("Khá"), strong: msg("Mạnh") };

function PasswordInput({ label, value, onChange, autoComplete, describedBy }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-gg-text">
        {label}
      </label>
      <div className="relative mt-1">
        <input
          id={id}
          type={shown ? "text" : "password"}
          value={value}
          autoComplete={autoComplete}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          className="gg-field w-full py-2 pr-10 pl-3 text-sm"
        />
        <button
          type="button"
          onClick={() => setShown((value) => !value)}
          aria-label={shown ? t("Ẩn mật khẩu") : t("Hiện mật khẩu")}
          className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-gg-muted hover:text-gg-text"
        >
          {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function StrengthMeter({ password, id }) {
  const strength = passwordStrength(password);
  return (
    <div id={id} className="gg-strength" data-level={strength?.id} aria-live="polite">
      <span className="gg-strength__bars" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <i key={index} data-on={strength && index <= strength.level ? "" : undefined} />
        ))}
      </span>
      <span className="text-xs text-gg-muted">
        {strength
          ? t("Độ mạnh: {level}", { level: t(LEVEL_LABELS[strength.id]) })
          : t("Ít nhất {count} ký tự; nên dài từ 12 ký tự, có chữ hoa, chữ thường, số và ký hiệu.", { count: PASSWORD_MIN })}
      </span>
    </div>
  );
}

function ChangePassword() {
  const meterId = useId();
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const set = (name) => (value) => setPw((current) => ({ ...current, [name]: value }));
  const mismatch = pw.confirm && pw.confirm !== pw.newPassword;
  const ready = pw.currentPassword && pw.newPassword.length >= PASSWORD_MIN && pw.confirm === pw.newPassword;

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    if (pw.newPassword === pw.currentPassword) {
      toast.error(t("Mật khẩu mới phải khác mật khẩu hiện tại"));
      return;
    }
    setBusy(true);
    try {
      await api.put("/users/me/password", { currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success(t("Đã đổi mật khẩu"));
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="gg-settings-section space-y-3">
      <p className="flex items-center gap-2 text-sm font-bold text-gg-text">
        <KeyRound className="h-4 w-4" /> {t("Đổi mật khẩu")}
      </p>
      <PasswordInput label={t("Mật khẩu hiện tại")} value={pw.currentPassword} onChange={set("currentPassword")} autoComplete="current-password" />
      <PasswordInput
        label={t("Mật khẩu mới")}
        value={pw.newPassword}
        onChange={set("newPassword")}
        autoComplete="new-password"
        describedBy={meterId}
      />
      <StrengthMeter password={pw.newPassword} id={meterId} />
      <PasswordInput label={t("Nhập lại mật khẩu mới")} value={pw.confirm} onChange={set("confirm")} autoComplete="new-password" />
      {mismatch ? <p className="text-xs text-(--gg-danger-text)">{t("Xác nhận mật khẩu không khớp")}</p> : null}
      <button type="submit" disabled={!ready || busy} className="gg-btn-primary px-4 py-2.5 text-sm disabled:opacity-50">
        {busy ? t("Đang đổi...") : t("Cập nhật mật khẩu")}
      </button>
    </form>
  );
}

function DeleteAccount() {
  const { logout } = useUserSettings();
  const [step, setStep] = useState(0);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = password && deleteConfirmMatches(confirm);

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    try {
      await api.delete("/users/me", { data: { password, confirm } });
      toast.success(
        t("Đã gửi yêu cầu xóa. Tài khoản bị xóa vĩnh viễn sau {days} ngày; đăng nhập lại trước đó để khôi phục.", {
          days: DELETE_GRACE_DAYS,
        }),
        { duration: 8000 }
      );
      logout();
      window.location.assign("/login");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
      setBusy(false);
    }
  };

  return (
    <div className="gg-danger-zone">
      <p className="inline-flex items-center gap-2 text-sm font-extrabold text-(--gg-danger-text)">
        <Trash2 className="h-4 w-4" />
        {t("Vùng nguy hiểm")}
      </p>
      <p className="mt-1 text-xs text-gg-muted">
        {t("Xóa tài khoản sẽ mất toàn bộ bộ thẻ, bí kíp, hành trang, XP, hạng, GGCoin, Siêu thú và vật phẩm đã mua.")}
      </p>

      {step === 0 ? (
        <button type="button" onClick={() => setStep(1)} className="gg-btn mt-3 px-4 py-2 text-sm text-(--gg-danger-text)">
          {t("Xóa tài khoản")}
        </button>
      ) : (
        <form onSubmit={submit} className="mt-3 space-y-3">
          <p className="flex items-start gap-2 text-sm text-gg-text">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-(--gg-danger-text)" />
            {t("Tài khoản sẽ bị khóa ngay và xóa vĩnh viễn sau {days} ngày. Trong thời gian đó, đăng nhập lại sẽ hủy yêu cầu xóa.", {
              days: DELETE_GRACE_DAYS,
            })}
          </p>
          <PasswordInput label={t("Bước 1: Nhập mật khẩu hiện tại")} value={password} onChange={setPassword} autoComplete="current-password" />
          <div>
            <label className="block text-sm font-semibold text-gg-text">
              {t("Bước 2: Gõ chính xác \"{word}\" để xác nhận", { word: DELETE_CONFIRM_WORD })}
              <input
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="gg-field mt-1 w-full px-3 py-2 text-sm"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={!ready || busy} className="gg-btn-danger px-4 py-2 text-sm disabled:opacity-50">
              {busy ? t("Đang gửi...") : t("Xóa vĩnh viễn sau {days} ngày", { days: DELETE_GRACE_DAYS })}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep(0);
                setPassword("");
                setConfirm("");
              }}
              className="gg-btn px-4 py-2 text-sm"
            >
              {t("Hủy")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/** Cookie và quảng cáo: lựa chọn hiện tại (lưu trên tài khoản) và nút đổi lựa chọn. */
function CookieChoice() {
  const { consent, choose } = useAdConsent();
  const [open, setOpen] = useState(false);

  const pick = async (value) => {
    await choose(value);
    setOpen(false);
  };

  return (
    <section className="gg-settings-section space-y-2">
      <p className="flex items-center gap-2 text-sm font-bold text-gg-text">
        <Cookie className="h-4 w-4" /> {t("Cookie và quảng cáo")}
      </p>
      <p className="text-sm text-gg-muted">
        {consent
          ? t("Lựa chọn hiện tại: {choice}. Lựa chọn được lưu vào tài khoản và áp dụng trên mọi thiết bị bạn đăng nhập.", {
              choice: consentLabel(consent),
            })
          : t("Bạn chưa chọn. Khi chưa chọn, quảng cáo không được cá nhân hóa.")}
      </p>
      {open ? (
        <ConsentChoices current={consent} onChoose={pick} />
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="gg-btn px-4 py-2 text-sm">
          {t("Thay đổi lựa chọn cookie")}
        </button>
      )}
    </section>
  );
}

function SecuritySettings() {
  return (
    <div className="space-y-8">
      <ChangePassword />
      <CookieChoice />
      <DeleteAccount />
    </div>
  );
}

export default SecuritySettings;
