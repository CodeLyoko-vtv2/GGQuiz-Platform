// Ảnh minh chứng của báo cáo và phản hồi: nằm trong uploads/evidence, KHÔNG phục vụ tĩnh vì có thể chứa
// thông tin riêng tư; chỉ quản trị viên tải qua API. Cơ sở dữ liệu chỉ giữ tên tệp.
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const { HttpError } = require("./httpError");
const { imageExtension } = require("../domain/imageFile");

const EVIDENCE_DIR = path.join(__dirname, "..", "uploads", "evidence");
// Đúng dạng tên do chính máy chủ đặt: chặn đường dẫn kiểu "../"
const FILE_NAME = /^[a-f0-9]{32}\.(png|jpg|gif|webp)$/;

/** Vài byte đầu đủ để nhận dạng, không đọc cả tệp. */
async function readHeader(filePath) {
  const handle = await fs.open(filePath, "r");
  try {
    const header = Buffer.alloc(12);
    await handle.read(header, 0, header.length, 0);
    return header;
  } finally {
    await handle.close();
  }
}

/** Kiểm tra nội dung rồi chuyển tệp tạm vào kho; một tệp không phải ảnh thì không giữ tệp nào. */
async function saveEvidence(files = []) {
  const extensions = await Promise.all(files.map(async (file) => imageExtension(await readHeader(file.path))));
  if (extensions.some((extension) => !extension)) {
    throw new HttpError(400, "Ảnh minh chứng chỉ nhận PNG, JPG, WEBP hoặc GIF");
  }
  if (!files.length) return [];
  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  return Promise.all(
    files.map(async (file, i) => {
      const name = `${crypto.randomBytes(16).toString("hex")}${extensions[i]}`;
      await fs.rename(file.path, path.join(EVIDENCE_DIR, name));
      return name;
    })
  );
}

const removeFiles = (paths) => Promise.all(paths.map((file) => fs.rm(file, { force: true })));
const removeEvidence = (names) => removeFiles(names.map((name) => path.join(EVIDENCE_DIR, name)));
const removeTempFiles = (files = []) => removeFiles(files.map((file) => file.path));

/** Đường dẫn tệp đã lưu; tên lạ hoặc tệp không còn trên máy này thì 404. */
async function evidencePath(name) {
  const missing = new HttpError(404, "Không tìm thấy ảnh. Ảnh chỉ nằm trên máy chủ đã nhận nó.");
  if (!FILE_NAME.test(name)) throw missing;
  const file = path.join(EVIDENCE_DIR, name);
  try {
    await fs.access(file);
  } catch {
    throw missing;
  }
  return file;
}

module.exports = { saveEvidence, removeEvidence, removeTempFiles, evidencePath };
