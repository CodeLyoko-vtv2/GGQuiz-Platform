import { useEffect, useState } from "react";
import { Card, Col, Row, Spin, Statistic, Tag, Typography } from "antd";
import {
  BookOutlined,
  CrownOutlined,
  FileTextOutlined,
  InboxOutlined,
  ReadOutlined,
  UserOutlined,
} from "@ant-design/icons";
import api, { getApiErrorMessage } from "../api/client";
import UserIdentityBadge from "../components/UserIdentityBadge";
import AttemptsChart from "../components/dashboard/AttemptsChart";
import TopTable from "../components/dashboard/TopTable";
import useAdminTheme from "../theme/useAdminTheme";

const number = (value) => Number(value || 0).toLocaleString("vi-VN");
const count = (color) => (value) => <Tag color={color}>{number(value)}</Tag>;
const author = { title: "Tác giả", width: 170, render: (_, row) => <UserIdentityBadge user={row.user} strong={false} /> };

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Biểu đồ vẽ SVG bằng màu thật nên lấy thẳng từ bảng màu đang chọn
  const { palette } = useAdminTheme();

  useEffect(() => {
    api
      .get("/admin/stats")
      .then(({ data: payload }) => setData(payload))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const cards = [
    { title: "Tổng số Người dùng", value: data?.cards?.users, icon: <UserOutlined /> },
    { title: "Tổng số Bộ thẻ", value: data?.cards?.studySets, icon: <BookOutlined /> },
    { title: "Tổng số Bí kíp", value: data?.cards?.exams, icon: <FileTextOutlined /> },
    { title: "Tổng số Hành trang", value: data?.cards?.folders, icon: <InboxOutlined /> },
    { title: "Tổng số Sách", value: data?.cards?.textbooks, icon: <ReadOutlined /> },
  ];
  const top = data?.top || {};
  const today = data?.attempts?.today;

  return (
    <div>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        Tổng quan hệ thống
      </Typography.Title>
      {error ? <Typography.Text type="danger">{error}</Typography.Text> : null}

      <div className="stat-grid stat-grid--5" style={{ marginBottom: 16 }}>
        {cards.map((item) => (
          <Card key={item.title} className="stat-card page-card">
            <Spin spinning={loading}>
              <Statistic title={item.title} value={loading ? "—" : item.value || 0} prefix={item.icon} />
            </Spin>
          </Card>
        ))}
      </div>

      <Card
        className="page-card"
        title="Lượt thi thử & thi thật"
        extra={
          today ? (
            <Typography.Text type="secondary">
              Hôm nay: {number(today.practice)} thi thử · {number(today.real)} thi thật
            </Typography.Text>
          ) : null
        }
        style={{ marginBottom: 16 }}
      >
        <Spin spinning={loading}>
          {data?.attempts?.daily ? (
            <AttemptsChart daily={data.attempts.daily} palette={palette} />
          ) : (
            <div style={{ height: 260 }} />
          )}
        </Spin>
      </Card>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <TopTable
            title="Top Người dùng tích cực nhất"
            icon={<CrownOutlined />}
            loading={loading}
            rows={top.users}
            columns={[
              { title: "Người dùng", render: (_, row) => <UserIdentityBadge user={row} /> },
              { title: "Buổi học 30 ngày", dataIndex: "activity", width: 130, align: "right", render: count("cyan") },
              { title: "XP", dataIndex: "xp", width: 100, align: "right", render: (value) => number(value) },
            ]}
          />
        </Col>
        <Col xs={24} xl={12}>
          <TopTable
            title="Top Bộ thẻ phổ biến nhất"
            icon={<BookOutlined />}
            loading={loading}
            rows={top.studySets}
            columns={[
              { title: "Bộ thẻ", dataIndex: "title", ellipsis: true },
              author,
              { title: "Học hết", dataIndex: "completions", width: 90, align: "right", render: count("green") },
              { title: "Lượt xem", dataIndex: "viewCount", width: 100, align: "right", render: (value) => number(value) },
            ]}
          />
        </Col>
        <Col xs={24} xl={12}>
          <TopTable
            title="Top Bí kíp được thi nhiều nhất"
            icon={<FileTextOutlined />}
            loading={loading}
            rows={top.exams}
            columns={[
              {
                title: "Bí kíp",
                dataIndex: "title",
                ellipsis: true,
                render: (value, row) => (
                  <span>
                    {value} {row.hidden ? <Tag color="default">Đã ẩn</Tag> : null}
                  </span>
                ),
              },
              author,
              { title: "Lượt thi", dataIndex: "attemptCount", width: 100, align: "right", render: count("red") },
            ]}
          />
        </Col>
        <Col xs={24} xl={12}>
          <TopTable
            title="Top Hành trang được chinh phục nhiều nhất"
            icon={<InboxOutlined />}
            loading={loading}
            rows={top.folders}
            columns={[
              { title: "Hành trang", dataIndex: "name", ellipsis: true },
              author,
              { title: "Chinh phục", dataIndex: "completions", width: 100, align: "right", render: count("gold") },
              { title: "Lượt lưu", dataIndex: "saves", width: 90, align: "right", render: (value) => number(value) },
            ]}
          />
        </Col>
        <Col xs={24}>
          <TopTable
            title="Top Sách được đọc nhiều nhất"
            icon={<ReadOutlined />}
            loading={loading}
            rows={top.textbooks}
            columns={[
              { title: "Sách", dataIndex: "title", ellipsis: true },
              { title: "Kệ sách", width: 220, ellipsis: true, render: (_, row) => row.bookshelf?.title || "—" },
              { title: "Khối", dataIndex: "grade", width: 110 },
              { title: "Người đọc", dataIndex: "readers", width: 110, align: "right", render: count("purple") },
              { title: "Đọc hết", dataIndex: "finished", width: 90, align: "right", render: (value) => number(value) },
            ]}
          />
        </Col>
      </Row>
    </div>
  );
}
