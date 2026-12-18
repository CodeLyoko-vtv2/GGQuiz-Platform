import { useState } from "react";
import { View } from "react-native";
import { changePassword, deleteAccount } from "../api/auth";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useSettings, type ModeChoice } from "../context/SettingsContext";
import { LOCALES } from "../i18n/locales";
import { passwordError } from "../domain/authForm";
import { fieldErrorText } from "../i18n/fieldErrors";
import { t } from "../i18n";
import { AppText, Title } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Screen } from "../components/ui/Screen";
import { SegmentedChips } from "../components/ui/SegmentedChips";
import { TextField } from "../components/ui/TextField";
import { useToast } from "../components/ui/Toast";
import { STYLES } from "../theme/palettes";

export default function SettingsScreen() {
  const { language, setLanguage, modeChoice, setModeChoice, style, cycleStyle } = useSettings();
  const { signOut } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmWord, setConfirmWord] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const submitPassword = async () => {
    const invalid = !current ? t("Vui lòng nhập mật khẩu hiện tại.") : fieldErrorText(passwordError(next));
    if (invalid) return setError(invalid);
    setBusy(true);
    setError("");
    try {
      await changePassword({ currentPassword: current, newPassword: next });
      setCurrent("");
      setNext("");
      toast.show(t("Đã đổi mật khẩu."), "ok");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteAccount({ password: deletePassword, confirm: confirmWord });
      await signOut();
    } catch (err) {
      setDeleteError(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const modes: { id: ModeChoice; label: string }[] = [
    { id: "system", label: t("Theo hệ thống") },
    { id: "light", label: t("Sáng") },
    { id: "dark", label: t("Tối") },
  ];

  return (
    <Screen>
      <Title>{t("Giao diện")}</Title>
      <Card style={{ gap: 10 }}>
        <AppText bold>{t("Phong cách")}</AppText>
        <SegmentedChips options={STYLES.map((s) => ({ id: s.id, label: s.name }))} value={style} onChange={() => cycleStyle()} />
        <AppText bold>{t("Sáng / Tối")}</AppText>
        <SegmentedChips options={modes} value={modeChoice} onChange={setModeChoice} />
        <AppText bold>{t("Ngôn ngữ hệ thống")}</AppText>
        <SegmentedChips options={LOCALES.map((l) => ({ id: l.code, label: l.native }))} value={language} onChange={setLanguage} />
      </Card>

      <Title>{t("Bảo mật")}</Title>
      <Card style={{ gap: 10 }}>
        <TextField testID="pw-current" label={t("Mật khẩu hiện tại")} value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <TextField testID="pw-new" label={t("Mật khẩu mới")} value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" />
        {error ? <AppText testID="pw-error" tone="danger" bold>{error}</AppText> : null}
        <Button testID="pw-submit" title={t("Đổi mật khẩu")} onPress={submitPassword} loading={busy} />
      </Card>

      <Title>{t("Xóa tài khoản")}</Title>
      <Card style={{ gap: 10 }}>
        <AppText tone="muted" size={13}>{t("Tài khoản sẽ bị xóa vĩnh viễn sau 7 ngày. Đăng nhập lại trước thời điểm đó để khôi phục.")}</AppText>
        <TextField label={t("Mật khẩu hiện tại")} value={deletePassword} onChangeText={setDeletePassword} secureTextEntry autoCapitalize="none" />
        <TextField label={t('Gõ "XÓA TÀI KHOẢN" để xác nhận')} value={confirmWord} onChangeText={setConfirmWord} autoCapitalize="characters" />
        {deleteError ? <AppText tone="danger" bold>{deleteError}</AppText> : null}
        <Button title={t("Xóa tài khoản")} variant="danger" onPress={submitDelete} loading={deleting} disabled={!deletePassword || !confirmWord} />
      </Card>
      <View style={{ height: 24 }} />
    </Screen>
  );
}
