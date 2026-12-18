import { useState } from "react";
import { Form, Input, Modal, Switch, message } from "antd";
import { getApiErrorMessage } from "../../api/client";
import { createBookshelf, updateBookshelf } from "../../api/curriculumApi";

/** Thêm hoặc sửa kệ sách: tên, mô tả ngắn. `shelf` rỗng là thêm mới. */
export default function BookshelfFormModal({ shelf, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const submit = async (values) => {
    setSaving(true);
    try {
      if (shelf) await updateBookshelf(shelf.id, values);
      else await createBookshelf(values);
      message.success("Đã lưu kệ sách");
      onSaved();
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={shelf ? "Sửa kệ sách" : "Tạo kệ mới"}
      okText="Lưu"
      cancelText="Hủy"
      maskClosable={false}
      confirmLoading={saving}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        initialValues={{
          title: shelf?.title || "",
          description: shelf?.description || "",
          isPublished: Boolean(shelf?.isPublished),
        }}
      >
        <Form.Item name="title" label="Tên kệ" rules={[{ required: true, whitespace: true, message: "Nhập tên kệ" }]}>
          <Input placeholder="Tủ sách Tiếng Anh THCS" maxLength={120} showCount />
        </Form.Item>
        <Form.Item name="description" label="Mô tả ngắn">
          <Input.TextArea rows={3} maxLength={500} showCount placeholder="Kệ này gồm những sách gì, dành cho ai" />
        </Form.Item>
        <Form.Item name="isPublished" label="Công bố cho học viên" valuePropName="checked">
          <Switch checkedChildren="Công bố" unCheckedChildren="Đang ẩn" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
