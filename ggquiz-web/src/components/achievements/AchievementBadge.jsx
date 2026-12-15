// Huy hiệu vẽ bằng SVG: khung riêng cho từng nhóm, màu theo độ hiếm (styles/achievements.css),
// hình giữa lấy từ game-icons.net (CC BY 3.0).
import {
  GiBookPile,
  GiBubblingFlask,
  GiBullseye,
  GiConversation,
  GiCardRandom,
  GiCompass,
  GiDragonHead,
  GiFlame,
  GiGraduateCap,
  GiKnapsack,
  GiOpenBook,
  GiSun,
  GiPawPrint,
  GiSandsOfTime,
  GiSpikedDragonHead,
  GiSunrise,
  GiTorch,
} from "react-icons/gi";

const GLYPHS = {
  "first-deck": GiOpenBook,
  "word-alchemist": GiBubblingFlask,
  "dragon-knight": GiDragonHead,
  sharpshooter: GiBullseye,
  pioneer: GiCompass,
  scholar: GiGraduateCap,
  "dawn-warrior": GiSunrise,
  "dawn-keeper": GiSun,
  torchbearer: GiTorch,
  collector: GiPawPrint,
  "day-streak": GiFlame,
  "week-streak": GiSandsOfTime,
  decks: GiCardRandom,
  exams: GiSpikedDragonHead,
  books: GiBookPile,
  backpacks: GiKnapsack,
  roleplay: GiConversation,
};

// Đường viền khung trên lưới 100×100
const SHIELD = "M50 4 90 17V50C90 74 72 89 50 96 28 89 10 74 10 50V17Z";
const HEXAGON = "M50 3 91 26.5V73.5L50 97 9 73.5V26.5Z";
const STAR = "M50 2 63 17 84 16 83 37 98 50 83 63 84 84 63 83 50 98 37 83 16 84 17 63 2 50 17 37 16 16 37 17Z";
const DIAMOND = "M50 3 80 20 97 50 80 80 50 97 20 80 3 50 20 20Z";

const FRAMES = { badge: SHIELD, "day-streak": STAR, "week-streak": STAR, decks: HEXAGON, exams: HEXAGON, books: DIAMOND, backpacks: DIAMOND, roleplay: HEXAGON };

/** `item` là một mục trong domain/achievements; `locked` vẽ xám bạc. */
function AchievementBadge({ item, locked = false, size = 72, className = "" }) {
  const Glyph = GLYPHS[item.art];
  const frame = FRAMES[item.group];
  return (
    <span
      className={`gg-medal ${className}`}
      data-rarity={item.rarity}
      data-locked={locked || undefined}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="gg-medal__frame">
        <path d={frame} className="gg-medal__rim" />
        <path d={frame} className="gg-medal__face" transform="translate(50 50) scale(0.82) translate(-50 -50)" />
        <path d={frame} className="gg-medal__line" transform="translate(50 50) scale(0.7) translate(-50 -50)" />
      </svg>
      <Glyph className="gg-medal__glyph" />
    </span>
  );
}

export default AchievementBadge;
