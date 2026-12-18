import { useEffect, useState } from "react";
import { View } from "react-native";
import { Link, router } from "expo-router";
import { checkUsername, register } from "../../api/auth";
import { errorMessage } from "../../api/client";
import { dateOfBirthError, displayNameError, emailError, formatDateInput, normalizeUsername, passwordError, usernameError } from "../../domain/authForm";
import { fieldErrorText } from "../../i18n/fieldErrors";
import { passwordStrength } from "../../../../ggquiz-web/src/domain/passwordStrength.js";
import { t } from "../../i18n";
import { AuthShell } from "../../components/ui/AuthShell";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";
import { useTheme } from "../../context/SettingsContext";

function strengthLabel(id: string) {
  return { weak: t("Yếu"), fair: t("Trung bình"), good: t("Khá"), strong: t("Mạnh") }[id as "weak"] ?? "";
}

export default function RegisterScreen() {
  const p = useTheme();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [dob, setDob] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [taken, setTaken] = useState("");
  const [touched, setTouched] = useState(false);

  const cleanUsername = normalizeUsername(username);
  // Kiểm tra tên người dùng với máy chủ sau 450ms ngừng gõ; lỗi mạng thì bỏ qua (khi gửi máy chủ sẽ kiểm lại)
  useEffect(() => {
    setTaken("");
    if (usernameError(cleanUsername)) return;
    const timer = setTimeout(() => {
      checkUsername(cleanUsername)
        .then((res) => !res.available && setTaken(res.reason || t("Tên người dùng này đã được dùng.")))
        .catch(() => {});
    }, 450);
    return () => clearTimeout(timer);
  }, [cleanUsername]);

  const errors = {
    displayName: fieldErrorText(displayNameError(displayName)),
    username: fieldErrorText(usernameError(cleanUsername)) || taken,
    email: fieldErrorText(emailError(email)),
    password: fieldErrorText(passwordError(password)),
    dob: fieldErrorText(dateOfBirthError(dob)),
  };
  const strength = passwordStrength(password);

  const submit = async () => {
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return;
    setBusy(true);
    setError("");
    try {
      const res = await register({ displayName: displayName.trim(), username: cleanUsername, email: email.trim().toLowerCase(), password, dateOfBirth: dob });
      router.replace({ pathname: "/verify", params: { email: res.email } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const show = (key: keyof typeof errors) => (touched ? errors[key] : "");

  return (
    <AuthShell title={t("Đăng ký")} subtitle={t("Tạo tài khoản để bắt đầu học.")}>
      <TextField testID="reg-name" label={t("Tên hiển thị")} value={displayName} onChangeText={setDisplayName} error={show("displayName")} autoComplete="name" />
      <TextField testID="reg-username" label={t("Tên người dùng")} value={username} onChangeText={setUsername} error={show("username") || (!touched ? taken : "")} autoCapitalize="none" autoCorrect={false} hint="@" />
      <TextField testID="reg-email" label={t("Email")} value={email} onChangeText={setEmail} error={show("email")} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
      <View style={{ gap: 6 }}>
        <TextField testID="reg-password" label={t("Mật khẩu")} value={password} onChangeText={setPassword} error={show("password")} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
        {strength ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ flex: 1, height: 4, backgroundColor: i <= strength.level ? (strength.level < 2 ? p.dangerText : strength.level === 2 ? p.warnText : p.okText) : p.border }} />
            ))}
            <AppText size={12} tone="muted">{strengthLabel(strength.id)}</AppText>
          </View>
        ) : null}
      </View>
      <TextField testID="reg-dob" label={t("Ngày sinh")} value={dob} onChangeText={(v) => setDob(formatDateInput(v))} error={show("dob")} keyboardType="number-pad" placeholder="2005-08-21" maxLength={10} hint={t("Năm-tháng-ngày. Dùng để áp dụng giới hạn nạp tiền theo độ tuổi.")} />
      {error ? <AppText testID="reg-error" tone="danger" bold>{error}</AppText> : null}
      <Button testID="reg-submit" title={t("Tạo tài khoản")} onPress={submit} loading={busy} />
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 6 }}>
        <AppText tone="muted">{t("Đã có tài khoản?")}</AppText>
        <Link href="/login"><AppText tone="accent" bold>{t("Đăng nhập")}</AppText></Link>
      </View>
    </AuthShell>
  );
}
