import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, PanResponder, Pressable, useWindowDimensions } from "react-native";

type Props = {
  children: ReactNode;
  /** Vuốt phải (đã biết) hoặc trái (đang học). */
  onSwipe: (direction: "left" | "right") => void;
  /** Chạm nhẹ không kéo = lật thẻ. */
  onTap: () => void;
  disabled?: boolean;
};

/**
 * Lá bài vuốt trái/phải bằng PanResponder + Animated (native driver, không cần thư viện cử chỉ).
 * Kéo quá 28% bề rộng màn hình thì bay ra; chưa đủ thì bật về.
 */
export function SwipeCard({ children, onSwipe, onTap, disabled }: Props) {
  const { width } = useWindowDimensions();
  const [x] = useState(() => new Animated.Value(0));
  const threshold = width * 0.28;
  const live = useRef({ onSwipe, onTap, disabled, threshold, width });
  useEffect(() => {
    live.current = { onSwipe, onTap, disabled, threshold, width };
  });

  // Các hàm xử lý chỉ đọc `live.current` khi có cử chỉ (sự kiện), không phải lúc render.
  /* eslint-disable react-hooks/refs */
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_e, g) => !live.current.disabled && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: Animated.event([null, { dx: x }], { useNativeDriver: false }),
        onPanResponderRelease: (_e, g) => {
          const { threshold: limit, width: screen } = live.current;
          if (Math.abs(g.dx) > limit) {
            const direction = g.dx > 0 ? "right" : "left";
            Animated.timing(x, { toValue: (g.dx > 0 ? 1 : -1) * screen, duration: 160, useNativeDriver: false }).start(() => {
              x.setValue(0);
              live.current.onSwipe(direction);
            });
          } else {
            Animated.spring(x, { toValue: 0, useNativeDriver: false, friction: 7 }).start();
          }
        },
        onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
      }),
    [x],
  );
  /* eslint-enable react-hooks/refs */

  const rotate = x.interpolate({ inputRange: [-width, 0, width], outputRange: ["-12deg", "0deg", "12deg"] });
  return (
    <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: x }, { rotate }] }}>
      <Pressable accessibilityRole="button" testID="swipe-card" onPress={() => !live.current.disabled && live.current.onTap()}>
        {children}
      </Pressable>
    </Animated.View>
  );
}

