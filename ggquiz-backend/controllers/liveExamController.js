// Phòng thi thật. Nghiệp vụ nằm ở services/examSessionService.js
const sessions = require("../services/examSessionService");
const { sendError, parseId } = require("../services/httpError");

async function createLiveSession(req, res) {
  try {
    const examId = parseId(req.params.id, "ID bí kíp");
    const { created, session } = await sessions.createOrReuse(examId, req.user.id);
    return res
      .status(created ? 201 : 200)
      .json({ message: created ? "Đã tạo phòng thi" : "Đã mở lại phòng thi hiện có", session });
  } catch (error) {
    return sendError(res, error, "Không thể tạo phòng thi", "Create live session error");
  }
}

async function joinLiveSession(req, res) {
  try {
    const session = await sessions.join(req.body?.code, req.user.id);
    return res.json({ message: "Đã vào phòng thi", session });
  } catch (error) {
    return sendError(res, error, "Không thể vào phòng thi", "Join live session error");
  }
}

/** Phòng thi đang giữ chân người dùng (đang tổ chức hoặc đang thi), để web nhắc quay lại. */
async function getActiveRoom(req, res) {
  try {
    return res.json({ active: await sessions.findActiveRoom(req.user.id) });
  } catch (error) {
    return sendError(res, error, "Không thể kiểm tra phòng thi đang mở", "Get active room error");
  }
}

async function leaveLiveSession(req, res) {
  try {
    const { examId } = await sessions.leave(req.params.id, req.user.id);
    return res.json({ message: "Đã rời phòng chờ", examId });
  } catch (error) {
    return sendError(res, error, "Không thể rời phòng chờ", "Leave live session error");
  }
}

async function getLiveSession(req, res) {
  try {
    return res.json({ session: await sessions.getForUser(req.params.id, req.user.id) });
  } catch (error) {
    return sendError(res, error, "Không thể tải phòng thi", "Get live session error");
  }
}

async function startLiveSession(req, res) {
  try {
    const session = await sessions.start(req.params.id, req.user.id);
    return res.json({ message: "Đã bắt đầu tính giờ", session });
  } catch (error) {
    return sendError(res, error, "Không thể bắt đầu kỳ thi", "Start live session error");
  }
}

async function endLiveSession(req, res) {
  try {
    const session = await sessions.end(req.params.id, req.user.id);
    return res.json({ message: "Đã kết thúc kỳ thi. Tất cả bài làm đã được nộp.", session });
  } catch (error) {
    return sendError(res, error, "Không thể kết thúc kỳ thi", "End live session error");
  }
}

async function cancelLiveSession(req, res) {
  try {
    const { examId } = await sessions.cancel(req.params.id, req.user.id);
    return res.json({ message: "Đã hủy phòng thi", examId });
  } catch (error) {
    return sendError(res, error, "Không thể hủy phòng thi", "Cancel live session error");
  }
}

async function getLivePaper(req, res) {
  try {
    return res.json(await sessions.getPaper(req.params.id, req.user.id));
  } catch (error) {
    return sendError(res, error, "Không thể tải bí kíp", "Get live paper error");
  }
}

async function heartbeatLiveSession(req, res) {
  try {
    const session = await sessions.heartbeat(req.params.id, req.user.id, req.body?.answers, {
      lock: req.body?.proctor?.lock,
    });
    return res.json({ session });
  } catch (error) {
    return sendError(res, error, "Không thể cập nhật trạng thái", "Heartbeat live session error");
  }
}

async function reportViolation(req, res) {
  try {
    return res.json(await sessions.reportViolation(req.params.id, req.user.id, { reason: req.body?.reason }));
  } catch (error) {
    return sendError(res, error, "Không thể ghi nhận vi phạm", "Report violation error");
  }
}

async function submitLiveExam(req, res) {
  try {
    const quit = Boolean(req.body?.quit);
    const { alreadySubmitted, session } = await sessions.submit(req.params.id, req.user.id, {
      answers: req.body?.answers,
      quit,
    });
    const message = quit ? "Đã thoát bài thi. Điểm của bạn là 0." : "Đã nộp bài";
    return res.json(alreadySubmitted ? { session } : { message, session });
  } catch (error) {
    return sendError(res, error, "Không thể nộp bài", "Submit live exam error");
  }
}

module.exports = {
  createLiveSession,
  joinLiveSession,
  getActiveRoom,
  leaveLiveSession,
  getLiveSession,
  startLiveSession,
  endLiveSession,
  cancelLiveSession,
  getLivePaper,
  heartbeatLiveSession,
  reportViolation,
  submitLiveExam,
};
