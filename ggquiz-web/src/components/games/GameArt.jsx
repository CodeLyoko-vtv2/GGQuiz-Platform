// Cụm thumbnail bên phải thẻ trò chơi: ảnh thật của từng game xếp lớp trên một quầng sáng.
// Ảnh trong public/games/thumbs là bản thu nhỏ đã tách nền từ sprite gốc; đổi sprite thì làm lại bản này.
import TankImage from "./bangbang/TankImage";
import { TANKS } from "../../domain/bangbang/config";

/** `[tệp, vị trí]`: toạ độ là % của khung vuông, ảnh sau đè lên ảnh trước. */
const CLUSTERS = {
  "valorant-listen": [
    ["listen-sonar", { left: "16%", top: "-8%", width: "68%" }],
    ["listen-sentinel", { left: "56%", top: "0%", height: "84%" }],
    ["listen-striker", { left: "0%", top: "6%", height: "88%" }],
    ["listen-rifle", { left: "-2%", top: "60%", width: "108%" }],
  ],
  "wind-blade": [
    ["wind-exile", { left: "-10%", top: "0%", height: "70%" }],
    ["wind-revenant", { left: "44%", top: "-2%", height: "68%" }],
    ["wind-hero", { left: "12%", top: "22%", height: "80%" }],
  ],
  // Xòe quạt: cùng một chỗ, xoay quanh một tâm nằm dưới lá bài
  "magic-duel": [
    ["duel-ra", -30],
    ["duel-obelisk", 30],
    ["duel-blue-eyes", -15],
    ["duel-red-eyes", 15],
    ["duel-slifer", 0],
  ].map(([name, angle]) => [name, { rotate: `${angle}deg` }]),
};

const thumbUrl = (name) => `${import.meta.env.BASE_URL}games/thumbs/${name}.webp`;

export default function GameArt({ gameId }) {
  return (
    <span className="gg-game-art" data-game={gameId}>
      {gameId === "bang-bang" ? (
        <span className="gg-game-art__squad">
          {TANKS.map((tank) => (
            <TankImage key={tank.id} tank={tank} className="gg-game-art__sprite h-14 w-14" />
          ))}
        </span>
      ) : (
        CLUSTERS[gameId]?.map(([name, style]) => (
          <img
            key={name}
            src={thumbUrl(name)}
            alt=""
            draggable="false"
            className={`gg-game-art__sprite ${gameId === "magic-duel" ? "gg-game-art__card" : "gg-game-art__figure"}`}
            style={style}
            onError={(event) => (event.currentTarget.hidden = true)}
          />
        ))
      )}
    </span>
  );
}
