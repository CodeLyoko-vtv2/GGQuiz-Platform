import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import api from "../api/client";
import PasswordInput from "../components/auth/PasswordInput";
import UsernameField from "../components/profile/UsernameField";
import { DISPLAY_NAME_MAX, slugifyUsername, usernameFormatError } from "../domain/username";
import useUsernameAvailability from "../hooks/useUsernameAvailability";
import { authError, emailError, inputClass, passwordError } from "../utils/authForm";

const labelClass = "mb-1.5 block text-sm font-medium text-gg-muted";

function validate({ displayName, username, email, password, confirmPassword }) {
  const length = Array.from(displayName.replace(/\s+/g, " ").trim()).length;
  if (length < 2 || length > DISPLAY_NAME_MAX) {
    return `Tên hiển thị phải từ 2 đến ${DISPLAY_NAME_MAX} ký tự.`;
  }
  return (
    usernameFormatError(username) ||
    emailError(email) ||
    passwordError(password) ||
    (password !== confirmPassword ? "Mật khẩu nhập lại không khớp." : "")
  );
}

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  // Chưa tự gõ username thì lấy gợi ý từ tên hiển thị, không có thì từ tiền tố email
  const [typed, setTyped] = useState(null);
  const [replacement, setReplacement] = useState({ base: "", value: "" });
  const fromName = slugifyUsername(form.displayName);
  const fromEmail = slugifyUsername(form.email.split("@")[0]);
  const base = [fromName, fromEmail].find((slug) => slug.length >= 3) || "";
  const username = typed ?? (replacement.base === base ? replacement.value : base);
  const availability = useUsernameAvailability(username);

  // Gợi ý tự động bị trùng thì đổi sang tên còn trống mà máy chủ đề xuất
  if (typed === null && availability.status === "taken" && availability.suggestion) {
    setReplacement({ base, value: availability.suggestion });
  }

  const handleUsername = (value) => {
    setTyped(value);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setError("");
    setPendingEmail("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    const invalid =
      validate({ ...form, username }) ||
      (availability.status === "taken" ? availability.message : "");
    if (invalid) {
      setError(invalid);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data } = await api.post(
        "/auth/register",
        {
          displayName: form.displayName,
          username,
          email: form.email.trim(),
          password: form.password,
        },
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
            <label htmlFor="displayName" className={labelClass}>
              Tên hiển thị
            </label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              autoComplete="name"
              maxLength={DISPLAY_NAME_MAX}
              value={form.displayName}
              onChange={handleChange}
              placeholder="Nguyễn Văn A"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gg-muted">
              Hiện trên trang cá nhân, học phần và đề thi. Có thể trùng với người khác.
            </p>
          </div>

          <UsernameField
            id="username"
            value={username}
            onChange={handleUsername}
            availability={availability}
            labelClassName="block text-sm font-medium text-gg-muted"
          />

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
