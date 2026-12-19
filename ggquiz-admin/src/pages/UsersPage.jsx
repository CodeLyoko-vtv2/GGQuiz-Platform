import { useEffect, useState } from "react";
import { Button, Card, Input, Popconfirm, Select, Space, Table, Tag, Typography, message } from "antd";
import dayjs from "dayjs";
import api, { getApiErrorMessage } from "../api/client";
import AgentAvatar from "../components/AgentAvatar";
import GiftModal from "../components/GiftModal";
import { ROLE_OPTIONS } from "../domain/roles";
import { rankLabel } from "../utils/rankLabels";
import { ACCOUNT_STATES, ACCOUNT_STATE_OPTIONS, accountStateOf } from "../domain/accountState";

export default function UsersPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [q, setQ] = useState("");
  const [role, setRole] = useState();
  const [status, setStatus] = useState();
  const [loading, setLoading] = useState(false);
  const [gifting, setGifting] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/users", {
        params: { page, pageSize, q, role, status },
      });
      setRows(data.users || []);
      setTotal(data.total || 0);
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  const [searchKey, setSearchKey] = useState(0);

  // Cố ý không phụ thuộc `q` và `load`: ô tìm kiếm chỉ chạy khi bấm Enter / nút tìm (searchKey), không gọi API mỗi phím gõ
  useEffect(() => {
    load();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, role, status, searchKey]);

  // Tải lại cả khi lỗi: trạng thái tài khoản có thể đã đổi ở nơi khác (người dùng vừa tự xác minh)
  async function write(request, successText) {
    try {
      await request();
      message.success(successText);
    } catch (error) {
      message.error(getApiErrorMessage(error));
    }
    await load();
  }

  const patch = (id, body) => write(() => api.patch(`/admin/users/${id}`, body), "Đã cập nhật người dùng");
  const verifyEmail = (id) => write(() => api.post(`/admin/users/${id}/verify-email`), "Đã xác minh email");
  const deleteUnverified = (id) => write(() => api.delete(`/admin/users/${id}/unverified`), "Đã xóa tài khoản");

  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Quản lý người dùng
      </Typography.Title>
      <Card className="page-card">
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            allowClear
            placeholder="Tìm tên hiển thị, @username, email"
            style={{ width: "min(320px, 70vw)" }}
            onSearch={() => {
              setPage(1);
              setSearchKey((value) => value + 1);
            }}
            onChange={(event) => setQ(event.target.value)}
          />
          <Select
            allowClear
            placeholder="Vai trò"
            style={{ width: 160 }}
            options={ROLE_OPTIONS}
            onChange={(value) => {
              setPage(1);
              setRole(value);
            }}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 160 }}
            options={ACCOUNT_STATE_OPTIONS}
            onChange={(value) => {
              setPage(1);
              setStatus(value);
            }}
          />
        </Space>
        <Table
          rowKey="id"
          scroll={{ x: 1440 }}
          loading={loading}
          dataSource={rows}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (count) => `${count} người dùng`,
            onChange: (next, size) => {
              setPage(next);
              setPageSize(size);
            },
          }}
          columns={[
            {
              title: "Tên hiển thị",
              render: (_, row) => (
                <Space>
                  <AgentAvatar user={row} />
                  <div>
                    <div>{row.displayName}</div>
                    <Typography.Text type="secondary">{row.email}</Typography.Text>
                  </div>
                </Space>
              ),
            },
            {
              title: "@username",
              dataIndex: "username",
              width: 190,
              render: (value) => <Typography.Text copyable={{ text: value }}>@{value}</Typography.Text>,
            },
            {
              title: "Trạng thái",
              width: 130,
              render: (_, row) => {
                const state = ACCOUNT_STATES[accountStateOf(row)];
                return <Tag color={state.color}>{state.label}</Tag>;
              },
            },
            {
              title: "Vai trò",
              dataIndex: "role",
              width: 170,
              render: (value, row) => (
                <Select
                  value={value}
                  style={{ width: 140 }}
                  options={ROLE_OPTIONS}
                  onChange={(roleValue) => patch(row.id, { role: roleValue })}
                />
              ),
            },
            {
              title: "Hạng",
              width: 150,
              render: (_, row) => (
                <div>
                  <div>{rankLabel(row.rankTier)}</div>
                  <Typography.Text type="secondary">{(row.xp || 0).toLocaleString("vi-VN")} XP</Typography.Text>
                </div>
              ),
            },
            {
              title: "GGCoin",
              dataIndex: "ggCoin",
              width: 100,
              render: (value) => (value || 0).toLocaleString("vi-VN"),
            },
            {
              title: "Ngày đăng ký",
              dataIndex: "createdAt",
              width: 130,
              render: (value) => dayjs(value).format("DD/MM/YYYY"),
            },
            {
              title: "",
              width: 260,
              fixed: "right",
              render: (_, row) => (
                <Space wrap>
                  {row.emailPending ? (
                    <>
                      <Popconfirm
                        title={`Xác minh email của @${row.username}?`}
                        description="Chỉ làm khi chắc chắn người này là chủ địa chỉ email."
                        okText="Xác minh"
                        cancelText="Hủy"
                        onConfirm={() => verifyEmail(row.id)}
                      >
                        <Button type="primary">Xác minh thủ công</Button>
                      </Popconfirm>
                      <Popconfirm
                        title={`Xóa tài khoản chưa xác minh @${row.username}?`}
                        description="Xóa hẳn, không khôi phục được. Email và username dùng lại được."
                        okText="Xóa"
                        cancelText="Hủy"
                        okButtonProps={{ danger: true }}
                        onConfirm={() => deleteUnverified(row.id)}
                      >
                        <Button danger>Xóa</Button>
                      </Popconfirm>
                    </>
                  ) : null}
                  <Button onClick={() => setGifting(row)}>Tặng GGCoin</Button>
                  <Button
                    danger={row.status !== "banned"}
                    onClick={() =>
                      patch(row.id, { status: row.status === "banned" ? "active" : "banned" })
                    }
                  >
                    {row.status === "banned" ? "Mở khóa" : "Khóa"}
                  </Button>
                </Space>
              ),
            },
          ]}
        />
      </Card>
      {gifting ? (
        <GiftModal
          user={gifting}
          onClose={() => setGifting(null)}
          onDone={() => {
            setGifting(null);
            load();
          }}
        />
      ) : null}
    </div>
  );
}
