import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api, { saveAuthSession } from "../api/client";
import ForgotPasswordModal from "../components/auth/ForgotPasswordModal";
import AuthShell from "../components/auth/AuthShell";
import PasswordInput from "../components/auth/PasswordInput";
import { useUserSettings } from "../context/UserSettingsContext";
import { AUTH_REQUEST, authError, inputClass, safeNextPath } from "../utils/authForm";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";

const VERIFY_MESSAGES = {
  get invalid() { return t("Liên kết xác nhận không hợp lệ hoặc đã được dùng."); },
  get missing() { return t("Liên kết xác nhận không hợp lệ."); },
  get expired() { return t("Liên kết xác nhận đã quá 24 giờ. Hãy đăng nhập rồi mở trang xác nhận để gửi lại thư."); },
  get banned() { return t("Tài khoản đã bị khóa."); },
  get error() { return t("Có lỗi khi xác nhận email. Vui lòng thử lại."); },
};

function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { applyUser } = useUserSettings();
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [forgot, setForgot] = useState(false);

  useEffect(() => {
    const message = VERIFY_MESSAGES[searchParams.get("verify")];
    if (message) toast.error(message, { id: "verify-result" });
  }, [searchParams]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
    setPendingEmail("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!form.email.trim() || !form.password) {
      setError(t("Vui lòng nhập email và mật khẩu."));
      return;
    }
    setLoading(true);
    setError("");
    setPendingEmail("");

    try {
      const { data } = await api.post(
        "/auth/login",
        { email: form.email.trim(), password: form.password },
        AUTH_REQUEST
      );

      saveAuthSession({ token: data.token, user: data.user });
      const { theme, language, ...account } = data.user;
      applyUser(account);
      // Đăng nhập trong 7 ngày sau khi yêu cầu xóa tài khoản thì máy chủ hủy yêu cầu đó
      if (data.restored) toast.success(t("Đăng nhập thành công. Tài khoản của bạn đã được khôi phục."), { duration: 6000 });
      else toast.success(t("Đăng nhập thành công!"));
      navigate(safeNextPath(searchParams.get("next")), { replace: true });
    } catch (err) {
      setError(authError(err));
      if (err.response?.data?.requiresVerification) setPendingEmail(err.response.data.email);
    } finally {
      setLoading(false);
    }
  };

  const next = searchParams.get("next");

  return (
    <AuthShell code="LOGIN" title={t("Đăng nhập")} subtitle={t("Tiếp tục hành trình chinh phục kiến thức")}>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-gg-muted">
              Email
            </label>
            {/* type="text": tài khoản cũ có thể không phải địa chỉ email chuẩn */}
            <input
              id="email"
              name="email"
              type="text"
              inputMode="email"
              autoComplete="username"
              value={form.email}
              onChange={handleChange}
              placeholder="ban@email.com"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-gg-muted">
              {t("Mật khẩu")}
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              placeholder={t("Nhập mật khẩu")}
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setForgot(true)}
                className="text-sm font-medium text-gg-accent hover:text-gg-text"
              >
                {t("Quên mật khẩu?")}
              </button>
            </div>
          </div>

          {error ? (
            <div role="alert" className="border border-red-500/40 px-3 py-2 text-sm text-red-500">
              {error}
              {pendingEmail ? (
                <Link
                  to="/verify-email"
                  state={{ email: pendingEmail }}
                  className="mt-1 block font-semibold text-gg-accent underline"
                >
                  {t("Nhập mã hoặc gửi lại thư xác nhận")}
                </Link>
              ) : null}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="gg-btn-primary mt-2 w-full px-4 py-3 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? <ThematicLoader size="inline" /> : null}
            {loading ? t("Đang đăng nhập...") : t("Đăng nhập")}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gg-muted">
          {t("Mới sử dụng GGQuiz?")}{" "}
          <Link to={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-gg-accent hover:text-gg-text">
            {t("Tạo tài khoản")}
          </Link>
        </p>

      {forgot ? (
        <ForgotPasswordModal
          initialEmail={form.email.includes("@") ? form.email : ""}
          onClose={() => setForgot(false)}
          onDone={(email) => {
            setForgot(false);
            setError("");
            setForm({ email, password: "" });
            document.getElementById("password")?.focus();
          }}
        />
      ) : null}
    </AuthShell>
  );
}

export default Login;
