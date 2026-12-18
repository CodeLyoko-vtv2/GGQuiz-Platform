// Lựa chọn của ô "Hiển thị" / "Sắp xếp", nhớ trong phiên của tab: mở một mục rồi quay lại bằng
// đường nào (nút của trình duyệt, nút "Quay lại", thanh bên) cũng vẫn còn.
import { useCallback, useEffect, useState } from "react";

const PREFIX = "gg_list_";

function read(key) {
  try {
    return sessionStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    sessionStorage.setItem(PREFIX + key, value);
  } catch {
    // Trình duyệt chặn lưu: chỉ nhớ khi còn ở trên trang
  }
}

/**
 * [lựa chọn, đổi]. `allowed`: giá trị nhớ không nằm trong đó thì lấy `fallback`.
 * `preferred`: nơi dẫn tới yêu cầu sẵn một lựa chọn (liên kết cũ), ưu tiên hơn giá trị đã nhớ.
 */
export default function useRememberedChoice(key, { fallback = "", allowed, preferred } = {}) {
  const [stored, setStored] = useState(() => preferred ?? read(key) ?? fallback);
  const value = allowed && !allowed.includes(stored) ? fallback : stored;

  useEffect(() => write(key, value), [key, value]);

  return [value, useCallback((next) => setStored(next), [])];
}
