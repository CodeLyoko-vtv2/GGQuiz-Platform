import { useEffect, useState } from "react";
import { Image, Space, Spin, Tooltip, Typography } from "antd";
import { WarningOutlined } from "@ant-design/icons";
import api, { getApiErrorMessage } from "../../api/client";

const SIZE = 56;

/** Ảnh minh chứng chỉ tải được khi có token quản trị, nên lấy về dạng blob rồi mới hiện. */
function EvidenceImage({ name }) {
  const [state, setState] = useState({ url: "", error: "" });

  useEffect(() => {
    let cancelled = false;
    let url = "";
    api
      .get(`/admin/evidence/${encodeURIComponent(name)}`, { responseType: "blob" })
      .then(({ data }) => {
        if (cancelled) return;
        url = URL.createObjectURL(data);
        setState({ url, error: "" });
      })
      .catch(async (error) => {
        // responseType blob nên thông điệp lỗi cũng là blob
        const body = error.response?.data;
        let message = "";
        if (body instanceof Blob) message = await body.text().then((text) => JSON.parse(text).message).catch(() => "");
        if (!cancelled) setState({ url: "", error: message || getApiErrorMessage(error) });
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [name]);

  if (state.error) {
    return (
      <Tooltip title={state.error}>
        <span style={{ display: "inline-grid", placeItems: "center", width: SIZE, height: SIZE, border: "1px dashed var(--gg-border)" }}>
          <WarningOutlined />
        </span>
      </Tooltip>
    );
  }
  if (!state.url) return <Spin size="small" />;
  return <Image src={state.url} alt="Ảnh minh chứng" width={SIZE} height={SIZE} style={{ objectFit: "cover" }} />;
}

/** Các ảnh của một mục; bấm để phóng to, có thể lật qua lại giữa các ảnh. */
export default function EvidenceGallery({ names }) {
  if (!names?.length) return <Typography.Text type="secondary">Không có</Typography.Text>;
  return (
    <Image.PreviewGroup>
      <Space wrap size={6}>
        {names.map((name) => (
          <EvidenceImage key={name} name={name} />
        ))}
      </Space>
    </Image.PreviewGroup>
  );
}
