import { View } from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { t } from "../../i18n";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Screen } from "../../components/ui/Screen";
import { ProfileView } from "../../components/profile/ProfileView";

export default function MeScreen() {
  const { user, signOut } = useAuth();
  if (!user) return null;
  return (
    <Screen>
      <ProfileView username={user.username} />
      <Card style={{ gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText tone="muted">{t("Số dư")}</AppText>
          <AppText testID="me-coin" bold tone="accent">{user.ggCoin} GGCoin</AppText>
        </View>
        <AppText tone="muted" size={13}>{user.email}</AppText>
      </Card>
      <Button testID="open-settings" title={t("Cài đặt")} variant="secondary" onPress={() => router.push("/settings")} />
      <Button testID="sign-out" title={t("Đăng xuất")} variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}
