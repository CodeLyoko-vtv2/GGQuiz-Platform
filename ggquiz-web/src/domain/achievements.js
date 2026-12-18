// Phần hiển thị của thành tựu: tên, mô tả, độ hiếm. Mã, ngưỡng và thưởng phải khớp với
// backend domain/achievements.js: sửa thì sửa cả hai.
import { msg, t } from "../i18n";

export const RARITIES = {
  bronze: { name: msg("Đồng##rarity"), xp: 20 },
  silver: { name: msg("Bạc##rarity"), xp: 50 },
  gold: { name: msg("Vàng##rarity"), xp: 100 },
  diamond: { name: msg("Kim Cương##rarity"), xp: 250 },
  legend: { name: msg("Huyền Thoại"), xp: 500 },
};

const badge = (id, rarity, goal, name, description) => ({
  key: `badge:${id}`,
  group: "badge",
  art: id,
  rarity,
  goal,
  name,
  description,
});

export const BADGES = [
  badge("first-deck", "bronze", 1, msg("Khai Màn Tri Thức"), msg("Hoàn thành 100% bộ thẻ đầu tiên")),
  badge("word-alchemist", "bronze", 1, msg("Nhà Giả Kim Ngôn Từ"), msg("Tạo bộ thẻ công khai đầu tiên")),
  badge("dragon-knight", "bronze", 1, msg("Kỵ Sĩ Luyện Rồng"), msg("Luyện bí kíp lần đầu tiên")),
  badge("sharpshooter", "gold", 1, msg("Chiến Binh Bách Phát Bách Trúng"), msg("Đạt điểm tuyệt đối trong một lượt làm bí kíp")),
  badge("pioneer", "bronze", 1, msg("Nhà Thám Hiểm Tiên Phong"), msg("Hoàn thành chặng hành trang đầu tiên")),
  badge("scholar", "silver", 1, msg("Học Giả Hogwarts"), msg("Đọc xong cuốn sách đầu tiên")),
  badge(
    "dawn-warrior",
    "silver",
    1,
    msg("Chiến Binh Bình Minh"),
    msg("Hoàn thành một buổi học hoặc luyện thi trong khung giờ vàng 05:00 – 07:00 sáng")
  ),
  badge(
    "dawn-keeper",
    "gold",
    7,
    msg("Khởi Đầu Rạng Đông"),
    msg("Học hoặc luyện thi trong khung giờ vàng 05:00 – 07:00 vào 7 buổi sáng khác nhau")
  ),
  badge("torchbearer", "gold", 1, msg("Người Truyền Lửa Cộng Đồng"), msg("Học liệu của bạn được người khác lưu hoặc chia sẻ")),
  badge("collector", "diamond", 3, msg("Nhà Sưu Tầm Linh Thú"), msg("Sở hữu từ 3 linh thú (Siêu thú hợp thể cũng tính là một)")),
];

const milestones = (group, art, title, description, unit, steps) => ({
  id: group,
  title,
  unit,
  items: steps.map(([goal, rarity]) => ({ key: `${group}:${goal}`, group, art, rarity, goal, title, description })),
});

export const MILESTONE_GROUPS = [
  milestones("day-streak", "day-streak", msg("Chuỗi ngày"), msg("Điểm danh {count} ngày liên tiếp"), msg("{count} ngày"), [
    [3, "bronze"], [7, "bronze"], [14, "silver"], [30, "silver"], [60, "gold"], [100, "diamond"], [180, "diamond"], [365, "legend"],
  ]),
  milestones("week-streak", "week-streak", msg("Chuỗi tuần"), msg("Điểm danh {count} tuần liên tiếp"), msg("{count} tuần"), [
    [2, "bronze"], [4, "silver"], [8, "silver"], [12, "gold"], [24, "diamond"], [52, "legend"],
  ]),
  milestones("decks", "decks", msg("Bộ thẻ tinh thông"), msg("Hoàn thành 100% {count} bộ thẻ"), msg("{count} bộ"), [
    [1, "bronze"], [5, "bronze"], [10, "silver"], [25, "gold"], [50, "gold"], [100, "diamond"], [200, "legend"],
  ]),
  milestones("exams", "exams", msg("Lượt luyện bí kíp"), msg("Làm bí kíp {count} lượt"), msg("{count} lượt"), [
    [1, "bronze"], [5, "silver"], [15, "silver"], [30, "gold"], [50, "diamond"], [100, "legend"],
  ]),
  milestones("books", "books", msg("Sách đã đọc xong"), msg("Đọc xong {count} cuốn sách"), msg("{count} cuốn"), [
    [1, "bronze"], [3, "silver"], [10, "gold"], [25, "diamond"], [50, "legend"],
  ]),
  milestones("roleplay", "roleplay", msg("Buổi luyện hội thoại"), msg("Hoàn thành {count} buổi luyện hội thoại"), msg("{count} buổi"), [
    [1, "bronze"], [5, "bronze"], [15, "silver"], [30, "gold"], [60, "diamond"],
  ]),
  milestones("backpacks", "backpacks", msg("Hành trang chinh phục"), msg("Hoàn thành {count} hành trang"), msg("{count} hành trang"), [
    [1, "bronze"], [3, "silver"], [5, "gold"], [10, "diamond"], [20, "legend"],
  ]),
];

const BY_KEY = new Map([...BADGES, ...MILESTONE_GROUPS.flatMap((group) => group.items)].map((item) => [item.key, item]));

export const achievementByKey = (key) => BY_KEY.get(key) || null;

/** Tên hiển thị: huy hiệu dùng tên riêng, cột mốc ghép tên nhóm với ngưỡng. */
export const achievementName = (item) => (item.group === "badge" ? t(item.name) : `${t(item.title)} ${item.goal}`);

export const achievementDescription = (item) => t(item.description, { count: item.goal });

export const rarityName = (item) => t(RARITIES[item.rarity].name);
