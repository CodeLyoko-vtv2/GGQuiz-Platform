/** Hình học phẳng của sân đấu (hàm thuần túy). */
import { WORLD_AREA, WORLD_WIDTH } from "./config.js";

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
export const offset = (point, angle, length) => ({ x: point.x + Math.cos(angle) * length, y: point.y + Math.sin(angle) * length });

/** Kích thước sân theo tỉ lệ khung hình (rộng / cao). */
export function worldSize(aspect) {
  const width = clamp(Math.round(Math.sqrt(WORLD_AREA * aspect)), WORLD_WIDTH.min, WORLD_WIDTH.max);
  return { width, height: Math.round(WORLD_AREA / width) };
}

export const inside = (point, world, margin = 0) => ({
  x: clamp(point.x, margin, world.width - margin),
  y: clamp(point.y, margin, world.height - margin),
});

export function segmentDistance(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const along = length ? clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / length, 0, 1) : 0;
  return Math.hypot(point.x - a.x - dx * along, point.y - a.y - dy * along);
}

/** Hai đoạn thẳng có cắt nhau không. */
export function segmentsCross(a, b, c, d) {
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
}

export function inCone(point, apex, angle, half, radius) {
  if (distance(point, apex) > radius) return false;
  const toPoint = angleTo(apex, point);
  return Math.abs(Math.atan2(Math.sin(toPoint - angle), Math.cos(toPoint - angle))) <= half;
}

/** Điểm xa nhất đi được từ `from` theo `angle` mà còn trong sân. */
export function rayToEdge(from, angle, world, margin = 30) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const tx = dx > 0 ? (world.width - margin - from.x) / dx : dx < 0 ? (margin - from.x) / dx : Infinity;
  const ty = dy > 0 ? (world.height - margin - from.y) / dy : dy < 0 ? (margin - from.y) / dy : Infinity;
  return offset(from, angle, Math.max(0, Math.min(tx, ty)));
}
