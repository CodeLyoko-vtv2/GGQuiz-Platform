import { useState } from "react";
import { AutoComplete, Button, Col, Form, Input, InputNumber, Modal, Row, Select, Space, Switch, Typography, Upload, message } from "antd";
import { FilePdfOutlined, PictureOutlined, UploadOutlined } from "@ant-design/icons";
import { getApiErrorMessage, mediaUrl, uploadAdminFile } from "../../api/client";
import { createTextbook, listBookshelves, updateTextbook } from "../../api/curriculumApi";
import { BOOK_TYPES, GRADES, SUBJECTS } from "../../domain/textbook";
import { countPdfPages } from "../../utils/pdfPages";
import useRemote from "../../hooks/useRemote";
import ThematicLoader from "../loader/ThematicLoader";

const asOptions = (list) => list.map((value) => ({ value, label: value }));

/** Thêm hoặc sửa thông tin sách, tải ảnh bìa và tệp PDF. `book` rỗng là thêm mới. */
export default function TextbookFormModal({ book, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [coverUrl, setCoverUrl] = useState(book?.coverUrl || "");
  const [pdfUrl, setPdfUrl] = useState(book?.pdfUrl || "");
  const [totalPages, setTotalPages] = useState(book?.totalPages || 0);
  const shelves = useRemote(listBookshelves);

  const upload = async (kind, file) => {
    setUploading(kind);
    try {
      const { url } = await uploadAdminFile(kind, file);
      (kind === "pdf" ? setPdfUrl : setCoverUrl)(url);
      if (kind === "pdf") {
        // Không đếm được thì người biên soạn tự nhập số trang
        const pages = await countPdfPages(file).catch(() => 0);
        if (pages) setTotalPages(pages);
      }
      message.success(kind === "pdf" ? "Đã tải tệp PDF" : "Đã tải ảnh bìa");
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setUploading("");
    }
  };

  const uploadProps = (kind, accept) => ({
    accept,
    showUploadList: false,
    beforeUpload: (file) => {
      upload(kind, file);
      return false;
    },
  });

  const submit = async (values) => {
    setSaving(true);
    try {
      const payload = { ...values, bookshelfId: values.bookshelfId ?? null, coverUrl, pdfUrl, totalPages };
      const saved = book ? (await updateTextbook(book.id, payload)).textbook : await createTextbook(payload);
      message.success("Đã lưu sách");
      onSaved(saved);
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      width={640}
      title={book ? "Sửa thông tin sách" : "Thêm sách"}
      okText="Lưu"
      cancelText="Hủy"
      maskClosable={false}
      confirmLoading={saving}
      okButtonProps={{ disabled: Boolean(uploading) }}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={submit}
        initialValues={{
          title: book?.title || "",
          subtitle: book?.subtitle || BOOK_TYPES[0],
          grade: book?.grade || "Lớp 10",
          subject: book?.subject || SUBJECTS[0],
          isPublished: Boolean(book?.isPublished),
          bookshelfId: book?.bookshelfId ?? undefined,
        }}
      >
        <Form.Item name="title" label="Tên sách" rules={[{ required: true, whitespace: true, message: "Nhập tên sách" }]}>
          <Input placeholder="Tiếng Anh 9 - Global Success" maxLength={200} />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={8}>
            <Form.Item name="subtitle" label="Loại sách">
              <Select options={asOptions(BOOK_TYPES)} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="grade" label="Khối lớp">
              <Select options={asOptions(GRADES)} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="subject" label="Môn học" rules={[{ required: true, whitespace: true, message: "Nhập môn học" }]}>
              <AutoComplete options={asOptions(SUBJECTS)} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="bookshelfId"
          label="Thuộc Kệ sách"
          extra={shelves.error ? shelves.error : "Để trống thì sách nằm ở mục “Sách chưa xếp kệ”."}
          validateStatus={shelves.error ? "error" : undefined}
        >
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            suffixIcon={shelves.loading ? <ThematicLoader size="inline" /> : undefined}
            placeholder="Chọn kệ sách"
            options={(shelves.data || []).map((shelf) => ({
              value: shelf.id,
              label: shelf.isPublished ? shelf.title : `${shelf.title} (đang ẩn)`,
            }))}
          />
        </Form.Item>

        <Form.Item label="Ảnh bìa">
          <Space align="start">
            <div className="book-thumb book-thumb-large">
              {coverUrl ? <img src={mediaUrl(coverUrl)} alt="Ảnh bìa" /> : <PictureOutlined />}
            </div>
            <Space direction="vertical">
              <Upload {...uploadProps("cover", "image/*")}>
                <Button icon={<UploadOutlined />} loading={uploading === "cover"}>
                  Tải ảnh bìa
                </Button>
              </Upload>
              {coverUrl ? (
                <Button type="text" danger onClick={() => setCoverUrl("")}>
                  Gỡ ảnh bìa
                </Button>
              ) : null}
            </Space>
          </Space>
        </Form.Item>

        <Form.Item label="Tệp PDF của sách" extra="Tối đa 80MB.">
          <Space wrap>
            <Upload {...uploadProps("pdf", "application/pdf,.pdf")}>
              <Button icon={<UploadOutlined />} loading={uploading === "pdf"}>
                {pdfUrl ? "Thay tệp PDF" : "Tải PDF sách"}
              </Button>
            </Upload>
            {pdfUrl ? (
              <>
                <Typography.Link href={mediaUrl(pdfUrl)} target="_blank" rel="noreferrer">
                  <FilePdfOutlined /> Xem tệp hiện tại
                </Typography.Link>
                <Button
                  type="text"
                  danger
                  onClick={() => {
                    setPdfUrl("");
                    setTotalPages(0);
                  }}
                >
                  Gỡ PDF
                </Button>
              </>
            ) : null}
          </Space>
        </Form.Item>

        <Space size={32} wrap>
          <Form.Item label="Số trang PDF" htmlFor="totalPages">
            <InputNumber id="totalPages" min={0} max={5000} precision={0} value={totalPages} onChange={(value) => setTotalPages(value ?? 0)} />
          </Form.Item>
          <Form.Item name="isPublished" label="Công bố cho học viên" valuePropName="checked">
            <Switch checkedChildren="Công bố" unCheckedChildren="Bản nháp" />
          </Form.Item>
        </Space>
      </Form>
    </Modal>
  );
}
