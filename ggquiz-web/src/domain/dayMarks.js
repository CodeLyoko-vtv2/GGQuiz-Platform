/** Đánh dấu ngày trên lịch: đã điểm danh, đã luyện hội thoại (ngọn lửa), sinh nhật. `date` là wall date (đọc bằng getUTC*). */
const pad = (value) => String(value).padStart(2, "0");

const isLeap = (year) => new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1;

/** `marks`: { checked, flames: Set "YYYY-MM-DD", birthday: "YYYY-MM-DD" hoặc "" }. */
export function dayMarks(date, marks) {
  if (!marks) return {};
  const year = date.getUTCFullYear();
  const monthDay = `${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  let birthday = marks.birthday?.slice(5, 10) || "";
  // Sinh ngày 29/2: năm không nhuận mừng vào 28/2 (giống backend)
  if (birthday === "02-29" && !isLeap(year)) birthday = "02-28";
  const day = `${year}-${monthDay}`;
  return { checked: marks.checked.has(day), flame: marks.flames.has(day), birthday: birthday === monthDay };
}

export function dayClassNames(date, marks) {
  const { checked, flame, birthday } = dayMarks(date, marks);
  return [checked && "gg-day-checked", flame && "gg-day-flame", birthday && "gg-day-birthday"].filter(Boolean);
}
