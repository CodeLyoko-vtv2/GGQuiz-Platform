import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../context/SettingsContext";
import { t } from "../../i18n";
import { AppText, Title } from "./AppText";
import { HeaderActions } from "./HeaderActions";
import { Screen } from "./Screen";

/** Khung chung của các màn hình tài khoản: tên GGQuiz, câu định vị, nút phong cách / sáng-tối. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen contentStyle={{ paddingTop: insets.top + 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ backgroundColor: p.accent, borderRadius: p.radius, paddingHorizontal: 8, paddingVertical: 4 }}>
            <AppText bold size={18} style={{ color: p.onAccent, letterSpacing: 1 }}>GG</AppText>
          </View>
          <AppText bold size={20} style={{ letterSpacing: 1 }}>Quiz</AppText>
        </View>
        <HeaderActions />
      </View>
      <AppText tone="muted" size={13}>{t("Nền tảng học ngoại ngữ đa tiện ích cho mọi người học")}</AppText>
      <View style={{ height: 8 }} />
      <Title>{title}</Title>
      {subtitle ? <AppText tone="muted">{subtitle}</AppText> : null}
      <View style={{ gap: 14, marginTop: 6 }}>{children}</View>
    </Screen>
  );
}
