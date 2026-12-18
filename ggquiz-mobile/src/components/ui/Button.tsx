import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from "react-native";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
import { useTheme } from "../../context/SettingsContext";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Button({ title, onPress, variant = "primary", loading, disabled, style, testID }: Props) {
  const p = useTheme();
  const off = disabled || loading;
  const colors = {
    primary: { bg: p.accent, fg: p.onAccent, border: p.accent },
    secondary: { bg: p.surface, fg: p.text, border: p.border },
    ghost: { bg: "transparent", fg: p.accentText, border: "transparent" },
    danger: { bg: "transparent", fg: p.dangerText, border: p.dangerText },
  }[variant];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={() => {
        if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: 48,
          paddingHorizontal: 18,
          borderRadius: p.radius,
          borderWidth: 1,
          backgroundColor: colors.bg,
          borderColor: colors.border,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
          opacity: off ? 0.55 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={colors.fg} /> : null}
      <Text style={{ color: colors.fg, fontSize: 16, fontWeight: "700", letterSpacing: 0.3 }}>{title}</Text>
    </Pressable>
  );
}
