import { msg, t } from "../../i18n";

export const MAX_ATTACHMENTS = 15;
const MAX_BYTES = {
  image: 8 * 1024 * 1024,
  audio: 12 * 1024 * 1024,
  pdf: 10 * 1024 * 1024,
  // Máy chủ chỉ lấy chữ, nhưng slide kèm ảnh thường nặng
  doc: 20 * 1024 * 1024,
  text: 2 * 1024 * 1024,
};

const DISPLAYABLE_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
// Loại ảnh Gemini đọc được. Ảnh khác phải được trình duyệt chuyển sang JPEG (GIF, BMP... chuyển được)
const GEMINI_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

export const FILE_ACCEPT =
  "image/*,.jpg,.jpeg,.png,.webp,.docx,.pdf,.pptx,.xlsx,audio/*,.txt,.md,.csv,.json,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const UNSUPPORTED_FILE_MESSAGE = msg("Định dạng tệp chưa được hỗ trợ. Vui lòng chỉ tải lên hình ảnh (.jpg, .jpeg, .png, .webp, .gif, .bmp), âm thanh (.mp3, .wav, .m4a, .aac, .ogg, .opus, .flac, .aiff), tài liệu (.docx, .pdf, .pptx, .xlsx) hoặc tệp văn bản (.txt, .md, .csv, .json).");

// Chỉ những loại âm thanh Gemini đọc được; .wma, .mid... báo ngay thay vì lỗi lúc gửi
const AUDIO_NAME = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|aiff?|weba|webm)$/i;
const AUDIO_TYPES = new Set(["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/mp4", "audio/x-m4a", "audio/aac", "audio/ogg", "audio/flac", "audio/aiff", "audio/webm"]);

export function classifyFile(file) {
  if (!file) return null;
  const name = String(file.name || "tep");
  const type = String(file.type || "").toLowerCase();

  // Xét trước: đuôi .webm vừa có thể là âm thanh vừa là video
  if (type.startsWith("video/")) return null;
  if (type.startsWith("image/") || /\.(png|jpe?g|gif|webp|heic|heif|bmp)$/i.test(name)) {
    return "image";
  }
  if (type.startsWith("audio/") || AUDIO_NAME.test(name)) {
    return AUDIO_NAME.test(name) || AUDIO_TYPES.has(type) ? "audio" : null;
  }
  if (type === "application/pdf" || /\.pdf$/i.test(name)) return "pdf";
  // Chỉ nhận định dạng Office mới: máy chủ không đọc được .doc, .ppt, .xls đời cũ
  if (
    type.includes("wordprocessingml") ||
    type.includes("presentationml") ||
    type.includes("spreadsheetml") ||
    /\.(docx|pptx|xlsx)$/i.test(name)
  ) {
    return "doc";
  }
  if (type.startsWith("text/") || /\.(txt|md|csv|json)$/i.test(name)) return "text";
  return null;
}

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error(t("Không đọc được tệp")));
    reader.readAsDataURL(file);
  });
}

function readAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error(t("Không đọc được tệp")));
    reader.readAsText(file);
  });
}

export function stripDataUrl(dataUrl) {
  const value = String(dataUrl || "");
  const comma = value.indexOf(",");
  return comma >= 0 ? value.slice(comma + 1) : value;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

async function compressImageFile(file) {
  try {
    if (typeof createImageBitmap !== "function") return file;
    const bitmap = await createImageBitmap(file);
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await canvasToBlob(canvas, "image/jpeg", 0.82);
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
      type: "image/jpeg",
    });
  } catch (error) {
    console.warn("Image compress skipped:", error);
    return file;
  }
}

async function makeThumbnail(file) {
  try {
    if (typeof createImageBitmap !== "function") return null;
    const bitmap = await createImageBitmap(file);
    const maxEdge = 96;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height, 1));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    return canvas.toDataURL("image/jpeg", 0.7);
  } catch {
    return null;
  }
}

// Khớp hạn mức một tài liệu ở máy chủ (CHAT_DOC_MAX_CHARS): đề thi 100 câu dài hơn 20.000 ký tự
const TEXT_LIMIT = 150000;

