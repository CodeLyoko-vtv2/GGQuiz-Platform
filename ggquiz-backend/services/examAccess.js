// Ai được mở nội dung một đề thi: xem câu hỏi, thi thử, tải về
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { canView, isHiddenFrom } = require("./visibility");

/** Một lượt thi thật: đã bắt đầu làm hoặc đã nộp. Vào phòng chờ rồi bỏ thì không tính. */
const TAKEN_WHERE = { OR: [{ startedAt: { not: null } }, { status: "submitted" }] };

/**
 * Ném 403 nếu người xem (`userId` trống là khách) không được mở đề.
 * Đề bị quản trị ẩn: chỉ chủ đề và người đã thi thật đề đó.
 */
async function assertCanOpenExam(exam, userId) {
  if (!canView(exam, userId)) throw new HttpError(403, "Đề thi này ở chế độ riêng tư");
  if (!isHiddenFrom(exam, userId)) return;

  // Không có userId thì không truy vấn: Prisma bỏ qua điều kiện undefined
  const taken =
    userId &&
    (await prisma.liveExamParticipant.findFirst({
      where: { userId, session: { examId: exam.id }, ...TAKEN_WHERE },
      select: { id: true },
    }));
  if (!taken) throw new HttpError(403, "Đề thi này đã bị quản trị viên ẩn");
}

module.exports = { TAKEN_WHERE, assertCanOpenExam };
