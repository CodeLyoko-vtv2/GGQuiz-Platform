import { t } from "../i18n";
import { RARITIES, type AchievementDef, type Rarity } from "./achievements";

/** Tên hiển thị: huy hiệu dùng tên riêng, cột mốc ghép tên nhóm với ngưỡng (như web). */
export const achievementName = (item: AchievementDef) => (item.group === "badge" ? t(item.name) : `${t(item.name)} ${item.goal}`);
export const achievementDescription = (item: AchievementDef) => t(item.description, { count: item.goal });
export const rarityName = (rarity: Rarity) => t(RARITIES[rarity].name);

