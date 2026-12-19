import { useState } from "react";
import { Button, Collapse, Drawer, Tooltip, Typography } from "antd";
import { QuestionCircleOutlined } from "@ant-design/icons";
import { useLocation } from "react-router-dom";

// Mỗi mục: đường dẫn trang (để mở sẵn đúng mục của trang đang xem), tiêu đề, các ý chính
const SECTIONS = [
  {
    key: "/",
    title: "Tổng quan",
    points: [
      "Năm con số tổng: người dùng, bộ thẻ, bí kíp, hành trang và sách.",
      "Biểu đồ \"Lượt thi thử & thi thật\" 14 ngày gần nhất, nhóm theo ngày của múi giờ trình duyệt bạn đang dùng.",
      "Năm bảng Top: người dùng tích cực nhất (buổi học 30 ngày), bộ thẻ phổ biến, bí kíp được thi nhiều, hành trang được chinh phục và sách được đọc nhiều nhất.",
    ],
  },
  {
    key: "/curriculum",
    title: "Hầm ngục cổ ngữ & Sách",
    points: [
      "Tab Kệ sách: tạo, đổi tên, ẩn / hiện và sắp xếp kệ. Kệ còn sách thì không xóa được; ẩn kệ là ẩn cả sách của nó với người học.",
      "Tab Sách: mỗi sách phải thuộc một kệ (\"Chọn kệ sách\"). Loại sách, khối lớp và môn học là ô gợi ý nhưng vẫn gõ tên khác được; khối lớp tự đặt tối đa 40 ký tự.",
      "Tải PDF (tối đa 80 MB): số trang được đọc tự động. Ảnh bìa chỉ dùng trong danh sách, có thể dán (Ctrl+V) hoặc kéo thả vào hộp thoại.",
      "Trình soạn sách: Unit → tiểu mục → bài tập. Số trang là trang của tệp PDF, không phải số in trên sách. Tiểu mục có \"trang đến\" để phủ nhiều trang.",
      "Nhập nhanh bài tập bằng văn bản hoặc JSON; xem trước lỗi trước khi lưu.",
    ],
  },
  {
    key: "/users",
    title: "Người dùng",
    points: [
      "Tìm theo tên hiển thị, @username hoặc email; lọc theo vai trò và trạng thái (Hoạt động, Chờ xác minh, Đã khóa).",
      "\"Chờ xác minh\": đã đăng ký nhưng chưa nhập mã hay bấm liên kết trong thư, nên chưa đăng nhập được. \"Xác minh thủ công\" chỉ dùng khi chắc chắn người đó là chủ email; \"Xóa\" bỏ hẳn đăng ký để email và username dùng lại được.",
      "Đổi vai trò (Quản trị viên / Người dùng), khóa hoặc mở khóa tài khoản. Không thể tự hạ quyền hay tự khóa, và luôn phải còn một Quản trị viên hoạt động.",
      "\"Tặng GGCoin\" gửi GGCoin, Chìa khóa (mở trò chơi) hoặc rương kèm lý do người nhận sẽ thấy; mọi lần tặng đều vào Nhật ký hoạt động.",
    ],
  },
  {
    key: "/admins",
    title: "Quản trị viên",
    points: [
      "\"Thêm Quản trị viên\" tạo tài khoản mới với mật khẩu tạm (ít nhất 8 ký tự, có chữ và số). Gửi mật khẩu qua kênh riêng và nhắc người nhận đổi ngay.",
      "Email đã có tài khoản Người dùng thì cấp quyền ở trang Người dùng thay vì tạo mới.",
      "Khóa / mở khóa quyền truy cập hoặc thu hồi quyền (tài khoản trở thành Người dùng thường).",
    ],
  },
  {
    key: "/top-ups",
    title: "Nạp GGCoin",
    points: [
      "Tab \"Đơn thanh toán\": đơn qua cổng thanh toán tự cộng GGCoin khi cổng báo đã trả (webhook) hoặc khi đối soát; không cần duyệt tay.",
      "Tab \"Chuyển khoản cũ\": các yêu cầu chuyển khoản trước đây, duyệt hoặc từ chối từng yêu cầu.",
      "Người dưới 18 tuổi bị giới hạn 100.000đ mỗi ngày và 300.000đ mỗi tháng; lần nạp đầu tiên được gấp đôi GGCoin.",
    ],
  },
  {
    key: "/reports",
    title: "Báo cáo & phản hồi",
    points: [
      "Tab \"Báo cáo vi phạm\": xem lý do, mô tả và ảnh minh chứng (chỉ Quản trị viên mở được). Có thể ẩn bí kíp vi phạm, cảnh cáo hoặc khóa người bị báo cáo.",
      "Tab \"Phản hồi & Góp ý\": góp ý và báo lỗi của người học.",
      "Trạng thái: Chờ xử lý → Đã xử lý hoặc Từ chối.",
    ],
  },
  {
    key: "/activity",
    title: "Nhật ký hoạt động",
    points: [
      "Ghi mọi lần đăng nhập, đổi / đặt lại mật khẩu và mọi thao tác ghi thành công (tạo, sửa, xóa, duyệt, khóa, tặng quà...).",
      "\"Của tôi\" chỉ hiện thao tác của bạn; \"Mọi Quản trị viên\" để đối chiếu khi có sự cố. Lọc theo nhóm thao tác.",
    ],
  },
  {
    key: "/profile",
    title: "Tài khoản & bảo mật",
    points: [
      "Menu tài khoản ở góc phải: Hồ sơ của tôi, Đổi mật khẩu & Bảo mật, Nhật ký hoạt động, Về trang người dùng (mở thẻ mới) và Đăng xuất.",
      "\"Ghi nhớ đăng nhập\" giữ phiên 7 ngày; không chọn thì phiên kết thúc khi đóng thẻ (tối đa 12 giờ).",
      "Quên mật khẩu: nhập email quản trị để nhận mã 6 chữ số (hiệu lực 10 phút). Máy chủ chưa cấu hình email thì mã được in ở console của backend.",
      "Không có trang đăng ký: tài khoản Người dùng không vào được khu vực này dù đúng mật khẩu.",
    ],
  },
  {
    key: "ui",
    title: "Giao diện & âm thanh",
    points: [
      "Nút Phong cách chuyển lần lượt qua mọi phong cách (Valorant → Fantasy → … → quay lại đầu) và báo tên phong cách vừa bật.",
      "Nút mặt trời / mặt trăng đổi chế độ Sáng / Tối; nút loa bật / tắt tiếng bấm. Lựa chọn lưu trên trình duyệt này.",
    ],
  },
];

