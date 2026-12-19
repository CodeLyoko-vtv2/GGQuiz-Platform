import { useEffect, useState } from "react";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/client";
import { AUTH_REQUEST, authError, emailError, inputClass, isTimeout, mailRequestError, passwordError } from "../../utils/authForm";
import PasswordInput from "./PasswordInput";
import useCountdown from "./useCountdown";
import { t } from "../../i18n";
import ThematicLoader from "../common/ThematicLoader";

const labelClass = "mb-1.5 block text-sm font-medium text-gg-muted";

/** Hai bước: nhập email → nhập mã OTP và mật khẩu mới. */
function ForgotPasswordModal({ initialEmail = "", onClose, onDone }) {
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown();

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const requestCode = async () => {
    const invalid = emailError(email);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/forgot-password", { email: email.trim() }, AUTH_REQUEST);
      setNotice(data.message);
      setWait(data.retryAfter || 60);
      setStep("reset");
    } catch (err) {
      if (isTimeout(err)) {
        // Mã có thể đã được gửi: vẫn mở bước nhập mã
        setNotice(mailRequestError(err));
        setWait(60);
        setStep("reset");
      } else setError(mailRequestError(err));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!/^\d{6}$/.test(code)) return setError(t("Vui lòng nhập mã xác nhận gồm 6 chữ số."));
    const invalid = passwordError(password) || (password !== confirm ? t("Mật khẩu nhập lại không khớp.") : "");
    if (invalid) return setError(invalid);
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/auth/reset-password", { email: email.trim(), code, password }, AUTH_REQUEST);
      toast.success(data.message);
      onDone(data.email || email.trim());
    } catch (err) {
      setError(authError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 px-4 py-6">
      <form
        noValidate
        role="dialog"
        aria-modal="true"
        aria-label={t("Quên mật khẩu")}
        onSubmit={(event) => {
          event.preventDefault();
          if (!busy) (step === "email" ? requestCode : reset)();
        }}
        className="gg-card relative my-auto w-full max-w-md p-7"
      >
        <button type="button" onClick={onClose} aria-label={t("Đóng")} className="absolute top-3 right-3 p-2 text-gg-muted hover:text-gg-text">
          <X className="h-5 w-5" />
        </button>
        <h2 className="font-display text-xl font-bold tracking-wide text-gg-text uppercase">{t("Quên mật khẩu")}</h2>
        <p className="mt-1 text-sm text-gg-muted">
          {step === "email" ? t("Nhập email tài khoản, chúng tôi sẽ gửi mã xác nhận 6 chữ số.") : notice}
        </p>

        <div className="mt-5 space-y-4">
          {step === "email" ? (
            <div>
              <label htmlFor="forgot-email" className={labelClass}>
                Email
              </label>
              <input
                id="forgot-email"
                type="email"
                autoFocus
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@email.com"
                className={inputClass}
              />
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="forgot-code" className={labelClass}>
                  {t("Mã xác nhận")}
                </label>
                <input
                  id="forgot-code"
                  inputMode="numeric"
                  autoFocus
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className={`${inputClass} text-center text-xl tracking-[0.5em]`}
                />
              </div>
              <div>
                <label htmlFor="forgot-password" className={labelClass}>
                  {t("Mật khẩu mới")}
                </label>
                <PasswordInput
                  id="forgot-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("Tối thiểu 6 ký tự")}
                />
              </div>
              <div>
                <label htmlFor="forgot-confirm" className={labelClass}>
                  {t("Nhập lại mật khẩu mới")}
                </label>
                <PasswordInput
                  id="forgot-confirm"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder={t("Nhập lại mật khẩu")}
                />
              </div>
            </>
          )}
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-sm text-red-500">
            {error}
          </p>
        ) : null}

        <button type="submit" disabled={busy} className="gg-btn-primary mt-5 w-full px-4 py-3 disabled:cursor-not-allowed disabled:opacity-70">
          {busy ? <ThematicLoader size="inline" /> : null}
          {busy ? t("Đang xử lý...") : step === "email" ? t("Gửi mã xác nhận") : t("Đổi mật khẩu")}
        </button>

        {step === "reset" ? (
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setError("");
              }}
              className="text-gg-muted hover:text-gg-text"
            >
              {t("Đổi email")}
            </button>
            <button type="button" disabled={busy || wait > 0} onClick={requestCode} className="font-semibold text-gg-accent disabled:opacity-60">
              {wait > 0 ? t("Gửi lại mã sau {wait}s", { wait }) : t("Gửi lại mã")}
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}

export default ForgotPasswordModal;
