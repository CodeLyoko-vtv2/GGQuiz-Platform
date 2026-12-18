// Dựng câu hỏi trắc nghiệm từ bộ thẻ: mỗi thẻ một câu, đáp án đúng + 3 đáp án nhiễu lấy từ các thẻ khác.
// Cùng luật với ggquiz-web/src/pages/QuizMode.jsx (hàm thuần, không phụ thuộc React Native).
import { definitionsOf } from "../../../ggquiz-web/src/domain/cardData.js";
import { shuffle } from "../../../ggquiz-web/src/domain/shuffle.js";

type CardLike = { id: number; term: string; definition?: string; definitions?: string[] };
export type QuizQuestion = { id: number; term: string; correctAnswer: string; options: string[] };

/** `choice` là cột định nghĩa muốn luyện (0..n-1) hoặc "all" để nối mọi định nghĩa. */
export function practiceDefinition(card: CardLike, choice: number | "all"): string {
  const definitions = definitionsOf(card) as string[];
  if (choice === "all") return definitions.filter(Boolean).join("\n");
  return definitions[choice] || "";
}

export function buildQuizQuestions(cards: CardLike[], choice: number | "all", random: () => number = Math.random): QuizQuestion[] {
  if (!Array.isArray(cards) || !cards.length) return [];
  const textOf = (card: CardLike) => practiceDefinition(card, choice);
  const pool = [...new Set(cards.map(textOf).filter(Boolean))];

  return (shuffle(cards, random) as CardLike[])
    .filter((card) => textOf(card))
    .map((card) => {
      const answer = textOf(card);
      const wrong = (shuffle(pool.filter((value) => value !== answer), random) as string[]).slice(0, 3);
      return { id: card.id, term: card.term, correctAnswer: answer, options: shuffle([answer, ...wrong], random) as string[] };
    });
}

/** Độ chính xác làm tròn 1 chữ số thập phân (0..100). */
export const accuracyOf = (score: number, total: number) => (total ? Math.round((score / total) * 1000) / 10 : 0);
