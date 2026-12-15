import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Select, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import api, { getApiErrorMessage } from "../api/client";
import UserIdentityBadge from "./UserIdentityBadge";

const STATUS = {
  pending: { color: "gold", label: "Chờ thanh toán" },
  paid: { color: "green", label: "Đã cộng GGCoin" },
  cancelled: { color: "default", label: "Đã hủy" },
  expired: { color: "default", label: "Hết hạn" },
  failed: { color: "red", label: "Thất bại" },
};
const number = (value) => Number(value || 0).toLocaleString("vi-VN");

/**
 * Đơn nạp GGCoin qua cổng thanh toán (chỉ xem): GGCoin được cộng tự động khi webhook có chữ ký báo đã trả,
 * nên quản trị viên không duyệt tay. Đơn "Thất bại" thường là số tiền cổng báo về không khớp đơn.
 */
export default function PaymentOrdersPanel() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [status, setStatus] = useState(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/payments", { params: { page, pageSize, status } });
      setRows(data.orders || []);
      setTotal(data.total || 0);
      setError("");
    } catch (failure) {
      setError(getApiErrorMessage(failure));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} /> : null}
      <Space wrap style={{ marginBottom: 16 }}>
        <Select
          allowClear
          placeholder="Tất cả trạng thái"
          style={{ width: 200 }}
          value={status}
          options={Object.entries(STATUS).map(([value, meta]) => ({ value, label: meta.label }))}
          onChange={(value) => {
            setPage(1);
            setStatus(value);
          }}
        />
        <Button onClick={load}>Tải lại</Button>
      </Space>
      <Table
        rowKey="orderCode"
        loading={loading}
        dataSource={rows}
        scroll={{ x: 1000 }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          onChange: (next, size) => {
            setPage(next);
            setPageSize(size);
          },
        }}
        columns={[
          {
            title: "Người dùng",
            render: (_, row) => (
              <div>
                <UserIdentityBadge user={row.user} />
                <div style={{ color: "var(--gg-muted)", fontSize: 12 }}>{row.user?.email}</div>
              </div>
            ),
          },
          {
            title: "Mã đơn",
            dataIndex: "orderCode",
            render: (value) => (
              <Typography.Text copyable code>
                {value}
              </Typography.Text>
            ),
          },
          { title: "Cổng", dataIndex: "provider" },
          { title: "Số tiền", dataIndex: "amount", render: (value) => `${number(value)}đ` },
          {
            title: "GGCoin",
            dataIndex: "coin",
            render: (value, row) => (
              <span>
                {number(value)}
                {row.bonus || row.firstBonus ? (
                  <div style={{ color: "var(--gg-muted)", fontSize: 12 }}>
                    gồm thưởng {number(row.bonus + row.firstBonus)}
                  </div>
                ) : null}
              </span>
            ),
          },
          { title: "Tạo lúc", dataIndex: "createdAt", render: (value) => dayjs(value).format("HH:mm DD/MM/YYYY") },
          {
            title: "Trạng thái",
            dataIndex: "status",
            render: (value, row) => (
              <>
                <Tag color={(STATUS[value] || STATUS.pending).color}>{(STATUS[value] || STATUS.pending).label}</Tag>
                {row.paidAt ? (
                  <div style={{ color: "var(--gg-muted)", fontSize: 12 }}>{dayjs(row.paidAt).format("HH:mm DD/MM/YYYY")}</div>
                ) : null}
              </>
            ),
          },
        ]}
      />
    </>
  );
}
