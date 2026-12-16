// Tên và mô tả hiển thị của cửa hàng. Giá, gói và quy tắc nằm ở backend (domain/shop.js, checkin.js,
// incubation.js, cosmetics.js) và về web qua GET /api/economy.
import { msg } from "../i18n";

// Bốn trò chơi bị khóa: mở bằng Chìa khóa hoặc gói VIP (backend domain/shop.js)
export const FEATURE_INFO = {
  game_bang_bang: {
    name: msg("Trò chơi Chiến Cơ Huyền Thoại"),
    detail: msg("Luyện nói: đọc đúng đáp án để đội chiến cơ khai hỏa."),
    gameArt: "bang-bang",
  },
  game_javalorant: {
    name: msg("Trò chơi Javalorant"),
    detail: msg("Luyện nghe: nghe kẻ địch đọc, gõ đúng để khai hỏa."),
    gameArt: "valorant-listen",
  },
  game_wind_blade: {
    name: msg("Trò chơi Phong Thần Kiếm"),
    detail: msg("Luyện viết: vừa né chiêu vừa gõ từ để chém địch."),
    gameArt: "wind-blade",
  },
  game_magic_duel: {
    name: msg("Trò chơi Đấu Trường Bài Ma Thuật"),
    detail: msg("Luyện đọc: đọc đề trên bàn, đánh đúng lá để xả hết bài."),
    gameArt: "magic-duel",
  },
};

export const VIP_NAMES = {
  vip1: msg("VIP 1: Tân Binh"),
  vip2: msg("VIP 2: Chiến Binh"),
  vip3: msg("VIP 3: Tinh Anh"),
};

// Chìa khóa dùng lại hình của Mảnh Chìa Khóa cũ
export const ITEM_ART = {
  key: "/items/key-shard.webp",
  egg: "/items/companion-egg.webp",
  incubator: "/items/incubator.webp",
};

// Trứng theo bậc: cùng một hình, khác màu và ánh sáng (styles/shop.css, .gg-egg[data-tier])
export const EGG_INFO = {
  common: { name: msg("Trứng Thường"), detail: msg("Nở ra Siêu thú cấp 1, 1 sao.") },
  rare: { name: msg("Trứng Hiếm"), detail: msg("Nở ra Siêu thú cấp 5, 2 sao.") },
  legendary: { name: msg("Trứng Huyền Thoại"), detail: msg("Nở ra Siêu thú cấp 10, 3 sao.") },
};
export const EGG_ORDER = ["common", "rare", "legendary"];

// Bùa Đóng Băng Trứng (backend domain/incubation.js, EGG_CHARM): tự dùng khi một quả trứng sắp hỏng
export const CHARM_INFO = {
  name: msg("Bùa Đóng Băng Trứng"),
  detail: msg("Tự dùng khi một quả trứng sắp hỏng vì bị bỏ bê: đóng băng ngày đó cho mọi quả trứng. Mỗi tuần dùng tối đa 1 lá."),
};

export const CHEST_INFO = {
  day5: { name: msg("Rương 5 Ngày"), art: "/items/chest-day5.webp", hint: msg("GGCoin") },
  day12: { name: msg("Rương 12 Ngày"), art: "/items/chest-day12.webp", hint: msg("GGCoin, may mắn thì có Chìa khóa") },
  day21: {
    name: msg("Rương 21 Ngày"),
    art: "/items/chest-day21.webp",
    hint: msg("GGCoin, một quả trứng, may mắn thì có Chìa khóa"),
  },
  birthday: {
    name: msg("Rương Sinh Nhật"),
    art: "/items/chest-birthday.webp",
    hint: msg("GGCoin, Trứng Thường, may mắn thì có Chìa khóa"),
  },
};

// Mốc chuỗi trong một vòng 21 ngày
export const STREAK_MILESTONES = [
  { day: 5, chest: "day5" },
  { day: 12, chest: "day12" },
  { day: 21, chest: "day21" },
];

/** Tổng số trứng mọi bậc. */
export const eggCount = (eggs) => Object.values(eggs || {}).reduce((sum, count) => sum + (count || 0), 0);
