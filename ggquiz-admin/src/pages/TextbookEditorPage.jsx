import { useCallback, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Alert, Button, Card, Col, Empty, Row, Space, Switch, Tag, Typography } from "antd";
import { ArrowLeftOutlined, EditOutlined, FilePdfOutlined } from "@ant-design/icons";
import { useAuth } from "../auth/AuthContext";
import { mediaUrl } from "../api/client";
import { deleteLesson, deleteUnit, getTextbook, moveLesson, moveUnit, updateTextbook } from "../api/curriculumApi";
import LessonEditor from "../components/curriculum/LessonEditor";
import TextbookFormModal from "../components/curriculum/TextbookFormModal";
import TocNodeModal from "../components/curriculum/TocNodeModal";
import TocPanel from "../components/curriculum/TocPanel";
import { findLesson, suggestLesson, suggestUnit } from "../domain/textbook";
import useRemote from "../hooks/useRemote";
import { runAction } from "../utils/runAction";
import ThematicLoader from "../components/loader/ThematicLoader";

const MOVE = { unit: moveUnit, lesson: moveLesson };
const REMOVE = { unit: deleteUnit, lesson: deleteLesson };

function Editor({ bookId }) {
  const { isAdmin } = useAuth();
  const [params, setParams] = useSearchParams();
  const { data: book, error, reload } = useRemote(useCallback(() => getTextbook(bookId), [bookId]));
  const [editingInfo, setEditingInfo] = useState(false);
  const [node, setNode] = useState(null); // Unit / mục đang thêm hoặc sửa
  const [publishing, setPublishing] = useState(false);
  const selected = findLesson(book, Number(params.get("lesson")));

  const select = (lessonId) => setParams(lessonId ? { lesson: String(lessonId) } : {}, { replace: true });

  const togglePublished = async (isPublished) => {
    setPublishing(true);
    const ok = await runAction(
      () => updateTextbook(book.id, { isPublished }),
      isPublished ? "Đã công bố sách" : "Đã chuyển sách về bản nháp"
    );
    if (ok) reload();
    setPublishing(false);
  };

  if (!book) {
    return error ? (
      <Alert
        type="error"
        showIcon
        message={error}
        action={
          <Space>
            <Button onClick={reload}>Thử lại</Button>
            <Link to="/curriculum?tab=books">Về danh sách sách</Link>
          </Space>
        }
      />
    ) : (
      <ThematicLoader label="Đang tải sách điện tử..." />
    );
  }

  return (
    <div>
      <Space wrap style={{ width: "100%", justifyContent: "space-between", marginBottom: 16 }}>
        <Space wrap>
          <Link to="/curriculum?tab=books">
            <Button icon={<ArrowLeftOutlined />}>Danh sách sách</Button>
          </Link>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {book.title}
          </Typography.Title>
          <Tag>{book.subtitle}</Tag>
          <Tag color="cyan">{book.grade}</Tag>
        </Space>
        <Space wrap>
          <Switch
            checked={book.isPublished}
            loading={publishing}
            checkedChildren="Công bố"
            unCheckedChildren="Bản nháp"
            onChange={togglePublished}
            aria-label="Công bố sách"
          />
          {book.pdfUrl ? (
            <Button icon={<FilePdfOutlined />} href={mediaUrl(book.pdfUrl)} target="_blank" rel="noreferrer">
              Mở PDF
            </Button>
          ) : null}
          <Button icon={<EditOutlined />} onClick={() => setEditingInfo(true)}>
            Sửa thông tin
          </Button>
        </Space>
      </Space>

      {!book.pdfUrl ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Sách chưa có tệp PDF. Học viên chỉ xem được phần lời giải cho tới khi bạn tải PDF lên."
        />
      ) : null}

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10} xl={8}>
          <TocPanel
            units={book.units}
            selectedLessonId={selected?.id}
            canDelete={isAdmin}
            onSelect={select}
            onAddUnit={() => setNode({ kind: "unit", initial: suggestUnit(book.units) })}
            onAddLesson={(unit) => setNode({ kind: "lesson", unit, initial: suggestLesson(unit) })}
            onEdit={(kind, record, unit) => setNode({ kind, record, unit })}
            onMove={async (kind, record, direction) => {
              if (await runAction(() => MOVE[kind](record.id, direction))) reload();
            }}
            onDelete={async (kind, record) => {
              if (await runAction(() => REMOVE[kind](record.id), "Đã xóa")) reload();
            }}
          />
        </Col>
        <Col xs={24} lg={14} xl={16}>
          {selected ? (
            <LessonEditor key={selected.id} lesson={selected} pdfUrl={book.pdfUrl} canDelete={isAdmin} onChanged={reload} />
          ) : (
            <Card className="page-card">
              <Empty description="Chọn một mục ở mục lục để soạn bài tập và lời giải" />
            </Card>
          )}
        </Col>
      </Row>

      {node ? (
        <TocNodeModal
          bookId={book.id}
          node={node}
          onClose={() => setNode(null)}
          onSaved={(createdLesson) => {
            setNode(null);
            if (createdLesson) select(createdLesson.id);
            reload();
          }}
        />
      ) : null}
      {editingInfo ? (
        <TextbookFormModal
          book={book}
          onClose={() => setEditingInfo(false)}
          onSaved={() => {
            setEditingInfo(false);
            reload();
          }}
        />
      ) : null}
    </div>
  );
}

export default function TextbookEditorPage() {
  const { id } = useParams();
  return <Editor key={id} bookId={id} />;
}
