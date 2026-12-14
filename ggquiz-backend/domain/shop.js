// Cửa hàng GGCoin: tính năng bị khóa, vật phẩm, gói VIP và gói nạp. Hàm thuần túy.
// Web chỉ giữ tên và mô tả (ggquiz-web/src/domain/shop.js); mọi giá lấy từ đây qua API.

const FEATURES = {
  game_bang_bang: { price: 500 },
  game_wind_blade: { price: 550 },
  multi_definition: { price: 450 },
  unlimited_live: { price: 600 },
  unlimited_backpack: { price: 550 },
};

const SHARD_PRICE = 60;
const SHARDS_TO_UNLOCK = 10;
const INCUBATOR_PRICE = 350;
const MAX_QUANTITY = 99;

// Giới hạn của tài khoản chưa mở khóa
const FREE_LIVE_SESSIONS = 1;
const FREE_BACKPACK_STAGES = 4;

// Mỗi gói mua một lần. Rẻ hơn mua lẻ từ 26% đến 42%.
const VIP_PACKS = {
  vip1: { price: 790, features: ["multi_definition", "game_bang_bang"], shards: 2, incubators: 0 },
  vip2: { price: 1190, features: ["multi_definition", "game_bang_bang", "game_wind_blade"], shards: 3, incubators: 0 },
  vip3: {
    price: 1590,
    features: ["multi_definition", "game_bang_bang", "game_wind_blade", "unlimited_live"],
    shards: 4,
    incubators: 0,
  },
  vip4: { price: 1990, features: Object.keys(FEATURES), shards: 5, incubators: 1 },
  vip5: { price: 2490, features: Object.keys(FEATURES), shards: 10, incubators: 3 },
};

const TOP_UP_PACKS = [
  { amount: 10000, coin: 100 },
  { amount: 20000, coin: 220 },
  { amount: 50000, coin: 580 },
  { amount: 100000, coin: 1250 },
  { amount: 200000, coin: 2700 },
];
const MAX_PENDING_TOP_UPS = 3;

const findTopUpPack = (amount) => TOP_UP_PACKS.find((pack) => pack.amount === Number(amount));

/** Giá mua lẻ mọi thứ trong gói mà người có `owned` chưa sở hữu. */
function retailOf(pack, owned = []) {
  const features = pack.features.filter((id) => !owned.includes(id));
  return (
    features.reduce((sum, id) => sum + FEATURES[id].price, 0) +
    pack.shards * SHARD_PRICE +
    pack.incubators * INCUBATOR_PRICE
  );
}

/**
 * Giá gói cho một người: đã có tính năng nào thì trừ phần đó, giữ nguyên tỉ lệ giảm,
 * để không ai trả tiền cho thứ mình đã sở hữu.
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
    shards: pack.shards,
    incubators: pack.incubators,
    owned: owned.includes(id),
  };
}

module.exports = {
  FEATURES,
  SHARD_PRICE,
  SHARDS_TO_UNLOCK,
  INCUBATOR_PRICE,
  MAX_QUANTITY,
  FREE_LIVE_SESSIONS,
  FREE_BACKPACK_STAGES,
  VIP_PACKS,
  TOP_UP_PACKS,
  MAX_PENDING_TOP_UPS,
  findTopUpPack,
  quotePack,
};