export async function fileToAttachment(
  file,
  { textLimit = TEXT_LIMIT, unsupportedMessage = UNSUPPORTED_FILE_MESSAGE } = {}
) {
  if (!file) {
    throw new Error(t("Không đọc được tệp."));
  }
  const kind = classifyFile(file);
  if (!kind) {
    throw new Error(unsupportedMessage);
  }

  const limit = MAX_BYTES[kind] || MAX_BYTES.text;
  if (file.size > limit) {
    throw new Error(t("Tệp \"{name}\" quá lớn (tối đa {round}MB).", { name: file.name, round: Math.round(limit / 1024 / 1024) }));
  }

  const id = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const name = file.name || `tep-${kind}`;

  if (kind === "text") {
    const text = await readAsText(file);
    return {
      id,
      name,
      kind,
      mimeType: file.type || "text/plain",
      text: String(text || "").slice(0, textLimit),
      previewUrl: null,
    };
  }

  if (kind === "image") {
    const compact = await compressImageFile(file);
    // Ảnh HEIC của iPhone thường không có sẵn loại tệp trên Windows
    const mimeType = compact.type || (/\.hei[cf]$/i.test(name) ? "image/heic" : "image/jpeg");
    // SVG, TIFF... không chuyển được thì báo ngay, đừng để lỗi lúc gửi
    if (!GEMINI_IMAGE_TYPES.has(mimeType)) throw new Error(unsupportedMessage);
    const dataUrl = await readAsDataUrl(compact);
    const previewUrl = (await makeThumbnail(compact)) || null;
    return {
      id,
      name,
      kind,
      mimeType,
      data: stripDataUrl(dataUrl),
      previewUrl,
      // Bản gốc đầy đủ chất lượng, cất vào kho ảnh của trình duyệt khi gửi để lịch sử phóng to
      // được đúng như lúc vừa gửi; định dạng trình duyệt không hiển thị được (HEIC, BMP...) thì
      // cất bản JPEG đã chuyển đổi
      file: DISPLAYABLE_IMAGE_TYPES.has(String(file.type).toLowerCase()) ? file : compact,
    };
  }

  const dataUrl = await readAsDataUrl(file);
  return {
    id,
    name,
    kind,
    mimeType: file.type || (kind === "pdf" ? "application/pdf" : file.type || "application/octet-stream"),
    data: stripDataUrl(dataUrl),
    previewUrl: null,
  };
}

export function textToAttachment(text, name = "van-ban-dan.txt") {
  const trimmed = String(text || "").trim();
  if (!trimmed) return null;
  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    kind: "text",
    mimeType: "text/plain",
    text: trimmed.slice(0, TEXT_LIMIT),
    previewUrl: null,
  };
}

export function mergeAttachments(current, incoming) {
  const next = Array.isArray(current) ? [...current] : [];
  let skipped = 0;
  for (const item of incoming || []) {
    if (!item || typeof item !== "object") continue;
    if (next.length >= MAX_ATTACHMENTS) {
      skipped += 1;
      continue;
    }
    next.push(item);
  }
  return { items: next, skipped };
}

export function toApiAttachments(items) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      name: String(item.name || "tep"),
      mimeType: String(item.mimeType || ""),
      kind: String(item.kind || ""),
      data: item.data || null,
      text: item.text || null,
    }));
}

/**
 * Khóa của ảnh gốc trong kho ảnh trình duyệt (aiImageStore). Tệp đang soạn lấy khóa từ `id`;
 * tin nhắn đã gửi mang sẵn `imageKey`.
 */
function imageKeyFromItem(item) {
  if (item?.kind !== "image") return null;
  if (typeof item.imageKey === "string" && item.imageKey) return item.imageKey;
  return typeof item.id === "string" && item.id ? item.id : null;
}

function viewUrlFromItem(item) {
  if (item?.kind !== "image") return null;
  if (
    typeof item.viewUrl === "string" &&
    item.viewUrl.startsWith("data:image") &&
    item.viewUrl.length < 2_500_000
  ) {
    return item.viewUrl;
  }
  if (item.data && item.mimeType) {
    const built = `data:${item.mimeType};base64,${item.data}`;
    return built.length < 2_500_000 ? built : null;
  }
  return null;
}

