import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Input, Modal, Popconfirm, Select, Space, Table, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import api, { getApiErrorMessage } from "../api/client";
import PaymentOrdersPanel from "../components/PaymentOrdersPanel";
import UserIdentityBadge from "../components/UserIdentityBadge";
import { runAction } from "../utils/runAction";

const STATUS = {
  pending: { color: "gold", label: "Chờ duyệt" },
  approved: { color: "green", label: "Đã cộng GGCoin" },
  rejected: { color: "red", label: "Từ chối" },
};
const number = (value) => Number(value || 0).toLocaleString("vi-VN");

/**
 * Nạp GGCoin: đơn qua cổng thanh toán (tự cộng khi webhook xác nhận) và, ở thẻ riêng, các yêu cầu chuyển khoản
 * thủ công còn sót từ trước khi có cổng (đối chiếu rồi duyệt hoặc từ chối).
 */
export default function TopUpsPage() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [status, setStatus] = useState("pending");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [acting, setActing] = useState("");
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/top-ups", { params: { page, pageSize, status } });
      setRows(data.requests || []);
      setTotal(data.total || 0);
      setPendingCount(data.pendingCount || 0);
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

  const act = async (row, action, body) => {
    setActing(`${row.id}-${action}`);
    const done = await runAction(
      () => api.post(`/admin/top-ups/${row.id}/${action}`, body || {}),
      action === "approve" ? `Đã cộng ${number(row.coin)} GGCoin` : "Đã từ chối yêu cầu"
    );
    setActing("");
    // Lỗi thường do người khác vừa xử lý: tải lại để thấy trạng thái thật
    await load();
    return done;
  };

  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Nạp GGCoin
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        Người dùng thanh toán qua cổng; GGCoin được cộng tự động khi cổng gửi webhook có chữ ký hợp lệ.
      </Typography.Paragraph>
      <Card className="page-card">
        <Tabs
          items={[
            { key: "orders", label: "Đơn thanh toán", children: <PaymentOrdersPanel /> },
            {
              key: "legacy",
              label: pendingCount ? `Chuyển khoản cũ (${pendingCount})` : "Chuyển khoản cũ",
              children: (
                <>
        <Typography.Paragraph type="secondary">
          Yêu cầu gửi trước khi có cổng thanh toán: đối chiếu số tiền và nội dung chuyển khoản rồi duyệt hoặc từ chối.
        </Typography.Paragraph>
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
          rowKey="id"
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
              title: "Nội dung CK",
              dataIndex: "transferContent",
              render: (value) => (
                <Typography.Text copyable code>
                  {value}
                </Typography.Text>
              ),
            },
            { title: "Số tiền", dataIndex: "amount", render: (value) => `${number(value)}đ` },
            { title: "GGCoin", dataIndex: "coin", render: number },
            {
              title: "Thời gian gửi",
              dataIndex: "createdAt",
              render: (value) => dayjs(value).format("HH:mm DD/MM/YYYY"),
            },
            {
              title: "Trạng thái",
              dataIndex: "status",
              render: (value, row) => {
                const meta = STATUS[value] || STATUS.pending;
                return (
                  <>
                    <Tag color={meta.color}>{meta.label}</Tag>
                    {row.note ? <div style={{ color: "var(--gg-muted)", fontSize: 12 }}>{row.note}</div> : null}
                  </>
                );
              },
            },
            {
              title: "Hành động",
              render: (_, row) =>
                row.status === "pending" ? (
                  <Space wrap>
                    <Popconfirm
                      title="Đã nhận đủ tiền?"
                      description={`Cộng ${number(row.coin)} GGCoin cho @${row.user?.username}.`}
                      okText="Duyệt"
                      cancelText="Hủy"
                      onConfirm={() => act(row, "approve")}
                    >
                      <Button type="primary" loading={acting === `${row.id}-approve`} disabled={Boolean(acting)}>
                        Duyệt & Cộng GGCoin
                      </Button>
                    </Popconfirm>
                    <Button
                      danger
                      disabled={Boolean(acting)}
                      onClick={() => {
                        setNote("");
                        setRejecting(row);
                      }}
                    >
                      Từ chối
                    </Button>
                  </Space>
                ) : (
                  <Typography.Text type="secondary">Đã xử lý</Typography.Text>
                ),
            },
          ]}
        />
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={Boolean(rejecting)}
        title="Từ chối yêu cầu nạp"
        okText="Từ chối"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
        confirmLoading={Boolean(acting)}
        onCancel={() => setRejecting(null)}
        onOk={async () => {
          await act(rejecting, "reject", { note });
          setRejecting(null);
        }}
      >
        <Typography.Paragraph type="secondary">
          Lý do (không bắt buộc) sẽ hiện cho người gửi yêu cầu.
        </Typography.Paragraph>
        <Input.TextArea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Chưa thấy giao dịch trong tài khoản..."
        />
      </Modal>
    </div>
  );
}