const sectionFor = (pathname) =>
  SECTIONS.filter((section) => section.key.startsWith("/"))
    .sort((a, b) => b.key.length - a.key.length)
    .find((section) => (section.key === "/" ? pathname === "/" : pathname.startsWith(section.key)))?.key || "/";

/** Nút "Hướng dẫn" trên thanh đầu trang: ngăn kéo hướng dẫn sử dụng, mở sẵn mục của trang đang xem. */
export default function AdminGuide() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState([]);

  return (
    <>
      <Tooltip title="Hướng dẫn sử dụng">
        <Button
          aria-label="Hướng dẫn sử dụng"
          icon={<QuestionCircleOutlined />}
          onClick={() => {
            setActive([sectionFor(pathname)]);
            setOpen(true);
          }}
        />
      </Tooltip>
      <Drawer title="Hướng dẫn sử dụng GGQuiz Admin" open={open} onClose={() => setOpen(false)} width={460}>
        <Typography.Paragraph type="secondary">
          Mục của trang đang xem được mở sẵn. Mọi thao tác ghi đều được lưu trong Nhật ký hoạt động.
        </Typography.Paragraph>
        <Collapse
          activeKey={active}
          onChange={(keys) => setActive(keys)}
          items={SECTIONS.map((section) => ({
            key: section.key,
            label: section.title,
            children: (
              <ul className="plain-list">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            ),
          }))}
        />
      </Drawer>
    </>
  );
}
