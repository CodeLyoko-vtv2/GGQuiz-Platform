import type { ReactNode } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "../../context/SettingsContext";

type Props = { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; testID?: string; accessibilityLabel?: string };

export function Card({ children, onPress, style, testID, accessibilityLabel }: Props) {
  const p = useTheme();
  const base: ViewStyle = { backgroundColor: p.panel, borderColor: p.border, borderWidth: 1, borderRadius: p.radius, padding: 14, gap: 6 };
  if (!onPress) return <View testID={testID} style={[base, style]}>{children}</View>;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [base, pressed && { opacity: 0.85, borderColor: p.accent }, style]}
    >
      {children}
    </Pressable>
  );
}
