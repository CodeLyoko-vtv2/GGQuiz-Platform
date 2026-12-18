import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../context/SettingsContext";
import { AppText } from "./AppText";

type ToastApi = { show: (text: string, tone?: "info" | "error" | "ok") => void };
const Ctx = createContext<ToastApi>({ show: () => {} });

/** Thông báo nổi ngắn (thay react-hot-toast của web). Không chặn thao tác. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  const [item, setItem] = useState<{ text: string; tone: string } | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback(
    (text: string, tone: "info" | "error" | "ok" = "info") => {
      if (timer.current) clearTimeout(timer.current);
      setItem({ text, tone });
      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setItem(null));
      }, 2600);
    },
    [opacity],
  );
  const api = useMemo(() => ({ show }), [show]);
  const border = item?.tone === "error" ? p.dangerText : item?.tone === "ok" ? p.okText : p.accent;
  return (
    <Ctx.Provider value={api}>
      {children}
      {item ? (
        <Animated.View pointerEvents="none" style={{ position: "absolute", left: 16, right: 16, bottom: insets.bottom + 76, opacity }}>
          <View testID="toast" accessibilityLiveRegion="polite" style={{ backgroundColor: p.panel, borderColor: border, borderWidth: 1, borderRadius: p.radius, padding: 12 }}>
            <AppText bold size={14}>{item.text}</AppText>
          </View>
        </Animated.View>
      ) : null}
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
