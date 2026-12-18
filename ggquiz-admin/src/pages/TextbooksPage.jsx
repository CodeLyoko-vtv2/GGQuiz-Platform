import { useCallback, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Input, Popconfirm, Select, Space, Switch, Table, Tag, Typography } from "antd";
import { DeleteOutlined, EditOutlined, FileImageOutlined, PlusOutlined } from "@ant-design/icons";
import { useAuth } from "../auth/AuthContext";
import { mediaUrl } from "../api/client";
import { deleteTextbook, listBookshelves, listTextbooks, updateTextbook } from "../api/curriculumApi";
import TextbookFormModal from "../components/curriculum/TextbookFormModal";
import { gradeChoices, gradeFilterOptions, matchesGrade } from "../domain/bookGrades";
import { STATUS_OPTIONS } from "../domain/publishStatus";
import { bookTypeOf } from "../domain/textbook";
import useRemote from "../hooks/useRemote";
import { runAction } from "../utils/runAction";

/** Thẻ "Sách" của trang Hầm ngục cổ ngữ. */
export default function TextbooksPanel() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [params, setParams] = useSearchParams();
  const grade = params.get("grade") || "";
  const q = params.get("q") || "";
  const published = params.get("published") || "";
  const bookshelfId = params.get("shelf") || "";
  const { data, error, loading, reload, setData } = useRemote(
    useCallback(() => listTextbooks({ q, published, bookshelfId }), [q, published, bookshelfId])
  );
  // Khối lớp lọc ngay trên danh sách đã tải: mỗi tên tự nhập có trong đó thành một lựa chọn riêng
  const books = data || [];
  const grades = gradeChoices([...books.map((book) => book.grade), grade]);
  const visible = books.filter((book) => matchesGrade(book, grade));
  const { data: shelves } = useRemote(listBookshelves);
  const [editing, setEditing] = useState(null); // { book } khi đang mở form
  const [busyId, setBusyId] = useState(null);
  const unshelved = books.filter((book) => !book.bookshelfId).length;
  // Chữ đang gõ giữ riêng, chỉ đưa lên địa chỉ khi nhấn Enter; địa chỉ đổi thì ô đổi theo
  const [search, setSearch] = useState(q);
  const [shownQuery, setShownQuery] = useState(q);
  if (shownQuery !== q) {
    setShownQuery(q);
    setSearch(q);
  }

  const filter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const togglePublished = async (book, isPublished) => {
    setBusyId(book.id);
    const ok = await runAction(
      () => updateTextbook(book.id, { isPublished }),
      isPublished ? "Đã công bố sách" : "Đã chuyển sách về bản nháp"
    );
    if (ok) setData((rows) => rows.map((row) => (row.id === book.id ? { ...row, isPublished } : row)));
    setBusyId(null);
  };

  const columns = [
    {
      title: "Bìa",
      width: 76,
      render: (_, book) => (
        <div className="book-thumb">
          {book.coverUrl ? <img src={mediaUrl(book.coverUrl)} alt="" /> : <FileImageOutlined />}
        </div>
      ),
    },
    {
      title: "Tên sách",
      render: (_, book) => (
        <>
          <Link to={`/curriculum/${book.id}`}>
            <strong>{book.title}</strong>
          </Link>
          <div>
            <Typography.Text type="secondary">
              {bookTypeOf(book.subtitle)} · {book.subject}
            </Typography.Text>
          </div>
        </>
      ),
    },
    { title: "Khối", dataIndex: "grade", width: 120 },
    {
      title: "Kệ sách",
      width: 160,
      render: (_, book) =>
        book.bookshelf ? (
          book.bookshelf.title
        ) : (
          // Dữ liệu cũ từ trước khi kệ sách là bắt buộc
          <Button size="small" danger onClick={() => setEditing({ book })}>
            Chọn kệ sách
          </Button>
        ),
    },
    { title: "Mục lục", dataIndex: "unitCount", width: 100, render: (count) => `${count || 0} Unit` },
    {
      title: "PDF",
      width: 90,
      render: (_, book) => (book.pdfUrl ? <Tag color="green">Đã có</Tag> : <Tag>Chưa có</Tag>),
    },
    {
      title: "Công bố",
      width: 100,
      render: (_, book) => (
        <Switch
          checked={book.isPublished}
          loading={busyId === book.id}
          onChange={(checked) => togglePublished(book, checked)}
          aria-label={`Công bố ${book.title}`}
        />
      ),
    },
    {
      title: "",
      width: 260,
      render: (_, book) => (
        <Space>
          <Button type="primary" onClick={() => navigate(`/curriculum/${book.id}`)}>
            Soạn nội dung
          </Button>
          <Button icon={<EditOutlined />} onClick={() => setEditing({ book })} aria-label={`Sửa thông tin ${book.title}`} />
          {isAdmin ? (
            <Popconfirm
              title="Xóa sách này?"
              description="Toàn bộ mục lục và bài tập của sách cũng bị xóa."
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={async () => {
                if (await runAction(() => deleteTextbook(book.id), "Đã xóa sách")) reload();
              }}
            >
              <Button danger icon={<DeleteOutlined />} aria-label={`Xóa ${book.title}`} />
            </Popconfirm>
          ) : null}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Space style={{ width: "100%", justifyContent: "flex-end", marginBottom: 16 }} wrap>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing({ book: null })}>
          Thêm sách
        </Button>
      </Space>

      <Card className="page-card">
        <Space wrap style={{ marginBottom: 16 }}>
          <Select
            style={{ width: 190 }}
            value={grade}
            onChange={(value) => filter("grade", value)}
            aria-label="Lọc theo khối lớp"
            options={gradeFilterOptions(grades)}
          />
          <Select
            style={{ width: 170 }}
            value={published}
            onChange={(value) => filter("published", value)}
            aria-label="Lọc theo trạng thái"
            options={STATUS_OPTIONS}
          />
          <Select
            style={{ width: 200 }}
            value={bookshelfId}
            onChange={(value) => filter("shelf", value)}
            aria-label="Lọc theo kệ sách"
            options={[
              { value: "", label: "Mọi kệ sách" },
              ...(shelves || []).map((shelf) => ({ value: String(shelf.id), label: shelf.title })),
            ]}
          />
          <Input.Search
            style={{ width: 280 }}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            allowClear
            placeholder="Tìm theo tên sách"
            aria-label="Tìm theo tên sách"
            onSearch={(value) => filter("q", value.trim())}
          />
        </Space>

        {unshelved ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            message={`${unshelved} cuốn sách cũ chưa thuộc kệ nào. Bấm “Chọn kệ sách” ở cột Kệ sách để xếp lên kệ.`}
          />
        ) : null}
        {error ? (
          <Alert type="error" showIcon message={error} action={<Button onClick={reload}>Thử lại</Button>} style={{ marginBottom: 16 }} />
        ) : null}
        <Table
          rowKey="id"
          loading={loading}
          dataSource={visible}
          columns={columns}
          pagination={{ pageSize: 10, hideOnSinglePage: true }}
          scroll={{ x: 1060 }}
          locale={{ emptyText: grade || q || published || bookshelfId ? "Không có sách phù hợp" : "Chưa có sách nào. Bấm “Thêm sách” để bắt đầu." }}
        />
      </Card>

      {editing ? (
        <TextbookFormModal
          book={editing.book}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            // Sách mới thì vào luôn trang soạn mục lục
            if (!editing.book) navigate(`/curriculum/${saved.id}`);
            else reload();
          }}
        />
      ) : null}
    </div>
  );
}
