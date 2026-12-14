import { useEffect, useState } from "react";
import { Button, Card, Input, Select, Space, Table, Tag, Typography, message } from "antd";
import dayjs from "dayjs";
import api, { getApiErrorMessage } from "../api/client";
import AgentAvatar from "../components/AgentAvatar";
import GiftModal from "../components/GiftModal";
import { rankLabel } from "../utils/rankLabels";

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

  useEffect(() => {
    load();
  }, [page, pageSize, role, status, searchKey]);

  async function patch(id, body) {
    try {
      await api.patch(`/admin/users/${id}`, body);
      message.success("Đã cập nhật người dùng");
      load();
    } catch (error) {
      message.error(getApiErrorMessage(error));
    }
  }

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
            options={[
              { value: "ADMIN", label: "Admin" },
              { value: "TEACHER", label: "Giáo viên" },
              { value: "STUDENT", label: "Học sinh" },
            ]}
            onChange={(value) => {
              setPage(1);
              setRole(value);
            }}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            style={{ width: 160 }}
            options={[
              { value: "active", label: "Hoạt động" },
              { value: "banned", label: "Đã khóa" },
            ]}
            onChange={(value) => {
              setPage(1);
              setStatus(value);
            }}
          />
        </Space>
        <Table
          rowKey="id"
          scroll={{ x: 1330 }}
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
              title: "Role",
              dataIndex: "role",
              width: 170,
              render: (value, row) => (
                <Select
                  value={value}
                  style={{ width: 140 }}
                  options={[
                    { value: "ADMIN", label: "Admin" },
                    { value: "TEACHER", label: "Giáo viên" },
                    { value: "STUDENT", label: "Học sinh" },
                  ]}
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
              title: "Trạng thái",
              dataIndex: "status",
              width: 110,
              render: (value) => (
                <Tag color={value === "banned" ? "red" : "green"}>
                  {value === "banned" ? "Đã khóa" : "Hoạt động"}
                </Tag>
              ),
            },
            {
              title: "",
              width: 230,
              render: (_, row) => (
                <Space>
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
