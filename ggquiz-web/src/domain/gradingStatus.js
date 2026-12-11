/** Trạng thái chấm của một đợt thi ở khu vực Chấm thi: nhãn và tông màu. */
export const SESSION_STATUS = {
  lobby: { label: "Chờ vào phòng", tone: "neutral" },
  live: { label: "Đang thi", tone: "info" },
  review_requested: { label: "Có yêu cầu phúc khảo", tone: "danger" },
  published: { label: "Đã công bố", tone: "success" },
  empty: { label: "Không có bài nộp", tone: "neutral" },
  grading: { label: "Đang chấm", tone: "accent" },
  pending: { label: "Chờ chấm", tone: "warning" },
};
