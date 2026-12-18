/** Chọn hướng bung và chiều cao cho hộp thả, tính theo khoảng trống quanh nút bấm. Hàm thuần. */

// Chừa chỗ cho thanh trên cùng khi hộp mở ngược lên
const TOPBAR_HEIGHT = 72;
const EDGE_GAP = 12;

/**
 * Mặc định mở xuống. Chỉ lật lên khi bên dưới còn ít hơn `comfort` px và bên trên rộng hơn.
 * `rect` là getBoundingClientRect() của nút; `needed` là chiều cao hộp khi đủ chỗ.
 * @returns {{ up: boolean, height: number }}
 */
export function placeDropdown(rect, { viewportHeight, needed, comfort = needed, minHeight = 160 }) {
  const below = viewportHeight - rect.bottom - EDGE_GAP;
  const above = rect.top - TOPBAR_HEIGHT;
  const up = below < Math.min(needed, comfort) && above > below;
  return { up, height: Math.max(minHeight, Math.min(needed, up ? above : below)) };
}
