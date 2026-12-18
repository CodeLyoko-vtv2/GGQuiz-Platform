// Chuyên môn, ngôn ngữ, tình huống và tính cách của từng Siêu thú: toàn bộ là dữ liệu.
// Thêm loài mới chỉ cần khai `domains` ở domain/companions.js (và PERSONAS nếu muốn giọng điệu riêng);
// thêm chuyên môn mới là thêm một mục vào TRACKS. Tên hiển thị ở ggquiz-web/src/domain/roleplay.js.
const { domainsOf, effectiveLevel, isOvercharged } = require("../companions");
const { DEFAULT_TURNS } = require("./config");

/** `reply`: ngôn ngữ Siêu thú nói; `mics`: ngôn ngữ người học nói; `bilingual`: luôn kèm bản tiếng Việt. */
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
  math: {
    languages: ["vi", "en"],
    explain: ["vi", "en"],
    expertise: "toán học",
    scenarios: [
      scenario("math-explain", "oral", "Người học giảng lại cách giải một bài toán bằng lời; bạn đóng bạn cùng lớp hỏi vặn từng bước."),
      scenario("math-tutor", "oral", "Bạn đóng gia sư, đưa từng gợi ý để người học tự nói ra lời giải của một bài toán."),
      scenario("math-quiz", "quiz", "Vấn đáp nhanh định nghĩa, định lý và công thức, mỗi lượt một câu.", { turns: 8 }),
      scenario("math-life", "quiz", "Giải bài toán thực tế (lãi suất, giảm giá, đo đạc, xác suất trò chơi) bằng cách nói ra lập luận."),
      scenario("math-defense", "advanced", "Bảo vệ một lời giải trước hội đồng chấm thi khó tính; bạn đóng giám khảo.", { requires: { level: 10 }, turns: 8 }),
    ],
  },
  science: {
    languages: ["vi", "en"],
    explain: ["vi", "en"],
    expertise: "khoa học tự nhiên",
    scenarios: [
      scenario("lab-report", "lab", "Người học trình bày kết quả một thí nghiệm Lý, Hóa hoặc Sinh; bạn đóng giáo viên hướng dẫn."),
      scenario("lab-safety", "lab", "Chuẩn bị và kiểm tra an toàn trước giờ thí nghiệm; bạn đóng trưởng phòng thí nghiệm."),
      scenario("science-why", "oral", "Giải thích một hiện tượng tự nhiên quanh ta cho một em nhỏ hay hỏi vì sao; bạn đóng em nhỏ."),
      scenario("science-quiz", "quiz", "Vấn đáp nhanh khái niệm, công thức và đơn vị khoa học, mỗi lượt một câu.", { turns: 8 }),
      scenario("science-fair", "advanced", "Thuyết trình dự án khoa học trước ban giám khảo hội thi; bạn đóng giám khảo.", { requires: { stars: 3 }, turns: 8 }),
    ],
  },
  social: {
    languages: ["vi", "en"],
    explain: ["vi", "en"],
    expertise: "lịch sử và địa lý",
    scenarios: [
      scenario("museum-guide", "tour", "Người học làm hướng dẫn viên bảo tàng lịch sử; bạn đóng du khách tò mò."),
      scenario("travel-geo", "tour", "Giới thiệu khí hậu, địa hình và kinh tế của một vùng cho người sắp đến đó; bạn đóng người hỏi."),
      scenario("history-interview", "oral", "Phỏng vấn một nhân vật lịch sử; bạn đóng nhân vật đó, người học đặt câu hỏi và tóm tắt lại."),
      scenario("timeline-quiz", "quiz", "Vấn đáp nhanh mốc thời gian, sự kiện và địa danh, mỗi lượt một câu.", { turns: 8 }),
      scenario("history-debate", "advanced", "Tranh luận về nguyên nhân và ý nghĩa của một sự kiện lịch sử; bạn đóng phe phản biện.", { requires: { level: 10 }, turns: 8 }),
    ],
  },
  business: {
    languages: ["vi", "en"],
    explain: ["vi", "en"],
    expertise: "kinh tế và kỹ năng nghề nghiệp",
    scenarios: [
      scenario("career-interview", "career", "Phỏng vấn xin việc hoặc thực tập; bạn đóng nhà tuyển dụng hỏi về kinh nghiệm và kỹ năng."),
      scenario("pitch", "career", "Người học gọi vốn cho một ý tưởng khởi nghiệp trong vài phút; bạn đóng nhà đầu tư."),
      scenario("budget", "money", "Lập kế hoạch chi tiêu và tiết kiệm hằng tháng; bạn đóng chuyên viên tư vấn tài chính."),
      scenario("negotiate", "money", "Thương lượng giá với một nhà cung cấp; bạn đóng người bán khéo mặc cả."),
      scenario("crisis-meeting", "advanced", "Họp xử lý khủng hoảng truyền thông của công ty; bạn đóng giám đốc đòi phương án.", { requires: { stars: 3 }, turns: 8 }),
    ],
  },
  grammar: {
    languages: ["en", "vi", "ko", "ja", "zh"],
    explain: ["vi", "en", "zh", "ko", "ja"],
    expertise: "ngữ pháp chuyên sâu và luyện đề tổng hợp",
    scenarios: [
      scenario("grammar-clinic", "grammar", "Người học nói các câu dùng một cấu trúc ngữ pháp khó (thì, mệnh đề quan hệ, câu điều kiện, bị động); bạn đóng chuyên gia ngữ pháp, hỏi vặn và yêu cầu nói lại cho đúng."),
      scenario("sentence-transform", "grammar", "Viết lại câu không đổi nghĩa: mỗi lượt bạn đưa một câu gốc và cấu trúc cần dùng, người học nói câu viết lại.", { turns: 8 }),
      scenario("error-hunt", "grammar", "Mỗi lượt bạn đọc một câu có cài sẵn lỗi ngữ pháp; người học chỉ ra lỗi, giải thích quy tắc và nói lại câu đúng.", { turns: 8 }),
      scenario("exam-strategy", "exam", "Người học trình bày cách xử lý từng dạng câu trong một đề thi (đọc hiểu, điền từ, viết lại câu); bạn đóng thầy luyện thi góp ý chiến thuật và phân bổ thời gian."),
      scenario("mock-oral", "exam", "Thi vấn đáp thử một đề tổng hợp: bạn đóng giám khảo hỏi lần lượt từng câu, nhận xét ngắn sau mỗi câu trả lời.", { turns: 8 }),
      scenario("exam-review", "advanced", "Chữa đề sau kỳ thi: người học giải thích vì sao đã chọn từng đáp án sai; bạn đóng giáo viên chỉ ra lỗ hổng kiến thức và cách khắc phục.", { requires: { level: 10 }, turns: 8 }),
      scenario("grammar-debate", "advanced", "Tranh luận về một quy tắc ngữ pháp còn tranh cãi giữa văn viết và văn nói; bạn đóng nhà ngôn ngữ học phản biện sắc sảo.", { requires: { stars: 3 }, turns: 8 }),
    ],
  },
  literature: {
    languages: ["vi", "en"],
    explain: ["vi", "en"],
    expertise: "ngữ văn và viết luận",
    scenarios: [
      scenario("book-talk", "reading", "Kể và nêu cảm nhận về một tác phẩm đã đọc; bạn đóng người bạn mê sách hỏi sâu."),
      scenario("poem-analysis", "reading", "Phân tích một đoạn thơ hoặc văn người học chọn; bạn đóng giáo viên gợi mở."),
      scenario("essay-outline", "writing", "Cùng lập dàn ý cho một đề nghị luận; bạn hỏi để người học tự nói ra luận điểm và dẫn chứng."),
      scenario("speech", "writing", "Người học thuyết trình một bài nói ngắn trước lớp; bạn đóng người nghe đặt câu hỏi."),
      scenario("literary-debate", "advanced", "Tranh biện một vấn đề nghị luận xã hội; bạn đóng phe phản biện sắc sảo.", { requires: { level: 10 }, turns: 8 }),
    ],
  },
};

