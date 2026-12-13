import { useEffect, useState } from "react";
import { Card, Col, Row, Spin, Statistic, Table, Tag, Typography } from "antd";
import {
  BookOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import dayjs from "dayjs";
import api, { getApiErrorMessage } from "../api/client";
import UserIdentityBadge from "../components/UserIdentityBadge";
import useAdminTheme from "../theme/useAdminTheme";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // recharts vẽ SVG bằng màu thật nên lấy thẳng từ bảng màu đang chọn
  const { palette } = useAdminTheme();

  useEffect(() => {
    api
      .get("/admin/stats")
      .then(({ data: payload }) => setData(payload))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { title: "Tổng số User", value: data?.cards?.users || 0, icon: <UserOutlined /> },
    { title: "Tổng số Bí kíp", value: data?.cards?.exams || 0, icon: <FileTextOutlined /> },
    { title: "Tổng số Flashcard", value: data?.cards?.flashcards || 0, icon: <BookOutlined /> },
    { title: "Lượt thi hôm nay", value: data?.cards?.attemptsToday || 0, icon: <ThunderboltOutlined /> },
  ];

  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Tổng quan hệ thống
      </Typography.Title>
      {error ? <Typography.Text type="danger">{error}</Typography.Text> : null}

      <div className="stat-grid" style={{ marginBottom: 16 }}>
        {cards.map((item) => (
          <Card key={item.title} className="stat-card page-card">
            <Spin spinning={loading}>
              <Statistic title={item.title} value={loading ? "—" : item.value} prefix={item.icon} />
            </Spin>
          </Card>
        ))}
      </div>

      <Card className="page-card" title="Lượt thi 7 ngày gần nhất" style={{ marginBottom: 16 }}>
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.weeklyAttempts || []}>
              <defs>
                <linearGradient id="attempts" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={palette.accent} stopOpacity={0.32} />
                  <stop offset="95%" stopColor={palette.accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={palette.border} />
              <XAxis dataKey="date" tickFormatter={(value) => dayjs(value).format("DD/MM")} stroke={palette.muted} />
              <YAxis allowDecimals={false} stroke={palette.muted} />
              <Tooltip
                contentStyle={{ background: palette.panel, border: `1px solid ${palette.accent}`, borderRadius: palette.radius, color: palette.text }}
                labelFormatter={(value) => dayjs(value).format("DD/MM/YYYY")}
              />
              <Area
                type="linear"
                dataKey="count"
                name="Lượt thi"
                stroke={palette.accent}
                strokeWidth={2.5}
                fill="url(#attempts)"
                dot={{ r: 3.5, strokeWidth: 2, stroke: palette.accent2, fill: palette.panel }}
                activeDot={{ r: 5, fill: palette.accent2, stroke: palette.panel }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Row gutter={16}>
        <Col xs={24} xl={12}>
          <Card className="page-card" title="Top bí kíp được thi nhiều nhất">
            <Table
              rowKey="id"
              loading={loading}
              pagination={false}
              dataSource={data?.topExams || []}
              columns={[
                { title: "Bí kíp", dataIndex: "title" },
                { title: "Khối", dataIndex: "grade", width: 110 },
                {
                  title: "Tác giả",
                  width: 160,
                  render: (_, row) => <UserIdentityBadge user={row.user} strong={false} />,
                },
                {
                  title: "Lượt thi",
                  dataIndex: "attemptCount",
                  width: 100,
                  render: (value) => <Tag color="red">{value}</Tag>,
                },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} xl={12}>
          <Card className="page-card" title="Top người dùng tích cực nhất">
            <Table
              rowKey="id"
              loading={loading}
              pagination={false}
              dataSource={data?.topUsers || []}
              columns={[
                { title: "Người dùng", render: (_, row) => <UserIdentityBadge user={row} /> },
                { title: "Email", dataIndex: "email" },
                {
                  title: "Điểm hoạt động",
                  dataIndex: "activity",
                  width: 140,
                  render: (value) => <Tag color="cyan">{value}</Tag>,
                },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
