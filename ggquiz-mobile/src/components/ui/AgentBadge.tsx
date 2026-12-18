import { View } from "react-native";
import { RANK_TIERS } from "../../../../shared/rules/ranks.js";
import { useTheme } from "../../context/SettingsContext";
import { t } from "../../i18n";
import { AppText } from "./AppText";

// Mobile chưa vẽ chân dung Siêu thú / đặc vụ (ảnh nặng): hiện chữ cái đầu trong khung màu theo hạng.
const RANK_COLORS: Record<string, string> = {
  IRON: "#8b8f94", BRONZE: "#b0713d", SILVER: "#b8c2cc", GOLD: "#e0b04b", PLATINUM: "#3fc1c9",
  EMERALD: "#2fbf71", DIAMOND: "#6aa8ff", MASTER: "#b06cff", GRANDMASTER: "#ff6673", CHALLENGER: "#ffd24a",
};

/** Tên hạng đã dịch (tên tiếng Việt trong shared/rules/ranks.js là khóa từ điển của web). */
export const rankName = (id?: string) => t(RANK_TIERS.find((tier: { id: string }) => tier.id === id)?.name ?? RANK_TIERS[0].name);

export function AgentBadge({ name, rankTier, size = 40 }: { name: string; rankTier?: string; size?: number }) {
  const p = useTheme();
  const color = RANK_COLORS[rankTier ?? "IRON"] ?? p.border;
  return (
    <View accessible={false} style={{ width: size, height: size, borderRadius: p.radius === 2 ? 4 : size / 2, borderWidth: 2, borderColor: color, backgroundColor: p.surface, alignItems: "center", justifyContent: "center" }}>
      <AppText bold size={Math.round(size * 0.42)} style={{ color }}>{(name || "?").trim().charAt(0).toUpperCase()}</AppText>
    </View>
  );
}
