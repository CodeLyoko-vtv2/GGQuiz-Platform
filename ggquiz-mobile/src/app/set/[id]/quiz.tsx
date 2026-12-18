import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { getDeck, saveQuizResult } from "../../../api/content";
import { errorMessage } from "../../../api/client";
import { accuracyOf, buildQuizQuestions } from "../../../domain/quiz";
import { useRemote } from "../../../hooks/useRemote";
import { useTheme } from "../../../context/SettingsContext";
import { t } from "../../../i18n";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Screen } from "../../../components/ui/Screen";
import { EmptyView, ErrorView, LoadingView } from "../../../components/ui/StateViews";

const buzz = (type: "Success" | "Error") => {
  if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType[type]).catch(() => {});
};

export default function QuizScreen() {
  const p = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, error, reload } = useRemote(() => getDeck(id), [id]);
  const [round, setRound] = useState(0);
  const questions = useMemo(() => (data?.cards ? buildQuizQuestions(data.cards, 0) : []), [data, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [saveText, setSaveText] = useState("");
  const saved = useRef(false);

  const finished = questions.length > 0 && index >= questions.length;
  useEffect(() => {
    if (!finished || saved.current || !data) return;
    saved.current = true;
    saveQuizResult(data.id, { score, totalQuestions: questions.length, accuracy: accuracyOf(score, questions.length) })
      .then(() => setSaveText(t("Đã lưu điểm vào bảng xếp hạng!")))
      .catch((err) => {
        saved.current = false;
        setSaveText(errorMessage(err));
      });
  }, [finished, data, score, questions.length]);

  if (loading && !data) return <LoadingView />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!questions.length) return <EmptyView icon="help-circle-outline" title={t("Bộ thẻ này chưa đủ dữ liệu để làm trắc nghiệm.")} />;

  const restart = () => {
    saved.current = false;
    setSaveText("");
    setIndex(0);
    setScore(0);
    setSelected(null);
    setRound((r) => r + 1);
  };

  if (finished) {
    return (
      <Screen>
        <View testID="quiz-result" style={{ gap: 12 }}>
          <AppText bold size={24}>{t("Kết quả")}</AppText>
          <AppText testID="quiz-score" bold size={40} tone="accent">{score}/{questions.length}</AppText>
          <AppText tone="muted">{t("Độ chính xác {value}%", { value: accuracyOf(score, questions.length) })}</AppText>
          {saveText ? <AppText size={13} tone="muted">{saveText}</AppText> : null}
          <Button title={t("Làm lại")} onPress={restart} />
          <Button title={t("Về bộ thẻ")} variant="secondary" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  const q = questions[index];
  const answered = selected !== null;
  const choose = (option: string) => {
    if (answered) return;
    setSelected(option);
    const right = option === q.correctAnswer;
    if (right) setScore((s) => s + 1);
    buzz(right ? "Success" : "Error");
  };

  return (
    <Screen>
      <AppText testID="quiz-progress" tone="muted">{t("Câu {current}/{total}", { current: index + 1, total: questions.length })} · {t("Điểm")}: {score}</AppText>
      <Card><AppText bold size={24} testID="quiz-term">{q.term}</AppText></Card>
      <View style={{ gap: 10 }}>
        {q.options.map((option, i) => {
          const right = option === q.correctAnswer;
          const mine = option === selected;
          const border = !answered ? p.border : right ? p.okText : mine ? p.dangerText : p.border;
          return (
            <Card key={`${index}-${i}`} testID={`quiz-option-${i}`} onPress={() => choose(option)} style={{ borderColor: border, borderWidth: answered && (right || mine) ? 2 : 1, minHeight: 56, justifyContent: "center" }}>
              <AppText>{option}</AppText>
            </Card>
          );
        })}
      </View>
      {answered ? <Button testID="quiz-next" title={index + 1 >= questions.length ? t("Xem kết quả") : t("Câu tiếp theo")} onPress={() => { setSelected(null); setIndex((i) => i + 1); }} /> : null}
    </Screen>
  );
}
