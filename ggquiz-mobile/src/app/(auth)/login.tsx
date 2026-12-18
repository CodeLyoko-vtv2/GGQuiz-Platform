import { useState } from "react";
import { View } from "react-native";
import { Link, router } from "expo-router";
import { login } from "../../api/auth";
import { errorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { emailError } from "../../domain/authForm";
import { fieldErrorText } from "../../i18n/fieldErrors";
import { t } from "../../i18n";
import { AuthShell } from "../../components/ui/AuthShell";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";

export default function LoginScreen() {
  const { signIn, sessionExpired } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    const invalid = emailError(email);
    if (invalid) return setError(fieldErrorText(invalid));
    if (!password) return setError(t("Vui lòng nhập mật khẩu."));
    setBusy(true);
    setError("");
    try {
      await signIn(await login(email, password));
    } catch (err) {
      const data = (err as { response?: { data?: { requiresVerification?: boolean; email?: string } } }).response?.data;
      if (data?.requiresVerification) {
        router.push({ pathname: "/verify", params: { email: data.email || email.trim() } });
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t("Đăng nhập")} subtitle={t("Chào mừng bạn quay lại GGQuiz.")}>
      {sessionExpired ? <AppText tone="warn" bold>{t("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.")}</AppText> : null}
      <TextField testID="login-email" label={t("Email")} value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" returnKeyType="next" />
      <View style={{ gap: 6 }}>
        <TextField testID="login-password" label={t("Mật khẩu")} value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
        <AppText tone="accent" bold size={13} onPress={() => setShow((v) => !v)} accessibilityRole="button">
          {show ? t("Ẩn mật khẩu") : t("Hiện mật khẩu")}
        </AppText>
      </View>
      {error ? <AppText testID="login-error" tone="danger" bold>{error}</AppText> : null}
      <Button testID="login-submit" title={t("Đăng nhập")} onPress={submit} loading={busy} />
      <Link href="/forgot" style={{ textAlign: "center" }}><AppText tone="accent" bold>{t("Quên mật khẩu?")}</AppText></Link>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
        <AppText tone="muted">{t("Chưa có tài khoản?")}</AppText>
        <Link href="/register"><AppText tone="accent" bold>{t("Đăng ký")}</AppText></Link>
      </View>
    </AuthShell>
  );
}
