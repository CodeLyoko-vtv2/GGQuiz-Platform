import api from "./client";
import { splitForSpeech } from "../utils/speech";
import { t } from "../i18n";

// Máy chủ nhận tối đa 500 ký tự mỗi lần đọc
const CHUNK_CHARS = 450;

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Đọc một đoạn lời thoại thành tệp MP3 (data URL) để gắn vào câu hỏi nghe. */
export async function synthesizeAudioDataUrl(text, lang) {
  const chunks = [];
  for (const chunk of splitForSpeech(text, CHUNK_CHARS)) {
    try {
      const { data } = await api.post(
        "/tts",
        { text: chunk, lang: lang || "auto" },
        { responseType: "blob", timeout: 60000 }
      );
      chunks.push(data);
    } catch {
      throw new Error(t("Không tạo được âm thanh cho phần nghe. Hãy thử lưu lại sau."));
    }
  }
  return blobToDataUrl(new Blob(chunks, { type: "audio/mpeg" }));
}