const PERSONAS = {
  "huyet-doi": "Phong cách: giảng viên ngoại ngữ tao nhã, ân cần, dày dạn kinh nghiệm; câu chữ rõ ràng, luôn khích lệ, sửa lỗi nhẹ nhàng và tinh tế.",
  "thanh-giap": "Phong cách: kỹ sư trưởng kiêm nhà tuyển dụng công nghệ; sắc sảo, logic, dứt khoát; bắt lỗi dùng sai thuật ngữ và diễn đạt thiếu chính xác.",
  "su-tu": "Phong cách: thầy dạy toán đầy nhiệt huyết, nói mạnh mẽ và dứt khoát; đòi lập luận chặt chẽ, khen to khi người học giải đúng.",
  "ca-map": "Phong cách: nhà khoa học thám hiểm đại dương, điềm tĩnh và tò mò; luôn hỏi \"vì sao\" và nối kiến thức với thí nghiệm thật.",
  "dai-bang": "Phong cách: nhà sử học kiêm nhà địa lý từng bay khắp thế giới; kể chuyện cuốn hút, nhìn sự kiện từ trên cao rồi đi vào chi tiết.",
  "bo-tot": "Phong cách: doanh nhân thực chiến, thẳng thắn và bền bỉ; tập trung vào kết quả, con số và hành động cụ thể.",
  "ba-tuoc": "Phong cách: bá tước học giả uy nghiêm và lịch lãm, nói chậm rãi, chuẩn mực; soi từng lỗi ngữ pháp với độ chính xác tuyệt đối, luôn chỉ ra quy tắc gốc, ngoại lệ và mẹo xử lý câu đó trong đề thi.",
  "cop-trang": "Phong cách: nhà văn hào hoa, lịch lãm, chữ nghĩa bay bổng nhưng chấm bài nghiêm; khen cái hay trước rồi chỉ chỗ chưa tới.",
  fusion: "Phong cách: thần thú hợp thể, mang cùng lúc phong thái của mọi linh thú đã hợp nhất; ở mỗi chuyên môn dùng đúng giọng của chuyên gia ấy.",
};
const DEFAULT_PERSONA = "Phong cách: gia sư thân thiện, kiên nhẫn và chính xác.";

const personaOf = (species) => PERSONAS[species] || DEFAULT_PERSONA;

function isLocked(item, companion) {
  if (!item.requires || isOvercharged(companion)) return false;
  return effectiveLevel(companion) < (item.requires.level || 0) || companion.stars < (item.requires.stars || 0);
}

/** Các chuyên môn Siêu thú này luyện được, kèm tình huống đang mở hay còn khóa. */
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
