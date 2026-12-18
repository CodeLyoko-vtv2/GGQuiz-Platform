import { FlatList, RefreshControl, View } from "react-native";
import { router } from "expo-router";
import { getPlayers, type Player } from "../../api/content";
import { useRemote } from "../../hooks/useRemote";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/SettingsContext";
import { useState } from "react";
import { t } from "../../i18n";
import { AppText, Title } from "../../components/ui/AppText";
import { Card } from "../../components/ui/Card";
import { AgentBadge, rankName } from "../../components/ui/AgentBadge";
import { EmptyView, ErrorView, LoadingView } from "../../components/ui/StateViews";

type Period = "all" | "week";

function PlayerRow({ player, mine }: { player: Player; mine: boolean }) {
  const p = useTheme();
  return (
    <Card testID={`player-${player.username}`} onPress={() => router.push({ pathname: "/u/[username]", params: { username: player.username } })} style={{ flexDirection: "row", alignItems: "center", gap: 12, borderColor: mine ? p.accent : p.border }}>
      <AppText bold size={18} tone={player.position <= 3 ? "accent" : "muted"} style={{ width: 34, textAlign: "center" }}>#{player.position}</AppText>
      <AgentBadge name={player.displayName} rankTier={player.rankTier} />
      <View style={{ flex: 1 }}>
        <AppText bold numberOfLines={1}>{player.displayName}</AppText>
        <AppText tone="muted" size={13} numberOfLines={1}>@{player.username} · {rankName(player.rankTier)}</AppText>
      </View>
      <AppText bold tone="accent">{player.xp} XP</AppText>
    </Card>
  );
}

export default function HomeScreen() {
  const p = useTheme();
  const { user } = useAuth();
  const [period, setPeriod] = useState<Period>("all");
  const { data, loading, error, reload, refresh, refreshing } = useRemote(() => getPlayers(period), [period]);

  const tabs: { id: Period; label: string }[] = [
    { id: "all", label: t("Mọi thời đại") },
    { id: "week", label: t("Tuần này") },
  ];

  const header = (
    <View style={{ gap: 10, paddingBottom: 6 }}>
      <Title>{t("Đại sảnh huyền thoại")}</Title>
      {user ? <AppText tone="muted">{t("Xin chào {name}!", { name: user.displayName })}</AppText> : null}
      <Card testID="open-library" onPress={() => router.push("/library")} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <AppText bold>{t("Hầm ngục cổ ngữ")}</AppText>
        <AppText tone="accent" bold>{t("Xem sách")} ›</AppText>
      </Card>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {tabs.map((tab) => (
          <AppText
            key={tab.id}
            accessibilityRole="button"
            accessibilityState={{ selected: period === tab.id }}
            onPress={() => setPeriod(tab.id)}
            bold
            size={14}
            style={{ paddingVertical: 8, paddingHorizontal: 14, borderWidth: 1, borderRadius: p.radius, borderColor: period === tab.id ? p.accent : p.border, color: period === tab.id ? p.accentText : p.muted }}
          >
            {tab.label}
          </AppText>
        ))}
      </View>
      {data?.me ? (
        <View style={{ gap: 6 }}>
          <AppText tone="muted" size={13}>{t("Vị trí của bạn")}</AppText>
          <PlayerRow player={data.me} mine />
        </View>
      ) : null}
    </View>
  );

  if (loading && !data) return <LoadingView />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <FlatList
      testID="ranking-list"
      data={data?.players ?? []}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <PlayerRow player={item} mine={item.id === user?.id} />}
      ListHeaderComponent={header}
      ListEmptyComponent={<EmptyView icon="trophy-outline" title={t("Chưa có ai trên bảng xếp hạng.")} />}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={p.accent} />}
      initialNumToRender={10}
      windowSize={7}
      removeClippedSubviews
    />
  );
}
