/** Kiểm tra tệp ảnh chọn từ máy trước khi ghép vào bảng nhập thẻ. Cùng giới hạn với máy chủ. */
export const IMAGE_ACCEPT = ".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif";
export const MAX_IMAGE_MB = 50;

const TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** Chia thành { accepted, wrongType, tooLarge }. */
export function sortImageFiles(files) {
  const result = { accepted: [], wrongType: [], tooLarge: [] };
  Array.from(files || []).forEach((file) => {
    if (!TYPES.has(file.type)) result.wrongType.push(file);
    else if (file.size > MAX_IMAGE_MB * 1024 * 1024) result.tooLarge.push(file);
    else result.accepted.push(file);
  });
  return result;
}
