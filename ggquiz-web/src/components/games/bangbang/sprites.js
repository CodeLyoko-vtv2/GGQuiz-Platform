// Nạp ảnh của trò chơi thành canvas đã tách nền và cắt viền; thiếu ảnh nào thì vẽ vector thay.
import { vectorSprite } from "./vectorSprites";
import { SPRITE_NAMES } from "../../../domain/bangbang/config";
import { contentBounds, removeCornerSpecks, removeWhiteBackground } from "../../../domain/chromaKey";

const MAX_SPRITE = 448;
const MAX_BOSS = 640;
const BACKGROUND = "battlefield-bg";

export const spriteUrl = (name) => `${import.meta.env.BASE_URL}games/bang-bang/${name}.png`;

let pending = null;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Không tải được ${url}`));
    image.src = url;
  });
}

function draw(source, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, width, height);
  return { canvas, ctx };
}

function cutOut(image, limit) {
  const scale = Math.min(1, limit / Math.max(image.width, image.height));
  const { canvas, ctx } = draw(image, Math.round(image.width * scale), Math.round(image.height * scale));
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  removeWhiteBackground(pixels.data, canvas.width, canvas.height);
  removeCornerSpecks(pixels.data, canvas.width, canvas.height);
  ctx.putImageData(pixels, 0, 0);
  const box = contentBounds(pixels.data, canvas.width, canvas.height);
  const trimmed = document.createElement("canvas");
  trimmed.width = box.width;
  trimmed.height = box.height;
  trimmed.getContext("2d").drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
  return trimmed;
}

/** `{ sprites: { [tên]: canvas }, missing: [tên] }`. Lần nạp đủ ảnh được giữ lại cho các trận sau. */
export function loadSprites() {
  pending ||= Promise.all(
    SPRITE_NAMES.map(async (name) => {
      try {
        const image = await loadImage(spriteUrl(name));
        if (name === BACKGROUND) return [name, image, true];
        return [name, cutOut(image, name === "alien-boss" ? MAX_BOSS : MAX_SPRITE), true];
      } catch (error) {
        console.warn("Dùng hình vẽ dự phòng:", error.message);
        return [name, vectorSprite(name), false];
      }
    })
  ).then((list) => {
    const missing = list.filter(([, , loaded]) => !loaded).map(([name]) => name);
    // Còn thiếu ảnh thì lần sau thử tải lại
    if (missing.length) pending = null;
    return { sprites: Object.fromEntries(list.map(([name, canvas]) => [name, canvas])), missing };
  });
  return pending;
}
