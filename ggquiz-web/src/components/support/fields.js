// Kiểu chung của ô nhập và lựa chọn trong các biểu mẫu hỗ trợ
export const INPUT =
  "w-full rounded-lg border border-gg-border bg-gg-input px-3 py-2 text-sm text-gg-text outline-none placeholder:text-gg-muted focus:border-gg-accent";

export const choiceClass = (selected) =>
  `flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition focus-within:border-gg-accent ${
    selected ? "border-gg-accent bg-gg-accent/10 font-semibold text-gg-text" : "border-gg-border text-gg-muted hover:text-gg-text"
  }`;
