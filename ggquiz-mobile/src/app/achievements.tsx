import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { getAchievements } from "../api/extras";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/SettingsContext";
import { BADGES, MILESTONE_GROUPS, ALL_ACHIEVEMENTS, doneCount, rowsOf, type AchievementRow, type Rarity } from "../domain/achievements";
import { achievementDescription, achievementName, rarityName } from "../domain/achievementLabels";
import { useRemote } from "../hooks/useRemote";
import { intlLocale, t } from "../i18n";
import { AppText, Title } from "../components/ui/AppText";
import { Card } from "../components/ui/Card";
import { Screen } from "../components/ui/Screen";
import { ErrorView, LoadingView } from "../components/ui/StateViews";

// Độ hiếm cố định màu như web (không đổi theo phong cách)
const RARITY_COLOR: Record<Rarity, string> = { bronze: "#b8763d", silver: "#9aa7b5", gold: "#d9a520", diamond: "#35b6e8", legend: "#d83ad0" };

const formatDay = (iso: string) => new Date(iso).toLocaleDateString(intlLocale(), { day: "2-digit", month: "2-digit", year: "numeric" });

function Bar({ ratio, color }: { ratio: number; color: string }) {
  const p = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }} style={{ height: 6, backgroundColor: p.border, borderRadius: p.radius }}>
      <View style={{ width: `${Math.round(ratio * 100)}%`, height: 6, backgroundColor: color, borderRadius: p.radius }} />
    </View>
  );
}

function BadgeCard({ row }: { row: AchievementRow }) {
  const color = RARITY_COLOR[row.item.rarity];
  return (
    <Card testID={`ach-${row.item.key}`} style={{ opacity: row.done ? 1 : 0.8, borderColor: row.done ? color : undefined }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
        <AppText bold style={{ flex: 1 }}>{achievementName(row.item)}</AppText>
        <AppText bold size={12} style={{ color }}>{rarityName(row.item.rarity)}</AppText>
      </View>
      <AppText tone="muted" size={13}>{achievementDescription(row.item)}</AppText>
      {row.done ? (
        <AppText tone="ok" size={13} bold>{row.unlockedAt ? t("Đã mở ngày {date}", { date: formatDay(row.unlockedAt) }) : t("Đã đạt")}</AppText>
      ) : (
        <>
          <Bar ratio={row.progress / row.item.goal} color={color} />
          <AppText tone="muted" size={12}>{row.progress}/{row.item.goal}</AppText>
        </>
      )}
    </Card>
  );
}

function GroupCard({ title, description, rows }: { title: string; description: string; rows: AchievementRow[] }) {
  const p = useTheme();
  const next = rows.find((row) => !row.done);
  const color = RARITY_COLOR[(next ?? rows[rows.length - 1]).item.rarity];
  const best = Math.max(...rows.map((row) => row.progress));
  return (
    <Card testID={`group-${rows[0].item.group}`}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <AppText bold>{title}</AppText>
        <AppText tone="muted" size={13}>{doneCount(rows)}/{rows.length}</AppText>
      </View>
      <AppText tone="muted" size={13}>{description}</AppText>
      {next ? <Bar ratio={next.progress / next.item.goal} color={color} /> : null}
      <AppText tone={next ? "muted" : "ok"} size={12}>
        {next ? t("Mốc kế tiếp: {done}/{goal}", { done: best, goal: next.item.goal }) : t("Đã đạt mọi mốc")}
      </AppText>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {rows.map((row) => (
          <AppText
            key={row.item.key}
            size={12}
            bold
            style={{ paddingVertical: 3, paddingHorizontal: 8, borderWidth: 1, borderRadius: p.radius, borderColor: row.done ? RARITY_COLOR[row.item.rarity] : p.border, color: row.done ? RARITY_COLOR[row.item.rarity] : p.muted }}
          >
            {row.item.goal}
          </AppText>
        ))}
      </View>
    </Card>
  );
}

export default function AchievementsScreen() {
  const { username: param } = useLocalSearchParams<{ username?: string }>();
  const { user } = useAuth();
  const username = param || user?.username || "";
  const { data, loading, error, reload } = useRemote(() => getAchievements(username), [username]);
  if (loading && !data) return <LoadingView />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  const all = rowsOf(ALL_ACHIEVEMENTS, data);
  const badges = rowsOf(BADGES, data);
  return (
    <Screen>
      <Title>{data.isOwner ? t("Thành tích của bạn") : t("Thành tích của {name}", { name: data.user.displayName })}</Title>
      <Card>
        <AppText testID="ach-summary" bold size={18}>{t("Đã mở {done}/{total} thành tích", { done: doneCount(all), total: all.length })}</AppText>
        <AppText tone="muted" size={13}>
          {t("Chuỗi ngày: {day} (cao nhất {best})", { day: data.streaks.day, best: data.best.day })} · {t("Chuỗi tuần: {week} (cao nhất {best})", { week: data.streaks.week, best: data.best.week })}
        </AppText>
      </Card>
      <AppText bold size={18}>{t("Huy hiệu")}</AppText>
      {badges.map((row) => <BadgeCard key={row.item.key} row={row} />)}
      <AppText bold size={18} style={{ marginTop: 6 }}>{t("Cột mốc")}</AppText>
      {MILESTONE_GROUPS.map((group) => {
        const rows = rowsOf(group.items, data);
        return <GroupCard key={group.id} title={t(group.title)} description={t(group.items[0].description, { count: "N" })} rows={rows} />;
      })}
    </Screen>
  );
}
