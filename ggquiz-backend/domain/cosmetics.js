// Vật phẩm trang trí (chỉ để nhìn, không mạnh hơn): khung viền xếp hạng, hiệu ứng bục đứng và phụ kiện
// cho Siêu thú. Hàm thuần túy. Web giữ tên và cách vẽ (ggquiz-web/src/domain/cosmetics.js).

const SLOTS = ["frame", "pedestal", "accessory"];

// `price`: giá bán bằng GGCoin (null = không bán, chỉ có trong gói); `value`: giá trị khi tính giá gói VIP
const COSMETICS = {
  frame_ember: { slot: "frame", price: 900, value: 900 },
  frame_frost: { slot: "frame", price: 900, value: 900 },
  frame_aurora: { slot: "frame", price: 1800, value: 1800 },
  frame_vip: { slot: "frame", price: null, value: 1500 },
  pedestal_flame: { slot: "pedestal", price: 1200, value: 1200 },
  pedestal_storm: { slot: "pedestal", price: 1200, value: 1200 },
  pedestal_galaxy: { slot: "pedestal", price: 2400, value: 2400 },
  acc_scarf: { slot: "accessory", price: 500, value: 500 },
  acc_crown: { slot: "accessory", price: 700, value: 700 },
  acc_halo: { slot: "accessory", price: 1100, value: 1100 },
};

const isCosmetic = (id) => Object.hasOwn(COSMETICS, id);

/** Đồ đang mặc, chỉ giữ món còn tồn tại, đúng ô và thuộc về người đó: { frame?, pedestal?, accessory? }. */
function cleanEquipped(equipped, owned = []) {
  const result = {};
  for (const slot of SLOTS) {
    const id = equipped?.[slot];
    if (isCosmetic(id) && COSMETICS[id].slot === slot && owned.includes(id)) result[slot] = id;
  }
  return result;
}

/** Đồ mặc sau khi mặc (`id`) hoặc tháo (`id` null) ở ô `slot`. Ném lỗi chữ khi không hợp lệ. */
function equip(equipped, owned, slot, id) {
  if (!SLOTS.includes(slot)) throw new Error("Ô trang trí không hợp lệ");
  const next = { ...cleanEquipped(equipped, owned) };
  if (id === null || id === undefined || id === "") {
    delete next[slot];
    return next;
  }
  if (!isCosmetic(id) || COSMETICS[id].slot !== slot) throw new Error("Vật phẩm không hợp với ô này");
  if (!owned.includes(id)) throw new Error("Bạn chưa sở hữu vật phẩm này");
  next[slot] = id;
  return next;
}

module.exports = { SLOTS, COSMETICS, isCosmetic, cleanEquipped, equip };
