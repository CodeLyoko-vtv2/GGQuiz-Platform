/**
 * Xử lý pixel của sprite (mảng RGBA, hàm thuần túy): tách nền trắng bằng loang từ 4 góc,
 * xóa đốm rời ở góc dưới phải và tìm khung bao phần còn lại.
 */

const WHITE = 240;
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Loang từ các điểm `seeds` qua những pixel thỏa `accept`; trả về danh sách chỉ số pixel. */
function flood(width, height, seeds, accept, visited) {
  const queue = [];
  const push = (index) => {
    if (!visited[index] && accept(index)) {
      visited[index] = 1;
      queue.push(index);
    }
  };
  seeds.forEach(push);
  for (let head = 0; head < queue.length; head += 1) {
    const x = queue[head] % width;
    const y = (queue[head] - x) / width;
    for (const [dx, dy] of NEIGHBOURS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < width && ny < height) push(ny * width + nx);
    }
  }
  return queue;
}

/**
 * Chỉ pixel trắng NỐI với góc ảnh mới thành trong suốt, nên chi tiết trắng bên trong giáp (được
 * viền tối bao quanh) còn nguyên. Ảnh vốn đã trong suốt thì không đổi. Trả về số pixel đã xóa.
 */
export function removeWhiteBackground(data, width, height) {
  const isWhite = (i) => data[i * 4 + 3] > 0 && data[i * 4] > WHITE && data[i * 4 + 1] > WHITE && data[i * 4 + 2] > WHITE;
  const corners = [0, width - 1, (height - 1) * width, height * width - 1];
  const removed = flood(width, height, corners, isWhite, new Uint8Array(width * height));
  if (!removed.length) return 0;
  for (const index of removed) data[index * 4 + 3] = 0;

  // Làm mịn biên: pixel sáng còn lại sát vùng vừa xóa thì trong dần theo độ sáng
  const soften = new Map();
  for (const index of removed) {
    const x = index % width;
    const y = (index - x) / width;
    for (const [dx, dy] of NEIGHBOURS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const next = (ny * width + nx) * 4;
      if (!data[next + 3]) continue;
      const light = Math.min(data[next], data[next + 1], data[next + 2]);
      if (light > 200) soften.set(next, Math.round((data[next + 3] * (255 - light)) / 55));
    }
  }
  for (const [offset, alpha] of soften) data[offset + 3] = Math.max(24, alpha);
  return removed.length;
}

/**
 * Nền trắng kẹt giữa tay chân (không nối với góc ảnh). Chỉ xóa mảng trắng tinh, phẳng và đủ lớn,
 * nên tóc trắng hay mặt nạ trắng (có đổ bóng) còn nguyên. Gọi sau `removeWhiteBackground`.
 */
export function removeEnclosedWhite(data, width, height, { minShare = 0.0004, flatness = 251.5 } = {}) {
  const light = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const isPure = (i) => data[i * 4 + 3] > 0 && light(i) >= 247;
  const visited = new Uint8Array(width * height);
  let removed = 0;
  for (let start = 0; start < width * height; start += 1) {
    if (visited[start] || !isPure(start)) continue;
    const blob = flood(width, height, [start], isPure, visited);
    if (blob.length < width * height * minShare) continue;
    if (blob.reduce((sum, i) => sum + light(i), 0) / blob.length < flatness) continue;
    for (const i of blob) data[i * 4 + 3] = 0;
    removed += blob.length;
  }
  return removed;
}

/** Xóa các mảng rời rất nhỏ nằm trọn ở góc dưới phải (dấu đóng trên ảnh tạo bằng AI). */
export function removeCornerSpecks(data, width, height) {
  const visited = new Uint8Array(width * height);
  const solid = (i) => data[i * 4 + 3] > 8;
  const blobs = [];
  for (let start = 0; start < width * height; start += 1) {
    if (!visited[start] && solid(start)) blobs.push(flood(width, height, [start], solid, visited));
  }
  const largest = blobs.reduce((max, blob) => Math.max(max, blob.length), 0);
  for (const blob of blobs) {
    const inCorner = blob.every((i) => i % width > width * 0.84 && i / width > height * 0.84);
    if (inCorner && blob.length < largest * 0.03) for (const i of blob) data[i * 4 + 3] = 0;
  }
}

/** Khung bao các pixel nhìn thấy được; ảnh rỗng thì trả cả khung. */
export function contentBounds(data, width, height, threshold = 16) {
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] <= threshold) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = y;
    }
  }
  if (right < 0) return { x: 0, y: 0, width, height };
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}
