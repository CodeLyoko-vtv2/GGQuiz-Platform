import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import * as Speech from "expo-speech";
import { Image } from "expo-image";
import Ionicons from "@expo/vector-icons/Ionicons";
import { completeDeck, getDeck, recordDeckView, saveDeck, type Card as CardData, type StudySet } from "../../../api/content";
import { errorMessage } from "../../../api/client";
// Phiên học (reducer thuần), xáo bài và dữ liệu thẻ dùng lại từ web: không phụ thuộc DOM hay i18n
import { createSession, sessionReducer, sortingCounts } from "../../../../../ggquiz-web/src/domain/studySession.js";
import { shuffle } from "../../../../../ggquiz-web/src/domain/shuffle.js";
import { definitionsOf, targetLanguagesOf } from "../../../../../ggquiz-web/src/domain/cardData.js";
import { handOf } from "../../../../../ggquiz-web/src/domain/cardHand.js";
import { mediaUrl } from "../../../api/baseUrl";
import { speechLocaleOf } from "../../../domain/speechLang";
import { useAuth } from "../../../context/AuthContext";
import { useRemote } from "../../../hooks/useRemote";
import { useTheme } from "../../../context/SettingsContext";
import { t } from "../../../i18n";
import { AppText } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Screen } from "../../../components/ui/Screen";
import { SwipeCard } from "../../../components/ui/SwipeCard";
import { useToast } from "../../../components/ui/Toast";
import { EmptyView, ErrorView, LoadingView } from "../../../components/ui/StateViews";

type Session = ReturnType<typeof createSession>;

type HandCard = { role: "term" | "definition"; text: string; partOfSpeech: string; image: string };

function CardFace({ card, set, flipped }: { card: CardData; set: StudySet; flipped: boolean }) {
  const p = useTheme();
  // Xấp bài của web (domain/cardHand.js): tách "(n)" khỏi chữ, quyết định ảnh nào thuộc lá nào
  const hand = handOf(card, { sourceLanguage: set.sourceLanguage, targets: targetLanguagesOf(set), frontFace: "term" }) as HandCard[];
  const shown = flipped ? hand.filter((item) => item.role === "definition") : hand.filter((item) => item.role === "term");
  return (
    <View testID="card-face" style={{ backgroundColor: p.panel, borderColor: flipped ? p.accent2 : p.accent, borderWidth: 2, borderRadius: p.radius + 4, minHeight: 260, padding: 20, justifyContent: "center", gap: 14 }}>
      <AppText tone="muted" size={12} bold style={{ textTransform: "uppercase", letterSpacing: 1 }}>{flipped ? t("Định nghĩa") : t("Thuật ngữ")}</AppText>
      {shown.map((item, index) => (
        <View key={index} style={{ gap: 8 }}>
          {item.image ? <Image testID="card-image" source={{ uri: mediaUrl(item.image) }} style={{ width: "100%", height: 130 }} contentFit="contain" accessibilityLabel={item.text} /> : null}
          <AppText testID={flipped ? `card-definition-${index}` : "card-term"} bold={!flipped || index === 0} size={flipped ? (shown.length > 1 ? 20 : 24) : 28}>{item.text || "—"}</AppText>
          {item.partOfSpeech ? <AppText tone="muted" size={13}>{item.partOfSpeech}</AppText> : null}
        </View>
      ))}
    </View>
  );
}

/** Nút loa nằm NGOÀI lá bài (anh em, không lồng trong nút lật) để không có nút trong nút trên web. */
function SpeakButton({ card, set, flipped }: { card: CardData; set: StudySet; flipped: boolean }) {
  const p = useTheme();
  const targets = targetLanguagesOf(set) as string[];
  const definitions = definitionsOf(card) as string[];
  return (
    <Pressable
      testID="btn-speak"
      accessibilityRole="button"
      accessibilityLabel={t("Nghe phát âm")}
      hitSlop={12}
      onPress={() => {
        Speech.stop();
        Speech.speak(flipped ? definitions[0] : card.term, { language: speechLocaleOf(flipped ? targets[0] : set.sourceLanguage) });
      }}
      style={{ position: "absolute", right: 14, bottom: 12, padding: 6 }}
    >
      <Ionicons name="volume-high-outline" size={24} color={p.accentText} />
    </Pressable>
  );
}

