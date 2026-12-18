import { useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, View } from "react-native";
import { chat, getCompanions } from "../../api/extras";
import { errorMessage } from "../../api/client";
import { sanitizeHistory, wakeMinutes, withTurn, type Turn } from "../../domain/chatHistory";
import { prefs } from "../../storage/session";
import { useRemote } from "../../hooks/useRemote";
import { useTheme } from "../../context/SettingsContext";
import { t } from "../../i18n";
import { AppText } from "../../components/ui/AppText";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/TextField";

const HISTORY_KEY = "ggquiz_pet_chat";

export default function PetScreen() {
  const p = useTheme();
  const { data: companions } = useRemote(getCompanions, []);
  const active = companions?.find((c) => c.isActive) ?? companions?.[0];
  const [history, setHistory] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const list = useRef<FlatList<Turn>>(null);

  useEffect(() => {
    prefs.get(HISTORY_KEY).then((raw) => {
      try {
        setHistory(sanitizeHistory(raw ? JSON.parse(raw) : []));
      } catch {
        setHistory([]);
      }
    });
  }, []);

  const send = async () => {
    const message = text.trim();
    if (!message || sending) return;
    setSending(true);
    setError("");
    setText("");
    // Hiện câu hỏi ngay; câu trả lời thêm vào khi có
    setHistory((h) => [...h, { role: "user", content: message }]);
    try {
      const { reply } = await chat(message, history);
      const next = withTurn(history, message, String(reply || "").trim());
      setHistory(next);
      prefs.set(HISTORY_KEY, JSON.stringify(next));
    } catch (err) {
      const data = (err as { response?: { data?: { code?: string; wakeInMs?: number } } }).response?.data;
      setHistory(history);
      setText(message);
      if (data?.code === "COMPANION_SLEEP") setError(t("Siêu thú đang ngủ, hãy quay lại sau {count} phút.", { count: wakeMinutes(data.wakeInMs ?? 0) }));
      else if (data?.code === "COMPANION_QUOTA") setError(t("Hôm nay Siêu thú đã trả lời đủ số câu. Hãy quay lại vào ngày mai."));
      else setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <View style={{ padding: 16, paddingBottom: 8, gap: 2 }}>
        <AppText bold size={20}>{active?.name ?? t("Siêu thú hộ mệnh")}</AppText>
        {active ? (
          <AppText testID="pet-energy" tone="muted" size={13}>
            {t("Cấp {level}", { level: active.level })} · {t("{count} sao", { count: active.stars })}
            {active.unlimited ? ` · ${t("Năng lượng không giới hạn")}` : active.energy ? ` · ${t("Năng lượng {current}/{max}", { current: active.energy.current, max: active.energy.max })}` : ""}
          </AppText>
        ) : null}
      </View>
      <FlatList
        ref={list}
        testID="chat-list"
        data={history}
        keyExtractor={(_, index) => String(index)}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        ListEmptyComponent={<AppText tone="muted" style={{ textAlign: "center", marginTop: 40 }}>{t("Hỏi Siêu thú bất cứ điều gì về bài học của bạn.")}</AppText>}
        renderItem={({ item }) => (
          <View style={{ alignSelf: item.role === "user" ? "flex-end" : "flex-start", maxWidth: "86%", backgroundColor: item.role === "user" ? p.accent : p.panel, borderColor: p.border, borderWidth: item.role === "user" ? 0 : 1, borderRadius: p.radius + 6, padding: 12 }}>
            <AppText style={{ color: item.role === "user" ? p.onAccent : p.text }}>{item.content}</AppText>
          </View>
        )}
        ListFooterComponent={sending ? <AppText testID="pet-thinking" tone="muted">{t("Siêu thú đang suy nghĩ...")}</AppText> : null}
      />
      {error ? <AppText testID="pet-error" tone="danger" bold style={{ paddingHorizontal: 16 }}>{error}</AppText> : null}
      <View style={{ flexDirection: "row", gap: 8, padding: 12, alignItems: "flex-end" }}>
        <View style={{ flex: 1 }}>
          <TextField testID="pet-input" value={text} onChangeText={setText} placeholder={t("Nhập câu hỏi")} multiline style={{ maxHeight: 110 }} />
        </View>
        <Button testID="pet-send" title={t("Gửi")} onPress={send} loading={sending} disabled={!text.trim()} />
      </View>
    </KeyboardAvoidingView>
  );
}
