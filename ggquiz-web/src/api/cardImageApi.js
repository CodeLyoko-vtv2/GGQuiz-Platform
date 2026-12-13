import api from "./client";
import { batchesBySize } from "../domain/batches";

// Ảnh lớn: giới hạn cả dung lượng mỗi yêu cầu để không quá lâu và tiến độ còn nhích
const BATCH_COUNT = 10;
const BATCH_BYTES = 50 * 1024 * 1024;

/**
 * Tải ảnh thẻ lên máy chủ theo lô. `items`: [{ id, file }]; `uploaded` (Map id -> đường dẫn) được
 * điền dần, nên lô sau lỗi thì bấm lại chỉ tải phần còn thiếu. `onProgress(done, total)`.
 */
export async function uploadCardImages(items, uploaded, onProgress) {
  const pending = items.filter((item) => !uploaded.has(item.id));
  let done = items.length - pending.length;
  for (const batch of batchesBySize(pending, BATCH_COUNT, BATCH_BYTES, (item) => item.file.size)) {
    onProgress(done, items.length);
    const form = new FormData();
    batch.forEach((item) => form.append("files", item.file, item.file.name));
    const { data } = await api.post("/images/cards", form, {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: 10 * 60 * 1000,
    });
    batch.forEach((item, i) => uploaded.set(item.id, data.urls[i]));
    done += batch.length;
  }
  return uploaded;
}
