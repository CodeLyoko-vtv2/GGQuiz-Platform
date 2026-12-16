// Quy tắc cho tên người dùng (@username) và tên hiển thị. Thuần túy, không đụng tới cơ sở dữ liệu.
// Web có bản quy tắc định dạng tương ứng ở ggquiz-web/src/domain/username.js: sửa thì sửa cả hai.

const USERNAME_MIN = 3;
const USERNAME_MAX = 30;
const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9._]{1,28}[a-z0-9])?$/;

const DISPLAY_NAME_MIN = 2;
const DISPLAY_NAME_MAX = 80;

// Từ trùng với đường dẫn hoặc dễ bị dùng để mạo danh hệ thống
const RESERVED_USERNAMES = new Set([
  "admin", "administrator", "ggquiz", "support", "system", "root", "moderator",
  "login", "logout", "register", "signup", "signin", "verify-email",
  "profile", "settings", "account", "me", "u", "user", "users", "check-username",
  "library", "folder", "flashcards", "set", "create-set", "edit-set", "create-folder", "search",
  "exam", "exams", "practice-tests", "grading", "exam-results", "live", "join",
  "curriculum", "textbooks", "explanations", "solutions", "inventory", "achievements", "hall-of-legends",
  "dictionary", "schedule", "assistant", "ai", "ai-generator",
  "api", "uploads", "home", "help", "about", "premium", "shop", "checkout", "topup", "vip", "null", "undefined",
  "welcome", "legal", "terms", "privacy", "faq", "guide", "not-found",
]);

const normalizeUsername = (raw) => String(raw ?? "").trim().toLowerCase();

/** Chuỗi rỗng nếu hợp lệ, ngược lại là lý do để hiện cho người dùng. Nhận giá trị đã chuẩn hóa. */
function usernameError(username) {
  if (!username) return "Vui lòng nhập tên người dùng.";
  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
    return `Tên người dùng phải từ ${USERNAME_MIN} đến ${USERNAME_MAX} ký tự.`;
  }
  if (!USERNAME_PATTERN.test(username)) {
    return "Chỉ dùng chữ không dấu a-z, số, dấu _ và dấu chấm; bắt đầu và kết thúc bằng chữ hoặc số.";
  }
  if (username.includes("..")) return "Không được có hai dấu chấm liền nhau.";
  if (RESERVED_USERNAMES.has(username)) return "Tên người dùng này được dành riêng cho hệ thống.";
  return "";
}

const normalizeDisplayName = (raw) =>
  String(raw ?? "")
    .replace(/[\p{Cc}\s]+/gu, " ")
    .trim();

function displayNameError(displayName) {
  const length = [...displayName].length;
  if (length < DISPLAY_NAME_MIN || length > DISPLAY_NAME_MAX) {
    return `Tên hiển thị phải từ ${DISPLAY_NAME_MIN} đến ${DISPLAY_NAME_MAX} ký tự.`;
  }
  return "";
}

const trimEdges = (value) => value.replace(/^[._]+|[._]+$/g, "");

/** "Nguyễn Vũ Huy" -> "nguyenvuhuy". Kết quả có thể rỗng hoặc ngắn hơn mức tối thiểu. */
function slugifyUsername(text) {
  const plain = String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9._]+/g, "")
    .replace(/\.{2,}/g, ".");
  return trimEdges(trimEdges(plain).slice(0, USERNAME_MAX));
}

/** Gốc để sinh username từ các nguồn theo thứ tự ưu tiên (tên, rồi tiền tố email). */
function usernameBase(...sources) {
  const slugs = sources.map(slugifyUsername).filter(Boolean);
  const usable = slugs.find((slug) => slug.length >= USERNAME_MIN);
  return usable || `user${slugs[0] || ""}`;
}

/** Phương án thứ `n`: gốc, rồi gốc1, gốc2... vẫn nằm trong độ dài cho phép. */
function usernameCandidate(base, n) {
  const suffix = n ? String(n) : "";
  return `${trimEdges(base.slice(0, USERNAME_MAX - suffix.length))}${suffix}`;
}

/** Phương án đầu tiên hợp lệ và chưa nằm trong `taken` (Set các username đã dùng). */
function firstFreeUsername(base, taken) {
  for (let n = 0; ; n += 1) {
    const candidate = usernameCandidate(base, n);
    if (!usernameError(candidate) && !taken.has(candidate)) return candidate;
  }
}

module.exports = {
  USERNAME_MAX,
  DISPLAY_NAME_MAX,
  RESERVED_USERNAMES,
  normalizeUsername,
  usernameError,
  normalizeDisplayName,
  displayNameError,
  slugifyUsername,
  usernameBase,
  firstFreeUsername,
};
