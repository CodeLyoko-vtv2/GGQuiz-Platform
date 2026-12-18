// Chữ hiển thị của "Javalorant" (getter để đổi ngôn ngữ giao diện là đổi theo).
import { fieldLabel } from "../bangbang/labels";
import { ANY } from "../../../domain/valorantListen/vocabulary";
import { t } from "../../../i18n";

/** Phím của từng kỹ năng: phím chức năng, hoặc Alt + chữ. F2 dành cho Múa bài. */
export const SKILL_KEYS = {
  sonar: { fn: "F1", letter: "Q" },
  flash: { fn: "F3", letter: "E" },
  shield: { fn: "F4", letter: "C" },
  storm: { fn: "F6", letter: "X" },
};

export const SKILL_TEXT = {
  sonar: {
    get name() { return t("Sóng âm định vị"); },
    get detail() { return t("Làm sáng địch, gợi ý chữ cái đầu và đọc lại chậm"); },
  },
  flash: {
    get name() { return t("Lựu đạn choáng"); },
    get detail() { return t("Địch choáng 4 giây, đồng hồ đứng lại"); },
  },
  shield: {
    get name() { return t("Lá chắn chiến thuật"); },
    get detail() { return t("Hồi 25 giáp và chặn đòn kế tiếp"); },
  },
  storm: {
    get name() { return t("Bão thẻ bài"); },
    get detail() { return t("Hạ ngay 2 kẻ địch và thu thẻ của chúng"); },
  },
};

export const DIFFICULTY_TEXT = {
  rookie: {
    get name() { return t("Tân binh"); },
    get detail() { return t("Từng địch một, nhiều giờ gõ, nghe lại thoải mái"); },
  },
  agent: {
    get name() { return t("Đặc vụ"); },
    get detail() { return t("2 địch cùng lúc, nghe lại 3 lần"); },
  },
  radiant: {
    get name() { return t("Tỏa sáng##độ khó"); },
    get detail() { return t("3 địch áp sát nhanh, nghe lại 1 lần, điểm cao"); },
  },
};

export const RATE_TEXT = {
  0.8: { get name() { return t("0.8x Chậm"); } },
  1: { get name() { return t("1.0x Chuẩn"); } },
  1.2: { get name() { return t("1.2x Nhanh"); } },
};

export const answerLabel = (key, sourceLanguage, targets) =>
  key === ANY ? t("Bất kỳ định nghĩa nào") : fieldLabel(key, sourceLanguage, targets);
