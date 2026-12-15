import { Crosshair, Mic, Swords } from "lucide-react";
import { Decks } from "../icons";
import { t } from "../../i18n";

/** Bốn trò chơi luyện kỹ năng của một bộ thẻ, theo đúng thứ tự trên băng chuyền. Mỗi trò có màn chơi riêng. */
export const GAMES = [
  {
    id: "bang-bang",
    lock: "game_bang_bang",
    name: "Chiến Cơ Huyền Thoại",
    get skill() { return t("Kỹ năng nói"); },
    icon: Mic,
    get tagline() { return t("Nói đúng để cả đội chiến cơ khai hỏa, bảo vệ Trái Đất khỏi người ngoài hành tinh."); },
  },
  {
    id: "valorant-listen",
    lock: "game_javalorant",
    name: "Javalorant",
    get skill() { return t("Kỹ năng nghe"); },
    icon: Crosshair,
    get tagline() { return t("Nghe kẻ địch đọc, gõ đúng để khai hỏa."); },
  },
  {
    id: "wind-blade",
    lock: "game_wind_blade",
    name: "Phong Thần Kiếm",
    get skill() { return t("Kỹ năng viết"); },
    icon: Swords,
    get tagline() { return t("Vừa né chiêu vừa gõ từ để chém địch."); },
  },
  {
    id: "magic-duel",
    lock: "game_magic_duel",
    name: "Đấu Trường Bài Ma Thuật",
    get skill() { return t("Kỹ năng đọc"); },
    icon: Decks,
    get tagline() { return t("Đọc đề trên bàn, đánh đúng lá để xả hết bài."); },
  },
];

export const findGame = (id) => GAMES.find((game) => game.id === id);