function Study({ set, canEdit }: { set: StudySet; canEdit: boolean }) {
  const p = useTheme();
  const toast = useToast();
  const cards = set.cards as CardData[];
  const [session, dispatch] = useReducer(sessionReducer, cards, (list: CardData[]) => ({ ...createSession(list), mode: "classify" }) as Session);
  const [flipped, setFlipped] = useState(false);
  const reported = useRef(false);
  const counts = sortingCounts(session);
  const card: CardData | undefined = session.deck[session.index];

  useEffect(() => {
    Speech.stop();
    setFlipped(false);
  }, [session.index, session.deck]);
  useEffect(() => () => void Speech.stop(), []);

  // Hết vòng lần đầu thì báo máy chủ để tính thưởng (một lần cho mỗi bộ thẻ, máy chủ tự chống trùng)
  useEffect(() => {
    if (!session.done || reported.current) return;
    reported.current = true;
    completeDeck(set.id, cards.map((c) => c.id)).catch(() => {
      reported.current = false;
    });
  }, [session.done, set.id, cards]);

  const decide = (kind: "known" | "learning") => dispatch({ type: "decide", kind });

  if (session.done) {
    return (
      <Screen>
        <View testID="study-summary" style={{ gap: 14 }}>
          <AppText bold size={24}>{t("Hoàn thành vòng học!")}</AppText>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1, borderColor: p.okText, borderWidth: 1, borderRadius: p.radius, padding: 14 }}>
              <AppText tone="ok" bold size={28} testID="count-known">{counts.known}</AppText>
              <AppText tone="muted">{t("Đã biết")}</AppText>
            </View>
            <View style={{ flex: 1, borderColor: p.warnText, borderWidth: 1, borderRadius: p.radius, padding: 14 }}>
              <AppText tone="warn" bold size={28} testID="count-learning">{counts.learning}</AppText>
              <AppText tone="muted">{t("Đang học")}</AppText>
            </View>
          </View>
          {counts.learning > 0 ? <Button title={t("Học lại {count} thẻ đang học", { count: counts.learning })} onPress={() => dispatch({ type: "focusLearning" })} /> : null}
          <Button title={t("Học lại từ đầu")} variant="secondary" onPress={() => { reported.current = true; dispatch({ type: "restart" }); }} />
          <Button title={t("Làm trắc nghiệm")} variant="secondary" onPress={() => router.push({ pathname: "/set/[id]/quiz", params: { id: String(set.id) } })} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ gap: 4 }}>
        <AppText bold size={20} numberOfLines={2}>{set.title}</AppText>
        <AppText testID="study-progress" tone="muted">{t("Thẻ {current}/{total}", { current: session.index + 1, total: session.deck.length })} · {t("Đã biết")} {counts.known} · {t("Đang học")} {counts.learning}</AppText>
      </View>
      {card ? (
        <View>
          <SwipeCard onTap={() => setFlipped((v) => !v)} onSwipe={(direction) => decide(direction === "right" ? "known" : "learning")}>
            <CardFace card={card} set={set} flipped={flipped} />
          </SwipeCard>
          <SpeakButton card={card} set={set} flipped={flipped} />
        </View>
      ) : null}
      <AppText tone="muted" size={13} style={{ textAlign: "center" }}>{t("Chạm để lật · vuốt phải: đã biết · vuốt trái: đang học")}</AppText>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button testID="btn-learning" title={t("Đang học")} variant="secondary" style={{ flex: 1, borderColor: p.warnText }} onPress={() => decide("learning")} />
        <Button testID="btn-known" title={t("Đã biết")} style={{ flex: 1, backgroundColor: p.okText, borderColor: p.okText }} onPress={() => decide("known")} />
      </View>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button testID="btn-undo" title={t("Hoàn tác")} variant="ghost" style={{ flex: 1 }} disabled={!session.history.length} onPress={() => dispatch({ type: "undo" })} />
        <Button testID="btn-shuffle" title={session.shuffled ? t("Bỏ xáo") : t("Xáo bài")} variant="ghost" style={{ flex: 1 }} onPress={() => dispatch({ type: "shuffle", order: session.shuffled ? undefined : shuffle(cards) })} />
      </View>
      <Button title={t("Làm trắc nghiệm")} variant="secondary" onPress={() => router.push({ pathname: "/set/[id]/quiz", params: { id: String(set.id) } })} />
      <Button testID="btn-duel" title={t("Đấu Trường Bài Ma Thuật")} variant="secondary" onPress={() => router.push({ pathname: "/set/[id]/duel", params: { id: String(set.id) } })} />
      <View style={{ height: 8 }} />
      <ToastOnSave setId={set.id} initial={Boolean(set.isSaved)} toast={toast} />
      {canEdit ? <Button testID="btn-edit" title={t("Sửa bộ thẻ")} variant="ghost" onPress={() => router.push({ pathname: "/set/edit", params: { id: String(set.id) } })} /> : null}
    </Screen>
  );
}

function ToastOnSave({ setId, initial, toast }: { setId: number; initial: boolean; toast: ReturnType<typeof useToast> }) {
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  return (
    <Button
      testID="btn-save"
      title={saved ? t("Đã lưu") : t("Lưu")}
      variant="ghost"
      loading={busy}
      onPress={async () => {
        setBusy(true);
        try {
          const res = await saveDeck(setId);
          const next = res.isSaved ?? res.saved ?? !saved;
          setSaved(Boolean(next));
          toast.show(next ? t("Đã lưu vào danh sách của bạn") : t("Đã bỏ lưu"), "ok");
        } catch (err) {
          toast.show(errorMessage(err), "error");
        } finally {
          setBusy(false);
        }
      }}
    />
  );
}

export default function SetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, error, reload } = useRemote(() => getDeck(id), [id]);
  useEffect(() => void recordDeckView(id), [id]);
  const { user } = useAuth();
  const canEdit = Boolean(data && user && (data.userId ?? data.user?.id) === user.id);
  const ready = useMemo(() => (data?.cards?.length ? data : null), [data]);
  return (
    <>
      <Stack.Screen options={{ title: data?.title ?? t("Bộ thẻ") }} />
      {loading && !data ? <LoadingView /> : error && !data ? <ErrorView message={error} onRetry={reload} /> : ready ? <Study key={ready.id} set={ready} canEdit={canEdit} /> : <EmptyView icon="albums-outline" title={t("Bộ thẻ này chưa có thẻ nào.")} action={canEdit ? { title: t("Sửa bộ thẻ"), onPress: () => router.push({ pathname: "/set/edit", params: { id: String(id) } }) } : undefined} />}
    </>
  );
}
