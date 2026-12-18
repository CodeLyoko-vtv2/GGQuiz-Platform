// Phần hiển thị của Siêu thú hộ mệnh. Giá và giới hạn phải khớp backend (domain/companions.js).
// Tên Siêu thú là tên riêng, không dịch.
import { msg } from "../i18n";
import { GATTAI_PRICE, GATTAI_SLOTS, gattaiName } from "./gattai.js";

// `art`: "bat" là dơi cơ khí (BatMascot), "mecha" là linh thú cơ giáp vẽ từ dữ liệu (components/companion/mecha).
// `egg`: trứng thấp nhất nở ra được loài này (khớp backend). Thứ tự = thứ tự trong cửa hàng.
export const SPECIES = {
  "huyet-doi": { name: "Huyết Dơi Hầu Cận", art: "bat", egg: "common" },
  "thanh-giap": { name: "Thánh Giáp Trùng", art: "mecha", egg: "common" },
  "ca-map": { name: "Cá Mập Biển Sâu", art: "mecha", egg: "common" },
  "bo-tot": { name: "Bò Tót Dũng Mãnh", art: "mecha", egg: "common" },
  "dai-bang": { name: "Đại Bàng Kiêu Hãnh", art: "mecha", egg: "rare" },
  "su-tu": { name: "Sư Tử Cuồng Nộ", art: "mecha", egg: "rare" },
  "cop-trang": { name: "Hào Hoa Cọp Trắng", art: "mecha", egg: "legendary" },
  "ba-tuoc": { name: "Huyết Dơi Bá Tước", art: "mecha", egg: "legendary" },
};
// Tên dạng hợp thể cũ (trước Gattai 5 vị trí); dạng Gattai ghép tên từ 5 thành phần (domain/gattai.js)
export const FUSION_NAME = "Huyết Giáp Thần Thú";

export const DOMAINS = {
  language: {
    title: msg("Sư phạm Ngoại ngữ"),
    detail: msg("Tiếng Việt, Anh, Hàn, Nhật, Trung: ngữ pháp, từ vựng, phát âm, dịch thuật, ra đề và chữa bài."),
  },
  it: {
    title: msg("Công nghệ Thông tin"),
    detail: msg("Lập trình, giải thuật, cơ sở dữ liệu, mạng, an toàn thông tin, AI và thiết kế hệ thống."),
  },
  math: {
    title: msg("Toán học"),
    detail: msg("Đại số, hình học, giải tích, xác suất thống kê: giải từng bước, mẹo làm nhanh và luyện đề."),
  },
  science: {
    title: msg("Khoa học Tự nhiên"),
    detail: msg("Vật lý, Hóa học, Sinh học: bản chất hiện tượng, công thức, thí nghiệm và bài tập."),
  },
  social: {
    title: msg("Lịch sử & Địa lý"),
    detail: msg("Sự kiện, nhân vật, bản đồ, khí hậu, dân cư và kinh tế vùng; ôn thi theo dòng thời gian."),
  },
  business: {
    title: msg("Kinh tế & Kỹ năng nghề nghiệp"),
    detail: msg("Kinh tế học, tài chính cá nhân, khởi nghiệp, CV, phỏng vấn và kỹ năng mềm."),
  },
  grammar: {
    title: msg("Ngữ pháp chuyên sâu & Luyện đề"),
    detail: msg("Cấu trúc câu, thì, mệnh đề, viết lại câu, tìm lỗi sai; phân tích từng đáp án và chiến thuật luyện đề tổng hợp."),
  },
  literature: {
    title: msg("Ngữ văn & Viết luận"),
    detail: msg("Phân tích tác phẩm, nghị luận xã hội và văn học, dàn ý, chữa bài viết và thuyết trình."),
  },
};

/** Câu giới thiệu ngắn trong cửa hàng: các chuyên môn của loài. */
export const domainTitles = (domains = []) => domains.map((id) => DOMAINS[id]?.title).filter(Boolean);

import { MAX_LEVEL } from "./companionLook.js";

export { MAX_LEVEL };
export const MAX_STARS = 10;
export const FUSION = { price: GATTAI_PRICE, parts: GATTAI_SLOTS.length };
export const OVERCHARGE = [
  { id: "day", price: 500, label: msg("Gói 24 giờ") },
  { id: "week", price: 2500, label: msg("Gói 7 ngày") },
];

const levelUpCost = (level) => 30 + level * 8;

/** Giá tăng `times` cấp liên tiếp từ cấp `level` (dừng ở cấp tối đa). */
export function levelsCost(level, times) {
  let total = 0;
  for (let at = level; at < Math.min(MAX_LEVEL, level + times); at += 1) total += levelUpCost(at);
  return total;
}

/** Dạng hợp thể Gattai 5 vị trí (khác hợp thể cũ, máy chủ gửi `gattai: "legacy"`). */
export const isGattai = (companion) => companion?.species === "fusion" && Boolean(companion.gattai) && companion.gattai !== "legacy";

export function companionName(companion) {
  if (isGattai(companion)) return gattaiName((companion.fusedFrom || []).map((id) => SPECIES[id]?.name || id));
  return companion?.species === "fusion" ? FUSION_NAME : SPECIES[companion?.species]?.name || SPECIES["huyet-doi"].name;
}

/** Hình đại diện cho CompanionArt: "bat", "gattai" (Siêu Robot 5 vị trí), "beast" (hợp thể cũ) hoặc mã loài cơ giáp. */
export const companionArt = (companion) => {
  if (isGattai(companion)) return "gattai";
  if (companion?.species === "fusion") return "beast";
  const info = SPECIES[companion?.species];
  return info?.art === "mecha" ? companion.species : "bat";
};


// Dáng vẻ (cỡ theo cấp, màu theo sao, Cường hóa) ở domain/companionLook.js, tệp thuần để kiểm thử bằng Node
export { isCharged, lookOf, starTier } from "./companionLook.js";
