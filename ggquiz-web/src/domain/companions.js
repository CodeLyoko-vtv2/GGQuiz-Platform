// Phần hiển thị của trợ thủ linh thú. Giá và giới hạn phải khớp backend (domain/companions.js).
// Tên trợ thủ là tên riêng, không dịch.
import { msg } from "../i18n";

export const SPECIES = {
  "huyet-doi": { name: "Huyết Dơi Hầu Cận", art: "bat" },
  "thanh-giap": { name: "Thánh Giáp Trùng", art: "beetle" },
};
export const FUSION_NAME = "Huyết Giáp Thần Thú";

export const DOMAINS = {
  language: {
    title: msg("Sư phạm Ngoại ngữ"),
    detail: msg("Tiếng Việt, Anh, Hàn, Nhật, Trung: ngữ pháp, từ vựng, phát âm, dịch thuật, ra đề và chữa bài."),
  },
  it: {
    title: msg("Công nghệ Thông tin"),
    detail: msg("Lập trình, giải thuật, cơ sở dữ liệu, mạng, an toàn thông tin, AI và thiết kế hệ thống."),
  },
};

import { MAX_LEVEL } from "./companionLook.js";

export { MAX_LEVEL };
export const MAX_STARS = 10;
export const FUSION = { price: 1600, min: 2, max: 5 };
export const OVERCHARGE = [
  { id: "day", price: 500, label: msg("Gói 24 giờ") },
  { id: "week", price: 2500, label: msg("Gói 7 ngày") },
];

const levelUpCost = (level) => 30 + level * 8;

/** Giá tăng `times` cấp liên tiếp từ cấp `level` (dừng ở cấp tối đa). */
export function levelsCost(level, times) {
  let total = 0;
  for (let at = level; at < Math.min(MAX_LEVEL, level + times); at += 1) total += levelUpCost(at);
  return total;
}

export const companionName = (companion) =>
  companion?.species === "fusion" ? FUSION_NAME : SPECIES[companion?.species]?.name || SPECIES["huyet-doi"].name;

/** Hình đại diện: "bat", "beetle" hoặc "beast" (hợp thể). */
export const companionArt = (companion) =>
  companion?.species === "fusion" ? "beast" : SPECIES[companion?.species]?.art || "bat";


// Dáng vẻ (cỡ theo cấp, màu theo sao, Cường hóa) ở domain/companionLook.js, tệp thuần để kiểm thử bằng Node
export { isCharged, lookOf, starTier } from "./companionLook.js";
