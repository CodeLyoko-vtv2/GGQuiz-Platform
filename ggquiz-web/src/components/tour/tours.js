/**
 * Nội dung các bộ hướng dẫn. Mỗi bộ là một hàm để t() chạy lúc vẽ (đổi ngôn ngữ là đổi theo).
 *   target: bộ chọn của phần tử cần làm nổi; mảng = lấy cái đầu tiên đang hiện (phòng khi danh sách trống)
 *   expand: phần con tràn ra ngoài phần tử (lá bài xòe, cuộn mở) cũng được khoanh vào
 *   menu: mục nằm trên thanh điều hướng, điện thoại phải mở ngăn kéo
 */
import { FEATURES } from "../../domain/features";
import { t } from "../../i18n";

const DECK = ['[data-tour="deck-first"]', '[data-tour="deck-list"]'];
const SCROLL = ['[data-tour="scroll-first"]', '[data-tour="scroll-list"]'];
const SHELF = ['[data-tour="shelf-first"]', '[data-tour="shelf-list"]'];
const PACK = ['[data-tour="backpack-first"]', '[data-tour="backpack-list"]'];

const item = (name, description) => ({ name, description });

export const TOURS = {
  global: () => [
    {
      target: '[data-tour="search"]',
      title: t("Thanh tìm kiếm"),
      text: t("Gõ tên bộ thẻ, bí kíp hay sách rồi nhấn Enter để tìm trong toàn bộ kho của GGQuiz."),
    },
    {
      target: '[data-tour="nav-knowledge"]',
      menu: true,
      placement: "right",
      title: t("Kho tàng tri thức"),
      text: t("Bốn cánh cổng dẫn tới học liệu của bạn:"),
      items: [
        item(FEATURES.decks.label, t("Bộ thẻ từ vựng")),
        item(FEATURES.scrolls.label, t("Đề thi và bài luyện tập")),
        item(FEATURES.library.label, t("Kho sách")),
        item(FEATURES.inventory.label, t("Lộ trình học tập")),
      ],
    },
    {
      target: '[data-tour="nav-tools"]',
      menu: true,
      placement: "right",
      title: t("Bảo bối & Tiện ích"),
      text: t("Ba bảo bối luôn ở sát bên:"),
      items: [
        item(FEATURES.assistant.label, t("Ấp trứng, Nâng cấp, Tăng sao, Hợp thể 5 Siêu thú. Siêu thú trò chuyện bằng bong bóng Manga ở góc màn hình và ngủ mơ khi hết năng lượng.")),
        item(FEATURES.translator.label, t("Dịch nhanh văn bản, hình ảnh, tài liệu và trang web.")),
        item(FEATURES.schedule.label, t("Lịch học và nhắc việc")),
      ],
    },
    {
      target: '[data-tour="nav-create"]',
      menu: true,
      placement: "right",
      title: t("Chế tạo nhanh"),
      text: t("Tạo bộ thẻ, bí kíp hoặc hành trang mới từ bất cứ trang nào. Cả ba đều có thể tự soạn hoặc nhờ Siêu thú hộ mệnh tạo tự động."),
    },
    {
      target: '[data-tour="appearance"]',
      title: t("Âm thanh, Sáng / Tối và Phong cách"),
      text: t("Ba nút nhanh: loa bật tắt hiệu ứng, giọng Siêu thú và nhạc nền; mặt trời / mặt trăng đổi Sáng / Tối; bảng màu chuyển lần lượt qua từng phong cách. Nút la bàn mở sách Hướng dẫn sử dụng."),
    },
  ],

  decks: () => [
    {
      target: DECK,
      expand: ".gg-deck__back",
      title: t("Xòe bộ bài"),
      text: t("Mỗi bộ thẻ là một xấp bài. Rê chuột để xòe quạt, bấm để mở rồi xòe từng lá: thuật ngữ cùng các định nghĩa."),
    },
    {
      target: '[data-tour="deck-create"]',
      title: t("Tạo bộ thẻ"),
      text: t("Tự nhập hoặc dán hàng loạt từ vựng kèm ảnh, hay nhờ Siêu thú hộ mệnh soạn từ chủ đề và tài liệu."),
    },
    {
      target: DECK,
      title: t("Luyện 4 trò chơi"),
      text: t("Mở một bộ thẻ rồi kéo xuống khu trò chơi:"),
      items: [
        item("Chiến Cơ Huyền Thoại", t("Kỹ năng nói")),
        item("Javalorant", t("Kỹ năng nghe")),
        item("Phong Thần Kiếm", t("Kỹ năng viết")),
        item("Đấu Trường Bài Ma Thuật", t("Kỹ năng đọc")),
      ],
    },
  ],

  scrolls: () => [
    {
      target: SCROLL,
      expand: ".gg-qscroll",
      title: t("Mở cuộn bí kíp"),
      text: t("Cuộn khép chỉ hiện tên. Rê chuột (hoặc chọn bằng bàn phím) để cuộn mở ra, bấm vào để xem chi tiết và thi thử."),
    },
    {
      target: '[data-tour="scroll-create"]',
      title: t("Tạo bí kíp"),
      text: t("Tự soạn câu hỏi, hoặc nhờ Siêu thú hộ mệnh ra đề từ chủ đề và tài liệu."),
    },
    {
      target: '[data-tour="scroll-join"]',
      title: t("Vào phòng thi"),
      text: t("Nhập mã phòng giám thị đưa để thi thật. Mỗi tài khoản chỉ ở một phòng chưa kết thúc; phòng thi chặn sao chép và khóa bài khi mở thanh bên AI. Muốn tổ chức thi, mở một bí kíp của bạn rồi bấm Tổ chức thi."),
    },
  ],

  library: () => [
    {
      target: SHELF,
      title: t("Mở tủ sách"),
      text: t("Mỗi tủ trong Hầm ngục cổ ngữ là một kệ sách. Rê chuột để sách nghiêng ra, bấm để bước vào bên trong."),
    },
    {
      target: SHELF,
      title: t("Đọc sách 3D"),
      text: t("Trong kệ, chọn một cuốn rồi mở đọc: trang sách lật như thật. Đến trang có lời giải, bấm Xem lời giải mục này để làm bài tương tác."),
    },
  ],

  inventory: () => [
    {
      target: '[data-tour="backpack-create"]',
      title: t("Tạo hành trang"),
      text: t("Mỗi hành trang là một chiếc balo gom học liệu cho một mục tiêu. Tự tạo, hoặc chọn Tạo tự động bằng Siêu thú để có sẵn lộ trình từ dễ đến khó."),
    },
    {
      target: PACK,
      title: t("Trang bị học liệu"),
      text: t("Mở balo rồi bấm Trang bị để cho vào bộ thẻ, trò chơi, bí kíp hay sách. Mỗi món là một chặng."),
    },
    {
      target: PACK,
      title: t("Chinh phục bản đồ lộ trình"),
      text: t("Các chặng mở khóa lần lượt và tự hoàn thành khi có kết quả thật: học hết 100% bộ thẻ, thắng trò chơi, đạt từ 8.0 điểm bí kíp hoặc đọc tới trang đích. Xong chặng cuối là tới kho báu."),
    },
  ],
};
