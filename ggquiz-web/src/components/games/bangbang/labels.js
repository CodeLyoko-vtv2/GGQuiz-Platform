// Chữ hiển thị của trò chơi (getter để đổi ngôn ngữ giao diện là đổi theo).
import { findVoiceLanguage } from "../../ai/voiceLanguages";
import { definitionName, languageName } from "../../../domain/cardLanguages";
import { fieldIndex } from "../../../domain/bangbang/vocabulary";
import { t } from "../../../i18n";

export const TANK_TEXT = {
  pegasus: {
    get basic() { return t("Đạn năng lượng trắng xanh tốc độ cao"); },
    get ultimate() { return t("Sao Chổi Pegasus"); },
    get detail() { return t("Quả cầu năng lượng bay dọc làn, đẩy văng kẻ địch về phía sau."); },
  },
  ironman: {
    get basic() { return t("Loạt đạn vật lý dồn dập"); },
    get ultimate() { return t("Đạn Đạo Oanh Tạc"); },
    get detail() { return t("Khóa một vùng tròn rồi thả mưa tên lửa, làm chậm cả vùng."); },
  },
  panda: {
    get basic() { return t("Đạn trúc xanh, viên thứ 3 là bánh bao khổng lồ"); },
    get ultimate() { return t("Thần Long Đại Hiệp"); },
    get detail() { return t("Nhảy vào giữa đội hình địch, trúc xoay quanh gây sát thương và làm chậm."); },
  },
  gundam: {
    get basic() { return t("Đạn laser sắc bén"); },
    get ultimate() { return t("Đại Bác Lazer"); },
    get detail() { return t("Tụ năng lượng rồi bắn luồng laser xuyên suốt chiến trường."); },
  },
};

export const ITEM_TEXT = {
  repair: {
    get name() { return t("Khiên năng lượng"); },
    get detail() { return t("Hồi 25% tường và phản đòn kẻ chạm vạch trong 8 giây"); },
  },
  rage: {
    get name() { return t("Lõi nộ"); },
    get detail() { return t("Đầy thanh nộ cho cả đội hình"); },
  },
  emp: {
    get name() { return t("Bom băng EMP"); },
    get detail() { return t("Đóng băng toàn bộ quân địch 4 giây"); },
  },
  firepower: {
    get name() { return t("Hỏa lực x2"); },
    get detail() { return t("Gấp đôi số đạn và sát thương trong 8 giây"); },
  },
};

export const DIFFICULTY_TEXT = {
  rookie: {
    get name() { return t("Tập sự"); },
    get detail() { return t("5 đợt, quái đi chậm"); },
  },
  commander: {
    get name() { return t("Chỉ huy"); },
    get detail() { return t("10 đợt, nhịp tiêu chuẩn"); },
  },
  nightmare: {
    get name() { return t("Ác mộng"); },
    get detail() { return t("10 đợt đông quái, Boss mạnh"); },
  },
};

export const MODE_TEXT = {
  one: {
    get name() { return t("1:1 — một ngôn ngữ"); },
    get detail() { return t("Nói đúng nội dung đã chọn"); },
  },
  any: {
    get name() { return t("1:N — bất kỳ ngôn ngữ"); },
    get detail() { return t("Nói định nghĩa bằng ngôn ngữ nào cũng được"); },
  },
  sequence: {
    get name() { return t("1:N — liên hoàn"); },
    get detail() { return t("Nói lần lượt từng ngôn ngữ để tung nhiều đòn"); },
  },
};

/** "Thuật ngữ (Tiếng Anh)", "Định nghĩa 2 (Tiếng Hàn)". */
export function fieldLabel(key, sourceLanguage, targets) {
  const index = fieldIndex(key);
  const code = index < 0 ? sourceLanguage : targets[index];
  const base =
    index < 0 ? t("Thuật ngữ") : targets.length > 1 ? t("Định nghĩa {value}", { value: index + 1 }) : t("Định nghĩa");
  return code ? `${base} (${languageName(code)})` : base;
}

/** Nhãn ngắn của một đáp án: tên ngôn ngữ, không có thì tên cột. */
export const answerName = (answer, targets) => {
  const index = fieldIndex(answer.field);
  if (answer.lang) return findVoiceLanguage(answer.lang).name;
  return index < 0 ? t("Thuật ngữ") : definitionName("", index, targets.length);
};
