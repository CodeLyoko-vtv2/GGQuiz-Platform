import { Card, Typography } from "antd";
import GGQuizLogo from "../brand/GGQuizLogo";
import QuickControls from "../QuickControls";

/** Khung chung của cổng vào quản trị: sảnh giới thiệu bên trái, thẻ biểu mẫu bên phải và cụm nút nhanh. */
export default function AuthLayout({ title, code = "// GGQUIZ CONTROL CENTER", children }) {
  return (
    <div className="login-shell">
      <section className="login-hero">
        <GGQuizLogo size={64} title="GGQuiz" />
        <Typography.Text className="login-code">{code}</Typography.Text>
        <h1>Trung tâm điều hành GGQuiz</h1>
        <p>
          Quản lý Hầm ngục cổ ngữ, người dùng, giao dịch GGCoin và báo cáo vi phạm. Khu vực này chỉ dành cho tài
          khoản Quản trị viên; không có đăng ký công khai.
        </p>
      </section>
      <section className="login-form">
        <div className="login-switcher">
          <QuickControls />
        </div>
        <Card className="login-card page-card corners" title={title}>
          {children}
        </Card>
      </section>
    </div>
  );
}
