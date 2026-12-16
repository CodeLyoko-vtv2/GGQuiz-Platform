/**
 * Tiêu đề thẻ trình duyệt và mô tả trang theo đường dẫn. Thuần: nhận `label(key)` để không phụ thuộc i18n
 * (test/routeMeta.test.js chạy trong Node). Mẫu dài hơn được xét trước.
 */
export const ROUTE_TITLES = [
  ["/flashcards", "decks"],
  ["/set/", "deck"],
  ["/create-set", "createDeck"],
  ["/edit-set/", "editDeck"],
  ["/practice-tests", "scrolls"],
  ["/exams/create", "createScroll"],
  ["/exams/", "scroll"],
  ["/live/", "liveRoom"],
  ["/join/", "liveRoom"],
  ["/curriculum", "library"],
  ["/inventory", "inventory"],
  ["/folder/", "backpack"],
  ["/schedule", "schedule"],
  ["/shop", "shop"],
  ["/checkout/", "topUp"],
  ["/topup/", "topUp"],
  ["/search", "search"],
  ["/achievements", "achievements"],
  ["/u/", "profile"],
  ["/help", "help"],
  ["/legal/terms", "terms"],
  ["/legal/privacy", "privacy"],
  ["/legal/minors", "minors"],
  ["/login", "login"],
  ["/register", "register"],
  ["/verify-email", "verify"],
  ["/forgot-password", "forgot"],
  ["/welcome", "welcome"],
];

/** Khóa tiêu đề của một đường dẫn; "/" phân biệt khách (Landing) và người đã đăng nhập (Đại sảnh). */
export function titleKeyOf(pathname, signedIn) {
  if (pathname === "/") return signedIn ? "home" : "welcome";
  const match = [...ROUTE_TITLES].sort((a, b) => b[0].length - a[0].length).find(([prefix]) => pathname.startsWith(prefix));
  return match ? match[1] : "";
}

/** "Tên trang · GGQuiz", hoặc chỉ khẩu hiệu khi không có tên trang. */
export function documentTitle(pageName, brand = "GGQuiz", tagline = "") {
  if (pageName) return `${pageName} · ${brand}`;
  return tagline ? `${brand} - ${tagline}` : brand;
}
