import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import api, { saveAuthSession } from "../api/client";
import ForgotPasswordModal from "../components/auth/ForgotPasswordModal";
import PasswordInput from "../components/auth/PasswordInput";
import { useUserSettings } from "../context/UserSettingsContext";
import { authError, inputClass, safeNextPath } from "../utils/authForm";

const VERIFY_MESSAGES = {
  invalid: "Liên kết xác nhận không hợp lệ hoặc đã được dùng.",
  missing: "Liên kết xác nhận không hợp lệ.",
  expired: "Liên kết xác nhận đã quá 24 giờ. Hãy đăng nhập rồi bấm gửi lại email.",
  banned: "Tài khoản đã bị khóa.",
  error: "Có lỗi khi xác nhận email. Vui lòng thử lại.",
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
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }
    setLoading(true);
    setError("");
    setPendingEmail("");

    try {
      const { data } = await api.post(
        "/auth/login",
        { email: form.email.trim(), password: form.password },
        { skipAuthHandler: true }
      );

      saveAuthSession({ token: data.token, user: data.user });
      const { theme, language, ...account } = data.user;
      applyUser(account);
      toast.success("Đăng nhập thành công!");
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
    <div className="flex min-h-screen items-center justify-center bg-gg-bg px-4 py-10">
      <div className="gg-card relative w-full max-w-md p-8">
        <Link
          to="/"
          aria-label="Quay về trang chủ"
          className="gg-cut-sm absolute top-4 right-4 flex h-9 w-9 items-center justify-center text-gg-muted transition hover:border hover:border-gg-accent hover:text-gg-text"
        >
          <X className="h-5 w-5" />
        </Link>

        <div className="mb-8 text-center">
          <p className="mb-2 font-display text-xs font-bold tracking-[0.25em] text-[#8E97FD] uppercase">
            GGQuiz
          </p>
          <h1 className="font-display text-2xl font-bold tracking-wide text-gg-text uppercase">Đăng nhập</h1>
          <p className="mt-2 text-sm text-gg-muted">
            Tiếp tục hành trình chinh phục kiến thức
          </p>
        </div>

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
              Mật khẩu
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Nhập mật khẩu"
            />
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setForgot(true)}
                className="text-sm font-medium text-gg-accent hover:text-gg-text"
              >
                Quên mật khẩu?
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
                  Gửi lại email xác nhận
                </Link>
              ) : null}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="gg-btn-primary mt-2 w-full px-4 py-3 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gg-muted">
          Mới sử dụng GGQuiz?{" "}
          <Link to={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-gg-accent hover:text-gg-text">
            Tạo tài khoản
          </Link>
        </p>
      </div>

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
    </div>
  );
}

export default Login;
