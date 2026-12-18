const { PrismaClient } = require("@prisma/client");
const progress = require("../services/progressService");
const { gradePractice } = require("../services/practiceService");
const { IDENTITY_SELECT } = require("../services/users");
const examList = require("../services/examListService");
const { assertCanOpenExam } = require("../services/examAccess");
const { sendError, parseId } = require("../services/httpError");
const { resolveQuestionType, formatExam } = require("../domain/examPresenter");
const { readGrade, readSubject, readDuration } = require("../domain/examMeta");
const { planQuestionSync } = require("../domain/examQuestionSync");

const prisma = new PrismaClient();

const VISIBILITY_OPTIONS = new Set(["public", "private", "unlisted"]);

function canViewExam(exam, userId) {
  const visibility = exam.visibility || "public";
  if (visibility === "public" || visibility === "unlisted") return true;
  return Boolean(userId && exam.userId === userId);
}

function parseVisibility(raw, { required = false } = {}) {
  const value = String(raw || "").trim().toLowerCase();
  if (!value) return required ? null : undefined;
  return VISIBILITY_OPTIONS.has(value) ? value : null;
}

function stripHtml(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeQuestions(questions) {
  if (!Array.isArray(questions)) return [];

  return questions
    .map((question, index) => {
      const options = Array.isArray(question.options)
        ? question.options
            .map((opt) => ({
              key: String(opt.key || "").trim().toUpperCase(),
              text: String(opt.text || "").trim(),
            }))
            .filter((opt) => opt.key)
        : [];

      const prompt = String(question.prompt || "").trim();
      const rawKey = String(question.correctKey || "").trim();
      const correctKey = /^[A-D]$/i.test(rawKey) ? rawKey.toUpperCase() : rawKey;
      const passage = String(question.passage || "").trim();
      const audioUrl = question.audioUrl ? String(question.audioUrl) : null;
      const meta =
        question.meta && typeof question.meta === "object"
          ? {
              starter: String(question.meta.starter || ""),
              expectedAnswer: String(question.meta.expectedAnswer || ""),
              sectionTitle: String(question.meta.sectionTitle || ""),
              instruction: String(question.meta.instruction || ""),
              sectionId: String(question.meta.sectionId || ""),
              taskId: String(question.meta.taskId || ""),
            }
          : {};

      return {
        prompt,
        type: resolveQuestionType(question),
        audioUrl,
        passage: passage || null,
        options,
        correctKey,
        explanation: String(question.explanation || "").trim() || null,
        meta,
        sortOrder: index,
      };
    })
    .filter((question) => stripHtml(question.prompt));
}

const CHOICE4_TYPES = new Set(["mcq", "pronunciation", "cloze", "reading", "listening_mcq"]);

/** Kiểm tra câu hỏi đã chuẩn hóa (bổ sung True/False mặc định cho câu nghe Đúng/Sai). Trả về lỗi hoặc null. */
function validateQuestions(questions) {
  if (questions.length === 0) return "Cần ít nhất một câu hỏi";
  for (const [index, question] of questions.entries()) {
    const n = index + 1;
    if (CHOICE4_TYPES.has(question.type)) {
      if (question.options.length !== 4 || question.options.some((opt) => !opt.text)) {
        return `Câu ${n}: hãy điền đủ 4 đáp án A–D`;
      }
      if (!question.options.some((opt) => opt.key === question.correctKey)) {
        return `Câu ${n}: đáp án đúng không hợp lệ`;
      }
    }
    if (question.type === "listening_tf") {
      if (question.options.length < 2) {
        question.options = [
          { key: "A", text: "True" },
          { key: "B", text: "False" },
        ];
      }
      if (!["A", "B"].includes(question.correctKey)) {
        question.correctKey = "A";
      }
    }
    if (question.type === "word_form" && !question.correctKey) {
      return `Câu ${n}: hãy nhập đáp án dạng từ`;
    }
  }
  return null;
}

/** Thông tin chung gửi lên (chỉ các trường có mặt). Trả về { data } hoặc { error }. */
function readExamFields(body, { creating = false } = {}) {
  const data = {};
  if (creating || body?.title != null) {
    const title = String(body?.title || "").trim();
    if (!title) return { error: "Vui lòng nhập tên bí kíp" };
    data.title = title;
  }
  if (creating || body?.description != null) {
    data.description = String(body?.description || "").trim() || null;
  }
  if (body?.grade != null) {
    const grade = readGrade(body.grade);
    if (grade === null) return { error: "Khối / lớp không hợp lệ" };
    data.grade = grade;
  } else if (creating) {
    // Máy khách cũ không gửi khối lớp: giữ mặc định cũ. Chuỗi rỗng là "Tự chọn".
    data.grade = "Lớp 10";
  }
  if (creating || body?.subject !== undefined) {
    const subject = readSubject(body?.subject);
    if (subject === undefined) return { error: "Môn học không hợp lệ" };
    data.subject = subject;
  }
  if (creating || body?.durationMinutes != null) {
    const durationMinutes = readDuration(body?.durationMinutes);
    if (durationMinutes === null) return { error: "Thời gian làm bài không hợp lệ" };
    data.durationMinutes = durationMinutes;
  }
  if (creating || body?.visibility != null) {
    const visibility = parseVisibility(body?.visibility, { required: true });
    if (!visibility) {
      return {
        error: creating ? "Vui lòng chọn quyền riêng tư trước khi tạo bí kíp" : "Quyền riêng tư không hợp lệ",
      };
    }
    data.visibility = visibility;
  }
  return { data };
}

// Phòng thi đang mở (chờ hoặc đang tính giờ) thì không sửa câu hỏi: thí sinh đang làm đúng bộ câu này
const OPEN_SESSION_STATUSES = ["lobby", "live"];

exports.listExams = async (req, res) => {
  try {
    const viewerId = req.user?.id;
    const { filter, items } = await examList.list(req.query.filter, viewerId);
    return res.status(200).json({
      exams: items.map(({ exam, isSaved, myPracticeCount }) => ({
        ...formatExam(exam, { isSaved }),
        myPracticeCount,
        // Đề riêng tư của người khác (từng dự thi): web dẫn thẳng tới trang kết quả
        canView: canViewExam(exam, viewerId),
      })),
      filter,
    });
  } catch (error) {
    return sendError(res, error, "Lỗi máy chủ", "List exams error");
  }
};

exports.getExamById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID bí kíp không hợp lệ" });
    }

    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        user: { select: IDENTITY_SELECT },
        questions: { orderBy: { sortOrder: "asc" } },
        _count: { select: { questions: true } },
      },
    });

    if (!exam) {
      return res.status(404).json({ message: "Không tìm thấy bí kíp" });
    }

    const viewerId = req.user?.id;
    await assertCanOpenExam(exam, viewerId);

    await prisma.exam.update({
      where: { id },
      data: { lastAccessedAt: new Date() },
    });

    let isSaved = false;
    if (viewerId) {
      await prisma.examView.upsert({
        where: { userId_examId: { userId: viewerId, examId: id } },
        create: { userId: viewerId, examId: id },
        update: { viewedAt: new Date() },
      });
      const save = await prisma.examSave.findUnique({
        where: { userId_examId: { userId: viewerId, examId: id } },
      });
      isSaved = Boolean(save);
    }

    return res.status(200).json({
      exam: formatExam(exam, { includeQuestions: true, isSaved }),
    });
  } catch (error) {
    return sendError(res, error, "Lỗi máy chủ", "Get exam by id error");
  }
};

