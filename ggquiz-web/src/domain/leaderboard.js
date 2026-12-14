/** Bảng xếp hạng người học (hàm thuần túy). */

// Ba hạng đầu có hào quang và huy chương riêng
const PEDESTAL_TIERS = ["gold", "silver", "bronze"];

export const pedestalTier = (position) => PEDESTAL_TIERS[position - 1] || "standard";

export const PODIUM_SIZE = 3;
