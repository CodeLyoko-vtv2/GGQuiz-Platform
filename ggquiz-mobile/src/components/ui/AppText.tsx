import { Text, type TextProps } from "react-native";
import { useTheme } from "../../context/SettingsContext";

type Tone = "text" | "muted" | "accent" | "danger" | "ok" | "warn";
type Props = TextProps & { tone?: Tone; size?: number; bold?: boolean };

export function AppText({ tone = "text", size = 15, bold, style, ...rest }: Props) {
  const p = useTheme();
  const color = { text: p.text, muted: p.muted, accent: p.accentText, danger: p.dangerText, ok: p.okText, warn: p.warnText }[tone];
  return <Text style={[{ color, fontSize: size, fontWeight: bold ? "700" : "400", lineHeight: Math.round(size * 1.4) }, style]} {...rest} />;
}

export function Title({ children, style, ...rest }: TextProps) {
  const p = useTheme();
  return (
    <Text accessibilityRole="header" style={[{ color: p.text, fontSize: 24, fontWeight: "800", letterSpacing: 0.3 }, style]} {...rest}>
      {children}
    </Text>
  );
}
