// Chuẩn hóa tệp đính kèm gửi cho AI: bỏ tiền tố base64, đoán loại MIME Gemini chấp nhận, nhận dạng tệp Office,
// kiểm tra địa chỉ web. Hàm thuần túy (test/aiPure.test.js).

// Windows gán nhiều loại lạ (.aac thành audio/vnd.dlna.adts) nên đặt loại theo đuôi tệp
const AUDIO_MIME_BY_EXTENSION = {
  mp3: "audio/mp3", wav: "audio/wav", m4a: "audio/m4a", aac: "audio/aac", ogg: "audio/ogg", oga: "audio/ogg",
  opus: "audio/ogg", flac: "audio/flac", aif: "audio/aiff", aiff: "audio/aiff", weba: "audio/webm", webm: "audio/webm",
};

function stripBase64Prefix(value) {
  const raw = String(value || "").trim();
  const comma = raw.indexOf(",");
  if (raw.startsWith("data:") && comma >= 0) return raw.slice(comma + 1);
  return raw.replace(/\s+/g, "");
}

function normalizeGeminiMime(mimeType, kind, name) {
  const mime = String(mimeType || "").toLowerCase();
  const fileName = String(name || "").toLowerCase();

  if (kind === "image" || mime.startsWith("image/")) {
    if (mime === "image/jpg") return "image/jpeg";
    return mime || "image/png";
  }
  if (kind === "audio" || mime.startsWith("audio/")) {
    const known = AUDIO_MIME_BY_EXTENSION[fileName.split(".").pop()];
    if (known) return known;
    if (mime === "audio/mpeg") return "audio/mp3";
    if (mime === "audio/x-wav" || mime === "audio/wave") return "audio/wav";
    if (mime === "audio/x-m4a" || mime === "audio/mp4") return "audio/m4a";
    return mime || "audio/mp3";
  }
  if (kind === "pdf" || mime === "application/pdf" || fileName.endsWith(".pdf")) {
    return "application/pdf";
  }
  return mime || "application/octet-stream";
}

function officeType(name, mimeType) {
  const extension = name.toLowerCase().match(/\.(docx|pptx|xlsx)$/)?.[1];
  if (extension) return extension;
  if (mimeType.includes("wordprocessingml")) return "docx";
  if (mimeType.includes("presentationml")) return "pptx";
  return mimeType.includes("spreadsheetml") ? "xlsx" : "";
}

/** Địa chỉ http/https đã chuẩn hóa, hoặc "" nếu không phải đường link web. */
function toWebAddress(raw) {
  try {
    const url = new URL(String(raw || "").trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

module.exports = { stripBase64Prefix, normalizeGeminiMime, officeType, toWebAddress };
