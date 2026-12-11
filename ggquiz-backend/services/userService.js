// Nghiệp vụ tài khoản: tên người dùng, cập nhật hồ sơ và hồ sơ công khai.
const prisma = require("./prisma");
const { HttpError } = require("./httpError");
const { IDENTITY_SELECT } = require("./users");
const { sanitizeBackground, sanitizePrivacy, formatUser } = require("../domain/userProfile");
const rules = require("../domain/usernameValidator");

const USERNAME_TAKEN = "Tên người dùng này đã có người sử dụng.";
// id là Int 32-bit trong DB: số lớn hơn sẽ làm Prisma báo lỗi (500) thay vì "không tìm thấy"
const MAX_ID = 2147483647;

const takenError = () => new HttpError(409, USERNAME_TAKEN, { field: "username" });

const isUsernameConflict = (error) =>
  error?.code === "P2002" && String(error.meta?.target || "").includes("username");

/** Username chưa ai dùng, sinh từ các nguồn theo thứ tự ưu tiên (tên, tiền tố email...). */
async function suggestUsername(...sources) {
  const base = rules.usernameBase(...sources);
  // Cắt bớt gốc khi lọc để bắt được cả phương án bị rút ngắn nhường chỗ cho hậu tố số
  const prefix = base.slice(0, rules.USERNAME_MAX - 6);
  const rows = await prisma.user.findMany({
    where: { username: { startsWith: prefix } },
    select: { username: true },
  });
  return rules.firstFreeUsername(base, new Set(rows.map((row) => row.username)));
}

/**
 * Cho ô nhập kiểm tra trực tiếp: { available, username, reason?, suggestion? }.
 * Username đang là của chính người hỏi thì coi như dùng được.
 */
async function checkUsername(raw, viewerId) {
  const username = rules.normalizeUsername(raw);
  const owner = username
    ? await prisma.user.findUnique({ where: { username }, select: { id: true } })
    : null;
  if (owner && owner.id === viewerId) return { available: true, username };

  const invalid = rules.usernameError(username);
  if (!invalid && !owner) return { available: true, username };
  return {
    available: false,
    username,
    reason: invalid || USERNAME_TAKEN,
    ...(username ? { suggestion: await suggestUsername(username) } : {}),
  };
}

/** Đọc các trường được phép sửa; trường không gửi thì giữ nguyên. */
function readProfilePatch(current, body) {
  const data = {};
  // `name` là tên trường cũ, còn nhận để trang đang mở sẵn không bị lỗi
  const rawName = body.displayName ?? body.name;
  if (rawName != null) {
    const displayName = rules.normalizeDisplayName(rawName);
    if (displayName !== current.displayName) {
      const invalid = rules.displayNameError(displayName);
      if (invalid) throw new HttpError(400, invalid, { field: "displayName" });
      data.displayName = displayName;
    }
  }
  if (body.username != null) {
    const username = rules.normalizeUsername(body.username);
    // Giữ nguyên thì không kiểm tra lại, kể cả khi quy tắc đã chặt hơn
    if (username !== current.username) {
      const invalid = rules.usernameError(username);
      if (invalid) throw new HttpError(400, invalid, { field: "username" });
      data.username = username;
    }
  }
  if (body.avatar !== undefined) data.avatar = String(body.avatar || "").slice(0, 900000) || null;
  if (body.birthday !== undefined) {
    if (!body.birthday) data.birthday = null;
    else {
      const date = new Date(body.birthday);
      if (Number.isNaN(date.getTime())) throw new HttpError(400, "Ngày sinh không hợp lệ");
      data.birthday = date;
    }
  }
  if (body.theme === "light" || body.theme === "dark") data.theme = body.theme;
  if (body.language === "vi" || body.language === "en") data.language = body.language;
  if (body.background != null) data.background = sanitizeBackground(body.background);
  if (body.privacy != null) data.privacy = sanitizePrivacy(body.privacy);
  return data;
}

async function updateProfile(userId, body = {}) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, "Không tìm thấy người dùng");

  const data = readProfilePatch(user, body);
  let updated;
  try {
    updated = await prisma.user.update({ where: { id: userId }, data });
  } catch (error) {
    // Ràng buộc @unique là chốt chặn cuối khi hai người cùng giành một tên
    if (isUsernameConflict(error)) throw takenError();
    throw error;
  }
  const pending = await prisma.upgradeRequest.findFirst({
    where: { userId, status: "pending" },
    select: { id: true },
  });
  return formatUser({ ...updated, upgradePending: Boolean(pending) });
}