exports.createExam = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Chưa đăng nhập" });
    }

    const fields = readExamFields(req.body, { creating: true });
    if (fields.error) {
      return res.status(400).json({ message: fields.error });
    }

    const questions = normalizeQuestions(req.body?.questions);
    const invalid = validateQuestions(questions);
    if (invalid) {
      return res.status(400).json({ message: invalid });
    }

    const exam = await prisma.exam.create({
      data: {
        ...fields.data,
        userId,
        questions: {
          create: questions,
        },
      },
      include: {
        user: { select: IDENTITY_SELECT },
        questions: { orderBy: { sortOrder: "asc" } },
        _count: { select: { questions: true } },
      },
    });

    return res.status(201).json({
      message: "Tạo bí kíp thành công",
      exam: formatExam(exam, { includeQuestions: true }),
      reward: await progress.onExamSaved(userId, exam),
    });
  } catch (error) {
    console.error("Create exam error:", error);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  }
};

exports.toggleSaveExam = async (req, res) => {
  try {
    const userId = req.user?.id;
    const id = Number(req.params.id);

    if (!userId) {
      return res.status(401).json({ message: "Chưa đăng nhập" });
    }

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID bí kíp không hợp lệ" });
    }

    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) {
      return res.status(404).json({ message: "Không tìm thấy bí kíp" });
    }

    const existing = await prisma.examSave.findUnique({
      where: {
        userId_examId: { userId, examId: id },
      },
    });

    let isSaved;
    let saveCount;

    if (existing) {
      await prisma.$transaction([
        prisma.examSave.delete({
          where: { userId_examId: { userId, examId: id } },
        }),
        prisma.exam.update({
          where: { id },
          data: { saveCount: { decrement: 1 } },
        }),
      ]);
      isSaved = false;
      const updated = await prisma.exam.findUnique({
        where: { id },
        select: { saveCount: true },
      });
      saveCount = Math.max(0, updated?.saveCount ?? 0);
      if (updated && updated.saveCount < 0) {
        await prisma.exam.update({
          where: { id },
          data: { saveCount: 0 },
        });
        saveCount = 0;
      }
    } else {
      await prisma.$transaction([
        prisma.examSave.create({
          data: { userId, examId: id },
        }),
        prisma.exam.update({
          where: { id },
          data: { saveCount: { increment: 1 } },
        }),
      ]);
      isSaved = true;
      const updated = await prisma.exam.findUnique({
        where: { id },
        select: { saveCount: true },
      });
      saveCount = updated?.saveCount ?? 1;
      await progress.onSaveCount(exam.userId, "exam");
    }

    return res.status(200).json({
      message: isSaved ? "Đã lưu bí kíp" : "Đã bỏ lưu bí kíp",
      isSaved,
      saveCount,
      examId: id,
    });
  } catch (error) {
    console.error("Toggle save exam error:", error);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  }
};

