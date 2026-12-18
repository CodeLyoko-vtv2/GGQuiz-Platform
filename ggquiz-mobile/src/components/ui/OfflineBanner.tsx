import { useEffect, useState } from "react";
import { View } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { useTheme } from "../../context/SettingsContext";
import { t } from "../../i18n";
import { AppText } from "./AppText";

/** Dải cảnh báo khi điện thoại mất mạng; biến mất khi có mạng lại. */
export function OfflineBanner() {
  const p = useTheme();
  const [offline, setOffline] = useState(false);
  useEffect(() => NetInfo.addEventListener((state) => setOffline(state.isConnected === false || state.isInternetReachable === false)), []);
  if (!offline) return null;
  return (
    <View testID="offline-banner" accessibilityRole="alert" style={{ backgroundColor: p.warnText, paddingVertical: 6, paddingHorizontal: 12 }}>
      <AppText size={13} bold style={{ color: p.bg, textAlign: "center" }}>
        {t("Bạn đang ngoại tuyến. Một số mục sẽ chưa cập nhật.")}
      </AppText>
    </View>
  );
}