// ───────────── Hồ sơ công khai ─────────────
// Không bao giờ trả email/vai trò/cài đặt riêng tư của chủ hồ sơ ở các hàm này.

/** { owner, isOwner, profilePublic, user }; tài khoản không có hoặc bị khóa thì 404. */
async function findProfile(where, viewerId) {
  const owner = await prisma.user.findUnique({
    where,
    select: { ...IDENTITY_SELECT, avatar: true, status: true, privacy: true },
  });
  if (!owner || owner.status === "banned") throw new HttpError(404, "Không tìm thấy người dùng");

  const isOwner = Number(viewerId) === owner.id;
  const { profilePublic } = sanitizePrivacy(owner.privacy);
  return {
    owner,
    isOwner,
    profilePublic,
    user: {
      id: owner.id,
      displayName: owner.displayName,
      username: owner.username,
      avatar: owner.avatar || "",
      isOwner,
      profilePublic,
    },
  };
}

function findProfileById(rawId, viewerId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0 || id > MAX_ID) {
    throw new HttpError(400, "ID người dùng không hợp lệ");
  }
  return findProfile({ id }, viewerId);
}

/** Như findProfileById nhưng chặn người ngoài khi chủ hồ sơ đặt chế độ riêng tư. */
async function findOpenProfileById(rawId, viewerId) {
  const profile = await findProfileById(rawId, viewerId);
  if (!profile.isOwner && !profile.profilePublic) {
    throw new HttpError(403, "Hồ sơ này ở chế độ riêng tư");
  }
  return profile;
}

/** Học phần công khai của người dùng; chính chủ thấy tất cả. */
async function listProfileStudySets({ owner, isOwner }) {
  const where = { userId: owner.id };
  // "unlisted" chỉ mở được bằng liên kết nên không liệt kê trên hồ sơ
  if (!isOwner) where.visibility = "public";

  const sets = await prisma.studySet.findMany({
    where,
    select: {
      id: true,
      title: true,
      description: true,
      createdAt: true,
      viewCount: true,
      saveCount: true,
      visibility: true,
      _count: { select: { cards: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return sets.map(({ _count, ...set }) => ({
    ...set,
    description: set.description || "",
    cardCount: _count.cards,
  }));
}

/** Đề thi công khai của người dùng; chính chủ thấy cả đề riêng tư. */
async function listProfileExams({ owner, isOwner }) {
  const where = { userId: owner.id };
  if (!isOwner) {
    // Cùng quy tắc với danh sách đề thi chung: chỉ "public", và bỏ đề đã bị quản trị ẩn
    where.visibility = "public";
    where.hidden = false;
  }

  const exams = await prisma.exam.findMany({
    where,
    select: {
      id: true,
      title: true,
      description: true,
      grade: true,
      durationMinutes: true,
      attemptCount: true,
      saveCount: true,
      visibility: true,
      createdAt: true,
      _count: { select: { questions: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return exams.map(({ _count, ...exam }) => ({
    ...exam,
    description: exam.description || "",
    questionCount: _count.questions,
  }));
}

/** Hồ sơ theo @username kèm học phần và đề thi; hồ sơ riêng tư thì người ngoài nhận danh sách rỗng. */
async function getProfileByUsername(rawUsername, viewerId) {
  const username = rules.normalizeUsername(rawUsername);
  if (!username) throw new HttpError(404, "Không tìm thấy người dùng");
  const profile = await findProfile({ username }, viewerId);
  const open = profile.isOwner || profile.profilePublic;
  const [studySets, exams] = open
    ? await Promise.all([listProfileStudySets(profile), listProfileExams(profile)])
    : [[], []];
  return { user: profile.user, studySets, exams };
}

module.exports = {
  USERNAME_TAKEN,
  isUsernameConflict,
  suggestUsername,
  checkUsername,
  updateProfile,
  findProfileById,
  findOpenProfileById,
  listProfileStudySets,
  listProfileExams,
  getProfileByUsername,
};
