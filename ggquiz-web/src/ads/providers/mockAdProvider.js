// Nhà cung cấp mô phỏng. Một nhà cung cấp thật (Google AdSense, IMA SDK) chỉ cần cùng hình dạng này:
//   { id, load(placement, { personalized }) → Promise<ad | null>, Creative({ ad }) }
// `personalized` là lựa chọn đồng ý cookie (ads/adConsent.js); bản mô phỏng không cá nhân hóa gì.
// rồi đăng ký trong providers/index.js; các trang học không phải sửa.
import { msg } from "../../i18n";
import MockCreative from "./MockCreative";

const ADS = [
  {
    id: "duel",
    tone: "duel",
    emblem: "🃏",
    title: msg("Đấu Trường Bài Ma Thuật đang chờ bạn"),
    body: msg("Đọc đề, ra bài, hạ đối thủ: ôn từ vựng như đang chơi một ván bài."),
  },
  {
    id: "companion",
    tone: "companion",
    emblem: "🦇",
    title: msg("Rủ trợ thủ linh thú cùng luyện nói"),
    body: msg("Nhập vai hội thoại bằng giọng nói và được sửa câu ngay sau mỗi buổi."),
  },
  {
    id: "planner",
    tone: "planner",
    emblem: "⏳",
    title: msg("Giữ chuỗi ngày học với Đồng hồ thời không"),
    body: msg("Điểm danh mỗi ngày để nhận GGCoin và mở rương thưởng."),
  },
];

let next = 0;

export const mockAdProvider = {
  id: "mock",
  async load() {
    const ad = ADS[next % ADS.length];
    next += 1;
    return ad;
  },
  Creative: MockCreative,
};
