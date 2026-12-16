import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Alert, Button, Form, Input } from "antd";
import { MailOutlined } from "@ant-design/icons";
import api, { getApiErrorMessage } from "../api/client";
import AuthLayout from "../components/auth/AuthLayout";

/** Bước 1: nhập email Quản trị viên để nhận mã 6 chữ số (chưa có SMTP thì mã in ở console backend). */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Quên mật khẩu · GGQuiz Admin";
  }, []);

  return (
    <AuthLayout title="Quên mật khẩu" code="// KHÔI PHỤC TRUY CẬP">
      <p className="login-help">
        Nhập email của tài khoản Quản trị viên. Nếu email đúng, hệ thống gửi một mã xác nhận gồm 6 chữ số, có hiệu lực 10 phút.
      </p>
      {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} role="alert" /> : null}
      <Form
        layout="vertical"
        requiredMark={false}
        initialValues={{ email: location.state?.email || "" }}
        onFinish={async ({ email }) => {
          setSubmitting(true);
          setError("");
          try {
            const { data } = await api.post("/admin/forgot-password", { email: email.trim() });
            navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`, {
              state: { notice: data.message, retryAfter: data.retryAfter },
            });
          } catch (err) {
            setError(getApiErrorMessage(err));
          } finally {
            setSubmitting(false);
          }
        }}
      >
        <Form.Item
          label="Email quản trị"
          name="email"
          rules={[
            { required: true, message: "Nhập email" },
            { type: "email", message: "Email không hợp lệ" },
          ]}
        >
          <Input size="large" prefix={<MailOutlined />} autoComplete="username" autoFocus />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
          Gửi mã xác nhận
        </Button>
      </Form>
      <p className="login-footnote">
        <Link to="/login">Quay lại đăng nhập</Link>
        {" · "}
        <Link to="/reset-password">Tôi đã có mã</Link>
      </p>
    </AuthLayout>
  );
}
