// Báo cáo vi phạm và phản hồi & góp ý. Mã phải khớp backend domain/support.js và trang Báo cáo của admin.
import { msg } from "../i18n";

export const REPORT_REASONS = [
  { value: "offensive_identity", label: msg("Tên hoặc ảnh đại diện phản cảm") },
  { value: "bad_content", label: msg("Nội dung học liệu vi phạm hoặc rác") },
  { value: "harassment", label: msg("Quấy rối, xúc phạm") },
  { value: "cheating_spam", label: msg("Gian lận, spam") },
  { value: "other", label: msg("Lý do khác") },
];

export const FEEDBACK_CATEGORIES = [
  { value: "bug", label: msg("Báo lỗi kỹ thuật") },
  { value: "feature", label: msg("Đề xuất tính năng mới") },
  { value: "idea", label: msg("Ý tưởng cải tiến") },
];

export const MIN_TEXT = 8;
export const MAX_TEXT = 2000;
export const MAX_EVIDENCE = 4;
export const MAX_EVIDENCE_MB = 5;
export const EVIDENCE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
