// Phần hiển thị và hằng số của luyện hội thoại. Danh mục, khóa và giới hạn do máy chủ quyết định
// (ggquiz-backend/domain/roleplay); thêm tình huống ở đó thì thêm tên ở đây.
import { msg } from "../i18n";

export const SPEECH_RATES = [0.75, 1, 1.2];
/** Người học đang gặp khó thì trợ thủ tự nói chậm lại (khi họ chưa tự chọn tốc độ). */
export const SLOW_RATE = 0.75;
/** Bấm micro mà không nói gì từng này lần liền thì gợi ý chuyển sang bàn phím. */
export const NO_SPEECH_LIMIT = 2;
export const AI_TIMEOUT_MS = 90000;

export const STORAGE = { setup: "gg_rp_setup", voice: "gg_rp_voice" };

// Lỗi micro không thể thử lại ngay: chuyển luôn sang bàn phím
export const MIC_BLOCKING_ERRORS = new Set([
  "unsupported",
  "not-allowed",
  "service-not-allowed",
  "audio-capture",
  "network",
  "language-not-supported",
  "start-failed",
]);

export const LANGUAGE_NAMES = {
  en: msg("Tiếng Anh"),
  ko: msg("Tiếng Hàn"),
  ja: msg("Tiếng Nhật"),
  zh: msg("Tiếng Trung"),
  vi: msg("Tiếng Việt"),
  "it-en": msg("Tiếng Anh chuyên ngành CNTT"),
  "it-vi": msg("Tiếng Việt chuyên ngành CNTT"),
  "it-bi": msg("Song ngữ Anh - Việt"),
};

export const LEVEL_NAMES = {
  basic: msg("Cơ bản"),
  intermediate: msg("Trung cấp"),
  advanced: msg("Nâng cao"),
};

export const GROUP_NAMES = {
  daily: msg("Giao tiếp hằng ngày"),
  travel: msg("Du lịch"),
  work: msg("Công việc & học tập"),
  family: msg("Gia đình & đời sống"),
  interview: msg("Phỏng vấn công nghệ"),
  agile: msg("Agile / Stand-up"),
  debug: msg("Gỡ lỗi & sự cố"),
  client: msg("Demo & tư vấn khách hàng"),
  terms: msg("Thuật ngữ"),
  advanced: msg("Thử thách nâng cao"),
  deck: msg("Theo bộ thẻ"),
  custom: msg("Tự chọn"),
};

export const SCENARIO_NAMES = {
  "meet-friend": msg("Kết bạn mới"),
  directions: msg("Hỏi đường"),
  shopping: msg("Đi mua sắm"),
  cafe: msg("Trò chuyện ở quán cà phê"),
  airport: msg("Làm thủ tục sân bay"),
  hotel: msg("Nhận phòng khách sạn"),
  restaurant: msg("Gọi món ở nhà hàng"),
  "travel-trouble": msg("Xử lý sự cố du lịch"),
  "job-interview": msg("Phỏng vấn xin việc"),
  presentation: msg("Thuyết trình trước lớp"),
  "group-discussion": msg("Thảo luận nhóm"),
  colleague: msg("Trao đổi với đồng nghiệp"),
  "family-chat": msg("Trò chuyện với người thân"),
  hobbies: msg("Kể về sở thích"),
  weekend: msg("Kế hoạch cuối tuần"),
  salary: msg("Đàm phán lương"),
  debate: msg("Tranh biện"),
  "intern-interview": msg("Phỏng vấn Intern / Fresher"),
  "junior-interview": msg("Phỏng vấn Junior"),
  "project-interview": msg("Nói về dự án cá nhân"),
  standup: msg("Daily stand-up"),
  "sprint-review": msg("Báo cáo cuối sprint"),
  "bug-hunt": msg("Truy nguyên nhân gốc của lỗi"),
  performance: msg("Tối ưu hiệu năng"),
  demo: msg("Demo sản phẩm cho khách"),
  consult: msg("Tư vấn giải pháp"),
  "term-quiz": msg("Vấn đáp thuật ngữ công nghệ"),
  "system-design": msg("Thiết kế hệ thống"),
  incident: msg("Chỉ huy xử lý sự cố"),
  deck: msg("Luyện theo bộ thẻ"),
  custom: msg("Tự nhập tình huống"),
};

/** Số từ trong bộ thẻ người học đã nói ra, để khuyến khích dùng hết. */
export function usedTerms(terms, turns) {
  const said = turns
    .filter((turn) => turn.role === "user")
    .map((turn) => turn.text.toLowerCase())
    .join("\n");
  return terms.filter((term) => said.includes(term.toLowerCase())).length;
}
