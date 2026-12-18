// Nhận diện ảnh theo vài byte đầu (hàm thuần túy): không tin tên tệp hay Content-Type do trình duyệt gửi.
const startsWith = (buffer, bytes, offset = 0) => bytes.every((byte, i) => buffer[offset + i] === byte);
const ascii = (text) => [...text].map((char) => char.charCodeAt(0));

const SIGNATURES = [
  { extension: ".png", test: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47]) },
  { extension: ".jpg", test: (b) => startsWith(b, [0xff, 0xd8, 0xff]) },
  { extension: ".gif", test: (b) => startsWith(b, ascii("GIF8")) },
  { extension: ".webp", test: (b) => startsWith(b, ascii("RIFF")) && startsWith(b, ascii("WEBP"), 8) },
];

/** Đuôi tệp đúng với nội dung, hoặc "" nếu không phải PNG, JPG, GIF, WEBP (SVG bị từ chối: chứa được mã). */
function imageExtension(buffer) {
  return SIGNATURES.find(({ test }) => test(buffer))?.extension || "";
}

module.exports = { imageExtension };
