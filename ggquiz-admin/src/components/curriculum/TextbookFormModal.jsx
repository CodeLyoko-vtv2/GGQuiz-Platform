import { useEffect, useRef, useState } from "react";
import { AutoComplete, Button, Col, Form, Input, InputNumber, Modal, Row, Select, Space, Switch, Typography, Upload, message } from "antd";
import { FilePdfOutlined, PictureOutlined, UploadOutlined } from "@ant-design/icons";
import { getApiErrorMessage, mediaUrl, uploadAdminFile } from "../../api/client";
import { createTextbook, listBookshelves, updateTextbook } from "../../api/curriculumApi";
import { BOOK_TYPES, GRADES, SUBJECTS } from "../../domain/textbook";
import { countPdfPages } from "../../utils/pdfPages";
import useRemote from "../../hooks/useRemote";
import ThematicLoader from "../loader/ThematicLoader";

const asOptions = (list) => list.map((value) => ({ value, label: value }));

/** Ảnh trong khay nhớ tạm (chép từ PDF, chụp màn hình) hoặc đang kéo thả, dưới dạng File. */
function imageFrom(dataTransfer) {
  const item = [...(dataTransfer?.items || [])].find(
    (entry) => entry.kind === "file" && entry.type.startsWith("image/")
  );
  const blob = item?.getAsFile();
  if (!blob) return null;
  const extension = blob.type.split("/")[1].replace("jpeg", "jpg").replace(/\W.*$/, "");
  return new File([blob], `anh-bia-${Date.now()}.${extension}`, { type: blob.type });
}

/** Thêm hoặc sửa thông tin sách, tải ảnh bìa và tệp PDF. `book` rỗng là thêm mới. */
export default function TextbookFormModal({ book, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [coverUrl, setCoverUrl] = useState(book?.coverUrl || "");
  const [pdfUrl, setPdfUrl] = useState(book?.pdfUrl || "");
  const [totalPages, setTotalPages] = useState(book?.totalPages || 0);
  const shelves = useRemote(listBookshelves);
  // Ảnh đang tải lên hiện ngay bằng địa chỉ tạm trong trình duyệt
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);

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

  const uploadCover = async (file) => {
    if (uploading) {
      message.info("Đang tải tệp trước, hãy thử lại sau giây lát");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    await upload("cover", file);
    setPreview("");
    URL.revokeObjectURL(url);
  };

  // Ctrl+V ở bất cứ đâu trên hộp thoại; dán chữ vào ô nhập thì vẫn như thường
  const pasteCover = useRef(uploadCover);
  useEffect(() => {
    pasteCover.current = uploadCover;
  });
  useEffect(() => {
    const onPaste = (event) => {
      const file = imageFrom(event.clipboardData);
      if (!file) return;
      event.preventDefault();
      pasteCover.current(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const dropCover = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = imageFrom(event.dataTransfer);
    if (file) uploadCover(file);
    else message.warning("Chỉ kéo thả được tệp ảnh");
  };

  const uploadProps = (kind, accept) => ({
    accept,
    showUploadList: false,
    beforeUpload: (file) => {
      if (kind === "cover") uploadCover(file);
      else upload(kind, file);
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

        <Form.Item label="Ảnh bìa" extra="Kéo thả ảnh, chọn tệp, hoặc nhấn Ctrl + V để dán trực tiếp ảnh từ PDF">
          <Space
            align="start"
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
            }}
            onDrop={dropCover}
          >
            {/* Bấm vào ô rồi Ctrl+V để dán */}
            <div
              className={`book-thumb book-thumb-large book-thumb-drop${dragging ? " is-dragging" : ""}`}
              tabIndex={0}
              role="group"
              aria-label="Ô ảnh bìa: dán hoặc kéo thả ảnh vào đây"
            >
              {preview || coverUrl ? <img src={preview || mediaUrl(coverUrl)} alt="Ảnh bìa" /> : <PictureOutlined />}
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
