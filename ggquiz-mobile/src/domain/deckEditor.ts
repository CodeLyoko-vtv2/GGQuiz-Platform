// Luật thuần của trình soạn bộ thẻ trên mobile: dựng bản nháp, kiểm tra, đổi ra nội dung gửi lên
// POST /studysets hoặc PUT /studysets/:id. Backend (domain/studySetContent.js) kiểm lại một lần nữa.
export const MAX_TARGET_LANGUAGES = 4;
export const MAX_CARDS = 500;
export const VISIBILITIES = ["private", "unlisted", "public"] as const;
export type Visibility = (typeof VISIBILITIES)[number];

export type EditorCard = {
  /** Khóa dùng cho danh sách, không gửi lên máy chủ. */
  key: string;
  id?: number;
  term: string;
  definitions: string[];
  /** Ảnh có sẵn khi sửa: giữ nguyên, mobile chưa chọn ảnh mới. */
  termImage?: string | null;
  definitionImages?: string[];
};

export type Draft = {
  title: string;
  description: string;
  visibility: Visibility;
  sourceLanguage: string;
  targetLanguages: string[];
  cards: EditorCard[];
};

export type EditorError =
  | { kind: "title" }
  | { kind: "noCards" }
  | { kind: "missingDefinition"; row: number; term: string }
  | { kind: "tooManyCards" };

const text = (value: unknown) => String(value ?? "").trim();

export function emptyCard(count: number, key: string): EditorCard {
  return { key, term: "", definitions: Array.from({ length: Math.max(1, count) }, () => "") };
}

export function newDraft(makeKey: () => string): Draft {
  return { title: "", description: "", visibility: "private", sourceLanguage: "", targetLanguages: ["vi"], cards: [emptyCard(1, makeKey()), emptyCard(1, makeKey())] };
}

type SavedCard = { id?: number; term?: string; definition?: string; definitions?: string[]; termImage?: string | null; definitionImages?: string[] };
type SavedSet = { title?: string; description?: string | null; visibility?: string; sourceLanguage?: string | null; targetLanguages?: string[]; cards?: SavedCard[] };

const visibilityOf = (value?: string): Visibility => (VISIBILITIES as readonly string[]).includes(String(value)) ? (value as Visibility) : "private";

/** Bộ thẻ đã lưu (kể cả bộ cũ chưa khai báo ngôn ngữ) thành bản nháp có đúng một ô định nghĩa cho mỗi cột. */
export function fromStudySet(set: SavedSet, makeKey: () => string): Draft {
  const targets = set.targetLanguages?.length ? set.targetLanguages.slice(0, MAX_TARGET_LANGUAGES) : [""];
  return {
    title: set.title ?? "",
    description: set.description ?? "",
    visibility: visibilityOf(set.visibility),
    sourceLanguage: set.sourceLanguage ?? "",
    targetLanguages: targets,
    cards: (set.cards ?? []).map((card) => ({
      key: makeKey(),
      id: card.id,
      term: card.term ?? "",
      definitions: targets.map((_, i) => (card.definitions?.[i] ?? (i === 0 ? card.definition : "")) ?? ""),
      termImage: card.termImage ?? null,
      definitionImages: card.definitionImages,
    })),
  };
}

type AiDraft = { title?: string; description?: string; sourceLanguage?: string | null; targetLanguages?: string[]; cards?: { term: string; definition?: string; definitions?: string[] }[] };

/** Bản nháp Siêu thú soạn (chưa ghi vào máy chủ) thành bản nháp để người học xem lại và sửa. Mặc định riêng tư. */
export function fromAiDraft(ai: AiDraft, makeKey: () => string): Draft {
  const targets = ai.targetLanguages?.length ? ai.targetLanguages.slice(0, MAX_TARGET_LANGUAGES) : ["vi"];
  return {
    title: text(ai.title),
    description: text(ai.description),
    visibility: "private",
    sourceLanguage: ai.sourceLanguage ?? "",
    targetLanguages: targets,
    cards: (ai.cards ?? []).slice(0, MAX_CARDS).map((card) => ({
      key: makeKey(),
      term: text(card.term),
      definitions: targets.map((_, i) => text(card.definitions?.[i] ?? (i === 0 ? card.definition : ""))),
    })),
  };
}

/** Dòng bỏ trống hoàn toàn thì bỏ qua (như web). */
const isBlank = (card: EditorCard) => !text(card.term) && card.definitions.every((d) => !text(d));

export const filledCards = (draft: Draft) => draft.cards.filter((card) => !isBlank(card));

/** Lỗi đầu tiên (hoặc null). `row` đếm từ 1 theo thứ tự hiển thị. */
export function editorError(draft: Draft): EditorError | null {
  if (!text(draft.title)) return { kind: "title" };
  const rows = draft.cards.map((card, index) => ({ card, row: index + 1 })).filter(({ card }) => !isBlank(card));
  if (!rows.length) return { kind: "noCards" };
  if (rows.length > MAX_CARDS) return { kind: "tooManyCards" };
  for (const { card, row } of rows) {
    if (!text(card.term) || card.definitions.some((d) => !text(d))) return { kind: "missingDefinition", row, term: text(card.term) };
  }
  return null;
}

export function toPayload(draft: Draft) {
  return {
    title: text(draft.title),
    description: text(draft.description),
    visibility: draft.visibility,
    sourceLanguage: draft.sourceLanguage || null,
    targetLanguages: draft.targetLanguages.some(Boolean) ? draft.targetLanguages : [],
    cards: filledCards(draft).map((card) => {
      const definitions = card.definitions.map(text);
      return {
        ...(card.id ? { id: card.id } : {}),
        term: text(card.term),
        definition: definitions[0],
        definitions,
        // Ảnh đã có thì gửi lại nguyên vẹn, thẻ mới không có ảnh
        ...(card.termImage ? { termImage: card.termImage } : {}),
        ...(card.definitionImages ? { definitionImages: card.definitionImages, image: card.definitionImages[0] || null } : {}),
      };
    }),
  };
}

export const withCard = (draft: Draft, key: string): Draft => ({ ...draft, cards: [...draft.cards, emptyCard(draft.targetLanguages.length, key)] });
export const withoutCard = (draft: Draft, key: string): Draft => ({ ...draft, cards: draft.cards.filter((card) => card.key !== key) });
export const withCardText = (draft: Draft, key: string, patch: { term?: string; definition?: { index: number; value: string } }): Draft => ({
  ...draft,
  cards: draft.cards.map((card) => {
    if (card.key !== key) return card;
    if (patch.term !== undefined) return { ...card, term: patch.term };
    if (patch.definition) {
      const definitions = [...card.definitions];
      definitions[patch.definition.index] = patch.definition.value;
      return { ...card, definitions };
    }
    return card;
  }),
});
