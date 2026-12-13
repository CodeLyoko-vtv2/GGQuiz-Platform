// Nạp ảnh của trò chơi thành canvas đã tách nền trắng và cắt viền; thiếu ảnh nào thì vẽ vector thay.
import { vectorSprite } from "./vectorSprites";
import { contentBounds, removeCornerSpecks, removeEnclosedWhite, removeWhiteBackground } from "../../../domain/chromaKey";

const BACKGROUND = "arena-bg";
/** Tên tệp -> cạnh dài nhất sau khi thu nhỏ (0: ảnh nền, giữ nguyên). */
const SPRITES = {
  [BACKGROUND]: 0,
  hero: 640,
  "rival-blade": 640,
  "rival-shade": 640,
  "ally-colossus": 640,
  "grunt-melee": 420,
  "grunt-caster": 420,
};

const spriteUrl = (name) => `${import.meta.env.BASE_URL}games/wind-blade/${name}.png`;

let pending = null;

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Không tải được ${url}`));
    image.src = url;
  });
}

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function cutOut(image, limit) {
  const scale = Math.min(1, limit / Math.max(image.width, image.height));
  const canvas = createCanvas(Math.round(image.width * scale), Math.round(image.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  removeWhiteBackground(pixels.data, canvas.width, canvas.height);
  removeEnclosedWhite(pixels.data, canvas.width, canvas.height);
  removeCornerSpecks(pixels.data, canvas.width, canvas.height);
  ctx.putImageData(pixels, 0, 0);
  const box = contentBounds(pixels.data, canvas.width, canvas.height);
  const trimmed = createCanvas(box.width, box.height);
  trimmed.getContext("2d").drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
  return trimmed;
}

/** `{ [tên]: canvas | ảnh }`. Lần nạp đủ ảnh được giữ lại cho các trận sau. */
export function loadSprites() {
  pending ||= Promise.all(
    Object.entries(SPRITES).map(async ([name, limit]) => {
      try {
        const image = await loadImage(spriteUrl(name));
        return [name, limit ? cutOut(image, limit) : image, true];
      } catch (error) {
        console.warn("Dùng hình vẽ dự phòng:", error.message);
        return [name, vectorSprite(name), false];
      }
    })
  ).then((list) => {
    // Còn thiếu ảnh thì lần sau thử tải lại
    if (list.some(([, , loaded]) => !loaded)) pending = null;
    return Object.fromEntries(list.map(([name, sprite]) => [name, sprite]));
  });
  return pending;
}
