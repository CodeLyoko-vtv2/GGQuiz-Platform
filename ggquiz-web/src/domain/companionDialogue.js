// Bộ não lời thoại của Siêu thú hộ mệnh: chọn sắc thái bong bóng Manga theo ngữ cảnh, lịch nhắc nhở chủ động,
// lời chào và các giấc mơ khi ngủ. Thuần, không import gì: câu chữ trả về là khóa tiếng Việt (dịch bằng t() lúc
// hiển thị) kèm tham số. Kiểm thử: test/companionPresence.test.js.

// Đánh dấu câu cần dịch cho npm run i18n:check (giống msg() của src/i18n, nhưng không import để chạy được trong Node)
const msg = (text) => text;

/* ---------- Sắc thái bong bóng ---------- */

const TECH_WORDS =
  /(?:\d+\s?%|thống kê|chỉ số|dữ liệu|phân tích|thuật toán|độ phức tạp|tỉ lệ|tỷ lệ|biểu đồ|xp\b|ggcoin|\bcode\b|hàm\b|mảng\b|quét|o\(n)/iu;
const WHISPER_WORDS = /(?:mẹo nhỏ|bí mật|nói nhỏ|thì thầm|psst|gợi ý nhỏ|mách nhỏ|đừng nói ai)/iu;
const SPOOKY_WORDS = /(?:bóng đêm|ma quái|hồn ma|đứt chuỗi|mất chuỗi|nguy hiểm|cẩn thận|cảnh báo|sắp hết hạn|quá hạn|máu|ma cà rồng)/iu;
const THINK_WORDS = /(?:hmm|hừm|để mình nghĩ|thử nghĩ|suy nghĩ|tại sao|vì sao|liệu|có lẽ|giả sử)/iu;

/**
 * Sắc thái bong bóng cho một câu trả lời của AI: phấn khích (nhiều "!", chữ in hoa) thì gai nhọn,
 * số liệu / kỹ thuật thì CÔNG NGHỆ, mách nhỏ thì THÌ THẦM, cảnh báo thì MA QUÁI, câu hỏi gợi mở thì SUY NGẪM.
 */
export function kindForText(text) {
  const value = String(text || "");
  const bangs = (value.match(/!/g) || []).length;
  const letters = value.replace(/[^\p{L}]/gu, "");
  const upper = letters.replace(/[^\p{Lu}]/gu, "").length;
  const shouting = letters.length >= 6 && upper / letters.length > 0.6;
  if (shouting || bangs >= 4) return "blast";
  if (bangs >= 2) return "roar";
  if (WHISPER_WORDS.test(value)) return "whisper";
  if (SPOOKY_WORDS.test(value)) return "spooky";
  if (TECH_WORDS.test(value) || /```|`[^`]+`/.test(value)) return "tech";
  if (THINK_WORDS.test(value) || /\?\s*$/.test(value.trim())) return "think";
  if (bangs === 1) return "shout";
  return "basic";
}

/** Sắc thái cho sự kiện trong ứng dụng. */
export function kindForEvent(event) {
  switch (event?.type) {
    case "reward":
      return event.rankUp ? "blast" : event.xp >= 50 || event.resonance ? "roar" : "shout";
    case "streak":
      return event.days >= 7 ? "blast" : "roar";
    case "stage":
      return "roar";
    case "warning":
      return "spooky";
    case "stats":
      return "tech";
    case "hint":
      return "whisper";
    case "thinking":
      return "think";
    case "dream":
      return "dream";
    default:
      return "basic";
  }
}

/** Câu ngắn hiện trong bong bóng: bỏ markdown, cắt ở hết câu gần `max`. Trả về { text, more }. */
export function bubbleText(text, max = 240) {
  const plain = String(text || "")
    .replace(/```[\s\S]*?```/g, "[…]")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`~>]/g, "")
    .replace(/^\s*[-+]\s+/gm, "• ")
    .replace(/\n{2,}/g, "\n")
    .trim();
  if (plain.length <= max) return { text: plain, more: false };
  const cut = plain.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "), cut.lastIndexOf("\n"));
  return { text: `${(end > max * 0.5 ? cut.slice(0, end + 1) : cut).trim()}…`, more: true };
}

/* ---------- Lời chào ---------- */

export function greetingFor(hour) {
  if (hour >= 5 && hour < 11) return { key: msg("Chào buổi sáng! Hôm nay mình cùng học gì nào?"), kind: "basic" };
  if (hour >= 11 && hour < 14) return { key: msg("Trưa rồi! Ôn nhanh vài thẻ trước giờ nghỉ nhé?"), kind: "basic" };
  if (hour >= 14 && hour < 18) return { key: msg("Buổi chiều năng lượng! Sẵn sàng chinh phục chặng mới chưa?"), kind: "shout" };
  if (hour >= 18 && hour < 23) return { key: msg("Tối nay học một chút rồi nghỉ sớm nhé, mình ở đây cùng bạn."), kind: "basic" };
  return { key: msg("Khuya rồi đó... Ôn nhẹ vài thẻ thôi rồi đi ngủ nha."), kind: "spooky" };
}

/* ---------- Nhắc nhở chủ động ---------- */

/** Mỗi nhắc nhở không lặp lại trong khoảng này (ms). */
export const REMINDER_COOLDOWN = {
  checkIn: 3 * 3600000,
  streak: 2 * 3600000,
  chest: 6 * 3600000,
  egg: 4 * 3600000,
  planner: 2 * 3600000,
  backpack: 8 * 3600000,
};

/**
 * Nhắc nhở nên nói lúc này (ưu tiên từ trên xuống), hoặc null.
 * `state`: { checkedInToday, streak, hour, chests, eggsReady, eggsToCare, dueToday: [{ title }], backpack: { name, id, left } }
 * `shown`: { [key]: thời điểm nhắc gần nhất (ms) }.
 * Trả về { key, kind, text, params, action: { type, target } }.
 */
export function pickReminder(state, shown = {}, now = Date.now()) {
  const ready = (key) => !shown[key] || now - shown[key] >= REMINDER_COOLDOWN[key];
  const evening = (state.hour ?? 12) >= 19;

  if (!state.checkedInToday && state.streak > 0 && evening && ready("streak")) {
    return {
      key: "streak",
      kind: "spooky",
      text: msg("Bóng đêm đang buông... chuỗi {days} ngày của bạn sắp đứt! Điểm danh ngay kẻo mất nhé!"),
      params: { days: state.streak },
      action: { type: "path", target: "/schedule" },
    };
  }
  if (!state.checkedInToday && ready("checkIn")) {
    return {
      key: "checkIn",
      kind: "shout",
      text: msg("Hôm nay bạn chưa điểm danh! Ghé Đồng hồ thời không nhận GGCoin đi!"),
      params: {},
      action: { type: "path", target: "/schedule" },
    };
  }
  if (state.eggsReady > 0 && ready("egg")) {
    return {
      key: "egg",
      kind: "roar",
      text: msg("Có {count} quả trứng đã sẵn sàng nở! Mau vào Ấp Trứng xem ai chui ra nào!"),
      params: { count: state.eggsReady },
      action: { type: "hatch" },
    };
  }
  if (state.eggsToCare > 0 && ready("egg")) {
    return {
      key: "egg",
      kind: "whisper",
      text: msg("Psst... {count} quả trứng đang chờ được chăm hôm nay. Bỏ hai ngày liền là trứng hỏng đó."),
      params: { count: state.eggsToCare },
      action: { type: "hatch" },
    };
  }
  if (state.chests > 0 && ready("chest")) {
    return {
      key: "chest",
      kind: "shout",
      text: msg("Bạn còn {count} rương thưởng chưa mở! Mở ra xem có gì nào!"),
      params: { count: state.chests },
      action: { type: "path", target: "/schedule" },
    };
  }
  if (state.dueToday?.length && ready("planner")) {
    return {
      key: "planner",
      kind: "basic",
      text: msg("Hôm nay có lịch ôn \"{title}\" trên Đồng hồ thời không. Mình cùng ôn nhé?"),
      params: { title: state.dueToday[0].title },
      action: { type: "path", target: state.dueToday[0].href || "/schedule" },
    };
  }
  if (state.backpack && state.backpack.left > 0 && ready("backpack")) {
    return {
      key: "backpack",
      kind: "basic",
      text: msg("Hành trang \"{name}\" còn {left} chặng dang dở. Tiếp tục cuộc thám hiểm thôi!"),
      params: { name: state.backpack.name, left: state.backpack.left },
      action: { type: "path", target: `/folder/${state.backpack.id}` },
    };
  }
  return null;
}

/* ---------- Giấc mơ khi ngủ (hết năng lượng) ---------- */

export const DREAMS = [
  { kind: "dream", text: msg("Zzz... mình mơ thấy một bộ thẻ biết bay... nó cứ lật mãi không dừng...") },
  { kind: "dream", text: msg("Khò... \"present perfect\"... là món quà hoàn hảo... mình gói nó lại rồi...") },
  { kind: "dream", text: msg("Zzz... con rồng ở Bí kíp luyện rồng hỏi mình câu số 7... mình chọn C... đúng rồi!...") },
  { kind: "think", text: msg("Hmm... trong mơ mình đếm cừu bằng tiếng Nhật: ichi, ni, san... rồi quên mất số bốn...") },
  { kind: "dream", text: msg("Zzz... Hầm ngục cổ ngữ có một cuốn sách thì thầm ngữ pháp vào tai mình...") },
  { kind: "dream", text: msg("Khò khò... mình đổi GGCoin lấy một cái bánh mì chuyển ngữ khổng lồ... ngon quá...") },
  { kind: "think", text: msg("Mơ thấy mình hợp thể với cả 5 Siêu thú... nhưng ai làm cái đầu nhỉ...") },
  { kind: "dream", text: msg("Zzz... phương trình bậc hai đang nhảy múa... delta lớn hơn không... nhảy tiếp đi...") },
  { kind: "dream", text: msg("Ưm... balo hành trang nặng quá... toàn là từ vựng... mai mình mang tiếp...") },
  { kind: "think", text: msg("Nếu một cái cây đổ trong rừng mà không ai nghe... thì nó đổ bằng thì quá khứ đơn nhỉ...") },
  { kind: "dream", text: msg("Zzz... điểm danh... điểm danh... ngày thứ một trăm... rương huyền thoại...") },
  { kind: "dream", text: msg("Khò... mình đang bơi trong biển GGCoin... ơ khoan, đó là cát vàng...") },
];

/** Giấc mơ thứ `index` (xoay vòng, không lặp ngay lại giấc vừa kể). */
export const dreamAt = (index) => DREAMS[((index % DREAMS.length) + DREAMS.length) % DREAMS.length];

/** Mỗi giấc mơ cách nhau (ms) khi Siêu thú đang ngủ. */
export const DREAM_EVERY_MS = 45000;
