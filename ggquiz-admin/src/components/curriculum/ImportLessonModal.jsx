import { useMemo, useState } from "react";
import { Alert, Button, Input, Modal, Space, Tag, Typography, message } from "antd";
import { getApiErrorMessage } from "../../api/client";
import { createExercises } from "../../api/curriculumApi";
import { exerciseTypeInfo, itemSummary } from "../../domain/textbook";
import { IMPORT_EXAMPLE, parseLesson } from "../../utils/lessonImport";

/** "Nhập nhanh từ văn bản / JSON": dán cả bài, xem trước rồi thêm một lượt. */
export default function ImportLessonModal({ lessonId, onClose, onImported }) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");
  const { exercises, errors } = useMemo(() => parseLesson(text), [text]);
  const ready = exercises.length > 0 && !errors.length;

  const change = (value) => {
    setText(value);
    setServerError("");
  };

  const submit = async () => {
    setSaving(true);
    try {
      await createExercises(lessonId, { exercises });
      message.success(`Đã thêm ${exercises.length} bài tập`);
      onImported();
    } catch (error) {
      setServerError(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      width={760}
      title="Nhập nhanh từ văn bản / JSON"
      okText={ready ? `Thêm ${exercises.length} bài tập` : "Thêm bài tập"}
      cancelText="Hủy"
      maskClosable={false}
      confirmLoading={saving}
      okButtonProps={{ disabled: !ready }}
      onOk={submit}
      onCancel={onClose}
    >
      <Space direction="vertical" size={12} style={{ width: "100%" }}>
        <Typography.Text type="secondary">
          Mỗi bài mở đầu bằng <code># LOẠI | yêu cầu đề</code> (HỘI THOẠI, ĐIỀN TỪ, TRẮC NGHIỆM, VIẾT LẠI).
          Đáp án bắt đầu bằng <code>=</code>, giải thích hoặc bản dịch bằng <code>&gt;</code>, gợi ý bằng{" "}
          <code>~</code>. Cũng nhận JSON.
        </Typography.Text>
        <Button size="small" onClick={() => change(IMPORT_EXAMPLE)} disabled={Boolean(text.trim())}>
          Chèn ví dụ
        </Button>
        <Input.TextArea
          aria-label="Nội dung cần nhập"
          value={text}
          onChange={(event) => change(event.target.value)}
          autoSize={{ minRows: 10, maxRows: 18 }}
          placeholder={"# ĐIỀN TỪ | Fill in each blank.\n1. I ___ to school every day.\n= go"}
          style={{ fontFamily: "Consolas, monospace" }}
        />

        {errors.length ? (
          <Alert
            type="error"
            showIcon
            message="Chưa đọc được nội dung"
            description={
              <ul className="import-errors">
                {errors.slice(0, 8).map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            }
          />
        ) : null}
        {serverError ? <Alert type="error" showIcon message={serverError} /> : null}

        {ready ? (
          <div className="import-preview">
            {exercises.map((exercise, index) => (
              <div key={index}>
                <Space wrap>
                  <Tag color={exerciseTypeInfo(exercise.exerciseType).color}>
                    {exerciseTypeInfo(exercise.exerciseType).label}
                  </Tag>
                  <strong>{exercise.instruction || "(không có yêu cầu đề)"}</strong>
                  <Typography.Text type="secondary">{exercise.items.length} câu</Typography.Text>
                </Space>
                <div className="exercise-translation">{itemSummary(exercise.exerciseType, exercise.items[0] || {})}</div>
              </div>
            ))}
          </div>
        ) : null}
      </Space>
    </Modal>
  );
}
