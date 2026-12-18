import { useState } from "react";
import { Alert, Platform, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { createDeck, deleteDeck, draftDeckWithAi, getDeck, updateDeck } from "../../api/content";
import { companionErrorMessage, errorMessage } from "../../api/errors";
import { editorError, fromAiDraft, fromStudySet, newDraft, toPayload, withCard, withCardText, withoutCard, type Draft, type EditorError, type Visibility, VISIBILITIES } from "../../domain/deckEditor";
import { useRemote } from "../../hooks/useRemote";
import { t } from "../../i18n";
import { useTheme } from "../../context/SettingsContext";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { Screen } from "../../components/ui/Screen";
import { SegmentedChips } from "../../components/ui/SegmentedChips";
import { ErrorView, LoadingView } from "../../components/ui/StateViews";
import { TextField } from "../../components/ui/TextField";
import { useToast } from "../../components/ui/Toast";

// Tên ngôn ngữ viết bằng chính ngôn ngữ đó nên không cần dịch
const LANGUAGES = [
  { id: "", label: "—" }, { id: "en", label: "English" }, { id: "vi", label: "Tiếng Việt" }, { id: "ko", label: "한국어" },
  { id: "ja", label: "日本語" }, { id: "zh", label: "中文" }, { id: "fr", label: "Français" }, { id: "de", label: "Deutsch" }, { id: "es", label: "Español" },
];
const languageLabel = (code: string) => LANGUAGES.find((l) => l.id === code)?.label ?? (code || "—");

// Khóa dòng thẻ chỉ cần duy nhất trong phiên chạy
let keySerial = 0;
const nextKey = () => `k${keySerial++}`;

function errorText(error: EditorError): string {
  switch (error.kind) {
    case "title": return t("Vui lòng nhập tiêu đề bộ thẻ");
    case "noCards": return t("Vui lòng thêm ít nhất một thẻ");
    case "tooManyCards": return t("Một bộ thẻ có tối đa {count} thẻ.", { count: 500 });
    case "missingDefinition": return t("Thẻ số {row} còn thiếu thuật ngữ hoặc định nghĩa.", { row: error.row });
  }
}

function confirmDelete(onYes: () => void) {
  const title = t("Xóa bộ thẻ này?");
  const body = t("Bộ thẻ và mọi thẻ trong đó sẽ bị xóa vĩnh viễn.");
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n${body}`)) onYes();
    return;
  }
  Alert.alert(title, body, [{ text: t("Hủy"), style: "cancel" }, { text: t("Xóa"), style: "destructive", onPress: onYes }]);
}

function Editor({ initial, id }: { initial: Draft; id?: number }) {
  const p = useTheme();
  const toast = useToast();
  const makeKey = nextKey;
  const [draft, setDraft] = useState<Draft>(initial);
  const [topic, setTopic] = useState("");
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [aiNote, setAiNote] = useState("");
  const editing = id !== undefined;

  const visibilityOptions: { id: Visibility; label: string }[] = VISIBILITIES.map((v) => ({
    id: v,
    label: { private: t("Riêng tư"), unlisted: t("Chỉ người có liên kết"), public: t("Công khai") }[v],
  }));

  const askAi = async () => {
    const message = topic.trim();
    if (!message || asking) return;
    setAsking(true);
    setError("");
    setAiNote("");
    try {
      const reply = await draftDeckWithAi(message, draft.targetLanguages[0] ? { targets: [draft.targetLanguages[0]], count: 1, ...(draft.sourceLanguage ? { source: draft.sourceLanguage } : {}) } : undefined);
      if (reply.action === "create") {
        setDraft(fromAiDraft(reply.draft, makeKey));
        setAiNote(t("Siêu thú đã soạn nháp. Hãy xem lại, sửa rồi bấm Lưu."));
      } else {
        setAiNote(reply.message);
      }
    } catch (err) {
      setError(companionErrorMessage(err));
    } finally {
      setAsking(false);
    }
  };

  const save = async () => {
    const problem = editorError(draft);
    if (problem) {
      setError(errorText(problem));
      return;
    }
    setSaving(true);
    setError("");
    try {
      const saved = editing ? await updateDeck(id, toPayload(draft)) : await createDeck(toPayload(draft));
      toast.show(editing ? t("Đã lưu bộ thẻ") : t("Tạo bộ thẻ thành công!"), "ok");
      router.replace({ pathname: "/set/[id]", params: { id: String(saved.id) } });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    confirmDelete(async () => {
      try {
        await deleteDeck(id as number);
        toast.show(t("Đã xóa bộ thẻ"), "ok");
        router.replace("/decks");
      } catch (err) {
        setError(errorMessage(err));
      }
    });

  const sourceChoices = LANGUAGES.map((l) => ({ id: l.id || "none", label: l.label }));
  return (
    <Screen>
      {!editing ? (
        <Card style={{ gap: 8 }}>
          <AppText bold>{t("Nhờ Siêu thú soạn nhanh")}</AppText>
          <TextField testID="ai-topic" value={topic} onChangeText={setTopic} placeholder={t("Ví dụ: 20 từ vựng về đồ ăn")} maxLength={500} />
          <Button testID="ai-draft" title={t("Soạn bản nháp")} variant="secondary" onPress={askAi} loading={asking} disabled={!topic.trim()} />
          {aiNote ? <AppText testID="ai-note" tone="muted" size={13}>{aiNote}</AppText> : null}
        </Card>
      ) : null}
      <TextField testID="deck-title" label={t("Tiêu đề")} value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} maxLength={200} />
      <TextField testID="deck-description" label={t("Mô tả")} value={draft.description} onChangeText={(description) => setDraft({ ...draft, description })} maxLength={500} multiline style={{ minHeight: 64, paddingTop: 12, textAlignVertical: "top" }} />
      <View style={{ gap: 6 }}>
        <AppText bold size={14}>{t("Quyền riêng tư")}</AppText>
        <SegmentedChips options={visibilityOptions} value={draft.visibility} onChange={(visibility) => setDraft({ ...draft, visibility })} />
      </View>
      <View style={{ gap: 6 }}>
        <AppText bold size={14}>{t("Ngôn ngữ thuật ngữ")}</AppText>
        <SegmentedChips options={sourceChoices} value={draft.sourceLanguage || "none"} onChange={(id) => setDraft({ ...draft, sourceLanguage: id === "none" ? "" : id })} />
      </View>
      {draft.targetLanguages.length === 1 ? (
        <View style={{ gap: 6 }}>
          <AppText bold size={14}>{t("Ngôn ngữ định nghĩa")}</AppText>
          <SegmentedChips options={sourceChoices} value={draft.targetLanguages[0] || "none"} onChange={(id) => setDraft({ ...draft, targetLanguages: [id === "none" ? "" : id] })} />
        </View>
      ) : null}
      <AppText bold size={18}>{t("Thẻ ({count})", { count: draft.cards.length })}</AppText>
      {draft.cards.map((card, index) => (
        <Card key={card.key} testID={`card-row-${index}`} style={{ gap: 8 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <AppText tone="muted" size={13} bold>#{index + 1}</AppText>
            {draft.cards.length > 1 ? <AppText testID={`card-remove-${index}`} accessibilityRole="button" tone="danger" size={13} bold onPress={() => setDraft(withoutCard(draft, card.key))}>{t("Xóa thẻ")}</AppText> : null}
          </View>
          <TextField testID={`term-${index}`} value={card.term} onChangeText={(term) => setDraft(withCardText(draft, card.key, { term }))} placeholder={t("Thuật ngữ")} />
          {card.definitions.map((value, i) => (
            <TextField
              key={i}
              testID={`definition-${index}-${i}`}
              value={value}
              onChangeText={(next) => setDraft(withCardText(draft, card.key, { definition: { index: i, value: next } }))}
              placeholder={draft.targetLanguages.length > 1 ? `${t("Định nghĩa")} (${languageLabel(draft.targetLanguages[i])})` : t("Định nghĩa")}
            />
          ))}
        </Card>
      ))}
      <Button testID="add-card" title={t("Thêm thẻ")} variant="secondary" onPress={() => setDraft(withCard(draft, makeKey()))} />
      {error ? <AppText testID="editor-error" tone="danger" bold>{error}</AppText> : null}
      <Button testID="save-deck" title={editing ? t("Lưu thay đổi") : t("Tạo bộ thẻ")} onPress={save} loading={saving} />
      {editing ? <Button testID="delete-deck" title={t("Xóa bộ thẻ")} variant="danger" onPress={remove} /> : null}
      <View style={{ height: 12, backgroundColor: p.bg }} />
    </Screen>
  );
}

export default function EditDeckScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const loaded = useRemote(() => (id ? getDeck(id) : Promise.resolve(null)), [id]);
  const makeKey = nextKey;
  const title = id ? t("Sửa bộ thẻ") : t("Tạo bộ thẻ");
  if (id && loaded.loading && !loaded.data) return <><Stack.Screen options={{ title }} /><LoadingView /></>;
  if (id && loaded.error && !loaded.data) return <><Stack.Screen options={{ title }} /><ErrorView message={loaded.error} onRetry={loaded.reload} /></>;
  return (
    <>
      <Stack.Screen options={{ title }} />
      <Editor key={id ?? "new"} id={id ? Number(id) : undefined} initial={loaded.data ? fromStudySet(loaded.data, makeKey) : newDraft(makeKey)} />
    </>
  );
}
