// Nạp ảnh "Javalorant" thành canvas đã tách nền trắng và cắt viền; thiếu ảnh nào thì vẽ vector thay.
import { vectorSprite } from "./vectorSprites";
import { contentBounds, removeCornerSpecks, removeWhiteBackground } from "../../../domain/chromaKey";

const BACKGROUND = "arena-bg";
/** Tên tệp -> cạnh dài nhất khi vẽ. */
const SPRITES = {
  [BACKGROUND]: 0,
  "rifle-viewmodel": 1400,
  "enemy-striker": 800,
  "enemy-sentinel": 800,
  "card-back": 720,
  "agent-avatar": 256,
  "skill-sonar": 192,
};

const spriteUrl = (name) => `${import.meta.env.BASE_URL}games/valorant-listen/${name}.png`;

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
  removeCornerSpecks(pixels.data, canvas.width, canvas.height);
  ctx.putImageData(pixels, 0, 0);
  const box = contentBounds(pixels.data, canvas.width, canvas.height);
  const trimmed = createCanvas(box.width, box.height);
  trimmed.getContext("2d").drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
  return trimmed;
}

/** `{ sprites: { [tên]: canvas | ảnh }, urls: { cardBack, avatar, sonar } }` cho Canvas và cho thẻ <img>. */
export function loadSprites() {
  pending ||= Promise.all(
    Object.entries(SPRITES).map(async ([name, limit]) => {
      try {
        const image = await loadImage(spriteUrl(name));
        return [name, name === BACKGROUND ? image : cutOut(image, limit), true];
      } catch (error) {
        console.warn("Dùng hình vẽ dự phòng:", error.message);
        return [name, vectorSprite(name), false];
      }
    })
  ).then((list) => {
    // Còn thiếu ảnh thì lần sau thử tải lại
    if (list.some(([, , loaded]) => !loaded)) pending = null;
    const sprites = Object.fromEntries(list.map(([name, sprite]) => [name, sprite]));
    return {
      sprites,
      urls: {
        cardBack: sprites["card-back"].toDataURL(),
        avatar: sprites["agent-avatar"].toDataURL(),
        sonar: sprites["skill-sonar"].toDataURL(),
      },
    };
  });
  return pending;
}
