import { SectionList, View } from "react-native";
import { router } from "expo-router";
import { getLibrary, type Book } from "../api/extras";
import { useRemote } from "../hooks/useRemote";
import { t } from "../i18n";
import { AppText } from "../components/ui/AppText";
import { Card } from "../components/ui/Card";
import { EmptyView, ErrorView, LoadingView } from "../components/ui/StateViews";

function BookCard({ book }: { book: Book }) {
  return (
    <Card testID={`book-${book.id}`} onPress={() => router.push({ pathname: "/book/[id]", params: { id: String(book.id) } })}>
      <AppText bold numberOfLines={2}>{book.title}</AppText>
      <AppText tone="muted" size={13}>{[book.subtitle, book.grade, book.subject].filter(Boolean).join(" · ")}</AppText>
    </Card>
  );
}

export default function LibraryScreen() {
  const { data, loading, error, reload } = useRemote(getLibrary, []);
  if (loading && !data) return <LoadingView />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  const sections = [
    ...(data?.shelves ?? []).filter((s) => s.books.length).map((s) => ({ key: String(s.id), title: s.title, data: s.books })),
    ...(data?.unshelved?.length ? [{ key: "other", title: t("Sách chưa xếp kệ"), data: data.unshelved }] : []),
  ];
  return (
    <SectionList
      testID="library-list"
      sections={sections}
      keyExtractor={(book) => String(book.id)}
      contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
      stickySectionHeadersEnabled={false}
      ListEmptyComponent={<EmptyView icon="library-outline" title={t("Chưa có sách nào.")} />}
      renderSectionHeader={({ section }) => <View style={{ paddingTop: 8 }}><AppText bold size={18}>{section.title}</AppText></View>}
      renderItem={({ item }) => <BookCard book={item} />}
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
    />
  );
}
