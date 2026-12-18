import { isTokenValid } from "../../api/client";

/** Trình duyệt này đang có phiên đăng nhập còn hạn: Landing đổi nút kêu gọi thành "Vào khu vực học tập". */
export function isSignedIn() {
  try {
    const token = localStorage.getItem("token");
    return Boolean(token && isTokenValid(token));
  } catch {
    return false;
  }
}