exports.recordExamDownload = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID bí kíp không hợp lệ" });
    }

    const exam = await prisma.exam.findUnique({
      where: { id },
      select: { id: true, userId: true, visibility: true, hidden: true },
    });
    if (!exam) {
      return res.status(404).json({ message: "Không tìm thấy bí kíp" });
    }
    await assertCanOpenExam(exam, req.user?.id);

    const updated = await prisma.exam.update({
      where: { id },
      data: { downloadCount: { increment: 1 } },
      select: { downloadCount: true },
    });

    return res.status(200).json({
      downloadCount: updated.downloadCount || 0,
    });
  } catch (error) {
    return sendError(res, error, "Lỗi máy chủ", "Record exam download error");
  }
};

exports.updateExam = async (req, res) => {
  try {
    const userId = req.user?.id;
    const id = Number(req.params.id);
    if (!userId) return res.status(401).json({ message: "Chưa đăng nhập" });
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID bí kíp không hợp lệ" });
    }

    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) return res.status(404).json({ message: "Không tìm thấy bí kíp" });
    if (exam.userId !== userId) {
      return res.status(403).json({ message: "Chỉ người tạo bí kíp mới được chỉnh sửa" });
    }

    const fields = readExamFields(req.body);
    if (fields.error) return res.status(400).json({ message: fields.error });

    // Có gửi "questions" thì đồng bộ cả câu hỏi (trang "Chỉnh sửa bí kíp" dùng chung form với "Tạo bí kíp")
    const sendsQuestions = Array.isArray(req.body?.questions);
    let plan = null;
    if (sendsQuestions) {
      const questions = normalizeQuestions(req.body.questions);
      const invalid = validateQuestions(questions);
      if (invalid) return res.status(400).json({ message: invalid });
      const current = await prisma.examQuestion.findMany({
        where: { examId: id },
        orderBy: { sortOrder: "asc" },
      });
      plan = planQuestionSync(current, questions);
      if (plan.changed) {
        const open = await prisma.liveExamSession.count({
          where: { examId: id, status: { in: OPEN_SESSION_STATUSES } },
        });
        if (open > 0) {
          return res.status(409).json({
            code: "EXAM_SESSION_OPEN",
            message:
              "Bí kíp đang có phòng thi mở. Hãy kết thúc hoặc hủy phòng thi trước khi sửa câu hỏi.",
          });
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (plan?.changed) {
        if (plan.deletes.length) {
          await tx.examQuestion.deleteMany({ where: { examId: id, id: { in: plan.deletes } } });
        }
        for (const { id: questionId, data } of plan.updates) {
          await tx.examQuestion.update({ where: { id: questionId }, data });
        }
        if (plan.creates.length) {
          await tx.examQuestion.createMany({
            data: plan.creates.map((question) => ({ ...question, examId: id })),
          });
        }
      }
      return tx.exam.update({
        where: { id },
        data: fields.data,
        include: {
          user: { select: IDENTITY_SELECT },
          questions: { orderBy: { sortOrder: "asc" } },
          _count: { select: { questions: true } },
        },
      });
    }, { timeout: 30_000 });

    return res.json({
      message: "Đã cập nhật bí kíp",
      exam: formatExam(updated, { includeQuestions: true }),
      // Web dựa vào cờ này để biết máy chủ đã nhận phần câu hỏi (máy chủ cũ bỏ qua "questions")
      questionsUpdated: sendsQuestions,
      reward: await progress.onExamSaved(userId, updated),
    });
  } catch (error) {
    console.error("Update exam error:", error);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  }
};

exports.deleteExam = async (req, res) => {
  try {
    const userId = req.user?.id;
    const id = Number(req.params.id);
    if (!userId) return res.status(401).json({ message: "Chưa đăng nhập" });
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: "ID bí kíp không hợp lệ" });
    }

    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) return res.status(404).json({ message: "Không tìm thấy bí kíp" });
    if (exam.userId !== userId) {
      return res.status(403).json({ message: "Chỉ người tạo bí kíp mới được xóa" });
    }

    await prisma.exam.delete({ where: { id } });
    return res.json({ message: "Đã xóa bí kíp" });
  } catch (error) {
    console.error("Delete exam error:", error);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  }
};

/** Nộp bài thi thử: chấm ngay theo thang 10, tự luận do AI chấm. */
exports.submitPractice = async (req, res) => {
  try {
    const payload = await gradePractice({
      examId: parseId(req.params.id, "ID bí kíp"),
      userId: req.user.id,
      answers: req.body?.answers,
      regrade: Boolean(req.body?.regrade),
    });
    return res.json(payload);
  } catch (error) {
    return sendError(res, error, "Không thể chấm bài thi thử", "Practice grading error");
  }
};
