import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Descriptions, Form, Input, Tabs, Typography, message } from "antd";
import { LockOutlined, UserOutlined } from "@ant-design/icons";
import api, { getApiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import AgentAvatar from "../components/AgentAvatar";
import { roleLabel } from "../domain/roles";
import { playUiSound } from "../utils/uiSound";

const formatDate = (value) => (value ? new Date(value).toLocaleString("vi-VN") : "—");

function InfoTab() {
  const { user, updateUser } = useAuth();
  const [saving, setSaving] = useState(false);
  return (
    <div className="profile-grid">
      <Card className="page-card corners">
        <div className="profile-head">
          <AgentAvatar user={user} size={72} />
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              {user?.displayName}
            </Typography.Title>
            <Typography.Text type="secondary">@{user?.username}</Typography.Text>
            <div className="account-menu__badge">{roleLabel(user?.role)}</div>
          </div>
        </div>
        <Descriptions column={1} size="small" style={{ marginTop: 16 }}>
          <Descriptions.Item label="Email">{user?.email}</Descriptions.Item>
          <Descriptions.Item label="Vai trò">{roleLabel(user?.role)}</Descriptions.Item>
          <Descriptions.Item label="Tạo lúc">{formatDate(user?.createdAt)}</Descriptions.Item>
        </Descriptions>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
          Ảnh đại diện là agent bạn chọn trong GGQuiz; đổi agent ở trang người dùng. Email đăng nhập không đổi ở đây.
        </Typography.Paragraph>
      </Card>
      <Card className="page-card corners" title="Thông tin hiển thị">
        <Form
          layout="vertical"
          requiredMark={false}
          initialValues={{ displayName: user?.displayName }}
          onFinish={async ({ displayName }) => {
            setSaving(true);
            try {
              const { data } = await api.patch("/admin/me", { displayName });
              updateUser({ ...user, ...data.user });
              message.success(data.message || "Đã lưu");
            } catch (error) {
              message.error(getApiErrorMessage(error));
            } finally {
              setSaving(false);
            }
          }}
        >
          <Form.Item
            label="Tên hiển thị"
            name="displayName"
            extra="2–80 ký tự. Tên này hiện trong Nhật ký hoạt động và với người học."
            rules={[
              { required: true, whitespace: true, message: "Nhập tên hiển thị" },
              { min: 2, max: 80, message: "Từ 2 đến 80 ký tự" },
            ]}
          >
            <Input prefix={<UserOutlined />} maxLength={80} showCount />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            Lưu thay đổi
          </Button>
        </Form>
      </Card>
    </div>
  );
}

function SecurityTab() {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="profile-grid">
      <Card className="page-card corners" title="Đổi mật khẩu">
        {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} role="alert" /> : null}
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onValuesChange={() => setError("")}
          onFinish={async ({ currentPassword, newPassword }) => {
            setSaving(true);
            setError("");
            try {
              const { data } = await api.post("/admin/me/password", { currentPassword, newPassword });
              form.resetFields();
              playUiSound("success");
              message.success(data.message || "Đã đổi mật khẩu");
            } catch (err) {
              setError(getApiErrorMessage(err));
            } finally {
              setSaving(false);
            }
          }}
        >
          <Form.Item label="Mật khẩu hiện tại" name="currentPassword" rules={[{ required: true, message: "Nhập mật khẩu hiện tại" }]}>
            <Input.Password prefix={<LockOutlined />} autoComplete="current-password" />
          </Form.Item>
          <Form.Item
            label="Mật khẩu mới"
            name="newPassword"
            hasFeedback
            rules={[
              { required: true, message: "Nhập mật khẩu mới" },
              { min: 6, message: "Ít nhất 6 ký tự" },
              { max: 72, message: "Tối đa 72 ký tự" },
            ]}
          >
            <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
          </Form.Item>
          <Form.Item
            label="Nhập lại mật khẩu mới"
            name="confirm"
            dependencies={["newPassword"]}
            hasFeedback
            rules={[
              { required: true, message: "Nhập lại mật khẩu mới" },
              ({ getFieldValue }) => ({
                validator: (_, value) =>
                  !value || getFieldValue("newPassword") === value ? Promise.resolve() : Promise.reject(new Error("Hai mật khẩu chưa khớp")),
              }),
            ]}
          >
            <Input.Password prefix={<LockOutlined />} autoComplete="new-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving}>
            Đổi mật khẩu
          </Button>
        </Form>
      </Card>
      <Card className="page-card corners" title="Lời khuyên bảo mật">
        <ul className="plain-list">
          <li>Dùng mật khẩu riêng cho GGQuiz Admin, dài từ 12 ký tự, có chữ hoa, chữ thường, số và ký hiệu.</li>
          <li>Không chọn "Ghi nhớ đăng nhập" trên máy dùng chung: phiên sẽ kết thúc khi đóng thẻ.</li>
          <li>
            Quên mật khẩu thì dùng <Link to="/forgot-password">Quên mật khẩu?</Link> ở trang đăng nhập: mã xác nhận gửi về
            email quản trị.
          </li>
          <li>
            Mọi lần đăng nhập và đổi mật khẩu đều được ghi trong <Link to="/activity">Nhật ký hoạt động</Link>; thấy lần đăng
            nhập lạ thì đổi mật khẩu ngay.
          </li>
        </ul>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "security" ? "security" : "info";
  return (
    <div>
      <Typography.Title level={3}>Hồ sơ của tôi</Typography.Title>
      <Tabs
        activeKey={tab}
        onChange={(key) => setParams(key === "security" ? { tab: key } : {}, { replace: true })}
        items={[
          { key: "info", label: "Thông tin", children: <InfoTab /> },
          { key: "security", label: "Đổi mật khẩu & Bảo mật", children: <SecurityTab /> },
        ]}
      />
    </div>
  );
}
