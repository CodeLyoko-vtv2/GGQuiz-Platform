/** Tách một trường của thẻ thành phần đọc được, từ loại và phiên âm (hàm thuần túy). */
import { splitPartOfSpeech } from "../cardHand";

// "/skuːl/": hai dấu gạch ôm sát nội dung và đứng riêng, nên "color/colour" hay "a / b / c" không dính
const SLASHED = /(^|\s)(\/(?!\s)[^/]*[^/\s]\/)(?=\s|$|[,;.])/u;
// Ngoặc vuông chỉ coi là phiên âm khi có ký hiệu IPA: "[n]" hay "[giải thích]" giữ nguyên
const BRACKETED = /\[[^\]]*[ˈˌːəɪʊɛɔæŋʃʒθðʌɑɒɜ][^\]]*\]/u;

/** "school (n) /skuːl/" -> { text: "school", partOfSpeech: "n", phonetic: "/skuːl/" } */
export function parseField(value) {
  const source = String(value ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
  const slashed = source.match(SLASHED);
  const phonetic = slashed?.[2] || source.match(BRACKETED)?.[0] || "";
  const rest = phonetic ? source.replace(phonetic, " ").replace(/\s+/g, " ").trim() : source;
  // Trường chỉ ghi phiên âm thì giữ nguyên làm nội dung
  if (!rest) return { text: source, partOfSpeech: "", phonetic: "" };
  return { ...splitPartOfSpeech(rest), phonetic };
}
