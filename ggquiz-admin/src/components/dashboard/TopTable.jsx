import { Card, Table } from "antd";

const MEDALS = ["gold", "silver", "bronze"];

/** Ô thứ hạng: ba hạng đầu có huy chương màu (index.css), còn lại là số. */
function Place({ index }) {
  return (
    <span className="top-place" data-medal={MEDALS[index] || undefined}>
      {index + 1}
    </span>
  );
}

/**
 * Một bảng Top của trang tổng quan: tiêu đề, cột thứ hạng rồi các cột riêng (`columns` theo antd).
 * Dùng chung cho 5 bảng (người dùng, bộ thẻ, bí kíp, hành trang, sách).
 */
export default function TopTable({ title, icon, rows = [], columns, loading, empty = "Chưa có dữ liệu" }) {
  return (
    <Card
      className="page-card top-card"
      title={
        <span className="top-card__title">
          {icon}
          {title}
        </span>
      }
    >
      <Table
        rowKey="id"
        size="small"
        loading={loading}
        pagination={false}
        dataSource={rows}
        locale={{ emptyText: empty }}
        scroll={{ x: 420 }}
        columns={[{ title: "#", width: 52, align: "center", render: (_, __, index) => <Place index={index} /> }, ...columns]}
      />
    </Card>
  );
}
