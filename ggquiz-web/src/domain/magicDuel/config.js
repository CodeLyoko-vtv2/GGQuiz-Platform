/** Toàn bộ số liệu cân bằng của "Đấu Trường Bài Ma Thuật" (hằng thuần túy). */

/** Mỗi trận tối đa bấy nhiêu thẻ; trên tay luôn bổ sung cho đủ HAND_SIZE khi còn bài chờ rút. */
export const MAX_CARDS = 30;
export const MIN_CARDS = 4;
export const HAND_SIZE = 7;
/** Bài phạt không làm bài trên tay vượt mức này; lá thừa xuống xấp chờ rút. */
export const HAND_MAX = 10;

export const LP_OPTIONS = [4000, 8000];

/** Đánh đúng trong khoảng này là "chặt bài phản đòn". */
export const FAST_MS = 2500;

/** Mỗi chuỗi đúng chừng này lá thì mở một mảnh phong ấn; đủ PIECES mảnh là thắng ngay. */
export const PIECE_EVERY = 3;
export const PIECES = 5;

export const SUPPORTS = ["mage", "fairy", "black"];
export const SUPPORT_EVERY = 2;
export const SUPPORT_MAX = 3;
/** Xác suất rút trúng "lá Phép" mỗi lần bổ sung bài lên tay. */
export const SPELL_CHANCE = 0.08;

export const HEAL = 1000;
export const HEAL_WITH_MAGE = 500;

export const GODS = ["crystal", "titan", "storm", "sun"];
export const CRYSTAL_DAMAGE = 1200;
export const TITAN_LOCKS = 2;
export const STORM = { factor: 0.7, turns: 2 };
export const SUN = { pairs: 3, bonus: 1500, damage: 1500, factor: 0.75 };

export const MAX_TURN_MS = 45000;

/**
 * Thời gian đọc = baseMs + perCharMs × số ký tự của đề (và của bài trên tay, tính một phần).
 * dealMs: nhịp máy đánh bài; counterMs: hạn phản đòn Bạch Tinh Long.
 */
export const DIFFICULTIES = {
  rookie: { baseMs: 15000, perCharMs: 90, damage: 300, godEvery: 6, counterMs: 6000, dealMs: 520, keyword: true },
  pro: { baseMs: 10000, perCharMs: 60, damage: 500, godEvery: 4, counterMs: 4000, dealMs: 380, keyword: false },
  king: { baseMs: 7000, perCharMs: 45, damage: 700, godEvery: 3, counterMs: 4000, dealMs: 240, keyword: false },
};
