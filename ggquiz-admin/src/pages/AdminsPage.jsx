import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Form, Input, Modal, Space, Table, Tag, Typography, message } from "antd";
import { LockOutlined, PlusOutlined, ReloadOutlined, UnlockOutlined, UserDeleteOutlined } from "@ant-design/icons";
import api, { getApiErrorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import AgentAvatar from "../components/AgentAvatar";
import UserIdentityBadge from "../components/UserIdentityBadge";

const STATUS = {
  active: { color: "green", label: "Đang hoạt động" },
  banned: { color: "red", label: "Đã khóa" },
  deleting: { color: "orange", label: "Chờ xóa" },
};

/** Mật khẩu tạm ngẫu nhiên: 12 ký tự, luôn có chữ hoa, chữ thường và số. */
function randomPassword() {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789"];
  const all = sets.join("");
  const pick = (chars) => chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
  const chars = [...sets.map(pick), ...Array.from({ length: 9 }, () => pick(all))];
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function CreateAdminModal({ open, onClose, onCreated }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      form.setFieldsValue({ email: "", displayName: "", password: randomPassword() });
      setError("");
    }
  }, [open, form]);

  return (
    <Modal
      open={open}
      title="Tạo tài khoản Quản trị viên"
      okText="Tạo tài khoản"
      cancelText="Hủy"
      confirmLoading={saving}
      onCancel={onClose}
      onOk={() => form.submit()}
      destroyOnHidden
    >
      <Typography.Paragraph type="secondary">
        Tài khoản mới vào được khu vực quản trị ngay (email coi như đã xác nhận). Gửi mật khẩu tạm cho người nhận qua kênh
        riêng và nhắc họ đổi mật khẩu ở "Đổi mật khẩu & Bảo mật" sau lần đăng nhập đầu. Email đã có tài khoản Người dùng
        thì cấp quyền ở trang Người dùng.
      </Typography.Paragraph>
      {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} role="alert" /> : null}
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onValuesChange={() => setError("")}
        onFinish={async (values) => {
          setSaving(true);
          try {
            const { data } = await api.post("/admin/admins", values);
            message.success(data.message);
            onCreated(data.admin);
          } catch (err) {
            setError(getApiErrorMessage(err));
          } finally {
            setSaving(false);
          }
        }}
      >
        <Form.Item
          label="Email"
          name="email"
          rules={[
            { required: true, message: "Nhập email" },
            { type: "email", message: "Email không hợp lệ" },
          ]}
        >
          <Input autoComplete="off" />
        </Form.Item>
        <Form.Item
          label="Tên hiển thị"
          name="displayName"
          rules={[
            { required: true, whitespace: true, message: "Nhập tên hiển thị" },
            { min: 2, max: 80, message: "Từ 2 đến 80 ký tự" },
          ]}
        >
          <Input maxLength={80} />
        </Form.Item>
        <Form.Item
          label="Mật khẩu tạm"
          name="password"
          extra="Ít nhất 8 ký tự, có cả chữ và số."
          rules={[
            { required: true, message: "Nhập mật khẩu tạm" },
            { min: 8, message: "Ít nhất 8 ký tự" },
            { pattern: /(?=.*[a-zA-Z])(?=.*\d)/, message: "Cần có cả chữ và số" },
          ]}
        >
          <Input.Password
            autoComplete="new-password"
            addonAfter={
              <Button type="link" size="small" onClick={() => form.setFieldValue("password", randomPassword())}>
                Tạo ngẫu nhiên
              </Button>
            }
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

