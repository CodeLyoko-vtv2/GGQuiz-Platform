const test = require("node:test");
const assert = require("node:assert/strict");
const { readReviewBatch, reviewRows, appealStateOf, ReviewBatchError } = require("../domain/reviewBatch");
const { pickActiveRoom, activeRoomMessage } = require("../domain/activeRoom");
const { readProctorReason, readLockReason } = require("../domain/proctor");
const presence = require("../services/proctorPresence");

const QUESTIONS = [11, 12, 13, 14];

test("đơn phúc khảo: gom theo câu, sắp theo thứ tự đề, câu trùng giữ lý do sau", () => {
  const batch = readReviewBatch(
    {
      items: [
        { questionId: 13, reason: "  Chấm thiếu ý 2 " },
        { questionId: 11, reason: "Đáp án B cũng đúng" },
        { questionId: 13, reason: "Chấm thiếu ý 2 và 3" },
      ],
      overall: "  Nhờ thầy xem lại phần tự luận ",
    },
    QUESTIONS
  );
  assert.deepEqual(batch.items, [
    { questionId: 11, number: 1, reason: "Đáp án B cũng đúng" },
    { questionId: 13, number: 3, reason: "Chấm thiếu ý 2 và 3" },
  ]);
  assert.equal(batch.overall, "Nhờ thầy xem lại phần tự luận");
  assert.deepEqual(reviewRows(batch, 7), [
    { participantId: 7, questionId: 11, reason: "Đáp án B cũng đúng" },
    { participantId: 7, questionId: 13, reason: "Chấm thiếu ý 2 và 3" },
    { participantId: 7, questionId: null, reason: "Nhờ thầy xem lại phần tự luận" },
  ]);
});

test("đơn phúc khảo: từ chối đơn rỗng, câu lạ, lý do trống hoặc quá dài", () => {
  assert.throws(() => readReviewBatch({ items: [], overall: "  " }, QUESTIONS), ReviewBatchError);
  assert.throws(() => readReviewBatch({ items: [{ questionId: 99, reason: "x" }] }, QUESTIONS), /không thuộc/);
  assert.throws(() => readReviewBatch({ items: [{ questionId: 12, reason: " " }] }, QUESTIONS), /câu 2/);
  assert.throws(
    () => readReviewBatch({ items: [{ questionId: 12, reason: "a".repeat(1001) }] }, QUESTIONS),
    /tối đa 1000/
  );
  // Chỉ có lý do chung vẫn là một đơn hợp lệ (phúc khảo toàn bài)
  assert.deepEqual(readReviewBatch({ overall: "Xem lại cả bài" }, QUESTIONS), { items: [], overall: "Xem lại cả bài" });
});

test("đơn phúc khảo: body kiểu cũ một câu / toàn bài vẫn đọc được", () => {
  assert.deepEqual(readReviewBatch({ questionId: 12, reason: "Sai đáp án" }, QUESTIONS).items, [
    { questionId: 12, number: 2, reason: "Sai đáp án" },
  ]);
  assert.deepEqual(readReviewBatch({ questionId: null, reason: "Toàn bài" }, QUESTIONS), {
    items: [],
    overall: "Toàn bài",
  });
});

test("trạng thái phúc khảo: đã có yêu cầu nào là đã dùng quyền", () => {
  assert.equal(appealStateOf([]).submitted, false);
  const state = appealStateOf([
    { questionId: 11, status: "pending", createdAt: "2026-12-16T02:00:00Z" },
    { questionId: null, status: "resolved", createdAt: "2026-12-16T01:00:00Z" },
  ]);
  assert.deepEqual(state, {
    submitted: true,
    submittedAt: "2026-12-16T01:00:00.000Z",
    pending: 1,
    questionCount: 1,
    hasOverall: true,
  });
});

const room = (id, status, extra = {}) => ({ id, status, examId: 5, examTitle: "Đề Toán", code: `C${id}`, ...extra });

test("một phòng thi mỗi tài khoản: phòng đang tổ chức chặn trước", () => {
  const active = pickActiveRoom({
    hosted: [room(1, "ended"), room(2, "live")],
    attempts: [{ status: "in_progress", session: room(3, "live") }],
  });
  assert.equal(active.role, "host");
  assert.equal(active.sessionId, 2);
  assert.equal(active.path, "/live/2");
  assert.match(activeRoomMessage(active, "host"), /đang tổ chức.*mở thêm phòng thi mới/);
});

test("một phòng thi mỗi tài khoản: lượt thi chưa nộp chặn, bài đã nộp và chính phòng đó thì không", () => {
  const attempts = [
    { status: "submitted", session: room(4, "live") },
    { status: "waiting", session: room(6, "lobby") },
  ];
  const active = pickActiveRoom({ hosted: [], attempts });
  assert.equal(active.role, "candidate");
  assert.equal(active.path, "/live/6/take");
  assert.match(activeRoomMessage(active), /chưa nộp bài.*vào phòng thi khác/);
  assert.equal(pickActiveRoom({ hosted: [], attempts }, { exceptSessionId: 6 }), null);
  assert.equal(pickActiveRoom({ hosted: [room(8, "ended")], attempts: [] }), null);
  assert.equal(activeRoomMessage(null), null);
});

test("lý do cảnh báo: chỉ nhận lý do đã biết, khóa đề chỉ với lý do khóa", () => {
  assert.equal(readProctorReason("SIDEBAR"), "sidebar");
  assert.equal(readProctorReason("hack"), "tab");
  assert.equal(readProctorReason(undefined), "tab");
  assert.equal(readLockReason("sidebar"), "sidebar");
  assert.equal(readLockReason("tab"), null);
  assert.equal(readLockReason(null), null);
});

test("giám sát tức thời: khóa, mở khóa và xóa khi nộp bài", () => {
  presence.recordViolation(901, "sidebar", { lock: "sidebar" });
  let state = presence.presenceOf(901);
  assert.equal(state.lock, "sidebar");
  assert.equal(state.lastReason, "sidebar");
  assert.ok(state.lockedSince);
  presence.reportLock(901, null);
  state = presence.presenceOf(901);
  assert.equal(state.lock, null);
  assert.equal(state.lockedSince, null);
  assert.equal(state.lastReason, "sidebar");
  presence.clear(901);
  assert.equal(presence.presenceOf(901), null);
});
