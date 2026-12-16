/** Cách một chặng tự giới thiệu: biểu tượng, nhãn loại và dòng tóm tắt. */
import { BookOpen, Decks, Library, ScrollText } from "../icons";
import { findSetGame } from "../games/setGames";
import { pageRangeOf } from "../../domain/roadmap";
import { t } from "../../i18n";

const cardsOf = (item) => t("{value} thuật ngữ", { value: item.cardCount || 0 });

const KINDS = {
  STUDY_SET: (item) => ({ icon: Decks, label: t("Bộ thẻ"), detail: cardsOf(item) }),
  SET_GAME: (item) => {
    const game = findSetGame(item.gameId);
    return {
      icon: game?.icon ?? Decks,
      label: game?.name ?? t("Trò chơi kỹ năng"),
      detail: [game?.skill, cardsOf(item)].filter(Boolean).join(" · "),
    };
  },
  EXAM: (item) => ({
    icon: ScrollText,
    label: t("Bí kíp"),
    detail: t("{count} câu hỏi · {durationMinutes} phút", {
      count: item.questionCount || 0,
      durationMinutes: item.durationMinutes || 0,
    }),
  }),
  BOOKSHELF: (item) => ({
    icon: Library,
    label: t("Kệ sách"),
    detail: t("{count} sách", { count: item.bookCount || 0 }),
  }),
  TEXTBOOK: (item) => {
    const range = pageRangeOf(item);
    const to = range?.to ?? item.totalPages;
    return {
      icon: BookOpen,
      label: range && to ? t("Sách: Tr. {from}–{to}", { from: range.from, to }) : t("Sách"),
      detail: range ? item.description : t("Cả cuốn sách"),
    };
  },
};

export const stageMeta = (item) => (KINDS[item.itemType] ?? KINDS.STUDY_SET)(item);
