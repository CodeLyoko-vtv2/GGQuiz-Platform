// Siêu thú hộ mệnh: loài, giá nâng cấp, dung lượng năng lượng trò chuyện và lời dặn cho AI. Hàm thuần túy.
// Hợp thể 5 vị trí (Gattai) ở domain/gattai.js, năng lượng hồi theo thời gian ở domain/companionEnergy.js.
// Web có bản hiển thị tương ứng ở ggquiz-web/src/domain/companions.js.

const { GATTAI_PRICE, GATTAI_SLOTS, RESONANCE, gattaiName, gattaiStats, isGattai } = require("./gattai");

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
  math: {
    title: "Toán học",
    prompt:
      "Toán học (đại số, hình học, giải tích, xác suất thống kê, toán ôn thi): giải từng bước có lập luận, chỉ ra lỗi sai thường gặp, mẹo làm nhanh và bài luyện tương tự",
  },
  science: {
    title: "Khoa học Tự nhiên",
    prompt:
      "Khoa học Tự nhiên (Vật lý, Hóa học, Sinh học): giải thích bản chất hiện tượng, công thức và đơn vị, thí nghiệm, bài tập định lượng và liên hệ thực tế",
  },
  social: {
    title: "Lịch sử & Địa lý",
    prompt:
      "Lịch sử và Địa lý (sự kiện, nhân vật, nguyên nhân và ý nghĩa; bản đồ, khí hậu, dân cư, kinh tế vùng): kể theo dòng thời gian, so sánh, lập bảng hệ thống để ôn thi",
  },
  business: {
    title: "Kinh tế & Kỹ năng nghề nghiệp",
    prompt:
      "Kinh tế và kỹ năng nghề nghiệp (kinh tế học, tài chính cá nhân, khởi nghiệp, marketing, CV, phỏng vấn, kỹ năng mềm): giải thích bằng ví dụ thực tế, đưa khung hành động cụ thể",
  },
  grammar: {
    title: "Ngữ pháp chuyên sâu & Luyện đề",
    prompt:
      "Ngữ pháp chuyên sâu và luyện đề tổng hợp (cấu trúc câu, thì, mệnh đề, câu điều kiện, bị động, câu tường thuật, viết lại câu, tìm và sửa lỗi; chiến thuật làm từng dạng câu trong đề thi trắc nghiệm và tự luận): giải thích tận gốc quy tắc và ngoại lệ, phân tích vì sao đáp án đúng và từng phương án nhiễu sai, ra đề luyện tổng hợp có đáp án và lời giải",
  },
  literature: {
    title: "Ngữ văn & Viết luận",
    prompt:
      "Ngữ văn và viết luận (đọc hiểu, phân tích tác phẩm, nghị luận xã hội và văn học, dàn ý, diễn đạt, thuyết trình): gợi mở ý, chữa câu và đoạn văn, chấm theo tiêu chí",
  },
};

// `egg`: trứng thấp nhất nở ra được loài này (common < rare < legendary). Thứ tự = thứ tự trong cửa hàng.
const SPECIES = {
  "huyet-doi": { name: "Huyết Dơi Hầu Cận", price: 1800, domains: ["language"], egg: "common" },
  "thanh-giap": { name: "Thánh Giáp Trùng", price: 1800, domains: ["it"], egg: "common" },
  "ca-map": { name: "Cá Mập Biển Sâu", price: 1800, domains: ["science"], egg: "common" },
  "bo-tot": { name: "Bò Tót Dũng Mãnh", price: 1800, domains: ["business"], egg: "common" },
  "dai-bang": { name: "Đại Bàng Kiêu Hãnh", price: 2400, domains: ["social"], egg: "rare" },
  "su-tu": { name: "Sư Tử Cuồng Nộ", price: 2400, domains: ["math"], egg: "rare" },
  "cop-trang": { name: "Hào Hoa Cọp Trắng", price: 3200, domains: ["literature"], egg: "legendary" },
  "ba-tuoc": { name: "Huyết Dơi Bá Tước", price: 3600, domains: ["grammar"], egg: "legendary" },
};
const EGG_RANK = { common: 0, rare: 1, legendary: 2 };

/** Các loài một quả trứng hạng `tier` có thể nở ra: trứng hiếm nở được cả loài thường, không ngược lại. */
const hatchPool = (tier) =>
  Object.keys(SPECIES).filter((id) => (EGG_RANK[SPECIES[id].egg] ?? 0) <= (EGG_RANK[tier] ?? 0));
// Tên của dạng hợp thể cũ (trước Gattai 5 vị trí); dạng Gattai ghép tên từ các thành phần
const FUSION_NAME = "Huyết Giáp Thần Thú";
const STARTER_SPECIES = "huyet-doi";

const MAX_LEVEL = 60;
const MAX_STARS = 10;
const FUSION = { price: GATTAI_PRICE, parts: GATTAI_SLOTS.length };
const OVERCHARGE = {
  day: { hours: 24, price: 500 },
  week: { hours: 168, price: 2500 },
};

