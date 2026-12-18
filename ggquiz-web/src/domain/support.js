// Báo cáo vi phạm và phản hồi & góp ý. Mã phải khớp backend domain/support.js và trang Báo cáo của admin.
import { msg } from "../i18n";
import {
  REPORT_REASONS as REASON_CODES,
  FEEDBACK_CATEGORIES as CATEGORY_CODES,
  MAX_EVIDENCE,
  MAX_EVIDENCE_MB,
} from "../../../shared/rules/support.js";

// Mã lấy từ shared/rules/support.js (cùng bản với backend và admin); ở đây thêm nhãn đã dịch.
const REASON_LABELS = {
  offensive_identity: msg("Tên hoặc ảnh đại diện phản cảm"),
  bad_content: msg("Nội dung học liệu vi phạm hoặc rác"),
  harassment: msg("Quấy rối, xúc phạm"),
  cheating_spam: msg("Gian lận, spam"),
  other: msg("Lý do khác"),
};
const CATEGORY_LABELS = {
  bug: msg("Báo lỗi kỹ thuật"),
  feature: msg("Đề xuất tính năng mới"),
  idea: msg("Ý tưởng cải tiến"),
};

export const REPORT_REASONS = REASON_CODES.map((value) => ({ value, label: REASON_LABELS[value] }));
export const FEEDBACK_CATEGORIES = CATEGORY_CODES.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

export const MIN_TEXT = 8;
export const MAX_TEXT = 2000;
export { MAX_EVIDENCE, MAX_EVIDENCE_MB };
export const EVIDENCE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
