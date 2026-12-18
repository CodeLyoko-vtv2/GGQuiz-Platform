// Tiến độ lên hạng từ XP, dùng bảng hạng chung của shared/rules/ranks.js (đúng số liệu của backend).
import { RANK_TIERS, rankOfXp } from "../../../shared/rules/ranks.js";

type Tier = { id: string; name: string; min: number };

export type RankProgress = { current: Tier; next: Tier | null; ratio: number; remaining: number };

export function rankProgress(xp: number): RankProgress {
  const safe = Math.max(0, Number(xp) || 0);
  const current: Tier = rankOfXp(safe);
  const next: Tier | null = (RANK_TIERS as Tier[]).find((tier) => tier.min > current.min) ?? null;
  if (!next) return { current, next: null, ratio: 1, remaining: 0 };
  const span = next.min - current.min;
  return { current, next, ratio: Math.min(1, (safe - current.min) / span), remaining: Math.max(0, next.min - safe) };
}
