// Tên và mô tả hiển thị của cửa hàng. Giá, gói và quy tắc nằm ở backend (domain/shop.js, checkin.js)
// và về web qua GET /api/economy.
import { msg } from "../i18n";

export const FEATURE_INFO = {
  game_bang_bang: {
    name: msg("Trò chơi Chiến Cơ Huyền Thoại"),
    detail: msg("Luyện nói: đọc đúng đáp án để đội chiến cơ khai hỏa."),
    gameArt: "bang-bang",
  },
  game_wind_blade: {
    name: msg("Trò chơi Phong Thần Kiếm"),
    detail: msg("Luyện viết: vừa né chiêu vừa gõ từ để chém địch."),
    gameArt: "wind-blade",
  },
  multi_definition: {
    name: msg("Chế độ học 1:N"),
    detail: msg("Học một thuật ngữ cùng lúc với nhiều định nghĩa trong Thẻ bài ma thuật."),
  },
  unlimited_live: {
    name: msg("Tổ chức thi vô hạn"),
    detail: msg("Mở phòng thi thật cho mỗi bí kíp bao nhiêu lần cũng được (mặc định 1 lần)."),
  },
  unlimited_backpack: {
    name: msg("Trang bị vô hạn"),
    detail: msg("Mỗi hành trang chứa bao nhiêu chặng cũng được (mặc định 4 chặng)."),
  },
};

export const FREE_BACKPACK_STAGES = 4;

export const VIP_NAMES = {
  vip1: msg("VIP 1: Tân Binh"),
  vip2: msg("VIP 2: Chiến Binh"),
  vip3: msg("VIP 3: Tinh Anh"),
  vip4: msg("VIP 4: Huyền Thoại"),
  vip5: msg("VIP 5: Chí Tôn"),
};

export const ITEM_ART = {
  shard: "/items/key-shard.webp",
  egg: "/items/companion-egg.webp",
  incubator: "/items/incubator.webp",
};

export const CHEST_INFO = {
  day5: { name: msg("Rương 5 Ngày"), art: "/items/chest-day5.webp", hint: msg("GGCoin") },
  day12: { name: msg("Rương 12 Ngày"), art: "/items/chest-day12.webp", hint: msg("GGCoin và Mảnh Chìa Khóa") },
  day21: {
    name: msg("Rương 21 Ngày"),
    art: "/items/chest-day21.webp",
    hint: msg("GGCoin, Mảnh Chìa Khóa và Trứng Trợ Thủ"),
  },
  birthday: {
    name: msg("Rương Sinh Nhật"),
    art: "/items/chest-birthday.webp",
    hint: msg("GGCoin, Mảnh Chìa Khóa và một Trợ Thủ"),
  },
};

// Mốc chuỗi trong một vòng 21 ngày
export const STREAK_MILESTONES = [
  { day: 5, chest: "day5" },
  { day: 12, chest: "day12" },
  { day: 21, chest: "day21" },
];
