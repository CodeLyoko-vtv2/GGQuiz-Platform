/**
 * Mở khung Thần thú hộ mệnh từ một trang bất kỳ nằm trong MainLayout.
 * tool: "studyset" | "exam" để bật sẵn chế độ tạo học phần / đề thi.
 */
export function openAssistant(tool) {
  window.dispatchEvent(new CustomEvent("ggquiz:open-ai", { detail: { tool } }));
}
