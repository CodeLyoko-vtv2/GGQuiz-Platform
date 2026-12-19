import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import AuthShell from "../components/auth/AuthShell";
import PasswordInput from "../components/auth/PasswordInput";
import UsernameField from "../components/profile/UsernameField";
import DobFields from "../components/profile/DobFields";
import { DISPLAY_NAME_MAX, slugifyUsername, usernameFormatError } from "../domain/username";
import useUsernameAvailability from "../hooks/useUsernameAvailability";
import { AUTH_REQUEST, emailError, inputClass, isTimeout, mailRequestError, passwordError } from "../utils/authForm";
import { t } from "../i18n";
import ThematicLoader from "../components/common/ThematicLoader";

const labelClass = "mb-1.5 block text-sm font-medium text-gg-muted";

function validate({ displayName, username, dateOfBirth, email, password, confirmPassword }) {
  const length = Array.from(displayName.replace(/\s+/g, " ").trim()).length;
  if (length < 2 || length > DISPLAY_NAME_MAX) {
    return t("Tên hiển thị phải từ 2 đến {DISPLAY_NAME_MAX} ký tự.", { DISPLAY_NAME_MAX });
  }
  const birthError =
    !dateOfBirth || dateOfBirth < "1900-01-01" || new Date(dateOfBirth) > new Date()
      ? t("Vui lòng nhập ngày sinh hợp lệ.")
      : "";
  return (
    usernameFormatError(username) ||
    birthError ||
    emailError(email) ||
    passwordError(password) ||
    (password !== confirmPassword ? t("Mật khẩu nhập lại không khớp.") : "")
  );
}

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    confirmPassword: "",
    dateOfBirth: "",
    isDobPublic: false,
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

  const setField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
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
          dateOfBirth: form.dateOfBirth,
          isDobPublic: form.isDobPublic,
        },
        AUTH_REQUEST
      );
      const sendUnconfirmed = Boolean(data.mailUnconfirmed);
      navigate("/verify-email", { state: { email: data.email, justSent: !sendUnconfirmed, sendUnconfirmed } });
    } catch (err) {
      setError(mailRequestError(err));
      // Quá thời hạn thì tài khoản có thể đã được tạo: cho đường sang trang xác nhận
      if (isTimeout(err)) setPendingEmail(form.email.trim());
      else if (err.response?.data?.requiresVerification) setPendingEmail(err.response.data.email);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell code="REGISTER" title={t("Tạo tài khoản")} subtitle={t("Bắt đầu hành trình học ngoại ngữ của bạn")}>
        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="displayName" className={labelClass}>
              {t("Tên hiển thị")}
            </label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              autoComplete="name"
              maxLength={DISPLAY_NAME_MAX}
              value={form.displayName}
              onChange={handleChange}
              placeholder={t("Nguyễn Văn A")}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gg-muted">
              {t("Hiện trên trang cá nhân, bộ thẻ và bí kíp. Có thể trùng với người khác.")}
            </p>
          </div>

          <UsernameField
            id="username"
            value={username}
            onChange={handleUsername}
            availability={availability}
            labelClassName="block text-sm font-medium text-gg-muted"
          />

          <DobFields
            id="dateOfBirth"
            value={form.dateOfBirth}
            onChange={(value) => setField("dateOfBirth", value)}
            isPublic={form.isDobPublic}
            onPublicChange={(value) => setField("isDobPublic", value)}
            inputClassName={inputClass}
            labelClassName={labelClass}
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
            <p className="mt-1 text-xs text-gg-muted">{t("Dùng email thật: bạn cần mở thư để kích hoạt tài khoản.")}</p>
          </div>

          <div>
            <label htmlFor="password" className={labelClass}>
              {t("Mật khẩu")}
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange}
              placeholder={t("Tối thiểu 6 ký tự")}
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className={labelClass}>
              {t("Nhập lại mật khẩu")}
            </label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder={t("Nhập lại mật khẩu")}
            />
          </div>

          {error ? (
            <div role="alert" className="border border-red-500/40 px-3 py-2 text-sm text-red-500">
              {error}
              {pendingEmail ? (
                <Link to="/verify-email" state={{ email: pendingEmail }} className="mt-1 block font-semibold text-gg-accent underline">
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
            {loading ? t("Đang tạo tài khoản...") : t("Đăng ký")}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gg-muted">
          {t("Bạn đã có tài khoản rồi?")}{" "}
          <Link to="/login" className="font-semibold text-gg-accent hover:text-gg-text">
            {t("Đăng nhập")}
          </Link>
        </p>
    </AuthShell>
  );
}

export default Register;
