import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../context/SettingsContext";

type Props = {
  children: ReactNode;
  /** Cuộn cả trang (form, chi tiết). Danh sách dài dùng FlatList nên truyền scroll={false}. */
  scroll?: boolean;
  /** Bỏ khoảng trống phía trên khi đã có header của navigator. */
  noTop?: boolean;
  noBottom?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
};

/** Nền + vùng an toàn (tai thỏ, thanh điều hướng) + bàn phím không che ô nhập. */
export function Screen({ children, scroll = true, noTop = true, noBottom = false, contentStyle }: Props) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  const padding = { paddingTop: noTop ? 0 : insets.top, paddingBottom: noBottom ? 0 : insets.bottom };
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[{ padding: 16, gap: 14, flexGrow: 1 }, contentStyle]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
  );
  return (
    <KeyboardAvoidingView style={[{ flex: 1, backgroundColor: p.bg }, padding]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {body}
    </KeyboardAvoidingView>
  );
}
