// Trợ thủ linh thú: loài, giá nâng cấp, hạn mức hỏi AI và lời dặn cho AI. Hàm thuần túy.
// Web có bản hiển thị tương ứng ở ggquiz-web/src/domain/companions.js.

const DOMAINS = {
  language: {
    title: "Sư phạm Ngoại ngữ",
    prompt:
      "Sư phạm Ngoại ngữ (Tiếng Việt, Tiếng Anh, Tiếng Hàn, Tiếng Nhật, Tiếng Trung): giải thích ngữ pháp, từ vựng, phát âm, dịch thuật, ra bài tập và chữa bài như một giáo viên ngoại ngữ",
  },
  it: {
    title: "Công nghệ Thông tin",
    prompt:
      "Công nghệ Thông tin (lập trình, cấu trúc dữ liệu và giải thuật, cơ sở dữ liệu, mạng máy tính, an toàn thông tin, AI và thiết kế hệ thống): giải thích, viết và sửa mã, phân tích độ phức tạp, góp ý thiết kế",
  },
};

const SPECIES = {
  "huyet-doi": { name: "Huyết Dơi Hầu Cận", price: 1800, domains: ["language"] },
  "thanh-giap": { name: "Thánh Giáp Trùng", price: 1800, domains: ["it"] },
};
const FUSION_NAME = "Huyết Giáp Thần Thú";
const STARTER_SPECIES = "huyet-doi";

const MAX_LEVEL = 60;
const MAX_STARS = 10;
const FUSION = { price: 1600, min: 2, max: 5 };
const OVERCHARGE = {
  day: { hours: 24, price: 500 },
  week: { hours: 168, price: 2500 },
};

/** Giá lên từ cấp `level` sang cấp kế tiếp. */
const levelUpCost = (level) => 30 + level * 8;
/** Giá lên từ `stars` sao sang bậc kế tiếp. */
const starUpCost = (stars) => 250 * stars;

const dailyLimitOfStars = (stars) => 20 + 10 * (stars - 1);
const dailyLimit = (companion) => dailyLimitOfStars(companion.stars) + companion.bonusDaily;
const weeklyLimit = (companion) => dailyLimit(companion) * 5;

const isOvercharged = (companion, now = new Date()) =>
  Boolean(companion.overchargeExpiresAt && new Date(companion.overchargeExpiresAt) > now);

const speciesOf = (companion) =>
  companion.species === "fusion" ? companion.fusedFrom : [companion.species];

const domainsOf = (companion) => [
  ...new Set(speciesOf(companion).flatMap((id) => SPECIES[id]?.domains || [])),
];

const companionName = (companion) =>
  companion.species === "fusion" ? FUSION_NAME : SPECIES[companion.species]?.name || "Trợ thủ";

/** Chỉ số của trợ thủ hợp thể từ các thành phần: cấp và sao cao nhất, hạn mức cộng dồn. */
function fusionStats(parts) {
  const stars = Math.max(...parts.map((item) => item.stars));
  const total = parts.reduce((sum, item) => sum + dailyLimit(item), 0);
  return {
    level: Math.max(...parts.map((item) => item.level)),
    stars,
    bonusDaily: total - dailyLimitOfStars(stars),
    fusedFrom: [...new Set(parts.flatMap(speciesOf))],
  };
}

const LEVEL_TIERS = [
  { from: 1, depth: "Nhập môn: giải thích thật đơn giản, ngắn, một ví dụ; tránh thuật ngữ khó." },
  { from: 10, depth: "Cơ bản: giải thích rõ từng bước, có ví dụ và lỗi người mới hay mắc." },
  { from: 20, depth: "Trung cấp: thêm quy tắc, ngoại lệ, so sánh các cách dùng và bài luyện ngắn." },
  { from: 30, depth: "Nâng cao: phân tích bản chất, trường hợp biên, phương án thay thế và đánh đổi." },
  { from: 45, depth: "Chuyên sâu: trả lời như giảng viên đại học, có cơ sở lý thuyết, thực hành tốt trong nghề." },
  { from: 60, depth: "Chuyên gia: mức sâu nhất, chính xác và toàn diện, chủ động chỉ ra rủi ro và hướng đào sâu tiếp." },
];

const effectiveLevel = (companion, now) => (isOvercharged(companion, now) ? MAX_LEVEL : companion.level);

const depthOfLevel = (level) => [...LEVEL_TIERS].reverse().find((tier) => level >= tier.from).depth;

/** Đoạn mở đầu lời dặn cho AI theo trợ thủ đang làm chủ chiến. */
function personaPrompt(companion, now = new Date()) {
  const level = effectiveLevel(companion, now);
  const domains = domainsOf(companion).map((id) => DOMAINS[id].prompt);
  return [
    `Bạn là "${companionName(companion)}", trợ thủ linh thú học tập của GGQuiz.`,
    `Lĩnh vực chuyên môn của bạn: ${domains.join("; và ")}.`,
    `Cấp chuyên môn hiện tại: ${level}/${MAX_LEVEL}. ${depthOfLevel(level)}`,
    "Câu hỏi ngoài lĩnh vực chuyên môn vẫn giúp ở mức tổng quát; nếu nó thuộc hẳn chuyên môn của trợ thủ khác (Huyết Dơi Hầu Cận: ngoại ngữ; Thánh Giáp Trùng: công nghệ thông tin) thì nói thêm một câu gợi ý đổi chủ chiến.",
  ].join("\n");
}

module.exports = {
  SPECIES,
  STARTER_SPECIES,
  FUSION_NAME,
  MAX_LEVEL,
  MAX_STARS,
  FUSION,
  OVERCHARGE,
  levelUpCost,
  starUpCost,
  dailyLimit,
  weeklyLimit,
  isOvercharged,
  speciesOf,
  domainsOf,
  companionName,
  fusionStats,
  effectiveLevel,
  personaPrompt,
};
