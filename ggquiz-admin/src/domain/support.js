// Mã phải khớp backend domain/support.js và web domain/support.js.
export const REASON_LABELS = {
  offensive_identity: "Tên hoặc ảnh đại diện phản cảm",
  bad_content: "Nội dung học liệu vi phạm hoặc rác",
  harassment: "Quấy rối, xúc phạm",
  cheating_spam: "Gian lận, spam",
  other: "Lý do khác",
};

export const CATEGORY_LABELS = {
  bug: { text: "Báo lỗi kỹ thuật", color: "red" },
  feature: { text: "Đề xuất tính năng mới", color: "blue" },
  idea: { text: "Ý tưởng cải tiến", color: "purple" },
};

export const STATUS_OPTIONS = [
  { value: "pending", label: "Chờ xử lý" },
  { value: "resolved", label: "Đã xử lý" },
  { value: "dismissed", label: "Từ chối" },
];
