// Những thứ chia sẻ được: đọc tiêu đề, mô tả, quyền và đường dẫn trên web từ cơ sở dữ liệu.
// load(id, userId) trả về null khi không tồn tại, hoặc { allowed, visibility, title, description, meta, path }.
const prisma = require("./prisma");
const { canView, countVisibleItems } = require("./visibility");

const published = (title, description, meta, path) => ({
  allowed: true,
  visibility: "public",
  title,
  description,
  meta,
  path,
});

const SHARE_RESOURCES = {
  studyset: {
    kind: "bộ thẻ",
    notFound: "Không tìm thấy bộ thẻ",
    async load(id, userId) {
      const set = await prisma.studySet.findUnique({
        where: { id },
        include: { _count: { select: { cards: true } } },
      });
      if (!set) return null;
      return {
        allowed: canView(set, userId),
        visibility: set.visibility,
        title: set.title,
        description: set.description,
        meta: `${set._count.cards} thuật ngữ`,
        path: `set/${id}`,
      };
    },
  },
  folder: {
    kind: "hành trang",
    notFound: "Không tìm thấy hành trang",
    async load(id, userId) {
      const folder = await prisma.folder.findUnique({
        where: { id },
        include: { items: { select: { itemType: true, refId: true, variant: true } } },
      });
      if (!folder) return null;
      const allowed = canView(folder, userId);
      if (!allowed) return { allowed };
      // Đếm theo con mắt người nhận để không làm lộ số tài liệu riêng tư
      const viewer = folder.visibility === "private" ? userId : null;
      const counts = await countVisibleItems(prisma, [folder], viewer);
      return {
        allowed,
        visibility: folder.visibility,
        title: folder.name,
        description: "",
        meta: `${counts.get(folder.id) || 0} tài liệu`,
        path: `folder/${id}`,
      };
    },
  },
  exam: {
    kind: "bí kíp",
    notFound: "Không tìm thấy bí kíp",
    async load(id, userId) {
      const exam = await prisma.exam.findUnique({
        where: { id },
        include: { _count: { select: { questions: true } } },
      });
      if (!exam) return null;
      return {
        // Đề bị quản trị ẩn thì chỉ chủ còn chia sẻ được
        allowed: canView(exam, userId) && (!exam.hidden || exam.userId === userId),
        visibility: exam.visibility,
        title: exam.title,
        description: exam.description,
        meta: `${exam._count.questions} câu hỏi · ${exam.durationMinutes} phút · ${exam.grade}`,
        path: `exams/${id}`,
      };
    },
  },
  textbook: {
    kind: "sách điện tử",
    notFound: "Không tìm thấy sách điện tử",
    async load(id) {
      const book = await prisma.textbook.findFirst({ where: { id, isPublished: true } });
      if (!book) return null;
      return published(book.title, "", `${book.subtitle} · ${book.subject} · ${book.grade}`, `curriculum/${id}`);
    },
  },
  bookshelf: {
    kind: "kệ sách",
    notFound: "Không tìm thấy kệ sách",
    async load(id) {
      const shelf = await prisma.bookshelf.findFirst({
        where: { id, isPublished: true },
        include: { _count: { select: { books: { where: { isPublished: true } } } } },
      });
      if (!shelf) return null;
      return published(shelf.title, shelf.description, `${shelf._count.books} sách điện tử`, `curriculum/shelves/${id}`);
    },
  },
  // Phòng thi: chỉ giám thị mời được, và chỉ khi đợt thi chưa kết thúc
  liveexam: {
    kind: "phòng thi",
    notFound: "Không tìm thấy phòng thi đang mở",
    async load(id, userId) {
      const session = await prisma.liveExamSession.findUnique({
        where: { id },
        include: { exam: { select: { title: true } } },
      });
      if (!session || session.status === "ended") return null;
      return {
        ...published(
          session.exam.title,
          "",
          `Mã phòng thi: ${session.code} · ${session.durationMinutes} phút`,
          `join/${session.code}`
        ),
        allowed: session.hostId === userId,
      };
    },
  },
  profile: {
    kind: "hồ sơ",
    notFound: "Không tìm thấy người dùng",
    async load(id) {
      const user = await prisma.user.findUnique({
        where: { id },
        select: { displayName: true, username: true, status: true },
      });
      if (!user || user.status === "banned") return null;
      return published(user.displayName, "", `@${user.username}`, `u/${user.username}`);
    },
  },
};

module.exports = { SHARE_RESOURCES };
