import { useState } from "react";
import { Button, Card, Drawer, Form, Input, Modal, Space, message } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { getApiErrorMessage } from "../../api/client";
import { createExercises, updateExercise } from "../../api/curriculumApi";
import { emptyItem, exerciseTypeInfo } from "../../domain/textbook";
import AudioField from "./AudioField";
import ExerciseItemFields from "./ExerciseItemFields";

/** Soạn một bài tập. `exercise` rỗng là thêm mới loại `type`. */
export default function ExerciseDrawer({ lessonId, exercise, type, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [modal, contextHolder] = Modal.useModal();
  const dialogue = type === "DIALOGUE_READING";
  const noun = dialogue ? "dòng" : "câu";

  // Đóng nhầm không được mất phần đang soạn
  const close = () => {
    if (!dirty) {
      onClose();
      return;
    }
    modal.confirm({
      title: "Bỏ các thay đổi chưa lưu?",
      okText: "Bỏ thay đổi",
      cancelText: "Soạn tiếp",
      okButtonProps: { danger: true },
      onOk: onClose,
    });
  };

  const submit = async (values) => {
    setSaving(true);
    try {
      const payload = {
        exerciseType: type,
        instruction: values.instruction || "",
        audioUrl: values.audioUrl || "",
        items: values.items || [],
      };
      if (exercise) await updateExercise(exercise.id, payload);
      else await createExercises(lessonId, payload);
      message.success("Đã lưu bài tập");
      onSaved();
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open
      width={720}
      title={`${exercise ? "Sửa" : "Thêm"} bài: ${exerciseTypeInfo(type).label}`}
      maskClosable={false}
      onClose={close}
      extra={
        <Space>
          <Button onClick={close}>Hủy</Button>
          <Button type="primary" loading={saving} onClick={form.submit}>
            Lưu bài tập
          </Button>
        </Space>
      }
    >
      {contextHolder}
      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        onValuesChange={() => setDirty(true)}
        initialValues={{
          instruction: exercise?.instruction || "",
          audioUrl: exercise?.audioUrl || "",
          items: exercise ? exercise.items.map((item) => ({ ...emptyItem(type), ...item })) : [emptyItem(type)],
        }}
      >
        <Form.Item name="instruction" label="Yêu cầu đề bài">
          <Input placeholder={dialogue ? "Listen and read." : "Fill in each blank."} maxLength={1000} />
        </Form.Item>
        {dialogue ? (
          <Form.Item name="audioUrl" label="Âm thanh cả bài" extra="Có tệp thì nút “Nghe cả bài” phát tệp này.">
            <AudioField />
          </Form.Item>
        ) : null}

        <Form.List name="items">
          {(fields, { add, remove, move }) => (
            <Space direction="vertical" size={12} style={{ width: "100%" }}>
              {fields.map((field, index) => (
                <Card
                  key={field.key}
                  size="small"
                  className="page-card"
                  title={`${dialogue ? "Dòng" : "Câu"} ${index + 1}`}
                  extra={
                    <Space size={0}>
                      <Button type="text" icon={<ArrowUpOutlined />} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label={`Chuyển ${noun} lên`} />
                      <Button
                        type="text"
                        icon={<ArrowDownOutlined />}
                        disabled={index === fields.length - 1}
                        onClick={() => move(index, index + 1)}
                        aria-label={`Chuyển ${noun} xuống`}
                      />
                      <Button type="text" danger icon={<DeleteOutlined />} disabled={fields.length === 1} onClick={() => remove(field.name)} aria-label={`Xóa ${noun}`} />
                    </Space>
                  }
                >
                  <ExerciseItemFields type={type} name={field.name} />
                </Card>
              ))}
              <Button type="dashed" block icon={<PlusOutlined />} onClick={() => add(emptyItem(type))}>
                Thêm {noun}
              </Button>
            </Space>
          )}
        </Form.List>
      </Form>
    </Drawer>
  );
}
