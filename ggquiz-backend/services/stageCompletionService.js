// Xác thực hoàn thành chặng hành trang: đọc bằng chứng thật trong cơ sở dữ liệu theo từng loại chặng
// (chiến lược ở domain/stageCompletion.js), kiểm tra khóa tuần tự, ghi tiến độ và trao thưởng một lần.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const progress = require("./progressService");
const { canView, visibleFolderItems } = require("./visibility");
const {
  strategyOf,
  meetsRequirement,
  stageStates,
  nextOpenStage,
  readGameClaim,
} = require("../domain/stageCompletion");

const STAGE_ORDER = [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }];

const setCompleted = async (userId, setId) =>
  Boolean(
    await prisma.completion.findUnique({
      where: { userId_kind_refId: { userId, kind: "SET", refId: setId } },
      select: { id: true },
    })
  );

// Bộ đọc bằng chứng, cùng tên loại chặng với các chiến lược. `claim` là phần trình duyệt gửi kèm
// (chỉ trận thắng trò chơi, vì trò chơi chạy trong trình duyệt).
const EVIDENCE = {
  STUDY_SET: async (userId, item) => ({ setCompleted: await setCompleted(userId, item.refId) }),
  SET_GAME: async (userId, item, claim) =>
    item.variant === "flashcards"
      ? { setCompleted: await setCompleted(userId, item.refId) }
      : { game: readGameClaim(claim?.game) },
  EXAM: async (userId, item) => {
    const best = await prisma.practiceScore.aggregate({
      where: { userId, examId: item.refId },
      _max: { score: true },
    });
    return { bestScore: best._max.score ?? 0 };
  },
  TEXTBOOK: async (userId, item) => {
    const [book, read] = await Promise.all([
      prisma.textbook.findUnique({ where: { id: item.refId }, select: { totalPages: true } }),
      prisma.bookReadProgress.findUnique({
        where: { userId_textbookId: { userId, textbookId: item.refId } },
        select: { pages: true, completedAt: true },
      }),
    ]);
    return { totalPages: book?.totalPages || 0, pages: read?.pages || [], bookCompleted: Boolean(read?.completedAt) };
  },
  BOOKSHELF: async (userId, item) => ({
    finishedBooks: await prisma.bookReadProgress.count({
      where: { userId, completedAt: { not: null }, textbook: { bookshelfId: item.refId } },
    }),
  }),
};

async function doneIds(userId, itemIds) {
  if (!userId || !itemIds.length) return new Set();
  const rows = await prisma.folderItemProgress.findMany({
    where: { userId, itemId: { in: itemIds } },
    select: { itemId: true },
  });
  return new Set(rows.map((row) => row.itemId));
}

/** Trạng thái hoàn thành / khóa của các chặng (đã lọc theo quyền xem, đúng thứ tự). */
async function statesFor(userId, items) {
  const done = await doneIds(userId, items.map((item) => item.id));
  return { done, states: stageStates(items, done) };
}

/**
 * Kiểm tra một chặng sau khi người học làm bài / đọc / chơi ở trang của chặng đó. Chưa đạt thì trả
 * `completed: false` kèm điều kiện (không phải lỗi, vì trình duyệt cũng hỏi thầm lúc mở trang).
 */
async function verify(userId, rawFolderId, rawItemId, claim = {}) {
  const folder = await prisma.folder.findUnique({
    where: { id: parseId(rawFolderId, "ID hành trang") },
    include: { items: { orderBy: STAGE_ORDER } },
  });
  if (!folder) throw new HttpError(404, "Không tìm thấy hành trang");
  if (!canView(folder, userId)) throw new HttpError(403, "Bạn không có quyền truy cập hành trang này");

  const items = (await visibleFolderItems(prisma, [folder], userId)).get(folder.id);
  const itemId = parseId(rawItemId, "ID chặng");
  const item = items.find((entry) => entry.id === itemId);
  if (!item || !strategyOf(item.itemType)) throw new HttpError(404, "Không tìm thấy chặng này");

  const { done, states } = await statesFor(userId, items);
  const requirement = strategyOf(item.itemType).requirement;
  if (done.has(item.id)) return { itemId, completed: true, requirement, nextItemId: nextOpenStage(items, done), reward: null };
  if (states.get(item.id).locked) {
    throw new HttpError(409, "Hoàn thành chặng trước để mở khóa chặng này", { code: "STAGE_LOCKED" });
  }

  const evidence = await EVIDENCE[item.itemType](userId, item, claim);
  if (!meetsRequirement(item, evidence)) return { itemId, completed: false, requirement, reward: null };

  // Hai lần gửi cùng lúc chỉ tạo một dòng (khóa duy nhất itemId + userId)
  const created = await prisma.folderItemProgress
    .create({ data: { itemId: item.id, userId } })
    .then(() => true)
    .catch((error) => {
      if (error?.code === "P2002") return false;
      throw error;
    });
  done.add(item.id);
  const reward = created ? await progress.onStageComplete(userId, folder.id, item) : null;
  return { itemId, completed: true, newlyCompleted: created, requirement, nextItemId: nextOpenStage(items, done), reward };
}

module.exports = { verify, statesFor };
