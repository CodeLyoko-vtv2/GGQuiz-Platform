import api from "./client";

const data = (promise) => promise.then((response) => response.data);

export const listBookshelves = () => data(api.get("/admin/bookshelves")).then((body) => body.bookshelves || []);
export const createBookshelf = (values) => data(api.post("/admin/bookshelves", values));
export const updateBookshelf = (id, values) => data(api.put(`/admin/bookshelves/${id}`, values));
export const moveBookshelf = (id, direction) => data(api.post(`/admin/bookshelves/${id}/move`, { direction }));
export const deleteBookshelf = (id) => data(api.delete(`/admin/bookshelves/${id}`));

export const listTextbooks = (params) =>
  data(api.get("/admin/textbooks", { params })).then((body) => body.textbooks || []);
export const getTextbook = (id) => data(api.get(`/admin/textbooks/${id}`)).then((body) => body.textbook);
export const createTextbook = (values) => data(api.post("/admin/textbooks", values)).then((body) => body.textbook);
export const updateTextbook = (id, values) => data(api.put(`/admin/textbooks/${id}`, values));
export const deleteTextbook = (id) => data(api.delete(`/admin/textbooks/${id}`));

export const createUnit = (bookId, values) => data(api.post(`/admin/textbooks/${bookId}/units`, values));
export const updateUnit = (id, values) => data(api.put(`/admin/textbook-units/${id}`, values));
export const moveUnit = (id, direction) => data(api.post(`/admin/textbook-units/${id}/move`, { direction }));
export const deleteUnit = (id) => data(api.delete(`/admin/textbook-units/${id}`));

export const createLesson = (unitId, values) =>
  data(api.post(`/admin/textbook-units/${unitId}/lessons`, values)).then((body) => body.lesson);
export const getLesson = (id) => data(api.get(`/admin/textbook-lessons/${id}`)).then((body) => body.lesson);
export const updateLesson = (id, values) => data(api.put(`/admin/textbook-lessons/${id}`, values));
export const moveLesson = (id, direction) => data(api.post(`/admin/textbook-lessons/${id}/move`, { direction }));
export const deleteLesson = (id) => data(api.delete(`/admin/textbook-lessons/${id}`));

/** Một bài tập, hoặc `{ exercises: [...] }` khi nhập nhanh cả bài. */
export const createExercises = (lessonId, body) =>
  data(api.post(`/admin/textbook-lessons/${lessonId}/exercises`, body));
export const updateExercise = (id, values) => data(api.put(`/admin/lesson-exercises/${id}`, values));
export const moveExercise = (id, direction) => data(api.post(`/admin/lesson-exercises/${id}/move`, { direction }));
export const deleteExercise = (id) => data(api.delete(`/admin/lesson-exercises/${id}`));
