import { t } from "../i18n";

export const DEFAULT_AVATARS = [
  { id: "jett", name: "Jett", game: "Valorant", seed: "Jett-GG" },
  { id: "phoenix", name: "Phoenix", game: "Valorant", seed: "Phoenix-GG" },
  { id: "sage", name: "Sage", game: "Valorant", seed: "Sage-GG" },
  { id: "omen", name: "Omen", game: "Valorant", seed: "Omen-GG" },
  { id: "reyna", name: "Reyna", game: "Valorant", seed: "Reyna-GG" },
  { id: "yasuo", name: "Yasuo", game: "LoL", seed: "Yasuo-GG" },
  { id: "ahri", name: "Ahri", game: "LoL", seed: "Ahri-GG" },
  { id: "jinx", name: "Jinx", game: "LoL", seed: "Jinx-GG" },
  { id: "ct", name: "CT", game: "CS2", seed: "Counter-GG" },
  { id: "ghost", name: "Ghost", game: "CS2", seed: "Ghost-GG" },
  { id: "invoker", name: "Invoker", game: "DOTA 2", seed: "Invoker-GG" },
  { id: "pudge", name: "Pudge", game: "DOTA 2", seed: "Pudge-GG" },
].map((item) => ({
  ...item,
  src: `https://api.dicebear.com/9.x/adventurer/svg?seed=${encodeURIComponent(item.seed)}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`,
}));

export function resizeImageFile(file, max = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(t("Không đọc được ảnh")));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.onerror = () => reject(new Error(t("Ảnh không hợp lệ")));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
