import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Mail } from "lucide-react";
import toast from "react-hot-toast";
import api, { saveAuthSession } from "../api/client";
import AuthShell from "../components/auth/AuthShell";
import useCountdown from "../components/auth/useCountdown";
import { authError, emailError, inputClass } from "../utils/authForm";
import { t } from "../i18n";

function VerifyEmail() {
  const location = useLocation();
  const sentTo = location.state?.email || "";
  const [email, setEmail] = useState(sentTo);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown(location.state?.justSent ? 60 : 0);
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [checking, setChecking] = useState(false);

  // Nhập mã 6 số trong thư: đúng mã thì đăng nhập luôn, không cần bấm liên kết
  const confirmCode = async (event) => {
    event.preventDefault();
    if (checking) return;
    const invalid = emailError(email);
    if (invalid) {
      setCodeError(invalid);
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setCodeError(t("Vui lòng nhập mã xác nhận gồm 6 chữ số."));
      return;
    }
    setChecking(true);
    setCodeError("");
    try {
      const { data } = await api.post("/auth/verify-code", { email: email.trim(), code }, { skipAuthHandler: true });
      saveAuthSession({ token: data.token, user: data.user });
      toast.success(t("Email đã xác nhận! Chào mừng bạn đến GGQuiz."));
      navigate("/", { replace: true });
      window.location.replace("/");
    } catch (err) {
      if (err.response?.status === 409 && err.response?.data?.verified) {
        navigate("/login", { replace: true, state: { email: email.trim() } });
        return;
      }
      setCodeError(authError(err));
      if (err.response?.status === 429) setCode("");
    } finally {
      setChecking(false);
    }
  };

  const resend = async (event) => {
    event.preventDefault();
    if (busy || wait > 0) return;
    const invalid = emailError(email);
    if (invalid) {
      setError(invalid);
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post("/auth/resend-verification", { email: email.trim() }, { skipAuthHandler: true });
      setNotice(data.message);
      setWait(60);
    } catch (err) {
      setError(authError(err));
      if (err.response?.data?.retryAfter) setWait(err.response.data.retryAfter);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell code="VERIFY">
      <div className="text-center">
        <Mail className="mx-auto h-10 w-10 text-gg-accent" />
        <h1 className="mt-4 font-display text-2xl font-bold tracking-wide text-gg-text uppercase">{t("Xác nhận email")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-gg-muted">
          {location.state?.justSent ? (
            <>
              {t("Chúng tôi đã gửi mã 6 số và liên kết xác nhận đến {email}. Hãy mở hộp thư (kiểm tra cả mục Spam), nhập mã bên dưới hoặc bấm {action} trong thư.", {
                email: <strong className="text-gg-text">{sentTo}</strong>,
                action: <strong>{t("Xác nhận email")}</strong>,
              })}
            </>
          ) : (
            t("Nhập mã 6 số hoặc bấm liên kết trong thư xác nhận để kích hoạt tài khoản. Chưa thấy thư hoặc mã đã hết hạn thì gửi lại bên dưới.")
          )}
        </p>

        <div className="mt-5">
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
              setCodeError("");
            }}
            placeholder="ban@email.com"
            aria-label={t("Email đã đăng ký")}
            className={`${inputClass} text-center`}
          />
        </div>

        <form onSubmit={confirmCode} noValidate className="mt-4 space-y-3">
          <label htmlFor="verify-code" className="block text-xs font-semibold tracking-[0.16em] text-gg-muted uppercase">
            {t("Mã xác nhận")}
          </label>
          <input
            id="verify-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
              setCodeError("");
            }}
            placeholder="••••••"
            aria-invalid={Boolean(codeError)}
            aria-describedby={codeError ? "verify-code-error" : undefined}
            className={`${inputClass} text-center font-mono text-2xl tracking-[0.5em]`}
          />
          {codeError ? (
            <p id="verify-code-error" role="alert" className="text-sm text-red-500">
              {codeError}
            </p>
          ) : null}
          <button type="submit" disabled={checking || code.length !== 6} className="gg-btn-primary w-full px-4 py-3 text-sm disabled:opacity-60">
            {checking ? t("Đang kiểm tra...") : t("Xác nhận và vào học")}
          </button>
        </form>

        <p className="mt-6 text-xs tracking-[0.16em] text-gg-muted uppercase">{t("Chưa nhận được thư?")}</p>

        <form onSubmit={resend} noValidate className="mt-2 space-y-3">
          {error ? (
            <p role="alert" className="text-sm text-red-500">
              {error}
            </p>
          ) : null}
          {notice ? (
            <p role="status" className="text-sm text-gg-accent">
              {notice}
            </p>
          ) : null}
          <button type="submit" disabled={busy || wait > 0} className="gg-btn w-full px-4 py-3 text-sm disabled:opacity-60">
            {busy ? t("Đang gửi...") : wait > 0 ? t("Gửi lại sau {wait}s", { wait }) : t("Gửi lại email xác nhận")}
          </button>
        </form>

        <p className="mt-5 text-sm text-gg-muted">
          {t("Đã xác nhận xong?")}{" "}
          <Link to="/login" className="font-semibold text-gg-accent hover:text-gg-text">
            {t("Đăng nhập")}
          </Link>
          {" · "}
          <Link to="/register" className="font-semibold text-gg-accent hover:text-gg-text">
            {t("Dùng email khác")}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

export default VerifyEmail;
