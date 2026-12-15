// Cửa hàng GGCoin: trò chơi bị khóa, Chìa khóa, vật phẩm, gói VIP và gói nạp. Hàm thuần túy, kiểm thử ở
// test/shop.test.js. Web chỉ giữ tên và mô tả (ggquiz-web/src/domain/shop.js); mọi giá lấy từ đây qua API.
const { EGG_TIERS, INCUBATOR } = require("./incubation");
const { COSMETICS } = require("./cosmetics");

// Bốn trò chơi luyện kỹ năng bị khóa. Cửa hàng không bán đứt từng trò: mỗi trò mở bằng một Chìa khóa
// (mua bằng GGCoin hoặc nhặt từ rương), hoặc đi kèm gói VIP. Mọi tính năng học tập khác đều miễn phí.
const GAMES = ["game_bang_bang", "game_javalorant", "game_wind_blade", "game_magic_duel"];
const KEY_PRICE = 800;
const KEYS_PER_GAME = 1;
const MAX_QUANTITY = 20;

// Mảnh chìa khóa đã bỏ: số mảnh còn trong ví đổi sang Chìa khóa (10 mảnh = 1 chìa), mảnh lẻ hoàn GGCoin
const LEGACY_SHARDS_PER_KEY = 10;
const LEGACY_SHARD_REFUND = 60;

/** Đổi số mảnh cũ: { keys, refund }. */
const convertLegacyShards = (shards) => ({
  keys: Math.floor(Math.max(0, shards) / LEGACY_SHARDS_PER_KEY),
  refund: (Math.max(0, shards) % LEGACY_SHARDS_PER_KEY) * LEGACY_SHARD_REFUND,
});

// Ba gói, mỗi gói mua một lần. `adFree`: chủ gói không bao giờ thấy quảng cáo.
// `eggs`: { bậc trứng: số quả }; `cosmetics`: vật phẩm trang trí chỉ có trong gói.
const VIP_PACKS = {
  vip1: {
    price: 1690,
    features: ["game_bang_bang", "game_javalorant"],
    keys: 0,
    incubators: 1,
    eggs: { common: 1 },
    cosmetics: [],
    adFree: true,
  },
  vip2: {
    price: 2990,
    features: ["game_bang_bang", "game_javalorant", "game_wind_blade"],
    keys: 1,
    incubators: 1,
    eggs: { rare: 1 },
    cosmetics: [],
    adFree: true,
  },
  vip3: {
    price: 5990,
    features: GAMES,
    keys: 2,
    incubators: 2,
    eggs: { rare: 1, legendary: 1 },
    cosmetics: ["frame_vip"],
    adFree: true,
  },
};

// Gói đã ngừng bán nhưng người mua trước đó vẫn giữ nguyên quyền lợi
const LEGACY_PACKS = {
  vip4: { features: GAMES, adFree: true },
  vip5: { features: GAMES, adFree: true },
};

const packRights = (id) => VIP_PACKS[id] || LEGACY_PACKS[id] || null;

/**
 * Những gì người có danh sách `unlocked` đang sở hữu. Gói đã mua luôn mang theo nội dung hiện tại
 * của nó, nên trò mới thêm vào một gói thì người mua gói trước đó cũng có.
 */
const ownedFeatures = (unlocked = []) => [
  ...new Set([...unlocked, ...unlocked.flatMap((id) => packRights(id)?.features || [])]),
];

const hasAdFree = (unlocked = []) => unlocked.some((id) => packRights(id)?.adFree);

const isGame = (id) => GAMES.includes(id);

/* ---------- Nạp GGCoin ---------- */

// 100 GGCoin cho mỗi 10.000đ; gói lớn tặng thêm. Lần nạp thành công đầu tiên được nhân đôi phần gốc.
const TOP_UP_PACKS = [
  { id: "p10", amount: 10000, coin: 100, bonus: 0 },
  { id: "p20", amount: 20000, coin: 200, bonus: 10 },
  { id: "p50", amount: 50000, coin: 500, bonus: 50 },
  { id: "p100", amount: 100000, coin: 1000, bonus: 150 },
  { id: "p200", amount: 200000, coin: 2000, bonus: 400 },
  { id: "p500", amount: 500000, coin: 5000, bonus: 1250 },
];
const FIRST_TOP_UP_MULTIPLIER = 2;
// Yêu cầu chuyển khoản thủ công (luồng cũ, chỉ còn để quản trị viên xử lý nốt)
const MAX_PENDING_TOP_UPS = 3;

const findTopUpPack = (idOrAmount) =>
  TOP_UP_PACKS.find((pack) => pack.id === idOrAmount || pack.amount === Number(idOrAmount)) || null;

/** GGCoin nhận được khi nạp gói `pack`: { base, bonus, firstBonus, total }. */
function topUpCoins(pack, isFirstTopUp) {
  const firstBonus = isFirstTopUp ? pack.coin * (FIRST_TOP_UP_MULTIPLIER - 1) : 0;
  return { base: pack.coin, bonus: pack.bonus, firstBonus, total: pack.coin + pack.bonus + firstBonus };
}

/* ---------- Gói VIP ---------- */

const eggsValue = (eggs = {}) =>
  Object.entries(eggs).reduce((sum, [tier, count]) => sum + EGG_TIERS[tier].price * count, 0);
const cosmeticsValue = (ids = []) => ids.reduce((sum, id) => sum + (COSMETICS[id]?.value || 0), 0);

/** Giá mua lẻ mọi thứ trong gói mà người có `owned` chưa sở hữu (mỗi trò tính bằng giá một Chìa khóa). */
function retailOf(pack, owned = []) {
  const features = pack.features.filter((id) => !owned.includes(id));
  return (
    features.length * KEYS_PER_GAME * KEY_PRICE +
    pack.keys * KEY_PRICE +
    pack.incubators * INCUBATOR.price +
    eggsValue(pack.eggs) +
    cosmeticsValue(pack.cosmetics)
  );
}

/**
 * Giá gói cho một người: đã có trò nào thì trừ phần đó, giữ nguyên tỉ lệ giảm, để không ai trả tiền
 * cho thứ mình đã sở hữu.
 */
function quotePack(id, owned = []) {
  const pack = VIP_PACKS[id];
  const full = retailOf(pack);
  const retail = retailOf(pack, owned);
  const price = retail === full ? pack.price : Math.round((pack.price * retail) / full / 10) * 10;
  return {
    id,
    price,
    retail,
    discount: Math.round((1 - pack.price / full) * 100),
    features: pack.features,
    keys: pack.keys,
    incubators: pack.incubators,
    eggs: pack.eggs,
    cosmetics: pack.cosmetics,
    adFree: Boolean(pack.adFree),
    owned: owned.includes(id),
  };
}

module.exports = {
  GAMES,
  KEY_PRICE,
  KEYS_PER_GAME,
  MAX_QUANTITY,
  LEGACY_SHARDS_PER_KEY,
  convertLegacyShards,
  VIP_PACKS,
  LEGACY_PACKS,
  TOP_UP_PACKS,
  FIRST_TOP_UP_MULTIPLIER,
  MAX_PENDING_TOP_UPS,
  findTopUpPack,
  topUpCoins,
  retailOf,
  quotePack,
  ownedFeatures,
  hasAdFree,
  isGame,
};
