import { useEffect, useRef, useState } from "react";
import { Alert, Platform, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { getExam, submitPractice, type ExamQuestion, type PracticeResult } from "../../../api/content";
import { errorMessage } from "../../../api/client";
import { answersPayload, isChoiceQuestion, isUnsupportedOnMobile, unansweredIds } from "../../../domain/examTaking";
import { useRemote } from "../../../hooks/useRemote";
import { useTheme } from "../../../context/SettingsContext";
import { t } from "../../../i18n";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Screen } from "../../../components/ui/Screen";
import { TextField } from "../../../components/ui/TextField";
import { ErrorView, LoadingView } from "../../../components/ui/StateViews";

function Question({ q, number, value, onChange, result, comment }: { q: ExamQuestion; number: number; value: string; onChange: (v: string) => void; result?: PracticeResult["result"]["questions"][string]; comment?: string }) {
  const p = useTheme();
  const graded = Boolean(result);
  return (
    <Card testID={`question-${q.id}`} style={{ gap: 10 }}>
      <AppText tone="muted" size={13} bold>{t("Câu {value}", { value: number })}</AppText>
      {q.passage ? <AppText size={14} tone="muted">{q.passage}</AppText> : null}
      <AppText bold size={16}>{q.prompt}</AppText>
      {q.audioUrl ? <AppText tone="warn" size={13}>{t("Câu này có âm thanh. Hãy nghe trên web; bạn vẫn có thể chọn đáp án.")}</AppText> : null}
      {isUnsupportedOnMobile(q) ? (
        <AppText tone="warn">{t("Câu Nói cần micro nên chỉ làm được trên web.")}</AppText>
      ) : isChoiceQuestion(q) ? (
        q.options.map((option) => {
          const mine = value.toUpperCase() === option.key.toUpperCase();
          return (
            <Card key={option.key} testID={`q${q.id}-opt-${option.key}`} onPress={graded ? undefined : () => onChange(option.key)} style={{ borderColor: mine ? p.accent : p.border, borderWidth: mine ? 2 : 1, flexDirection: "row", gap: 8 }}>
              <AppText bold>{option.key}.</AppText>
              <AppText style={{ flex: 1 }}>{option.text}</AppText>
            </Card>
          );
        })
      ) : (
        <TextField testID={`q${q.id}-text`} value={value} onChangeText={onChange} editable={!graded} multiline placeholder={t("Nhập câu trả lời")} style={{ minHeight: 80, textAlignVertical: "top", paddingTop: 12 }} />
      )}
      {graded ? (
        <AppText testID={`q${q.id}-verdict`} tone={result?.isCorrect ? "ok" : result?.isCorrect === false ? "danger" : "warn"} bold>
          {result?.isCorrect ? t("Đúng") : result?.isCorrect === false ? t("Chưa đúng") : t("Đã chấm bởi Siêu thú")}
          {result?.earned != null ? ` · ${Math.round((result.earned ?? 0) * 100) / 100}/${Math.round((result.maxScore ?? 0) * 100) / 100}` : ""}
        </AppText>
      ) : null}
      {graded && comment ? <AppText size={13} tone="muted">{comment}</AppText> : null}
      {graded && q.explanation ? <AppText size={13}>{q.explanation}</AppText> : null}
    </Card>
  );
}

export default function TakeExam() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: exam, loading, error, reload } = useRemote(() => getExam(id), [id]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [graded, setGraded] = useState<PracticeResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const submitRef = useRef<() => void>(() => {});

  const questions = exam?.questions ?? [];

  const doSubmit = async () => {
    if (!exam || busy) return;
    setBusy(true);
    setSubmitError("");
    try {
      setGraded(await submitPractice(exam.id, answersPayload(questions, answers)));
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    submitRef.current = doSubmit;
  });

  // Đếm ngược theo thời lượng bí kíp; hết giờ tự nộp bài
  useEffect(() => {
    if (!exam?.durationMinutes || graded) return;
    setSecondsLeft(exam.durationMinutes * 60);
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s === null) return s;
        if (s <= 1) {
          clearInterval(timer);
          submitRef.current();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [exam?.id, exam?.durationMinutes, graded]);

  if (loading && !exam) return <LoadingView />;
  if (error || !exam) return <ErrorView message={error || t("Không tìm thấy bí kíp.")} onRetry={reload} />;

  const confirmSubmit = () => {
    const missing = unansweredIds(questions, answers).length;
    if (!missing) return void doSubmit();
    const message = t("Bạn còn {count} câu chưa trả lời. Vẫn nộp bài?", { count: missing });
    if (Platform.OS === "web") {
      if (globalThis.confirm?.(message)) void doSubmit();
      return;
    }
    Alert.alert(t("Nộp bài"), message, [{ text: t("Làm tiếp"), style: "cancel" }, { text: t("Nộp bài"), onPress: () => void doSubmit() }]);
  };

  const clock = secondsLeft !== null ? `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(secondsLeft % 60).padStart(2, "0")}` : "";

  return (
    <Screen>
      {graded ? (
        <Card testID="practice-result" style={{ borderColor: "transparent", gap: 6 }}>
          <AppText tone="muted">{t("Điểm của bạn (thang 10)")}</AppText>
          <AppText testID="practice-total" bold size={44} tone="accent">{Math.round(graded.result.total * 100) / 100}</AppText>
          {graded.overallComment ? <AppText>{graded.overallComment}</AppText> : null}
          {graded.aiError ? <AppText tone="warn">{graded.aiError}</AppText> : null}
        </Card>
      ) : (
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText tone="muted">{t("{count} câu", { count: questions.length })}</AppText>
          {clock ? <AppText testID="exam-clock" bold tone={secondsLeft !== null && secondsLeft < 60 ? "danger" : "text"}>{clock}</AppText> : null}
        </View>
      )}
      {questions.map((q, i) => (
        <Question key={q.id} q={q} number={i + 1} value={answers[String(q.id)] ?? ""} onChange={(v) => setAnswers((a) => ({ ...a, [String(q.id)]: v }))} result={graded?.result.questions[String(q.id)]} comment={graded?.comments[String(q.id)]} />
      ))}
      {submitError ? <AppText testID="submit-error" tone="danger" bold>{submitError}</AppText> : null}
      {graded ? <Button title={t("Về chi tiết bí kíp")} onPress={() => router.back()} /> : <Button testID="submit-exam" title={t("Nộp bài")} onPress={confirmSubmit} loading={busy} />}
    </Screen>
  );
}
