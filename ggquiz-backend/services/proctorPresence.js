// Trạng thái giám sát tức thời của thí sinh (đang bị khóa đề vì lý do gì, cảnh báo gần nhất) để màn hình
// "Giám sát trực tiếp" của giám thị cập nhật theo thời gian thực. Chỉ giữ trong bộ nhớ của tiến trình:
// đây là trạng thái của đợt thi đang diễn ra, còn số lần cảnh báo vẫn lưu ở LiveExamParticipant.violationCount.

// Quá lâu không có nhịp tim thì không còn biết thí sinh có đang bị khóa hay không
const STALE_MS = 30_000;
const MAX_ENTRIES = 5000;

const entries = new Map(); // participantId -> { lock, lockAt, lastReason, lastAt, seenAt }

function prune(now) {
  if (entries.size <= MAX_ENTRIES) return;
  for (const [id, entry] of entries) {
    if (now - entry.seenAt > STALE_MS * 10) entries.delete(id);
  }
}

function touch(participantId, patch, now = Date.now()) {
  const previous = entries.get(participantId) || { lock: null, lockAt: null, lastReason: null, lastAt: null };
  const next = { ...previous, ...patch, seenAt: now };
  // Mới bị khóa thì ghi lại thời điểm; mở khóa thì xóa
  if (patch.lock !== undefined) {
    next.lockAt = patch.lock ? (previous.lock === patch.lock ? previous.lockAt : now) : null;
  }
  entries.set(participantId, next);
  prune(now);
  return next;
}

/** Ghi nhận một lần cảnh báo (kèm khóa nếu lý do là khóa đề). */
function recordViolation(participantId, reason, { lock = null } = {}) {
  const now = Date.now();
  return touch(participantId, { lastReason: reason, lastAt: now, ...(lock ? { lock } : {}) }, now);
}

/** Nhịp tim cho biết đề đang khóa (lý do) hay đang mở (null). */
function reportLock(participantId, lock) {
  return touch(participantId, { lock: lock || null });
}

/** Trạng thái hiển thị cho giám thị, hoặc null nếu chưa có gì. */
function presenceOf(participantId, now = Date.now()) {
  const entry = entries.get(participantId);
  if (!entry) return null;
  const fresh = now - entry.seenAt <= STALE_MS;
  return {
    lock: fresh ? entry.lock : null,
    lockedSince: fresh && entry.lock && entry.lockAt ? new Date(entry.lockAt).toISOString() : null,
    lastReason: entry.lastReason,
    lastAt: entry.lastAt ? new Date(entry.lastAt).toISOString() : null,
  };
}

/** Đã nộp bài hoặc phòng đã đóng: không còn gì để giám sát. */
function clear(participantId) {
  entries.delete(participantId);
}

module.exports = { recordViolation, reportLock, presenceOf, clear };
