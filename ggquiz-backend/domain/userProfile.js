// Dạng dữ liệu của hồ sơ người dùng: làm sạch cài đặt và dựng phản hồi cho chính chủ.

function sanitizeBackground(raw) {
  if (!raw || typeof raw !== "object") return { type: "none" };
  const type = ["none", "image", "youtube"].includes(raw.type) ? raw.type : "none";
  return {
    type,
    url: String(raw.url || "").slice(0, 2000),
    videoId: String(raw.videoId || "").slice(0, 32),
  };
}

function sanitizePrivacy(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    profilePublic: src.profilePublic !== false,
    showOnLeaderboard: src.showOnLeaderboard !== false,
    hideEmail: src.hideEmail !== false,
    allowFriendRequests: src.allowFriendRequests !== false,
  };
}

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
    language: user.language === "en" ? "en" : "vi",
    background: sanitizeBackground(user.background),
    privacy: sanitizePrivacy(user.privacy),
    plan: user.plan === "premium" ? "premium" : "free",
    premiumUntil: user.premiumUntil,
    upgradePending: Boolean(user.upgradePending),
    createdAt: user.createdAt,
  };
}

module.exports = { sanitizeBackground, sanitizePrivacy, formatUser };
