import { useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { router } from "expo-router";
import { listExams, type Exam, type ListFilter } from "../../api/content";
import { useRemote } from "../../hooks/useRemote";
import { useTheme } from "../../context/SettingsContext";
import { matcher } from "../../../../ggquiz-web/src/domain/textSearch.js";
import { t } from "../../i18n";
import { AppText, Title } from "../../components/ui/AppText";
import { Card } from "../../components/ui/Card";
import { SegmentedChips } from "../../components/ui/SegmentedChips";
import { TextField } from "../../components/ui/TextField";
import { EmptyView, ErrorView, LoadingView } from "../../components/ui/StateViews";

export function ExamCard({ exam }: { exam: Exam }) {
  return (
    <Card testID={`exam-${exam.id}`} onPress={() => router.push({ pathname: "/exam/[id]", params: { id: String(exam.id) } })}>
      <AppText bold size={17} numberOfLines={2}>{exam.title}</AppText>
      <AppText tone="muted" size={13} numberOfLines={1}>{[exam.subject, exam.grade].filter(Boolean).join(" · ")}</AppText>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 4 }}>
        <AppText tone="accent" bold size={13}>{t("{count} câu", { count: exam.questionCount ?? 0 })}{exam.durationMinutes ? ` · ${t("{count} phút", { count: exam.durationMinutes })}` : ""}</AppText>
        {exam.user ? <AppText tone="muted" size={13} numberOfLines={1}>@{exam.user.username}</AppText> : null}
      </View>
    </Card>
  );
}

export default function ExamsScreen() {
  const p = useTheme();
  const [filter, setFilter] = useState<ListFilter>("all");
  const [query, setQuery] = useState("");
  const { data, loading, error, reload, refresh, refreshing } = useRemote(() => listExams(filter), [filter]);

  const shown = useMemo(() => {
    const matches = matcher(query);
    return (data ?? []).filter((exam) => matches(exam.title, exam.subject, exam.grade, exam.description));
  }, [data, query]);

  const filters: { id: ListFilter; label: string }[] = [
    { id: "all", label: t("Tất cả") },
    { id: "created", label: t("Của tôi") },
    { id: "saved", label: t("Đã lưu") },
    { id: "recent", label: t("Gần đây") },
  ];

  return (
    <FlatList
      testID="exam-list"
      data={error && !data ? [] : shown}
      keyExtractor={(item) => String(item.id)}
      renderItem={({ item }) => <ExamCard exam={item} />}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={{ gap: 10, paddingBottom: 4 }}>
          <Title>{t("Bí kíp luyện rồng")}</Title>
          <SegmentedChips options={filters} value={filter} onChange={setFilter} />
          <TextField testID="exam-search" value={query} onChangeText={setQuery} placeholder={t("Tìm trong danh sách")} autoCapitalize="none" />
        </View>
      }
      ListEmptyComponent={loading ? <LoadingView /> : error ? <ErrorView message={error} onRetry={reload} /> : <EmptyView icon="document-text-outline" title={query ? t("Không tìm thấy kết quả phù hợp.") : t("Chưa có bí kíp nào.")} />}
      contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={p.accent} />}
      initialNumToRender={8}
      windowSize={7}
      removeClippedSubviews
    />
  );
}
