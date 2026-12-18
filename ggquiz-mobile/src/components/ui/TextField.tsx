import { forwardRef } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";
import { useTheme } from "../../context/SettingsContext";

type Props = TextInputProps & { label?: string; error?: string; hint?: string };

export const TextField = forwardRef<TextInput, Props>(function TextField({ label, error, hint, style, ...rest }, ref) {
  const p = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ color: p.text, fontSize: 14, fontWeight: "600" }}>{label}</Text> : null}
      <TextInput
        ref={ref}
        placeholderTextColor={p.muted}
        style={[
          {
            minHeight: 48,
            borderWidth: 1,
            borderColor: error ? p.dangerText : p.border,
            borderRadius: p.radius,
            backgroundColor: p.surface,
            color: p.text,
            paddingHorizontal: 14,
            fontSize: 16,
          },
          style,
        ]}
        {...rest}
      />
      {error ? <Text style={{ color: p.dangerText, fontSize: 13 }}>{error}</Text> : hint ? <Text style={{ color: p.muted, fontSize: 13 }}>{hint}</Text> : null}
    </View>
  );
});
