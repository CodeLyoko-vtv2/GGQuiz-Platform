import { t } from "../i18n";

/** Trạng thái chấm của một đợt thi ở khu vực Chấm thi: nhãn và tông màu. */
export const SESSION_STATUS = {
  lobby: { get label() { return t("Chờ vào phòng"); }, tone: "neutral" },
  live: { get label() { return t("Đang thi"); }, tone: "info" },
  review_requested: { get label() { return t("Có yêu cầu phúc khảo"); }, tone: "danger" },
  published: { get label() { return t("Đã công bố"); }, tone: "success" },
  empty: { get label() { return t("Không có bài nộp"); }, tone: "neutral" },
  grading: { get label() { return t("Đang chấm"); }, tone: "accent" },
  pending: { get label() { return t("Chờ chấm"); }, tone: "warning" },
};
