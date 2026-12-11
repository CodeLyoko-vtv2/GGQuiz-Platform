import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Mail } from "lucide-react";
import api from "../api/client";
import useCountdown from "../components/auth/useCountdown";
import { authError, emailError, inputClass } from "../utils/authForm";

function VerifyEmail() {
  const location = useLocation();
  const sentTo = location.state?.email || "";
  const [email, setEmail] = useState(sentTo);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useCountdown(location.state?.justSent ? 60 : 0);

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
    <div className="flex min-h-screen items-center justify-center bg-gg-bg px-4 py-10">
      <div className="gg-card w-full max-w-md p-8 text-center">
        <Mail className="mx-auto h-10 w-10 text-gg-accent" />
        <h1 className="mt-4 font-display text-2xl font-bold tracking-wide text-gg-text uppercase">Xác nhận email</h1>
        <p className="mt-3 text-sm leading-relaxed text-gg-muted">
          {location.state?.justSent ? (
            <>
              Chúng tôi đã gửi liên kết xác nhận đến <strong className="text-gg-text">{sentTo}</strong>. Hãy mở hộp thư
              (kiểm tra cả mục Spam) rồi bấm <strong>Xác nhận email</strong>.
            </>
          ) : (
            "Bấm liên kết trong thư xác nhận để kích hoạt tài khoản. Chưa thấy thư hoặc liên kết đã quá 24 giờ thì gửi lại bên dưới."
          )}
        </p>

        <form onSubmit={resend} noValidate className="mt-5 space-y-3">
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            placeholder="ban@email.com"
            aria-label="Email đã đăng ký"
            className={`${inputClass} text-center`}
          />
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
            {busy ? "Đang gửi..." : wait > 0 ? `Gửi lại sau ${wait}s` : "Gửi lại email xác nhận"}
          </button>
        </form>

        <p className="mt-5 text-sm text-gg-muted">
          Đã xác nhận xong?{" "}
          <Link to="/login" className="font-semibold text-gg-accent hover:text-gg-text">
            Đăng nhập
          </Link>
          {" · "}
          <Link to="/register" className="font-semibold text-gg-accent hover:text-gg-text">
            Dùng email khác
          </Link>
        </p>
      </div>
    </div>
  );
}

export default VerifyEmail;
