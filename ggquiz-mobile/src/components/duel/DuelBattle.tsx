import { Pressable, ScrollView, View } from "react-native";
import { DIFFICULTIES, PIECES } from "../../../../ggquiz-web/src/domain/magicDuel/config.js";
import { splitKeyword } from "../../domain/duel/words";
import { useTheme } from "../../context/SettingsContext";
import { t } from "../../i18n";
import { AppText } from "../ui/AppText";
import { monsterInfo, MONSTER_NAME } from "./duelText";
import { useDuelMatch, type DuelConfig, type DuelResult } from "./useDuelMatch";

function Prompt({ text, highlight }: { text: string; highlight: boolean }) {
  const [before, key, after] = highlight ? splitKeyword(text) : [text, "", ""];
  return (
    <AppText size={18} style={{ textAlign: "center" }}>
      {before}
      {key ? <AppText size={18} bold tone="accent">{key}</AppText> : null}
      {after}
    </AppText>
  );
}

export function DuelBattle({ config, onFinish, onExit }: { config: DuelConfig; onFinish: (result: DuelResult) => void; onExit: () => void }) {
  const p = useTheme();
  const { view, lines, wrongUid, play, callSupport, callEye, skip } = useDuelMatch(config, onFinish);
  const rules = DIFFICULTIES[config.difficulty];
  const target = view.target;
  const ratio = Math.max(0, Math.min(1, view.lp / Math.max(view.startLp, view.lp)));
  const timeRatio = view.limit ? Math.max(0, 1 - view.elapsed / view.limit) : 0;
  const hurry = timeRatio < 0.3;
  const blastIn = view.blast && !view.blast.done ? Math.max(0, Math.ceil((view.blast.at - view.elapsed) / 1000)) : 0;
  const tone = { info: p.muted, good: p.okText, gold: p.warnText, danger: p.dangerText } as const;
  const canPlay = view.phase === "deal" || view.phase === "answer";

  return (
    <View style={{ flex: 1, backgroundColor: p.bg }}>
      <View style={{ padding: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: p.border, backgroundColor: p.panel }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <AppText testID="duel-lp" bold>{t("Điểm gốc")} {view.lp}</AppText>
          <AppText testID="duel-exit" accessibilityRole="button" tone="muted" size={13} bold onPress={onExit}>{t("Thoát")}</AppText>
        </View>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }} style={{ height: 8, backgroundColor: p.border, borderRadius: p.radius }}>
          <View style={{ width: `${Math.round(ratio * 100)}%`, height: 8, backgroundColor: ratio < 0.3 ? p.dangerText : p.okText, borderRadius: p.radius }} />
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText testID="duel-score" tone="muted" size={13}>{t("Điểm")} {view.score}</AppText>
          <AppText tone="muted" size={13}>{t("Chuỗi")} ×{view.combo}</AppText>
          <AppText testID="duel-left" tone="muted" size={13}>{t("Còn {count} lá", { count: view.left })}</AppText>
          <AppText testID="duel-pieces" tone="warn" size={13} bold>{"◆".repeat(view.pieces)}{"◇".repeat(PIECES - view.pieces)}</AppText>
        </View>
      </View>

      <View style={{ padding: 12, gap: 8 }}>
        <View testID="duel-prompts" style={{ gap: 4, padding: 12, borderWidth: 1, borderColor: p.border, borderRadius: p.radius, backgroundColor: p.surface }}>
          {target?.word.prompts.map((prompt) => <Prompt key={prompt.key} text={prompt.text} highlight={view.keyword} />)}
        </View>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(timeRatio * 100) }} style={{ height: 6, backgroundColor: p.border, borderRadius: p.radius }}>
          <View style={{ width: `${Math.round(timeRatio * 100)}%`, height: 6, backgroundColor: hurry ? p.dangerText : p.accent2, borderRadius: p.radius }} />
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 12, paddingTop: 0, gap: 10 }} keyboardShouldPersistTaps="handled">
        {view.god ? (
          <View testID="duel-god" style={{ borderWidth: 1, borderColor: p.dangerText, borderRadius: p.radius, padding: 10, gap: 2 }}>
            <AppText bold tone="danger">{monsterInfo(view.god).name} · {monsterInfo(view.god).ability}</AppText>
            <AppText size={13} tone="muted">{monsterInfo(view.god).effect}</AppText>
            {blastIn > 0 ? <AppText size={13} bold tone="danger">{t("Phản đòn trong {count} giây", { count: blastIn })}</AppText> : null}
            {view.sun ? <AppText size={13} bold tone="warn">{view.sun.done}/{view.sun.total}</AppText> : null}
          </View>
        ) : view.slow > 0 ? (
          <AppText size={13} tone="warn" bold>{MONSTER_NAME.storm}: {t("Thời gian đọc giảm 30% trong 2 lượt liên tiếp.")}</AppText>
        ) : null}

        {lines.length ? (
          <View testID="duel-lines" style={{ gap: 2 }}>
            {lines.map((line) => <AppText key={line.key} size={13} bold style={{ color: tone[line.tone] }}>{line.text}</AppText>)}
          </View>
        ) : null}

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {view.supports.map((id, index) => (
            <Pressable key={`${id}-${index}`} testID={`support-${id}`} accessibilityRole="button" disabled={view.phase !== "answer"} onPress={() => callSupport(index)} style={{ paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: p.accent, borderRadius: p.radius, opacity: view.phase === "answer" ? 1 : 0.5 }}>
              <AppText size={13} bold tone="accent">{monsterInfo(id).name}</AppText>
            </Pressable>
          ))}
          <Pressable testID="duel-eye" accessibilityRole="button" disabled={view.eyeUsed || view.phase !== "answer"} onPress={callEye} style={{ paddingVertical: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: p.border, borderRadius: p.radius, opacity: view.eyeUsed || view.phase !== "answer" ? 0.4 : 1 }}>
            <AppText size={13} bold>{t("Cổ Nhãn")}</AppText>
          </Pressable>
        </View>

        <View testID="duel-hand" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {view.hand.map((card) => {
            const locked = view.locked.includes(card.uid);
            const wrong = wrongUid === card.uid;
            const right = view.revealed === card.uid || view.eyeUid === card.uid;
            return (
              <Pressable
                key={card.uid}
                testID={`hand-${card.id}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked || !canPlay }}
                onPress={() => play(card.uid)}
                style={{ flexBasis: "48%", flexGrow: 1, minHeight: 56, justifyContent: "center", padding: 10, borderWidth: 2, borderRadius: p.radius, backgroundColor: p.panel, borderColor: wrong ? p.dangerText : right ? p.okText : p.border, opacity: locked ? 0.45 : 1 }}
              >
                <AppText size={15} bold numberOfLines={3}>{locked ? "🔒 " : ""}{card.word.own.text}</AppText>
              </Pressable>
            );
          })}
        </View>
        {view.phase === "shown" ? <AppText testID="duel-continue" accessibilityRole="button" tone="accent" bold onPress={skip} style={{ textAlign: "center", padding: 8 }}>{t("Chạm để sang lượt tiếp")}</AppText> : null}
        <AppText tone="muted" size={12}>{rules.keyword ? t("Thời gian đọc thoải mái, tô sáng từ khóa") : ""}</AppText>
      </ScrollView>
    </View>
  );
}
