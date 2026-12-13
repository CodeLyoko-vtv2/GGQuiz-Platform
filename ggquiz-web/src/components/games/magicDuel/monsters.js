// Tám quái thú: tệp tranh (public/games/yugioh-tienlen/), cấp sao, chỉ số và màu khung.

export const GAME_ART = {
  mat: "duel-mat",
  back: "yugioh-card-back",
};

export const MONSTERS = {
  mage: { art: "dark-magician", level: 7, atk: "2500", def: "2100", color: "#8b5cf6" },
  fairy: { art: "dark-magician-girl", level: 6, atk: "2000", def: "1700", color: "#ec4899" },
  black: { art: "red-eyes", level: 7, atk: "2400", def: "2000", color: "#ef4444" },
  seal: { art: "exodia", level: 10, atk: "∞", def: "∞", color: "#f59e0b" },
  crystal: { art: "blue-eyes", level: 8, atk: "3000", def: "2500", color: "#38bdf8" },
  titan: { art: "obelisk", level: 10, atk: "4000", def: "4000", color: "#3b82f6" },
  storm: { art: "slifer", level: 10, atk: "?", def: "?", color: "#dc2626" },
  sun: { art: "ra", level: 10, atk: "?", def: "?", color: "#eab308" },
};

export const artUrl = (name) => `${import.meta.env.BASE_URL}games/yugioh-tienlen/${name}.png`;

/** Tải sẵn để lần triệu hồi đầu không phải chờ tranh. */
export function preloadArt() {
  [...Object.values(MONSTERS).map((monster) => monster.art), ...Object.values(GAME_ART)].forEach((name) => {
    new Image().src = artUrl(name);
  });
}
