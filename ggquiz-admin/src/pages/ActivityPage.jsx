import { useEffect, useState } from "react";
import { Card, Segmented, Select, Table, Tag, Typography, message } from "antd";
import api, { getApiErrorMessage } from "../api/client";
import UserIdentityBadge from "../components/UserIdentityBadge";

const formatTime = (value) => new Date(value).toLocaleString("vi-VN");

/** Nhật ký hoạt động: thao tác ghi của Quản trị viên (của tôi hoặc của mọi người), mới nhất trước. */
export default function ActivityPage() {
  const [scope, setScope] = useState("mine");
  const [group, setGroup] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState({ items: [], total: 0, groups: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get("/admin/activity", { params: { scope, group, page, pageSize } })
      .then(({ data: next }) => {
        if (!cancelled) setData(next);
      })
      .catch((error) => {
        if (!cancelled) message.error(getApiErrorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scope, group, page, pageSize]);

  // Bộ lọc gửi mã nhóm (tiền tố của mã thao tác); máy chủ trả tên nhóm để hiển thị
  const groupOptions = [
    { value: "", label: "Mọi thao tác" },
    { value: "auth", label: "Đăng nhập & bảo mật" },
    { value: "admin", label: "Quản trị viên" },
    { value: "user", label: "Người dùng" },
    { value: "bookshelf", label: "Kệ sách" },
    { value: "textbook", label: "Sách" },
    { value: "report", label: "Báo cáo" },
    { value: "topup", label: "Nạp GGCoin" },
    { value: "file", label: "Tệp" },
    { value: "self", label: "Hồ sơ" },
  ];

  return (
    <div>
      <Typography.Title level={3}>Nhật ký hoạt động</Typography.Title>
      <Typography.Paragraph type="secondary">
        Mỗi lần đăng nhập, đổi mật khẩu và mọi thao tác ghi thành công trong khu vực quản trị (tạo, sửa, xóa, duyệt,
        khóa...) đều được lưu lại kèm thời điểm và địa chỉ IP.
      </Typography.Paragraph>
      <Card className="page-card corners">
        <div className="toolbar">
          <Segmented
            value={scope}
            onChange={(value) => {
              setScope(value);
              setPage(1);
            }}
            options={[
              { value: "mine", label: "Của tôi" },
              { value: "all", label: "Mọi Quản trị viên" },
            ]}
          />
          <Select
            value={group}
            style={{ minWidth: 220 }}
            onChange={(value) => {
              setGroup(value);
              setPage(1);
            }}
            options={groupOptions}
            aria-label="Lọc theo loại thao tác"
          />
        </div>
        <Table
          rowKey="id"
          loading={loading}
          dataSource={data.items}
          locale={{ emptyText: "Chưa có hoạt động nào" }}
          pagination={{
            current: page,
            pageSize,
            total: data.total,
            showSizeChanger: true,
            pageSizeOptions: [20, 50, 100],
            showTotal: (total) => `${total} hoạt động`,
            onChange: (nextPage, nextSize) => {
              setPage(nextSize !== pageSize ? 1 : nextPage);
              setPageSize(nextSize);
            },
          }}
          scroll={{ x: 760 }}
          columns={[
            { title: "Thời điểm", dataIndex: "createdAt", width: 180, render: formatTime },
            ...(scope === "all"
              ? [{ title: "Quản trị viên", dataIndex: "admin", width: 220, render: (admin) => <UserIdentityBadge user={admin} /> }]
              : []),
            { title: "Nhóm", dataIndex: "group", width: 170, render: (value) => (value ? <Tag>{value}</Tag> : null) },
            { title: "Thao tác", dataIndex: "summary" },
            { title: "IP", dataIndex: "ip", width: 140, render: (value) => <Typography.Text type="secondary">{value || "—"}</Typography.Text> },
          ]}
        />
      </Card>
    </div>
  );
}
