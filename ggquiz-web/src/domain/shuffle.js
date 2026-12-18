/** Xáo trộn kiểu Fisher–Yates trên một bản sao; `random` truyền vào để mô phỏng trận có hạt giống cố định. */
export function shuffle(items, random = Math.random) {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}
