import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert, Button, Checkbox, Form, Input, message } from "antd";
import { LockOutlined, MailOutlined } from "@ant-design/icons";
import { useAuth } from "../auth/AuthContext";
import AuthLayout from "../components/auth/AuthLayout";
import { playUiSound } from "../utils/uiSound";

export default function LoginPage() {
  const { user, login, errorMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const notice = location.state?.notice || "";

  useEffect(() => {
    document.title = "Đăng nhập · GGQuiz Admin";
  }, []);

  if (user) return <Navigate to={location.state?.from || "/"} replace />;

  return (
    <AuthLayout title="Đăng nhập Quản trị viên">
      {notice ? <Alert type="success" showIcon message={notice} style={{ marginBottom: 16 }} /> : null}
      {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} role="alert" /> : null}
      <Form
        layout="vertical"
        requiredMark={false}
        initialValues={{ email: location.state?.email || "", remember: true }}
        onValuesChange={() => setError("")}
        onFinish={async (values) => {
          setSubmitting(true);
          setError("");
          try {
            await login(values.email.trim(), values.password, values.remember);
            playUiSound("success");
            message.success("Đăng nhập thành công");
            navigate(location.state?.from || "/", { replace: true });
          } catch (err) {
            setError(errorMessage(err));
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Nhập email quản trị" },
            { type: "email", message: "Email không hợp lệ" },
          ]}
        >
          <Input size="large" prefix={<MailOutlined />} placeholder="admin@ggquiz.vn" autoComplete="username" autoFocus />
        </Form.Item>
        <Form.Item label="Mật khẩu" name="password" rules={[{ required: true, message: "Nhập mật khẩu" }]}>
          <Input.Password
            size="large"
            prefix={<LockOutlined />}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </Form.Item>
        <div className="login-row">
          <Form.Item name="remember" valuePropName="checked" noStyle>
            <Checkbox>Ghi nhớ đăng nhập</Checkbox>
          </Form.Item>
          <Link to="/forgot-password" state={{ email: location.state?.email }}>
            Quên mật khẩu?
          </Link>
        </div>
        <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
          Vào bảng điều khiển
        </Button>
        <p className="login-footnote">
          Không chọn "Ghi nhớ đăng nhập" thì phiên kết thúc khi đóng thẻ trình duyệt (tối đa 12 giờ); có chọn thì giữ 7 ngày.
        </p>
      </Form>
    </AuthLayout>
  );
}
