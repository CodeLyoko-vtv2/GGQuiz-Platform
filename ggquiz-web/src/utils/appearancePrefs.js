/** Chế độ sáng / tối và ngôn ngữ chọn trên trình duyệt này (localStorage). */
const STORAGE_KEY = "ggquiz-appearance";

export function readAppearance() {
  try {
    // `background` là của tính năng hình nền đã gỡ: bỏ đi để lần ghi sau không giữ lại
    const { background: _removed, ...appearance } = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return appearance;
  } catch {
    return {};
  }
}

export function writeAppearance(patch) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readAppearance(), ...patch }));
}
