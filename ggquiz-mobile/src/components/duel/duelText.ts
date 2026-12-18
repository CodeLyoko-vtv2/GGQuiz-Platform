// Chữ của Đấu Trường Bài Ma Thuật bản mobile. Tên quái thú là tên riêng (không dịch) và giống web
// (ggquiz-web/src/components/games/magicDuel/labels.js); tên chiêu và hiệu ứng dùng chung từ điển dịch của web.
import { t } from "../../i18n";

export type MonsterId = "mage" | "fairy" | "black" | "crystal" | "titan" | "storm" | "sun";

export const MONSTER_NAME: Record<MonsterId, string> = {
  mage: "Tử Bào Thuật Sư",
  fairy: "Tinh Quang Thuật Nữ",
  black: "Hắc Thiết Long",
  crystal: "Bạch Tinh Long",
  titan: "Lam Nham Cự Thần",
  storm: "Xích Lôi Thần Long",
  sun: "Kim Dương Thần Long",
};

export function monsterInfo(id: MonsterId): { name: string; ability: string; effect: string } {
  switch (id) {
    case "mage": return { name: MONSTER_NAME.mage, ability: t("Tử Ấn Đại Pháp"), effect: t("Đánh hộ 1 lá đúng và giải mọi lời nguyền đang đè lên bạn.") };
    case "fairy": return { name: MONSTER_NAME.fairy, ability: t("Ma Pháp Tiếp Sức"), effect: t("Hồi 1000 điểm gốc (thêm 500 nếu Tử Bào Thuật Sư đã ra sân) và tô sáng từ khóa của đề.") };
    case "black": return { name: MONSTER_NAME.black, ability: t("Xích Viêm Đạn"), effect: t("Thiêu 1 lá trên tay bạn để về nhất nhanh hơn.") };
    case "crystal": return { name: MONSTER_NAME.crystal, ability: t("Lôi Quang Hủy Diệt"), effect: t("Đánh đúng trước hạn phản đòn, nếu không bạn mất 1200 điểm gốc.") };
    case "titan": return { name: MONSTER_NAME.titan, ability: t("Cự Quyền Trấn Áp"), effect: t("Xiềng 2 lá trên tay bạn. Đánh đúng lá trên bàn để phá xiềng.") };
    case "storm": return { name: MONSTER_NAME.storm, ability: t("Lôi Vân Dồn Ép"), effect: t("Thời gian đọc giảm 30% trong 2 lượt liên tiếp.") };
    case "sun": return { name: MONSTER_NAME.sun, ability: t("Thử Thách Thái Dương"), effect: t("Đánh đúng 3 lượt liền để hồi 1500 điểm gốc; sai một lượt mất 1500.") };
  }
}

export const difficultyInfo = (id: "rookie" | "pro" | "king") =>
  ({
    rookie: { name: t("Bài Thủ Tân Binh"), detail: t("Thời gian đọc thoải mái, tô sáng từ khóa") },
    pro: { name: t("Bài Thủ Chuyên Nghiệp"), detail: t("Nhịp độ tiêu chuẩn") },
    king: { name: t("Bài Vương"), detail: t("Máy đánh nhanh, thần thú xuất hiện dồn dập") },
  })[id];

export const lpName = (lp: number) => (lp === 8000 ? t("Đấu trường Master") : t("Tiêu chuẩn"));
