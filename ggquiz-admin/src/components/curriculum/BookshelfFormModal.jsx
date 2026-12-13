import { useState } from "react";
import { Button, Form, Input, Modal, Space, Switch, Upload, message } from "antd";
import { PictureOutlined, UploadOutlined } from "@ant-design/icons";
import { getApiErrorMessage, mediaUrl, uploadAdminFile } from "../../api/client";
import { createBookshelf, updateBookshelf } from "../../api/curriculumApi";

/** Thêm hoặc sửa kệ sách: ảnh bìa, tên, mô tả ngắn. `shelf` rỗng là thêm mới. */
export default function BookshelfFormModal({ shelf, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState(shelf?.thumbnailUrl || "");

  const upload = async (file) => {
    setUploading(true);
    try {
      const { url } = await uploadAdminFile("cover", file);
      setThumbnailUrl(url);
      message.success("Đã tải ảnh bìa kệ");
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values, thumbnailUrl };
      if (shelf) await updateBookshelf(shelf.id, payload);
      else await createBookshelf(payload);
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
      okButtonProps={{ disabled: uploading }}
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
        <Form.Item label="Thumbnail kệ sách" extra="Ảnh ngang (khoảng 16:10). Để trống thì web dùng hình minh họa có sẵn.">
          <Space align="start">
            <div className="book-thumb book-thumb-shelf">
              {thumbnailUrl ? <img src={mediaUrl(thumbnailUrl)} alt="Ảnh bìa kệ" /> : <PictureOutlined />}
            </div>
            <Space direction="vertical">
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={(file) => {
                  upload(file);
                  return false;
                }}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  Tải ảnh bìa kệ
                </Button>
              </Upload>
              {thumbnailUrl ? (
                <Button type="text" danger onClick={() => setThumbnailUrl("")}>
                  Gỡ ảnh
                </Button>
              ) : null}
            </Space>
          </Space>
        </Form.Item>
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
