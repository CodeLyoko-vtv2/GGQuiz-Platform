import api from "./client";

export type Identity = { id: number; displayName: string; username: string; selectedAgent?: string | null; rankTier?: string };

export type Card = {
  id: number;
  term: string;
  definition?: string;
  definitions?: string[];
  termImage?: string;
  image?: string;
  definitionImages?: string[];
  position?: number;
};

export type StudySet = {
  id: number;
  title: string;
  description?: string | null;
  cardCount?: number;
  cards?: Card[];
  sourceLanguage?: string | null;
  targetLanguages?: string[];
  visibility?: string;
  isSaved?: boolean;
  user?: Identity | null;
  userId?: number;
  viewCount?: number;
  saveCount?: number;
};

export type ExamOption = { key: string; text: string };
export type ExamQuestion = {
  id: number;
  prompt: string;
  type: string;
  passage?: string | null;
  audioUrl?: string | null;
  options: ExamOption[];
  explanation?: string;
  meta?: Record<string, unknown>;
};
export type Exam = {
  id: number;
  title: string;
  description?: string;
  subject?: string;
  grade?: string;
  durationMinutes?: number;
  questionCount?: number;
  attemptCount?: number;
  myPracticeCount?: number;
  isSaved?: boolean;
  visibility?: string;
  user?: Identity | null;
  questions?: ExamQuestion[];
  canView?: boolean;
};

export type Player = Identity & { xp: number; position: number };
export type PlayersResponse = { players: Player[]; me: Player | null; total: number };

export type ListFilter = "all" | "created" | "saved" | "recent";

export const listDecks = (filter: ListFilter) => api.get<{ studySets: StudySet[] }>("/studysets/dashboard", { params: { filter } }).then((r) => r.data.studySets ?? []);
export const getDeck = (id: string | number) => api.get<{ studySet: StudySet }>(`/studysets/${id}`).then((r) => r.data.studySet);
export const recordDeckView = (id: string | number) => api.post(`/studysets/${id}/view`, {}, { skipAuthHandler: true }).catch(() => {});
export const saveDeck = (id: number) => api.post<{ isSaved?: boolean; saved?: boolean }>(`/studysets/${id}/save`).then((r) => r.data);
export const completeDeck = (id: number, cardIds: number[]) => api.post(`/studysets/${id}/complete`, { cardIds }, { skipAuthHandler: true }).then((r) => r.data);
export const saveQuizResult = (id: number, body: { score: number; totalQuestions: number; accuracy: number }) =>
  api.post(`/studysets/${id}/results`, body, { skipAuthHandler: true }).then((r) => r.data);

export const listExams = (filter: ListFilter | "taken" | "hosted") => api.get<{ exams: Exam[] }>("/exams", { params: { filter } }).then((r) => r.data.exams ?? []);
export const getExam = (id: string | number) => api.get<{ exam: Exam }>(`/exams/${id}`).then((r) => r.data.exam);
export const saveExam = (id: number) => api.post(`/exams/${id}/save`).then((r) => r.data);

export type PracticeResult = {
  result: { total: number; questions: Record<string, { isCorrect: boolean | null; isManual: boolean; pending?: boolean; earned: number | null; maxScore: number }> };
  comments: Record<string, string>;
  overallComment?: string;
  aiError?: string;
};
// Máy chủ cho Siêu thú tối đa khoảng hai phút để chấm phần tự luận
export const submitPractice = (examId: number, answers: Record<string, string>) =>
  api.post<PracticeResult>(`/exams/${examId}/practice`, { answers, regrade: false }, { timeout: 150000 }).then((r) => r.data);

export const getPlayers = (period: "all" | "week") => api.get<PlayersResponse>("/leaderboard/players", { params: { period } }).then((r) => r.data);

export type SearchGroup<T> = { total: number; items: T[] };
export type SearchResults = {
  query: string;
  results: { users?: SearchGroup<Identity>; sets?: SearchGroup<StudySet>; exams?: SearchGroup<Exam> } & Record<string, SearchGroup<unknown> | undefined>;
};
export const searchAll = (q: string, signal?: AbortSignal) => api.get<SearchResults>("/search", { params: { q }, signal }).then((r) => r.data);

export type ProfileProgress = { xp: number; rankTier: string; position: number | null; stats?: Record<string, number>; scores?: unknown[] };
export const getProgress = (username: string) => api.get<ProfileProgress>(`/progress/u/${encodeURIComponent(username)}`).then((r) => r.data);

export type PublicProfile = { user: Identity & { xp?: number; createdAt?: string }; studySets?: StudySet[]; exams?: Exam[] };
export const getProfile = (username: string) => api.get<PublicProfile>(`/users/u/${encodeURIComponent(username)}`).then((r) => r.data);

// ----- Tạo / sửa / xóa bộ thẻ -----
type DeckPayload = ReturnType<typeof import("../domain/deckEditor").toPayload>;
export const createDeck = (body: DeckPayload) => api.post<{ studySet: StudySet }>("/studysets", body).then((r) => r.data.studySet);
export const updateDeck = (id: number, body: DeckPayload) => api.put<{ studySet: StudySet }>(`/studysets/${id}`, body).then((r) => r.data.studySet);
export const deleteDeck = (id: number) => api.delete(`/studysets/${id}`).then((r) => r.data);

export type AiDeckReply = { action: "ask"; message: string } | { action: "create"; draft: Parameters<typeof import("../domain/deckEditor").fromAiDraft>[0]; notice?: string };
/** Siêu thú soạn bản nháp (không ghi vào máy chủ). Mỗi lần gọi tốn một lượt hỏi của Siêu thú. */
export const draftDeckWithAi = (message: string, languages?: { source?: string; count?: number; targets?: string[] }) =>
  api.post<AiDeckReply>("/ai/draft", { type: "studyset", message, history: [], attachments: [], ...(languages ? { languages } : {}) }, { timeout: 150000 }).then((r) => r.data);
