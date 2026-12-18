import { View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { getExam } from "../../../api/content";
import { useRemote } from "../../../hooks/useRemote";
import { t } from "../../../i18n";
import { AppText, Title } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Screen } from "../../../components/ui/Screen";
import { ErrorView, LoadingView } from "../../../components/ui/StateViews";

export default function ExamDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: exam, loading, error, reload } = useRemote(() => getExam(id), [id]);
  if (loading && !exam) return <LoadingView />;
  if (error || !exam) return <ErrorView message={error || t("Không tìm thấy bí kíp.")} onRetry={reload} />;
  const count = exam.questions?.length ?? exam.questionCount ?? 0;
  return (
    <Screen>
      <Stack.Screen options={{ title: exam.title }} />
      <Title testID="exam-title">{exam.title}</Title>
      {exam.description ? <AppText tone="muted">{exam.description}</AppText> : null}
      <Card style={{ gap: 8 }}>
        <Row label={t("Số câu")} value={String(count)} />
        {exam.durationMinutes ? <Row label={t("Thời gian")} value={t("{count} phút", { count: exam.durationMinutes })} /> : null}
        {exam.subject ? <Row label={t("Môn học")} value={exam.subject} /> : null}
        {exam.grade ? <Row label={t("Khối lớp")} value={exam.grade} /> : null}
        {exam.user ? <Row label={t("Tác giả")} value={`@${exam.user.username}`} /> : null}
      </Card>
      <Button testID="start-practice" title={t("Thi thử")} disabled={!count} onPress={() => router.push({ pathname: "/exam/[id]/take", params: { id: String(exam.id) } })} />
      <AppText tone="muted" size={13}>{t("Thi thử được chấm ngay. Phòng thi trực tiếp và câu hỏi Nói/ghi âm hiện chỉ có trên web.")}</AppText>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 12 }}>
      <AppText tone="muted">{label}</AppText>
      <AppText bold style={{ flexShrink: 1, textAlign: "right" }}>{value}</AppText>
    </View>
  );
}
