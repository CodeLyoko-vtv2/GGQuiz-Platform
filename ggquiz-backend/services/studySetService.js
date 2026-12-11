// Xem, tạo và sửa học phần kèm thẻ ghi nhớ. Dữ liệu 1:n được chuẩn hóa ở domain/studySetContent.
const prisma = require("./prisma");
const { HttpError, parseId } = require("./httpError");
const { parseVisibility, canView } = require("./visibility");
const { IDENTITY_SELECT } = require("./users");
const { presentStudySet, readLanguages, readCards } = require("../domain/studySetContent");

const CARDS_IN_ORDER = { orderBy: [{ position: "asc" }, { id: "asc" }] };
const NOT_FOUND = "Không tìm thấy học phần";

function readTitle(value) {
  const title = String(value || "").trim();
  if (!title) throw new HttpError(400, "Vui lòng nhập tiêu đề học phần");
  return title;
}

const readDescription = (value) => (value ? String(value).trim() : null);

function requireCards(cards) {
  if (!Array.isArray(cards) || cards.length === 0) {
    throw new HttpError(400, "Vui lòng thêm ít nhất một thẻ");
  }
}

/** Ném lỗi 400 nếu kết quả kiểm tra ở tầng domain báo sai. */
function checked(result) {
  if (result.error) throw new HttpError(400, result.error);
  return result;
}

const cardData = ({ id: _id, ...card }) => card;

async function getForViewer(rawId, viewerId) {
  const id = parseId(rawId, "ID học phần");
  const studySet = await prisma.studySet.findUnique({
    where: { id },
    include: {
      // Ảnh đại diện để hiện cụm "Tạo bởi" ở trang chi tiết (chỉ 1 người nên nhẹ)
      user: { select: { ...IDENTITY_SELECT, avatar: true } },
      cards: CARDS_IN_ORDER,
    },
  });
  if (!studySet) throw new HttpError(404, NOT_FOUND);
  // Lưu ý: thông báo không được chứa "đăng nhập"/"token", web sẽ hiểu là hết phiên
  if (!canView(studySet, viewerId)) throw new HttpError(403, "Bạn không có quyền truy cập học phần này");

  const save = viewerId
    ? await prisma.studySetSave.findUnique({
        where: { userId_studySetId: { userId: viewerId, studySetId: id } },
      })
    : null;
  return { ...presentStudySet(studySet), viewCount: studySet.viewCount ?? 0, isSaved: Boolean(save) };
}

async function create(userId, body = {}) {
  const title = readTitle(body.title);
  const visibility = parseVisibility(body.visibility);
  if (!visibility) throw new HttpError(400, "Vui lòng chọn quyền riêng tư cho học phần");
  requireCards(body.cards);
  const languages = checked(readLanguages(body));
  const { cards } = checked(readCards(body.cards, languages.targetLanguages));

  const studySet = await prisma.studySet.create({
    data: {
      title,
      description: readDescription(body.description),
      visibility,
      userId,
      ...languages,
      cards: { create: cards.map(cardData) },
    },
    include: { cards: CARDS_IN_ORDER },
  });
  return presentStudySet(studySet);
}

async function update(userId, rawId, body = {}) {
  const id = parseId(rawId, "ID học phần");
  const title = readTitle(body.title);
  requireCards(body.cards);
  // Không gửi thì giữ nguyên quyền hiện tại
  const visibility = parseVisibility(body.visibility);
  if (body.visibility != null && !visibility) throw new HttpError(400, "Quyền riêng tư không hợp lệ");

  const existing = await prisma.studySet.findUnique({ where: { id }, include: { cards: true } });
  if (!existing) throw new HttpError(404, NOT_FOUND);
  if (existing.userId !== userId) throw new HttpError(403, "Bạn không có quyền chỉnh sửa học phần này");

  const languages = checked(readLanguages(body, existing));
  const saved = new Map(existing.cards.map((card) => [card.id, card]));
  const { cards } = checked(readCards(body.cards, languages.targetLanguages, saved));

  const keptIds = new Set(cards.map((card) => card.id).filter((cardId) => saved.has(cardId)));
  const removedIds = [...saved.keys()].filter((cardId) => !keptIds.has(cardId));

  // Transaction dạng mảng: học phần nhiều thẻ không bị hết giờ như transaction tương tác
  await prisma.$transaction([
    prisma.studySet.update({
      where: { id },
      data: {
        title,
        description: readDescription(body.description),
        ...(visibility ? { visibility } : {}),
        ...languages,
      },
    }),
    ...(removedIds.length
      ? [prisma.card.deleteMany({ where: { id: { in: removedIds }, studySetId: id } })]
      : []),
    ...cards.map((card) =>
      keptIds.has(card.id)
        ? prisma.card.update({ where: { id: card.id }, data: cardData(card) })
        : prisma.card.create({ data: { ...cardData(card), studySetId: id } })
    ),
  ]);

  const studySet = await prisma.studySet.findUnique({
    where: { id },
    include: { cards: CARDS_IN_ORDER, user: { select: IDENTITY_SELECT } },
  });
  return presentStudySet(studySet);
}

module.exports = { getForViewer, create, update };
