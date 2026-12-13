/**
 * Học liệu dạng "chơi một bộ thẻ" trên lộ trình hành trang: bốn trò chơi, cộng chặng ôn thẻ cũ.
 * Mã trùng với SET_GAMES ở máy chủ (domain/folderItem.js) và với `?game=` của trang /set/:id.
 */
import { Decks } from "../icons";
import { GAMES } from "./gameCatalog";
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";

// Không còn trong danh sách trang bị (đã có tab Bộ thẻ); giữ lại để chặng trang bị trước đây vẫn hiện đúng
const CARD_STUDY = {
  id: "flashcards",
  get name() { return FEATURES.decks.label; },
  get skill() { return t("Ôn tập thẻ"); },
  icon: Decks,
};

export const findSetGame = (id) => [CARD_STUDY, ...GAMES].find((game) => game.id === id);
