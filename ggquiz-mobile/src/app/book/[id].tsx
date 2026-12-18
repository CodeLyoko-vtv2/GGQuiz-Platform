import { Linking, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { getBook } from "../../api/extras";
import { mediaUrl } from "../../api/baseUrl";
import { useRemote } from "../../hooks/useRemote";
import { t } from "../../i18n";
import { AppText, Title } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Screen } from "../../components/ui/Screen";
import { ErrorView, LoadingView } from "../../components/ui/StateViews";

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: book, loading, error, reload } = useRemote(() => getBook(id), [id]);
  if (loading && !book) return <LoadingView />;
  if (error || !book) return <ErrorView message={error || t("Không tìm thấy sách.")} onRetry={reload} />;
  return (
    <Screen>
      <Stack.Screen options={{ title: book.title }} />
      <Title>{book.title}</Title>
      <AppText tone="muted">{[book.subtitle, book.grade, book.subject].filter(Boolean).join(" · ")}</AppText>
      {book.pdfUrl ? <Button testID="open-pdf" title={t("Mở sách (PDF)")} onPress={() => Linking.openURL(mediaUrl(book.pdfUrl))} /> : null}
      <AppText tone="muted" size={13}>{t("Lật sách 3D và xem lời giải tương tác hiện có trên web.")}</AppText>
      {(book.units ?? []).map((unit) => (
        <Card key={unit.id} style={{ gap: 4 }}>
          <AppText bold>{unit.title}</AppText>
          {(unit.lessons ?? []).map((lesson) => (
            <View key={lesson.id} style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
              <AppText tone="muted" size={14} style={{ flex: 1 }}>{lesson.title}</AppText>
              {lesson.pdfPage ? <AppText tone="muted" size={13}>{t("Trang {value}", { value: lesson.pdfPage })}</AppText> : null}
            </View>
          ))}
        </Card>
      ))}
    </Screen>
  );
}
