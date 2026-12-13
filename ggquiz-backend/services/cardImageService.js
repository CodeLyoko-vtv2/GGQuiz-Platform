// Ảnh thẻ ghi nhớ tải lên theo lô: ghi vào uploads/cards, cơ sở dữ liệu chỉ giữ đường dẫn tương đối.
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const { HttpError } = require("./httpError");
const { imageExtension } = require("../domain/imageFile");

const CARD_IMAGE_DIR = path.join(__dirname, "..", "uploads", "cards");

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

/**
 * `files` là tệp tạm do multer ghi. Trả về đường dẫn theo đúng thứ tự tệp. Một tệp không phải ảnh
 * thì không giữ tệp nào; tệp tạm luôn được dọn.
 */
async function saveCardImages(files = []) {
  if (!files.length) throw new HttpError(400, "Chưa có ảnh nào để tải lên");
  try {
    const extensions = await Promise.all(files.map(async (file) => imageExtension(await readHeader(file.path))));
    if (extensions.some((extension) => !extension)) {
      throw new HttpError(400, "Chỉ nhận ảnh PNG, JPG, WEBP hoặc GIF");
    }

    await fs.mkdir(CARD_IMAGE_DIR, { recursive: true });
    return await Promise.all(
      files.map(async (file, i) => {
        // Tên ngẫu nhiên: ảnh của bộ thẻ riêng tư không đoán ra địa chỉ được
        const name = `${crypto.randomBytes(16).toString("hex")}${extensions[i]}`;
        await fs.rename(file.path, path.join(CARD_IMAGE_DIR, name));
        return `/uploads/cards/${name}`;
      })
    );
  } finally {
    await Promise.all(files.map((file) => fs.rm(file.path, { force: true })));
  }
}

module.exports = { saveCardImages, CARD_IMAGE_DIR };
