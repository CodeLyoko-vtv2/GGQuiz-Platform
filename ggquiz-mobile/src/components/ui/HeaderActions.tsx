import { Platform, Pressable, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { nextThemeStyle, themeStyleOf, themeStylePosition, THEME_STYLES } from "../../../../shared/uiStyles.js";
import { useSettings } from "../../context/SettingsContext";
import { t } from "../../i18n";
import { useToast } from "./Toast";

/** Nút "Phong cách" (xoay vòng mọi phong cách, như web) và Sáng/Tối. */
export function HeaderActions() {
  const { palette: p, mode, cycleStyle, setModeChoice, style } = useSettings();
  const toast = useToast();
  const tap = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
  };
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      <Pressable
        testID="cycle-style"
        accessibilityRole="button"
        accessibilityLabel={t("Phong cách")}
        hitSlop={8}
        onPress={() => {
          tap();
          cycleStyle();
          const next = nextThemeStyle(style);
          toast.show(`${t("Phong cách {name}", { name: themeStyleOf(next)?.name ?? next })} (${themeStylePosition(next)}/${THEME_STYLES.length})`);
        }}
        style={{ padding: 8 }}
      >
        <Ionicons name="color-palette-outline" size={22} color={p.text} />
      </Pressable>
      <Pressable
        testID="toggle-mode"
        accessibilityRole="switch"
        accessibilityState={{ checked: mode === "dark" }}
        accessibilityLabel={t("Sáng / Tối")}
        hitSlop={8}
        onPress={() => {
          tap();
          setModeChoice(mode === "dark" ? "light" : "dark");
        }}
        style={{ padding: 8 }}
      >
        <Ionicons name={mode === "dark" ? "sunny-outline" : "moon-outline"} size={22} color={p.text} />
      </Pressable>
    </View>
  );
}
