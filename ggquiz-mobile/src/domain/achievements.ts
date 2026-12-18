// Phần hiển thị của thành tựu trên mobile: tên, mô tả, độ hiếm. Mã, ngưỡng và độ hiếm PHẢI khớp
// backend domain/achievements.js (test/achievements.sync.test.ts kiểm); câu chữ chép từ web nên dùng chung từ điển dịch.
// Không import ../i18n để chạy được trong node:test: msg() chỉ đánh dấu câu cần dịch (t() gọi ở achievementLabels.ts).
const msg = (source: string) => source;

export type Rarity = "bronze" | "silver" | "gold" | "diamond" | "legend";

export const RARITIES: Record<Rarity, { name: string; xp: number }> = {
  bronze: { name: msg("Đồng##rarity"), xp: 20 },
  silver: { name: msg("Bạc##rarity"), xp: 50 },
  gold: { name: msg("Vàng##rarity"), xp: 100 },
  diamond: { name: msg("Kim Cương##rarity"), xp: 250 },
  legend: { name: msg("Huyền Thoại"), xp: 500 },
};

export type AchievementDef = { key: string; group: string; rarity: Rarity; goal: number; name: string; description: string };

const badge = (id: string, rarity: Rarity, goal: number, name: string, description: string): AchievementDef => ({
  key: `badge:${id}`, group: "badge", rarity, goal, name, description,
});

export const BADGES: AchievementDef[] = [
  badge("first-deck", "bronze", 1, msg("Khai Màn Tri Thức"), msg("Hoàn thành 100% bộ thẻ đầu tiên")),
  badge("word-alchemist", "bronze", 1, msg("Nhà Giả Kim Ngôn Từ"), msg("Tạo bộ thẻ công khai đầu tiên")),
  badge("dragon-knight", "bronze", 1, msg("Kỵ Sĩ Luyện Rồng"), msg("Luyện bí kíp lần đầu tiên")),
  badge("sharpshooter", "gold", 1, msg("Chiến Binh Bách Phát Bách Trúng"), msg("Đạt điểm tuyệt đối trong một lượt làm bí kíp")),
  badge("pioneer", "bronze", 1, msg("Nhà Thám Hiểm Tiên Phong"), msg("Hoàn thành chặng hành trang đầu tiên")),
  badge("scholar", "silver", 1, msg("Học Giả Hogwarts"), msg("Đọc xong cuốn sách đầu tiên")),
  badge("dawn-warrior", "silver", 1, msg("Chiến Binh Bình Minh"), msg("Hoàn thành một buổi học hoặc luyện thi trong khung giờ vàng 05:00 – 07:00 sáng")),
  badge("dawn-keeper", "gold", 7, msg("Khởi Đầu Rạng Đông"), msg("Học hoặc luyện thi trong khung giờ vàng 05:00 – 07:00 vào 7 buổi sáng khác nhau")),
  badge("torchbearer", "gold", 1, msg("Người Truyền Lửa Cộng Đồng"), msg("Học liệu của bạn được người khác lưu hoặc chia sẻ")),
  badge("collector", "diamond", 3, msg("Nhà Sưu Tầm Linh Thú"), msg("Sở hữu từ 3 linh thú (Siêu thú hợp thể cũng tính là một)")),
];

export type MilestoneGroup = { id: string; title: string; unit: string; items: AchievementDef[] };

const milestones = (id: string, title: string, description: string, unit: string, steps: [number, Rarity][]): MilestoneGroup => ({
  id, title, unit,
  items: steps.map(([goal, rarity]) => ({ key: `${id}:${goal}`, group: id, rarity, goal, name: title, description })),
});

export const MILESTONE_GROUPS: MilestoneGroup[] = [
  milestones("day-streak", msg("Chuỗi ngày"), msg("Điểm danh {count} ngày liên tiếp"), msg("{count} ngày"), [[3, "bronze"], [7, "bronze"], [14, "silver"], [30, "silver"], [60, "gold"], [100, "diamond"], [180, "diamond"], [365, "legend"]]),
  milestones("week-streak", msg("Chuỗi tuần"), msg("Điểm danh {count} tuần liên tiếp"), msg("{count} tuần"), [[2, "bronze"], [4, "silver"], [8, "silver"], [12, "gold"], [24, "diamond"], [52, "legend"]]),
  milestones("decks", msg("Bộ thẻ tinh thông"), msg("Hoàn thành 100% {count} bộ thẻ"), msg("{count} bộ"), [[1, "bronze"], [5, "bronze"], [10, "silver"], [25, "gold"], [50, "gold"], [100, "diamond"], [200, "legend"]]),
  milestones("exams", msg("Lượt luyện bí kíp"), msg("Làm bí kíp {count} lượt"), msg("{count} lượt"), [[1, "bronze"], [5, "silver"], [15, "silver"], [30, "gold"], [50, "diamond"], [100, "legend"]]),
  milestones("books", msg("Sách đã đọc xong"), msg("Đọc xong {count} cuốn sách"), msg("{count} cuốn"), [[1, "bronze"], [3, "silver"], [10, "gold"], [25, "diamond"], [50, "legend"]]),
  milestones("roleplay", msg("Buổi luyện hội thoại"), msg("Hoàn thành {count} buổi luyện hội thoại"), msg("{count} buổi"), [[1, "bronze"], [5, "bronze"], [15, "silver"], [30, "gold"], [60, "diamond"]]),
  milestones("backpacks", msg("Hành trang chinh phục"), msg("Hoàn thành {count} hành trang"), msg("{count} hành trang"), [[1, "bronze"], [3, "silver"], [5, "gold"], [10, "diamond"], [20, "legend"]]),
];

export const ALL_ACHIEVEMENTS: AchievementDef[] = [...BADGES, ...MILESTONE_GROUPS.flatMap((g) => g.items)];

/** Dữ liệu `GET /achievements/u/:username`. */
export type AchievementsResponse = {
  user: { id: number; displayName: string; username: string };
  isOwner: boolean;
  unlocked: { key: string; unlockedAt: string; xp: number; coin: number }[];
  featured: string | null;
  progress: Record<string, number>;
  streaks: { day: number; week: number };
  best: { day: number; week: number };
};

export type AchievementRow = { item: AchievementDef; unlockedAt: string | null; progress: number; done: boolean };

/** Ghép danh sách thành tựu với dữ liệu thật của server. Mã lạ trong `unlocked` (thành tựu đã bỏ) bị bỏ qua. */
export function rowsOf(items: AchievementDef[], data: Pick<AchievementsResponse, "unlocked" | "progress">): AchievementRow[] {
  const at = new Map(data.unlocked.map((row) => [row.key, row.unlockedAt]));
  return items.map((item) => {
    const unlockedAt = at.get(item.key) ?? null;
    const progress = Math.min(Math.max(Number(data.progress[item.key]) || 0, 0), item.goal);
    return { item, unlockedAt, progress, done: unlockedAt !== null || progress >= item.goal };
  });
}

export const doneCount = (rows: AchievementRow[]) => rows.filter((row) => row.done).length;
