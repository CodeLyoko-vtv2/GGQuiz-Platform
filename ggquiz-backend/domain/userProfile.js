// Dạng dữ liệu của hồ sơ người dùng: làm sạch cài đặt và dựng phản hồi cho chính chủ.

// Phải khớp danh sách ngôn ngữ của web (ggquiz-web/src/i18n/locales.js)
const SUPPORTED_LANGUAGES = ["vi", "en", "zh", "ko", "ja"];

/** Hồ sơ đầy đủ, chỉ trả cho chính chủ. */
function formatUser(user) {
  return {
    id: user.id,
    displayName: user.displayName,
    username: user.username,
    email: user.email,
    role: user.role,
    avatar: user.avatar || "",
    birthday: user.birthday,
    theme: user.theme === "dark" ? "dark" : "light",
    language: SUPPORTED_LANGUAGES.includes(user.language) ? user.language : "vi",
    plan: user.plan === "premium" ? "premium" : "free",
    premiumUntil: user.premiumUntil,
    upgradePending: Boolean(user.upgradePending),
    createdAt: user.createdAt,
  };
}

module.exports = { SUPPORTED_LANGUAGES, formatUser };
