import { ActivityIndicator, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTheme } from "../../context/SettingsContext";
import { t } from "../../i18n";
import { AppText } from "./AppText";
import { Button } from "./Button";

export function LoadingView({ label }: { label?: string }) {
  const p = useTheme();
  return (
    <View testID="loading" style={{ flex: 1, minHeight: 160, alignItems: "center", justifyContent: "center", gap: 10 }}>
      <ActivityIndicator size="large" color={p.accent} />
      <AppText tone="muted">{label ?? t("Đang tải...")}</AppText>
    </View>
  );
}

export function EmptyView({ icon = "sparkles-outline", title, hint, action }: { icon?: keyof typeof Ionicons.glyphMap; title: string; hint?: string; action?: { title: string; onPress: () => void } }) {
  const p = useTheme();
  return (
    <View testID="empty" style={{ alignItems: "center", justifyContent: "center", padding: 28, gap: 8 }}>
      <Ionicons name={icon} size={40} color={p.muted} />
      <AppText bold size={17} style={{ textAlign: "center" }}>{title}</AppText>
      {hint ? <AppText tone="muted" style={{ textAlign: "center" }}>{hint}</AppText> : null}
      {action ? <Button title={action.title} onPress={action.onPress} variant="secondary" style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const p = useTheme();
  return (
    <View testID="error" style={{ alignItems: "center", justifyContent: "center", padding: 28, gap: 8 }}>
      <Ionicons name="cloud-offline-outline" size={40} color={p.dangerText} />
      <AppText tone="danger" bold style={{ textAlign: "center" }}>{message}</AppText>
      {onRetry ? <Button title={t("Thử lại")} onPress={onRetry} variant="secondary" style={{ marginTop: 8 }} /> : null}
    </View>
  );
}
