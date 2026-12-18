import { useState } from "react";
import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { resendVerification, verifyCode } from "../../api/auth";
import { errorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { codeError } from "../../domain/authForm";
import { fieldErrorText } from "../../i18n/fieldErrors";
import { t } from "../../i18n";
import { AuthShell } from "../../components/ui/AuthShell";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";

export default function VerifyScreen() {
  const { email = "" } = useLocalSearchParams<{ email?: string }>();
  const { signIn } = useAuth();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const submit = async () => {
    const invalid = codeError(code);
    if (invalid) return setError(fieldErrorText(invalid));
    setBusy(true);
    setError("");
    try {
      await signIn(await verifyCode(String(email), code));
    } catch (err) {
      const verified = (err as { response?: { data?: { verified?: boolean } } }).response?.data?.verified;
      if (verified) router.replace("/login");
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResending(true);
    setError("");
    setInfo("");
    try {
      const res = await resendVerification(String(email));
      setInfo(res.message);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell title={t("Xác nhận email")} subtitle={t("Nhập mã gồm 6 chữ số đã gửi tới {email}.", { email: String(email) })}>
      <TextField testID="verify-code" label={t("Mã xác nhận")} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" maxLength={6} autoComplete="one-time-code" textContentType="oneTimeCode" style={{ letterSpacing: 8, fontSize: 22, textAlign: "center" }} />
      {error ? <AppText testID="verify-error" tone="danger" bold>{error}</AppText> : null}
      {info ? <AppText tone="ok" bold>{info}</AppText> : null}
      <Button testID="verify-submit" title={t("Xác nhận")} onPress={submit} loading={busy} />
      <View style={{ gap: 8 }}>
        <Button title={t("Gửi lại mã")} onPress={resend} loading={resending} variant="secondary" />
        <Button title={t("Quay lại đăng nhập")} onPress={() => router.replace("/login")} variant="ghost" />
      </View>
    </AuthShell>
  );
}
