import { View } from "react-native";
import { router } from "expo-router";
import { getProgress, getProfile } from "../../api/content";
import { useRemote } from "../../hooks/useRemote";
import { useTheme } from "../../context/SettingsContext";
import { rankProgress } from "../../domain/rankProgress";
import { t } from "../../i18n";
import { AgentBadge, rankName } from "../ui/AgentBadge";
import { AppText } from "../ui/AppText";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ErrorView, LoadingView } from "../ui/StateViews";
import { DeckCard } from "../../app/(tabs)/decks";

/** Hồ sơ công khai của một người: hạng, XP, vị trí trên bảng và các bộ thẻ công khai. Dùng cho tab "Tôi" và /u/:username. */
export function ProfileView({ username }: { username: string }) {
  const p = useTheme();
  const profile = useRemote(() => getProfile(username), [username]);
  const progress = useRemote(() => getProgress(username), [username]);

  if ((profile.loading || progress.loading) && !profile.data) return <LoadingView />;
  if (profile.error && !profile.data) return <ErrorView message={profile.error} onRetry={profile.reload} />;
  const user = profile.data?.user;
  if (!user) return null;
  const xp = progress.data?.xp ?? user.xp ?? 0;
  const tier = progress.data?.rankTier ?? user.rankTier;
  const rank = rankProgress(xp);

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <AgentBadge name={user.displayName} rankTier={tier} size={64} />
        <View style={{ flex: 1 }}>
          <AppText testID="profile-name" bold size={22} numberOfLines={2}>{user.displayName}</AppText>
          <AppText tone="muted">@{user.username}</AppText>
        </View>
      </View>
      <Card style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText bold>{rankName(tier)}</AppText>
          <AppText testID="profile-xp" tone="accent" bold>{xp} XP</AppText>
        </View>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(rank.ratio * 100) }} style={{ height: 8, backgroundColor: p.border, borderRadius: p.radius }}>
          <View style={{ width: `${Math.round(rank.ratio * 100)}%`, height: 8, backgroundColor: p.accent, borderRadius: p.radius }} />
        </View>
        <AppText tone="muted" size={13}>{rank.next ? t("Còn {value} XP nữa để lên {rank}", { value: rank.remaining, rank: rankName(rank.next.id) }) : t("Bạn đã đạt hạng cao nhất!")}</AppText>
        {progress.data?.position ? <AppText tone="muted" size={13}>{t("Hạng #{value} toàn máy chủ", { value: progress.data.position })}</AppText> : null}
      </Card>
      <Button testID="profile-achievements" title={t("Thành tích")} variant="secondary" onPress={() => router.push({ pathname: "/achievements", params: { username: user.username } })} />
      {profile.data?.studySets?.length ? (
        <View style={{ gap: 10 }}>
          <AppText bold size={18}>{t("Bộ thẻ công khai")}</AppText>
          {profile.data.studySets.map((deck) => <DeckCard key={deck.id} deck={deck} />)}
        </View>
      ) : null}
    </View>
  );
}
