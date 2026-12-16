import api from "./client";

// Các danh sách mà trang danh sách và cửa sổ "Trang bị" của hành trang cùng tải.
// `filter` là một khóa của ô "Hiển thị" (domain/listFilters.js).

/** Bộ thẻ theo bộ lọc. */
export async function listDecks(filter) {
  const { data } = await api.get("/studysets/dashboard", { params: { filter } });
  return data.studySets || [];
}

/** Bí kíp theo bộ lọc. */
export async function listExams(filter) {
  const { data } = await api.get("/exams", { params: { filter } });
  return data.exams || [];
}

/** Hành trang theo bộ lọc: mỗi hành trang có `owner`, `isSaved`, `itemCount`, `completedCount`. */
export async function listBackpacks(filter) {
  const { data } = await api.get("/folders", { params: { filter } });
  return data.folders || [];
}
