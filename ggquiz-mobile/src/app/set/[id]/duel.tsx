import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Stack, router, useLocalSearchParams } from "expo-router";
import { getDeck } from "../../../api/content";
import { getGameAccess } from "../../../api/extras";
import { DIFFICULTIES, LP_OPTIONS } from "../../../../../ggquiz-web/src/domain/magicDuel/config.js";
import { MIN_CARDS, buildWords, fieldKeys, normalizeSeat, type FieldKey } from "../../../domain/duel/words";
import { prefs } from "../../../storage/session";
import { useRemote } from "../../../hooks/useRemote";
import { t } from "../../../i18n";
import { AppText, Title } from "../../../components/ui/AppText";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { Screen } from "../../../components/ui/Screen";
import { SegmentedChips } from "../../../components/ui/SegmentedChips";
import { EmptyView, ErrorView, LoadingView } from "../../../components/ui/StateViews";
import { DuelBattle } from "../../../components/duel/DuelBattle";
import { difficultyInfo, lpName } from "../../../components/duel/duelText";
import type { DuelResult } from "../../../components/duel/useDuelMatch";

const FEATURE = "game_magic_duel";
type Difficulty = "rookie" | "pro" | "king";

function Results({ result, best, onReplay, onSetup }: { result: DuelResult; best: number; onReplay: () => void; onSetup: () => void }) {
  return (
    <Screen>
      <Title testID="duel-result-title">{result.won ? t("Chiến thắng!") : t("Thua rồi, thử lại nhé!")}</Title>
      <Card>
        <AppText testID="duel-result-score" bold size={20}>{t("Điểm")}: {result.score}</AppText>
        <AppText tone="muted">{t("Điểm cao nhất")}: {best}</AppText>
        <AppText tone="muted">{t("Chuỗi cao nhất")}: ×{result.maxCombo} · {t("Mảnh phong ấn")}: {result.pieces}/5</AppText>
        <AppText tone="muted">{t("Độ chính xác")}: {result.accuracy ?? 0}%</AppText>
      </Card>
      {result.review.length ? (
        <View style={{ gap: 8 }}>
          <AppText bold size={18}>{t("Cần ôn lại")}</AppText>
          {result.review.map((item: { word: { id: number; term: { text: string }; meaning: string } }) => (
            <Card key={item.word.id}>
              <AppText bold>{item.word.term.text}</AppText>
              <AppText tone="muted" size={13}>{item.word.meaning}</AppText>
            </Card>
          ))}
        </View>
      ) : null}
      <Button testID="duel-replay" title={t("Chơi lại")} onPress={onReplay} />
      <Button title={t("Đổi thiết lập")} variant="secondary" onPress={onSetup} />
      <Button title={t("Về bộ thẻ")} variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

function Game({ setId }: { setId: string }) {
  const deck = useRemote(() => getDeck(setId), [setId]);
  // Trò chơi bị khóa trên web (Chìa khóa / VIP): máy chủ quyết định, mobile chỉ hỏi
  const access = useRemote(() => getGameAccess(FEATURE), []);
  const [difficulty, setDifficulty] = useState<Difficulty>("pro");
  const [lp, setLp] = useState<number>(LP_OPTIONS[0]);
  const [seat, setSeat] = useState<FieldKey>("term");
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [result, setResult] = useState<DuelResult | null>(null);
  const [best, setBest] = useState(0);
  const key = `duel_best_${setId}`;

  const cards = deck.data?.cards ?? [];
  const targetCount = Math.max(1, deck.data?.targetLanguages?.length ?? 1);
  const activeSeat = normalizeSeat(seat, targetCount);
  const words = useMemo(() => buildWords(cards, targetCount, activeSeat), [cards, targetCount, activeSeat]);

  useEffect(() => {
    prefs.get(key).then((raw) => setBest(Number(raw) || 0));
  }, [key]);

  if ((deck.loading && !deck.data) || (access.loading && !access.data)) return <LoadingView />;
  if (deck.error && !deck.data) return <ErrorView message={deck.error} onRetry={deck.reload} />;
  if (access.error && !access.data) return <ErrorView message={access.error} onRetry={access.reload} />;
  if (!access.data?.allowed) {
    return <EmptyView icon="lock-closed-outline" title={t("Trò chơi này chưa được mở khóa.")} hint={t("Mở khóa bằng Chìa khóa hoặc gói VIP trong Cửa hàng trên web, rồi quay lại đây chơi.")} action={{ title: t("Quay lại"), onPress: () => router.back() }} />;
  }

  const finish = (summary: DuelResult) => {
    setPlaying(false);
    setResult(summary);
    if (summary.score > best) {
      setBest(summary.score);
      void prefs.set(key, String(summary.score));
    }
  };

  if (playing) return <DuelBattle key={run} config={{ words, difficulty, lp }} onFinish={finish} onExit={() => setPlaying(false)} />;
  if (result) return <Results result={result} best={best} onReplay={() => { setResult(null); setRun((n) => n + 1); setPlaying(true); }} onSetup={() => setResult(null)} />;

  const seatOptions = fieldKeys(targetCount).map((k) => ({ id: k, label: k === "term" ? t("Thuật ngữ") : targetCount > 1 ? `${t("Định nghĩa")} ${Number(k.slice(4)) + 1}` : t("Định nghĩa") }));
  const playable = words.length >= MIN_CARDS;
  return (
    <Screen>
      <Title>{t("Đấu Trường Bài Ma Thuật")}</Title>
      <AppText tone="muted">{t("Máy đưa đề, bạn chọn lá bài khớp trước khi hết giờ. Đánh đúng liền tay để mở 5 mảnh phong ấn và thắng.")}</AppText>
      <View style={{ gap: 6 }}>
        <AppText bold size={14}>{t("Độ khó")}</AppText>
        <SegmentedChips options={(Object.keys(DIFFICULTIES) as Difficulty[]).map((id) => ({ id, label: difficultyInfo(id).name }))} value={difficulty} onChange={setDifficulty} />
        <AppText tone="muted" size={13}>{difficultyInfo(difficulty).detail}</AppText>
      </View>
      <View style={{ gap: 6 }}>
        <AppText bold size={14}>{t("Điểm gốc")}</AppText>
        <SegmentedChips options={LP_OPTIONS.map((v: number) => ({ id: String(v), label: `${lpName(v)} (${v})` }))} value={String(lp)} onChange={(v) => setLp(Number(v))} />
      </View>
      <View style={{ gap: 6 }}>
        <AppText bold size={14}>{t("Bạn cầm lá")}</AppText>
        <SegmentedChips options={seatOptions} value={activeSeat} onChange={setSeat} />
      </View>
      {!playable ? <AppText testID="duel-need-cards" tone="warn">{t("Cần ít nhất {count} thẻ đầy đủ để chơi.", { count: MIN_CARDS })}</AppText> : null}
      <Button testID="duel-start" title={t("Bắt đầu")} disabled={!playable} onPress={() => { setResult(null); setRun((n) => n + 1); setPlaying(true); }} />
    </Screen>
  );
}

export default function DuelScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ title: t("Đấu Trường Bài Ma Thuật") }} />
      <Game setId={String(id)} />
    </>
  );
}
