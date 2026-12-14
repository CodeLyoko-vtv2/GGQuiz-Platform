import { useState } from "react";
import { Button, Card, Popconfirm, Segmented, Select, Space, Tabs, Tag, Typography } from "antd";
import dayjs from "dayjs";
import api from "../api/client";
import UserIdentityBadge from "../components/UserIdentityBadge";
import EvidenceGallery from "../components/support/EvidenceGallery";
import SupportTable from "../components/support/SupportTable";
import { CATEGORY_LABELS, REASON_LABELS, STATUS_OPTIONS } from "../domain/support";
import { runAction } from "../utils/runAction";

const content = (text) => (
  <Typography.Paragraph style={{ margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
    {text || <Typography.Text type="secondary">Không có mô tả</Typography.Text>}
  </Typography.Paragraph>
);

const person = (user) => (
  <Space direction="vertical" size={0}>
    <UserIdentityBadge user={user} />
    <Typography.Text type="secondary" style={{ fontSize: 12, overflowWrap: "anywhere" }}>
      {user?.email}
    </Typography.Text>
  </Space>
);

const dateColumn = {
  title: "Gửi lúc",
  dataIndex: "createdAt",
  width: 120,
  render: (value) => dayjs(value).format("DD/MM/YYYY HH:mm"),
};

const evidenceColumn = {
  title: "Ảnh minh chứng",
  // Vừa hai ảnh một hàng
  width: 160,
  render: (_, row) => <EvidenceGallery names={row.evidence} />,
};

function StatusPicker({ path, row, reload }) {
  const [saving, setSaving] = useState(false);
  const change = async (status) => {
    setSaving(true);
    if (await runAction(() => api.patch(`${path}/${row.id}`, { status }), "Đã cập nhật trạng thái")) reload();
    setSaving(false);
  };
  return <Segmented size="small" disabled={saving} value={row.status} options={STATUS_OPTIONS} onChange={change} />;
}

function reportedPerson(row) {
  if (row.targetType === "exam") {
    return (
      <Typography.Text>
        Bí kíp: {row.target?.title || `#${row.targetId} (đã xóa)`} {row.target?.hidden ? <Tag>Đã ẩn</Tag> : null}
      </Typography.Text>
    );
  }
  const renamed = row.target && row.reportedUsername && row.target.username !== row.reportedUsername;
  return (
    <Space direction="vertical" size={2}>
      {row.target ? person(row.target) : <Typography.Text>@{row.reportedUsername} (đã xóa tài khoản)</Typography.Text>}
      {renamed ? <Typography.Text type="secondary">Lúc bị báo cáo: @{row.reportedUsername}</Typography.Text> : null}
      {row.target?.status === "banned" ? <Tag color="red">Đã khóa</Tag> : null}
    </Space>
  );
}

function ReportActions({ row, reload }) {
  const run = async (action, done) => {
    if (await runAction(() => api.patch(`/admin/reports/${row.id}`, { action }), done)) reload();
  };
  if (!row.target) return null;
  return (
    <Space wrap size={4}>
      {row.targetType === "exam" && !row.target.hidden ? (
        <Button size="small" onClick={() => run("hide_exam", "Đã ẩn bí kíp")}>
          Ẩn bí kíp
        </Button>
      ) : null}
      <Popconfirm title="Gửi cảnh cáo tới người bị báo cáo?" okText="Gửi" cancelText="Hủy" onConfirm={() => run("warn_user", "Đã gửi cảnh cáo")}>
        <Button size="small">Cảnh cáo</Button>
      </Popconfirm>
      {row.target.status === "banned" ? null : (
        <Popconfirm
          title="Khóa tài khoản người bị báo cáo?"
          description="Mở khóa lại ở trang Người dùng."
          okText="Khóa"
          cancelText="Hủy"
          okButtonProps={{ danger: true }}
          onConfirm={() => run("ban_user", "Đã khóa tài khoản")}
        >
          <Button size="small" danger>
            Khóa tài khoản
          </Button>
        </Popconfirm>
      )}
    </Space>
  );
}

const reportColumns = (reload) => [
  { title: "Người gửi", width: 180, render: (_, row) => person(row.reporter) },
  { title: "Người bị báo cáo", width: 180, render: (_, row) => reportedPerson(row) },
  {
    title: "Lý do và mô tả",
    render: (_, row) => (
      <Space direction="vertical" size={4}>
        <Tag color="volcano">{REASON_LABELS[row.reason] || row.reason}</Tag>
        {content(row.detail)}
      </Space>
    ),
  },
  evidenceColumn,
  dateColumn,
  {
    title: "Xử lý",
    width: 280,
    // Bảng rộng hơn màn hình thì nút xử lý vẫn luôn thấy
    fixed: "right",
    render: (_, row) => (
      <Space direction="vertical" size={8}>
        <StatusPicker path="/admin/reports" row={row} reload={reload} />
        <ReportActions row={row} reload={reload} />
      </Space>
    ),
  },
];

const feedbackColumns = (reload) => [
  { title: "Người gửi", width: 200, render: (_, row) => person(row.user) },
  {
    title: "Phân loại và nội dung",
    render: (_, row) => (
      <Space direction="vertical" size={4}>
        <Tag color={CATEGORY_LABELS[row.category]?.color}>{CATEGORY_LABELS[row.category]?.text || row.category}</Tag>
        {content(row.message)}
      </Space>
    ),
  },
  evidenceColumn,
  dateColumn,
  { title: "Xử lý", width: 280, fixed: "right", render: (_, row) => <StatusPicker path="/admin/feedback" row={row} reload={reload} /> },
];

function FeedbackTab() {
  const [category, setCategory] = useState("");
  return (
    <SupportTable
      path="/admin/feedback"
      rowsKey="feedback"
      columns={feedbackColumns}
      params={{ category }}
      emptyText="Không có phản hồi nào"
      filters={
        <Select
          style={{ width: 220 }}
          value={category}
          onChange={setCategory}
          options={[
            { value: "", label: "Mọi phân loại" },
            ...Object.entries(CATEGORY_LABELS).map(([value, item]) => ({ value, label: item.text })),
          ]}
        />
      }
    />
  );
}

export default function ReportsPage() {
  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Báo cáo
      </Typography.Title>
      <Card className="page-card">
        <Tabs
          // Tab đang ẩn được gỡ để mở lại là tải dữ liệu mới
          destroyOnHidden
          items={[
            {
              key: "reports",
              label: "Báo cáo vi phạm",
              children: (
                <SupportTable
                  path="/admin/reports"
                  rowsKey="reports"
                  columns={reportColumns}
                  emptyText="Không có báo cáo nào"
                />
              ),
            },
            { key: "feedback", label: "Phản hồi & Góp ý", children: <FeedbackTab /> },
          ]}
        />
      </Card>
    </div>
  );
}
