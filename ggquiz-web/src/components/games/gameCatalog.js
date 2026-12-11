import { LayoutGrid, Mic, Radar, Rocket } from "lucide-react";

/** `shields: null` = trò tính giờ, không có lá chắn. `speech`: trò cần giọng đọc/nhận giọng. */
export const GAMES = [
  {
    id: "type-invaders",
    name: "Type Invaders",
    subtitle: "Hạm đội từ vựng",
    skill: "Kỹ năng viết",
    color: "#8e97fd",
    icon: Rocket,
    shields: 3,
    tagline: "Gõ thuật ngữ để bắn hạ tàu địch.",
    rules: [
      "Mỗi tàu địch mang một định nghĩa. Gõ thuật ngữ tương ứng để bắn hạ.",
      "Gõ đúng chữ đầu là pháo khóa mục tiêu; gõ trọn vẹn (đủ dấu) là tàu nổ.",
      "Tàu chạm phòng tuyến làm mất 1 lá chắn. 5 từ liên tiếp không sai kích hoạt Xung điện từ.",
    ],
    controls: "Gõ trên bàn phím (Telex, VNI, Hangul, Kana, Pinyin đều được) · ESC: thoát",
  },
  {
    id: "cyber-match",
    name: "Cyber Match",
    subtitle: "Giải mã ma trận",
    skill: "Kỹ năng đọc",
    color: "#34f5a0",
    icon: LayoutGrid,
    shields: null,
    tagline: "Ghép nhanh thuật ngữ với định nghĩa.",
    rules: [
      "Bấm lần lượt một ô thuật ngữ và một ô định nghĩa khớp nhau.",
      "Ghép đúng liên tiếp được nhân điểm; ghép sai thì chuỗi quay về x1.",
      "Xong bảng này tự nạp bảng tiếp theo cho tới khi hết thẻ hoặc hết giờ.",
    ],
    controls: "Chuột hoặc chạm (Tab + Enter cũng được) · ESC: thoát",
  },
  {
    id: "sonar-defense",
    name: "Sonar Defense",
    subtitle: "Bắt sóng âm thanh",
    skill: "Kỹ năng nghe",
    color: "#38bdf8",
    icon: Radar,
    shields: 3,
    tagline: "Nghe phát âm rồi bắn đúng nghĩa.",
    rules: [
      "Radar đọc một thuật ngữ nhưng không hiện chữ.",
      "Chọn viên nang có định nghĩa khớp trước khi nó vượt vạch radar.",
      "Chọn sai hoặc để lọt mất 1 lá chắn.",
    ],
    controls: "Phím 1–4: chọn làn · Space: nghe lại · ESC: thoát",
  },
  {
    id: "voice-breaker",
    name: "Voice Breaker",
    subtitle: "Phá khiên giọng nói",
    skill: "Kỹ năng nói",
    color: "#f472b6",
    icon: Mic,
    shields: 3,
    tagline: "Đọc to thuật ngữ để phá khiên.",
    rules: [
      "Cổng khiên mang một định nghĩa tiến về lõi năng lượng của bạn.",
      "Đọc to thuật ngữ tương ứng; phát âm đúng thì khiên vỡ.",
      "Bí từ thì bấm Gợi ý. Đang ở nơi ồn ào thì bấm Bỏ qua (không mất lá chắn).",
    ],
    controls: "Nghe liên tục hoặc giữ Space để nói · ESC: thoát",
  },
];

export const findGame = (id) => GAMES.find((game) => game.id === id);
