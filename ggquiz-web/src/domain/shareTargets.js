/**
 * Bảy nền tảng của hộp Chia sẻ (dữ liệu thuần túy).
 * `href(url, message)`: nền tảng nhận liên kết qua địa chỉ. `open`: nền tảng không nhận, nên web chép sẵn
 * lời nhắn kèm liên kết rồi mở trang đó để người dùng tự dán.
 */
const query = (params) => new URLSearchParams(params).toString();

export const SHARE_PLATFORMS = [
  { id: "zalo", name: "Zalo", open: "https://chat.zalo.me/" },
  {
    id: "facebook",
    name: "Facebook",
    href: (url) => `https://www.facebook.com/sharer/sharer.php?${query({ u: url })}`,
  },
  { id: "messenger", name: "Messenger", open: "https://www.facebook.com/messages/" },
  { id: "instagram", name: "Instagram", open: "https://www.instagram.com/direct/inbox/" },
  {
    id: "threads",
    name: "Threads",
    href: (url, message) => `https://www.threads.net/intent/post?${query({ text: `${message} ${url}` })}`,
  },
  { id: "tiktok", name: "TikTok", open: "https://www.tiktok.com/messages" },
  { id: "x", name: "X", href: (url, message) => `https://x.com/intent/post?${query({ url, text: message })}` },
];
