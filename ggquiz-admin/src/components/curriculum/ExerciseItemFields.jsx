import { Button, Col, Form, Input, Row, Select, Space } from "antd";
import { MinusCircleOutlined, PlusOutlined } from "@ant-design/icons";
import { LETTERS, MAX_OPTIONS } from "../../domain/textbook";
import AudioField from "./AudioField";

const { TextArea } = Input;
const AREA = { autoSize: { minRows: 1, maxRows: 8 } };

/** Lựa chọn A, B, C... và đáp án đúng của một câu trắc nghiệm. */
function ChoiceFields({ name }) {
  const form = Form.useFormInstance();
  const options = Form.useWatch(["items", name, "options"], form) || [];
  // Máy chủ bỏ các ô trống ở cuối, nên chỉ mời chọn tới ô cuối cùng có chữ (ít nhất A, B)
  const filled = options.reduce((last, option, index) => (String(option || "").trim() ? index + 1 : last), 0);
  const answerChoices = options.slice(0, Math.max(2, filled));

  return (
    <>
      <Form.List name={[name, "options"]}>
        {(fields, { add, remove }) => (
          <div className="choice-list">
            {fields.map((field, index) => (
              <Space.Compact key={field.key} style={{ width: "100%" }}>
                <span className="choice-letter">{LETTERS[index]}</span>
                <Form.Item name={field.name} noStyle>
                  <Input placeholder={`Lựa chọn ${LETTERS[index]}`} aria-label={`Lựa chọn ${LETTERS[index]}`} />
                </Form.Item>
                {fields.length > 2 ? (
                  <Button icon={<MinusCircleOutlined />} onClick={() => remove(field.name)} aria-label={`Bỏ lựa chọn ${LETTERS[index]}`} />
                ) : null}
              </Space.Compact>
            ))}
            {fields.length < MAX_OPTIONS ? (
              <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => add("")}>
                Thêm lựa chọn
              </Button>
            ) : null}
          </div>
        )}
      </Form.List>
      <Form.Item name={[name, "answer"]} label="Đáp án đúng">
        <Select
          style={{ maxWidth: 220 }}
          options={answerChoices.map((option, index) => ({
            value: LETTERS[index],
            label: option ? `${LETTERS[index]}. ${option}` : LETTERS[index],
          }))}
        />
      </Form.Item>
    </>
  );
}

/** Các ô nhập của một câu (hoặc một dòng hội thoại) theo loại bài tập. */
export default function ExerciseItemFields({ type, name }) {
  if (type === "DIALOGUE_READING") {
    return (
      <>
        <Row gutter={12}>
          <Col xs={24} sm={6}>
            <Form.Item name={[name, "speaker"]} label="Người nói">
              <Input placeholder="Nam" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={18}>
            <Form.Item name={[name, "text"]} label="Câu / đoạn văn">
              <TextArea {...AREA} placeholder="Hi, how are you?" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name={[name, "translation"]} label="Bản dịch tiếng Việt">
          <TextArea {...AREA} placeholder="Chào, bạn khỏe không?" />
        </Form.Item>
        <Form.Item name={[name, "audioUrl"]} label="Âm thanh của câu này" extra="Để trống thì học viên nghe giọng đọc tự động.">
          <AudioField />
        </Form.Item>
      </>
    );
  }

  const question = {
    FILL_BLANK: { label: "Đề bài", placeholder: "I ___ to school every day.", extra: "Gõ ___ (3 dấu gạch dưới) vào chỗ cần điền." },
    MULTIPLE_CHOICE: { label: "Câu hỏi", placeholder: "He ___ a doctor." },
    REWRITE_ESSAY: { label: "Đề bài", placeholder: "I started learning English three years ago." },
  }[type];

  return (
    <>
      <Form.Item name={[name, "question"]} label={question.label} extra={question.extra}>
        <TextArea {...AREA} placeholder={question.placeholder} />
      </Form.Item>
      {type === "MULTIPLE_CHOICE" ? <ChoiceFields name={name} /> : null}
      {type === "REWRITE_ESSAY" ? (
        <Form.Item name={[name, "hint"]} label="Gợi ý (không bắt buộc)">
          <Input placeholder="I have..." />
        </Form.Item>
      ) : null}
      {type === "FILL_BLANK" ? (
        <Form.Item name={[name, "answer"]} label="Đáp án" extra="Nhiều ô trống thì ghi cách nhau bằng dấu |, ví dụ: go | school">
          <Input placeholder="go" />
        </Form.Item>
      ) : null}
      {type === "REWRITE_ESSAY" ? (
        <Form.Item name={[name, "answer"]} label="Đáp án gợi ý">
          <TextArea {...AREA} placeholder="I have learned English for three years." />
        </Form.Item>
      ) : null}
      <Form.Item name={[name, "explanation"]} label="Giải thích">
        <TextArea {...AREA} placeholder="Điểm ngữ pháp, từ vựng cần nhớ" />
      </Form.Item>
    </>
  );
}
