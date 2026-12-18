/**
 * Lộ trình của một hành trang (hàm thuần túy): đường đi trên bản đồ, vị trí các chặng, chặng đang
 * làm và đường dẫn mở từng chặng.
 */

// Hệ tọa độ của bản đồ, cùng tỉ lệ 16:9 với ảnh nền
export const MAP_WIDTH = 1600;
export const MAP_HEIGHT = 900;
export const STAGES_PER_AREA = 8;
export const XP_PER_STAGE = 100;

// Điểm uốn theo tỉ lệ của ảnh nền; đổi ảnh thì đổi các điểm này
const ROUTES = {
  // Đường mòn: từ đồng tuyết, qua đền cổ, hang pha lê, làng, tới đảo bay
  fantasy: {
    curved: true,
    points: [
      [0.13, 0.8], [0.19, 0.6], [0.21, 0.38], [0.33, 0.3], [0.41, 0.42], [0.47, 0.56],
      [0.58, 0.66], [0.69, 0.57], [0.82, 0.62], [0.87, 0.44], [0.75, 0.32], [0.85, 0.2],
    ],
  },
  // Tuyến hành quân gấp khúc qua các trạm tọa độ
  valorant: {
    curved: false,
    points: [
      [0.11, 0.78], [0.19, 0.54], [0.3, 0.56], [0.37, 0.76], [0.49, 0.71], [0.55, 0.5],
      [0.45, 0.35], [0.55, 0.22], [0.68, 0.3], [0.77, 0.58], [0.89, 0.5], [0.86, 0.23],
    ],
  },
};

const SAMPLES_PER_SEGMENT = 24;

const toMap = ([x, y]) => ({ x: x * MAP_WIDTH, y: y * MAP_HEIGHT });
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

// Catmull-Rom: đường mượt đi qua đúng mọi điểm uốn
function spline(p0, p1, p2, p3, s) {
  const axis = (key) =>
    0.5 *
    (2 * p1[key] +
      (p2[key] - p0[key]) * s +
      (2 * p0[key] - 5 * p1[key] + 4 * p2[key] - p3[key]) * s * s +
      (3 * p1[key] - p0[key] - 3 * p2[key] + p3[key]) * s * s * s);
  return { x: axis("x"), y: axis("y") };
}

/** Đường đi của một phong cách: các điểm mẫu kèm quãng đường cộng dồn. */
function sampleRoute(uiStyle) {
  const { points, curved } = ROUTES[uiStyle] ?? ROUTES.valorant;
  const nodes = points.map(toMap);
  const samples = [nodes[0]];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const [p0, p1, p2, p3] = [nodes[i - 1] ?? nodes[i], nodes[i], nodes[i + 1], nodes[i + 2] ?? nodes[i + 1]];
    for (let step = 1; step <= SAMPLES_PER_SEGMENT; step += 1) {
      const s = step / SAMPLES_PER_SEGMENT;
      samples.push(
        curved ? spline(p0, p1, p2, p3, s) : { x: p1.x + (p2.x - p1.x) * s, y: p1.y + (p2.y - p1.y) * s }
      );
    }
  }
  let length = 0;
  return samples.map((point, i) => {
    if (i) length += distance(samples[i - 1], point);
    return { ...point, length };
  });
}

function pointAt(samples, length) {
  const end = samples.findIndex((sample) => sample.length >= length);
  if (end <= 0) return end === 0 ? samples[0] : samples[samples.length - 1];
  const from = samples[end - 1];
  const to = samples[end];
  const ratio = (length - from.length) / (to.length - from.length || 1);
  return { x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio };
}

const pathOf = (points) =>
  points.map((point, i) => `${i ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");

export const areaCount = (stageCount) => Math.max(1, Math.ceil(stageCount / STAGES_PER_AREA));

/**
 * Một khu vực bản đồ: vị trí (theo %) của các chặng trên khu đó, thêm kho báu ở khu cuối;
 * `path` là cả tuyến đường, `travelled` là đoạn đã đi qua.
 */
export function layoutArea(items, area, uiStyle) {
  const first = area * STAGES_PER_AREA;
  const stages = items.slice(first, first + STAGES_PER_AREA);
  const isLast = area === areaCount(items.length) - 1;
  const slots = stages.length + (isLast ? 1 : 0);

  const samples = sampleRoute(uiStyle);
  const total = samples[samples.length - 1].length;
  // Chỉ có kho báu (hành trang trống) thì đặt ở cuối đường
  const lengthOf = (slot) => (slots === 1 ? total : (total * slot) / (slots - 1));
  const spot = (slot) => {
    const { x, y } = pointAt(samples, lengthOf(slot));
    return { x: (x / MAP_WIDTH) * 100, y: (y / MAP_HEIGHT) * 100 };
  };

  // Đường đã qua kéo tới chặng đầu tiên chưa xong; xong hết thì tới cuối khu
  const pending = stages.findIndex((item) => !item.completed);
  const reached = pending === -1 ? lengthOf(Math.max(0, slots - 1)) : lengthOf(pending);

  return {
    nodes: stages.map((item, slot) => ({ item, number: first + slot + 1, ...spot(slot) })),
    treasure: isLast ? spot(slots - 1) : null,
    path: pathOf(samples),
    travelled: stages.length
      ? pathOf([...samples.filter((sample) => sample.length < reached), pointAt(samples, reached)])
      : "",
  };
}

/** Chặng đang thực hiện: chặng đầu tiên chưa hoàn thành; -1 khi đã xong hết. */
export const currentStageIndex = (items) => items.findIndex((item) => !item.completed);

export const stageNumber = (number) => String(number).padStart(2, "0");

/** Phạm vi trang của chặng sách; null khi học cả cuốn. */
export const pageRangeOf = (item) =>
  item.itemType === "TEXTBOOK" && item.pageFrom ? { from: item.pageFrom, to: item.pageTo } : null;

/** Đường dẫn mở một chặng. `backpack` và `stage` để trang đích biết đường quay lại lộ trình. */
export function stageHref(item, folderId) {
  const params = new URLSearchParams();
  if (item.itemType === "SET_GAME") params.set("game", item.gameId);
  if (item.itemType === "TEXTBOOK") params.set("page", pageRangeOf(item)?.from ?? 1);
  params.set("backpack", folderId);
  params.set("stage", item.id);
  return `${item.href}?${params}`;
}

// Bộ thẻ xem được khi chưa đăng nhập; bí kíp, kệ sách và sách thì phải đăng nhập rồi quay lại đúng chỗ
const LOGIN_STAGES = new Set(["EXAM", "BOOKSHELF", "TEXTBOOK"]);
export const needsLogin = (item) => LOGIN_STAGES.has(item.itemType);

/** Đổi chỗ một phần tử tới vị trí mới. */
export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}