export function toMessageAttachments(items) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => item && typeof item === "object")
    .map((item) => ({
      name: String(item.name || t("Tệp")),
      kind: String(item.kind || "file"),
      mimeType: item.mimeType || "",
      previewUrl:
        item.kind === "image" &&
        typeof item.previewUrl === "string" &&
        item.previewUrl.startsWith("data:image") &&
        item.previewUrl.length < 120000
          ? item.previewUrl
          : null,
      viewUrl: viewUrlFromItem(item),
      imageKey: imageKeyFromItem(item),
    }));
}

/** Các ảnh gốc cần cất vào kho khi gửi: { key, blob } cho từng ảnh còn giữ được tệp. */
export function imagesToStore(items) {
  return (Array.isArray(items) ? items : [])
    .map((item) => ({ key: imageKeyFromItem(item), blob: item?.file }))
    .filter(({ key, blob }) => key && blob instanceof Blob);
}

/** Mọi khóa ảnh mà các cuộc trò chuyện còn tham chiếu tới. */
export function collectImageKeys(chats) {
  const keys = [];
  for (const chat of Array.isArray(chats) ? chats : []) {
    for (const msg of Array.isArray(chat?.messages) ? chat.messages : []) {
      for (const item of Array.isArray(msg?.attachments) ? msg.attachments : []) {
        const key = imageKeyFromItem(item);
        if (key) keys.push(key);
      }
    }
  }
  return keys;
}

export function sanitizeChats(chats) {
  const list = Array.isArray(chats) ? chats : [];
  return list.slice(0, 20).map((chat) => ({
    id: chat?.id || `chat-${Date.now()}`,
    title: String(chat?.title || t("Cuộc trò chuyện")).slice(0, 80),
    updatedAt: chat?.updatedAt || new Date().toISOString(),
    messages: (Array.isArray(chat?.messages) ? chat.messages : [])
      .filter(Boolean)
      .slice(-40)
      .map((msg) => ({
        id: msg.id,
        role: msg.role === "user" ? "user" : "assistant",
        content: String(msg.content || ""),
        createdAt: msg.createdAt || new Date().toISOString(),
        // Bản nháp học phần / đề thi: giữ để còn lưu được sau khi tải lại trang
        ...(msg.draft ? { draft: msg.draft } : {}),
        // Siêu thú hộ mệnh đang chờ thêm thông tin để biên soạn
        ...(msg.asking ? { asking: msg.asking } : {}),
        // Tùy chọn nhanh đã gửi kèm tin nhắn nhờ soạn
        ...(msg.options ? { options: msg.options } : {}),
        // Bản nháp của công cụ đã gỡ khỏi GGQuiz thì không còn mở được
        ...(msg.lesson ? { content: t("_Bản nháp này thuộc một công cụ đã được gỡ khỏi GGQuiz._") } : {}),
        attachments: toMessageAttachments(msg.attachments).map((item) => ({
          name: item.name,
          kind: item.kind,
          previewUrl: item.previewUrl,
          imageKey: item.imageKey,
        })),
      })),
  }));
}

export function persistChats(key, chats) {
  const clean = sanitizeChats(chats);
  try {
    localStorage.setItem(key, JSON.stringify(clean));
    return;
  } catch (error) {
    console.warn("AI chat persist failed, shrinking history:", error);
  }
  const slim = clean.map((chat) => ({
    ...chat,
    messages: chat.messages.map((msg) => ({
      ...msg,
      attachments: (msg.attachments || []).map((item) => ({
        ...item,
        previewUrl: null,
      })),
    })),
  }));
  try {
    localStorage.setItem(key, JSON.stringify(slim.slice(0, 8)));
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

export function looksLikePastedDocument(text) {
  const value = String(text || "");
  if (value.length >= 180) return true;
  return value.split(/\r?\n/).filter((line) => line.trim()).length >= 4;
}
