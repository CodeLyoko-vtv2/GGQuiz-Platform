import { ScrollView } from "react-native";
import { useTheme } from "../../context/SettingsContext";
import { AppText } from "./AppText";

export function SegmentedChips<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  const p = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>
      {options.map((option) => (
        <AppText
          key={option.id}
          testID={`chip-${option.id}`}
          accessibilityRole="button"
          accessibilityState={{ selected: value === option.id }}
          onPress={() => onChange(option.id)}
          bold
          size={14}
          style={{ paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderRadius: p.radius, borderColor: value === option.id ? p.accent : p.border, color: value === option.id ? p.accentText : p.muted }}
        >
          {option.label}
        </AppText>
      ))}
    </ScrollView>
  );
}
