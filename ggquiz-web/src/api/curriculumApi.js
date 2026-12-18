import api from "./client";

/** Kệ sách đã công bố kèm sách: { shelves, unshelved }. */
export async function getLibrary() {
  const { data } = await api.get("/curriculum/bookshelves");
  return { shelves: data.shelves || [], unshelved: data.unshelved || [] };
}

/** Kệ và sách người xem đã lưu: { shelves, books }. */
export async function getSavedLibrary() {
  const { data } = await api.get("/curriculum/saved");
  return { shelves: data.shelves || [], books: data.books || [] };
}

/** Kệ và sách người xem đã mở, mở gần nhất đứng trước: { shelves, books }. */
export async function getRecentLibrary() {
  const { data } = await api.get("/curriculum/recent");
  return { shelves: data.shelves || [], books: data.books || [] };
}

/** Các sách đã công bố. */
export async function listTextbooks() {
  const { data } = await api.get("/curriculum/textbooks");
  return data.textbooks || [];
}

/** Một cuốn sách kèm mục lục: units -> lessons. */
export async function getTextbook(bookId) {
  const { data } = await api.get(`/curriculum/textbooks/${bookId}`);
  return data.textbook;
}

/** Một tiểu mục kèm bài tập và lời giải. */
export async function getTextbookLesson(bookId, lessonId) {
  const { data } = await api.get(`/curriculum/textbooks/${bookId}/lessons/${lessonId}`);
  return data.lesson;
}
