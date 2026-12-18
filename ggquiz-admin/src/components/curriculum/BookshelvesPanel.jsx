import { useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Button, Card, Input, Popconfirm, Select, Space, Switch, Table, Typography } from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { useAuth } from "../../auth/AuthContext";
import { deleteBookshelf, listBookshelves, moveBookshelf, updateBookshelf } from "../../api/curriculumApi";
import useRemote from "../../hooks/useRemote";
import { runAction } from "../../utils/runAction";
import { matchesText } from "../../utils/textSearch";
import { STATUS_OPTIONS, matchesStatus } from "../../domain/publishStatus";
import BookshelfFormModal from "./BookshelfFormModal";

/** Thẻ "Kệ sách": tạo, sửa, xóa, sắp thứ tự và bật/tắt công bố. */
export default function BookshelvesPanel() {
  const { isAdmin } = useAuth();
  const { data, error, loading, reload } = useRemote(listBookshelves);
  const [editing, setEditing] = useState(null); // { shelf } khi đang mở form
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const allShelves = data || [];
  const filtered = Boolean(query.trim() || status);
  const shelves = allShelves.filter((shelf) => matchesText(shelf.title, query) && matchesStatus(shelf.isPublished, status));

  // Khóa hàng đang xử lý để bấm liên tiếp không gửi chồng thao tác
  const run = async (shelf, action, success) => {
    setBusyId(shelf.id);
    if (await runAction(action, success)) reload();
    setBusyId(null);
  };

  const columns = [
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
      title: "Sách",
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
            disabled={filtered || index === 0 || busyId !== null}
            onClick={() => run(shelf, () => moveBookshelf(shelf.id, "up"))}
            aria-label={`Đưa ${shelf.title} lên trên`}
          />
          <Button
            icon={<ArrowDownOutlined />}
            disabled={filtered || index === shelves.length - 1 || busyId !== null}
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
              description={
                shelf.bookCount
                  ? `Kệ còn ${shelf.bookCount} cuốn sách: hãy chuyển sách sang kệ khác trước.`
                  : "Kệ đang trống, xóa xong không hoàn tác được."
              }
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
        <Typography.Text type="secondary">Kệ đang ẩn thì cả kệ và sách trên kệ không hiện ở Hầm ngục cổ ngữ.</Typography.Text>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ shelf: null })}>
          Tạo kệ mới
        </Button>
      </Space>

      <Card className="page-card">
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search
            style={{ width: 280 }}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            allowClear
            placeholder="Tìm theo tên kệ sách"
            aria-label="Tìm theo tên kệ sách"
          />
          <Select
            style={{ width: 170 }}
            value={status}
            onChange={setStatus}
            aria-label="Lọc theo trạng thái"
            options={STATUS_OPTIONS}
          />
          {filtered ? (
            <Typography.Text type="secondary">Bỏ lọc để sắp lại thứ tự kệ.</Typography.Text>
          ) : null}
        </Space>
        {error ? (
          <Alert type="error" showIcon message={error} action={<Button onClick={reload}>Thử lại</Button>} style={{ marginBottom: 16 }} />
        ) : null}
        <Table
          rowKey="id"
          loading={loading}
          dataSource={shelves}
          columns={columns}
          pagination={false}
          scroll={{ x: 680 }}
          locale={{
            emptyText: filtered ? "Không có kệ sách phù hợp" : "Chưa có kệ sách nào. Bấm “Tạo kệ mới” để bắt đầu.",
          }}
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
