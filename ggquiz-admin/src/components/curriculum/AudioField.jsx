import { useState } from "react";
import { Button, Input, Space, Upload, message } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { getApiErrorMessage, mediaUrl, uploadAdminFile } from "../../api/client";

/** Ô âm thanh trong form: dán liên kết hoặc tải tệp lên, nghe thử ngay bên dưới. */
export default function AudioField({ value, onChange, placeholder = "Dán liên kết MP3 hoặc tải tệp lên" }) {
  const [uploading, setUploading] = useState(false);

  const upload = async (file) => {
    setUploading(true);
    try {
      const { url } = await uploadAdminFile("audio", file);
      onChange(url);
      message.success("Đã tải tệp âm thanh");
    } catch (error) {
      message.error(getApiErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <Space.Compact style={{ width: "100%" }}>
        <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} allowClear />
        <Upload
          accept="audio/*,.mp3,.wav,.m4a,.ogg"
          showUploadList={false}
          beforeUpload={(file) => {
            upload(file);
            return false;
          }}
        >
          <Button icon={<UploadOutlined />} loading={uploading}>
            Tải âm thanh
          </Button>
        </Upload>
      </Space.Compact>
      {value ? <audio controls preload="none" src={mediaUrl(value)} className="audio-preview" /> : null}
    </div>
  );
}
