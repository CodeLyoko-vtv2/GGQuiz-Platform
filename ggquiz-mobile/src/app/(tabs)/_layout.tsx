import { Pressable } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs, router } from "expo-router";
import { useSettings } from "../../context/SettingsContext";
import { HeaderActions } from "../../components/ui/HeaderActions";
import { t } from "../../i18n";

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (active: IconName, idle: IconName) =>
  function TabIcon({ color, focused, size }: { color: import("react-native").ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : idle} size={size} color={color} />;
  };

export default function TabsLayout() {
  const { palette: p } = useSettings();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: p.surface },
        headerTintColor: p.text,
        headerTitleStyle: { color: p.text, fontWeight: "700" },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: p.surface, borderTopColor: p.border },
        tabBarActiveTintColor: p.accentText,
        tabBarInactiveTintColor: p.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        sceneStyle: { backgroundColor: p.bg },
        headerRight: () => <HeaderActions />,
        headerLeft: () => (
          <Pressable accessibilityRole="button" accessibilityLabel={t("Tìm kiếm")} hitSlop={8} onPress={() => router.push("/search")} style={{ padding: 8, marginLeft: 6 }}>
            <Ionicons name="search" size={22} color={p.text} />
          </Pressable>
        ),
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("Đại sảnh"), tabBarIcon: icon("trophy", "trophy-outline") }} />
      <Tabs.Screen name="decks" options={{ title: t("Thẻ bài"), tabBarIcon: icon("albums", "albums-outline") }} />
      <Tabs.Screen name="exams" options={{ title: t("Bí kíp"), tabBarIcon: icon("document-text", "document-text-outline") }} />
      <Tabs.Screen name="pet" options={{ title: t("Siêu thú"), tabBarIcon: icon("paw", "paw-outline") }} />
      <Tabs.Screen name="me" options={{ title: t("Tôi"), tabBarIcon: icon("person-circle", "person-circle-outline") }} />
    </Tabs>
  );
}
