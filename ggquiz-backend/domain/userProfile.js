// Dạng dữ liệu của hồ sơ người dùng: làm sạch cài đặt và dựng phản hồi cho chính chủ.

const { ownedFeatures, hasAdFree } = require("./shop");
const { parseCalendarDate } = require("./time");
const { lockedUntil } = require("./nameCooldown");

// Phải khớp danh sách ngôn ngữ của web (ggquiz-web/src/i18n/locales.js)
const SUPPORTED_LANGUAGES = ["vi", "en", "zh", "ko", "ja"];

// Lựa chọn cookie quảng cáo (khớp ggquiz-web/src/ads/adConsent.js): all = được cá nhân hóa, essential = không
const AD_CONSENTS = ["all", "essential"];

/** Ngày lịch "YYYY-MM-DD" của ngày sinh (lưu là 0 giờ UTC), hoặc null. */
const calendarDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : null);

const MIN_BIRTH_YEAR = 1900;

/** Đọc ngày sinh gửi lên; sai định dạng, quá xa hay ở tương lai thì null. */
function readDateOfBirth(value, now = new Date()) {
  const date = parseCalendarDate(value);
  // Ngày lịch của người ở múi giờ sớm nhất có thể đi trước UTC gần một ngày
  const valid = date && date.getUTCFullYear() >= MIN_BIRTH_YEAR && date.getTime() <= now.getTime() + 86400000;
  return valid ? date : null;
}

/** Hồ sơ đầy đủ, chỉ trả cho chính chủ. */
function formatUser(user) {
  return {
    id: user.id,
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    role: user.role,
    dateOfBirth: calendarDate(user.dateOfBirth),
    isDobPublic: Boolean(user.isDobPublic),
    // Mốc được đổi tên tiếp (null = đổi được ngay)
    displayNameLockedUntil: lockedUntil(user.displayNameUpdatedAt, "displayName"),
    usernameLockedUntil: lockedUntil(user.usernameUpdatedAt, "username"),
    selectedAgent: user.selectedAgent,
    xp: user.xp,
    rankTier: user.rankTier,
    seenRankTier: user.seenRankTier,
    ggCoin: user.ggCoin,
    theme: user.theme === "dark" ? "dark" : "light",
    language: SUPPORTED_LANGUAGES.includes(user.language) ? user.language : "vi",
    unlockedFeatures: ownedFeatures(user.unlockedFeatures || []),
    adFree: hasAdFree(user.unlockedFeatures || []),
    adConsent: AD_CONSENTS.includes(user.adConsent) ? user.adConsent : null,
    gameKeys: user.gameKeys ?? 0,
    equippedCosmetics: user.equippedCosmetics || {},
    createdAt: user.createdAt,
  };
}

module.exports = { SUPPORTED_LANGUAGES, AD_CONSENTS, formatUser, calendarDate, readDateOfBirth };
