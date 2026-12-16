import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, Form, Input } from "antd";
import { LockOutlined, MailOutlined, NumberOutlined } from "@ant-design/icons";
import api, { getApiErrorMessage } from "../api/client";
import AuthLayout from "../components/auth/AuthLayout";

function useCountdown(initial) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return undefined;
    const timer = window.setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [left]);
  return [left, setLeft];
}

/** Bước 2: nhập mã 6 chữ số và mật khẩu mới. */
export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [wait, setWait] = useCountdown(location.state?.retryAfter || 0);

  useEffect(() => {
    document.title = "Đặt lại mật khẩu · GGQuiz Admin";
  }, []);

  const resend = async () => {
    const email = String(form.getFieldValue("email") || "").trim();
    if (!email) {
      form.validateFields(["email"]);
      return;
    }
    setResending(true);
    setError("");
    try {
      const { data } = await api.post("/admin/forgot-password", { email });
      setNotice(data.message);
      setWait(data.retryAfter || 60);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout title="Đặt lại mật khẩu" code="// KHÔI PHỤC TRUY CẬP">
      {notice ? <Alert type="info" showIcon message={notice} style={{ marginBottom: 16 }} /> : null}
      {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} role="alert" /> : null}
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ email: params.get("email") || "" }}
        onValuesChange={() => setError("")}
        onFinish={async (values) => {
          setSubmitting(true);
          setError("");
          try {
            const { data } = await api.post("/admin/reset-password", {
              email: values.email.trim(),
              code: values.code.trim(),
              password: values.password,
            });
            navigate("/login", { replace: true, state: { notice: data.message, email: data.email } });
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
          <Input size="large" prefix={<MailOutlined />} autoComplete="username" />
        </Form.Item>
        <Form.Item
          label="Mã xác nhận"
          name="code"
          rules={[
            { required: true, message: "Nhập mã gồm 6 chữ số" },
            { pattern: /^\s*\d{6}\s*$/, message: "Mã gồm đúng 6 chữ số" },
          ]}
        >
          <Input size="large" prefix={<NumberOutlined />} inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus />
        </Form.Item>
        <Form.Item
          label="Mật khẩu mới"
          name="password"
          rules={[
            { required: true, message: "Nhập mật khẩu mới" },
            { min: 6, message: "Ít nhất 6 ký tự" },
            { max: 72, message: "Tối đa 72 ký tự" },
          ]}
          hasFeedback
        >
          <Input.Password size="large" prefix={<LockOutlined />} autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          label="Nhập lại mật khẩu mới"
          name="confirm"
          dependencies={["password"]}
          hasFeedback
          rules={[
            { required: true, message: "Nhập lại mật khẩu" },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || getFieldValue("password") === value ? Promise.resolve() : Promise.reject(new Error("Hai mật khẩu chưa khớp")),
            }),
          ]}
        >
          <Input.Password size="large" prefix={<LockOutlined />} autoComplete="new-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
          Đặt mật khẩu mới
        </Button>
      </Form>
      <p className="login-footnote">
        <Button type="link" size="small" onClick={resend} loading={resending} disabled={wait > 0} style={{ padding: 0 }}>
          {wait > 0 ? `Gửi lại mã sau ${wait}s` : "Gửi lại mã"}
        </Button>
        {" · "}
        <Link to="/login">Quay lại đăng nhập</Link>
      </p>
    </AuthLayout>
  );
}
