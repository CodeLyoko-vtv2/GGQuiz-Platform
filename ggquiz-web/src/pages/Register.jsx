import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import api from "../api/client";
import PasswordInput from "../components/auth/PasswordInput";
import { authError, emailError, inputClass, passwordError } from "../utils/authForm";

const labelClass = "mb-1.5 block text-sm font-medium text-gg-muted";

function validate({ name, email, password, confirmPassword }) {
  const cleanName = name.replace(/\s+/g, " ").trim();
  if (cleanName.length < 2 || cleanName.length > 50) return "Tên người dùng phải từ 2 đến 50 ký tự.";
  return (
    emailError(email) ||
    passwordError(password) ||
    (password !== confirmPassword ? "Mật khẩu nhập lại không khớp." : "")
  );
}

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
    setPendingEmail("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    const invalid = validate(form);
    if (invalid) {
      setError(invalid);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await api.post(
        "/auth/register",
        { name: form.name, email: form.email.trim(), password: form.password },
        { skipAuthHandler: true }
      );
      navigate("/verify-email", { state: { email: data.email, justSent: true } });
    } catch (err) {
      setError(authError(err));
      if (err.response?.data?.requiresVerification) setPendingEmail(err.response.data.email);
    } finally {
      setLoading(false);
    }
  };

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
          <h1 className="font-display text-2xl font-bold tracking-wide text-gg-text uppercase">Tạo tài khoản</h1>
          <p className="mt-2 text-sm text-gg-muted">
            Tham gia đấu trường tri thức Esports
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="name" className={labelClass}>
              Tên người dùng
            </label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              maxLength={50}
              value={form.name}
              onChange={handleChange}
              placeholder="Nhập tên của bạn"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              placeholder="ban@email.com"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gg-muted">Dùng email thật: bạn cần mở thư để kích hoạt tài khoản.</p>
          </div>

          <div>
            <label htmlFor="password" className={labelClass}>
              Mật khẩu
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              placeholder="Tối thiểu 6 ký tự"
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className={labelClass}>
              Nhập lại mật khẩu
            </label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Nhập lại mật khẩu"
            />
          </div>

          {error ? (
            <div role="alert" className="border border-red-500/40 px-3 py-2 text-sm text-red-500">
              {error}
              {pendingEmail ? (
                <Link to="/verify-email" state={{ email: pendingEmail }} className="mt-1 block font-semibold text-gg-accent underline">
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
            {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gg-muted">
          Bạn đã có tài khoản rồi?{" "}
          <Link to="/login" className="font-semibold text-gg-accent hover:text-gg-text">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
