// Báo cho thanh chặng hành trang (components/roadmap/StageBar.jsx) rằng người học vừa làm xong một việc có thể
// làm chặng hoàn thành: học hết bộ thẻ, đọc thêm trang sách, thắng trò chơi. Thanh chặng sẽ nhờ máy chủ
// xác thực bằng dữ liệu thật; trang không thuộc hành trang nào thì không ai nghe và không có gì xảy ra.
const EVENT = "ggquiz:stage-evidence";

/** `detail`: { kind: "set" | "book" | "exam" | "game", refId, game? } */
export function reportStageEvidence(detail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(EVENT, { detail }));
}

export function onStageEvidence(handler) {
  const listener = (event) => handler(event.detail || {});
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

/** Phần `?backpack=&stage=` của đường dẫn hiện tại, để giữ khi chuyển sang trang con (làm bài thi thử...). */
export function stageQuery(params) {
  const backpack = params.get("backpack");
  const stage = params.get("stage");
  return backpack && stage ? `?${new URLSearchParams({ backpack, stage })}` : "";
}
