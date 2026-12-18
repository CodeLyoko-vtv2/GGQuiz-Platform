import { useEffect, useRef, useState } from "react";
import { Button, Col, Form, Input, Modal, Row, Select, Space, Switch, Typography, Upload, message } from "antd";
import { FileTextOutlined, FilePdfOutlined, PictureOutlined, UploadOutlined, WarningOutlined } from "@ant-design/icons";
import { getApiErrorMessage, mediaUrl, uploadAdminFile } from "../../api/client";
import { createTextbook, listBookshelves, listTextbooks, updateTextbook } from "../../api/curriculumApi";
import { BOOK_TYPES, SUBJECTS, bookTypeOf } from "../../domain/textbook";
import { MAX_CUSTOM_GRADE, gradeChoices } from "../../domain/bookGrades";
import Combobox from "../common/Combobox";
import { countPdfPages } from "../../utils/pdfPages";
import useRemote from "../../hooks/useRemote";
import ThematicLoader from "../loader/ThematicLoader";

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
  // Số trang luôn đọc từ tệp PDF; "failed" khi không đọc được tệp vừa tải
  const [pageCount, setPageCount] = useState("idle");
  const shelves = useRemote(listBookshelves);
  // Gợi ý khối lớp: danh sách cố định rồi các tên đã tự nhập ở sách khác, để gõ lại đúng tên cũ
  const knownBooks = useRemote(listTextbooks);
  const gradeOptions = gradeChoices([...(knownBooks.data || []).map((item) => item.grade), book?.grade]);
  // Ảnh đang tải lên hiện ngay bằng địa chỉ tạm trong trình duyệt
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);

  const upload = async (kind, file) => {
    setUploading(kind);
    try {
      const { url } = await uploadAdminFile(kind, file);
      (kind === "pdf" ? setPdfUrl : setCoverUrl)(url);
      if (kind === "pdf") {
        // Số trang lấy từ chính tệp PDF, quản trị viên không sửa tay
        setPageCount("counting");
        const pages = await countPdfPages(file).catch(() => 0);
        setTotalPages(pages);
        setPageCount(pages ? "idle" : "failed");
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
      const trim = (value) => String(value || "").trim().replace(/\s+/g, " ");
      const payload = {
        ...values,
        title: trim(values.title),
        subtitle: trim(values.subtitle),
        grade: trim(values.grade),
        subject: trim(values.subject),
        coverUrl,
        pdfUrl,
        totalPages,
      };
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
          subtitle: bookTypeOf(book?.subtitle),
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
            <Form.Item name="subtitle" label="Loại sách" rules={[{ required: true, whitespace: true, message: "Chọn loại sách" }]}>
              <Combobox options={BOOK_TYPES} placeholder="Chọn hoặc gõ loại sách" maxLength={60} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="grade" label="Khối lớp" rules={[{ required: true, whitespace: true, message: "Chọn khối lớp" }]}>
              <Combobox options={gradeOptions} placeholder="Chọn hoặc gõ tên khối lớp" maxLength={MAX_CUSTOM_GRADE} />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item name="subject" label="Môn học" rules={[{ required: true, whitespace: true, message: "Chọn môn học" }]}>
              <Combobox options={SUBJECTS} placeholder="Chọn hoặc gõ môn học" maxLength={80} />
            </Form.Item>
          </Col>
        </Row>

        {/* Bắt buộc: để trống khi lưu thì ô viền đỏ và báo "Chọn kệ sách" ngay bên dưới */}
        <Form.Item
          name="bookshelfId"
          label="Thuộc kệ sách"
          required
          rules={[{ required: true, message: "Chọn kệ sách" }]}
          extra={shelves.error || undefined}
        >
          <Select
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
                    setPageCount("idle");
                  }}
                >
                  Gỡ PDF
                </Button>
              </>
            ) : null}
          </Space>
        </Form.Item>

        <Space size={32} wrap>
          {/* Chỉ đọc: tự điền từ tệp PDF vừa tải, không sửa tay */}
          <Form.Item label="Số trang PDF" tooltip="Tự đọc từ tệp PDF tải lên, không sửa tay được">
            <div className="pdf-pages" data-state={uploading === "pdf" ? "counting" : pageCount} aria-live="polite">
              {pageCount === "failed" ? <WarningOutlined /> : <FileTextOutlined />}
              {uploading === "pdf" || pageCount === "counting"
                ? "Đang đọc số trang..."
                : pageCount === "failed"
                  ? "Không đọc được số trang của tệp này"
                  : totalPages
                    ? `${totalPages.toLocaleString("vi-VN")} trang`
                    : pdfUrl
                      ? "Chưa rõ số trang, hãy tải lại tệp PDF"
                      : "Chưa có tệp PDF"}
            </div>
          </Form.Item>
          <Form.Item name="isPublished" label="Công bố cho học viên" valuePropName="checked">
            <Switch checkedChildren="Công bố" unCheckedChildren="Bản nháp" />
          </Form.Item>
        </Space>
      </Form>
    </Modal>
  );
}
