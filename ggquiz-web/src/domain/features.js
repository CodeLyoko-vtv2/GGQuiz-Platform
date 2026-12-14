/**
 * Tên gọi và đường dẫn của các chức năng: nguồn duy nhất cho thanh điều hướng, tiêu đề trang và
 * các liên kết trỏ tới chúng. Đổi tên một chức năng thì đổi ở đây (và trong từ điển i18n).
 */
import { t } from "../i18n";

export const FEATURES = {
  home: { path: "/", get label() { return t("Đại sảnh huyền thoại"); } },
  decks: { path: "/flashcards", get label() { return t("Thẻ bài ma thuật"); } },
  scrolls: { path: "/practice-tests", get label() { return t("Bí kíp luyện rồng"); } },
  library: { path: "/curriculum", get label() { return t("Thư viện Hogwarts"); } },
  inventory: { path: "/inventory", get label() { return t("Hành trang thám hiểm"); } },
  assistant: { get label() { return t("Trợ thủ linh thú"); } },
  translator: { get label() { return t("Bánh mì chuyển ngữ"); } },
  schedule: { path: "/schedule", get label() { return t("Đồng hồ thời không"); } },
  createDeck: { path: "/create-set", get label() { return t("Tạo bộ thẻ"); } },
  createScroll: { path: "/exams/create", get label() { return t("Tạo bí kíp"); } },
  createBackpack: { get label() { return t("Tạo hành trang"); } },
};