/** Giá lên từ cấp `level` sang cấp kế tiếp. */
const levelUpCost = (level) => 30 + level * 8;
/** Giá lên từ `stars` sao sang bậc kế tiếp. */
const starUpCost = (stars) => 250 * stars;

/** Dung lượng năng lượng trò chuyện theo sao (tên cũ "dailyLimit" giữ cho các nơi đang gọi). */
const dailyLimitOfStars = (stars) => 30 + 10 * (stars - 1);
const dailyLimit = (companion) => dailyLimitOfStars(companion.stars) + companion.bonusDaily;
/** Hệ số hồi năng lượng: dạng Gattai cộng hưởng hồi nhanh hơn. */
const energyFactor = (companion) => (isGattai(companion) ? RESONANCE.regen : 1);

const isOvercharged = (companion, now = new Date()) =>
  Boolean(companion.overchargeExpiresAt && new Date(companion.overchargeExpiresAt) > now);

const speciesOf = (companion) =>
  companion.species === "fusion" ? companion.fusedFrom : [companion.species];

const domainsOf = (companion) => [
  ...new Set(speciesOf(companion).flatMap((id) => SPECIES[id]?.domains || [])),
];

function companionName(companion) {
  if (isGattai(companion)) return gattaiName(companion.fusedFrom.map((id) => SPECIES[id]?.name || id));
  return companion.species === "fusion" ? FUSION_NAME : SPECIES[companion.species]?.name || "Siêu thú";
}

/** Chỉ số dạng Gattai từ 5 thành phần (cấp, sao cao nhất; dung lượng cộng dồn và cộng hưởng). */
const fusionStats = (parts) => gattaiStats(parts, { dailyLimit, limitOfStars: dailyLimitOfStars });

const LEVEL_TIERS = [
  { from: 1, depth: "Nhập môn: giải thích thật đơn giản, ngắn, một ví dụ; tránh thuật ngữ khó." },
  { from: 10, depth: "Cơ bản: giải thích rõ từng bước, có ví dụ và lỗi người mới hay mắc." },
  { from: 20, depth: "Trung cấp: thêm quy tắc, ngoại lệ, so sánh các cách dùng và bài luyện ngắn." },
  { from: 30, depth: "Nâng cao: phân tích bản chất, trường hợp biên, phương án thay thế và đánh đổi." },
  { from: 45, depth: "Chuyên sâu: trả lời như giảng viên đại học, có cơ sở lý thuyết, thực hành tốt trong nghề." },
  { from: 60, depth: "Chuyên gia: mức sâu nhất, chính xác và toàn diện, chủ động chỉ ra rủi ro và hướng đào sâu tiếp." },
];

// "Huyết Dơi Hầu Cận: Sư phạm Ngoại ngữ; Thánh Giáp Trùng: Công nghệ Thông tin; ..."
const SPECIALISTS = Object.values(SPECIES)
  .map((info) => `${info.name}: ${info.domains.map((id) => DOMAINS[id].title).join(", ")}`)
  .join("; ");

const effectiveLevel = (companion, now) => (isOvercharged(companion, now) ? MAX_LEVEL : companion.level);

const depthOfLevel = (level) => [...LEVEL_TIERS].reverse().find((tier) => level >= tier.from).depth;

/** Đoạn mở đầu lời dặn cho AI theo Siêu thú đang làm chủ chiến. */
function personaPrompt(companion, now = new Date()) {
  const level = effectiveLevel(companion, now);
  const domains = domainsOf(companion).map((id) => DOMAINS[id].prompt);
  return [
    `Bạn là "${companionName(companion)}", Siêu thú hộ mệnh đồng hành học tập của GGQuiz.`,
    isGattai(companion)
      ? "Bạn là chiến thần hợp thể của 5 Siêu thú: kết hợp trọn vẹn chuyên môn và cá tính của cả 5, trả lời tự tin và giàu năng lượng."
      : "",
    `Lĩnh vực chuyên môn của bạn: ${domains.join("; và ")}.`,
    `Cấp chuyên môn hiện tại: ${level}/${MAX_LEVEL}. ${depthOfLevel(level)}`,
    `Câu hỏi ngoài lĩnh vực chuyên môn vẫn giúp ở mức tổng quát; nếu nó thuộc hẳn chuyên môn của Siêu thú khác (${SPECIALISTS}) thì nói thêm một câu gợi ý đổi chủ chiến.`,
  ]
    .filter(Boolean)
    .join("\n");
}

module.exports = {
  DOMAINS,
  SPECIES,
  hatchPool,
  STARTER_SPECIES,
  FUSION_NAME,
  MAX_LEVEL,
  MAX_STARS,
  FUSION,
  OVERCHARGE,
  levelUpCost,
  starUpCost,
  dailyLimit,
  dailyLimitOfStars,
  energyFactor,
  isOvercharged,
  speciesOf,
  domainsOf,
  companionName,
  fusionStats,
  effectiveLevel,
  personaPrompt,
};
