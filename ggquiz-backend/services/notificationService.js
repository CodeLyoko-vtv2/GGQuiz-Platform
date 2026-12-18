const prisma = require("./prisma");

function formatNotification(item) {
  return {
    id: item.id,
    source: "server",
    type: item.type,
    title: item.title,
    body: item.body,
    link: item.link || "",
    read: Boolean(item.read),
    createdAt: item.createdAt,
    meta: item.meta || {},
  };
}

async function listForUser(userId) {
  const items = await prisma.appNotification.findMany({
    // Thông báo cũ trỏ tới trang đã gỡ khỏi hệ thống thì không hiện nữa (bấm vào sẽ là trang chết)
    where: {
      userId,
      OR: [{ link: null }, { NOT: { link: { startsWith: "/lesson-plans" } } }],
    },
    orderBy: { createdAt: "desc" },
    take: 60,
  });
  return items.map(formatNotification);
}

/** Đánh dấu đã đọc; null nếu thông báo không thuộc về người này. */
async function markRead(userId, id) {
  const item = await prisma.appNotification.findFirst({ where: { id, userId } });
  if (!item) return null;
  const updated = await prisma.appNotification.update({ where: { id }, data: { read: true } });
  return formatNotification(updated);
}

async function markAllRead(userId) {
  await prisma.appNotification.updateMany({
    where: { userId, read: false },
    data: { read: true },
  });
}

/**
 * Gửi nhiều thông báo một lúc. Cố ý không phải hàm async: trả về PrismaPromise để đặt được vào
 * prisma.$transaction([...]) cùng với việc công bố điểm.
 */
function notifyMany(notifications) {
  return prisma.appNotification.createMany({ data: notifications });
}

function resultPublished({ userId, sessionId, participantId, examId, examTitle }) {
  return {
    userId,
    type: "exam_graded",
    title: "Đã công bố kết quả thi",
    body: `Kết quả bài thi "${examTitle}" đã được công bố. Bấm để xem điểm và nhận xét chi tiết.`,
    link: `/exams/${examId}/results/${sessionId}`,
    meta: { sessionId, participantId, examId },
  };
}

/** `questionNumbers`: các câu trong đơn phúc khảo; `whole`: đơn có lý do chung cho toàn bài. */
function reviewRequested({ hostId, sessionId, participantId, examId, examTitle, studentName, questionNumbers = [], whole = false }) {
  const parts = [];
  if (questionNumbers.length) parts.push(`câu ${questionNumbers.join(", ")}`);
  if (whole || !questionNumbers.length) parts.push("toàn bài");
  const target = parts.join(" và ");
  return {
    userId: hostId,
    type: "exam_review_requested",
    title: "Có yêu cầu phúc khảo",
    body: `${studentName} đề nghị phúc khảo ${target} của bài thi "${examTitle}".`,
    link: `/exams/${examId}/grading/${sessionId}/${participantId}`,
    meta: { sessionId, participantId, examId },
  };
}

function reviewResolved({ userId, sessionId, participantId, examId, examTitle, previousScore, newScore }) {
  const change =
    previousScore === newScore
      ? `Điểm giữ nguyên ${newScore}/10.`
      : `Điểm được cập nhật từ ${previousScore} thành ${newScore}/10.`;
  return {
    userId,
    type: "exam_review_resolved",
    title: "Đã xử lý yêu cầu phúc khảo",
    body: `Bài thi "${examTitle}" đã được chấm phúc khảo. ${change}`,
    link: `/exams/${examId}/results/${sessionId}`,
    meta: { sessionId, participantId, examId },
  };
}

module.exports = {
  formatNotification,
  listForUser,
  markRead,
  markAllRead,
  notifyMany,
  resultPublished,
  reviewRequested,
  reviewResolved,
};
