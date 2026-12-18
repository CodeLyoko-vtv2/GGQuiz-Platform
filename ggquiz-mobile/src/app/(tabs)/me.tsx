import { useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { checkIn as doCheckIn, getEconomy } from "../../api/extras";
import { errorMessage } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { useRemote } from "../../hooks/useRemote";
import { useToast } from "../../components/ui/Toast";
import { t } from "../../i18n";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Screen } from "../../components/ui/Screen";
import { ProfileView } from "../../components/profile/ProfileView";

export default function MeScreen() {
  const { user, signOut, patchUser } = useAuth();
  const toast = useToast();
  const economy = useRemote(getEconomy, []);
  const [checking, setChecking] = useState(false);
  const [checkedNow, setCheckedNow] = useState(false);
  if (!user) return null;
  const coin = economy.data?.ggCoin ?? user.ggCoin;
  const checkedToday = checkedNow || Boolean(economy.data?.checkIn.checkedToday);

  const checkIn = async () => {
    setChecking(true);
    try {
      const res = await doCheckIn();
      setCheckedNow(true);
      patchUser({ ggCoin: coin + res.coin });
      toast.show(t("Điểm danh thành công: +{coin} GGCoin (chuỗi {streak} ngày)", { coin: res.coin, streak: res.streak }), "ok");
      economy.reload();
    } catch (err) {
      toast.show(errorMessage(err), "error");
    } finally {
      setChecking(false);
    }
  };
  return (
    <Screen>
      <ProfileView username={user.username} />
      <Card style={{ gap: 4 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText tone="muted">{t("Số dư")}</AppText>
          <AppText testID="me-coin" bold tone="accent">{coin} GGCoin</AppText>
        </View>
        <AppText tone="muted" size={13}>{user.email}</AppText>
        {economy.data ? (
          <View style={{ gap: 6, marginTop: 6 }}>
            <AppText tone="muted" size={13}>{t("Chuỗi điểm danh: {count} ngày", { count: economy.data.checkIn.streak })}</AppText>
            <Button testID="check-in" title={checkedToday ? t("Hôm nay đã điểm danh") : t("Điểm danh nhận {coin} GGCoin", { coin: economy.data.checkIn.dailyCoin })} onPress={checkIn} loading={checking} disabled={checkedToday} variant={checkedToday ? "secondary" : "primary"} />
          </View>
        ) : null}
      </Card>
      <Button testID="open-notifications" title={t("Thông báo")} variant="secondary" onPress={() => router.push("/notifications")} />
      <Button testID="open-settings" title={t("Cài đặt")} variant="secondary" onPress={() => router.push("/settings")} />
      <Button testID="sign-out" title={t("Đăng xuất")} variant="danger" onPress={() => void signOut()} />
    </Screen>
  );
}
