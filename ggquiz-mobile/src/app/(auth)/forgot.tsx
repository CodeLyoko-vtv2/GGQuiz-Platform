import { useState } from "react";
import { router } from "expo-router";
import { forgotPassword, resetPassword } from "../../api/auth";
import { errorMessage } from "../../api/client";
import { codeError, emailError, passwordError } from "../../domain/authForm";
import { fieldErrorText } from "../../i18n/fieldErrors";
import { t } from "../../i18n";
import { AuthShell } from "../../components/ui/AuthShell";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";

export default function ForgotScreen() {
  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const sendCode = async () => {
    const invalid = emailError(email);
    if (invalid) return setError(fieldErrorText(invalid));
    setBusy(true);
    setError("");
    try {
      const res = await forgotPassword(email);
      setInfo(res.message);
      setStep("reset");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    const invalid = codeError(code) || passwordError(password);
    if (invalid) return setError(fieldErrorText(invalid));
    setBusy(true);
    setError("");
    try {
      const res = await resetPassword({ email: email.trim(), code: code.trim(), password });
      setInfo(res.message);
      setTimeout(() => router.replace("/login"), 900);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t("Quên mật khẩu")} subtitle={step === "email" ? t("Nhập email để nhận mã đặt lại mật khẩu.") : t("Nhập mã trong email và mật khẩu mới.")}>
      <TextField testID="forgot-email" label={t("Email")} value={email} onChangeText={setEmail} editable={step === "email"} autoCapitalize="none" keyboardType="email-address" />
      {step === "reset" ? (
        <>
          <TextField testID="forgot-code" label={t("Mã xác nhận")} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} />
          <TextField testID="forgot-password" label={t("Mật khẩu mới")} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
        </>
      ) : null}
      {error ? <AppText testID="forgot-error" tone="danger" bold>{error}</AppText> : null}
      {info ? <AppText tone="ok" bold>{info}</AppText> : null}
      <Button testID="forgot-submit" title={step === "email" ? t("Gửi mã") : t("Đặt lại mật khẩu")} onPress={step === "email" ? sendCode : reset} loading={busy} />
      <Button title={t("Quay lại đăng nhập")} onPress={() => router.replace("/login")} variant="ghost" />
    </AuthShell>
  );
}
