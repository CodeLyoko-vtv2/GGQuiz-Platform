import { useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { router } from "expo-router";
import { Button } from "../../components/ui/Button";
import { listDecks, type ListFilter, type StudySet } from "../../api/content";
import { useRemote } from "../../hooks/useRemote";
import { useTheme } from "../../context/SettingsContext";
import { matcher } from "../../../../ggquiz-web/src/domain/textSearch.js";
import { t } from "../../i18n";
import { AppText, Title } from "../../components/ui/AppText";
import { Card } from "../../components/ui/Card";
import { SegmentedChips } from "../../components/ui/SegmentedChips";
import { TextField } from "../../components/ui/TextField";
import { EmptyView, ErrorView, LoadingView } from "../../components/ui/StateViews";

export function DeckCard({ deck }: { deck: StudySet }) {
  return (
    <Card testID={`deck-${deck.id}`} onPress={() => router.push({ pathname: "/set/[id]", params: { id: String(deck.id) } })}>
      <AppText bold size={17} numberOfLines={2}>{deck.title}</AppText>
      {deck.description ? <AppText tone="muted" size={13} numberOfLines={2}>{deck.description}</AppText> : null}
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
        <AppText tone="accent" bold size={13}>{t("{count} thẻ", { count: deck.cardCount ?? 0 })}</AppText>
        {deck.user ? <AppText tone="muted" size={13} numberOfLines={1}>@{deck.user.username}</AppText> : null}
      </View>
    </Card>
  );
}

export default function DecksScreen() {
  const p = useTheme();
  const [filter, setFilter] = useState<ListFilter>("all");
  const [query, setQuery] = useState("");
  const { data, loading, error, reload, refresh, refreshing } = useRemote(() => listDecks(filter), [filter]);

  const shown = useMemo(() => {
    const matches = matcher(query);
    return (data ?? []).filter((deck) => matches(deck.title, deck.description));
  }, [data, query]);

  const filters: { id: ListFilter; label: string }[] = [
    { id: "all", label: t("Tất cả") },
    { id: "created", label: t("Của tôi") },
    { id: "saved", label: t("Đã lưu") },
    { id: "recent", label: t("Gần đây") },
  ];

  return (
    <FlatList
      testID="deck-list"
      data={error && !data ? [] : shown}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <DeckCard deck={item} />}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 10, paddingBottom: 4 }}>
          <Title>{t("Thẻ bài ma thuật")}</Title>
          <Button testID="create-deck" title={t("Tạo bộ thẻ")} onPress={() => router.push("/set/edit")} />
          <SegmentedChips options={filters} value={filter} onChange={setFilter} />
          <TextField testID="deck-search" value={query} onChangeText={setQuery} placeholder={t("Tìm trong danh sách")} autoCapitalize="none" />
        </View>
      }
      ListEmptyComponent={loading ? <LoadingView /> : error ? <ErrorView message={error} onRetry={reload} /> : <EmptyView icon="albums-outline" title={query ? t("Không tìm thấy kết quả phù hợp.") : t("Chưa có bộ thẻ nào.")} hint={query ? undefined : t("Tạo bộ thẻ mới hoặc lưu bộ thẻ của người khác để học ở đây.")} />}
      contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={p.accent} />}
      initialNumToRender={8}
      windowSize={7}
      removeClippedSubviews
    />
  );
}
