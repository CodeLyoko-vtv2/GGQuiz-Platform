import { useState } from "react";
import { AutoComplete, Col, Form, Input, InputNumber, Modal, Row, message } from "antd";
import { getApiErrorMessage } from "../../api/client";
import { createLesson, createUnit, updateLesson, updateUnit } from "../../api/curriculumApi";
import { SECTION_TAGS } from "../../domain/textbook";

const PAGE_RULES = [{ required: true, message: "Nhập số trang trong tệp PDF" }];

// "Đến trang" để trống được; đã nhập thì không đứng trước "Từ trang"
const endPageRule = ({ getFieldValue }) => ({
  validator: (_, value) =>
    value == null || value >= (getFieldValue("pdfPage") ?? 1)
      ? Promise.resolve()
      : Promise.reject(new Error("Không được nhỏ hơn “Từ trang PDF”")),
});

/**
 * Thêm hoặc sửa một Unit / một mục. `node`: { kind: "unit" | "lesson", record?, unit?, initial? };
 * có `record` là sửa.
 */
export default function TocNodeModal({ bookId, node, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const { kind, record, unit, initial } = node;
  const isUnit = kind === "unit";

  const submit = async (values) => {
    setSaving(true);
    try {
      let createdLesson = null;
      let savedLesson = null;
      if (isUnit) {
        if (record) await updateUnit(record.id, values);
        else await createUnit(bookId, values);
      } else if (record) savedLesson = (await updateLesson(record.id, values)).lesson;
      else savedLesson = createdLesson = await createLesson(unit.id, values);

      // Máy chủ chưa khởi động lại thì bỏ qua trường mới mà không báo lỗi
      if (values.pdfEndPage != null && savedLesson && savedLesson.pdfEndPage === undefined) {
        message.warning("Chưa lưu được “Đến trang PDF”: hãy khởi động lại backend rồi lưu lại.", 8);
      } else message.success("Đã lưu");
      onSaved(createdLesson);
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const noun = isUnit ? "Unit" : `mục trong ${unit.code}`;

  return (
    <Modal
      open
      title={record ? `Sửa ${noun}` : `Thêm ${noun}`}
      okText="Lưu"
      cancelText="Hủy"
      confirmLoading={saving}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form form={form} layout="vertical" onFinish={submit} initialValues={record || initial}>
        {isUnit ? (
          <>
            <Form.Item name="code" label="Mã" rules={[{ required: true, whitespace: true, message: "Ví dụ Unit 1, REVIEW 1" }]}>
              <Input placeholder="Unit 1 hoặc REVIEW 1" maxLength={40} />
            </Form.Item>
            <Form.Item name="title" label="Tên Unit">
              <Input placeholder="My new school" maxLength={200} />
            </Form.Item>
            <Form.Item name="startPage" label="Trang bắt đầu trong PDF" rules={PAGE_RULES}>
              <InputNumber min={1} max={5000} precision={0} />
            </Form.Item>
          </>
        ) : (
          <>
            <Form.Item name="sectionTag" label="Nhãn phần">
              <AutoComplete
                options={SECTION_TAGS.map((value) => ({ value, label: value }))}
                placeholder="GETTING STARTED"
                maxLength={60}
              />
            </Form.Item>
            <Form.Item name="title" label="Tên mục" rules={[{ required: true, whitespace: true, message: "Nhập tên mục" }]}>
              <Input placeholder="A special day" maxLength={200} />
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="pdfPage" label="Từ trang PDF" rules={PAGE_RULES}>
                  <InputNumber min={1} max={5000} precision={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="pdfEndPage"
                  label="Đến trang PDF"
                  dependencies={["pdfPage"]}
                  rules={[endPageRule]}
                  extra="Để trống nếu mục này chỉ nằm gọn trong trang bắt đầu"
                >
                  <InputNumber min={1} max={5000} precision={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
            </Row>
          </>
        )}
      </Form>
    </Modal>
  );
}
