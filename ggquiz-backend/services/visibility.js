// Quy tắc quyền riêng tư dùng chung cho học phần và thư mục (đề thi cùng ba giá trị này):
//   public   — hiện ở danh sách/tìm kiếm chung và hồ sơ, ai cũng xem được
//   unlisted — không liệt kê ở đâu, ai có đường liên kết thì xem được
//   private  — chỉ người tạo
const VISIBILITY_OPTIONS = new Set(["public", "private", "unlisted"]);

/** Giá trị hợp lệ, hoặc null khi thiếu/sai. */
function parseVisibility(raw) {
  const value = String(raw || "").trim().toLowerCase();
  return VISIBILITY_OPTIONS.has(value) ? value : null;
}

const isOwnedBy = (content, userId) => Boolean(userId) && content.userId === userId;

/** Người xem mở trực tiếp bằng đường liên kết có được không. */
function canView(content, userId) {
  return content.visibility !== "private" || isOwnedBy(content, userId);
}

/** Điều kiện Prisma cho danh sách chung/tìm kiếm: nội dung công khai và của chính người xem. */
function listableWhere(userId) {
  return userId ? { OR: [{ visibility: "public" }, { userId }] } : { visibility: "public" };
}

/** Đề thi bị quản trị ẩn: trong các danh sách chỉ còn chủ đề thấy. */
const isHiddenFrom = (exam, userId) => Boolean(exam.hidden) && !isOwnedBy(exam, userId);

/** Điều kiện cho danh sách đề thi chung: như listableWhere nhưng bỏ đề bị ẩn của người khác. */
function listableExamWhere(userId) {
  const shown = { visibility: "public", hidden: false };
  return userId ? { OR: [shown, { userId }] } : shown;
}

/**
 * Một tài liệu trong thư mục có hiện cho người xem không. Quyền của thư mục không mở khóa tài liệu:
 * người ngoài chỉ thấy tài liệu công khai, riêng thư mục "chỉ có liên kết" cho thấy cả tài liệu
 * "chỉ có liên kết" (không bao giờ để thư mục công khai làm lộ chúng ra danh sách chung).
 */
function canSeeInFolder(content, folder, userId) {
  if (isOwnedBy(content, userId)) return true;
  if (content.hidden) return false; // đề thi bị quản trị ẩn
  if (folder.userId === userId) return content.visibility !== "private";
  if (content.visibility === "unlisted") return folder.visibility === "unlisted";
  return content.visibility === "public";
}

/**
 * Số tài liệu người xem thấy được trong từng thư mục (để con số ngoài thẻ khớp với bên trong
 * và không làm lộ số tài liệu riêng tư). Mỗi thư mục cần kèm `items: { itemType, refId }`.
 * Trả về Map<folderId, số lượng>.
 */
async function countVisibleItems(prisma, folders, userId) {
  const idsOf = (type) => [
    ...new Set(
      folders.flatMap((folder) =>
        folder.items.filter((item) => item.itemType === type).map((item) => item.refId)
      )
    ),
  ];
  const load = async (model, type, extra = {}) => {
    const ids = idsOf(type);
    const rows = ids.length
      ? await model.findMany({
          where: { id: { in: ids } },
          select: { id: true, userId: true, visibility: true, ...extra },
        })
      : [];
    return new Map(rows.map((row) => [row.id, row]));
  };

  const [studySets, exams] = await Promise.all([
    load(prisma.studySet, "STUDY_SET"),
    load(prisma.exam, "EXAM", { hidden: true }),
  ]);
  const byType = { STUDY_SET: studySets, EXAM: exams };

  return new Map(
    folders.map((folder) => [
      folder.id,
      folder.items.filter((item) => {
        const content = byType[item.itemType]?.get(item.refId);
        return Boolean(content) && canSeeInFolder(content, folder, userId);
      }).length,
    ])
  );
}

module.exports = {
  parseVisibility,
  canView,
  listableWhere,
  listableExamWhere,
  isHiddenFrom,
  canSeeInFolder,
  countVisibleItems,
};
