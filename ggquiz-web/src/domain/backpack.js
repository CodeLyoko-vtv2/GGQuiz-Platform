/**
 * Mẫu balo của hành trang (hàm thuần túy). Mỗi mã có một dáng ở mỗi phong cách: balo da ở Fantasy,
 * balo chiến thuật ở Valorant. Mã trùng với BACKPACKS ở máy chủ (domain/folderItem.js);
 * màu nằm ở components/backpack/backpack.css.
 */
import { msg, t } from "../i18n";

export const BACKPACKS = [
  { id: "classic", names: { fantasy: msg("Nâu cổ điển"), valorant: msg("Đen Carbon") } },
  { id: "forest", names: { fantasy: msg("Xanh lục bảo"), valorant: msg("Rằn ri chiến dịch") } },
  { id: "azure", names: { fantasy: msg("Xanh sapphire"), valorant: msg("Xanh Radianite") } },
  { id: "ember", names: { fantasy: msg("Đỏ ruby"), valorant: msg("Xám thép") } },
];

/** Mẫu của một hành trang; hành trang cũ chưa chọn thì chia đều theo mã để không giống hệt nhau. */
export function backpackOf(folder) {
  const chosen = BACKPACKS.find((pack) => pack.id === folder?.backpack);
  return (chosen ?? BACKPACKS[(Number(folder?.id) || 0) % BACKPACKS.length]).id;
}

export function backpackName(id, uiStyle) {
  const pack = BACKPACKS.find((item) => item.id === id) ?? BACKPACKS[0];
  return t(pack.names[uiStyle] ?? pack.names.valorant);
}
