import { useCallback, useState } from "react";
import { Alert, Button, Card, Dropdown, Empty, Space, Tag, Typography } from "antd";
import { DownOutlined, FileTextOutlined, PlusOutlined } from "@ant-design/icons";
import { mediaUrl } from "../../api/client";
import { deleteExercise, getLesson, moveExercise } from "../../api/curriculumApi";
import { EXERCISE_TYPES, lessonPages, unitLabel } from "../../domain/textbook";
import useRemote from "../../hooks/useRemote";
import { runAction } from "../../utils/runAction";
import ExerciseCard from "./ExerciseCard";
import ExerciseDrawer from "./ExerciseDrawer";
import ImportLessonModal from "./ImportLessonModal";
import ThematicLoader from "../loader/ThematicLoader";

/** Bài tập và lời giải của một mục. `onChanged` để mục lục cập nhật số bài. */
export default function LessonEditor({ lesson, pdfUrl, canDelete, onChanged }) {
  const { data, error, loading, reload } = useRemote(useCallback(() => getLesson(lesson.id), [lesson.id]));
  const [draft, setDraft] = useState(null); // { type, exercise? }
  const [importing, setImporting] = useState(false);
  const exercises = data?.exercises || [];

  const refresh = () => {
    reload();
    onChanged();
  };
  const finishEditing = () => {
    setDraft(null);
    setImporting(false);
    refresh();
  };

  return (
    <Space direction="vertical" size={12} style={{ width: "100%" }}>
      <Card className="page-card">
        <Typography.Text type="secondary">{unitLabel(lesson.unit)}</Typography.Text>
        <div>
          {lesson.sectionTag ? <Tag color="cyan">{lesson.sectionTag}</Tag> : null}
          <Typography.Title level={4} style={{ display: "inline", margin: 0 }}>
            {lesson.title}
          </Typography.Title>
        </div>
        <Space wrap style={{ marginTop: 12 }}>
          <Dropdown
            menu={{
              items: EXERCISE_TYPES.map(({ value, label }) => ({ key: value, label })),
              onClick: ({ key }) => setDraft({ type: key }),
            }}
          >
            <Button type="primary" icon={<PlusOutlined />}>
              Thêm bài tập <DownOutlined />
            </Button>
          </Dropdown>
          <Button icon={<FileTextOutlined />} onClick={() => setImporting(true)}>
            Nhập nhanh từ văn bản / JSON
          </Button>
          {pdfUrl ? (
            <Typography.Link href={`${mediaUrl(pdfUrl)}#page=${lesson.pdfPage}`} target="_blank" rel="noreferrer">
              Mở trang PDF {lessonPages(lesson)}
            </Typography.Link>
          ) : null}
        </Space>
      </Card>

      {error ? <Alert type="error" showIcon message={error} action={<Button onClick={reload}>Thử lại</Button>} /> : null}
      {loading ? <ThematicLoader label="Đang tải bài tập..." /> : null}
      {data && !exercises.length ? (
        <Card className="page-card">
          <Empty description="Mục này chưa có bài tập nào" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        </Card>
      ) : null}

      {exercises.map((exercise, index) => (
        <ExerciseCard
          key={exercise.id}
          exercise={exercise}
          index={index}
          count={exercises.length}
          canDelete={canDelete}
          onEdit={() => setDraft({ type: exercise.exerciseType, exercise })}
          onMove={async (direction) => {
            if (await runAction(() => moveExercise(exercise.id, direction))) reload();
          }}
          onDelete={async () => {
            if (await runAction(() => deleteExercise(exercise.id), "Đã xóa bài tập")) refresh();
          }}
        />
      ))}

      {draft ? (
        <ExerciseDrawer
          lessonId={lesson.id}
          type={draft.type}
          exercise={draft.exercise}
          onClose={() => setDraft(null)}
          onSaved={finishEditing}
        />
      ) : null}
      {importing ? (
        <ImportLessonModal lessonId={lesson.id} onClose={() => setImporting(false)} onImported={finishEditing} />
      ) : null}
    </Space>
  );
}
