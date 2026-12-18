import { useEffect } from "react";
import { View } from "react-native";
import { Stack, SplashScreen } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { SettingsProvider, useSettings } from "../context/SettingsContext";
import { ToastProvider, useToast } from "../components/ui/Toast";
import { AppErrorBoundary } from "../components/ui/AppErrorBoundary";
import { OfflineBanner } from "../components/ui/OfflineBanner";
import { HeaderActions } from "../components/ui/HeaderActions";
import { onReward } from "../api/client";
import { t } from "../i18n";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navigator() {
  const { palette: p, mode, ready: settingsReady } = useSettings();
  const { ready: authReady, user } = useAuth();
  const ready = settingsReady && authReady;
  const toast = useToast();

  // Thao tác vừa được thưởng XP / GGCoin (máy chủ gắn `reward` vào phản hồi): báo bằng toast như web
  useEffect(() => {
    onReward((reward) => toast.show(t("+{xp} XP · +{coin} GGCoin", { xp: reward.xp ?? 0, coin: reward.coin ?? 0 }), "ok"));
    return () => onReward(null);
  }, [toast]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;
  const signedIn = Boolean(user);
  const header = {
    headerStyle: { backgroundColor: p.surface },
    headerTintColor: p.text,
    headerTitleStyle: { color: p.text, fontWeight: "700" as const },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: p.bg },
    headerRight: () => <HeaderActions />,
  };
  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <StatusBar style={mode === "dark" ? "light" : "dark"} />
      <OfflineBanner />
      <Stack screenOptions={header}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="set/edit" options={{ title: t("Tạo bộ thẻ") }} />
          <Stack.Screen name="set/[id]/index" options={{ title: t("Bộ thẻ") }} />
          <Stack.Screen name="set/[id]/duel" options={{ title: t("Đấu Trường Bài Ma Thuật"), gestureEnabled: false }} />
          <Stack.Screen name="set/[id]/quiz" options={{ title: t("Trắc nghiệm") }} />
          <Stack.Screen name="exam/[id]/index" options={{ title: t("Bí kíp") }} />
          <Stack.Screen name="exam/[id]/take" options={{ title: t("Thi thử"), gestureEnabled: false }} />
          <Stack.Screen name="search" options={{ title: t("Tìm kiếm") }} />
          <Stack.Screen name="settings" options={{ title: t("Cài đặt") }} />
          <Stack.Screen name="notifications" options={{ title: t("Thông báo") }} />
          <Stack.Screen name="achievements" options={{ title: t("Thành tích") }} />
          <Stack.Screen name="library" options={{ title: t("Hầm ngục cổ ngữ") }} />
          <Stack.Screen name="book/[id]" options={{ title: t("Sách") }} />
          <Stack.Screen name="u/[username]" options={{ title: t("Hồ sơ") }} />
        </Stack.Protected>
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <SettingsProvider>
          <ToastProviderGate>
            <AuthProvider>
              <Navigator />
            </AuthProvider>
          </ToastProviderGate>
        </SettingsProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}

// Toast dùng theme nên phải nằm trong SettingsProvider
function ToastProviderGate({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
