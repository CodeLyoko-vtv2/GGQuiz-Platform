// Vật phẩm trang trí: tên và cách vẽ. Giá và quyền sở hữu ở backend (domain/cosmetics.js) qua /api/economy.
// Khung viền vẽ bằng .gg-frame[data-frame], hiệu ứng bục bằng .gg-figure[data-pedestal], phụ kiện Siêu thú
// bằng components/companion/CompanionAccessory.jsx (styles/cosmetics.css).
import { msg } from "../i18n";

export const SLOTS = [
  { id: "frame", label: msg("Khung viền xếp hạng") },
  { id: "pedestal", label: msg("Hiệu ứng bục đứng") },
  { id: "accessory", label: msg("Phụ kiện Siêu thú") },
];

export const COSMETIC_INFO = {
  frame_ember: { name: msg("Khung Hỏa Ngục"), detail: msg("Viền lửa cháy quanh chân dung.") },
  frame_frost: { name: msg("Khung Băng Tinh"), detail: msg("Viền pha lê băng lấp lánh.") },
  frame_aurora: { name: msg("Khung Cực Quang"), detail: msg("Viền cầu vồng chuyển sắc liên tục.") },
  frame_vip: { name: msg("Khung Vương Miện VIP"), detail: msg("Chỉ có trong gói VIP 3.") },
  pedestal_flame: { name: msg("Bục Lửa Thiêng"), detail: msg("Vầng hào quang bốc lửa dưới chân nhân vật.") },
  pedestal_storm: { name: msg("Bục Lôi Phong"), detail: msg("Tia sét xoáy quanh bệ đứng.") },
  pedestal_galaxy: { name: msg("Bục Thiên Hà"), detail: msg("Dải ngân hà xoay quanh bệ đứng.") },
  acc_scarf: { name: msg("Khăn Choàng Chiến Binh"), detail: msg("Khăn đỏ bay phấp phới cho Siêu thú.") },
  acc_crown: { name: msg("Vương Miện Nhỏ"), detail: msg("Chiếc vương miện vàng trên đầu Siêu thú.") },
  acc_halo: { name: msg("Vầng Hào Quang Thánh"), detail: msg("Vòng sáng lơ lửng trên đầu Siêu thú.") },
};

/** Đồ đang mặc của một người dùng (từ danh tính công khai hoặc ví). */
export const equippedOf = (user) => (user?.equippedCosmetics && typeof user.equippedCosmetics === "object" ? user.equippedCosmetics : {});
