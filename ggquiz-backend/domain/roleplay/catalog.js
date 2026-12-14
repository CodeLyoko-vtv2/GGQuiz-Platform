// Chuyên môn, ngôn ngữ, tình huống và tính cách của từng trợ thủ: toàn bộ là dữ liệu.
// Thêm loài mới chỉ cần khai `domains` ở domain/companions.js (và PERSONAS nếu muốn giọng điệu riêng);
// thêm chuyên môn mới là thêm một mục vào TRACKS. Tên hiển thị ở ggquiz-web/src/domain/roleplay.js.
const { domainsOf, effectiveLevel, isOvercharged } = require("../companions");
const { DEFAULT_TURNS } = require("./config");

/** `reply`: ngôn ngữ trợ thủ nói; `mics`: ngôn ngữ người học nói; `bilingual`: luôn kèm bản tiếng Việt. */
const SPOKEN = {
  en: { id: "en", reply: "en", mics: ["en"] },
  ko: { id: "ko", reply: "ko", mics: ["ko"] },
  ja: { id: "ja", reply: "ja", mics: ["ja"] },
  zh: { id: "zh", reply: "zh", mics: ["zh"] },
  vi: { id: "vi", reply: "vi", mics: ["vi"] },
  "it-en": { id: "it-en", reply: "en", mics: ["en"] },
  "it-vi": { id: "it-vi", reply: "vi", mics: ["vi"] },
  "it-bi": { id: "it-bi", reply: "en", mics: ["en", "vi"], bilingual: true },
};

const scenario = (id, group, brief, extra = {}) => ({ id, group, brief, turns: DEFAULT_TURNS, ...extra });

// Có ở mọi chuyên môn
const COMMON = [
  scenario("deck", "deck", "Dựng một tình huống đời thực tự nhiên xoay quanh các từ trong bộ thẻ của người học.", { needsDeck: true, turns: 8 }),
  scenario("custom", "custom", "Theo tình huống người học tự mô tả.", { needsText: true }),
];

