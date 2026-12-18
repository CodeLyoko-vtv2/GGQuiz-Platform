// Chữ hiển thị của trò chơi (getter để đổi ngôn ngữ giao diện là đổi theo). Tên quái thú là tên riêng nên không dịch.
import { t } from "../../../i18n";

export const GAME_TITLE = "Đấu Trường Bài Ma Thuật";

export const MONSTER_TEXT = {
  mage: {
    name: "Tử Bào Thuật Sư",
    get ability() { return t("Tử Ấn Đại Pháp"); },
    get effect() { return t("Đánh hộ 1 lá đúng và giải mọi lời nguyền đang đè lên bạn."); },
  },
  fairy: {
    name: "Tinh Quang Thuật Nữ",
    get ability() { return t("Ma Pháp Tiếp Sức"); },
    get effect() { return t("Hồi 1000 điểm gốc (thêm 500 nếu Tử Bào Thuật Sư đã ra sân) và tô sáng từ khóa của đề."); },
  },
  black: {
    name: "Hắc Thiết Long",
    get ability() { return t("Xích Viêm Đạn"); },
    get effect() { return t("Thiêu 1 lá trên tay bạn để về nhất nhanh hơn."); },
  },
  seal: {
    name: "Cổ Thần Phong Ấn",
    get ability() { return t("Phá Xiềng Tuyệt Đối"); },
    get effect() { return t("Đủ 5 mảnh phong ấn: chiến thắng ngay lập tức!"); },
  },
  crystal: {
    name: "Bạch Tinh Long",
    get ability() { return t("Lôi Quang Hủy Diệt"); },
    get effect() { return t("Đánh đúng trước hạn phản đòn, nếu không bạn mất 1200 điểm gốc."); },
  },
  titan: {
    name: "Lam Nham Cự Thần",
    get ability() { return t("Cự Quyền Trấn Áp"); },
    get effect() { return t("Xiềng 2 lá trên tay bạn. Đánh đúng lá trên bàn để phá xiềng."); },
  },
  storm: {
    name: "Xích Lôi Thần Long",
    get ability() { return t("Lôi Vân Dồn Ép"); },
    get effect() { return t("Thời gian đọc giảm 30% trong 2 lượt liên tiếp."); },
  },
  sun: {
    name: "Kim Dương Thần Long",
    get ability() { return t("Thử Thách Thái Dương"); },
    get effect() { return t("Đánh đúng 3 lượt liền để hồi 1500 điểm gốc; sai một lượt mất 1500."); },
  },
};

export const DIFFICULTY_TEXT = {
  rookie: {
    get name() { return t("Bài Thủ Tân Binh"); },
    get detail() { return t("Thời gian đọc thoải mái, tô sáng từ khóa"); },
  },
  pro: {
    get name() { return t("Bài Thủ Chuyên Nghiệp"); },
    get detail() { return t("Nhịp độ tiêu chuẩn"); },
  },
  king: {
    get name() { return t("Bài Vương"); },
    get detail() { return t("Máy đánh nhanh, thần thú xuất hiện dồn dập"); },
  },
};

export const LP_TEXT = {
  4000: { get name() { return t("Tiêu chuẩn"); } },
  8000: { get name() { return t("Đấu trường Master"); } },
};

/** Năm mảnh phong ấn theo thứ tự mở. */
export const pieceNames = () => [t("Đầu##seal"), t("Tay Trái"), t("Thân##seal"), t("Tay Phải"), t("Chân##seal")];