/** Nhân sự quản trị: danh sách Quản trị viên, tạo mới, khóa / mở khóa, thu hồi quyền. */
export default function AdminsPage() {
  const { user } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/admins");
      setAdmins(data.admins);
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const change = (admin, body, confirm) =>
    Modal.confirm({
      title: confirm.title,
      content: confirm.content,
      okText: confirm.okText,
      okButtonProps: { danger: confirm.danger },
      cancelText: "Hủy",
      onOk: async () => {
        setBusyId(admin.id);
        try {
          const { data } = await api.patch(`/admin/admins/${admin.id}`, body);
          message.success(data.message);
          await load();
        } catch (error) {
          message.error(getApiErrorMessage(error));
        } finally {
          setBusyId(null);
        }
      },
    });

  const activeCount = admins.filter((admin) => admin.status === "active").length;

  return (
    <div>
      <Typography.Title level={3}>Quản trị viên</Typography.Title>
      <Typography.Paragraph type="secondary">
        Chỉ tài khoản có vai trò Quản trị viên đang hoạt động mới đăng nhập được khu vực quản trị. Không thể tự khóa chính
        mình và luôn phải còn ít nhất một Quản trị viên hoạt động.
      </Typography.Paragraph>
      <Card
        className="page-card corners"
        title={`${admins.length} Quản trị viên · ${activeCount} đang hoạt động`}
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={load} aria-label="Tải lại" />
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>
              Thêm Quản trị viên
            </Button>
          </Space>
        }
      >
        <Table
          rowKey="id"
          loading={loading}
          dataSource={admins}
          pagination={false}
          scroll={{ x: 820 }}
          columns={[
            {
              title: "Quản trị viên",
              render: (_, admin) => (
                <Space>
                  <AgentAvatar user={admin} />
                  <UserIdentityBadge user={admin} />
                  {admin.id === user?.id ? <Tag color="blue">Bạn</Tag> : null}
                </Space>
              ),
            },
            { title: "Email", dataIndex: "email" },
            {
              title: "Trạng thái",
              dataIndex: "status",
              width: 150,
              render: (status) => <Tag color={STATUS[status]?.color}>{STATUS[status]?.label || status}</Tag>,
            },
            {
              title: "Đăng nhập gần nhất",
              dataIndex: "lastLoginAt",
              width: 190,
              render: (value) => (value ? new Date(value).toLocaleString("vi-VN") : <Typography.Text type="secondary">Chưa ghi nhận</Typography.Text>),
            },
            {
              title: "Thao tác",
              width: 230,
              render: (_, admin) => {
                if (admin.id === user?.id) return <Typography.Text type="secondary">Tài khoản của bạn</Typography.Text>;
                const locked = admin.status === "banned";
                return (
                  <Space wrap>
                    <Button
                      size="small"
                      icon={locked ? <UnlockOutlined /> : <LockOutlined />}
                      loading={busyId === admin.id}
                      danger={!locked}
                      onClick={() =>
                        change(admin, { status: locked ? "active" : "banned" }, locked
                          ? { title: `Mở khóa ${admin.displayName}?`, content: "Người này đăng nhập lại được khu vực quản trị.", okText: "Mở khóa" }
                          : {
                              title: `Khóa ${admin.displayName}?`,
                              content: "Người này bị đăng xuất khỏi khu vực quản trị ở lần thao tác kế tiếp và không đăng nhập được nữa.",
                              okText: "Khóa truy cập",
                              danger: true,
                            })
                      }
                    >
                      {locked ? "Mở khóa" : "Khóa"}
                    </Button>
                    <Button
                      size="small"
                      icon={<UserDeleteOutlined />}
                      loading={busyId === admin.id}
                      onClick={() =>
                        change(admin, { revoke: true }, {
                          title: `Thu hồi quyền của ${admin.displayName}?`,
                          content: "Tài khoản trở thành Người dùng thường, vẫn học được trên GGQuiz nhưng không vào được khu vực quản trị.",
                          okText: "Thu hồi quyền",
                          danger: true,
                        })
                      }
                    >
                      Thu hồi quyền
                    </Button>
                  </Space>
                );
              },
            },
          ]}
        />
      </Card>
      <CreateAdminModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          load();
        }}
      />
    </div>
  );
}
