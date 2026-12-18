import { FlatList, RefreshControl, View } from "react-native";
import { useState } from "react";
import { listNotifications, markAllNotificationsRead, markNotificationRead, type AppNotification } from "../api/extras";
import { errorMessage } from "../api/client";
import { useRemote } from "../hooks/useRemote";
import { useTheme } from "../context/SettingsContext";
import { t } from "../i18n";
import { AppText } from "../components/ui/AppText";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useToast } from "../components/ui/Toast";
import { EmptyView, ErrorView, LoadingView } from "../components/ui/StateViews";

export default function NotificationsScreen() {
  const p = useTheme();
  const toast = useToast();
  const { data, loading, error, reload, refresh, refreshing } = useRemote(listNotifications, []);
  const [readIds, setReadIds] = useState<Set<number>>(new Set());
  const isRead = (n: AppNotification) => n.read || readIds.has(n.id);
  const unread = (data ?? []).filter((n) => !isRead(n)).length;

  const open = async (n: AppNotification) => {
    if (isRead(n)) return;
    setReadIds((s) => new Set(s).add(n.id));
    try {
      await markNotificationRead(n.id);
    } catch (err) {
      setReadIds((s) => {
        const next = new Set(s);
        next.delete(n.id);
        return next;
      });
      toast.show(errorMessage(err), "error");
    }
  };
  const readAll = async () => {
    try {
      await markAllNotificationsRead();
      setReadIds(new Set((data ?? []).map((n) => n.id)));
    } catch (err) {
      toast.show(errorMessage(err), "error");
    }
  };

  if (loading && !data) return <LoadingView />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  return (
    <FlatList
      testID="notification-list"
      data={data ?? []}
      keyExtractor={(n) => String(n.id)}
      contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={p.accent} />}
      ListHeaderComponent={unread ? <Button title={t("Đánh dấu tất cả đã đọc ({count})", { count: unread })} variant="secondary" onPress={readAll} /> : null}
      ListEmptyComponent={<EmptyView icon="notifications-outline" title={t("Chưa có thông báo nào.")} />}
      renderItem={({ item }) => (
        <Card testID={`notification-${item.id}`} onPress={() => open(item)} style={{ borderColor: isRead(item) ? p.border : p.accent }}>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            {!isRead(item) ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.accent }} /> : null}
            <AppText bold style={{ flex: 1 }}>{item.title}</AppText>
          </View>
          <AppText tone="muted" size={14}>{item.body}</AppText>
        </Card>
      )}
    />
  );
}