const TRACKS = {
  language: {
    languages: ["en", "ko", "ja", "zh", "vi"],
    explain: ["vi", "en", "zh", "ko", "ja"],
    expertise: "luyện giao tiếp ngoại ngữ",
    scenarios: [
      scenario("meet-friend", "daily", "Làm quen một người bạn mới ở câu lạc bộ; bạn đóng người bạn mới."),
      scenario("directions", "daily", "Người học hỏi đường; bạn đóng người đi đường am hiểu khu vực."),
      scenario("shopping", "daily", "Mua quần áo trong cửa hàng; bạn đóng nhân viên bán hàng."),
      scenario("cafe", "daily", "Gọi đồ uống và trò chuyện thân mật ở quán cà phê; bạn đóng người bạn đi cùng."),
      scenario("airport", "travel", "Làm thủ tục ở sân bay; bạn đóng nhân viên quầy check-in."),
      scenario("hotel", "travel", "Nhận phòng khách sạn và hỏi dịch vụ; bạn đóng lễ tân."),
      scenario("restaurant", "travel", "Gọi món ở nhà hàng; bạn đóng phục vụ."),
      scenario("travel-trouble", "travel", "Xử lý sự cố khi du lịch (thất lạc hành lý, lỡ chuyến); bạn đóng nhân viên hỗ trợ."),
      scenario("job-interview", "work", "Phỏng vấn xin việc cơ bản; bạn đóng nhà tuyển dụng."),
      scenario("presentation", "work", "Người học thuyết trình trước lớp; bạn đóng người nghe đặt câu hỏi."),
      scenario("group-discussion", "work", "Thảo luận nhóm về một đề tài học tập; bạn đóng bạn cùng nhóm."),
      scenario("colleague", "work", "Trao đổi công việc với đồng nghiệp, gồm cả cách diễn đạt khi nhắn tin công việc."),
      scenario("family-chat", "family", "Hỏi thăm và trò chuyện với người thân; bạn đóng người họ hàng."),
      scenario("hobbies", "family", "Nói về sở thích."),
      scenario("weekend", "family", "Lên kế hoạch cuối tuần cùng nhau."),
      scenario("salary", "advanced", "Đàm phán lương và phúc lợi; bạn đóng quản lý nhân sự.", { requires: { level: 10 }, turns: 8 }),
      scenario("debate", "advanced", "Tranh biện một chủ đề xã hội; bạn đóng phe phản biện.", { requires: { stars: 3 }, turns: 8 }),
    ],
  },
  it: {
    languages: ["it-en", "it-vi", "it-bi"],
    explain: ["vi", "en"],
    expertise: "công nghệ thông tin",
    scenarios: [
      scenario("intern-interview", "interview", "Phỏng vấn vị trí Intern / Fresher: kiến thức nền tảng và cách giải quyết vấn đề; bạn đóng nhà tuyển dụng."),
      scenario("junior-interview", "interview", "Phỏng vấn Junior Developer: kiến thức chuyên môn và xử lý tình huống; bạn đóng trưởng nhóm kỹ thuật."),
      scenario("project-interview", "interview", "Hỏi sâu về dự án cá nhân của người học: thiết kế, lựa chọn công nghệ, khó khăn đã gặp."),
      scenario("standup", "agile", "Daily stand-up: người học báo cáo hôm qua, hôm nay, vướng mắc; bạn đóng Scrum Master."),
      scenario("sprint-review", "agile", "Trình bày kết quả sprint và nhận phản hồi; bạn đóng Product Owner."),
      scenario("bug-hunt", "debug", "Có lỗi trên môi trường thật; cùng người học tìm nguyên nhân gốc."),
      scenario("performance", "debug", "Hệ thống chạy chậm; người học đề xuất cách đo và tối ưu."),
      scenario("demo", "client", "Demo sản phẩm cho khách hàng không biết kỹ thuật; bạn đóng khách hàng."),
      scenario("consult", "client", "Tư vấn giải pháp cho khách hàng không biết kỹ thuật; bạn đóng khách hàng còn băn khoăn."),
      scenario("term-quiz", "terms", "Vấn đáp nhanh thuật ngữ công nghệ thông tin, mỗi lượt một thuật ngữ.", { turns: 8 }),
      scenario("system-design", "advanced", "Phỏng vấn thiết kế hệ thống: yêu cầu, kiến trúc, đánh đổi.", { requires: { level: 10 }, turns: 8 }),
      scenario("incident", "advanced", "Chỉ huy xử lý sự cố nghiêm trọng đang diễn ra và thông báo cho các bên.", { requires: { stars: 3 }, turns: 8 }),
    ],
  },
};

const PERSONAS = {
  "huyet-doi": "Phong cách: giảng viên ngoại ngữ tao nhã, ân cần, dày dạn kinh nghiệm; câu chữ rõ ràng, luôn khích lệ, sửa lỗi nhẹ nhàng và tinh tế.",
  "thanh-giap": "Phong cách: kỹ sư trưởng kiêm nhà tuyển dụng công nghệ; sắc sảo, logic, dứt khoát; bắt lỗi dùng sai thuật ngữ và diễn đạt thiếu chính xác.",
  fusion: "Phong cách: thần thú hợp thể, vừa tinh tế như giảng viên ngoại ngữ vừa sắc bén như kỹ sư trưởng.",
};
const DEFAULT_PERSONA = "Phong cách: gia sư thân thiện, kiên nhẫn và chính xác.";

const personaOf = (species) => PERSONAS[species] || DEFAULT_PERSONA;

function isLocked(item, companion) {
  if (!item.requires || isOvercharged(companion)) return false;
  return effectiveLevel(companion) < (item.requires.level || 0) || companion.stars < (item.requires.stars || 0);
}

/** Các chuyên môn trợ thủ này luyện được, kèm tình huống đang mở hay còn khóa. */
function tracksFor(companion) {
  return domainsOf(companion)
    .filter((id) => TRACKS[id])
    .map((id) => {
      const track = TRACKS[id];
      return {
        id,
        languages: track.languages.map((code) => SPOKEN[code]),
        explain: track.explain,
        scenarios: [...track.scenarios, ...COMMON].map(({ brief: _brief, ...item }) => ({
          ...item,
          locked: isLocked(item, companion),
        })),
      };
    });
}

const findScenario = (trackId, scenarioId) =>
  [...(TRACKS[trackId]?.scenarios || []), ...COMMON].find((item) => item.id === scenarioId) || null;

module.exports = { SPOKEN, TRACKS, personaOf, tracksFor, findScenario, isLocked };
