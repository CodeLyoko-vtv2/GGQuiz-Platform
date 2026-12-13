import { useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Button, Card, Popconfirm, Space, Switch, Table, Typography } from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  EditOutlined,
  FileImageOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useAuth } from "../../auth/AuthContext";
import { mediaUrl } from "../../api/client";
import { deleteBookshelf, listBookshelves, moveBookshelf, updateBookshelf } from "../../api/curriculumApi";
import useRemote from "../../hooks/useRemote";
import { runAction } from "../../utils/runAction";
import BookshelfFormModal from "./BookshelfFormModal";

/** Thẻ "Kệ sách": tạo, sửa, xóa, sắp thứ tự và bật/tắt công bố. */
export default function BookshelvesPanel() {
  const { isAdmin } = useAuth();
  const { data, error, loading, reload } = useRemote(listBookshelves);
  const [editing, setEditing] = useState(null); // { shelf } khi đang mở form
  const [busyId, setBusyId] = useState(null);
  const shelves = data || [];

  // Khóa hàng đang xử lý để bấm liên tiếp không gửi chồng thao tác
  const run = async (shelf, action, success) => {
    setBusyId(shelf.id);
    if (await runAction(action, success)) reload();
    setBusyId(null);
  };

  const columns = [
    {
      title: "Ảnh bìa",
      width: 116,
      render: (_, shelf) => (
        <div className="book-thumb book-thumb-shelf">
          {shelf.thumbnailUrl ? <img src={mediaUrl(shelf.thumbnailUrl)} alt="" /> : <FileImageOutlined />}
        </div>
      ),
    },
    {
      title: "Tên kệ",
      render: (_, shelf) => (
        <>
          <strong>{shelf.title}</strong>
          {shelf.description ? (
            <div>
              <Typography.Text type="secondary">{shelf.description}</Typography.Text>
            </div>
          ) : null}
        </>
      ),
    },
    {
      title: "Sách điện tử",
      width: 110,
      render: (_, shelf) => <Link to={`/curriculum?tab=books&shelf=${shelf.id}`}>{shelf.bookCount} cuốn</Link>,
    },
    {
      title: "Thứ tự",
      width: 100,
      render: (_, shelf, index) => (
        <Space.Compact>
          <Button
            icon={<ArrowUpOutlined />}
            disabled={index === 0 || busyId !== null}
            onClick={() => run(shelf, () => moveBookshelf(shelf.id, "up"))}
            aria-label={`Đưa ${shelf.title} lên trên`}
          />
          <Button
            icon={<ArrowDownOutlined />}
            disabled={index === shelves.length - 1 || busyId !== null}
            onClick={() => run(shelf, () => moveBookshelf(shelf.id, "down"))}
            aria-label={`Đưa ${shelf.title} xuống dưới`}
          />
        </Space.Compact>
      ),
    },
    {
      title: "Công bố",
      width: 100,
      render: (_, shelf) => (
        <Switch
          checked={shelf.isPublished}
          loading={busyId === shelf.id}
          onChange={(isPublished) =>
            run(
              shelf,
              () => updateBookshelf(shelf.id, { isPublished }),
              isPublished ? "Đã công bố kệ sách" : "Đã ẩn kệ sách"
            )
          }
          aria-label={`Công bố ${shelf.title}`}
        />
      ),
    },
    {
      title: "",
      width: 110,
      render: (_, shelf) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => setEditing({ shelf })} aria-label={`Sửa ${shelf.title}`} />
          {isAdmin ? (
            <Popconfirm
              title="Xóa kệ sách này?"
              description="Sách trên kệ không bị xóa, chỉ chuyển về “Chưa xếp kệ”."
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={() => run(shelf, () => deleteBookshelf(shelf.id), "Đã xóa kệ sách")}
            >
              <Button danger icon={<DeleteOutlined />} aria-label={`Xóa ${shelf.title}`} />
            </Popconfirm>
          ) : null}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ width: "100%", justifyContent: "space-between", marginBottom: 16 }} wrap>
        <Typography.Text type="secondary">Kệ đang ẩn thì cả kệ và sách trên kệ không hiện ở Ngục cổ ngữ.</Typography.Text>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ shelf: null })}>
          Tạo kệ mới
        </Button>
      </Space>

      <Card className="page-card">
        {error ? (
          <Alert type="error" showIcon message={error} action={<Button onClick={reload}>Thử lại</Button>} style={{ marginBottom: 16 }} />
        ) : null}
        <Table
          rowKey="id"
          loading={loading}
          dataSource={shelves}
          columns={columns}
          pagination={false}
          scroll={{ x: 800 }}
          locale={{ emptyText: "Chưa có kệ sách nào. Bấm “Tạo kệ mới” để bắt đầu." }}
        />
      </Card>

      {editing ? (
        <BookshelfFormModal
          shelf={editing.shelf}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      ) : null}
    </div>
  );
}
