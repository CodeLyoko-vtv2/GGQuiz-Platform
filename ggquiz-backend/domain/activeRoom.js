// Mỗi tài khoản chỉ ở một phòng thi thật tại một thời điểm: hoặc đang tổ chức một phòng chưa kết thúc,
// hoặc đang có một lượt thi chưa nộp. Hàm thuần túy; tầng service tải dữ liệu và ném lỗi 409.

const OPEN_STATUSES = new Set(["lobby", "live"]);
const UNFINISHED = new Set(["waiting", "in_progress"]);

/**
 * Phòng thi đang giữ chân tài khoản, hoặc null.
 * @param {{ hosted: object[], attempts: object[] }} rooms
 *   hosted: phòng do tài khoản tổ chức `{ id, status, examId, examTitle, code }` (đã áp hết giờ)
 *   attempts: lượt thi `{ status, session: { id, status, examId, examTitle, code } }`
 * @param {{ exceptSessionId?: number }} options bỏ qua chính phòng đang thao tác
 */
function pickActiveRoom({ hosted = [], attempts = [] } = {}, { exceptSessionId = null } = {}) {
  const skip = (id) => exceptSessionId !== null && Number(id) === Number(exceptSessionId);
  const room = hosted.find((item) => OPEN_STATUSES.has(item.status) && !skip(item.id));
  if (room) return describe("host", room);
  const attempt = attempts.find(
    (item) => UNFINISHED.has(item.status) && OPEN_STATUSES.has(item.session?.status) && !skip(item.session?.id)
  );
  return attempt ? describe("candidate", attempt.session) : null;
}

function describe(role, room) {
  return {
    role,
    sessionId: room.id,
    examId: room.examId,
    examTitle: room.examTitle || "",
    code: room.code || "",
    status: room.status,
    // Đường dẫn quay lại phòng: giám thị về trang quản lý, thí sinh về phòng làm bài
    path: role === "host" ? `/live/${room.id}` : `/live/${room.id}/take`,
  };
}

/** Thông báo lỗi (tiếng Việt) khi bị chặn mở / vào phòng khác. */
function activeRoomMessage(active, action = "join") {
  if (!active) return null;
  const title = active.examTitle ? ` "${active.examTitle}"` : "";
  const where =
    active.role === "host"
      ? `Bạn đang tổ chức phòng thi${title} (mã ${active.code}) chưa kết thúc.`
      : `Bạn đang có lượt thi${title} (mã ${active.code}) chưa nộp bài.`;
  const what = action === "host" ? "mở thêm phòng thi mới" : "vào phòng thi khác";
  return `${where} Mỗi tài khoản chỉ được ở một phòng thi tại một thời điểm, nên chưa thể ${what}.`;
}

module.exports = { pickActiveRoom, activeRoomMessage };
