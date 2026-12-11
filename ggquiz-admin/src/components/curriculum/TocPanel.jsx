import { Button, Card, Empty, Popconfirm, Tag, Tooltip } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from "@ant-design/icons";
import { lessonPages } from "../../domain/textbook";

function IconAction({ title, icon, ...props }) {
  return (
    <Tooltip title={title}>
      <Button type="text" size="small" icon={icon} aria-label={title} {...props} />
    </Tooltip>
  );
}

/** Các nút đổi thứ tự, sửa, xóa của một Unit hoặc một mục. */
function NodeActions({ name, index, count, onMove, onEdit, onDelete, canDelete, children }) {
  return (
    <span className="toc-actions">
      <IconAction title={`Chuyển ${name} lên`} icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => onMove("up")} />
      <IconAction
        title={`Chuyển ${name} xuống`}
        icon={<ArrowDownOutlined />}
        disabled={index === count - 1}
        onClick={() => onMove("down")}
      />
      <IconAction title={`Sửa ${name}`} icon={<EditOutlined />} onClick={onEdit} />
      {children}
      {canDelete ? (
        <Popconfirm
          title={`Xóa ${name} này?`}
          description="Nội dung bên trong cũng bị xóa."
          okText="Xóa"
          cancelText="Hủy"
          okButtonProps={{ danger: true }}
          onConfirm={onDelete}
        >
          <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={`Xóa ${name}`} />
        </Popconfirm>
      ) : null}
    </span>
  );
}

/** Mục lục để biên soạn: Unit / REVIEW và các mục bên trong; bấm một mục để soạn bài tập. */
export default function TocPanel({ units, selectedLessonId, canDelete, onSelect, onAddUnit, onAddLesson, onEdit, onMove, onDelete }) {
  return (
    <Card
      className="page-card toc-card"
      title="Mục lục"
      extra={
        <Button icon={<PlusOutlined />} onClick={onAddUnit}>
          Thêm Unit
        </Button>
      }
    >
      {units.length ? null : (
        <Empty description="Chưa có Unit nào. Thêm Unit 1 để bắt đầu soạn mục lục." image={Empty.PRESENTED_IMAGE_SIMPLE} />
      )}
      {units.map((unit, unitIndex) => (
        <section key={unit.id} className="toc-unit" aria-label={unit.code}>
          <div className="toc-row toc-row-unit">
            <div className="toc-name">
              <strong>{unit.code}</strong>
              {unit.title ? `: ${unit.title}` : ""}
              <span className="toc-page">tr. {unit.startPage}</span>
            </div>
            <NodeActions
              name={unit.code}
              index={unitIndex}
              count={units.length}
              canDelete={canDelete}
              onMove={(direction) => onMove("unit", unit, direction)}
              onEdit={() => onEdit("unit", unit)}
              onDelete={() => onDelete("unit", unit)}
            >
              <IconAction title={`Thêm mục vào ${unit.code}`} icon={<PlusOutlined />} onClick={() => onAddLesson(unit)} />
            </NodeActions>
          </div>
          {unit.lessons.map((lesson, lessonIndex) => (
            <div
              key={lesson.id}
              className={`toc-row toc-row-lesson${lesson.id === selectedLessonId ? " is-active" : ""}`}
            >
              <button
                type="button"
                className="toc-name"
                aria-current={lesson.id === selectedLessonId ? "true" : undefined}
                onClick={() => onSelect(lesson.id)}
              >
                {lesson.sectionTag ? <span className="toc-tag">{lesson.sectionTag}</span> : null}
                {lesson.title}
                <span className="toc-page">tr. {lessonPages(lesson)}</span>
                {lesson.exerciseCount ? <Tag className="toc-count">{lesson.exerciseCount} bài</Tag> : null}
              </button>
              <NodeActions
                name="mục"
                index={lessonIndex}
                count={unit.lessons.length}
                canDelete={canDelete}
                onMove={(direction) => onMove("lesson", lesson, direction)}
                onEdit={() => onEdit("lesson", lesson, unit)}
                onDelete={() => onDelete("lesson", lesson)}
              />
            </div>
          ))}
        </section>
      ))}
    </Card>
  );
}
