// Chữ hiển thị của trò chơi (getter để đổi ngôn ngữ giao diện là đổi theo).
import { fieldLabel } from "../bangbang/labels";
import { ANY } from "../../../domain/windBlade/vocabulary";
import { t } from "../../../i18n";

export const GAME_TITLE = "Phong Thần Kiếm";

/** Tên tướng là tên riêng nên không dịch. */
export const HERO_NAME = "Kẻ Bất Dung Thứ";
export const BOSS_NAMES = { blade: "Kẻ Lưu Đầy", shade: "Kẻ Về Từ Cõi Chết" };

/** Ba tướng ở màn thiết lập; `art` là tên tệp trong public/games/thumbs. */
export const ROSTER = [
  {
    art: "wind-hero",
    name: HERO_NAME,
    get role() { return t("Tướng của bạn · Kiếm khách hệ Phong"); },
    get moves() { return [t("Phong Nhận"), ...Object.values(SKILL_TEXT).map((skill) => skill.name)].join(" · "); },
  },
  {
    art: "wind-exile",
    name: BOSS_NAMES.blade,
    get role() { return t("Tướng địch · Nữ chiến binh kiếm gãy"); },
    get moves() { return t("Lướt ba nhịp, chấn khí làm choáng, ba luồng kiếm sóng."); },
  },
  {
    art: "wind-revenant",
    name: BOSS_NAMES.shade,
    get role() { return t("Tướng địch · Song kiếm linh hồn"); },
    get moves() { return t("Khí chữ thập, quét hồn hình quạt, đoạn tuyến xuyên sân."); },
  },
];

export const SKILL_TEXT = {
  wall: {
    letter: "W",
    key: "F1",
    get name() { return t("Màn Gió"); },
    get detail() { return t("Dựng tường gió chặn đạn phép và kiếm khí."); },
  },
  dash: {
    letter: "E",
    key: "F2",
    get name() { return t("Lướt Gió"); },
    get detail() { return t("Lướt nhanh né vùng cảnh báo; hồi ngay sau mỗi 2 từ đúng."); },
  },
  ult: {
    letter: "R",
    key: "F3",
    get name() { return t("Lục Phong Trảm"); },
    get detail() { return t("Gọi Cự Thạch hất tung địch rồi chém 6 nhát."); },
  },
};

export const ITEM_TEXT = {
  chain: {
    get name() { return t("Dao Sấm Xích"); },
    get detail() { return t("Mỗi từ gõ đúng phóng sét lan sang 2 kẻ địch gần đó."); },
  },
  lifesteal: {
    get name() { return t("Kiếm Sinh Lực"); },
    get detail() { return t("Hồi 15 máu mỗi khi gõ đúng hạ một kẻ địch."); },
  },
  boots: {
    get name() { return t("Giày Phong Hành"); },
    get detail() { return t("Chạy nhanh hơn 30%, Lướt Gió và Màn Gió hồi nhanh hơn."); },
  },
};

export const DIFFICULTY_TEXT = {
  iron: {
    get name() { return t("Sắt Đoàn"); },
    get detail() { return t("Địch đi chậm, nhiều thời gian né chiêu"); },
  },
  diamond: {
    get name() { return t("Kim Cương"); },
    get detail() { return t("Nhịp độ chuẩn, địch bắn đón đầu"); },
  },
  challenger: {
    get name() { return t("Thách Đấu"); },
    get detail() { return t("Tứ bề thọ địch dồn dập, tướng ra liên tục"); },
  },
};

export const ASSIST_TEXT = {
  caseSensitive: {
    get name() { return t("Phân biệt chữ hoa/thường"); },
  },
  noAccents: {
    get name() { return t("Cho phép gõ tiếng Việt không dấu"); },
  },
  speak: {
    get name() { return t("Tự động phát âm từ khi khóa mục tiêu"); },
  },
  showWord: {
    get name() { return t("Hiện sẵn mặt chữ cần gõ (làm quen)"); },
  },
};

export const answerLabel = (key, sourceLanguage, targets) =>
  key === ANY ? t("Bất kỳ định nghĩa nào") : fieldLabel(key, sourceLanguage, targets);
