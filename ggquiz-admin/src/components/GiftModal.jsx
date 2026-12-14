import { useState } from "react";
import { Col, Form, Input, InputNumber, Modal, Row, message } from "antd";
import api, { getApiErrorMessage } from "../api/client";

const CHESTS = [
  { name: "day5", label: "Rương 5 Ngày" },
  { name: "day12", label: "Rương 12 Ngày" },
  { name: "day21", label: "Rương 21 Ngày" },
  { name: "birthday", label: "Rương Sinh Nhật" },
];

/** Tặng GGCoin, mảnh chìa khóa hoặc rương cho một người dùng; cộng ngay. */
export default function GiftModal({ user, onClose, onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const submit = async (values) => {
    const chests = Object.fromEntries(CHESTS.map(({ name }) => [name, values[name] || 0]));
    const body = { coin: values.coin || 0, shards: values.shards || 0, chests, note: values.note || "" };
    if (!body.coin && !body.shards && !Object.values(chests).some(Boolean)) {
      message.warning("Nhập ít nhất một phần quà");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/admin/users/${user.id}/gift`, body);
      message.success(`Đã tặng quà cho @${user.username}`);
      onDone();
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      title={`Tặng GGCoin cho @${user.username}`}
      okText="Tặng"
      cancelText="Hủy"
      maskClosable={false}
      confirmLoading={saving}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form form={form} layout="vertical" onFinish={submit} initialValues={{ coin: 0, shards: 0 }}>
        <Row gutter={12}>
          <Col span={12}>
            <Form.Item name="coin" label="Số GGCoin">
              <InputNumber min={0} max={1000000} precision={0} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="shards" label="Mảnh Chìa Khóa">
              <InputNumber min={0} max={1000} precision={0} style={{ width: "100%" }} />
            </Form.Item>
          </Col>
          {CHESTS.map(({ name, label }) => (
            <Col key={name} span={12}>
              <Form.Item name={name} label={label}>
                <InputNumber min={0} max={20} precision={0} placeholder="0" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          ))}
        </Row>
        <Form.Item name="note" label="Lý do (người nhận sẽ thấy)">
          <Input.TextArea maxLength={300} rows={2} placeholder="Đền bù, thưởng sự kiện..." />
        </Form.Item>
      </Form>
    </Modal>
  );
}
