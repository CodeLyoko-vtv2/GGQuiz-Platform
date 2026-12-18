import { useEffect, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { searchAll, type SearchResults } from "../api/content";
import { errorMessage } from "../api/client";
import { t } from "../i18n";
import { AppText } from "../components/ui/AppText";
import { Card } from "../components/ui/Card";
import { Screen } from "../components/ui/Screen";
import { TextField } from "../components/ui/TextField";
import { AgentBadge } from "../components/ui/AgentBadge";
import { EmptyView, ErrorView, LoadingView } from "../components/ui/StateViews";
import { DeckCard } from "./(tabs)/decks";
import { ExamCard } from "./(tabs)/exams";

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Chờ 350ms sau khi ngừng gõ; kết quả cũ bị hủy khi gõ tiếp (AbortController) để không ghi đè kết quả mới
  useEffect(() => {
    const q = query.trim();
    setError("");
    if (!q) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchAll(q, controller.signal)
        .then((res) => setData(res))
        .catch((err) => {
          if (controller.signal.aborted || err?.code === "ERR_CANCELED") return;
          setError(errorMessage(err));
        })
        .finally(() => !controller.signal.aborted && setLoading(false));
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const users = data?.results.users?.items ?? [];
  const sets = data?.results.sets?.items ?? [];
  const exams = data?.results.exams?.items ?? [];
  const nothing = Boolean(data) && !users.length && !sets.length && !exams.length;

  return (
    <Screen>
      <TextField testID="search-input" value={query} onChangeText={setQuery} placeholder={t("Tìm người dùng, bộ thẻ, bí kíp")} autoFocus autoCapitalize="none" returnKeyType="search" />
      {loading ? <LoadingView /> : error ? <ErrorView message={error} /> : nothing ? <EmptyView icon="search-outline" title={t("Không tìm thấy kết quả phù hợp.")} /> : !query.trim() ? <EmptyView icon="search-outline" title={t("Nhập từ khóa để tìm kiếm.")} /> : null}
      {users.length ? <AppText bold size={17}>{t("Người dùng")}</AppText> : null}
      {users.map((u) => (
        <Card key={u.id} testID={`user-${u.username}`} onPress={() => router.push({ pathname: "/u/[username]", params: { username: u.username } })} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <AgentBadge name={u.displayName} rankTier={u.rankTier} />
          <View style={{ flex: 1 }}>
            <AppText bold numberOfLines={1}>{u.displayName}</AppText>
            <AppText tone="muted" size={13}>@{u.username}</AppText>
          </View>
        </Card>
      ))}
      {sets.length ? <AppText bold size={17}>{t("Bộ thẻ")}</AppText> : null}
      {sets.map((deck) => <DeckCard key={deck.id} deck={deck} />)}
      {exams.length ? <AppText bold size={17}>{t("Bí kíp")}</AppText> : null}
      {exams.map((exam) => <ExamCard key={exam.id} exam={exam} />)}
    </Screen>
  );
}
