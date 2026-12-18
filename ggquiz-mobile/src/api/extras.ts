import api from "./client";

export type CheckInState = { today: string; checkedToday: boolean; streak: number; cycleDay: number; dailyCoin: number };
export type Economy = { ggCoin: number; gameKeys: number; checkIn: CheckInState; chests?: { id: number; kind: string }[] };
export type CheckInResult = { coin: number; streak: number; birthday?: boolean; chests?: unknown[] };

export const getEconomy = () => api.get<Economy>("/economy").then((r) => r.data);
export const checkIn = () => api.post<CheckInResult>("/economy/check-in").then((r) => r.data);

export type AppNotification = { id: number; type: string; title: string; body: string; link: string; read: boolean; createdAt: string };
export const listNotifications = () => api.get<{ notifications: AppNotification[] }>("/notifications").then((r) => r.data.notifications ?? []);
export const markNotificationRead = (id: number) => api.patch(`/notifications/${id}/read`).then((r) => r.data);
export const markAllNotificationsRead = () => api.patch("/notifications/read-all").then((r) => r.data);

export type Companion = {
  id: number;
  species: string;
  name: string;
  level: number;
  stars: number;
  isActive: boolean;
  unlimited?: boolean;
  energy?: { current: number; max: number; nextInMs: number; fullInMs: number };
};
export const getCompanions = () => api.get<{ companions: Companion[] }>("/companions").then((r) => r.data.companions ?? []);

export type ChatTurn = { role: "user" | "assistant"; content: string };
// Siêu thú có thể nghĩ lâu: 90 giây như web
export const chat = (message: string, history: ChatTurn[]) =>
  api.post<{ reply: string }>("/ai/chat", { message, history }, { timeout: 90000 }).then((r) => r.data);

export type Book = { id: number; title: string; subtitle?: string | null; grade?: string; subject?: string; coverUrl?: string | null; pdfUrl?: string | null };
export type Shelf = { id: number | string; title: string; description?: string | null; bookCount?: number; books: Book[] };
export const getLibrary = () => api.get<{ shelves: Shelf[]; unshelved: Book[] }>("/curriculum/bookshelves").then((r) => r.data);

export type Lesson = { id: number; title: string; pdfPage?: number | null };
export type Unit = { id: number; title: string; lessons?: Lesson[] };
export type BookTree = Book & { totalPages?: number | null; units?: Unit[] };
export const getBook = (id: string | number) => api.get<{ textbook: BookTree }>(`/curriculum/textbooks/${id}`).then((r) => r.data.textbook);

import type { AchievementsResponse } from "../domain/achievements";
export const getAchievements = (username: string) =>
  api.get<AchievementsResponse>(`/achievements/u/${encodeURIComponent(username)}`).then((r) => r.data);

/** Trò chơi bị khóa mở bằng Chìa khóa / VIP (mua trên web). 403 nghĩa là chưa mở khóa, không phải lỗi. */
export const getGameAccess = (feature: string): Promise<{ allowed: boolean }> =>
  api
    .get<{ allowed: boolean }>(`/economy/games/${feature}/access`)
    .then((r) => ({ allowed: Boolean(r.data.allowed) }))
    .catch((error: { response?: { status?: number } }) => {
      if (error?.response?.status === 403) return { allowed: false };
      throw error;
    });
