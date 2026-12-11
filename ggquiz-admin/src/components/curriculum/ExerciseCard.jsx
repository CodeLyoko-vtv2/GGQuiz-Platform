import { Button, Card, Popconfirm, Space, Tag, Tooltip } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, EditOutlined, SoundOutlined } from "@ant-design/icons";
import { answerText, exerciseTypeInfo, itemSummary } from "../../domain/textbook";

/** Xem trước một bài tập đã soạn, kèm đổi thứ tự, sửa, xóa. */
export default function ExerciseCard({ exercise, index, count, canDelete, onEdit, onMove, onDelete }) {
  const type = exerciseTypeInfo(exercise.exerciseType);
  const dialogue = exercise.exerciseType === "DIALOGUE_READING";

  return (
    <Card
      className="page-card"
      size="small"
      title={
        <Space>
          <span className="exercise-number">{index + 1}</span>
          <Tag color={type.color}>{type.label}</Tag>
          {exercise.audioUrl ? (
            <Tag icon={<SoundOutlined />} color="green">
              Có âm thanh
            </Tag>
          ) : null}
        </Space>
      }
      extra={
        <Space size={0}>
          <Tooltip title="Chuyển lên">
            <Button type="text" icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => onMove("up")} aria-label="Chuyển bài lên" />
          </Tooltip>
          <Tooltip title="Chuyển xuống">
            <Button
              type="text"
              icon={<ArrowDownOutlined />}
              disabled={index === count - 1}
              onClick={() => onMove("down")}
              aria-label="Chuyển bài xuống"
            />
          </Tooltip>
          <Button type="text" icon={<EditOutlined />} onClick={onEdit}>
            Sửa
          </Button>
          {canDelete ? (
            <Popconfirm title="Xóa bài tập này?" okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }} onConfirm={onDelete}>
              <Button type="text" danger icon={<DeleteOutlined />} aria-label="Xóa bài tập" />
            </Popconfirm>
          ) : null}
        </Space>
      }
    >
      {exercise.instruction ? <p className="exercise-instruction">{exercise.instruction}</p> : null}
      <ol className="exercise-items">
        {exercise.items.map((item, position) => (
          <li key={position}>
            <div className="exercise-line">{itemSummary(exercise.exerciseType, item)}</div>
            {answerText(exercise.exerciseType, item) ? (
              <div className={dialogue ? "exercise-translation" : "exercise-answer"}>
                {dialogue ? "" : "✓ "}
                {answerText(exercise.exerciseType, item)}
              </div>
            ) : null}
          </li>
        ))}
      </ol>
    </Card>
  );
}
